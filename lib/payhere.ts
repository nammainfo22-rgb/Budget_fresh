/**
 * Budget Fresh — PayHere integration (server-side only).
 *
 * PayHere checkout flow:
 *  1. Server creates the order (status 'received', payment_status 'pending')
 *     and builds a signed checkout payload (md5 of merchant_id + order_id +
 *     amount + currency + md5(merchant_secret), upper-cased — PayHere spec).
 *  2. Customer pays on PayHere's hosted page.
 *  3. PayHere POSTs to /api/payments/payhere/notify. The handler MUST verify
 *     the md5sig signature against the merchant secret BEFORE marking any
 *     order paid (see app/api/payments/payhere/notify/route.ts — implemented
 *     in the route handler; this module holds the pure verification logic).
 *
 * NO merchant credentials are invented here. PAYHERE_MERCHANT_ID,
 * PAYHERE_MERCHANT_SECRET and PAYHERE_APP_ID must be supplied by the store
 * owner from the PayHere merchant dashboard (.env.example). Until they are
 * set, online payment is disabled and checkout offers Cash on Delivery only.
 */
import crypto from 'crypto';

export const PAYHERE_CURRENCY = 'LKR';

export function payhereEnabled(): boolean {
  return Boolean(process.env.PAYHERE_MERCHANT_ID && process.env.PAYHERE_MERCHANT_SECRET);
}

export function payhereCheckoutUrl(): string {
  return process.env.PAYHERE_SANDBOX === 'true'
    ? 'https://sandbox.payhere.lk/pay/checkout'
    : 'https://www.payhere.lk/pay/checkout';
}

/** md5 hex, upper-cased — PayHere hash format. */
export function md5Upper(input: string): string {
  return crypto.createHash('md5').update(input).digest('hex').toUpperCase();
}

/**
 * Checkout hash: md5( merchant_id + order_id + amount(2dp) + currency +
 * md5(merchant_secret).toUpperCase() ).toUpperCase()
 */
export function checkoutHash(merchantId: string, merchantSecret: string, orderId: string, amount: number): string {
  const secretHash = md5Upper(merchantSecret);
  return md5Upper(`${merchantId}${orderId}${amount.toFixed(2)}${PAYHERE_CURRENCY}${secretHash}`);
}

export interface PayHereCheckoutPayload {
  merchant_id: string; return_url: string; cancel_url: string; notify_url: string;
  order_id: string; items: string; currency: string; amount: string;
  first_name: string; last_name: string; email: string; phone: string;
  address: string; city: string; country: string; hash: string;
}

export function buildCheckoutPayload(args: {
  orderId: string; orderNumber: string; amount: number;
  firstName: string; lastName: string; email: string; phone: string; address: string; city: string;
}): PayHereCheckoutPayload | null {
  const merchantId = process.env.PAYHERE_MERCHANT_ID;
  const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET;
  if (!merchantId || !merchantSecret) return null; // online payment not configured
  return {
    merchant_id: merchantId,
    return_url: process.env.PAYHERE_RETURN_URL ?? '',
    cancel_url: process.env.PAYHERE_CANCEL_URL ?? '',
    notify_url: process.env.PAYHERE_NOTIFY_URL ?? '',
    order_id: args.orderNumber,
    items: `Budget Fresh order ${args.orderNumber}`,
    currency: PAYHERE_CURRENCY,
    amount: args.amount.toFixed(2),
    first_name: args.firstName, last_name: args.lastName,
    email: args.email, phone: args.phone,
    address: args.address, city: args.city, country: 'Sri Lanka',
    hash: checkoutHash(merchantId, merchantSecret, args.orderNumber, args.amount),
  };
}

export interface PayHereNotifyBody {
  merchant_id: string; order_id: string; payment_id: string;
  payhere_amount: string; payhere_currency: string; status_code: string; md5sig: string;
  [key: string]: string | undefined;
}

/**
 * Verify a PayHere server callback. Signature:
 * md5( merchant_id + order_id + payhere_amount + payhere_currency +
 *      status_code + md5(merchant_secret).toUpperCase() ).toUpperCase()
 * Returns false for ANY mismatch — the order must stay unpaid.
 * status_code '2' = success, '0' = pending, '-1' = cancelled, '-2' = failed, '-3' = charged-back.
 */
export function verifyNotifySignature(body: PayHereNotifyBody, merchantSecret: string): boolean {
  const secretHash = md5Upper(merchantSecret);
  const local = md5Upper(
    `${body.merchant_id}${body.order_id}${body.payhere_amount}${body.payhere_currency}${body.status_code}${secretHash}`,
  );
  // Timing-safe compare so a forged signature cannot be probed byte-by-byte.
  const a = Buffer.from(local); const b = Buffer.from(body.md5sig ?? '');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function isSuccessfulPayment(statusCode: string): boolean {
  return statusCode === '2';
}
