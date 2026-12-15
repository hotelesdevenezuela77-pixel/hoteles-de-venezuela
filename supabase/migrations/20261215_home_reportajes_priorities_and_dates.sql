-- =============================================================================
-- MIGRACIÓN SQL SUPABASE (POSTGRESQL):
-- 1. Saneamiento no destructivo de fechas en public.blog_posts (elimina NULL / 1969)
-- 2. Precarga idempotente del Bloque 4 (Reportajes) en site_settings
--    (setting_key = 'hdv_home_priority_seats_v1') conservando intactos
--    los Bloques 1, 2 y 3 existentes (Hoteles, Posadas, Complejos/Servicios).
--
-- Regla anti-borrado:
--   - Nunca elimina filas, ni sobrescribe los bloques 1, 2 y 3 ya configurados.
--   - Si blocks->'reportajes' ya fue personalizado, conserva la configuración existente.
-- =============================================================================

-- 1. Corregir published_at nulo o inválido (< año 2000) en public.blog_posts
DO $$
BEGIN
  IF to_regclass('public.blog_posts') IS NOT NULL THEN
    UPDATE public.blog_posts
    SET published_at = COALESCE(
      CASE WHEN created_at IS NOT NULL AND created_at >= TIMESTAMPTZ '2000-01-01 00:00:00+00' THEN created_at END,
      CASE WHEN updated_at IS NOT NULL AND updated_at >= TIMESTAMPTZ '2000-01-01 00:00:00+00' THEN updated_at END,
      now()
    )
    WHERE published_at IS NULL
       OR published_at < TIMESTAMPTZ '2000-01-01 00:00:00+00';

    ALTER TABLE public.blog_posts
      ALTER COLUMN published_at SET DEFAULT now();
  END IF;
END $$;

-- 2. Precargar Bloque 4 (Reportajes #1 al #9) en hdv_home_priority_seats_v1 sin tocar Bloques 1..3
DO $$
DECLARE
  v_default_reportajes jsonb := '[
    {
      "id": 24,
      "slug": "guia-de-viaje-a-la-isla-de-margarita-vuelos-ferries-y-hoteles-de-lujo",
      "name": "Guía de Viaje a la Isla de Margarita: Vuelos, Ferries y Hoteles de Lujo",
      "categorySlug": "reportajes",
      "categoryName": "Reportaje & Guía"
    },
    {
      "id": 8,
      "slug": "guia-salto-angel-canaima",
      "name": "Guía Completa para Visitar el Salto Ángel en Canaima",
      "categorySlug": "reportajes",
      "categoryName": "Reportaje & Guía"
    },
    {
      "id": 21,
      "slug": "guia-de-viaje-a-morrocoy-posadas-exclusivas-vuelos-y-rutas-via-maiquetia",
      "name": "Guía de Viaje a Morrocoy: Posadas Exclusivas, Vuelos y Rutas Vía Maiquetía",
      "categorySlug": "reportajes",
      "categoryName": "Reportaje & Guía"
    },
    {
      "id": 23,
      "slug": "viajar-a-merida-desde-el-extranjero-guia-de-vuelos-a-el-vigia-y-los-andes",
      "name": "Viajar a Mérida desde el Extranjero: Guía de Vuelos a El Vigía y los Andes",
      "categorySlug": "reportajes",
      "categoryName": "Reportaje & Guía"
    },
    {
      "id": 25,
      "slug": "guia-para-viajar-a-los-llanos-venezolanos-hatos-safaris-y-rutas-via-maiquetia",
      "name": "Guía para Viajar a los Llanos Venezolanos: Hatos, Safaris y Rutas Vía Maiquetía",
      "categorySlug": "reportajes",
      "categoryName": "Reportaje & Guía"
    },
    {
      "id": 49,
      "slug": "joyas-de-la-hoteleria-venezolana-historia-vanguardia-y-naturaleza",
      "name": "Joyas de la Hotelería Venezolana: Historia, Vanguardia y Naturaleza",
      "categorySlug": "reportajes",
      "categoryName": "Reportaje & Guía"
    },
    {
      "id": 202,
      "slug": "guia-sierra-de-la-culata-paramo-valle-hermoso-posadas-merida",
      "name": "Guía del Parque Nacional Sierra de La Culata y Valle Hermoso: Glaciares, Frailejones Gigantes, Paseos a Caballo y Cabañas de Altura en Mérida",
      "categorySlug": "reportajes",
      "categoryName": "Reportaje & Guía"
    },
    {
      "id": 204,
      "slug": "guia-chichiriviche-de-la-costa-buceo-puerto-cruz-posadas-la-guaira",
      "name": "Guía de Chichiriviche de la Costa y Puerto Cruz: La Meca del Buceo Submarino, Playas Escondidas y Posadas Acogedoras en La Guaira",
      "categorySlug": "reportajes",
      "categoryName": "Reportaje & Guía"
    },
    {
      "id": 203,
      "slug": "guia-golfo-de-cariaco-aguas-de-moises-aguas-calientes-posadas-sucre",
      "name": "Guía del Golfo de Cariaco y Aguas de Moisés: Pozas Termales Azules, Cascadas, Manantiales y Posadas Exóticas en Sucre",
      "categorySlug": "reportajes",
      "categoryName": "Reportaje & Guía"
    }
  ]'::jsonb;
  v_raw text;
  v_json jsonb;
BEGIN
  IF to_regclass('public.site_settings') IS NOT NULL THEN
    SELECT setting_value::text
      INTO v_raw
      FROM public.site_settings
     WHERE setting_key = 'hdv_home_priority_seats_v1'
     LIMIT 1;

    IF v_raw IS NULL THEN
      v_json := jsonb_build_object(
        'version', 1,
        'updatedAt', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
        'blockConfigured', jsonb_build_object(
          'hoteles', false,
          'posadas', false,
          'complejos_servicios', false,
          'reportajes', true
        ),
        'blocks', jsonb_build_object(
          'hoteles', '[null,null,null,null,null,null,null,null,null]'::jsonb,
          'posadas', '[null,null,null,null,null,null,null,null,null]'::jsonb,
          'complejos_servicios', '[null,null,null,null,null,null,null,null,null]'::jsonb,
          'reportajes', v_default_reportajes
        )
      );

      INSERT INTO public.site_settings (setting_key, setting_value)
      VALUES ('hdv_home_priority_seats_v1', v_json::text)
      ON CONFLICT (setting_key) DO NOTHING;
    ELSE
      v_json := v_raw::jsonb;

      -- Solo inyectar reportajes si aún no existen en el JSON guardado (preserva ediciones futuras)
      IF NOT (COALESCE(v_json->'blocks', '{}'::jsonb) ? 'reportajes') THEN
        v_json := jsonb_set(
          v_json,
          '{blocks,reportajes}',
          v_default_reportajes,
          true
        );
        v_json := jsonb_set(
          v_json,
          '{blockConfigured,reportajes}',
          'true'::jsonb,
          true
        );
        v_json := jsonb_set(
          v_json,
          '{updatedAt}',
          to_jsonb(to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')),
          true
        );

        UPDATE public.site_settings
           SET setting_value = v_json::text
         WHERE setting_key = 'hdv_home_priority_seats_v1';
      END IF;
    END IF;
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
