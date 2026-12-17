import { requireSuperAdmin } from '@/lib/auth/helpers';
import { createServiceClient } from '@/lib/supabase/server';

// Admin referral management: view every referral, who referred whom,
// qualifying purchases, approve/reject suspicious referrals, record gift distribution.
// Approve/reject posts to POST /api/super-admin/referrals/[id].
export default async function AdminReferralsPage() {
  try { await requireSuperAdmin(); }
  catch (e: any) { return <p className="text-red-700">Access denied: {e.message}</p>; }
  const db = createServiceClient();
  const { data: referrals } = await db.from('referrals').select('*, referrer:referrer_id(full_name, email), referred:referred_id(full_name, email), qualifying_order:qualifying_order_id(order_number, status)').order('created_at', { ascending: false }).limit(200);
  const { data: rewards } = await db.from('rewards').select('*, customers(full_name)').order('created_at', { ascending: false });
  return (
    <div>
      <h1 className="text-3xl font-bold">Referral Management</h1>
      <h2 className="mt-6 text-xl font-bold">All referrals</h2>
      <ul className="mt-3 space-y-3">{(referrals ?? []).map((r: any) => (
        <li key={r.id} className="rounded-xl border p-4 text-sm">
          <p><strong>{r.referrer?.full_name}</strong> referred <strong>{r.referred?.full_name}</strong> ({r.referred?.email}) — code {r.referral_code}</p>
          <p className="text-gray-500">Status: <strong>{r.status}</strong>{r.qualifying_order ? ` · Qualifying order ${r.qualifying_order.order_number} (${r.qualifying_order.status})` : ''}{r.fraud_flags?.length ? ` · ⚠ Flags: ${r.fraud_flags.join(', ')}` : ''}</p>
          <form method="post" action={`/api/super-admin/referrals/${r.id}`} className="mt-2 flex gap-2">
            <button name="action" value="approve" className="rounded-lg bg-fresh-600 px-3 py-1 font-semibold text-white">Approve</button>
            <button name="action" value="reject" className="rounded-lg border px-3 py-1 font-semibold">Reject (suspicious)</button>
          </form>
        </li>
      ))}</ul>
      <h2 className="mt-8 text-xl font-bold">Free grocery bag rewards</h2>
      <ul className="mt-3 space-y-2">{(rewards ?? []).map((w: any) => (
        <li key={w.id} className="rounded-xl border p-3 text-sm">{w.customers?.full_name} — {w.reward_type} — <strong>{w.status}</strong></li>
      ))}</ul>
    </div>
  );
}
