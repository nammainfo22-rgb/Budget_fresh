import { NextResponse } from 'next/server';
import { getCurrentCustomer } from '@/lib/auth/helpers';
import { createServiceClient } from '@/lib/supabase/server';
import { addressSchema } from '@/lib/validation';
import { geocodeAddress } from '@/lib/delivery';

/** POST /api/account/addresses — add a delivery address; geocoded server-side so checkout can price delivery. */
export async function POST(request: Request) {
  const customer = await getCurrentCustomer();
  if (!customer) return NextResponse.json({ error: 'Login required' }, { status: 401 });
  const form = await request.formData();
  const parsed = addressSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  let lat = parsed.data.latitude; let lng = parsed.data.longitude;
  if (lat === undefined || lng === undefined) {
    try {
      const g = await geocodeAddress(`${parsed.data.address_line1}, ${parsed.data.city}, ${parsed.data.district}, Sri Lanka`);
      lat = g.latitude; lng = g.longitude;
    } catch { /* address saved without coordinates; checkout will ask for a mappable address */ }
  }
  const db = createServiceClient();
  const { error } = await db.from('addresses').insert({ ...parsed.data, customer_id: customer.id, latitude: lat ?? null, longitude: lng ?? null });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
