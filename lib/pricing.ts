/**
 * Budget Fresh — order pricing. ALL totals are computed here, server-side,
 * from database prices at order-confirmation time. The browser only displays
 * totals; it never decides them.
 *
 * CORRECTED RULE — 2026-12-08 (Kishor), superseding the free-delivery
 * change made earlier the same day: delivery charges ARE charged again.
 *   deliveryFee = 60 + (ceil(distanceKm) − 1) × 35 (partial km rounded UP)
 *   total = subtotal − discount + deliveryFee
 * The fee is calculated server-side from the road distance and shown as a
 * delivery-charge line on the order bill / invoice / My Orders receipt.
 * Delivery rates are NOT shown in the frontend shop/cart/checkout summary
 * — only the final total is shown there.
 */
import type { Product } from './types';
import { calculateDeliveryFee, DEFAULT_DELIVERY_SETTINGS, type DeliverySettingsInput } from './delivery';

export interface CartLineInput { product: Product; quantity: number }
export interface PricedLine {
  product_id: string; product_name_en: string;
  unit_price: number; quantity: number; line_total: number;
}
export interface OrderTotals {
  lines: PricedLine[];
  subtotal: number;
  discount: number;
  /** Delivery fee from the live formula for the order's road distance. */
  deliveryFee: number;
  /** Billable kilometres = ceil(distanceKm), minimum 1. */
  billableKm: number;
  /** Distance actually driven (km), as returned by Google Maps / fallback. */
  distanceKm: number | null;
  total: number;
}

export function roundLKR(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Savings shown on a product card: market price minus Budget Fresh price. */
export function savingsFor(product: Product): number {
  if (!product.market_price) return 0;
  return Math.max(0, roundLKR(product.market_price - product.selling_price));
}

export function savingsPercent(product: Product): number {
  if (!product.market_price || product.market_price <= 0) return 0;
  return Math.round(((product.market_price - product.selling_price) / product.market_price) * 100);
}

export interface CouponInput {
  id: string; code: string;
  discount_type: 'percent' | 'fixed'; discount_value: number;
  min_order_amount: number;
}

/** Coupon discount, validated server-side against min order + expiry + usage (checked in the route handler). */
export function couponDiscount(subtotal: number, coupon: CouponInput | null): number {
  if (!coupon || subtotal < coupon.min_order_amount) return 0;
  const raw = coupon.discount_type === 'percent'
    ? (subtotal * coupon.discount_value) / 100
    : coupon.discount_value;
  return roundLKR(Math.min(raw, subtotal));
}

/**
 * Price an order from live DB rows. Throws if a product is inactive or
 * out of stock — the caller must run this inside the same DB transaction
 * that decrements stock (see supabase/migrations/001_init.sql:
 * decrement_stock_for_order) so overselling is impossible.
 *
 * `distanceKm` is the server-calculated road distance from the store to
 * the delivery address (POST /api/orders looks it up via Google Maps).
 * `deliverySettings` is the delivery_settings row (base charge, first km,
 * additional km charge, min order, free-delivery threshold). When a
 * free-delivery threshold is set and the subtotal reaches it, the fee is 0.
 * Callers that price without a distance (e.g. a cart preview) get
 * deliveryFee 0 / billableKm 0 — the real fee is only fixed at order time,
 * when the distance is known. Never show the rates in the frontend shop.
 */
export function priceOrder(
  lines: CartLineInput[],
  distanceKm?: number,
  deliverySettings?: Partial<DeliverySettingsInput> & { min_order_amount: number },
  coupon: CouponInput | null = null,
): OrderTotals {
  const priced: PricedLine[] = lines.map(({ product, quantity }) => {
    if (!product.is_active) throw new Error(`Product ${product.name_en} is unavailable`);
    if (quantity < 1) throw new Error('Quantity must be at least 1');
    if (product.stock_quantity < quantity) {
      throw new Error(`Insufficient stock for ${product.name_en} (have ${product.stock_quantity}, need ${quantity})`);
    }
    const unit_price = product.selling_price; // locked at confirmation; copied to order_items
    return { product_id: product.id, product_name_en: product.name_en, unit_price, quantity, line_total: roundLKR(unit_price * quantity) };
  });
  const subtotal = roundLKR(priced.reduce((s, l) => s + l.line_total, 0));
  const minOrder = deliverySettings?.min_order_amount ?? 500;
  if (subtotal < minOrder) {
    throw new Error(`Minimum order amount is Rs ${minOrder}`);
  }
  const discount = couponDiscount(subtotal, coupon);
  // Delivery IS charged (corrected 2026-12-08): fee from the live formula
  // on the road distance; total = subtotal − discount + deliveryFee.
  const settings: DeliverySettingsInput = { ...DEFAULT_DELIVERY_SETTINGS, ...deliverySettings };
  let deliveryFee = 0;
  let billableKm = 0;
  if (distanceKm !== undefined && distanceKm !== null) {
    const d = calculateDeliveryFee(distanceKm, settings, subtotal);
    deliveryFee = d.fee;
    billableKm = d.billableKm;
  }
  return {
    lines: priced, subtotal, discount, deliveryFee, billableKm,
    distanceKm: distanceKm ?? null,
    total: roundLKR(subtotal - discount + deliveryFee),
  };
}
