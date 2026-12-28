-- =============================================================================
-- MIGRACIÓN SQL SUPABASE (POSTGRESQL): NOTIFICACIONES AISLADAS DE PROPIETARIOS Y RLS
-- Hoteles de Venezuela (hotelesdevenezuela.com)
--
-- Objetivo:
--   1. Crear `public.owner_notifications` (avisos/mensajes propios por establecimiento)
--      y `public.owner_notification_reads` (estado de lectura por usuario y propiedad).
--   2. Aplicar RLS estricto multi-tenant para que cada propietario autenticado
--      ÚNICAMENTE pueda leer y marcar como leídas notificaciones, leads y reservas
--      de sus propios establecimientos (`establishments.owner_user_id::text = auth.uid()::text`).
--   3. Mantener acceso completo para los 2 correos administrativos estrictos
--      (`public.is_hdv_strict_admin()`) y `service_role`.
--
-- Propiedades:
--   - 100% idempotente y no destructiva (nunca borra registros ni historial).
--   - Compatible con `owner_user_id` en UUID o TEXT (`::text`).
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
-- 2. TABLA ADITIVA `public.owner_notifications`
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.owner_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id text,
  establishment_id integer NOT NULL,
  establishment_slug text,
  category text NOT NULL DEFAULT 'aviso' CHECK (
    category IN ('reserva', 'lead', 'pago', 'sello', 'resena', 'aviso')
  ),
  title text NOT NULL,
  body text,
  actor_name text,
  actor_phone text,
  action_tab text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_owner_notifications_est_created
  ON public.owner_notifications (establishment_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_owner_notifications_owner_created
  ON public.owner_notifications (owner_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_owner_notifications_unread
  ON public.owner_notifications (establishment_id, is_read)
  WHERE is_read = false;

-- -----------------------------------------------------------------------------
-- 3. TABLA ADITIVA `public.owner_notification_reads`
--    Registra el estado de lectura por usuario para notificaciones agregadas
--    (reservas, leads WhatsApp, pagos de membresía, reseñas y sellos).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.owner_notification_reads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  establishment_id integer,
  notification_key text NOT NULL,
  read_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_owner_notification_reads_user_key UNIQUE (user_id, notification_key)
);

CREATE INDEX IF NOT EXISTS idx_owner_notif_reads_user
  ON public.owner_notification_reads (user_id, read_at DESC);

-- -----------------------------------------------------------------------------
-- 4. RLS ESTRICTO EN `public.owner_notifications`
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_pol record;
BEGIN
  REVOKE ALL ON public.owner_notifications FROM anon;
  GRANT SELECT, UPDATE ON public.owner_notifications TO authenticated;
  GRANT INSERT, DELETE ON public.owner_notifications TO authenticated;
  GRANT ALL ON public.owner_notifications TO service_role;

  ALTER TABLE public.owner_notifications ENABLE ROW LEVEL SECURITY;

  FOR v_pol IN
    SELECT policyname FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'owner_notifications'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.owner_notifications', v_pol.policyname);
  END LOOP;

  CREATE POLICY "owner_notifications_strict_admin_all"
    ON public.owner_notifications
    FOR ALL
    TO authenticated
    USING (public.is_hdv_strict_admin())
    WITH CHECK (public.is_hdv_strict_admin());

  CREATE POLICY "owner_notifications_owner_select"
    ON public.owner_notifications
    FOR SELECT
    TO authenticated
    USING (
      to_regclass('public.establishments') IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM public.establishments e
        WHERE e.id = owner_notifications.establishment_id
          AND e.owner_user_id::text = auth.uid()::text
      )
    );

  CREATE POLICY "owner_notifications_owner_update_read"
    ON public.owner_notifications
    FOR UPDATE
    TO authenticated
    USING (
      to_regclass('public.establishments') IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM public.establishments e
        WHERE e.id = owner_notifications.establishment_id
          AND e.owner_user_id::text = auth.uid()::text
      )
    )
    WITH CHECK (
      to_regclass('public.establishments') IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM public.establishments e
        WHERE e.id = owner_notifications.establishment_id
          AND e.owner_user_id::text = auth.uid()::text
      )
    );

  CREATE POLICY "owner_notifications_service_role_all"
    ON public.owner_notifications
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);
END $$;

-- -----------------------------------------------------------------------------
-- 5. RLS ESTRICTO EN `public.owner_notification_reads`
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_pol record;
BEGIN
  REVOKE ALL ON public.owner_notification_reads FROM anon;
  GRANT SELECT, INSERT, UPDATE, DELETE ON public.owner_notification_reads TO authenticated;
  GRANT ALL ON public.owner_notification_reads TO service_role;

  ALTER TABLE public.owner_notification_reads ENABLE ROW LEVEL SECURITY;

  FOR v_pol IN
    SELECT policyname FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'owner_notification_reads'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.owner_notification_reads', v_pol.policyname);
  END LOOP;

  CREATE POLICY "owner_notif_reads_strict_admin_all"
    ON public.owner_notification_reads
    FOR ALL
    TO authenticated
    USING (public.is_hdv_strict_admin())
    WITH CHECK (public.is_hdv_strict_admin());

  CREATE POLICY "owner_notif_reads_self_all"
    ON public.owner_notification_reads
    FOR ALL
    TO authenticated
    USING (
      user_id = auth.uid()::text
      AND (
        establishment_id IS NULL
        OR (
          to_regclass('public.establishments') IS NOT NULL
          AND EXISTS (
            SELECT 1
            FROM public.establishments e
            WHERE e.id = owner_notification_reads.establishment_id
              AND e.owner_user_id::text = auth.uid()::text
          )
        )
      )
    )
    WITH CHECK (
      user_id = auth.uid()::text
      AND (
        establishment_id IS NULL
        OR (
          to_regclass('public.establishments') IS NOT NULL
          AND EXISTS (
            SELECT 1
            FROM public.establishments e
            WHERE e.id = owner_notification_reads.establishment_id
              AND e.owner_user_id::text = auth.uid()::text
          )
        )
      )
    );

  CREATE POLICY "owner_notif_reads_service_role_all"
    ON public.owner_notification_reads
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);
END $$;

-- -----------------------------------------------------------------------------
-- 6. VERIFICACIÓN / BLINDAJE RLS EN `public.reservations` (AISLAMIENTO POR PROPIETARIO)
--    - Admin estricto: acceso total (incluyendo Modo Asistencia).
--    - Propietario: SELECT/UPDATE únicamente sobre reservas de sus establecimientos.
--    - Turista autenticado: SELECT únicamente sobre sus propias reservas (`user_id = auth.uid()`).
--    - Visitante/autenticado: INSERT permitido para nuevas solicitudes directas.
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_pol record;
  v_has_user_id boolean;
BEGIN
  IF to_regclass('public.reservations') IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'reservations'
        AND column_name = 'user_id'
    ) INTO v_has_user_id;

    GRANT INSERT ON public.reservations TO anon, authenticated;
    GRANT SELECT, UPDATE, DELETE ON public.reservations TO authenticated;
    GRANT ALL ON public.reservations TO service_role;

    ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;

    FOR v_pol IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'reservations'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.reservations', v_pol.policyname);
    END LOOP;

    CREATE POLICY "reservations_strict_admin_all"
      ON public.reservations
      FOR ALL
      TO authenticated
      USING (public.is_hdv_strict_admin())
      WITH CHECK (public.is_hdv_strict_admin());

    CREATE POLICY "reservations_public_insert"
      ON public.reservations
      FOR INSERT
      TO anon, authenticated
      WITH CHECK (true);

    IF v_has_user_id THEN
      CREATE POLICY "reservations_owner_or_guest_select"
        ON public.reservations
        FOR SELECT
        TO authenticated
        USING (
          user_id::text = auth.uid()::text
          OR (
            to_regclass('public.establishments') IS NOT NULL
            AND EXISTS (
              SELECT 1
              FROM public.establishments e
              WHERE e.id = reservations.establishment_id
                AND e.owner_user_id::text = auth.uid()::text
            )
          )
        );
    ELSE
      CREATE POLICY "reservations_owner_select"
        ON public.reservations
        FOR SELECT
        TO authenticated
        USING (
          to_regclass('public.establishments') IS NOT NULL
          AND EXISTS (
            SELECT 1
            FROM public.establishments e
            WHERE e.id = reservations.establishment_id
              AND e.owner_user_id::text = auth.uid()::text
          )
        );
    END IF;

    CREATE POLICY "reservations_owner_update"
      ON public.reservations
      FOR UPDATE
      TO authenticated
      USING (
        to_regclass('public.establishments') IS NOT NULL
        AND EXISTS (
          SELECT 1
          FROM public.establishments e
          WHERE e.id = reservations.establishment_id
            AND e.owner_user_id::text = auth.uid()::text
        )
      )
      WITH CHECK (
        to_regclass('public.establishments') IS NOT NULL
        AND EXISTS (
          SELECT 1
          FROM public.establishments e
          WHERE e.id = reservations.establishment_id
            AND e.owner_user_id::text = auth.uid()::text
        )
      );

    CREATE POLICY "reservations_service_role_all"
      ON public.reservations
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
