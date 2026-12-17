import { requireSuperAdmin } from '@/lib/auth/helpers';
import { createServiceClient } from '@/lib/supabase/server';
import { formatLKR } from '@/lib/constants';

// Product management: list + inline price/stock update. Every update posts to
// POST /api/super-admin/products/[id]/price, which validates, sets app.admin_id /
// app.price_reason, and relies on the DB trigger to write product_price_history.
export default async function AdminProductsPage() {
  try { await requireSuperAdmin(); }
  catch (e: any) { return <p className="text-red-700">Access denied: {e.message}</p>; }
  const db = createServiceClient();
  const { data: products } = await db.from('products').select('*, categories(name_en)').order('name_en');
  const { data: categories } = await db.from('categories').select('*').order('sort_order');
  return (
    <div>
      <h1 className="text-3xl font-bold">Products &amp; Daily Prices</h1>
      <p className="mt-2 text-sm text-gray-600">Change a price here and it updates on the customer website immediately. Every change is recorded in Price History with who changed it and why.</p>
      <form method="post" action="/api/super-admin/products" className="mt-6 grid max-w-2xl gap-3 rounded-xl border p-4">
        <h2 className="font-bold">Add product</h2>
        <select name="category_id" required className="rounded-lg border px-3 py-2">{(categories ?? []).map((c: any) => <option key={c.id} value={c.id}>{c.name_en}</option>)}</select>
        <input name="name_en" placeholder="Name (English)" required className="rounded-lg border px-3 py-2" />
        <input name="unit" placeholder="Unit, e.g. 1 kg" required className="rounded-lg border px-3 py-2" />
        <div className="grid grid-cols-3 gap-3">
          <input name="market_price" type="number" step="0.01" placeholder="Market price (LKR)" className="rounded-lg border px-3 py-2" />
          <input name="selling_price" type="number" step="0.01" placeholder="Selling price (LKR)" required className="rounded-lg border px-3 py-2" />
          <input name="stock_quantity" type="number" placeholder="Stock" required className="rounded-lg border px-3 py-2" />
        </div>
        <button className="rounded-lg bg-fresh-600 px-4 py-2 font-semibold text-white">Add Product</button>
        <p className="text-xs text-gray-500">Product images: upload to Supabase Storage bucket <code>product-images</code> and paste the public URL in the edit form. Bulk price changes: use the CSV import — see scripts/bulk-price-import.example.csv.</p>
      </form>
      <table className="mt-6 w-full text-sm">
        <thead><tr className="text-left"><th className="p-2">Product</th><th className="p-2">Category</th><th className="p-2">Market</th><th className="p-2">Selling</th><th className="p-2">Stock</th><th className="p-2">Active</th></tr></thead>
        <tbody>{(products ?? []).map((p: any) => (
          <tr key={p.id} className="border-t">
            <td className="p-2 font-medium">{p.name_en}</td><td className="p-2">{p.categories?.name_en}</td>
            <td className="p-2">{p.market_price ? formatLKR(p.market_price) : '—'}</td><td className="p-2 font-bold">{formatLKR(p.selling_price)}</td>
            <td className="p-2">{p.stock_quantity}</td><td className="p-2">{p.is_active ? 'Yes' : 'No'}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
