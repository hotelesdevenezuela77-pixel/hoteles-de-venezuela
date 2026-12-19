-- =============================================================================
-- MIGRACIÓN SQL IDEMPOTENTE Y NO DESTRUCTIVA:
--   1. Tabla dedicada `public.email_outbound_drafts` con UPSERT por (draft_id, user_id)
--      y RLS estricto para los administradores autorizados.
--   2. Restauración de permiso UPDATE sobre borradores en `public.email_outbound_logs`
--      (retrocompatibilidad sin alterar registros enviados/fallidos).
--   3. Tabla `public.admin_quick_notes` (JSONB `checklist` + `updated_at`)
--      con RLS estricto por `user_id` para sincronización persistente de QuickNotesFloat.
--
-- Regla Anti-Borrado: 100% aditiva; preserva intacto todo historial existente.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. FUNCIÓN AUXILIAR DE ADMIN ESTRICTO (IDEMPOTENTE)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_hdv_strict_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    auth.role() = 'service_role'
    OR lower(trim(coalesce(auth.jwt() ->> 'email', ''))) IN (
      'hotelesdevenezuela77@gmail.com',
      'webmasterpro177@gmail.com'
    );
$$;

GRANT EXECUTE ON FUNCTION public.is_hdv_strict_admin() TO anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 2. TABLA DEDICADA DE BORRADORES DE CORREO: `public.email_outbound_drafts`
--    Clave única compuesta (draft_id, user_id) para autoguardado atómico con UPSERT
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.email_outbound_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  draft_id text NOT NULL,
  user_id uuid NOT NULL,
  recipient_email text NOT NULL DEFAULT '',
  sender_email text NOT NULL DEFAULT 'ventas@hotelesdevenezuela.com',
  subject text NOT NULL DEFAULT '',
  body_text text NOT NULL DEFAULT '',
  body_html text NULL,
  folio text NULL,
  slug text NULL,
  template_key text NOT NULL DEFAULT 'libre',
  template_name text NOT NULL DEFAULT 'Redacción libre',
  recipient_role text NULL,
  include_signature boolean NOT NULL DEFAULT true,
  bcc text[] NOT NULL DEFAULT '{}'::text[],
  bcc_backup_enabled boolean NOT NULL DEFAULT true,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_email_outbound_drafts_draft_user UNIQUE (draft_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_email_outbound_drafts_user_updated
  ON public.email_outbound_drafts (user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_email_outbound_drafts_updated_desc
  ON public.email_outbound_drafts (updated_at DESC);

CREATE OR REPLACE FUNCTION public.touch_email_outbound_draft_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := COALESCE(NEW.updated_at, now());
  IF TG_OP = 'UPDATE' AND NEW.updated_at <= OLD.updated_at THEN
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_touch_email_outbound_draft_updated_at ON public.email_outbound_drafts;
CREATE TRIGGER trg_touch_email_outbound_draft_updated_at
  BEFORE INSERT OR UPDATE ON public.email_outbound_drafts
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_email_outbound_draft_updated_at();

REVOKE ALL ON public.email_outbound_drafts FROM anon;
REVOKE ALL ON public.email_outbound_drafts FROM public;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.email_outbound_drafts TO authenticated;
GRANT ALL ON public.email_outbound_drafts TO service_role;

ALTER TABLE public.email_outbound_drafts ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  v_pol record;
BEGIN
  FOR v_pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'email_outbound_drafts'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.email_outbound_drafts', v_pol.policyname);
  END LOOP;
END $$;

CREATE POLICY "eod_strict_admin_select"
  ON public.email_outbound_drafts
  FOR SELECT
  TO authenticated
  USING (public.is_hdv_strict_admin());

CREATE POLICY "eod_strict_admin_insert"
  ON public.email_outbound_drafts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_hdv_strict_admin()
    AND user_id = auth.uid()
  );

CREATE POLICY "eod_strict_admin_update"
  ON public.email_outbound_drafts
  FOR UPDATE
  TO authenticated
  USING (
    public.is_hdv_strict_admin()
    AND user_id = auth.uid()
  )
  WITH CHECK (
    public.is_hdv_strict_admin()
    AND user_id = auth.uid()
  );

CREATE POLICY "eod_strict_admin_delete"
  ON public.email_outbound_drafts
  FOR DELETE
  TO authenticated
  USING (public.is_hdv_strict_admin());

CREATE POLICY "eod_service_role_all"
  ON public.email_outbound_drafts
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- -----------------------------------------------------------------------------
-- 3. RESTAURAR GRANT UPDATE + POLÍTICA UPDATE SOLO PARA BORRADORES EN `email_outbound_logs`
--    (Corrige la omisión de 20261218_email_outbound_logs_canonical_rls_sync.sql)
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.email_outbound_logs') IS NOT NULL THEN
    GRANT UPDATE ON public.email_outbound_logs TO authenticated;

    DROP POLICY IF EXISTS "email_outbound_admin_update_drafts" ON public.email_outbound_logs;
    CREATE POLICY "email_outbound_admin_update_drafts"
      ON public.email_outbound_logs
      FOR UPDATE
      TO authenticated
      USING (
        status = 'draft'
        AND public.is_hdv_strict_admin()
      )
      WITH CHECK (
        status = 'draft'
        AND public.is_hdv_strict_admin()
      );
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 4. TABLA PERSISTENTE DE NOTAS RÁPIDAS: `public.admin_quick_notes`
--    Checklist en JSONB + `updated_at` por `user_id` (con RLS aislado por usuario)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_quick_notes (
  user_id uuid PRIMARY KEY,
  checklist jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_quick_notes_updated_at
  ON public.admin_quick_notes (updated_at DESC);

REVOKE ALL ON public.admin_quick_notes FROM anon;
REVOKE ALL ON public.admin_quick_notes FROM public;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_quick_notes TO authenticated;
GRANT ALL ON public.admin_quick_notes TO service_role;

ALTER TABLE public.admin_quick_notes ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  v_pol record;
BEGIN
  FOR v_pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'admin_quick_notes'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.admin_quick_notes', v_pol.policyname);
  END LOOP;
END $$;

CREATE POLICY "aqn_user_select_own"
  ON public.admin_quick_notes
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "aqn_user_insert_own"
  ON public.admin_quick_notes
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "aqn_user_update_own"
  ON public.admin_quick_notes
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "aqn_user_delete_own"
  ON public.admin_quick_notes
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "aqn_service_role_all"
  ON public.admin_quick_notes
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- -----------------------------------------------------------------------------
-- 5. REFRESCAR SCHEMA CACHE DE POSTGREST
-- -----------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
