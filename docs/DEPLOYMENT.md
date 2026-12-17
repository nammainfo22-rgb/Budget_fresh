# Deployment Guide — Budget Fresh

## 1. Credentials the owner must supply (none are invented in this repo)

| Service | What to obtain | Where it goes |
|---|---|---|
| Supabase | Project URL, anon key, service-role key, DB password | `.env.local` |
| PayHere | Merchant ID, merchant secret, app ID (sandbox first, then live approval) | `PAYHERE_*` in `.env.local`; notify URL `https://bfresh.lk/api/payments/payhere/notify` must be registered in the PayHere dashboard |
| Google Maps | API key with Distance Matrix + Geocoding + Maps JS enabled, restricted by referrer/IP — REQUIRED: the road distance is used server-side to calculate the delivery charge added on the bill | `GOOGLE_MAPS_API_KEY` |
| SMS / OTP | One provider (e.g. ShoutOUT, Dialog Ideamart, Twilio) + sender ID | `SMS_*` |
| Email | SMTP provider (or Supabase Auth email, default) | `SMTP_*` |
| Cloudflare | Account, domain `bfresh.lk` nameservers pointed to Cloudflare | Cloudflare dashboard |
| Vercel | Account linked to this repo | Vercel dashboard |

## 2. Supabase setup

1. Create a project at supabase.com. Note the project ref, URL, anon + service-role keys.
2. `npx supabase link --project-ref <ref>` then `npx supabase db push` (applies `001_init.sql`, `002_seed.sql`, `003_free_delivery_2026-12-08.sql`, then `004_delivery_charge_on_bill_2026-12-08.sql` — run all four in order; 004 supersedes 003 and restores the delivery charge on the bill).
3. Auth settings: enable Email + Phone providers; set Site URL to `https://bfresh.lk`; enable TOTP/MFA for admins.
4. Storage: create a public bucket `product-images` for product photos.
5. Backups: enable Point-in-Time Recovery (Pro plan) + a nightly `pg_dump` to separate storage — see `docs/SECURITY.md`.

## 3. Vercel setup

1. Import this repo in Vercel. Framework preset: Next.js. Node 18+.
2. Add **all** variables from `.env.example` in Vercel → Settings → Environment Variables (production). Never commit `.env.local`.
3. Set the custom domain `bfresh.lk` in Vercel, then point Cloudflare DNS at Vercel (proxied, see §4).
4. Deploy. Verify `https://bfresh.lk` loads and `/shop` lists seeded products.

## 4. Cloudflare (WAF + DNS + DDoS)

1. Add `bfresh.lk` to Cloudflare; change nameservers at the registrar.
2. DNS: `bfresh.lk` + `www` → Vercel (proxied / orange cloud).
3. SSL/TLS mode: **Full (strict)**. Enable "Always Use HTTPS".
4. WAF: enable the Managed Ruleset; add a rate-limit rule on `/api/auth/*` (5 req/min per IP) and on `/api/payments/*`.
5. Turn on Bot Fight Mode; set Security Level Medium.

## 5. PayHere go-live checklist

- Sandbox merchant credentials work end-to-end (checkout → pay → notify → order `paid`).
- Switch `PAYHERE_SANDBOX=false`, paste live merchant ID/secret, re-test with a real small payment and a refund.
- Confirm the notify URL is reachable from PayHere (not blocked by Cloudflare bot rules — allowlist PayHere IPs if needed).

## 6. Post-deploy smoke test

Register → verify OTP → add address → add to cart → checkout COD (total = subtotal − discount + delivery charge, delivery-charge line on the bill in My Orders) → super admin confirms the order at `/super-admin/login` → status flows to Delivered → referral link registers a second test account. Full list: `docs/TESTING_CHECKLIST.md`.

**Separate super-admin portal:** deploy the customer store at `https://bfresh.lk` and reach the portal only by going directly to `https://bfresh.lk/super-admin/login`. It is not linked from any customer page; do not add a link to it in the storefront.
