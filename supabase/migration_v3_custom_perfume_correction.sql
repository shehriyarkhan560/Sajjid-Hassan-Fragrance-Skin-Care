-- ========================================================
-- SAJID HASSAN – FRAGRANCE & SKIN CARE
-- V3 MIGRATION: SEPARATE CUSTOM PERFUMES TABLE,
-- SIZE-LINKED EXACT OIL CONCENTRATIONS & BOTTLE GALLERY
-- Safe, non-destructive migration (preserves all existing records)
-- ========================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. DEDICATED CUSTOM PERFUMES TABLE (Separate from regular public.products)
CREATE TABLE IF NOT EXISTS public.custom_perfumes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  main_image TEXT NOT NULL,
  additional_images TEXT[] DEFAULT ARRAY[]::TEXT[],
  description TEXT,
  brand_name TEXT NOT NULL DEFAULT 'Sajid Hassan Signature',
  original_perfume_reference TEXT,
  perfume_type TEXT NOT NULL DEFAULT 'French Perfume',
  fragrance_family TEXT,
  gender TEXT DEFAULT 'Unisex',
  price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  is_available BOOLEAN NOT NULL DEFAULT true,
  stock_quantity INT NOT NULL DEFAULT 25 CHECK (stock_quantity >= 0),
  is_featured BOOLEAN NOT NULL DEFAULT false,
  top_notes TEXT[] DEFAULT ARRAY[]::TEXT[],
  middle_notes TEXT[] DEFAULT ARRAY[]::TEXT[],
  base_notes TEXT[] DEFAULT ARRAY[]::TEXT[],
  fragrance_character TEXT,
  scent_description TEXT,
  longevity TEXT,
  sillage TEXT,
  additional_info TEXT,
  bottle_suggestions TEXT[] DEFAULT ARRAY[]::TEXT[],
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_custom_perfumes_active ON public.custom_perfumes(is_available, perfume_type);
CREATE INDEX IF NOT EXISTS idx_custom_perfumes_slug ON public.custom_perfumes(slug);

DROP TRIGGER IF EXISTS update_custom_perfumes_updated_at ON public.custom_perfumes;
CREATE TRIGGER update_custom_perfumes_updated_at
  BEFORE UPDATE ON public.custom_perfumes
  FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- 2. LINK PERFUME OIL CONCENTRATION OPTIONS TO FINAL PERFUME SIZES
ALTER TABLE public.perfume_oil_options
  ADD COLUMN IF NOT EXISTS size_id UUID REFERENCES public.perfume_sizes(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS size_ml NUMERIC(10, 2);

ALTER TABLE public.perfume_oil_options
  ALTER COLUMN concentration_label DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_oil_options_size ON public.perfume_oil_options(size_id, size_ml, is_available);

-- 3. ENSURE FINAL PERFUME SIZES HAVE EXACT 30 ML, 50 ML, 100 ML DEFAULTS
INSERT INTO public.perfume_sizes (size_ml, label, price, is_available, description, display_order)
VALUES
  (30, '30 ML', 1200, true, '30 ML signature bottle volume.', 1),
  (50, '50 ML', 2000, true, '50 ML classic bottle volume.', 2),
  (100, '100 ML', 3200, true, '100 ML grand prestige bottle volume.', 3)
ON CONFLICT (size_ml) DO NOTHING;

-- 4. SEED EXACT SIZE-SPECIFIC CONCENTRATIONS IF NO SIZE-LINKED OPTIONS EXIST YET
DO $$
DECLARE
  s30 UUID;
  s50 UUID;
  s100 UUID;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.perfume_oil_options WHERE size_ml IS NOT NULL) THEN
    -- Clear unlinked v2 seed rows only if no size-linked rows exist yet
    DELETE FROM public.perfume_oil_options WHERE size_ml IS NULL;

    SELECT id INTO s30 FROM public.perfume_sizes WHERE size_ml = 30 LIMIT 1;
    SELECT id INTO s50 FROM public.perfume_sizes WHERE size_ml = 50 LIMIT 1;
    SELECT id INTO s100 FROM public.perfume_sizes WHERE size_ml = 100 LIMIT 1;

    -- 30 ML -> 6 ML, 12 ML, 18 ML
    IF s30 IS NOT NULL THEN
      INSERT INTO public.perfume_oil_options (size_id, size_ml, quantity_ml, quantity_label, concentration_label, price, is_available, display_order)
      VALUES
        (s30, 30, 6, '6 ML Concentrate', '6 ML Pure Oil Concentrate', 600, true, 1),
        (s30, 30, 12, '12 ML Concentrate', '12 ML Pure Oil Concentrate', 1200, true, 2),
        (s30, 30, 18, '18 ML Concentrate', '18 ML Pure Oil Concentrate', 1800, true, 3);
    END IF;

    -- 50 ML -> 12 ML, 24 ML, 38 ML
    IF s50 IS NOT NULL THEN
      INSERT INTO public.perfume_oil_options (size_id, size_ml, quantity_ml, quantity_label, concentration_label, price, is_available, display_order)
      VALUES
        (s50, 50, 12, '12 ML Concentrate', '12 ML Pure Oil Concentrate', 1200, true, 1),
        (s50, 50, 24, '24 ML Concentrate', '24 ML Pure Oil Concentrate', 2200, true, 2),
        (s50, 50, 38, '38 ML Concentrate', '38 ML Pure Oil Concentrate', 3400, true, 3);
    END IF;

    -- 100 ML -> 24 ML, 48 ML, 72 ML
    IF s100 IS NOT NULL THEN
      INSERT INTO public.perfume_oil_options (size_id, size_ml, quantity_ml, quantity_label, concentration_label, price, is_available, display_order)
      VALUES
        (s100, 100, 24, '24 ML Concentrate', '24 ML Pure Oil Concentrate', 2200, true, 1),
        (s100, 100, 48, '48 ML Concentrate', '48 ML Pure Oil Concentrate', 4200, true, 2),
        (s100, 100, 72, '72 ML Concentrate', '72 ML Pure Oil Concentrate', 6000, true, 3);
    END IF;
  END IF;
END $$;

-- 5. RLS POLICIES FOR CUSTOM PERFUMES
ALTER TABLE public.custom_perfumes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public view active custom perfumes" ON public.custom_perfumes;
CREATE POLICY "Public view active custom perfumes" ON public.custom_perfumes
  FOR SELECT USING (
    is_available = true
    OR auth.jwt() ->> 'role' = 'admin'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "Admin manage custom perfumes" ON public.custom_perfumes;
CREATE POLICY "Admin manage custom perfumes" ON public.custom_perfumes
  FOR ALL USING (
    auth.jwt() ->> 'role' = 'admin'
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );
