# Xortron signer service

Standalone signer for the Xortron Wealth Engine. It holds the Binance keys and answers only
for an allowlist of venue calls. No withdrawal endpoint exists in the code, so no caller can
reach one even with a valid signature.

## Why it exists

The app's server region gets `451` from the global Binance API, so Binance keys cannot be used
from the app directly. This service runs somewhere Binance accepts (Railway EU West, EU Central
or Singapore — not US regions) and the app calls it server-side only.

## Hard limits

| Control | Default | Env var |
| --- | --- | --- |
| Per-order notional cap (quote asset) | 250 | `MAX_ORDER_NOTIONAL` |
| Rolling daily notional cap | 500 | `MAX_DAILY_NOTIONAL` |
| Kill switch (refuses every call) | off | `KILL_SWITCH=true` |

Allowed ops: `time`, `account`, `openOrders`, `placeOrder` (MARKET only, quote quantity),
`cancelOrder`. Anything else is a 400.

## Inbound authentication

Every `POST /binance` must carry:

- `x-signer-ts`: epoch milliseconds
- `x-signer-sig`: `HMAC_SHA256(SIGNER_SHARED_SECRET, "<ts>.<raw body>")` hex

Requests older or newer than 60 seconds are rejected, and the shared secret must match exactly.
`GET /health` is unauthenticated and returns only kill state and caps.

## Deploy

```bash
cd railway/signer
npx @railway/cli login
npx @railway/cli init xortron-signer
npx @railway/cli up
```

Then set the service variables (Railway dashboard → service → Variables):

```
BINANCE_API_KEY        = <the key from Binance API Management>
BINANCE_API_SECRET     = <the secret shown once at creation>
SIGNER_SHARED_SECRET   = <generate: openssl rand -hex 32>
MAX_ORDER_NOTIONAL     = 250
MAX_DAILY_NOTIONAL     = 500
KILL_SWITCH            = false
```

Expose the service on a public domain, then copy that base URL and the shared secret into the
app's Secrets page as `SIGNER_BASE_URL` and `SIGNER_SHARED_SECRET`. The app then reaches the
venue only through `binanceBridge`.

## Operating notes

- Flip `KILL_SWITCH=true` to stop all execution immediately; the app side sees `423`.
- The daily counter is in memory and resets on restart and at UTC midnight. Keep one replica.
- Verify on Binance that withdrawals are disabled and the key is IP-restricted to this service.
- The `spentToday` figure is a spend guard, not an accounting ledger. Book real fills in the app ledger.