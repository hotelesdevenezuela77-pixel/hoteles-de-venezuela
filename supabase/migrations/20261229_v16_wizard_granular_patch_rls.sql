-- =============================================================================
-- MIGRACIÓN SQL SUPABASE (POSTGRESQL): DIRECTRICES V16 — WIZARD, COCINA COMPARTIDA
-- Y GUARDADO PARCIAL GRANULAR EN "MI PORTAFOLIO" CON RLS POR PROPIETARIO
-- Hoteles de Venezuela (hotelesdevenezuela.com)
--
-- Propiedades:
--   - 100% idempotente y no destructiva (nunca borra registros ni historial).
--   - Respeta el blindaje de valoración de Google (`rating_avg`, `review_count`).
--   - Aislamiento multi-tenant estricto por `owner_user_id::text = auth.uid()::text`
--     y acceso completo para `public.is_hdv_strict_admin()`.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. COLUMNAS ADITIVAS V16 EN `public.establishments` Y `public.rooms`
-- -----------------------------------------------------------------------------
ALTER TABLE IF EXISTS public.establishments
  ADD COLUMN IF NOT EXISTS country_category_id integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS service_category_id integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS subcategory_id integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS rooms_distribution jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS v15_tags_values jsonb DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS points_of_interest jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS v15_wizard_state jsonb DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS v16_shared_kitchen jsonb DEFAULT '{"enabled": false, "amenities": []}'::jsonb,
  ADD COLUMN IF NOT EXISTS v16_schema_version text DEFAULT 'V16';

CREATE INDEX IF NOT EXISTS idx_establishments_v16_shared_kitchen_gin
  ON public.establishments USING gin (v16_shared_kitchen);

-- Tipología de unidad en `public.rooms` para distinguir Habitaciones (C05.1),
-- Suites/Recámaras (C05.2), Dormitorios (CS-03), Camarotes (CS-04) y Cabañas (CS-02)
ALTER TABLE IF EXISTS public.rooms
  ADD COLUMN IF NOT EXISTS unit_kind text DEFAULT 'habitacion',
  ADD COLUMN IF NOT EXISTS recamaras_count integer DEFAULT 1;

-- -----------------------------------------------------------------------------
-- 2. RPC DE GUARDADO PARCIAL GRANULAR POR SECCIÓN (`patch_establishment_v16_section`)
--    - SECURITY INVOKER: ejecuta bajo las políticas RLS reales del usuario autenticado.
--    - Verifica explícitamente propiedad (`owner_user_id::text = auth.uid()::text`)
--      o administrador estricto (`public.is_hdv_strict_admin()`).
--    - Realiza merge JSONB atómico (`coalesce(v15_tags_values, '{}'::jsonb) || p_partial_tags`)
--      sin sobrescribir etiquetas de otros pasos ni columnas protegidas de Google.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.patch_establishment_v16_section(
  p_establishment_id integer,
  p_section_id text,
  p_partial_tags jsonb DEFAULT '{}'::jsonb,
  p_poi_list jsonb DEFAULT NULL,
  p_shared_kitchen jsonb DEFAULT NULL,
  p_service_category_id integer DEFAULT NULL,
  p_subcategory_id integer DEFAULT NULL,
  p_country_category_id integer DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_allowed boolean := false;
  v_updated jsonb;
BEGIN
  IF p_establishment_id IS NULL OR p_establishment_id <= 0 THEN
    RAISE EXCEPTION 'establishment_id inválido para guardado parcial V16.';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.establishments e
    WHERE e.id = p_establishment_id
      AND (
        public.is_hdv_strict_admin()
        OR e.owner_user_id::text = auth.uid()::text
      )
  ) INTO v_allowed;

  IF NOT v_allowed THEN
    RAISE EXCEPTION 'Acceso denegado: no tienes permisos sobre este establecimiento.'
      USING ERRCODE = '42501';
  END IF;

  UPDATE public.establishments e
  SET
    country_category_id = COALESCE(p_country_category_id, e.country_category_id, 1),
    service_category_id = COALESCE(p_service_category_id, e.service_category_id, 1),
    subcategory_id = COALESCE(p_subcategory_id, e.subcategory_id, 1),
    v15_tags_values = COALESCE(e.v15_tags_values, '{}'::jsonb) || COALESCE(p_partial_tags, '{}'::jsonb),
    points_of_interest = COALESCE(p_poi_list, e.points_of_interest, '[]'::jsonb),
    v16_shared_kitchen = COALESCE(p_shared_kitchen, e.v16_shared_kitchen, '{"enabled": false, "amenities": []}'::jsonb),
    v15_wizard_state = COALESCE(e.v15_wizard_state, '{}'::jsonb) || jsonb_build_object(
      'lastEditedSection', COALESCE(p_section_id, 'partial'),
      'version', 'V16',
      'updatedAt', now()
    ),
    v16_schema_version = 'V16',
    name = CASE
      WHEN NULLIF(trim(COALESCE(p_partial_tags ->> 'C00.1.1', '')), '') IS NOT NULL
        THEN trim(p_partial_tags ->> 'C00.1.1')
      ELSE e.name
    END,
    website = CASE
      WHEN p_partial_tags ? 'C00.1.4'
        THEN trim(COALESCE(p_partial_tags ->> 'C00.1.4', ''))
      ELSE e.website
    END,
    description = CASE
      WHEN p_partial_tags ? 'C00.1.9'
        THEN trim(COALESCE(p_partial_tags ->> 'C00.1.9', ''))
      ELSE e.description
    END,
    address = CASE
      WHEN NULLIF(trim(COALESCE(p_partial_tags ->> 'C00.1.19', '')), '') IS NOT NULL
        THEN trim(p_partial_tags ->> 'C00.1.19')
      ELSE e.address
    END,
    whatsapp = CASE
      WHEN NULLIF(trim(COALESCE(p_partial_tags ->> 'C00.3.2.6', '')), '') IS NOT NULL
        THEN trim(p_partial_tags ->> 'C00.3.2.6')
      ELSE e.whatsapp
    END,
    phone = CASE
      WHEN NULLIF(trim(COALESCE(p_partial_tags ->> 'C00.3.2.3', '')), '') IS NOT NULL
        THEN trim(p_partial_tags ->> 'C00.3.2.3')
      ELSE e.phone
    END
  WHERE e.id = p_establishment_id
  RETURNING jsonb_build_object(
    'id', e.id,
    'service_category_id', e.service_category_id,
    'subcategory_id', e.subcategory_id,
    'country_category_id', e.country_category_id,
    'v15_tags_values', e.v15_tags_values,
    'points_of_interest', e.points_of_interest,
    'v16_shared_kitchen', e.v16_shared_kitchen,
    'v15_wizard_state', e.v15_wizard_state
  ) INTO v_updated;

  RETURN v_updated;
END;
$$;

GRANT EXECUTE ON FUNCTION public.patch_establishment_v16_section(
  integer, text, jsonb, jsonb, jsonb, integer, integer, integer
) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';
