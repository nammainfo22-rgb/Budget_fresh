import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/auth/helpers';
import { createServiceClient } from '@/lib/supabase/server';
import { productSchema } from '@/lib/validation';

/** POST /api/super-admin/products — add a product (admin only). */
export async function POST(request: Request) {
  let admin;
  try { admin = await requireSuperAdmin(); }
  catch (e: any) { return NextResponse.json({ error: e.message }, { status: 403 }); }
  const form = await request.formData();
  const parsed = productSchema.safeParse({
    category_id: Number(form.get('category_id')), name_en: form.get('name_en'),
    unit: form.get('unit'), market_price: form.get('market_price') ? Number(form.get('market_price')) : null,
    selling_price: Number(form.get('selling_price')), stock_quantity: Number(form.get('stock_quantity')),
  });
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const slug = parsed.data.name_en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + parsed.data.unit.replace(/[^a-z0-9]+/gi, '').toLowerCase();
  const db = createServiceClient();
  const { data, error } = await db.from('products').insert({ ...parsed.data, slug }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await db.from('audit_logs').insert({ actor_type: 'admin', actor_id: admin.id, action: 'product.create', table_name: 'products', record_id: data.id, new_values: parsed.data });
  return NextResponse.json({ ok: true, product: data }, { status: 201 });
}
