import { getCurrentCustomer } from '@/lib/auth/helpers';
import { createClient } from '@/lib/supabase/server';

export default async function AccountPage() {
  const customer = await getCurrentCustomer();
  if (!customer) return <p>Please <a className="font-semibold text-fresh-700" href="/auth/login">log in</a>.</p>;
  const supabase = createClient();
  const { data: addresses } = await supabase.from('addresses').select('*').eq('customer_id', customer.id).order('is_default', { ascending: false });
  return (
    <div>
      <h1 className="text-3xl font-bold">My Profile</h1>
      <div className="mt-4 rounded-xl border p-4"><p><strong>{customer.full_name}</strong></p><p>{customer.email} · {customer.phone}</p><p className="mt-1 text-sm">Your referral code: <strong>{customer.referral_code}</strong></p></div>
      <h2 className="mt-8 text-xl font-bold">Delivery Addresses</h2>
      <ul className="mt-3 space-y-2">{(addresses ?? []).map((a: any) => (
        <li key={a.id} className="rounded-xl border p-3">{a.label}: {a.address_line1}, {a.city}, {a.district} {a.is_default && '(Default)'}</li>
      ))}</ul>
      <form method="post" action="/api/account/addresses" className="mt-4 grid max-w-xl gap-3">
        <input name="label" placeholder="Label (Home / Office)" required className="rounded-lg border px-3 py-2" />
        <input name="address_line1" placeholder="Street address" required className="rounded-lg border px-3 py-2" />
        <div className="grid grid-cols-2 gap-3"><input name="city" placeholder="City" required className="rounded-lg border px-3 py-2" /><input name="district" placeholder="District" required className="rounded-lg border px-3 py-2" /></div>
        <button className="rounded-lg bg-fresh-600 px-4 py-2 font-semibold text-white">Add Address</button>
      </form>
      <p className="mt-6"><a className="font-semibold text-fresh-700" href="/account/orders">View my orders →</a> · <a className="font-semibold text-fresh-700" href="/referrals">My referrals →</a></p>
    </div>
  );
}
