-- =============================================================================
-- MIGRACIÓN SQL SUPABASE (POSTGRESQL): LECTURA RLS DE `membership_payments` PARA PROPIETARIOS
-- Hoteles de Venezuela (hotelesdevenezuela.com)
--
-- Objetivo:
--   Permitir que cada propietario autenticado pueda leer (`SELECT`) exclusivamente
--   el historial de pagos/facturas de membresía de sus propios establecimientos
--   (`establishments.owner_user_id = auth.uid()`), manteniendo acceso completo
--   para los 2 correos admin estrictos (`public.is_hdv_strict_admin()`), `service_role`
--   y el `INSERT` público de `/reportar-pago`.
--
-- Propiedades:
--   - 100% idempotente y no destructiva (nunca borra registros ni historial).
--   - Comparación segura con `::text` (compatible con UUID o TEXT).
-- =============================================================================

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

DO $$
DECLARE
  v_pol record;
BEGIN
  IF to_regclass('public.membership_payments') IS NOT NULL THEN
    REVOKE SELECT, UPDATE, DELETE ON public.membership_payments FROM anon;
    GRANT INSERT ON public.membership_payments TO anon, authenticated;
    GRANT SELECT ON public.membership_payments TO authenticated;
    GRANT ALL ON public.membership_payments TO service_role;

    ALTER TABLE public.membership_payments ENABLE ROW LEVEL SECURITY;

    FOR v_pol IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'membership_payments'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.membership_payments', v_pol.policyname);
    END LOOP;

    -- 1. Acceso total para los 2 correos administrativos estrictos (incluyendo Modo Asistencia)
    CREATE POLICY "membership_payments_strict_admin_all"
      ON public.membership_payments
      FOR ALL
      TO authenticated
      USING (public.is_hdv_strict_admin())
      WITH CHECK (public.is_hdv_strict_admin());

    -- 2. Lectura aislada para cada propietario sobre sus propios establecimientos
    CREATE POLICY "membership_payments_owner_select"
      ON public.membership_payments
      FOR SELECT
      TO authenticated
      USING (
        establishment_id IS NOT NULL
        AND to_regclass('public.establishments') IS NOT NULL
        AND EXISTS (
          SELECT 1
          FROM public.establishments e
          WHERE e.id = membership_payments.establishment_id
            AND e.owner_user_id::text = auth.uid()::text
        )
      );

    -- 3. Reporte público de pago (/reportar-pago)
    CREATE POLICY "membership_payments_public_insert_report"
      ON public.membership_payments
      FOR INSERT
      TO anon, authenticated
      WITH CHECK (true);

    -- 4. Acceso de servidor
    CREATE POLICY "membership_payments_service_role_all"
      ON public.membership_payments
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
