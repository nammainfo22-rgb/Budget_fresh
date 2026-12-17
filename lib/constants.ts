export const SITE_NAME = 'Budget Fresh';
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://bfresh.lk';
export const CURRENCY = 'LKR';
export const TAGLINE = 'Save More. Live Fresh.';

/** Delivery pricing (LKR) — LIVE customer pricing (corrected 2026-12-08).
 *  Delivery IS charged: LKR 60 first km + LKR 35 per additional km,
 *  partial km rounded up. The charge is added to the bill total and shown
 *  on the bill/invoice, but delivery rates are NOT shown in the frontend
 *  shop/cart/checkout. lib/delivery.ts is the calculator. */
export const DELIVERY_BASE_CHARGE = 60; // first 1 km
export const DELIVERY_PER_ADDITIONAL_KM = 35; // per additional km
export const MIN_ORDER_AMOUNT = 500;

export const REFERRAL_TARGET = 5; // 5 successful referred purchases = 1 free grocery bag
export const REFERRAL_REWARD = 'free_grocery_bag';

export const ORDER_STATUSES = [
  'received', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled',
] as const;

export function formatLKR(amount: number): string {
  return `Rs ${Number(amount).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function referralUrl(code: string): string {
  return `${SITE_URL}/register?ref=${code}`;
}
