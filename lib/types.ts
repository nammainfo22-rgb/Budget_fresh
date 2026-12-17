// Budget Fresh — shared types. Column/table names match
// supabase/migrations/001_init.sql exactly. Keep them in sync.

export type Locale = 'en' | 'ta' | 'si';

export type AdminRole = 'super_admin' | 'product_manager' | 'order_manager' | 'delivery_manager';

export type OrderStatus =
  | 'received' | 'confirmed' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled';

export type PaymentMethod = 'cod' | 'payhere' | 'bank_transfer';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type ReferralStatus = 'pending' | 'qualified' | 'rewarded' | 'rejected';
export type RewardStatus = 'pending' | 'approved' | 'redeemed' | 'distributed';

export interface Category {
  id: number; slug: string;
  name_en: string; name_ta: string | null; name_si: string | null;
  image_url: string | null; sort_order: number; is_active: boolean;
}

export interface Product {
  id: string; category_id: number; slug: string;
  name_en: string; name_ta: string | null; name_si: string | null;
  description_en: string | null; unit: string;
  image_url: string | null;
  market_price: number | null; selling_price: number;
  stock_quantity: number; low_stock_threshold: number;
  is_active: boolean; is_special_offer: boolean;
  created_at: string; updated_at: string;
}

export interface Address {
  id: string; customer_id: string; label: string;
  address_line1: string; city: string; district: string; postal_code: string | null;
  latitude: number | null; longitude: number | null; is_default: boolean;
}

export interface CartItem {
  id: string; cart_id: string; product_id: string;
  quantity: number; product?: Product;
}

export interface OrderItem {
  id: string; order_id: string; product_id: string | null;
  product_name_en: string; unit_price: number; quantity: number; line_total: number;
}

export interface Order {
  id: string; order_number: string; customer_id: string; address_id: string | null;
  status: OrderStatus; subtotal: number; delivery_fee: number; discount: number; total: number;
  delivery_distance_km: number | null; payment_method: PaymentMethod; payment_status: PaymentStatus;
  coupon_id: string | null; created_at: string; updated_at: string; delivered_at: string | null;
  items?: OrderItem[];
}

export interface Customer {
  id: string; auth_user_id: string | null; full_name: string;
  email: string; phone: string;
  referral_code: string; referred_by: string | null;
  is_active: boolean; created_at: string;
}

export interface Referral {
  id: string; referrer_id: string; referred_id: string; referral_code: string;
  status: ReferralStatus; qualifying_order_id: string | null;
  created_at: string; qualified_at: string | null;
}

export interface DeliverySettings {
  id: number; base_charge: number; first_km: number; additional_km_charge: number;
  min_order_amount: number; free_delivery_threshold: number | null;
  store_latitude: number; store_longitude: number; store_address: string;
}

export interface ProductPriceHistory {
  id: string; product_id: string; old_price: number | null; new_price: number;
  old_market_price: number | null; new_market_price: number | null;
  changed_by: string | null; reason: string | null; created_at: string;
}
