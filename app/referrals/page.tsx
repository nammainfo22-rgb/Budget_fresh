import { getCurrentCustomer } from '@/lib/auth/helpers';
import { createClient } from '@/lib/supabase/server';
import { referralLink, whatsappShareUrl, referralProgress } from '@/lib/referral';
import { REFERRAL_TARGET } from '@/lib/constants';

// Referral dashboard: invited / registered / purchased / remaining / reward status / redemption history.
export default async function ReferralsPage() {
  const customer = await getCurrentCustomer();
  if (!customer) return <p>Please <a className="font-semibold text-fresh-700" href="/auth/login">log in</a> to see your referral link.</p>;
  const supabase = createClient();
  const { data: referrals } = await supabase.from('referrals').select('*').eq('referrer_id', customer.id).order('created_at', { ascending: false });
  const { data: rewards } = await supabase.from('rewards').select('*').eq('customer_id', customer.id).order('created_at', { ascending: false });
  const progress = referralProgress((referrals ?? []).map((r: any) => ({ status: r.status })));
  const link = referralLink(customer.referral_code);

  return (
    <div>
      <h1 className="text-3xl font-bold">Refer &amp; Earn — 5 Friends Challenge</h1>
      <p className="mt-2">Share your link with 5 friends. When each friend registers and completes a purchase, you get <strong>one FREE grocery bag</strong>.</p>
      <div className="mt-6 rounded-xl border p-4">
        <p className="text-sm text-gray-500">Your referral link</p>
        <p className="break-all font-mono font-semibold">{link}</p>
        <div className="mt-3 flex gap-2">
          <a href={whatsappShareUrl(customer.referral_code)} target="_blank" rel="noreferrer" className="rounded-lg bg-fresh-600 px-4 py-2 font-semibold text-white">Share on WhatsApp</a>
          <span className="rounded-lg border px-4 py-2 text-sm text-gray-500">Copy the link above to share anywhere else.</span>
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-xl bg-fresh-50 p-4"><p className="text-2xl font-bold">{progress.registered}</p><p className="text-sm">Friends registered</p></div>
        <div className="rounded-xl bg-fresh-50 p-4"><p className="text-2xl font-bold">{progress.purchased}</p><p className="text-sm">Completed purchases</p></div>
        <div className="rounded-xl bg-fresh-50 p-4"><p className="text-2xl font-bold">{progress.remaining}</p><p className="text-sm">Purchases remaining (of {REFERRAL_TARGET})</p></div>
        <div className="rounded-xl bg-fresh-50 p-4"><p className="text-2xl font-bold">{progress.rewardEarned ? '🎉 Earned!' : 'Pending'}</p><p className="text-sm">Reward status</p></div>
      </div>
      <h2 className="mt-8 text-xl font-bold">Your referrals</h2>
      <ul className="mt-3 space-y-2">{(referrals ?? []).map((r: any) => (
        <li key={r.id} className="flex justify-between rounded-xl border p-3"><span>Friend registered {new Date(r.created_at).toLocaleDateString('en-LK')}</span><span className="font-semibold capitalize">{r.status}</span></li>
      ))}</ul>
      <h2 className="mt-8 text-xl font-bold">Reward history</h2>
      <ul className="mt-3 space-y-2">{(rewards ?? []).map((w: any) => (
        <li key={w.id} className="flex justify-between rounded-xl border p-3"><span>Free grocery bag ({w.qualifying_referrals_count} referrals)</span><span className="font-semibold capitalize">{w.status}</span></li>
      ))}</ul>
      <p className="mt-4 text-xs text-gray-500">Only successfully paid or confirmed completed orders count. Cancelled and refunded orders do not qualify. Referral attribution is permanent and cannot be changed.</p>
    </div>
  );
}
