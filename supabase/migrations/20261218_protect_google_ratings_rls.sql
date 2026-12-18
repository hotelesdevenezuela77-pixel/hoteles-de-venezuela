-- =============================================================================
-- MIGRACIÓN SQL SUPABASE (POSTGRESQL): BLINDAJE ANTI-AUTOCALIFICACIÓN
-- Hoteles de Venezuela (hotelesdevenezuela.com)
--
-- Objetivo:
--   Impedir a nivel de base de datos que propietarios, turistas o el flujo
--   público de `/pre-registro` puedan establecer o modificar las columnas de
--   calificación (`rating_avg`, `review_count`, `rating`, `google_rating`,
--   `reviews_count`, `google_reviews_count`) en `public.establishments` y
--   `public.properties`.
--
-- Regla estricta:
--   - ÚNICAMENTE administradores estrictos (`public.is_hdv_strict_admin()`) o
--     `service_role` pueden insertar o actualizar valores de calificación.
--   - En `INSERT` por usuarios no administradores: las columnas de calificación
--     existentes se fuerzan a `0` (nunca autocalificación 5.0).
--   - En `UPDATE` por usuarios no administradores: se preservan intactos los
--     valores verificados existentes (`OLD`), permitiendo que el propietario
--     edite sus datos operativos (teléfono, dirección, fotos, etc.) sin poder
--     alterar su valoración de Google.
--
-- Propiedades:
--   - 100% idempotente y aditiva (nunca borra registros ni calificaciones ya cargadas).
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
-- 2. FUNCIÓN TRIGGER DE BLINDAJE DE CALIFICACIONES (DINÁMICA Y SEGURA)
--    Protege cualquier columna de calificación presente en la tabla destino.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.hdv_protect_rating_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old jsonb;
  v_new jsonb;
  v_col text;
  v_protected_cols text[] := ARRAY[
    'rating_avg',
    'review_count',
    'rating',
    'google_rating',
    'reviews_count',
    'google_reviews_count',
    'stars',
    'star_rating'
  ];
BEGIN
  -- Únicamente administradores estrictos o service_role pueden modificar calificaciones
  IF public.is_hdv_strict_admin() THEN
    RETURN NEW;
  END IF;

  v_new := to_jsonb(NEW);

  IF TG_OP = 'INSERT' THEN
    FOREACH v_col IN ARRAY v_protected_cols LOOP
      IF v_new ? v_col THEN
        v_new := jsonb_set(v_new, ARRAY[v_col], '0'::jsonb, false);
      END IF;
    END LOOP;
  ELSIF TG_OP = 'UPDATE' THEN
    v_old := to_jsonb(OLD);
    FOREACH v_col IN ARRAY v_protected_cols LOOP
      IF v_new ? v_col AND v_old ? v_col THEN
        v_new := jsonb_set(v_new, ARRAY[v_col], v_old -> v_col, false);
      END IF;
    END LOOP;
  END IF;

  NEW := jsonb_populate_record(NEW, v_new);
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 3. INSTALACIÓN IDEMPOTENTE DE TRIGGERS EN `establishments` Y `properties`
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.establishments') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS trg_hdv_protect_establishment_ratings ON public.establishments;
    CREATE TRIGGER trg_hdv_protect_establishment_ratings
      BEFORE INSERT OR UPDATE ON public.establishments
      FOR EACH ROW
      EXECUTE FUNCTION public.hdv_protect_rating_columns();
  END IF;

  IF to_regclass('public.properties') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS trg_hdv_protect_property_ratings ON public.properties;
    CREATE TRIGGER trg_hdv_protect_property_ratings
      BEFORE INSERT OR UPDATE ON public.properties
      FOR EACH ROW
      EXECUTE FUNCTION public.hdv_protect_rating_columns();
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 4. REFRESCAR SCHEMA CACHE DE POSTGREST
-- -----------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
