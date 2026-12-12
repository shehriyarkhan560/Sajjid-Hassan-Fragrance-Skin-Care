-- ========================================================
-- SAJID HASSAN – FRAGRANCE & SKIN CARE
-- ADVANCED PAKISTANI E-COMMERCE MIGRATION SCRIPT
-- ========================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PAYMENT METHODS TABLE (DYNAMIC STORE CONFIGURATION)
CREATE TABLE IF NOT EXISTS public.payment_methods (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type TEXT NOT NULL CHECK (type IN ('cod', 'easypaisa', 'jazzcash', 'bank', 'gateway', 'custom')),
    name TEXT NOT NULL,
    account_title TEXT,
    account_number TEXT,
    bank_name TEXT,
    iban TEXT,
    branch_name TEXT,
    instructions TEXT,
    is_active BOOLEAN DEFAULT true,
    display_order INT DEFAULT 0,
    gateway_config JSONB DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Seed initial default payment methods
INSERT INTO public.payment_methods (type, name, account_title, account_number, bank_name, iban, instructions, is_active, display_order)
VALUES
('cod', 'Cash on Delivery (COD)', NULL, NULL, NULL, NULL, 'Pay in cash upon physical package delivery across Pakistan.', true, 1),
('easypaisa', 'EasyPaisa Mobile Account', 'Sajid Hassan', '03212378401', 'Telenor Microfinance Bank', NULL, 'Send payment to 03212378401 and upload screenshot / enter Transaction ID.', true, 2),
('jazzcash', 'JazzCash Account', 'Sajid Hassan', '03212378401', 'Mobilink Microfinance Bank', NULL, 'Transfer via JazzCash to 03212378401. Keep proof of transaction.', true, 3),
('bank', 'Meezan Bank Ltd (Islamic Banking)', 'SAJID HASSAN LUXURY PERFUMES', '0101010928374', 'Meezan Bank Ltd', 'PK92MEZN000101010928374', 'Branch: Ocean Mall Clifton Karachi. Use online banking or ATM transfer.', true, 4)
ON CONFLICT DO NOTHING;

-- 2. EXTEND ORDERS TABLE (TRACKING, DETAILS, REVIEWS & HISTORY)
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS courier_company TEXT,
ADD COLUMN IF NOT EXISTS tracking_url TEXT,
ADD COLUMN IF NOT EXISTS payment_details JSONB DEFAULT '{}'::JSONB,
ADD COLUMN IF NOT EXISTS internal_notes TEXT,
ADD COLUMN IF NOT EXISTS coupon_code TEXT,
ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(10, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS status_history JSONB DEFAULT '[]'::JSONB;

-- 3. PAYMENT VERIFICATION AUDIT LOG
CREATE TABLE IF NOT EXISTS public.payment_verifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
    order_number TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    payment_amount NUMERIC(10, 2) NOT NULL,
    transaction_id TEXT,
    receipt_url TEXT,
    submission_date TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    verification_status TEXT NOT NULL DEFAULT 'Unverified' CHECK (verification_status IN ('Unverified', 'Verified', 'Rejected', 'Receipt Requested')),
    verified_at TIMESTAMPTZ,
    verified_by TEXT,
    internal_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. COUPONS & PROMO CODES
CREATE TABLE IF NOT EXISTS public.coupons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT NOT NULL UNIQUE,
    discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
    discount_value NUMERIC(10, 2) NOT NULL,
    min_order_value NUMERIC(10, 2) NOT NULL DEFAULT 0,
    max_discount_limit NUMERIC(10, 2),
    usage_limit INT,
    used_count INT DEFAULT 0,
    expiry_date TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN DEFAULT true,
    category_restrictions TEXT[],
    product_restrictions TEXT[],
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Seed default coupon
INSERT INTO public.coupons (code, discount_type, discount_value, min_order_value, max_discount_limit, usage_limit, used_count, expiry_date, is_active)
VALUES 
('LUXURY10', 'percentage', 10, 3000, 2000, 500, 0, timezone('utc'::text, now() + interval '90 days'), true),
('WELCOME500', 'fixed', 500, 5000, NULL, 200, 0, timezone('utc'::text, now() + interval '90 days'), true)
ON CONFLICT (code) DO NOTHING;

-- 5. STOCK MOVEMENTS (INVENTORY AUDIT TRAIL)
CREATE TABLE IF NOT EXISTS public.stock_movements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    change_type TEXT NOT NULL CHECK (change_type IN ('sale', 'restock', 'cancellation_restore', 'return_restore', 'manual_adjustment')),
    quantity_delta INT NOT NULL,
    previous_stock INT NOT NULL,
    new_stock INT NOT NULL,
    reason TEXT NOT NULL,
    order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. ABANDONED CARTS
CREATE TABLE IF NOT EXISTS public.abandoned_carts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_name TEXT,
    customer_phone TEXT,
    customer_email TEXT,
    items JSONB NOT NULL DEFAULT '[]'::JSONB,
    subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0,
    abandoned_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    recovered BOOLEAN DEFAULT false,
    recovery_attempted BOOLEAN DEFAULT false,
    recovery_notes TEXT
);

-- 7. WHATSAPP TEMPLATES
CREATE TABLE IF NOT EXISTS public.whatsapp_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    trigger TEXT NOT NULL UNIQUE,
    content TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

INSERT INTO public.whatsapp_templates (name, trigger, content, is_active)
VALUES
('Order Received', 'order_received', 'Assalam-o-Alaikum {{customer_name}}! Thank you for ordering from Sajid Hassan Luxury Fragrance. Your order #{{order_number}} of PKR {{total_amount}} has been received and is being prepared.', true),
('Order Confirmed', 'order_confirmed', 'Dear {{customer_name}}, your order #{{order_number}} is confirmed and sent for packing at our Ocean Mall Clifton boutique.', true),
('Payment Confirmed', 'payment_confirmed', 'Dear {{customer_name}}, payment for order #{{order_number}} has been verified successfully. Thank you!', true),
('Order Dispatched', 'order_dispatched', 'Dear {{customer_name}}, your fragrance package has been handed over to {{courier}}. Tracking #: {{tracking_number}}. Track here: {{tracking_url}}', true),
('Order Delivered', 'order_delivered', 'Dear {{customer_name}}, your order #{{order_number}} has been delivered. We hope you love your luxury scent! Please leave a review.', true),
('Order Cancelled', 'order_cancelled', 'Dear {{customer_name}}, your order #{{order_number}} has been cancelled. If you have questions, please reply here.', true)
ON CONFLICT (trigger) DO UPDATE SET content = EXCLUDED.content;

-- Enable RLS & policies
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.abandoned_carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public view active payment methods" ON public.payment_methods FOR SELECT USING (is_active = true);
CREATE POLICY "Admin manage payment methods" ON public.payment_methods FOR ALL USING (true);
CREATE POLICY "Public view active coupons" ON public.coupons FOR SELECT USING (is_active = true);
CREATE POLICY "Admin manage coupons" ON public.coupons FOR ALL USING (true);
CREATE POLICY "Admin manage payment verifications" ON public.payment_verifications FOR ALL USING (true);
CREATE POLICY "Admin manage stock movements" ON public.stock_movements FOR ALL USING (true);
CREATE POLICY "Admin manage abandoned carts" ON public.abandoned_carts FOR ALL USING (true);
CREATE POLICY "Admin manage whatsapp templates" ON public.whatsapp_templates FOR ALL USING (true);
