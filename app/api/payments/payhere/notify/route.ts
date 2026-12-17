import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { verifyNotifySignature, isSuccessfulPayment, type PayHereNotifyBody } from '@/lib/payhere';
import { orderQualifiesForReferral } from '@/lib/referral';

/**
 * POST /api/payments/payhere/notify — PayHere server callback.
 *  1. Verify md5sig against PAYHERE_MERCHANT_SECRET (timing-safe).
 *  2. Verify the amount matches the order total (never trust the callback amount alone).
 *  3. Only then mark the order paid, record the payment, and qualify referrals.
 * Unverified callbacks are logged and ignored — the order stays unpaid.
 */
export async function POST(request: Request) {
  const form = await request.formData();
  const body = Object.fromEntries(form.entries()) as unknown as PayHereNotifyBody;
  const secret = process.env.PAYHERE_MERCHANT_SECRET;
  const db = createServiceClient();
  if (!secret || !verifyNotifySignature(body, secret)) {
    await db.from('audit_logs').insert({ actor_type: 'payhere', action: 'payment.callback_signature_failed', new_values: { order_id: body.order_id } });
    return NextResponse.json({ error: 'Invalid signature' }, { status: 403 });
  }
  const { data: order } = await db.from('orders').select('*, customers(*)').eq('order_number', body.order_id).single();
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  if (Number(body.payhere_amount) !== Number(order.total) || body.payhere_currency !== 'LKR') {
    await db.from('audit_logs').insert({ actor_type: 'payhere', action: 'payment.callback_amount_mismatch', record_id: order.id, new_values: { expected: order.total, received: body.payhere_amount } });
    return NextResponse.json({ error: 'Amount mismatch' }, { status: 400 });
  }
  const success = isSuccessfulPayment(body.status_code);
  await db.from('payments').insert({
    order_id: order.id, method: 'payhere', payhere_payment_id: body.payment_id,
    payhere_order_id: body.order_id, amount: Number(body.payhere_amount), currency: 'LKR',
    status: success ? 'paid' : 'failed', signature_verified: true, raw_callback: body,
  });
  if (success) {
    await db.from('orders').update({ payment_status: 'paid', status: 'confirmed' }).eq('id', order.id);
    // Referral qualification: this paid order may qualify the customer's referrer.
    const { data: referral } = await db.from('referrals').select('*').eq('referred_id', order.customer_id).eq('status', 'pending').single();
    if (referral && orderQualifiesForReferral('confirmed', 'paid')) {
      await db.from('referrals').update({ status: 'qualified', qualifying_order_id: order.id, qualified_at: new Date().toISOString() }).eq('id', referral.id);
      const { count } = await db.from('referrals').select('*', { count: 'exact', head: true }).eq('referrer_id', referral.referrer_id).in('status', ['qualified', 'rewarded']);
      if ((count ?? 0) >= 5) {
        await db.from('rewards').insert({ customer_id: referral.referrer_id, qualifying_referrals_count: count, status: 'pending' });
        await db.from('referrals').update({ status: 'rewarded' }).eq('referrer_id', referral.referrer_id).eq('status', 'qualified');
      }
    }
  }
  return NextResponse.json({ ok: true });
}
