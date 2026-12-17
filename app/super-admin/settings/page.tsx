import { requireSuperAdmin } from '@/lib/auth/helpers';
import { createServiceClient } from '@/lib/supabase/server';

// Delivery settings (singleton row id=1) — LIVE customer pricing.
// Corrected 2026-12-08: delivery IS charged (60 + (ceil(km)−1)×35) and
// added to the bill total. Rates are shown here, in the super-admin
// portal only — they are NOT shown in the frontend shop/cart/checkout.
// Posts to POST /api/super-admin/settings.
export default async function AdminSettingsPage() {
  try { await requireSuperAdmin(); }
  catch (e: any) { return <p className="text-red-700">Access denied: {e.message}</p>; }
  const db = createServiceClient();
  const { data: s } = await db.from('delivery_settings').select('*').eq('id', 1).single();
  return (
    <div>
      <h1 className="text-3xl font-bold">Delivery Settings</h1>
      <form method="post" action="/api/super-admin/settings" className="mt-6 grid max-w-xl gap-3">
        <label className="block">Base charge — first km (LKR)<input name="base_charge" type="number" step="0.01" defaultValue={s?.base_charge} required className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
        <label className="block">Additional km charge (LKR)<input name="additional_km_charge" type="number" step="0.01" defaultValue={s?.additional_km_charge} required className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
        <label className="block">Minimum order amount (LKR)<input name="min_order_amount" type="number" step="0.01" defaultValue={s?.min_order_amount} required className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
        <label className="block">Free delivery threshold (LKR, blank = none)<input name="free_delivery_threshold" type="number" step="0.01" defaultValue={s?.free_delivery_threshold ?? ''} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
        <label className="block">Store address<input name="store_address" defaultValue={s?.store_address} required className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">Store latitude<input name="store_latitude" type="number" step="0.0000001" defaultValue={s?.store_latitude} required className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
          <label className="block">Store longitude<input name="store_longitude" type="number" step="0.0000001" defaultValue={s?.store_longitude} required className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
        </div>
        <button className="rounded-lg bg-fresh-600 px-4 py-2 font-semibold text-white">Save Settings</button>
      </form>
      <p className="mt-4 text-sm text-gray-600">Live formula (charged on every order, shown on the bill): fee = base + (ceil(distance km) − first km) × additional charge. Partial kilometres are always rounded up. These rates are shown in this super-admin portal only — never in the frontend shop.</p>
    </div>
  );
}
