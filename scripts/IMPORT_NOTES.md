# Bulk Price Import — notes

## File format

CSV (or an Excel sheet exported to CSV) with exactly these columns, in this order:

| Column | Required | Rules |
|---|---|---|
| `slug` | yes | Must match an existing `products.slug` exactly (e.g. `red-onions-1kg`). Unknown slugs are rejected, never created. |
| `selling_price` | yes | LKR, number > 0, ≤ `market_price` when a market price is given. This is the price customers pay. |
| `market_price` | no | LKR, number > 0, ≥ `selling_price`. Blank = leave unchanged. |
| `stock_quantity` | no | Integer ≥ 0. Blank = leave unchanged. |
| `reason` | no | Free text (max 200 chars), e.g. `daily price update 2026-12-08`. Recorded in `product_price_history`. |

All prices are in **LKR only**. Never use ₹ or any other currency symbol in the file.

## Validation (applied per row, before any write)

1. `slug` exists in `products`; `selling_price` is a positive number; `selling_price ≤ market_price`.
2. `stock_quantity`, if present, is an integer ≥ 0.
3. Rows failing validation are **skipped and listed in the import report**; valid rows still apply. The import never half-applies a single row, and never creates products.
4. Every applied row writes one `product_price_history` row (old/new price, admin, reason) and one `audit_logs` row (`price.bulk_import`).

## How to run

There is no auto-run on upload: an admin runs the import from a trusted machine
with the service-role key, e.g. with a small script that reads the CSV, validates
each row with `priceUpdateSchema` (`lib/validation.ts`), then calls
`POST /api/super-admin/products/[id]/price` per row (or the equivalent service-role
update + `product_price_history` insert inside one transaction). Keep the script
and the CSV off the web server and out of git — only the example file lives in
this repo.

## Example

See `bulk-price-import.example.csv` in this folder (4 rows, matching slugs from
`supabase/migrations/002_seed.sql`).
