# How does the e-catalog hand off an application?

The public website keeps a same-origin browser contract while the separate Dr-Nona-CRM deployment owns validation, persistence and Telegram delivery.

Last verified: 2026-09-03 against `src/features/contact/`, `api/applications.ts` and the Dr-Nona-CRM API contract.

## Request flow

1. `ApplicationForm` validates the user-facing fields.
2. The browser sends JSON to the e-catalog's `POST /api/applications` route with an idempotency key.
3. The e-catalog proxy enforces method, content type, body size and a bounded upstream timeout.
4. The proxy forwards only the JSON body and required transport headers to Dr-Nona-CRM.
5. Dr-Nona-CRM performs the authoritative origin, schema, product and rate-limit checks.
6. Dr-Nona-CRM persists the request and sends the Telegram message.
7. The response status and public JSON body are returned unchanged to the browser.

The catalogue shows the eight-digit order number from the accepted HTTP 201 or 202 receipt. The CRM also returns the request UUID for compatibility. Network and validation failures preserve the entered form data.

## E-catalog environment

Copy `.env.example` to `.env.local` and provide:

```dotenv
CRM_APPLICATIONS_API_URL=http://127.0.0.1:3001/api/applications
CONTACT_PROXY_SHARED_SECRET=
```

On Vercel, set the endpoint and the shared HMAC secret as server-side variables. Set the same HMAC secret in the CRM. For a CRM endpoint protected by Vercel, set its automation credential in the catalogue as `CRM_VERCEL_PROTECTION_BYPASS_SECRET`. Both the application and review proxies send it as a server-side header. Staff open the protected dashboard from the CRM project in Vercel.

## CRM environment

Telegram credentials, the database URL, CRM credentials and the allowlist of public e-catalog origins are configured only in the Dr-Nona-CRM deployment:

```text
DATABASE_URL
DATABASE_URL_UNPOOLED
CONTACT_ALLOWED_ORIGINS
CONTACT_PROXY_SHARED_SECRET
TELEGRAM_BOT_TOKEN
TELEGRAM_CHAT_ID
TELEGRAM_WEBHOOK_SECRET
CRM_BASIC_USER
CRM_BASIC_PASSWORD
```

See the [Dr-Nona-CRM repository](https://github.com/EsinencuP/Dr-Nona-CRM) for the backend and database instructions.

## Response contract

- HTTP 201: application persisted and Telegram accepted it
- HTTP 202: application persisted and Telegram delivery is pending
- HTTP 400: the CRM rejected the payload
- HTTP 403: the public origin is not approved by the CRM
- HTTP 405: method is not POST
- HTTP 413: the e-catalog proxy rejected an oversized body
- HTTP 429: the CRM rate limit rejected the request
- HTTP 502: Telegram delivery or the CRM upstream failed
- HTTP 503: the CRM endpoint or required backend configuration is missing

## Verification

Run `npm run test`, `npm run build` and `npm run test:e2e`. A deployed smoke test must cover the full e-catalog proxy → CRM API → database → Telegram path.
