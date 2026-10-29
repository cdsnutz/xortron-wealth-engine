// XORTRON signer service — runs outside the app, in a region Binance accepts.
// Holds the Binance keys. Exposes an allowlist of venue operations, never withdrawals.
// Every inbound request must carry an HMAC signature made with SIGNER_SHARED_SECRET.

import { createServer } from "node:http";
import { createHmac, timingSafeEqual } from "node:crypto";

const PORT = Number(process.env.PORT || 8080);
const SHARED = process.env.SIGNER_SHARED_SECRET || "";
const KEY = process.env.BINANCE_API_KEY || "";
const SECRET = process.env.BINANCE_API_SECRET || "";
const BASE = process.env.BINANCE_BASE || "https://api.binance.com";
const MAX_ORDER = Number(process.env.MAX_ORDER_NOTIONAL || 250);
const MAX_DAILY = Number(process.env.MAX_DAILY_NOTIONAL || 500);
const KILL = String(process.env.KILL_SWITCH || "").toLowerCase() === "true";
const MAX_BODY = 8192;
const CLOCK_SKEW_MS = 60000;

// The only venue calls that exist. Withdrawal endpoints are absent by construction.
const OPS = {
  time: { method: "GET", path: "/api/v3/time", signed: false },
  account: { method: "GET", path: "/api/v3/account", signed: true },
  openOrders: { method: "GET", path: "/api/v3/openOrders", signed: true },
  placeOrder: { method: "POST", path: "/api/v3/order", signed: true },
  cancelOrder: { method: "DELETE", path: "/api/v3/order", signed: true },
};

let day = new Date().toISOString().slice(0, 10);
let spentToday = 0;

function rollDay() {
  const d = new Date().toISOString().slice(0, 10);
  if (d !== day) {
    day = d;
    spentToday = 0;
  }
}

function hmacHex(secret, msg) {
  return createHmac("sha256", secret).update(msg).digest("hex");
}

function safeEq(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

function authorized(headers, raw) {
  if (!SHARED) return false;
  const ts = headers["x-signer-ts"];
  const sig = headers["x-signer-sig"];
  if (!ts || !sig) return false;
  const age = Date.now() - Number(ts);
  if (!Number.isFinite(age) || age < -5000 || age > CLOCK_SKEW_MS) return false;
  return safeEq(sig, hmacHex(SHARED, ts + "." + raw));
}

function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(new Error("body too large"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

const SYMBOL = /^[A-Z0-9]{5,20}$/;

// Whitelist parameters explicitly: the caller can never smuggle an extra venue field.
function cleanParams(op, p) {
  const out = {};
  if (op === "placeOrder") {
    const symbol = String(p?.symbol || "").toUpperCase();
    const side = String(p?.side || "").toUpperCase();
    const qty = Number(p?.quoteOrderQty);
    if (!SYMBOL.test(symbol)) throw new Error("symbol must look like BTCUSDT");
    if (side !== "BUY" && side !== "SELL") throw new Error("side must be BUY or SELL");
    if (!Number.isFinite(qty) || qty <= 0) throw new Error("quoteOrderQty must be a positive number");
    if (qty > MAX_ORDER) throw new Error("quoteOrderQty exceeds per-order cap " + MAX_ORDER);
    if (spentToday + qty > MAX_DAILY) throw new Error("daily cap " + MAX_DAILY + " would be exceeded");
    out.symbol = symbol;
    out.side = side;
    out.type = "MARKET";
    out.quoteOrderQty = qty.toFixed(2);
    return out;
  }
  if (op === "cancelOrder") {
    const symbol = String(p?.symbol || "").toUpperCase();
    const orderId = String(p?.orderId || "");
    if (!SYMBOL.test(symbol)) throw new Error("symbol must look like BTCUSDT");
    if (!/^\d{1,20}$/.test(orderId)) throw new Error("orderId must be numeric");
    out.symbol = symbol;
    out.orderId = orderId;
    return out;
  }
  if (op === "openOrders") {
    const symbol = String(p?.symbol || "").toUpperCase();
    if (symbol && !SYMBOL.test(symbol)) throw new Error("symbol must look like BTCUSDT");
    if (symbol) out.symbol = symbol;
  }
  return out;
}

async function callBinance(op, params) {
  const spec = OPS[op];
  const query = new URLSearchParams({ ...params, timestamp: String(Date.now()), recvWindow: "5000" }).toString();
  const finalQuery = spec.signed ? query + "&signature=" + hmacHex(SECRET, query) : query;
  const url = BASE + spec.path + (finalQuery ? "?" + finalQuery : "");
  const res = await fetch(url, {
    method: spec.method,
    headers: spec.signed ? { "X-MBX-APIKEY": KEY } : {},
    signal: AbortSignal.timeout(10000),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

function summarize(op, data) {
  if (op === "account") {
    const balances = (data.balances || [])
      .filter((b) => Number(b.free) + Number(b.locked) > 0)
      .map((b) => ({ asset: b.asset, free: b.free, locked: b.locked }));
    return { canTrade: data.canTrade, canWithdraw: data.canWithdraw, balances };
  }
  if (op === "placeOrder" || op === "cancelOrder" || op === "openOrders") {
    const one = (o) => ({
      orderId: o.orderId,
      symbol: o.symbol,
      status: o.status,
      side: o.side,
      executedQty: o.executedQty,
      cummulativeQuoteQty: o.cummulativeQuoteQty,
      origQuoteOrderQty: o.origQuoteOrderQty,
    });
    return Array.isArray(data) ? data.map(one) : one(data);
  }
  return data;
}

const server = createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    return json(res, KILL ? 503 : 200, {
      ok: !KILL,
      kill: KILL,
      configured: Boolean(KEY && SECRET && SHARED),
      caps: { maxOrder: MAX_ORDER, maxDaily: MAX_DAILY, spentToday },
    });
  }

  if (req.method !== "POST" || req.url !== "/binance") {
    return json(res, 404, { error: "not found" });
  }

  let raw = "";
  try {
    raw = await readBody(req);
  } catch (_e) {
    return json(res, 413, { error: "body too large" });
  }

  if (!authorized(req.headers, raw)) return json(res, 401, { error: "unauthorized" });
  if (KILL) return json(res, 423, { error: "kill switch engaged" });
  if (!KEY || !SECRET) return json(res, 503, { error: "binance credentials not configured on the signer" });

  let payload;
  try {
    payload = JSON.parse(raw || "{}");
  } catch (_e) {
    return json(res, 400, { error: "bad json" });
  }

  const op = String(payload.op || "");
  if (!OPS[op]) return json(res, 400, { error: "op not allowed", allowed: Object.keys(OPS) });

  rollDay();

  let params;
  try {
    params = cleanParams(op, payload.params || {});
  } catch (e) {
    return json(res, 400, { error: e.message });
  }

  try {
    const { status, data } = await callBinance(op, params);
    if (status === 200 && op === "placeOrder") spentToday += Number(params.quoteOrderQty) || 0;
    if (status !== 200) {
      return json(res, status, { error: data?.msg || "venue rejected the call", code: data?.code, op });
    }
    console.log(op, "ok", "spentToday=" + spentToday.toFixed(2));
    return json(res, 200, { op, result: summarize(op, data), spentToday });
  } catch (e) {
    console.log(op, "failed", e.message);
    return json(res, 502, { error: "venue unreachable: " + e.message });
  }
});

server.listen(PORT, () => {
  console.log("xortron signer listening on " + PORT + " kill=" + KILL);
});