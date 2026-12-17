-- =============================================================================
-- MIGRACIÓN SQL SUPABASE (POSTGRESQL): PERSISTENCIA REAL Y RLS DE MÓDULOS /mis-negocios
-- Hoteles de Venezuela (hotelesdevenezuela.com)
--
-- Tablas creadas/consolidadas (100% idempotentes y aditivas):
--   1. public.establishment_calendar_events (Agenda y Calendario de Propietarios)
--   2. public.pos_charges                   (Punto de Venta Club POS)
--   3. public.hotel_finance_transactions    (Flujo de Caja Interno / Finanzas)
--   4. public.support_tickets               (Soporte Técnico Propietarios & Global)
--
-- Seguridad y principios arquitectónicos:
--   - Modelo 0% comisiones / trato directo sin intermediarios.
--   - Nunca borra, trunca ni reinicia tablas ni datos históricos.
--   - Compatible con public.establishments(id) en INTEGER o BIGINT y con
--     public.establishments(owner_user_id) en UUID o TEXT (siempre compara ::text).
--   - Sin asumir IDs sintéticos de pre-registro (>= 900000): el aislamiento valida
--     la existencia y titularidad real en public.establishments.
--   - Acceso completo para los 2 correos administrativos estrictos
--     (public.is_hdv_strict_admin(), incluyendo Modo Asistencia) y service_role.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 0. FUNCIONES AUXILIARES IDEMPOTENTES (ADMIN ESTRICTO, TITULARIDAD Y UPDATED_AT)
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

CREATE OR REPLACE FUNCTION public.hdv_user_owns_establishment(p_establishment_id bigint)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owns boolean := false;
BEGIN
  IF p_establishment_id IS NULL OR p_establishment_id <= 0 THEN
    RETURN false;
  END IF;

  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  IF to_regclass('public.establishments') IS NULL THEN
    RETURN false;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.establishments e
    WHERE e.id = p_establishment_id
      AND e.owner_user_id IS NOT NULL
      AND e.owner_user_id::text = auth.uid()::text
  ) INTO v_owns;

  RETURN coalesce(v_owns, false);
END;
$$;

GRANT EXECUTE ON FUNCTION public.hdv_user_owns_establishment(bigint) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.hdv_touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- =============================================================================
-- 1. TABLA: public.establishment_calendar_events (Agenda y Calendario)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.establishment_calendar_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  establishment_id bigint NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  start_date timestamptz NOT NULL,
  end_date timestamptz NOT NULL,
  event_type text NOT NULL DEFAULT 'tarea',
  status text NOT NULL DEFAULT 'pendiente',
  color text NOT NULL DEFAULT '#00C8D4',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Columnas aditivas por si la tabla ya existía con esquema parcial
ALTER TABLE public.establishment_calendar_events
  ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS event_type text NOT NULL DEFAULT 'tarea',
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pendiente',
  ADD COLUMN IF NOT EXISTS color text NOT NULL DEFAULT '#00C8D4',
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS created_by uuid NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_ece_establishment_start
  ON public.establishment_calendar_events (establishment_id, start_date ASC);
CREATE INDEX IF NOT EXISTS idx_ece_establishment_status
  ON public.establishment_calendar_events (establishment_id, status);

DO $$
BEGIN
  IF to_regclass('public.establishments') IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM pg_constraint
       WHERE conname = 'fk_ece_establishment_id'
         AND conrelid = 'public.establishment_calendar_events'::regclass
     ) THEN
    ALTER TABLE public.establishment_calendar_events
      ADD CONSTRAINT fk_ece_establishment_id
      FOREIGN KEY (establishment_id)
      REFERENCES public.establishments(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DROP TRIGGER IF EXISTS trg_ece_touch_updated_at ON public.establishment_calendar_events;
CREATE TRIGGER trg_ece_touch_updated_at
  BEFORE UPDATE ON public.establishment_calendar_events
  FOR EACH ROW
  EXECUTE FUNCTION public.hdv_touch_updated_at();

-- =============================================================================
-- 2. TABLA: public.pos_charges (Club POS)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.pos_charges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  establishment_id bigint NOT NULL,
  room_number text NOT NULL DEFAULT '',
  guest_name text NOT NULL DEFAULT '',
  details text NOT NULL DEFAULT '',
  total_amount numeric(12,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'USD',
  status text NOT NULL DEFAULT 'charged_to_room',
  items_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.pos_charges
  ADD COLUMN IF NOT EXISTS room_number text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS guest_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS details text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS total_amount numeric(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'charged_to_room',
  ADD COLUMN IF NOT EXISTS items_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS created_by uuid NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_pos_charges_est_created
  ON public.pos_charges (establishment_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pos_charges_est_status
  ON public.pos_charges (establishment_id, status);

DO $$
BEGIN
  IF to_regclass('public.establishments') IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM pg_constraint
       WHERE conname = 'fk_pos_charges_establishment_id'
         AND conrelid = 'public.pos_charges'::regclass
     ) THEN
    ALTER TABLE public.pos_charges
      ADD CONSTRAINT fk_pos_charges_establishment_id
      FOREIGN KEY (establishment_id)
      REFERENCES public.establishments(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DROP TRIGGER IF EXISTS trg_pos_charges_touch_updated_at ON public.pos_charges;
CREATE TRIGGER trg_pos_charges_touch_updated_at
  BEFORE UPDATE ON public.pos_charges
  FOR EACH ROW
  EXECUTE FUNCTION public.hdv_touch_updated_at();

-- =============================================================================
-- 3. TABLA: public.hotel_finance_transactions (Finanzas / Flujo de Caja)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.hotel_finance_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  establishment_id bigint NOT NULL,
  type text NOT NULL CHECK (type IN ('income', 'expense')),
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  currency text NOT NULL DEFAULT 'USD',
  category text NOT NULL DEFAULT 'Otros',
  description text NOT NULL DEFAULT '',
  payment_method text NULL,
  reference_code text NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.hotel_finance_transactions
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'Otros',
  ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS payment_method text NULL,
  ADD COLUMN IF NOT EXISTS reference_code text NULL,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS created_by uuid NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_hft_est_created
  ON public.hotel_finance_transactions (establishment_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_hft_est_type
  ON public.hotel_finance_transactions (establishment_id, type);

DO $$
BEGIN
  IF to_regclass('public.establishments') IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM pg_constraint
       WHERE conname = 'fk_hft_establishment_id'
         AND conrelid = 'public.hotel_finance_transactions'::regclass
     ) THEN
    ALTER TABLE public.hotel_finance_transactions
      ADD CONSTRAINT fk_hft_establishment_id
      FOREIGN KEY (establishment_id)
      REFERENCES public.establishments(id)
      ON DELETE CASCADE
      NOT VALID;
  END IF;
END $$;

DROP TRIGGER IF EXISTS trg_hft_touch_updated_at ON public.hotel_finance_transactions;
CREATE TRIGGER trg_hft_touch_updated_at
  BEFORE UPDATE ON public.hotel_finance_transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.hdv_touch_updated_at();

-- =============================================================================
-- 4. TABLA: public.support_tickets (Soporte Técnico Propietarios & Global)
--    Nota: `id` es TEXT para ser 100% compatible con UUIDs y códigos `tk-...`.
--    `establishment_id` es NULLABLE para tickets generales sin propiedad asociada.
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id text PRIMARY KEY DEFAULT (gen_random_uuid()::text),
  code text NOT NULL,
  establishment_id bigint NULL,
  establishment_name text NULL,
  client_name text NOT NULL DEFAULT '',
  client_email text NULL,
  client_phone text NULL,
  subject text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'otro',
  priority text NOT NULL DEFAULT 'media',
  status text NOT NULL DEFAULT 'en_proceso',
  scheduled_date text NULL,
  resolution_notes text NULL,
  resolved_at timestamptz NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS establishment_id bigint NULL,
  ADD COLUMN IF NOT EXISTS establishment_name text NULL,
  ADD COLUMN IF NOT EXISTS client_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS client_email text NULL,
  ADD COLUMN IF NOT EXISTS client_phone text NULL,
  ADD COLUMN IF NOT EXISTS subject text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'otro',
  ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'media',
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'en_proceso',
  ADD COLUMN IF NOT EXISTS scheduled_date text NULL,
  ADD COLUMN IF NOT EXISTS resolution_notes text NULL,
  ADD COLUMN IF NOT EXISTS resolved_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS created_by uuid NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_support_tickets_code
  ON public.support_tickets (code);
CREATE INDEX IF NOT EXISTS idx_support_tickets_est_created
  ON public.support_tickets (establishment_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status_priority
  ON public.support_tickets (status, priority);

DO $$
BEGIN
  IF to_regclass('public.establishments') IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM pg_constraint
       WHERE conname = 'fk_support_tickets_establishment_id'
         AND conrelid = 'public.support_tickets'::regclass
     ) THEN
    ALTER TABLE public.support_tickets
      ADD CONSTRAINT fk_support_tickets_establishment_id
      FOREIGN KEY (establishment_id)
      REFERENCES public.establishments(id)
      ON DELETE SET NULL
      NOT VALID;
  END IF;
END $$;

DROP TRIGGER IF EXISTS trg_support_tickets_touch_updated_at ON public.support_tickets;
CREATE TRIGGER trg_support_tickets_touch_updated_at
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW
  EXECUTE FUNCTION public.hdv_touch_updated_at();

-- =============================================================================
-- 5. SEGURIDAD RLS IDEMPOTENTE EN LAS 4 TABLAS
--    - Admin estricto (`is_hdv_strict_admin()`, incluyendo Modo Asistencia): acceso total.
--    - Propietario autenticado (`hdv_user_owns_establishment(establishment_id)`):
--      aislamiento estricto a sus establecimientos reales.
--    - service_role: acceso total de servidor.
--    - anon: bloqueado en tablas operativas; en `support_tickets` únicamente INSERT
--      público para tickets generales (`establishment_id IS NULL`), cero SELECT/UPDATE/DELETE.
-- =============================================================================
DO $$
DECLARE
  v_pol record;
  v_tbl text;
BEGIN
  -- 5.1 Tablas estrictamente privadas por establecimiento (0 acceso anon)
  FOREACH v_tbl IN ARRAY ARRAY[
    'establishment_calendar_events',
    'pos_charges',
    'hotel_finance_transactions'
  ]
  LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM anon', v_tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', v_tbl);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', v_tbl);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', v_tbl);

    FOR v_pol IN
      SELECT policyname
      FROM pg_policies
      WHERE schemaname = 'public' AND tablename = v_tbl
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', v_pol.policyname, v_tbl);
    END LOOP;

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_hdv_strict_admin()) WITH CHECK (public.is_hdv_strict_admin())',
      v_tbl || '_strict_admin_all',
      v_tbl
    );

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.hdv_user_owns_establishment(establishment_id)) WITH CHECK (public.hdv_user_owns_establishment(establishment_id))',
      v_tbl || '_owner_all',
      v_tbl
    );

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO service_role USING (true) WITH CHECK (true)',
      v_tbl || '_service_role_all',
      v_tbl
    );
  END LOOP;

  -- 5.2 support_tickets: cero SELECT/UPDATE/DELETE anon; INSERT público solo general (establishment_id IS NULL);
  --     admin estricto acceso total; propietario aislado a su establecimiento real
  REVOKE ALL ON public.support_tickets FROM anon;
  GRANT INSERT ON public.support_tickets TO anon;
  GRANT SELECT, INSERT, UPDATE, DELETE ON public.support_tickets TO authenticated;
  GRANT ALL ON public.support_tickets TO service_role;
  ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

  FOR v_pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'support_tickets'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.support_tickets', v_pol.policyname);
  END LOOP;

  CREATE POLICY "support_tickets_strict_admin_all"
    ON public.support_tickets
    FOR ALL
    TO authenticated
    USING (public.is_hdv_strict_admin())
    WITH CHECK (public.is_hdv_strict_admin());

  CREATE POLICY "support_tickets_owner_all"
    ON public.support_tickets
    FOR ALL
    TO authenticated
    USING (
      establishment_id IS NOT NULL
      AND public.hdv_user_owns_establishment(establishment_id)
    )
    WITH CHECK (
      establishment_id IS NOT NULL
      AND public.hdv_user_owns_establishment(establishment_id)
    );

  CREATE POLICY "support_tickets_public_general_insert"
    ON public.support_tickets
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (establishment_id IS NULL);

  CREATE POLICY "support_tickets_service_role_all"
    ON public.support_tickets
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);
END $$;

-- =============================================================================
-- 6. REFRESCAR SCHEMA CACHE DE POSTGREST
-- =============================================================================
NOTIFY pgrst, 'reload schema';
