-- ========================================================
-- SAJID HASSAN – FRAGRANCE & SKIN CARE
-- MASTER UPGRADE MIGRATION (V5)
-- Fixes:
--   1. Missing promotional_banners table & RLS
--   2. Relational fragrance_notes, seasons, product_notes, product_seasons
--   3. Product classification (Arabic / French / Other)
--   4. Hardened Supabase Storage bucket RLS policies (admin-only writes/deletes)
--   5. Safe indexes and seed data (idempotent)
-- ========================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 0. Reusable admin role helper (supports JWT role claim or profiles.role)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT (
    COALESCE(auth.jwt() ->> 'role', '') = 'admin'
    OR COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );
$$;

-- 1. PROMOTIONAL BANNERS TABLE (Previously missing from migrations!)
CREATE TABLE IF NOT EXISTS public.promotional_banners (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subtitle TEXT,
  badge TEXT,
  desktop_image_url TEXT NOT NULL,
  mobile_image_url TEXT,
  button_text TEXT DEFAULT 'Shop Now',
  button_link TEXT DEFAULT '/products',
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INT NOT NULL DEFAULT 1,
  start_date TEXT,
  end_date TEXT,
  auto_slide_duration INT DEFAULT 5,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.promotional_banners ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public banners viewable" ON public.promotional_banners;
CREATE POLICY "Public banners viewable" ON public.promotional_banners
  FOR SELECT USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admin manage banners" ON public.promotional_banners;
CREATE POLICY "Admin manage banners" ON public.promotional_banners
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE INDEX IF NOT EXISTS idx_banners_active_order
  ON public.promotional_banners (is_active, display_order);

-- 2. EXTEND PRODUCTS TABLE FOR EXPLICIT CLASSIFICATION & RELATIONAL IDS
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS perfume_classification TEXT,
  ADD COLUMN IF NOT EXISTS note_ids TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS season_ids TEXT[] DEFAULT ARRAY[]::TEXT[];

CREATE INDEX IF NOT EXISTS idx_products_classification
  ON public.products (perfume_classification);
CREATE INDEX IF NOT EXISTS idx_products_active_order
  ON public.products (is_active, display_order);

-- 3. FRAGRANCE NOTES TABLE (Managed from Admin Panel)
CREATE TABLE IF NOT EXISTS public.fragrance_notes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  image TEXT,
  description TEXT,
  keywords TEXT[] DEFAULT ARRAY[]::TEXT[],
  display_order INT NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.fragrance_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public fragrance notes viewable" ON public.fragrance_notes;
CREATE POLICY "Public fragrance notes viewable" ON public.fragrance_notes
  FOR SELECT USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admin manage fragrance notes" ON public.fragrance_notes;
CREATE POLICY "Admin manage fragrance notes" ON public.fragrance_notes
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 4. SEASONS TABLE (Managed from Admin Panel)
CREATE TABLE IF NOT EXISTS public.seasons (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  image TEXT,
  description TEXT,
  display_order INT NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.seasons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public seasons viewable" ON public.seasons;
CREATE POLICY "Public seasons viewable" ON public.seasons
  FOR SELECT USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admin manage seasons" ON public.seasons;
CREATE POLICY "Admin manage seasons" ON public.seasons
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 5. PRODUCT <-> FRAGRANCE NOTES JUNCTION TABLE
CREATE TABLE IF NOT EXISTS public.product_notes (
  product_id TEXT NOT NULL,
  note_id TEXT NOT NULL REFERENCES public.fragrance_notes(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  PRIMARY KEY (product_id, note_id)
);

ALTER TABLE public.product_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public product notes viewable" ON public.product_notes;
CREATE POLICY "Public product notes viewable" ON public.product_notes
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin manage product notes" ON public.product_notes;
CREATE POLICY "Admin manage product notes" ON public.product_notes
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE INDEX IF NOT EXISTS idx_product_notes_note_id ON public.product_notes(note_id);
CREATE INDEX IF NOT EXISTS idx_product_notes_product_id ON public.product_notes(product_id);

-- 6. PRODUCT <-> SEASONS JUNCTION TABLE
CREATE TABLE IF NOT EXISTS public.product_seasons (
  product_id TEXT NOT NULL,
  season_id TEXT NOT NULL REFERENCES public.seasons(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  PRIMARY KEY (product_id, season_id)
);

ALTER TABLE public.product_seasons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public product seasons viewable" ON public.product_seasons;
CREATE POLICY "Public product seasons viewable" ON public.product_seasons
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin manage product seasons" ON public.product_seasons;
CREATE POLICY "Admin manage product seasons" ON public.product_seasons
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE INDEX IF NOT EXISTS idx_product_seasons_season_id ON public.product_seasons(season_id);
CREATE INDEX IF NOT EXISTS idx_product_seasons_product_id ON public.product_seasons(product_id);

-- 7. SAFE INITIAL SEASONS (Only inserts missing rows; preserves existing data)
INSERT INTO public.seasons (id, name, slug, image, display_order, is_active)
VALUES
  ('season-winter', 'Winter', 'winter', '/images/sections/seasons/winter.jpg', 1, true),
  ('season-autumn', 'Autumn', 'autumn', '/images/sections/seasons/autumn.jpg', 2, true),
  ('season-spring', 'Spring', 'spring', '/images/sections/seasons/spring.jpg', 3, true),
  ('season-summer', 'Summer', 'summer', '/images/sections/seasons/summer.jpg', 4, true)
ON CONFLICT (id) DO NOTHING;

-- 8. HARDEN STORAGE BUCKETS & RLS POLICIES
-- Ensure both 'products' and 'banners' buckets exist and are publicly readable
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'products',
  'products',
  true,
  10485760, -- 10MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'banners',
  'banners',
  true,
  10485760, -- 10MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];

-- REMOVE insecure public write/delete policies from schema.sql!
DROP POLICY IF EXISTS "Allow product uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow product updates" ON storage.objects;
DROP POLICY IF EXISTS "Allow product deletions" ON storage.objects;
DROP POLICY IF EXISTS "Public products images access" ON storage.objects;
DROP POLICY IF EXISTS "Public banners images access" ON storage.objects;
DROP POLICY IF EXISTS "Admin upload products images" ON storage.objects;
DROP POLICY IF EXISTS "Admin update products images" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete products images" ON storage.objects;
DROP POLICY IF EXISTS "Admin upload banners images" ON storage.objects;
DROP POLICY IF EXISTS "Admin update banners images" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete banners images" ON storage.objects;

-- Public READ only for product and banner image buckets
CREATE POLICY "Public products images access"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'products');

CREATE POLICY "Public banners images access"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'banners');

-- Admin-ONLY INSERT/UPDATE/DELETE (Service Role bypasses RLS safely on backend API)
CREATE POLICY "Admin upload products images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'products' AND public.is_admin());

CREATE POLICY "Admin update products images"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'products' AND public.is_admin());

CREATE POLICY "Admin delete products images"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'products' AND public.is_admin());

CREATE POLICY "Admin upload banners images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'banners' AND public.is_admin());

CREATE POLICY "Admin update banners images"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'banners' AND public.is_admin());

CREATE POLICY "Admin delete banners images"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'banners' AND public.is_admin());

-- Private receipts bucket (never publicly writable/listable)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'receipts',
  'receipts',
  false,
  5242880, -- 5MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "Admin read receipts" ON storage.objects;
CREATE POLICY "Admin read receipts"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'receipts' AND public.is_admin());

DROP POLICY IF EXISTS "Admin delete receipts" ON storage.objects;
CREATE POLICY "Admin delete receipts"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'receipts' AND public.is_admin());
