-- Budget Fresh — 004_delivery_charge_on_bill_2026-12-08
--
-- Correction 2026-12-08 (Kishor), superseding migration 003 (free delivery,
-- made earlier the same day): delivery charges MUST be added on the bill.
--   * Delivery IS charged again: LKR 60 first km + LKR 35 per additional km,
--     partial km rounded up (ceil). Total = subtotal − discount + delivery_fee.
--   * The charge is shown as a delivery-charge line on the order bill /
--     invoice / My Orders receipt.
--   * Delivery prices/rates are NOT shown in the frontend shop: no delivery
--     calculator card, no per-km price examples, no delivery fee line in the
--     shop/cart/checkout summary — only the final total there.
--   * The super-admin portal stays separate (/super-admin, super_admin only)
--     and is not linked from the customer store; its settings may show the
--     rates internally.
--
-- This migration drops the free-delivery constraint added in 003 and
-- restores the original guard from 001_init.sql: delivery_fee >= 0 and
-- total = subtotal − discount + delivery_fee (that CHECK already exists
-- in 001, so it is not re-added here).
--
-- Apply AFTER 003:  npx supabase db push

ALTER TABLE orders
  DROP CONSTRAINT IF EXISTS orders_delivery_fee_free;

COMMENT ON COLUMN orders.delivery_fee IS
  '2026-12-08 (corrected): delivery charge added on the bill — 60 + (ceil(km)-1)*35, partial km rounded up. Shown on the bill/invoice; rates are NOT shown in the frontend shop.';
