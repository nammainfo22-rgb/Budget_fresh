-- Budget Fresh — 003_free_delivery_2026-12-08
--
-- Decision 2026-12-08 (Kishor): customers pay NO delivery fee.
--  * Customer delivery is FREE (LKR 0) in the customer portal.
--  * Total = subtotal − discount (see lib/pricing.ts).
--  * The old formula (60 + (ceil(km)−1)×35, partial km rounded up) is kept
--    ONLY as an internal / super-admin reference in lib/delivery.ts and in
--    the delivery_settings row; it is never added to a customer order.
--  * The super-admin portal is separate (/super-admin, super_admin only)
--    and is not linked from the customer store.
--
-- This migration enforces free delivery at the database level: every order
-- row must have delivery_fee = 0. The delivery_settings table is retained
-- for the internal reference formula and the minimum-order amount only.
-- The orders.delivery_fee / delivery_distance_km / delivery_billable_km
-- columns are kept (so old rows and reports still read) but are always 0 /
-- NULL for new orders. Do NOT drop them.

ALTER TABLE orders
  ADD CONSTRAINT orders_delivery_fee_free CHECK (delivery_fee = 0);

COMMENT ON CONSTRAINT orders_delivery_fee_free ON orders IS
  '2026-12-08: customer delivery is FREE — delivery_fee must always be 0. The 60 + (ceil(km)-1)*35 formula is internal reference only (lib/delivery.ts).';
