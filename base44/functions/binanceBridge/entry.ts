import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';

const OPS = ['time', 'account', 'openOrders', 'placeOrder', 'cancelOrder'];
const SYMBOL = /^[A-Z0-9]{5,20}$/;

async function sign(shared, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(shared), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const buf = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Only the fields the signer accepts are forwarded; nothing else crosses the boundary.
function cleanParams(op, p) {
  const out = {};
  if (op === 'placeOrder') {
    const symbol = String(p?.symbol || '').toUpperCase();
    const side = String(p?.side || '').toUpperCase();
    const qty = Number(p?.quoteOrderQty);
    if (!SYMBOL.test(symbol)) return { error: 'symbol must look like BTCUSDT' };
    if (side !== 'BUY' && side !== 'SELL') return { error: 'side must be BUY or SELL' };
    if (!Number.isFinite(qty) || qty <= 0) return { error: 'quoteOrderQty must be a positive number' };
    out.symbol = symbol;
    out.side = side;
    out.quoteOrderQty = qty;
  } else if (op === 'cancelOrder') {
    const symbol = String(p?.symbol || '').toUpperCase();
    const orderId = String(p?.orderId || '');
    if (!SYMBOL.test(symbol)) return { error: 'symbol must look like BTCUSDT' };
    if (!/^\d{1,20}$/.test(orderId)) return { error: 'orderId must be numeric' };
    out.symbol = symbol;
    out.orderId = orderId;
  } else if (op === 'openOrders') {
    const symbol = String(p?.symbol || '').toUpperCase();
    if (symbol && !SYMBOL.test(symbol)) return { error: 'symbol must look like BTCUSDT' };
    if (symbol) out.symbol = symbol;
  }
  return { params: out };
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const op = String(body.op || '');
    if (!OPS.includes(op)) return Response.json({ error: 'op not allowed', allowed: OPS }, { status: 400 });

    const cleaned = cleanParams(op, body.params || {});
    if (cleaned.error) return Response.json({ error: cleaned.error }, { status: 400 });

    const signerUrl = secrets.get('SIGNER_BASE_URL');
    const shared = secrets.get('SIGNER_SHARED_SECRET');
    if (!signerUrl || !shared) return Response.json({ error: 'Signer is not configured' }, { status: 503 });

    const raw = JSON.stringify({ op, params: cleaned.params });
    const ts = String(Date.now());
    const sig = await sign(shared, ts + '.' + raw);

    const base = /^https?:\/\//.test(signerUrl) ? signerUrl : 'https://' + signerUrl;
    const res = await fetch(base.replace(/\/+$/, '') + '/binance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-signer-ts': ts, 'x-signer-sig': sig },
      body: raw,
      signal: AbortSignal.timeout(15000),
    });
    const data = await res.json().catch(() => ({}));

    return Response.json(
      { ok: res.status === 200, status: res.status, op, ...data },
      { status: res.status === 200 ? 200 : res.status === 423 ? 423 : 502 }
    );
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}