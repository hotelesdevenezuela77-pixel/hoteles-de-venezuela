-- =============================================================================
-- MIGRACIÓN SQL ADITIVA E IDEMPOTENTE: DOC 77 V16_2 — HABITACIONES (C05.1),
-- SUITES (C05.2), RECÁMARAS, C05.31 EN RESERVAS Y NORMALIZACIÓN C05.18–C05.20
-- Hoteles de Venezuela (hotelesdevenezuela.com)
--
-- Reglas:
--   - 100% no destructiva (nunca borra registros ni historial existente).
--   - Conserva el RPC `patch_establishment_v16_section` con compatibilidad total
--     para `C05.20` (cocina compartida) y registros previos con `C05.19`.
--   - Respeta el aislamiento multi-tenant / RLS y el blindaje de Google Rating.
-- =============================================================================

-- 1. Columna JSONB para fichas completas V16 de Habitaciones, Suites y Recámaras
ALTER TABLE IF EXISTS public.rooms
  ADD COLUMN IF NOT EXISTS unit_kind text DEFAULT 'habitacion',
  ADD COLUMN IF NOT EXISTS recamaras_count integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS v16_unit_spec jsonb DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_rooms_v16_unit_spec_gin
  ON public.rooms USING gin (v16_unit_spec);

-- 2. Columna para persistir la preferencia de camas C05.31 elegida por el huésped al reservar
ALTER TABLE IF EXISTS public.reservations
  ADD COLUMN IF NOT EXISTS bed_preference text;

-- 3. Normalización no destructiva de registros previos que marcaron cocina compartida en C05.19
--    (Copia el booleano a C05.20 en `v15_tags_values` solo cuando C05.20 aún no existe)
UPDATE public.establishments
SET v15_tags_values = v15_tags_values || jsonb_build_object('C05.20', (v15_tags_values -> 'C05.19'))
WHERE v15_tags_values IS NOT NULL
  AND v15_tags_values ? 'C05.19'
  AND NOT (v15_tags_values ? 'C05.20')
  AND jsonb_typeof(v15_tags_values -> 'C05.19') = 'boolean';

-- 4. RPC `patch_establishment_v16_section` compatible con DOC 77 V16_2 (C05.20 + C05.19 legacy)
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
  v_normalized_tags jsonb := COALESCE(p_partial_tags, '{}'::jsonb);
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

  -- Si un cliente antiguo envía C05.19 en Paso 3 sin C05.20, reflejar también en C05.20
  IF (COALESCE(p_section_id, '') ILIKE '%paso-3%')
     AND (v_normalized_tags ? 'C05.19')
     AND NOT (v_normalized_tags ? 'C05.20') THEN
    v_normalized_tags := v_normalized_tags || jsonb_build_object('C05.20', v_normalized_tags -> 'C05.19');
  END IF;

  UPDATE public.establishments e
  SET
    country_category_id = COALESCE(p_country_category_id, e.country_category_id, 1),
    service_category_id = COALESCE(p_service_category_id, e.service_category_id, 1),
    subcategory_id = COALESCE(p_subcategory_id, e.subcategory_id, 1),
    v15_tags_values = COALESCE(e.v15_tags_values, '{}'::jsonb) || v_normalized_tags,
    points_of_interest = COALESCE(p_poi_list, e.points_of_interest, '[]'::jsonb),
    v16_shared_kitchen = COALESCE(p_shared_kitchen, e.v16_shared_kitchen, '{"enabled": false, "amenities": []}'::jsonb),
    v15_wizard_state = COALESCE(e.v15_wizard_state, '{}'::jsonb) || jsonb_build_object(
      'lastEditedSection', COALESCE(p_section_id, 'partial'),
      'version', 'V16_2',
      'updatedAt', now()
    ),
    v16_schema_version = 'V16_2',
    name = CASE
      WHEN NULLIF(trim(COALESCE(v_normalized_tags ->> 'C00.1.1', '')), '') IS NOT NULL
        THEN trim(v_normalized_tags ->> 'C00.1.1')
      ELSE e.name
    END,
    website = CASE
      WHEN v_normalized_tags ? 'C00.1.4'
        THEN trim(COALESCE(v_normalized_tags ->> 'C00.1.4', ''))
      ELSE e.website
    END,
    description = CASE
      WHEN v_normalized_tags ? 'C00.1.9'
        THEN trim(COALESCE(v_normalized_tags ->> 'C00.1.9', ''))
      ELSE e.description
    END,
    address = CASE
      WHEN NULLIF(trim(COALESCE(v_normalized_tags ->> 'C00.1.19', '')), '') IS NOT NULL
        THEN trim(v_normalized_tags ->> 'C00.1.19')
      ELSE e.address
    END,
    whatsapp = CASE
      WHEN NULLIF(trim(COALESCE(v_normalized_tags ->> 'C00.3.2.6', '')), '') IS NOT NULL
        THEN trim(v_normalized_tags ->> 'C00.3.2.6')
      ELSE e.whatsapp
    END,
    phone = CASE
      WHEN NULLIF(trim(COALESCE(v_normalized_tags ->> 'C00.3.2.3', '')), '') IS NOT NULL
        THEN trim(v_normalized_tags ->> 'C00.3.2.3')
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
