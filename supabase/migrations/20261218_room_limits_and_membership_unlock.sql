-- =============================================================================
-- MIGRACIÓN SQL SUPABASE (POSTGRESQL): BLINDAJE DE LÍMITES DE HABITACIONES
-- Y LIBERACIÓN AUTOMÁTICA POR MEMBRESÍA ACTIVA
-- Hoteles de Venezuela (hotelesdevenezuela.com)
--
-- Objetivo:
--   1. Agregar columnas de capacidad y liberación en `public.establishments`:
--      - `max_rooms_limit` INTEGER DEFAULT 50 (NULL = ilimitado cuando se libera)
--      - `max_photos_per_room` INTEGER DEFAULT 5
--      - `membership_unlocked` BOOLEAN NOT NULL DEFAULT false
--   2. Crear función y trigger BEFORE INSERT en `public.rooms` que bloquee
--      inserciones cuando `COUNT(*) >= max_rooms_limit` salvo que:
--      - `membership_unlocked = true`
--      - `max_rooms_limit IS NULL`
--      - `public.is_hdv_strict_admin()` sea true (incluye service_role y 2 correos admin)
--   3. Liberar automáticamente `membership_unlocked = true` y `max_rooms_limit = NULL`
--      cuando se apruebe/verifique un pago de membresía en `public.membership_payments`.
--
-- Propiedades:
--   - 100% idempotente y aditiva (nunca borra datos ni historial).
--   - Compatible con el modelo 0% comisiones / trato directo.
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
-- 2. COLUMNAS ADITIVAS EN `public.establishments`
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.establishments') IS NOT NULL THEN
    ALTER TABLE public.establishments
      ADD COLUMN IF NOT EXISTS max_rooms_limit integer DEFAULT 50,
      ADD COLUMN IF NOT EXISTS max_photos_per_room integer DEFAULT 5,
      ADD COLUMN IF NOT EXISTS membership_unlocked boolean NOT NULL DEFAULT false;

    CREATE INDEX IF NOT EXISTS idx_establishments_membership_unlocked
      ON public.establishments (membership_unlocked);
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 3. FUNCIÓN Y TRIGGER BEFORE INSERT EN `public.rooms`
--    Aplica el límite real de habitaciones para planes Fundador / Prestigio
--    con bypass para membresía liberada, límite NULL o admin estricto.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.hdv_enforce_room_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_unlocked boolean := false;
  v_max_limit integer := 50;
  v_current_count integer := 0;
BEGIN
  -- 1. Acceso ilimitado para administradores estrictos / service_role
  IF public.is_hdv_strict_admin() THEN
    RETURN NEW;
  END IF;

  -- 2. Verificar establecimiento y su estado de membresía / límite
  IF NEW.establishment_id IS NOT NULL AND to_regclass('public.establishments') IS NOT NULL THEN
    SELECT
      coalesce(e.membership_unlocked, false),
      e.max_rooms_limit
    INTO v_unlocked, v_max_limit
    FROM public.establishments e
    WHERE e.id = NEW.establishment_id;

    -- Si el establecimiento no existe aún en la tabla o tiene membresía liberada / sin límite (NULL), permitir
    IF NOT FOUND OR v_unlocked IS TRUE OR v_max_limit IS NULL THEN
      RETURN NEW;
    END IF;

    -- 3. Contar habitaciones existentes para NEW.establishment_id
    SELECT COUNT(*)
    INTO v_current_count
    FROM public.rooms r
    WHERE r.establishment_id = NEW.establishment_id;

    IF v_current_count >= v_max_limit THEN
      RAISE EXCEPTION 'Límite de habitaciones alcanzado para tu plan actual (máx. % unidades). Activa tu membresía para liberar la capacidad completa.', v_max_limit
        USING ERRCODE = 'P0001';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF to_regclass('public.rooms') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS trg_hdv_enforce_room_limit ON public.rooms;
    CREATE TRIGGER trg_hdv_enforce_room_limit
      BEFORE INSERT ON public.rooms
      FOR EACH ROW
      EXECUTE FUNCTION public.hdv_enforce_room_limit();
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 4. LIBERACIÓN AUTOMÁTICA CUANDO SE VERIFICA/APRUEBA UN PAGO DE MEMBRESÍA
--    (Aditivo y defensivo: solo se instala si existen `membership_payments`
--     y las columnas `establishment_id` y `status`)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.hdv_unlock_establishment_on_paid_membership()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status text := lower(trim(coalesce(NEW.status::text, '')));
  v_amount numeric := coalesce(NEW.amount, 0);
BEGIN
  IF NEW.establishment_id IS NOT NULL
     AND v_amount > 0
     AND v_status IN ('approved', 'verified', 'paid', 'aprobado', 'verificado', 'pagado', 'completado')
     AND to_regclass('public.establishments') IS NOT NULL THEN
    UPDATE public.establishments
    SET
      membership_unlocked = true,
      max_rooms_limit = NULL
    WHERE id = NEW.establishment_id
      AND (membership_unlocked IS DISTINCT FROM true OR max_rooms_limit IS NOT NULL);
  END IF;

  RETURN NEW;
END;
$$;

DO $$
DECLARE
  v_has_cols boolean := false;
BEGIN
  IF to_regclass('public.membership_payments') IS NOT NULL THEN
    SELECT (
      EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'membership_payments' AND column_name = 'establishment_id'
      )
      AND EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'membership_payments' AND column_name = 'status'
      )
      AND EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'membership_payments' AND column_name = 'amount'
      )
    ) INTO v_has_cols;

    IF v_has_cols THEN
      DROP TRIGGER IF EXISTS trg_hdv_unlock_on_paid_membership ON public.membership_payments;
      CREATE TRIGGER trg_hdv_unlock_on_paid_membership
        AFTER INSERT OR UPDATE OF status ON public.membership_payments
        FOR EACH ROW
        EXECUTE FUNCTION public.hdv_unlock_establishment_on_paid_membership();
    END IF;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 5. REFRESCAR SCHEMA CACHE DE POSTGREST
-- -----------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
