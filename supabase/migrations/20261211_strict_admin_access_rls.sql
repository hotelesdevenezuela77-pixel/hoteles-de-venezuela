-- =============================================================================
-- MIGRACIÓN SQL SUPABASE (POSTGRESQL): CONTROL DE ACCESO ADMINISTRATIVO ESTRICTO
-- Hoteles de Venezuela (hotelesdevenezuela.com)
--
-- Regla obligatoria:
--   ÚNICAMENTE 'hotelesdevenezuela77@gmail.com' y 'webmasterpro177@gmail.com'
--   (además de service_role del servidor) tienen privilegios administrativos.
--
-- Características:
--   - 100% idempotente y no destructiva (nunca borra registros ni historial)
--   - Función centralizada public.is_hdv_strict_admin()
--   - Trigger de protección en public.user_profiles para impedir asignaciones
--     de rol admin/superadmin/administrator a cuentas no autorizadas
--   - Políticas RLS endurecidas en tablas administrativas y sensibles
--   - Refresco inmediato del schema cache de PostgREST
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. FUNCIÓN CENTRALIZADA DE VERIFICACIÓN ADMINISTRATIVA ESTRICTA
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

COMMENT ON FUNCTION public.is_hdv_strict_admin() IS
  'Devuelve true únicamente para service_role o los dos correos administrativos autorizados de Hoteles de Venezuela.';

GRANT EXECUTE ON FUNCTION public.is_hdv_strict_admin() TO anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 2. ENDURECIMIENTO DE public.user_profiles (SIN ROLES ADMIN POR DEFECTO)
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.user_profiles') IS NOT NULL THEN
    -- 2.1 Asegurar rol admin en los 2 correos autorizados si ya existen
    UPDATE public.user_profiles
    SET role = 'admin'
    WHERE lower(trim(coalesce(email, ''))) IN (
      'hotelesdevenezuela77@gmail.com',
      'webmasterpro177@gmail.com'
    )
      AND lower(trim(coalesce(role, ''))) <> 'admin';

    -- 2.2 Degradar cualquier otra cuenta con rol privilegiado (sin borrar datos)
    UPDATE public.user_profiles up
    SET role = CASE
      WHEN to_regclass('public.establishments') IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.establishments e WHERE e.owner_user_id = up.user_id
      ) THEN 'owner'
      ELSE 'user'
    END
    WHERE lower(trim(coalesce(up.email, ''))) NOT IN (
      'hotelesdevenezuela77@gmail.com',
      'webmasterpro177@gmail.com'
    )
      AND lower(trim(coalesce(up.role, ''))) IN (
        'admin', 'superadmin', 'administrator', 'staff', 'hdv_staff', 'internal'
      );

    -- 2.3 Asegurar que el default de la columna role sea 'user'
    ALTER TABLE public.user_profiles
      ALTER COLUMN role SET DEFAULT 'user';
  END IF;
END $$;

-- Trigger obligatorio: impide que cualquier alta o actualización asigne rol admin
-- a correos distintos de hotelesdevenezuela77@gmail.com o webmasterpro177@gmail.com
CREATE OR REPLACE FUNCTION public.enforce_strict_admin_user_profile_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text;
  v_role text;
BEGIN
  v_email := lower(trim(coalesce(NEW.email, '')));
  v_role := lower(trim(coalesce(NEW.role, '')));

  IF v_email IN ('hotelesdevenezuela77@gmail.com', 'webmasterpro177@gmail.com') THEN
    NEW.role := 'admin';
    RETURN NEW;
  END IF;

  IF v_role IN ('admin', 'superadmin', 'administrator', 'staff', 'hdv_staff', 'internal') THEN
    IF TG_OP = 'UPDATE' AND lower(trim(coalesce(OLD.role, ''))) IN ('owner', 'business_owner') THEN
      NEW.role := 'owner';
    ELSE
      NEW.role := 'user';
    END IF;
  ELSIF v_role = '' THEN
    NEW.role := 'user';
  ELSIF v_role = 'business_owner' THEN
    NEW.role := 'owner';
  END IF;

  RETURN NEW;
END;
$$;

DO $$
DECLARE
  v_pol record;
BEGIN
  IF to_regclass('public.user_profiles') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS trg_enforce_strict_admin_user_profile_role ON public.user_profiles;
    CREATE TRIGGER trg_enforce_strict_admin_user_profile_role
      BEFORE INSERT OR UPDATE ON public.user_profiles
      FOR EACH ROW
      EXECUTE FUNCTION public.enforce_strict_admin_user_profile_role();

    -- Bloquear acceso anónimo a perfiles de usuario y limitar RLS
    REVOKE ALL ON public.user_profiles FROM anon;
    GRANT SELECT, INSERT, UPDATE ON public.user_profiles TO authenticated;
    GRANT ALL ON public.user_profiles TO service_role;

    ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

    FOR v_pol IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'user_profiles'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.user_profiles', v_pol.policyname);
    END LOOP;

    CREATE POLICY "user_profiles_select_self_or_strict_admin"
      ON public.user_profiles
      FOR SELECT
      TO authenticated
      USING (user_id = auth.uid() OR public.is_hdv_strict_admin());

    CREATE POLICY "user_profiles_insert_self_or_strict_admin"
      ON public.user_profiles
      FOR INSERT
      TO authenticated
      WITH CHECK (user_id = auth.uid() OR public.is_hdv_strict_admin());

    CREATE POLICY "user_profiles_update_self_or_strict_admin"
      ON public.user_profiles
      FOR UPDATE
      TO authenticated
      USING (user_id = auth.uid() OR public.is_hdv_strict_admin())
      WITH CHECK (user_id = auth.uid() OR public.is_hdv_strict_admin());

    CREATE POLICY "user_profiles_delete_strict_admin"
      ON public.user_profiles
      FOR DELETE
      TO authenticated
      USING (public.is_hdv_strict_admin());

    CREATE POLICY "user_profiles_service_role_all"
      ON public.user_profiles
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 3. RLS ESTRICTO EN public.email_outbound_logs
--    Solo service_role y los 2 correos admin autorizados (bloqueo total a anon y usuarios comunes)
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_pol record;
BEGIN
  IF to_regclass('public.email_outbound_logs') IS NOT NULL THEN
    REVOKE ALL ON public.email_outbound_logs FROM anon;
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.email_outbound_logs TO authenticated;
    GRANT ALL ON public.email_outbound_logs TO service_role;

    ALTER TABLE public.email_outbound_logs ENABLE ROW LEVEL SECURITY;

    FOR v_pol IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'email_outbound_logs'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.email_outbound_logs', v_pol.policyname);
    END LOOP;

    CREATE POLICY "email_outbound_logs_strict_admin_all"
      ON public.email_outbound_logs
      FOR ALL
      TO authenticated
      USING (public.is_hdv_strict_admin())
      WITH CHECK (public.is_hdv_strict_admin());

    CREATE POLICY "email_outbound_logs_service_role_all"
      ON public.email_outbound_logs
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 4. RLS ESTRICTO E INMUTABLE EN public.security_audit_logs
--    Bloqueo a anon y usuarios comunes; lectura global solo para los 2 correos admin
--    (los propietarios SaaS solo ven los logs de su propio tenant_id)
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_pol record;
BEGIN
  IF to_regclass('public.security_audit_logs') IS NOT NULL THEN
    REVOKE ALL ON public.security_audit_logs FROM anon;
    GRANT SELECT, INSERT ON public.security_audit_logs TO authenticated;
    GRANT ALL ON public.security_audit_logs TO service_role;

    ALTER TABLE public.security_audit_logs ENABLE ROW LEVEL SECURITY;

    FOR v_pol IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'security_audit_logs'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.security_audit_logs', v_pol.policyname);
    END LOOP;

    CREATE POLICY "sec_audit_select_strict_admin_or_tenant_owner"
      ON public.security_audit_logs
      FOR SELECT
      TO authenticated
      USING (
        public.is_hdv_strict_admin()
        OR (
          tenant_id IS NOT NULL
          AND to_regclass('public.establishments') IS NOT NULL
          AND EXISTS (
            SELECT 1
            FROM public.establishments e
            WHERE e.id = security_audit_logs.tenant_id
              AND e.owner_user_id = auth.uid()
          )
        )
        OR (actor_id IS NOT NULL AND actor_id = auth.uid())
      );

    CREATE POLICY "sec_audit_insert_authenticated_self"
      ON public.security_audit_logs
      FOR INSERT
      TO authenticated
      WITH CHECK (
        auth.uid() IS NOT NULL
        AND (actor_id IS NULL OR actor_id = auth.uid())
        AND (
          actor_email IS NULL
          OR lower(trim(actor_email)) = lower(trim(coalesce(auth.jwt() ->> 'email', '')))
        )
      );

    CREATE POLICY "sec_audit_service_role_all"
      ON public.security_audit_logs
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 5. RLS ESTRICTO EN public.activity_logs
--    Solo los 2 correos admin y service_role pueden leer logs de actividad
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_pol record;
BEGIN
  IF to_regclass('public.activity_logs') IS NOT NULL THEN
    REVOKE ALL ON public.activity_logs FROM anon;
    GRANT SELECT, INSERT ON public.activity_logs TO authenticated;
    GRANT ALL ON public.activity_logs TO service_role;

    ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

    FOR v_pol IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'activity_logs'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.activity_logs', v_pol.policyname);
    END LOOP;

    CREATE POLICY "activity_logs_select_strict_admin"
      ON public.activity_logs
      FOR SELECT
      TO authenticated
      USING (public.is_hdv_strict_admin());

    CREATE POLICY "activity_logs_insert_authenticated_self"
      ON public.activity_logs
      FOR INSERT
      TO authenticated
      WITH CHECK (
        auth.uid() IS NOT NULL
        AND (user_id IS NULL OR user_id = auth.uid()::text)
        AND lower(trim(coalesce(email, ''))) = lower(trim(coalesce(auth.jwt() ->> 'email', '')))
      );

    CREATE POLICY "activity_logs_service_role_all"
      ON public.activity_logs
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 6. RLS ESTRICTO EN public.expedition_guides Y public.expedition_tag_catalog
--    Lectura pública solo en fichas publicadas; gestión/borradores solo 2 correos admin
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_pol record;
BEGIN
  IF to_regclass('public.expedition_guides') IS NOT NULL THEN
    ALTER TABLE public.expedition_guides ENABLE ROW LEVEL SECURITY;

    FOR v_pol IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'expedition_guides'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.expedition_guides', v_pol.policyname);
    END LOOP;

    CREATE POLICY "expedition_guides_public_select_published"
      ON public.expedition_guides
      FOR SELECT
      TO anon, authenticated
      USING (status = 'published');

    CREATE POLICY "expedition_guides_strict_admin_all"
      ON public.expedition_guides
      FOR ALL
      TO authenticated
      USING (public.is_hdv_strict_admin())
      WITH CHECK (public.is_hdv_strict_admin());

    CREATE POLICY "expedition_guides_service_role_all"
      ON public.expedition_guides
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;

  IF to_regclass('public.expedition_tag_catalog') IS NOT NULL THEN
    ALTER TABLE public.expedition_tag_catalog ENABLE ROW LEVEL SECURITY;

    FOR v_pol IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'expedition_tag_catalog'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.expedition_tag_catalog', v_pol.policyname);
    END LOOP;

    CREATE POLICY "expedition_tags_public_select"
      ON public.expedition_tag_catalog
      FOR SELECT
      TO anon, authenticated
      USING (true);

    CREATE POLICY "expedition_tags_strict_admin_write"
      ON public.expedition_tag_catalog
      FOR ALL
      TO authenticated
      USING (public.is_hdv_strict_admin())
      WITH CHECK (public.is_hdv_strict_admin());

    CREATE POLICY "expedition_tags_service_role_all"
      ON public.expedition_tag_catalog
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 7. OTRAS TABLAS ADMINISTRATIVAS / SENSIBLES (SI EXISTEN EN EL PROYECTO)
--    exchange_rates, support_tickets, tenant_security_controls,
--    commercial_prospects, membership_payments, payment_reports
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_pol record;
BEGIN
  -- 7.1 exchange_rates: lectura pública de tasa BCV; escritura solo 2 correos admin
  IF to_regclass('public.exchange_rates') IS NOT NULL THEN
    ALTER TABLE public.exchange_rates ENABLE ROW LEVEL SECURITY;
    REVOKE INSERT, UPDATE, DELETE ON public.exchange_rates FROM anon;

    FOR v_pol IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'exchange_rates'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.exchange_rates', v_pol.policyname);
    END LOOP;

    CREATE POLICY "exchange_rates_public_select"
      ON public.exchange_rates
      FOR SELECT
      TO anon, authenticated
      USING (true);

    CREATE POLICY "exchange_rates_strict_admin_write"
      ON public.exchange_rates
      FOR ALL
      TO authenticated
      USING (public.is_hdv_strict_admin())
      WITH CHECK (public.is_hdv_strict_admin());

    CREATE POLICY "exchange_rates_service_role_all"
      ON public.exchange_rates
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;

  -- 7.2 support_tickets: cero acceso anon; admin estricto o propietario de la propiedad
  IF to_regclass('public.support_tickets') IS NOT NULL THEN
    REVOKE ALL ON public.support_tickets FROM anon;
    ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

    FOR v_pol IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'support_tickets'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.support_tickets', v_pol.policyname);
    END LOOP;

    CREATE POLICY "support_tickets_strict_admin_or_owner"
      ON public.support_tickets
      FOR ALL
      TO authenticated
      USING (
        public.is_hdv_strict_admin()
        OR (
          establishment_id IS NOT NULL
          AND to_regclass('public.establishments') IS NOT NULL
          AND EXISTS (
            SELECT 1
            FROM public.establishments e
            WHERE e.id = support_tickets.establishment_id
              AND e.owner_user_id = auth.uid()
          )
        )
      )
      WITH CHECK (
        public.is_hdv_strict_admin()
        OR (
          establishment_id IS NOT NULL
          AND to_regclass('public.establishments') IS NOT NULL
          AND EXISTS (
            SELECT 1
            FROM public.establishments e
            WHERE e.id = support_tickets.establishment_id
              AND e.owner_user_id = auth.uid()
          )
        )
      );

    CREATE POLICY "support_tickets_service_role_all"
      ON public.support_tickets
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;

  -- 7.3 tenant_security_controls: candados forenses solo 2 correos admin (dueño solo lectura del suyo)
  IF to_regclass('public.tenant_security_controls') IS NOT NULL THEN
    REVOKE ALL ON public.tenant_security_controls FROM anon;
    ALTER TABLE public.tenant_security_controls ENABLE ROW LEVEL SECURITY;

    FOR v_pol IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'tenant_security_controls'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.tenant_security_controls', v_pol.policyname);
    END LOOP;

    CREATE POLICY "tenant_sec_controls_strict_admin_all"
      ON public.tenant_security_controls
      FOR ALL
      TO authenticated
      USING (public.is_hdv_strict_admin())
      WITH CHECK (public.is_hdv_strict_admin());

    CREATE POLICY "tenant_sec_controls_owner_select"
      ON public.tenant_security_controls
      FOR SELECT
      TO authenticated
      USING (
        to_regclass('public.establishments') IS NOT NULL
        AND EXISTS (
          SELECT 1
          FROM public.establishments e
          WHERE e.id = tenant_security_controls.tenant_id
            AND e.owner_user_id = auth.uid()
        )
      );

    CREATE POLICY "tenant_sec_controls_service_role_all"
      ON public.tenant_security_controls
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;

  -- 7.4 commercial_prospects y membership_payments: cero lectura anon/usuarios; lectura y gestión solo 2 admins
  --     (se conserva INSERT en pre-registro si se inserta desde el flujo comercial)
  IF to_regclass('public.commercial_prospects') IS NOT NULL THEN
    REVOKE SELECT, UPDATE, DELETE ON public.commercial_prospects FROM anon;
    ALTER TABLE public.commercial_prospects ENABLE ROW LEVEL SECURITY;

    FOR v_pol IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'commercial_prospects'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.commercial_prospects', v_pol.policyname);
    END LOOP;

    CREATE POLICY "commercial_prospects_strict_admin_all"
      ON public.commercial_prospects
      FOR ALL
      TO authenticated
      USING (public.is_hdv_strict_admin())
      WITH CHECK (public.is_hdv_strict_admin());

    CREATE POLICY "commercial_prospects_public_insert_prereg"
      ON public.commercial_prospects
      FOR INSERT
      TO anon, authenticated
      WITH CHECK (true);

    CREATE POLICY "commercial_prospects_service_role_all"
      ON public.commercial_prospects
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;

  IF to_regclass('public.membership_payments') IS NOT NULL THEN
    REVOKE SELECT, UPDATE, DELETE ON public.membership_payments FROM anon;
    ALTER TABLE public.membership_payments ENABLE ROW LEVEL SECURITY;

    FOR v_pol IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'membership_payments'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.membership_payments', v_pol.policyname);
    END LOOP;

    CREATE POLICY "membership_payments_strict_admin_all"
      ON public.membership_payments
      FOR ALL
      TO authenticated
      USING (public.is_hdv_strict_admin())
      WITH CHECK (public.is_hdv_strict_admin());

    CREATE POLICY "membership_payments_public_insert_report"
      ON public.membership_payments
      FOR INSERT
      TO anon, authenticated
      WITH CHECK (true);

    CREATE POLICY "membership_payments_service_role_all"
      ON public.membership_payments
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 8. REFRESCAR SCHEMA CACHE DE POSTGREST
-- -----------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
