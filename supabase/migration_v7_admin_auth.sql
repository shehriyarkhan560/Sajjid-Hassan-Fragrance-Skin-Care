-- ========================================================
-- Migration v7: Persistent Admin Auth, One-Time Setup & IP Lockouts
-- Run this in Supabase Dashboard -> SQL Editor -> New Query
-- ========================================================

CREATE TABLE IF NOT EXISTS public.admin_accounts (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL DEFAULT 'Administrator',
  phone TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'admin',
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL DEFAULT 'bcrypt',
  email_verified BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_setup_state (
  id TEXT PRIMARY KEY,
  completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  admin_user_id TEXT
);

CREATE TABLE IF NOT EXISTS public.admin_ip_lockouts (
  ip TEXT PRIMARY KEY,
  locked_at TIMESTAMPTZ NOT NULL,
  locked_until TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_admin_accounts_email ON public.admin_accounts (lower(email));
CREATE INDEX IF NOT EXISTS idx_admin_ip_lockouts_until ON public.admin_ip_lockouts (locked_until);

-- Enable Row Level Security with NO public/anon access.
-- Only the server-side SUPABASE_SERVICE_ROLE_KEY can read or write these tables.
ALTER TABLE public.admin_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_setup_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_ip_lockouts ENABLE ROW LEVEL SECURITY;
