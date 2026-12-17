import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import ProductCard from '@/components/ProductCard';

// Server Component: reads live prices from Supabase — prices updated daily appear immediately.
export default async function HomePage() {
  // Before Supabase is connected the shop still loads (no products yet)
  // instead of crashing — products appear once the database keys are set.
  let products: any[] = [];
  let categories: any[] = [];
  if (isSupabaseConfigured()) {
    const supabase = createClient();
    const { data: productRows } = await supabase
      .from('products').select('*').eq('is_active', true).order('is_special_offer', { ascending: false }).limit(12);
    const { data: categoryRows } = await supabase.from('categories').select('*').eq('is_active', true).order('sort_order');
    products = productRows ?? [];
    categories = categoryRows ?? [];
  }

  return (
    <div className="space-y-12">
      <section className="rounded-2xl bg-fresh-600 px-6 py-12 text-white">
        <h1 className="text-3xl font-bold sm:text-5xl">Save More. Live Fresh.</h1>
        <p className="mt-3 max-w-xl">Fresh vegetables, fruits, rice and daily groceries at prices lower than the market — delivered to your door across Sri Lanka.</p>
        <div className="mt-6 flex gap-3">
          <a href="/shop" className="rounded-lg bg-accent px-5 py-3 font-bold text-gray-900">Shop Today&apos;s Best Prices</a>
          <a href="/referrals" className="rounded-lg border border-white px-5 py-3 font-semibold">Refer 5 Friends — Get a Free Grocery Bag</a>
        </div>
        <p className="mt-4 text-sm text-fresh-100">Delivered to your door · Colombo within 24 hours · Outside Colombo in 3 working days · COD &amp; PayHere</p>
      </section>

      <section>
        <h2 className="text-2xl font-bold">Shop by Category</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {(categories ?? []).map((c) => (
            <a key={c.id} href={`/shop?category=${c.slug}`} className="rounded-full border px-4 py-2 text-sm font-medium hover:border-fresh-600 hover:text-fresh-700">{c.name_en}</a>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold">Today&apos;s Best Prices</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {(products ?? []).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
        <p className="mt-3 text-sm text-gray-500">Add-to-cart on this page calls POST /api/cart (server-validated). Full cart flow lives in /cart and /checkout.</p>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        <div className="rounded-xl bg-fresh-50 p-6"><h3 className="font-bold">Referral Rewards — 5 Friends Challenge</h3><p className="mt-2 text-sm">Invite 5 friends. When each completes a purchase, you get one FREE grocery bag.</p><a href="/referrals" className="mt-3 inline-block font-semibold text-fresh-700">Get your referral link →</a></div>
        <div className="rounded-xl bg-fresh-50 p-6"><h3 className="font-bold">Delivery to Your Door</h3><p className="mt-2 text-sm">Your order is delivered to your door. The delivery charge is added on your bill — see the full breakdown in My Orders after you order.</p><a href="/checkout" className="mt-3 inline-block font-semibold text-fresh-700">Checkout →</a></div>
        <div className="rounded-xl bg-fresh-50 p-6"><h3 className="font-bold">Customer Reviews</h3><p className="mt-2 text-sm">“Fresh vegetables, honest prices, on time.” — Reviews are collected after delivery as part of the order flow.</p></div>
      </section>

      <section>
        <h2 className="text-2xl font-bold">Contact &amp; Support</h2>
        <p className="mt-2 text-sm text-gray-600">Email: support@bfresh.lk · Phone/WhatsApp: +94 77 000 0000 (replace with the store&apos;s real number before launch) · Colombo, Sri Lanka</p>
        <p className="mt-1 text-xs text-gray-500">All prices in LKR. The delivery charge is added on your bill.</p>
      </section>
    </div>
  );
}
