# Super-Admin Guide — Budget Fresh

> **Separate portal (2026-12-08):** the super-admin portal lives at `/super-admin` with its own login at `/super-admin/login`. It is NOT shown in or linked from the customer portal. Only role `super_admin` (with MFA) may enter it.

## Getting admin access

1. The super admin creates your account in Supabase Auth and adds a row to `admin_users` with your email and role (`super_admin`, `product_manager`, `order_manager`, `delivery_manager`).
2. **Enable MFA (TOTP) in your Supabase Auth profile — admin login is blocked until `mfa_enabled` is true.**
3. Log in at `/super-admin/login` (NOT the customer login at `/auth/login`).

## Daily price updates (no developer needed)

1. Go to **Super-Admin → Products & Prices** (`/super-admin/products`).
2. Find the product and change its selling price via **POST /api/super-admin/products/[id]/price** (or the bulk import below). The new price appears on the customer site immediately.
3. Every change is recorded in `product_price_history` (old/new price, who, when, reason) and in `audit_logs`.
4. Prices already locked into confirmed orders never change — `order_items.unit_price` is a snapshot.

## Bulk Excel / CSV price import

1. Copy `scripts/bulk-price-import.example.csv` and fill it in (columns: `slug`, `selling_price`, `market_price`, `stock_quantity`, `reason`).
2. Validate it first — see `scripts/IMPORT_NOTES.md` (required columns, LKR only, selling ≤ market, stock ≥ 0, unknown slugs rejected, no partial imports).
3. Run the import from the admin machine with the service-role key (script interface described in `scripts/IMPORT_NOTES.md`). Each row updates one product and writes one `product_price_history` row; failed rows are reported and skipped, never half-applied.

## Orders

- **Super-Admin → Orders** (`/super-admin/orders`): change status Received → Confirmed → Preparing → Out for Delivery → Delivered (or Cancelled). Assign a delivery manager per order. Every change is audit-logged; customers see the new status in My Orders.
- COD orders are paid on delivery; PayHere orders only become `paid` after the verified server callback.

## Referrals — 5 Friends Challenge

- **Super-Admin → Referrals** (`/super-admin/referrals`) lists every referral: who referred whom, code used, qualifying order, fraud flags (same phone/email/device, circular referral).
- **Approve** a flagged referral only after checking the two accounts are genuinely different people; **Reject** suspicious ones — rejected referrals never count toward the 5.
- When a customer reaches 5 qualified referrals, a `rewards` row (free grocery bag, status `pending`) is created automatically. Mark it `approved` → `redeemed` → `distributed` as the bag is handed over, recording who distributed it. Gift cost is recorded in Reports as referral gift expense.

## Delivery settings — charged on the bill, rates hidden in the shop

- **Super-Admin → Delivery Settings** (`/super-admin/settings`): base charge (Rs 60), additional km charge (Rs 35), minimum order (Rs 500), free-delivery threshold, store address/coordinates. These rates are LIVE: every order is charged 60 + (ceil(km) − 1) × additional, partial km rounded up, calculated server-side from the road distance. The fee is added to the bill total and shown as a delivery-charge line on the bill/invoice (My Orders). Delivery rates are NOT shown in the frontend shop/cart/checkout — only the final total is shown there. (Corrected 2026-12-08, superseding the free-delivery change earlier the same day.)

## Reports

- **Super-Admin → Reports** (`/super-admin/reports`): total revenue, best sellers; delivery revenue is the sum of delivery charges added on bills. CSV export at `/api/super-admin/reports/export?format=csv` (super admin only).
