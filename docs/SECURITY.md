# Security — Budget Fresh

> No website can honestly be guaranteed 100% impossible to hack. This document
> states what is implemented, what is delegated to Supabase/Cloudflare, and what
> still has to be verified before launch.

## Implemented in this codebase

- **Passwords**: never stored by the app. Supabase Auth hashes (bcrypt) and owns login, OTP, reset. No plain-text passwords anywhere.
- **Secrets**: service-role key, PayHere secret, Google Maps key live only in server-side env vars (`.env.local` / Vercel). The browser bundle only ever sees `NEXT_PUBLIC_SUPABASE_URL` and the anon key.
- **Row Level Security**: enabled on all customer tables (`customers`, `addresses`, `carts`, `cart_items`, `orders`, `order_items`, `payments`, `referrals`, `rewards`, `products`, `categories`). Customers can only read their own rows.
- **Server-side authorization**: every admin route calls `requireAdminRole` (role check + MFA gate). The service-role client is used only after that check.
- **Input validation**: zod schemas (`lib/validation.ts`) on every Route Handler; SQL is parameterised via the Supabase client (no string-built queries).
- **CSRF**: Server Actions validate Origin; Route Handlers check `isAllowedOrigin`. State-changing forms use POST only.
- **XSS**: React escapes output by default; security headers (CSP, `X-Frame-Options: DENY`, `nosniff`) are set in `next.config.js`.
- **Brute force**: login rate limiting — 5 failed attempts / 15 min per email+IP (`lib/auth/rate-limit.ts`), plus a Cloudflare rate-limit rule on `/api/auth/*`. Note: the in-memory limiter is per-instance; for multi-instance production use Redis/Postgres (interface is ready to swap).
- **Order integrity**: totals are recalculated server-side (delivery charge = 60 + (ceil(km)−1)×35 from the server-side road distance, added to the bill total; DB CHECK `total = subtotal − discount + delivery_fee`); stock is decremented in a transaction that locks the product row; prices are locked at confirmation.
- **Payments**: PayHere `md5sig` is verified timing-safely **and** the callback amount is checked against the order total before any order is marked paid.
- **Audit logs**: price changes, order status changes, referral approve/reject, delivery-settings changes and failed PayHere callbacks are written to `audit_logs`. Price changes additionally go to `product_price_history`.
- **Admin MFA**: TOTP via Supabase Auth; `admin_users.mfa_enabled` must be true or admin access is refused.

## Delegated / to configure

- **HTTPS / WAF / DDoS**: Cloudflare (Full strict TLS, managed WAF ruleset, rate limits, Bot Fight Mode) — see `docs/DEPLOYMENT.md §4`.
- **Backups**: enable Supabase Point-in-Time Recovery + a nightly `pg_dump` to off-site storage; test a restore before launch and quarterly after.
- **Dependency scanning**: run `npm audit` in CI and enable Dependabot on the repo.
- **Monitoring**: enable Vercel Analytics / error monitoring (e.g. Sentry) and Supabase database alerts; review `audit_logs` weekly.

## Known limitations (do not ignore)

1. **OTP/SMS provider is not wired to a live provider yet** — the registration flow calls Supabase Auth email OTP and expects an SMS provider configured via `SMS_*`. Until one is live, mobile OTP cannot be delivered; do not launch registration claiming it works.
2. **PayHere credentials are placeholders** — online payment is disabled (`payhereEnabled() === false`) until real merchant credentials are pasted. COD works without them.
3. **Google Maps key is a placeholder** — it is REQUIRED for checkout pricing: the road distance is used server-side to calculate the delivery charge added on the bill. Until a key is configured, the haversine fallback is used and flagged estimated.
4. **Rate limiter is in-memory** — see above; swap for Redis before scaling past one instance.
5. **Device fingerprinting for referral fraud is a signal, not proof** — flagged referrals go to admin review; never auto-ban a customer on a flag alone.
