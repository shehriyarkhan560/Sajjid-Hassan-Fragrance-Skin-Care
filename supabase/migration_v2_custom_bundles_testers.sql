-- ========================================================
-- SAJID HASSAN – FRAGRANCE & SKIN CARE
-- V2 MIGRATION: CUSTOM PERFUME STUDIO, GIFT BUNDLES,
-- TESTER SETS, SECURITY & STORAGE
-- Safe, non-destructive migration (preserves all existing data)
-- ========================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. EXTEND PRODUCTS TABLE (Optional perfume & product metadata)
ALTER TABLE public.products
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

CREATE INDEX IF NOT EXISTS idx_products_customizable ON public.products(is_customizable, custom_perfume_type);
CREATE INDEX IF NOT EXISTS idx_products_reference ON public.products(reference_number);

-- 2. PERFUME OIL CONCENTRATION OPTIONS (PART 2)
CREATE TABLE IF NOT EXISTS public.perfume_oil_options (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT,
  quantity_ml NUMERIC(10, 2) NOT NULL CHECK (quantity_ml > 0),
  quantity_label TEXT NOT NULL,
  concentration_label TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  is_available BOOLEAN NOT NULL DEFAULT true,
  description TEXT,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. PERFUME BOTTLES WITH IMAGES (PART 3)
CREATE TABLE IF NOT EXISTS public.perfume_bottles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  image_url TEXT NOT NULL,
  images TEXT[] DEFAULT ARRAY[]::TEXT[],
  capacity_ml NUMERIC(10, 2) NOT NULL CHECK (capacity_ml > 0),
  capacity_label TEXT NOT NULL,
  description TEXT,
  additional_price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (additional_price >= 0),
  is_available BOOLEAN NOT NULL DEFAULT true,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. FINAL PERFUME SIZES (PART 4)
CREATE TABLE IF NOT EXISTS public.perfume_sizes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  size_ml NUMERIC(10, 2) NOT NULL UNIQUE CHECK (size_ml > 0),
  label TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  is_available BOOLEAN NOT NULL DEFAULT true,
  description TEXT,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. GIFT BUNDLES & GIFT SETS (PART 7: Separate from individual products & tester sets)
CREATE TABLE IF NOT EXISTS public.gift_bundles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  category TEXT NOT NULL,
  category_slug TEXT NOT NULL,
  subcategory TEXT,
  subcategory_slug TEXT,
  cover_image TEXT NOT NULL,
  images TEXT[] DEFAULT ARRAY[]::TEXT[],
  original_combined_price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (original_combined_price >= 0),
  bundle_price NUMERIC(10, 2) NOT NULL CHECK (bundle_price >= 0),
  discount_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (discount_percentage >= 0 AND discount_percentage <= 100),
  stock_quantity INT NOT NULL DEFAULT 10 CHECK (stock_quantity >= 0),
  is_available BOOLEAN NOT NULL DEFAULT true,
  display_order INT NOT NULL DEFAULT 0,
  gift_packaging_info TEXT,
  gift_message TEXT,
  packaging_charge NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (packaging_charge >= 0),
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_best_seller BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.gift_bundle_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bundle_id UUID NOT NULL REFERENCES public.gift_bundles(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_slug TEXT,
  product_name TEXT NOT NULL,
  product_image TEXT,
  category TEXT,
  unit_price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_gift_bundles_category ON public.gift_bundles(category_slug, is_available);
CREATE INDEX IF NOT EXISTS idx_gift_bundle_items_bundle ON public.gift_bundle_items(bundle_id);
CREATE INDEX IF NOT EXISTS idx_gift_bundle_items_product ON public.gift_bundle_items(product_id);

-- 6. PERFUME TESTER SETS / TESTER BOXES (PART 7.11-14: Logically separate from regular bundles)
CREATE TABLE IF NOT EXISTS public.tester_sets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  collection TEXT NOT NULL CHECK (collection IN ('Arabic Perfume', 'French Perfume', 'Mixed')),
  cover_image TEXT NOT NULL,
  images TEXT[] DEFAULT ARRAY[]::TEXT[],
  tester_count INT NOT NULL DEFAULT 0 CHECK (tester_count >= 0),
  bundle_price NUMERIC(10, 2) NOT NULL CHECK (bundle_price >= 0),
  original_price NUMERIC(10, 2) CHECK (original_price IS NULL OR original_price >= 0),
  stock_quantity INT NOT NULL DEFAULT 10 CHECK (stock_quantity >= 0),
  is_available BOOLEAN NOT NULL DEFAULT true,
  packaging_details TEXT,
  display_order INT NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_best_seller BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.tester_set_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tester_set_id UUID NOT NULL REFERENCES public.tester_sets(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_slug TEXT,
  product_name TEXT NOT NULL,
  image_url TEXT,
  size_ml NUMERIC(10, 2) NOT NULL DEFAULT 5 CHECK (size_ml > 0),
  size_label TEXT NOT NULL DEFAULT '5 ML',
  quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) CHECK (unit_price IS NULL OR unit_price >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_tester_sets_collection ON public.tester_sets(collection, is_available);
CREATE INDEX IF NOT EXISTS idx_tester_set_items_set ON public.tester_set_items(tester_set_id);

-- 7. EXTEND ORDER ITEMS FOR FULL CUSTOMIZATION, BUNDLE, AND TESTER SNAPSHOTS
ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS item_type TEXT DEFAULT 'product',
  ADD COLUMN IF NOT EXISTS bundle_details JSONB,
  ADD COLUMN IF NOT EXISTS tester_set_details JSONB;

-- 8. UPDATED_AT TRIGGERS
DROP TRIGGER IF EXISTS update_perfume_oil_options_updated_at ON public.perfume_oil_options;
CREATE TRIGGER update_perfume_oil_options_updated_at BEFORE UPDATE ON public.perfume_oil_options FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

DROP TRIGGER IF EXISTS update_perfume_bottles_updated_at ON public.perfume_bottles;
CREATE TRIGGER update_perfume_bottles_updated_at BEFORE UPDATE ON public.perfume_bottles FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

DROP TRIGGER IF EXISTS update_perfume_sizes_updated_at ON public.perfume_sizes;
CREATE TRIGGER update_perfume_sizes_updated_at BEFORE UPDATE ON public.perfume_sizes FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

DROP TRIGGER IF EXISTS update_gift_bundles_updated_at ON public.gift_bundles;
CREATE TRIGGER update_gift_bundles_updated_at BEFORE UPDATE ON public.gift_bundles FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

DROP TRIGGER IF EXISTS update_tester_sets_updated_at ON public.tester_sets;
CREATE TRIGGER update_tester_sets_updated_at BEFORE UPDATE ON public.tester_sets FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- 9. ROW LEVEL SECURITY (Strict Admin Write, Public Read Active Only)
ALTER TABLE public.perfume_oil_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfume_bottles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfume_sizes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gift_bundles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gift_bundle_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tester_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tester_set_items ENABLE ROW LEVEL SECURITY;

-- Helper expression: check admin via JWT role OR profiles table
-- Oil Options Policies
DROP POLICY IF EXISTS "Public view active oil options" ON public.perfume_oil_options;
CREATE POLICY "Public view active oil options" ON public.perfume_oil_options
  FOR SELECT USING (
    is_available = true
    OR auth.jwt() ->> 'role' = 'admin'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "Admin manage oil options" ON public.perfume_oil_options;
CREATE POLICY "Admin manage oil options" ON public.perfume_oil_options
  FOR ALL USING (
    auth.jwt() ->> 'role' = 'admin'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Perfume Bottles Policies
DROP POLICY IF EXISTS "Public view active bottles" ON public.perfume_bottles;
CREATE POLICY "Public view active bottles" ON public.perfume_bottles
  FOR SELECT USING (
    is_available = true
    OR auth.jwt() ->> 'role' = 'admin'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "Admin manage bottles" ON public.perfume_bottles;
CREATE POLICY "Admin manage bottles" ON public.perfume_bottles
  FOR ALL USING (
    auth.jwt() ->> 'role' = 'admin'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Perfume Sizes Policies
DROP POLICY IF EXISTS "Public view active sizes" ON public.perfume_sizes;
CREATE POLICY "Public view active sizes" ON public.perfume_sizes
  FOR SELECT USING (
    is_available = true
    OR auth.jwt() ->> 'role' = 'admin'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "Admin manage sizes" ON public.perfume_sizes;
CREATE POLICY "Admin manage sizes" ON public.perfume_sizes
  FOR ALL USING (
    auth.jwt() ->> 'role' = 'admin'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Gift Bundles Policies
DROP POLICY IF EXISTS "Public view active gift bundles" ON public.gift_bundles;
CREATE POLICY "Public view active gift bundles" ON public.gift_bundles
  FOR SELECT USING (
    is_available = true
    OR auth.jwt() ->> 'role' = 'admin'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "Admin manage gift bundles" ON public.gift_bundles;
CREATE POLICY "Admin manage gift bundles" ON public.gift_bundles
  FOR ALL USING (
    auth.jwt() ->> 'role' = 'admin'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "Public view gift bundle items" ON public.gift_bundle_items;
CREATE POLICY "Public view gift bundle items" ON public.gift_bundle_items
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin manage gift bundle items" ON public.gift_bundle_items;
CREATE POLICY "Admin manage gift bundle items" ON public.gift_bundle_items
  FOR ALL USING (
    auth.jwt() ->> 'role' = 'admin'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Tester Sets Policies
DROP POLICY IF EXISTS "Public view active tester sets" ON public.tester_sets;
CREATE POLICY "Public view active tester sets" ON public.tester_sets
  FOR SELECT USING (
    is_available = true
    OR auth.jwt() ->> 'role' = 'admin'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "Admin manage tester sets" ON public.tester_sets;
CREATE POLICY "Admin manage tester sets" ON public.tester_sets
  FOR ALL USING (
    auth.jwt() ->> 'role' = 'admin'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "Public view tester set items" ON public.tester_set_items;
CREATE POLICY "Public view tester set items" ON public.tester_set_items
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin manage tester set items" ON public.tester_set_items;
CREATE POLICY "Admin manage tester set items" ON public.tester_set_items
  FOR ALL USING (
    auth.jwt() ->> 'role' = 'admin'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- 10. STORAGE BUCKETS FOR PERSISTENT IMAGES
INSERT INTO storage.buckets (id, name, public)
VALUES ('products', 'products', true)
ON CONFLICT (id) DO UPDATE SET public = true;

INSERT INTO storage.buckets (id, name, public)
VALUES ('banners', 'banners', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 11. SAFE INITIAL DEFAULTS (Inserted only if tables are empty)
INSERT INTO public.perfume_oil_options (name, quantity_ml, quantity_label, concentration_label, price, is_available, description, display_order)
SELECT * FROM (VALUES
  ('Standard EDP Concentrate', 12, '12 ML Concentrate', 'Eau de Parfum (~24% Pure Oil)', 1200, true, 'Balanced daily luxury projection with 8-12 hours longevity.', 1),
  ('Intense Extrait Concentrate', 24, '24 ML Concentrate', 'Extrait de Parfum (~48% Pure Oil)', 2400, true, 'Deep, rich oil concentration offering 18-24 hours skin & fabric longevity.', 2),
  ('Royal Ultra Concentrate', 36, '36 ML Concentrate', 'Ultra Extrait (~60% Pure Oil)', 3600, true, 'Collector-grade pure perfume oil blend for maximum sillage.', 3),
  ('Grand Reserve Concentrate', 48, '48 ML Concentrate', 'Grand Reserve Pure Extrait', 4800, true, 'Highest boutique oil saturation calibrated for 100 ML+ flacons.', 4)
) AS v(name, quantity_ml, quantity_label, concentration_label, price, is_available, description, display_order)
WHERE NOT EXISTS (SELECT 1 FROM public.perfume_oil_options);

INSERT INTO public.perfume_sizes (size_ml, label, price, is_available, description, display_order)
SELECT * FROM (VALUES
  (30, '30 ML', 1200, true, 'Travel & pocket signature atomizer size.', 1),
  (50, '50 ML', 2000, true, 'Classic boutique signature perfume size.', 2),
  (100, '100 ML', 3400, true, 'Grand prestige full-size perfume flacon.', 3)
) AS v(size_ml, label, price, is_available, description, display_order)
WHERE NOT EXISTS (SELECT 1 FROM public.perfume_sizes);

INSERT INTO public.perfume_bottles (name, image_url, capacity_ml, capacity_label, description, additional_price, is_available, display_order)
SELECT * FROM (VALUES
  ('Classic Signature Crystal (50 ML)', '/images/products/custom-perfume.jpg', 50, '50 ML', 'Heavy square clear French crystal bottle with magnetic black & gold cap.', 0, true, 1),
  ('Grand Prestige Flacon (100 ML)', '/images/products/french-perfume-1.jpg', 100, '100 ML', 'Luxury thick-base rectangular glass bottle with gold atomizer collar.', 350, true, 2),
  ('Royal Gold-Crest Decanter (150 ML)', '/images/products/arabic-perfume-1.jpg', 150, '150 ML', 'Ornate collector glass bottle suitable for 30 ML, 50 ML, 100 ML, or 150 ML.', 750, true, 3)
) AS v(name, image_url, capacity_ml, capacity_label, description, additional_price, is_available, display_order)
WHERE NOT EXISTS (SELECT 1 FROM public.perfume_bottles);
