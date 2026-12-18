-- ========================================================
-- SAJID HASSAN – FRAGRANCE & SKIN CARE
-- MASTER DATABASE UPGRADE MIGRATION (V4)
-- Covers all 18 core e-commerce, marquee, RBAC, audit,
-- payment, shipping & transactional order entities.
-- ========================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. CATEGORIES (Extend with promotional badge & custom link)
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS custom_link TEXT,
  ADD COLUMN IF NOT EXISTS badge TEXT,
  ADD COLUMN IF NOT EXISTS badge_color TEXT,
  ADD COLUMN IF NOT EXISTS featured BOOLEAN DEFAULT false;

-- 2. BRANDS (Extend for storefront showcase & product linking)
ALTER TABLE public.brands
  ADD COLUMN IF NOT EXISTS image_url TEXT,
  ADD COLUMN IF NOT EXISTS display_order INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS product_ids TEXT[] DEFAULT ARRAY[]::TEXT[];

-- 3. PRODUCTS (Extend with gender, notes, display_order, signature flags)
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS subcategory TEXT,
  ADD COLUMN IF NOT EXISTS subcategory_slug TEXT,
  ADD COLUMN IF NOT EXISTS product_type TEXT,
  ADD COLUMN IF NOT EXISTS product_type_slug TEXT,
  ADD COLUMN IF NOT EXISTS reference_number TEXT,
  ADD COLUMN IF NOT EXISTS perfume_collection TEXT,
  ADD COLUMN IF NOT EXISTS original_brand_reference TEXT,
  ADD COLUMN IF NOT EXISTS fragrance_inspiration TEXT,
  ADD COLUMN IF NOT EXISTS oil_name TEXT,
  ADD COLUMN IF NOT EXISTS oil_concentration TEXT,
  ADD COLUMN IF NOT EXISTS oil_strength TEXT,
  ADD COLUMN IF NOT EXISTS longevity TEXT,
  ADD COLUMN IF NOT EXISTS sillage TEXT,
  ADD COLUMN IF NOT EXISTS gender TEXT,
  ADD COLUMN IF NOT EXISTS additional_details TEXT,
  ADD COLUMN IF NOT EXISTS fragrance_notes JSONB DEFAULT '{}'::JSONB,
  ADD COLUMN IF NOT EXISTS is_signature_perfume BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS signature_launch_date TEXT,
  ADD COLUMN IF NOT EXISTS display_order INT DEFAULT 0;

-- 4. ANNOUNCEMENT MARQUEE MESSAGES
CREATE TABLE IF NOT EXISTS public.announcements (
  id TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  icon TEXT DEFAULT 'sparkles',
  link TEXT,
  start_date TEXT,
  end_date TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. PAYMENT RECORDS & TRANSACTION REFERENCES (Never store raw card numbers)
CREATE TABLE IF NOT EXISTS public.payment_records (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  order_number TEXT NOT NULL,
  customer_name TEXT,
  customer_phone TEXT,
  payment_method TEXT NOT NULL,
  payment_amount NUMERIC(12, 2) NOT NULL CHECK (payment_amount >= 0),
  transaction_reference TEXT,
  receipt_url TEXT,
  verification_status TEXT NOT NULL DEFAULT 'Unverified'
    CHECK (verification_status IN ('Unverified', 'Verified', 'Rejected', 'Receipt Requested')),
  verified_by TEXT,
  verified_at TIMESTAMPTZ,
  internal_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. SHIPPING RECORDS
CREATE TABLE IF NOT EXISTS public.shipping_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id TEXT NOT NULL UNIQUE,
  order_number TEXT NOT NULL,
  courier_company TEXT NOT NULL,
  tracking_number TEXT,
  tracking_url TEXT,
  dispatch_date TEXT,
  estimated_delivery TEXT,
  status_notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 7. ADMIN ACTIVITY & AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id TEXT PRIMARY KEY,
  actor_email TEXT NOT NULL,
  actor_role TEXT NOT NULL DEFAULT 'admin',
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  summary TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. INDEXES FOR FAST QUERIES
CREATE INDEX IF NOT EXISTS idx_announcements_active_order ON public.announcements(is_active, display_order);
CREATE INDEX IF NOT EXISTS idx_payment_records_order_num ON public.payment_records(order_number);
CREATE INDEX IF NOT EXISTS idx_shipping_records_order_num ON public.shipping_records(order_number);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.admin_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.admin_audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_products_gender ON public.products(gender);
CREATE INDEX IF NOT EXISTS idx_products_brand ON public.products(brand);

-- 9. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;

-- Brands: Public read active, Admin manage all
DROP POLICY IF EXISTS "Public brands viewable" ON public.brands;
CREATE POLICY "Public brands viewable" ON public.brands
  FOR SELECT USING (is_active = true OR auth.jwt() ->> 'role' = 'admin');

DROP POLICY IF EXISTS "Admin manage brands" ON public.brands;
CREATE POLICY "Admin manage brands" ON public.brands
  FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- Announcements: Public read active, Admin manage all
DROP POLICY IF EXISTS "Public announcements viewable" ON public.announcements;
CREATE POLICY "Public announcements viewable" ON public.announcements
  FOR SELECT USING (is_active = true OR auth.jwt() ->> 'role' = 'admin');

DROP POLICY IF EXISTS "Admin manage announcements" ON public.announcements;
CREATE POLICY "Admin manage announcements" ON public.announcements
  FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- Store settings: Public read storefront keys, Admin manage all
DROP POLICY IF EXISTS "Public storefront settings viewable" ON public.store_settings;
CREATE POLICY "Public storefront settings viewable" ON public.store_settings
  FOR SELECT USING (
    key IN ('store_config', 'announcement_bar_settings', 'homepage_sections')
    OR auth.jwt() ->> 'role' = 'admin'
  );

DROP POLICY IF EXISTS "Admin manage store settings" ON public.store_settings;
CREATE POLICY "Admin manage store settings" ON public.store_settings
  FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- Addresses: Users only access own addresses
DROP POLICY IF EXISTS "Users manage own addresses" ON public.addresses;
CREATE POLICY "Users manage own addresses" ON public.addresses
  FOR ALL USING (auth.uid() = user_id OR auth.jwt() ->> 'role' = 'admin');

-- Payment records, shipping records, audit logs: Admin only
DROP POLICY IF EXISTS "Admin manage payment records" ON public.payment_records;
CREATE POLICY "Admin manage payment records" ON public.payment_records
  FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

DROP POLICY IF EXISTS "Admin manage shipping records" ON public.shipping_records;
CREATE POLICY "Admin manage shipping records" ON public.shipping_records
  FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

DROP POLICY IF EXISTS "Admin read audit logs" ON public.admin_audit_logs;
CREATE POLICY "Admin read audit logs" ON public.admin_audit_logs
  FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');

DROP POLICY IF EXISTS "Admin insert audit logs" ON public.admin_audit_logs;
CREATE POLICY "Admin insert audit logs" ON public.admin_audit_logs
  FOR INSERT WITH CHECK (auth.jwt() ->> 'role' = 'admin');

-- 10. TRANSACTIONAL ORDER & INVENTORY RPC (PostgreSQL ACID Transaction)
CREATE OR REPLACE FUNCTION public.place_order_atomic(
  p_order_number TEXT,
  p_user_id UUID,
  p_customer_name TEXT,
  p_customer_email TEXT,
  p_customer_phone TEXT,
  p_customer_whatsapp TEXT,
  p_delivery_address TEXT,
  p_city TEXT,
  p_order_notes TEXT,
  p_payment_method TEXT,
  p_payment_status TEXT,
  p_order_status TEXT,
  p_subtotal NUMERIC,
  p_shipping_fee NUMERIC,
  p_discount_amount NUMERIC,
  p_coupon_code TEXT,
  p_total_amount NUMERIC,
  p_items JSONB,
  p_transaction_ref TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_order_id UUID;
  v_item JSONB;
  v_product_id UUID;
  v_qty INT;
  v_stock INT;
BEGIN
  -- Lock and verify stock for all standard product items first
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    IF (v_item ->> 'product_id') IS NOT NULL AND (v_item ->> 'product_id') ~* '^[0-9a-f-]{36}$' THEN
      v_product_id := (v_item ->> 'product_id')::UUID;
      v_qty := GREATEST(1, COALESCE((v_item ->> 'quantity')::INT, 1));

      SELECT stock_quantity INTO v_stock
      FROM public.products
      WHERE id = v_product_id
      FOR UPDATE;

      IF FOUND THEN
        IF v_stock < v_qty THEN
          RAISE EXCEPTION 'Insufficient stock for product % (available: %, requested: %)', v_product_id, v_stock, v_qty;
        END IF;

        UPDATE public.products
        SET stock_quantity = stock_quantity - v_qty,
            updated_at = timezone('utc'::text, now())
        WHERE id = v_product_id;
      END IF;
    END IF;
  END LOOP;

  -- Insert order header
  INSERT INTO public.orders (
    order_number, user_id, customer_name, customer_email, customer_phone,
    customer_whatsapp, delivery_address, city, order_notes,
    payment_method, payment_status, order_status, subtotal,
    shipping_fee, total_amount
  ) VALUES (
    p_order_number, p_user_id, p_customer_name, p_customer_email, p_customer_phone,
    p_customer_whatsapp, p_delivery_address, p_city, p_order_notes,
    p_payment_method, p_payment_status, p_order_status, p_subtotal,
    p_shipping_fee, p_total_amount
  )
  RETURNING id INTO v_order_id;

  -- Insert order items
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    INSERT INTO public.order_items (
      order_id, product_id, product_name, variant_details,
      custom_perfume_details, quantity, unit_price, total_price
    ) VALUES (
      v_order_id,
      CASE WHEN (v_item ->> 'product_id') ~* '^[0-9a-f-]{36}$' THEN (v_item ->> 'product_id')::UUID ELSE NULL END,
      COALESCE(v_item ->> 'product_name', 'Product'),
      v_item ->> 'variant_details',
      v_item -> 'custom_perfume_details',
      GREATEST(1, COALESCE((v_item ->> 'quantity')::INT, 1)),
      COALESCE((v_item ->> 'unit_price')::NUMERIC, 0),
      COALESCE((v_item ->> 'total_price')::NUMERIC, 0)
    );
  END LOOP;

  -- Insert initial payment record (never stores raw card PAN/CVV)
  INSERT INTO public.payment_records (
    id, order_id, order_number, customer_name, customer_phone,
    payment_method, payment_amount, transaction_reference, verification_status
  ) VALUES (
    'pr-' || replace(v_order_id::TEXT, '-', ''),
    v_order_id::TEXT,
    p_order_number,
    p_customer_name,
    p_customer_phone,
    p_payment_method,
    p_total_amount,
    p_transaction_ref,
    CASE WHEN lower(p_payment_method) LIKE '%cash%' THEN 'Unverified' ELSE 'Unverified' END
  );

  RETURN v_order_id;
END;
$$;
