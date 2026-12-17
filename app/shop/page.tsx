import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import ProductCard from '@/components/ProductCard';

// ?category=<slug>&q=<search> — search + category filter, server-side against live DB prices.
export default async function ShopPage({ searchParams }: { searchParams: { category?: string; q?: string } }) {
  let products: any[] = [];
  let categories: any[] = [];
  if (isSupabaseConfigured()) {
    const supabase = createClient();
    let query = supabase.from('products').select('*, categories!inner(slug, name_en)').eq('is_active', true);
    if (searchParams.category) query = query.eq('categories.slug', searchParams.category);
    if (searchParams.q) query = query.ilike('name_en', `%${searchParams.q}%`);
    const { data: productRows } = await query.order('name_en');
    const { data: categoryRows } = await supabase.from('categories').select('*').eq('is_active', true).order('sort_order');
    products = productRows ?? [];
    categories = categoryRows ?? [];
  }

  return (
    <div>
      <h1 className="text-3xl font-bold">Shop Groceries</h1>
      <form method="get" className="mt-4 flex gap-2">
        <input name="q" defaultValue={searchParams.q ?? ''} placeholder="Search products…" className="flex-1 rounded-lg border px-3 py-2" />
        <button className="rounded-lg bg-fresh-600 px-4 py-2 font-semibold text-white">Search</button>
      </form>
      <div className="mt-4 flex flex-wrap gap-2">
        <a href="/shop" className="rounded-full border px-4 py-2 text-sm">All</a>
        {(categories ?? []).map((c) => (
          <a key={c.id} href={`/shop?category=${c.slug}`} className="rounded-full border px-4 py-2 text-sm">{c.name_en}</a>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {(products ?? []).map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
      {(products ?? []).length === 0 && <p className="mt-6 text-gray-500">No products found. Try another search or category.</p>}
    </div>
  );
}
