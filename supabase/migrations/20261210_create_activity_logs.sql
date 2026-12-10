-- =============================================================================
-- Hoteles de Venezuela — Tabla opcional public.activity_logs
-- Ejecutar en Supabase SQL Editor para habilitar persistencia remota de
-- activityLogger.ts y eliminar respuestas 404 / PGRST205 en /rest/v1/activity_logs.
-- Script 100% idempotente y no destructivo.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NULL,
  email TEXT NOT NULL DEFAULT 'anonimo@hotelesdevenezuela.com',
  action TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at
  ON public.activity_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_activity_logs_email
  ON public.activity_logs (email);

ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'activity_logs'
      AND policyname = 'activity_logs_insert_authenticated_or_anon'
  ) THEN
    CREATE POLICY activity_logs_insert_authenticated_or_anon
      ON public.activity_logs
      FOR INSERT
      TO anon, authenticated
      WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'activity_logs'
      AND policyname = 'activity_logs_select_authenticated'
  ) THEN
    CREATE POLICY activity_logs_select_authenticated
      ON public.activity_logs
      FOR SELECT
      TO authenticated
      USING (true);
  END IF;
END $$;

-- Recargar el schema cache de PostgREST para que /rest/v1/activity_logs quede expuesto de inmediato
NOTIFY pgrst, 'reload schema';
