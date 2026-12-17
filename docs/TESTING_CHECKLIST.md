# Testing Checklist — Budget Fresh

**Do not claim production readiness until every box below passes with real credentials.**

## Delivery — charged on the bill, rates NOT shown in the frontend (corrected 2026-12-08, superseding free delivery)

- [ ] Delivery IS charged: fee = 60 + (ceil(km) − 1) × 35, partial km rounded up; total = subtotal − discount + delivery fee
- [ ] `priceOrder(...)` with distance 3.2 km returns `deliveryFee: 165`, `billableKm: 4`; e.g. subtotal 720 → total 885
- [ ] `customerDeliveryFee(3.2)` returns `{ fee: 165, billableKm: 4, freeDelivery: false }`
- [ ] An order created via POST /api/orders has `delivery_fee > 0`, `delivery_distance_km` and `delivery_billable_km` stored in the DB (migration 004 drops the 003 `orders_delivery_fee_free` constraint)
- [ ] My Orders bill shows the breakdown: subtotal, delivery charge, discount, total
- [ ] No customer shop/cart/checkout page shows delivery rates: no delivery calculator card, no per-km prices, no delivery fee line in the shop/cart/checkout summary — only the final total there (grep the customer pages for `Rs 60`, `60 first`, `per km` → zero matches)
- [ ] No customer page links to `/admin` or `/super-admin` (grep: zero matches in `app/` customer pages, layout, cart, checkout, account, referrals)

## Delivery formula (live pricing — test first, no credentials needed)

- [ ] `calculateDeliveryFee(1)` = Rs 60; `(2)` = 95; `(3)` = 130; `(4)` = 165; `(5)` = 200
- [ ] Partial km rounded UP: 1.2 km → 95; 2.1 km → 130; 0.4 km → 60
- [ ] Negative / NaN distance throws

## Auth & security

- [ ] Register with valid data → customer row + referral code `BFxxxxx` created; email + mobile OTP sent
- [ ] Register with duplicate email/phone → rejected
- [ ] 6th failed login in 15 min → 429 with retry-after; correct login afterwards still works after lockout expires
- [ ] Forgot password: reset link sent; old password stops working after reset; reset link single-use
- [ ] Non-super-admin cannot open `/super-admin/*` (403); super admin without MFA cannot open `/super-admin/*`; customer login cannot enter the portal — use `/super-admin/login`
- [ ] Product manager cannot change order statuses outside their role; order manager cannot change prices
- [ ] RLS: customer A cannot read customer B's orders/addresses via the anon key (test with two accounts)

## Catalogue & prices

- [ ] Super admin changes a price at `/super-admin/products` → customer site shows the new price on next load; `product_price_history` has the old/new price + admin
- [ ] Bulk CSV import: valid file updates all rows; one bad row (unknown slug / selling > market / negative stock) is rejected and reported, other rows still apply
- [ ] Out-of-stock product cannot be added to cart; quantity above stock is rejected at checkout

## Cart & checkout

- [ ] Cart subtotal shown; checkout shows subtotal and final total only (no delivery line, no rates) and total = subtotal − discount + delivery charge; **tampering with the browser-sent total does not change the order total** (server recalculates)
- [ ] Checkout needs a mappable address for pricing — an unmappable address is rejected (422) rather than charged a wrong fee; the order is created with delivery_fee from the formula
- [ ] Two simultaneous checkouts for the last unit of a product → only one succeeds (stock never goes negative)
- [ ] Order number is unique; `order_items.unit_price` stays at the price at confirmation even if the admin changes the price afterwards
- [ ] Minimum order (Rs 500) enforced server-side; delivery_fee is added on top of it

## Payments

- [ ] COD order: status `received`, payment `pending`
- [ ] PayHere sandbox: complete a payment → notify callback verifies md5sig → order `paid` + `confirmed`
- [ ] Forged notify (wrong md5sig) → 403, order stays unpaid
- [ ] Notify with wrong amount → 400, order stays unpaid
- [ ] PayHere live: one real small payment + refund, then switch back to sandbox if needed

## Referrals

- [ ] New customer gets link `https://bfresh.lk/register?ref=BFxxxxx`; WhatsApp share opens with the link
- [ ] Friend registers via link → `referrals` row created; attribution cannot be changed (DB trigger rejects updates)
- [ ] Friend's COD order delivered / PayHere order paid → referral becomes `qualified`
- [ ] Friend's order cancelled/refunded → referral stays `pending`
- [ ] 5th qualified referral → `rewards` row (free grocery bag) created; admin can mark it distributed
- [ ] Self-referral and same-phone referral are flagged for admin review

## Orders & notifications

- [ ] Status flow Received → Confirmed → Preparing → Out for Delivery → Delivered visible in My Orders
- [ ] SMS/email sent on order confirmation and delivery (once the provider is configured)

## Performance / SEO / mobile

- [ ] Lighthouse mobile ≥ 90 performance on `/` and `/shop`; images lazy-loaded
- [ ] Site works on a 360px-wide phone; checkout completable on mobile
- [ ] `npm run build` and `npm run typecheck` pass clean
