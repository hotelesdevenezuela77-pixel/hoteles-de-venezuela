-- =============================================================================
-- MIGRACIÓN SQL SUPABASE (POSTGRESQL): UNIFICACIÓN DE LEADS DE ESTABLECIMIENTOS Y RLS
-- Hoteles de Venezuela (hotelesdevenezuela.com)
--
-- Objetivo:
--   Garantizar que todo lead generado desde Catálogo, Detalle de Ficha o Chat
--   para cualquier establecimiento quede vinculado por `establishment_id` / `establishment_slug`
--   y sea visible tanto en `/admin/leads-capturados` como en `/mis-negocios`
--   ("CRM Leads WhatsApp" del propietario y Modo Asistencia del admin).
--
-- Propiedades:
--   - 100% idempotente y no destructiva (nunca borra registros ni historial).
--   - Compatible con `owner_user_id` en UUID o TEXT (siempre compara `::text`).
--   - Aislamiento multi-tenant real en `SELECT`/`UPDATE` para propietarios y
--     acceso total para los 2 correos administrativos estrictos (`is_hdv_strict_admin()`).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. COLUMNAS ADITIVAS E ÍNDICES DE CONSOLIDACIÓN (SIN ROMPER ESQUEMA EXISTENTE)
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.establishment_whatsapp_leads') IS NOT NULL THEN
    ALTER TABLE public.establishment_whatsapp_leads
      ADD COLUMN IF NOT EXISTS establishment_slug text,
      ADD COLUMN IF NOT EXISTS origin_source text;

    CREATE INDEX IF NOT EXISTS idx_ewl_establishment_id
      ON public.establishment_whatsapp_leads (establishment_id);
    CREATE INDEX IF NOT EXISTS idx_ewl_establishment_slug
      ON public.establishment_whatsapp_leads (lower(establishment_slug));
    CREATE INDEX IF NOT EXISTS idx_ewl_created_at
      ON public.establishment_whatsapp_leads (created_at DESC);

    -- Backfill seguro de `establishment_slug` desde `public.establishments`
    IF to_regclass('public.establishments') IS NOT NULL THEN
      UPDATE public.establishment_whatsapp_leads ewl
      SET establishment_slug = e.slug
      FROM public.establishments e
      WHERE ewl.establishment_id = e.id
        AND (ewl.establishment_slug IS NULL OR trim(ewl.establishment_slug) = '')
        AND e.slug IS NOT NULL;
    END IF;
  END IF;

  IF to_regclass('public.whatsapp_leads') IS NOT NULL THEN
    ALTER TABLE public.whatsapp_leads
      ADD COLUMN IF NOT EXISTS establishment_id integer,
      ADD COLUMN IF NOT EXISTS establishment_slug text;

    CREATE INDEX IF NOT EXISTS idx_wl_establishment_id
      ON public.whatsapp_leads (establishment_id);
    CREATE INDEX IF NOT EXISTS idx_wl_establishment_slug
      ON public.whatsapp_leads (lower(establishment_slug));
    CREATE INDEX IF NOT EXISTS idx_wl_created_at
      ON public.whatsapp_leads (created_at DESC);

    -- Backfill seguro de `establishment_slug` desde `notes` (`Slug: ...`) o `interest` (`(slug)`)
    UPDATE public.whatsapp_leads
    SET establishment_slug = lower(trim((regexp_match(notes, 'Slug:\s*([a-zA-Z0-9-]+)'))[1]))
    WHERE (establishment_slug IS NULL OR trim(establishment_slug) = '')
      AND notes IS NOT NULL
      AND notes ~* 'Slug:\s*[a-zA-Z0-9-]+';

    UPDATE public.whatsapp_leads
    SET establishment_slug = lower(trim((regexp_match(interest, '\(([a-zA-Z0-9-]+)\)\s*$'))[1]))
    WHERE (establishment_slug IS NULL OR trim(establishment_slug) = '')
      AND interest IS NOT NULL
      AND interest ~* '^Establecimiento:.*\([a-zA-Z0-9-]+\)\s*$';

    IF to_regclass('public.establishments') IS NOT NULL THEN
      UPDATE public.whatsapp_leads wl
      SET establishment_id = e.id
      FROM public.establishments e
      WHERE wl.establishment_id IS NULL
        AND wl.establishment_slug IS NOT NULL
        AND lower(wl.establishment_slug) = lower(e.slug);
    END IF;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 2. FUNCIÓN AUXILIAR DE ADMIN ESTRICTO (IDEMPOTENTE)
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
-- 3. POLÍTICAS RLS EN `public.establishment_whatsapp_leads`
--    - INSERT público (Catálogo, Detalle de Ficha, Chat, CRM)
--    - SELECT / UPDATE: Admin estricto (incluyendo Modo Asistencia) o Propietario dueño del establecimiento
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_pol record;
BEGIN
  IF to_regclass('public.establishment_whatsapp_leads') IS NOT NULL THEN
    ALTER TABLE public.establishment_whatsapp_leads ENABLE ROW LEVEL SECURITY;
    GRANT INSERT ON public.establishment_whatsapp_leads TO anon, authenticated;
    GRANT SELECT, UPDATE ON public.establishment_whatsapp_leads TO authenticated;
    GRANT ALL ON public.establishment_whatsapp_leads TO service_role;

    FOR v_pol IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'establishment_whatsapp_leads'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.establishment_whatsapp_leads', v_pol.policyname);
    END LOOP;

    CREATE POLICY "ewl_public_insert"
      ON public.establishment_whatsapp_leads
      FOR INSERT
      TO anon, authenticated
      WITH CHECK (true);

    CREATE POLICY "ewl_select_admin_or_owner"
      ON public.establishment_whatsapp_leads
      FOR SELECT
      TO authenticated
      USING (
        public.is_hdv_strict_admin()
        OR (
          to_regclass('public.establishments') IS NOT NULL
          AND EXISTS (
            SELECT 1
            FROM public.establishments e
            WHERE e.owner_user_id::text = auth.uid()::text
              AND (
                e.id = establishment_whatsapp_leads.establishment_id
                OR (
                  establishment_whatsapp_leads.establishment_slug IS NOT NULL
                  AND lower(e.slug) = lower(establishment_whatsapp_leads.establishment_slug)
                )
              )
          )
        )
      );

    CREATE POLICY "ewl_update_admin_or_owner"
      ON public.establishment_whatsapp_leads
      FOR UPDATE
      TO authenticated
      USING (
        public.is_hdv_strict_admin()
        OR (
          to_regclass('public.establishments') IS NOT NULL
          AND EXISTS (
            SELECT 1
            FROM public.establishments e
            WHERE e.owner_user_id::text = auth.uid()::text
              AND (
                e.id = establishment_whatsapp_leads.establishment_id
                OR (
                  establishment_whatsapp_leads.establishment_slug IS NOT NULL
                  AND lower(e.slug) = lower(establishment_whatsapp_leads.establishment_slug)
                )
              )
          )
        )
      )
      WITH CHECK (
        public.is_hdv_strict_admin()
        OR (
          to_regclass('public.establishments') IS NOT NULL
          AND EXISTS (
            SELECT 1
            FROM public.establishments e
            WHERE e.owner_user_id::text = auth.uid()::text
              AND (
                e.id = establishment_whatsapp_leads.establishment_id
                OR (
                  establishment_whatsapp_leads.establishment_slug IS NOT NULL
                  AND lower(e.slug) = lower(establishment_whatsapp_leads.establishment_slug)
                )
              )
          )
        )
      );

    CREATE POLICY "ewl_delete_strict_admin"
      ON public.establishment_whatsapp_leads
      FOR DELETE
      TO authenticated
      USING (public.is_hdv_strict_admin());

    CREATE POLICY "ewl_service_role_all"
      ON public.establishment_whatsapp_leads
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 4. POLÍTICAS RLS EN `public.whatsapp_leads`
--    - INSERT público (Catálogo, Detalle de Ficha, Chat)
--    - SELECT: Admin estricto (todo) o Propietario (solo leads vinculados a sus establecimientos)
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_pol record;
BEGIN
  IF to_regclass('public.whatsapp_leads') IS NOT NULL THEN
    ALTER TABLE public.whatsapp_leads ENABLE ROW LEVEL SECURITY;
    GRANT INSERT ON public.whatsapp_leads TO anon, authenticated;
    GRANT SELECT ON public.whatsapp_leads TO authenticated;
    GRANT ALL ON public.whatsapp_leads TO service_role;

    FOR v_pol IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'whatsapp_leads'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.whatsapp_leads', v_pol.policyname);
    END LOOP;

    CREATE POLICY "wl_public_insert"
      ON public.whatsapp_leads
      FOR INSERT
      TO anon, authenticated
      WITH CHECK (true);

    CREATE POLICY "wl_select_admin_or_owner_est"
      ON public.whatsapp_leads
      FOR SELECT
      TO authenticated
      USING (
        public.is_hdv_strict_admin()
        OR (
          to_regclass('public.establishments') IS NOT NULL
          AND EXISTS (
            SELECT 1
            FROM public.establishments e
            WHERE e.owner_user_id::text = auth.uid()::text
              AND (
                (whatsapp_leads.establishment_id IS NOT NULL AND e.id = whatsapp_leads.establishment_id)
                OR (whatsapp_leads.establishment_slug IS NOT NULL AND lower(e.slug) = lower(whatsapp_leads.establishment_slug))
                OR (e.slug IS NOT NULL AND length(trim(e.slug)) >= 3 AND lower(coalesce(whatsapp_leads.interest, '')) LIKE '%' || lower(trim(e.slug)) || '%')
                OR (e.slug IS NOT NULL AND length(trim(e.slug)) >= 3 AND lower(coalesce(whatsapp_leads.notes, '')) LIKE '%' || lower(trim(e.slug)) || '%')
                OR (e.name IS NOT NULL AND length(trim(e.name)) >= 4 AND lower(coalesce(whatsapp_leads.interest, '')) LIKE '%' || lower(trim(e.name)) || '%')
              )
          )
        )
      );

    CREATE POLICY "wl_strict_admin_write"
      ON public.whatsapp_leads
      FOR UPDATE
      TO authenticated
      USING (public.is_hdv_strict_admin())
      WITH CHECK (public.is_hdv_strict_admin());

    CREATE POLICY "wl_strict_admin_delete"
      ON public.whatsapp_leads
      FOR DELETE
      TO authenticated
      USING (public.is_hdv_strict_admin());

    CREATE POLICY "wl_service_role_all"
      ON public.whatsapp_leads
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 5. POLÍTICAS RLS EN `public.analytics_events`
--    - INSERT público (eventos de visita, clic WhatsApp y leads)
--    - SELECT: Admin estricto (todo) o Propietario (solo eventos de sus establecimientos)
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_pol record;
BEGIN
  IF to_regclass('public.analytics_events') IS NOT NULL THEN
    ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;
    GRANT INSERT ON public.analytics_events TO anon, authenticated;
    GRANT SELECT ON public.analytics_events TO authenticated;
    GRANT ALL ON public.analytics_events TO service_role;

    FOR v_pol IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'analytics_events'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.analytics_events', v_pol.policyname);
    END LOOP;

    CREATE POLICY "ae_public_insert"
      ON public.analytics_events
      FOR INSERT
      TO anon, authenticated
      WITH CHECK (true);

    CREATE POLICY "ae_select_admin_or_owner_est"
      ON public.analytics_events
      FOR SELECT
      TO authenticated
      USING (
        public.is_hdv_strict_admin()
        OR (
          to_regclass('public.establishments') IS NOT NULL
          AND EXISTS (
            SELECT 1
            FROM public.establishments e
            WHERE e.owner_user_id::text = auth.uid()::text
              AND (
                (analytics_events.establishment_id IS NOT NULL AND e.id = analytics_events.establishment_id)
                OR (e.slug IS NOT NULL AND length(trim(e.slug)) >= 3 AND lower(coalesce(analytics_events.page_url, '')) LIKE '%/establecimiento/' || lower(trim(e.slug)) || '%')
                OR (e.slug IS NOT NULL AND length(trim(e.slug)) >= 3 AND lower(coalesce(analytics_events.extra_data::text, '')) LIKE '%' || lower(trim(e.slug)) || '%')
              )
          )
        )
      );

    CREATE POLICY "ae_strict_admin_delete"
      ON public.analytics_events
      FOR DELETE
      TO authenticated
      USING (public.is_hdv_strict_admin());

    CREATE POLICY "ae_service_role_all"
      ON public.analytics_events
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 6. REFRESCAR SCHEMA CACHE DE POSTGREST
-- -----------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
