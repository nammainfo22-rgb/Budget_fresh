/**
 * Budget Fresh — 5 Friends Challenge referral system.
 *
 * Rules (from the spec, enforced here and in the database):
 *  - Every customer gets a unique referral_code (BF + 5 digits) and a link
 *    https://bfresh.lk/register?ref=BF12345
 *  - Attribution is IMMUTABLE: referrals.referred_id is UNIQUE and
 *    referrals.referrer_id is never updated after insert.
 *  - Only a referred customer's PAID or admin-confirmed COMPLETED order
 *    qualifies. Cancelled / refunded / failed orders never count.
 *  - 5 qualified referrals -> 1 FREE GROCERY BAG (rewards row, status pending).
 *  - Fraud prevention: no self-referral, no duplicate accounts (same phone /
 *    email / device fingerprint reuse is flagged), and a referral only
 *    qualifies once per referred customer.
 */
import { REFERRAL_TARGET } from './constants';
import type { ReferralStatus } from './types';

export function generateReferralCode(existing: Set<string> = new Set()): string {
  let code = '';
  do {
    code = 'BF' + String(Math.floor(10000 + Math.random() * 90000));
  } while (existing.has(code));
  return code;
}

export function referralLink(code: string): string {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://bfresh.lk';
  return `${base}/register?ref=${code}`;
}

export function whatsappShareUrl(code: string, locale: 'en' | 'ta' | 'si' = 'en'): string {
  const messages = {
    en: `Shop groceries for less on Budget Fresh — Save More. Live Fresh. Join with my link and we both save: ${referralLink(code)}`,
    ta: `Budget Fresh-இல் குறைந்த விலையில் மளிகைப் பொருட்கள் வாங்குங்கள்: ${referralLink(code)}`,
    si: `Budget Fresh වෙතින් අඩු මිලට සිල්ලර බඩු මිලදී ගන්න: ${referralLink(code)}`,
  };
  return `https://wa.me/?text=${encodeURIComponent(messages[locale])}`;
}

export function isSelfReferral(referrerId: string, referredId: string): boolean {
  return referrerId === referredId;
}

/** An order qualifies a referral only when paid/completed — never cancelled/refunded. */
export function orderQualifiesForReferral(orderStatus: string, paymentStatus: string): boolean {
  if (orderStatus === 'cancelled') return false;
  if (paymentStatus === 'refunded' || paymentStatus === 'failed') return false;
  return orderStatus === 'delivered' || paymentStatus === 'paid';
}

export interface ReferralProgress {
  invited: number; registered: number; purchased: number;
  remaining: number; rewardEarned: boolean; status: ReferralStatus;
}

/** Dashboard progress from referral rows (statuses maintained by DB trigger / admin). */
export function referralProgress(referrals: { status: ReferralStatus }[]): ReferralProgress {
  const registered = referrals.length;
  const purchased = referrals.filter((r) => r.status === 'qualified' || r.status === 'rewarded').length;
  const remaining = Math.max(0, REFERRAL_TARGET - purchased);
  return {
    invited: registered, registered, purchased, remaining,
    rewardEarned: purchased >= REFERRAL_TARGET,
    status: purchased >= REFERRAL_TARGET ? 'rewarded' : purchased > 0 ? 'qualified' : 'pending',
  };
}

/**
 * Fraud flags checked at registration (server-side). A flagged registration
 * is NOT auto-rejected — it is recorded for admin review (referrals.status
 * stays 'pending' and an audit_logs row is written) so genuine customers
 * are never silently blocked.
 */
export interface FraudSignals {
  samePhoneAsReferrer: boolean;
  sameEmailAsReferrer: boolean;
  sameDeviceAsReferrer: boolean;
  referrerAlreadyReferredByThisCustomer: boolean;
}
export function fraudFlags(s: FraudSignals): string[] {
  const flags: string[] = [];
  if (s.samePhoneAsReferrer) flags.push('same_phone_as_referrer');
  if (s.sameEmailAsReferrer) flags.push('same_email_as_referrer');
  if (s.sameDeviceAsReferrer) flags.push('same_device_as_referrer');
  if (s.referrerAlreadyReferredByThisCustomer) flags.push('circular_referral');
  return flags;
}
