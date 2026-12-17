/** Server-side input validation (zod). Every Route Handler / Server Action validates with these — never trust client input. */
import { z } from 'zod';

export const sriLankaPhone = z.string().trim().regex(/^(\+94|0)(7\d{8})$/, 'Enter a valid Sri Lankan mobile number, e.g. 0771234567');

export const registerSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name is required').max(100),
  phone: sriLankaPhone,
  email: z.string().trim().email('Enter a valid email address').max(255),
  delivery_address: z.string().trim().min(5, 'Delivery address is required').max(500),
  city: z.string().trim().min(2).max(100),
  district: z.string().trim().min(2).max(100),
  password: z.string().min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password needs an upper-case letter')
    .regex(/[0-9]/, 'Password needs a number'),
  referral_code: z.string().trim().toUpperCase().regex(/^BF\d{5}$/, 'Invalid referral code').optional().or(z.literal('')),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1, 'Password is required'),
});

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(50),
  address_line1: z.string().trim().min(5).max(500),
  city: z.string().trim().min(2).max(100),
  district: z.string().trim().min(2).max(100),
  postal_code: z.string().trim().max(10).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

export const productSchema = z.object({
  category_id: z.number().int().positive(),
  name_en: z.string().trim().min(2).max(200),
  name_ta: z.string().trim().max(200).optional(),
  name_si: z.string().trim().max(200).optional(),
  unit: z.string().trim().min(1).max(50),
  market_price: z.number().positive().optional().nullable(),
  selling_price: z.number().positive('Selling price must be greater than 0'),
  stock_quantity: z.number().int().min(0),
  low_stock_threshold: z.number().int().min(0).default(10),
  is_active: z.boolean().default(true),
  is_special_offer: z.boolean().default(false),
});

export const priceUpdateSchema = z.object({
  product_id: z.string().uuid(),
  selling_price: z.number().positive(),
  market_price: z.number().positive().optional().nullable(),
  reason: z.string().trim().max(200).optional(),
});

export const cartItemSchema = z.object({
  product_id: z.string().uuid(),
  quantity: z.number().int().min(1).max(99),
});

export const checkoutSchema = z.object({
  address_id: z.string().uuid(),
  payment_method: z.enum(['cod', 'payhere', 'bank_transfer']),
  coupon_code: z.string().trim().toUpperCase().max(50).optional(),
  // NOTE: no delivery_fee / total fields — the server recalculates both.
});

export function formatZodErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[String(issue.path[0] ?? 'form')] = issue.message;
  return out;
}
