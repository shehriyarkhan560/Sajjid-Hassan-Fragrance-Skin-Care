-- ========================================================
-- SAJID HASSAN – FRAGRANCE & SKIN CARE
-- MIGRATION V6: SECURE ADMIN INVITATION, EMAIL VERIFICATION,
-- PASSWORD RESET & EMAIL CHANGE SYSTEM
-- ========================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Extend profiles with verification & status tracking
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now());

-- 2. Single-use, expiring Admin Invitations (stores SHA-256 token hash only!)
CREATE TABLE IF NOT EXISTS public.admin_invitations (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  invited_email TEXT,
  invited_by TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role = 'admin'),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ,
  accepted_user_id TEXT,
  accepted_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_admin_invitations_token_hash
  ON public.admin_invitations (token_hash);
CREATE INDEX IF NOT EXISTS idx_admin_invitations_status_exp
  ON public.admin_invitations (status, expires_at);

-- 3. Single-use Admin Email Verification tokens (stores SHA-256 token hash only!)
CREATE TABLE IF NOT EXISTS public.admin_email_verifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN NOT NULL DEFAULT false,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_admin_email_verifications_hash
  ON public.admin_email_verifications (token_hash);

-- 4. Single-use Admin Password Reset tokens (stores SHA-256 token hash only!)
CREATE TABLE IF NOT EXISTS public.admin_password_resets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN NOT NULL DEFAULT false,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_admin_password_resets_hash
  ON public.admin_password_resets (token_hash);

-- 5. Single-use Admin Email Change requests (stores SHA-256 token hash only!)
CREATE TABLE IF NOT EXISTS public.admin_email_changes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  old_email TEXT NOT NULL,
  new_email TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'cancelled', 'expired')),
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_admin_email_changes_hash
  ON public.admin_email_changes (token_hash);

-- 6. Strict Row Level Security: ADMIN ONLY (Service role bypasses RLS safely on backend)
ALTER TABLE public.admin_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_email_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_password_resets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_email_changes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin manage invitations" ON public.admin_invitations;
CREATE POLICY "Admin manage invitations" ON public.admin_invitations
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin manage email verifications" ON public.admin_email_verifications;
CREATE POLICY "Admin manage email verifications" ON public.admin_email_verifications
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin manage password resets" ON public.admin_password_resets;
CREATE POLICY "Admin manage password resets" ON public.admin_password_resets
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin manage email changes" ON public.admin_email_changes;
CREATE POLICY "Admin manage email changes" ON public.admin_email_changes
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
