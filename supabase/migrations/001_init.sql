-- Budget Fresh — 001_init.sql
-- PostgreSQL / Supabase. Run: supabase db push  (or psql -f this file)
-- Table/column names are the contract for lib/types.ts and all TS code.
-- Enable Row Level Security on every customer-related table.

create extension if not exists "pgcrypto";
create extension if not exists "citext";

-- ============================== ENUMS ==============================
create type admin_role as enum ('super_admin', 'product_manager', 'order_manager', 'delivery_manager');
create type order_status as enum ('received', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled');
create type payment_method as enum ('cod', 'payhere', 'bank_transfer');
create type payment_status as enum ('pending', 'paid', 'failed', 'refunded');
create type referral_status as enum ('pending', 'qualified', 'rewarded', 'rejected');
create type reward_status as enum ('pending', 'approved', 'redeemed', 'distributed');
create type discount_type as enum ('percent', 'fixed');

-- ============================== HELPERS ==============================
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ============================== CUSTOMERS ==============================
create table customers (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique, -- Supabase Auth user; passwords live ONLY in Auth (bcrypt), never here
  full_name text not null,
  email citext not null unique,
  phone varchar(15) not null unique, -- E.164-ish, e.g. +94771234567
  referral_code varchar(10) not null unique, -- e.g. BF12345
  referred_by uuid references customers(id) on delete set null, -- IMMUTABLE after insert (see trigger below)
  device_fingerprint text, -- fraud signal, hashed by the app, never a raw device id
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint no_self_referral check (referred_by is null or referred_by <> id)
);
create index idx_customers_referred_by on customers(referred_by);
create index idx_customers_email on customers(email);
create trigger customers_updated_at before update on customers for each row execute function set_updated_at();

-- Referral attribution is immutable: referred_by / referral_code can never change.
create or replace function forbid_referral_change() returns trigger language plpgsql as $$
begin
  if new.referred_by is distinct from old.referred_by then raise exception 'referral attribution is immutable'; end if;
  if new.referral_code is distinct from old.referral_code then raise exception 'referral_code is immutable'; end if;
  return new;
end $$;
create trigger customers_referral_immutable before update on customers for each row execute function forbid_referral_change();

-- ============================== ADMIN USERS ==============================
create table admin_users (
  id uuid primary key default gen_random_uuid(),
  email citext not null unique,
  full_name text not null,
  role admin_role not null default 'order_manager',
  mfa_enabled boolean not null default false, -- TOTP via Supabase Auth; admin login is blocked until true
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger admin_users_updated_at before update on admin_users for each row execute function set_updated_at();

-- ============================== CATEGORIES / PRODUCTS ==============================
create table categories (
  id smallserial primary key,
  slug text not null unique,
  name_en text not null, name_ta text, name_si text,
  image_url text, sort_order int not null default 0, is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table products (
  id uuid primary key default gen_random_uuid(),
  category_id smallint not null references categories(id) on delete restrict,
  slug text not null unique,
  name_en text not null, name_ta text, name_si text,
  description_en text,
  unit text not null default '1 kg', -- e.g. '1 kg', '500 g', '1 pack', '1 L'
  image_url text,
  market_price numeric(10,2), -- original market price (optional, shown for savings)
  selling_price numeric(10,2) not null check (selling_price > 0),
  stock_quantity int not null default 0 check (stock_quantity >= 0),
  low_stock_threshold int not null default 10,
  is_active boolean not null default true,
  is_special_offer boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint selling_not_above_market check (market_price is null or selling_price <= market_price)
);
create index idx_products_category on products(category_id);
create index idx_products_active on products(is_active) where is_active;
create index idx_products_offer on products(is_special_offer) where is_special_offer;
create index idx_products_low_stock on products(stock_quantity) where stock_quantity <= low_stock_threshold;
create trigger products_updated_at before update on products for each row execute function set_updated_at();

-- Price change history — every admin price edit is recorded here (trigger below).
create table product_price_history (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  old_price numeric(10,2), new_price numeric(10,2) not null,
  old_market_price numeric(10,2), new_market_price numeric(10,2),
  changed_by uuid references admin_users(id) on delete set null,
  reason text,
  created_at timestamptz not null default now()
);
create index idx_price_history_product on product_price_history(product_id, created_at desc);

create or replace function record_price_change() returns trigger language plpgsql as $$
begin
  if new.selling_price is distinct from old.selling_price
     or new.market_price is distinct from old.market_price then
    insert into product_price_history (product_id, old_price, new_price, old_market_price, new_market_price, changed_by, reason)
    values (old.id, old.selling_price, new.selling_price, old.market_price, new.market_price,
            nullif(current_setting('app.admin_id', true), '')::uuid, nullif(current_setting('app.price_reason', true), ''));
  end if;
  return new;
end $$;
-- NOTE: the app sets app.admin_id / app.price_reason per-transaction (SET LOCAL) before updating a price.
create trigger products_price_history after update on products for each row execute function record_price_change();

-- ============================== ADDRESSES ==============================
create table addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  label text not null default 'Home',
  address_line1 text not null, city text not null, district text not null,
  postal_code varchar(10),
  latitude numeric(10,7), longitude numeric(10,7),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index idx_addresses_customer on addresses(customer_id);

-- ============================== CARTS ==============================
create table carts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null unique references customers(id) on delete cascade,
  updated_at timestamptz not null default now()
);
create table cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references carts(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  quantity int not null default 1 check (quantity > 0 and quantity <= 99),
  unique (cart_id, product_id)
);
create index idx_cart_items_cart on cart_items(cart_id);

-- ============================== COUPONS ==============================
create table coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type discount_type not null,
  discount_value numeric(10,2) not null check (discount_value > 0),
  min_order_amount numeric(10,2) not null default 0,
  valid_from timestamptz, valid_to timestamptz,
  usage_limit int, used_count int not null default 0 check (used_count >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============================== ORDERS ==============================
create table orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique, -- BF-YYYYMMDD-0001, generated by the app
  customer_id uuid not null references customers(id) on delete restrict,
  address_id uuid references addresses(id) on delete set null,
  status order_status not null default 'received',
  subtotal numeric(10,2) not null check (subtotal >= 0),
  delivery_fee numeric(10,2) not null check (delivery_fee >= 0),
  discount numeric(10,2) not null default 0 check (discount >= 0),
  total numeric(10,2) not null check (total >= 0),
  delivery_distance_km numeric(6,2), -- road distance, server-calculated
  delivery_billable_km int,
  payment_method payment_method not null,
  payment_status payment_status not null default 'pending',
  coupon_id uuid references coupons(id) on delete set null,
  assigned_delivery_manager uuid references admin_users(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  delivered_at timestamptz,
  constraint total_matches check (total = subtotal - discount + delivery_fee)
);
create index idx_orders_customer on orders(customer_id, created_at desc);
create index idx_orders_status on orders(status);
create index idx_orders_created on orders(created_at desc);
create trigger orders_updated_at before update on orders for each row execute function set_updated_at();

-- Prices are LOCKED at confirmation: unit_price is a snapshot, never re-read from products.
create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  product_name_en text not null,
  unit_price numeric(10,2) not null check (unit_price > 0),
  quantity int not null check (quantity > 0),
  line_total numeric(10,2) not null check (line_total >= 0),
  constraint line_total_matches check (line_total = unit_price * quantity)
);
create index idx_order_items_order on order_items(order_id);

-- Transactional stock decrement: called inside the checkout transaction.
-- Locks the product row, fails (exception -> whole order rolls back) on insufficient stock.
create or replace function decrement_stock_for_order(p_product_id uuid, p_quantity int)
returns void language plpgsql as $$
declare v_stock int;
begin
  select stock_quantity into v_stock from products where id = p_product_id for update;
  if v_stock is null then raise exception 'product not found: %', p_product_id; end if;
  if v_stock < p_quantity then raise exception 'insufficient stock for product %', p_product_id; end if;
  update products set stock_quantity = stock_quantity - p_quantity where id = p_product_id;
end $$;

-- ============================== PAYMENTS ==============================
create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  method payment_method not null,
  payhere_payment_id text, -- PayHere payment_id from the callback
  payhere_order_id text,   -- equals orders.order_number
  amount numeric(10,2) not null check (amount >= 0),
  currency text not null default 'LKR',
  status payment_status not null default 'pending',
  signature_verified boolean not null default false, -- md5sig verified server-side
  raw_callback jsonb,
  created_at timestamptz not null default now()
);
create index idx_payments_order on payments(order_id);
create index idx_payments_payhere on payments(payhere_payment_id);

-- ============================== REFERRALS / REWARDS ==============================
create table referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references customers(id) on delete cascade,
  referred_id uuid not null unique references customers(id) on delete cascade, -- one referrer per customer, forever
  referral_code varchar(10) not null, -- the code that was used
  status referral_status not null default 'pending',
  qualifying_order_id uuid references orders(id) on delete set null,
  fraud_flags text[] not null default '{}',
  created_at timestamptz not null default now(),
  qualified_at timestamptz,
  constraint no_self_referral_row check (referrer_id <> referred_id)
);
create index idx_referrals_referrer on referrals(referrer_id, status);
-- Attribution immutable: referred_id / referrer_id can never change.
create or replace function forbid_referral_attribution_change() returns trigger language plpgsql as $$
begin
  if new.referrer_id is distinct from old.referrer_id or new.referred_id is distinct from old.referred_id
     then raise exception 'referral attribution is immutable'; end if;
  return new;
end $$;
create trigger referrals_attribution_immutable before update on referrals for each row execute function forbid_referral_attribution_change();

create table rewards (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  reward_type text not null default 'free_grocery_bag',
  qualifying_referrals_count int not null default 5 check (qualifying_referrals_count >= 5),
  status reward_status not null default 'pending',
  redeemed_at timestamptz, distributed_at timestamptz,
  distributed_by uuid references admin_users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index idx_rewards_customer on rewards(customer_id, status);

-- ============================== DELIVERY SETTINGS / ZONES ==============================
create table delivery_settings (
  id int primary key check (id = 1), -- singleton row
  base_charge numeric(10,2) not null default 60,      -- first 1 km
  first_km int not null default 1,
  additional_km_charge numeric(10,2) not null default 35,
  min_order_amount numeric(10,2) not null default 500,
  free_delivery_threshold numeric(10,2), -- null = no free-delivery promo
  store_latitude numeric(10,7) not null default 6.9271,
  store_longitude numeric(10,7) not null default 79.8612,
  store_address text not null default 'Colombo, Sri Lanka',
  updated_at timestamptz not null default now()
);
insert into delivery_settings (id) values (1);
create trigger delivery_settings_updated_at before update on delivery_settings for each row execute function set_updated_at();

create table delivery_zones (
  id smallserial primary key,
  name text not null, districts text[] not null default '{}',
  max_distance_km numeric(6,2), is_active boolean not null default true
);

-- ============================== AUDIT LOG ==============================
create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_type text not null, -- 'admin' | 'customer' | 'system' | 'payhere'
  actor_id uuid,
  action text not null, -- e.g. 'price.update', 'order.status_change', 'referral.reject'
  table_name text, record_id uuid,
  old_values jsonb, new_values jsonb,
  ip_address inet,
  created_at timestamptz not null default now()
);
create index idx_audit_actor on audit_logs(actor_id, created_at desc);
create index idx_audit_action on audit_logs(action, created_at desc);

-- ============================== ROW LEVEL SECURITY ==============================
alter table customers enable row level security;
alter table addresses enable row level security;
alter table carts enable row level security;
alter table cart_items enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table payments enable row level security;
alter table referrals enable row level security;
alter table rewards enable row level security;
alter table products enable row level security;
alter table categories enable row level security;
alter table product_price_history enable row level security;
alter table coupons enable row level security;
alter table audit_logs enable row level security;

-- Public read: active products / categories (anon + authenticated).
create policy "public read active products" on products for select using (is_active = true);
create policy "public read active categories" on categories for select using (is_active = true);
-- Customers see only their own rows. auth.uid() = customers.auth_user_id.
create policy "customers own row" on customers for select using (auth.uid() = auth_user_id);
create policy "customers update own row" on customers for update using (auth.uid() = auth_user_id);
create policy "addresses own" on addresses for all using (
  customer_id in (select id from customers where auth_user_id = auth.uid()));
create policy "carts own" on carts for all using (
  customer_id in (select id from customers where auth_user_id = auth.uid()));
create policy "cart_items own" on cart_items for all using (
  cart_id in (select id from carts where customer_id in (select id from customers where auth_user_id = auth.uid())));
create policy "orders own" on orders for select using (
  customer_id in (select id from customers where auth_user_id = auth.uid()));
create policy "order_items own" on order_items for select using (
  order_id in (select id from orders where customer_id in (select id from customers where auth_user_id = auth.uid())));
create policy "payments own" on payments for select using (
  order_id in (select id from orders where customer_id in (select id from customers where auth_user_id = auth.uid())));
create policy "referrals as referrer" on referrals for select using (
  referrer_id in (select id from customers where auth_user_id = auth.uid()));
create policy "rewards own" on rewards for select using (
  customer_id in (select id from customers where auth_user_id = auth.uid()));
-- Admin / service-role access is via the service-role key in trusted server code
-- (after requireAdminRole), which bypasses RLS by design; no permissive
-- authenticated-user policies are granted on admin tables (admin_users,
-- product_price_history, audit_logs, delivery_settings).
