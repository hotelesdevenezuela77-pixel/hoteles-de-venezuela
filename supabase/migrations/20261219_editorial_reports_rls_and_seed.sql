-- =============================================================================
-- MIGRACIÓN SQL IDEMPOTENTE Y NO DESTRUCTIVA:
--   Motor CMS de Reportajes Top-10 (`public.editorial_reports`)
--   - Metadatos SEO, bloques de plantilla e `items` en JSONB (con `image_key` en R2
--     y `image_url` pública resuelta, conservando `fallback_image_path` SVG).
--   - RLS:
--       * Lectura pública (`anon`, `authenticated`) ÚNICAMENTE de `status = 'published'`.
--       * Lectura completa y escritura (`INSERT`/`UPDATE`/`DELETE`) para administradores
--         estrictos (`public.is_hdv_strict_admin()`) y rol `marketing_seo`.
--   - Seed idempotente (`ON CONFLICT (slug) DO NOTHING`) del reportaje actual de
--     Aves de Venezuela por Zona (`/ecoturismo/aves-de-venezuela-por-zona`).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. HELPER DE AUTORIZACIÓN EDITORIAL (`admin` estricto + `marketing_seo`)
--    No modifica ni debilita `is_hdv_strict_admin()` ni políticas forenses.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_hdv_editorial_editor()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.is_hdv_strict_admin()
    OR (
      auth.uid() IS NOT NULL
      AND to_regclass('public.user_profiles') IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM public.user_profiles up
        WHERE up.user_id::text = auth.uid()::text
          AND lower(trim(coalesce(up.role, ''))) = 'marketing_seo'
      )
    );
$$;

GRANT EXECUTE ON FUNCTION public.is_hdv_editorial_editor() TO anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 2. TABLA `public.editorial_reports`
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.editorial_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  canonical_path text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  category_kicker text NOT NULL DEFAULT 'REPORTAJE EDITORIAL · HOTELES DE VENEZUELA',
  breadcrumb_section_label text NOT NULL DEFAULT 'Reportajes',
  breadcrumb_section_href text NOT NULL DEFAULT '/parques',
  title text NOT NULL,
  subtitle text NOT NULL DEFAULT '',
  seo_title text NOT NULL,
  seo_description text NOT NULL DEFAULT '',
  seo_keywords text NOT NULL DEFAULT '',
  og_image_url text NULL,
  hero_metrics jsonb NOT NULL DEFAULT '[]'::jsonb,
  filter_title text NOT NULL DEFAULT 'Explora por zona o categoría',
  filter_subtitle text NOT NULL DEFAULT 'Filtra los elementos del ranking o salta directamente a su ficha técnica.',
  filter_groups jsonb NOT NULL DEFAULT '[]'::jsonb,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  tips_section jsonb NOT NULL DEFAULT '{}'::jsonb,
  cta_section jsonb NOT NULL DEFAULT '{}'::jsonb,
  sitemap_priority text NOT NULL DEFAULT '0.8',
  sitemap_changefreq text NOT NULL DEFAULT 'monthly',
  published_at timestamptz NULL,
  created_by uuid NULL,
  updated_by uuid NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_editorial_reports_status_updated
  ON public.editorial_reports (status, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_editorial_reports_slug_lower
  ON public.editorial_reports (lower(slug));

CREATE INDEX IF NOT EXISTS idx_editorial_reports_canonical_lower
  ON public.editorial_reports (lower(canonical_path));

CREATE OR REPLACE FUNCTION public.touch_editorial_reports_timestamps()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.slug := lower(trim(regexp_replace(coalesce(NEW.slug, ''), '^/+|/+$', '', 'g')));
  NEW.canonical_path := '/' || trim(both '/' from coalesce(NEW.canonical_path, '/reportajes/' || NEW.slug));
  NEW.updated_at := now();
  IF NEW.status = 'published' AND NEW.published_at IS NULL THEN
    NEW.published_at := now();
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.created_by := COALESCE(NEW.created_by, auth.uid());
  END IF;
  NEW.updated_by := COALESCE(auth.uid(), NEW.updated_by);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_touch_editorial_reports_timestamps ON public.editorial_reports;
CREATE TRIGGER trg_touch_editorial_reports_timestamps
  BEFORE INSERT OR UPDATE ON public.editorial_reports
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_editorial_reports_timestamps();

-- -----------------------------------------------------------------------------
-- 3. POLÍTICAS RLS EN `public.editorial_reports`
-- -----------------------------------------------------------------------------
REVOKE ALL ON public.editorial_reports FROM public;
GRANT SELECT ON public.editorial_reports TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.editorial_reports TO authenticated;
GRANT ALL ON public.editorial_reports TO service_role;

ALTER TABLE public.editorial_reports ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  v_pol record;
BEGIN
  FOR v_pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'editorial_reports'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.editorial_reports', v_pol.policyname);
  END LOOP;
END $$;

CREATE POLICY "editorial_reports_public_read_published"
  ON public.editorial_reports
  FOR SELECT
  TO anon, authenticated
  USING (
    status = 'published'
    OR public.is_hdv_editorial_editor()
  );

CREATE POLICY "editorial_reports_editor_insert"
  ON public.editorial_reports
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_hdv_editorial_editor());

CREATE POLICY "editorial_reports_editor_update"
  ON public.editorial_reports
  FOR UPDATE
  TO authenticated
  USING (public.is_hdv_editorial_editor())
  WITH CHECK (public.is_hdv_editorial_editor());

CREATE POLICY "editorial_reports_editor_delete"
  ON public.editorial_reports
  FOR DELETE
  TO authenticated
  USING (public.is_hdv_editorial_editor());

CREATE POLICY "editorial_reports_service_role_all"
  ON public.editorial_reports
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- -----------------------------------------------------------------------------
-- 4. SEED IDEMPOTENTE: AVES DE VENEZUELA POR ZONA (10 ESPECIES EMBLEMÁTICAS)
--    Conserva `/ecoturismo/aves-de-venezuela-por-zona` como canónica exacta.
-- -----------------------------------------------------------------------------
INSERT INTO public.editorial_reports (
  slug,
  canonical_path,
  status,
  category_kicker,
  breadcrumb_section_label,
  breadcrumb_section_href,
  title,
  subtitle,
  seo_title,
  seo_description,
  seo_keywords,
  og_image_url,
  hero_metrics,
  filter_title,
  filter_subtitle,
  filter_groups,
  items,
  tips_section,
  cta_section,
  sitemap_priority,
  sitemap_changefreq,
  published_at
) VALUES (
  'aves-de-venezuela-por-zona',
  '/ecoturismo/aves-de-venezuela-por-zona',
  'published',
  'ECOTURISMO Y AVITURISMO EN VENEZUELA',
  'Ecoturismo',
  '/parques',
  'Aves de Venezuela por Zona',
  'Con más de 1.400 especies registradas, Venezuela es uno de los países más megadiversos del planeta para el avistamiento de aves. Explora 10 aves emblemáticas por biorregión con su ficha de identificación, mejores horas de observación y posadas o campamentos cercanos con reserva directa 0% comisiones.',
  'Aves de Venezuela por Zona: Guía de 10 Especies y Aviturismo | Hoteles de Venezuela',
  'Guía visual de 10 aves emblemáticas de Venezuela por región: hábitat, parques nacionales, rasgos de identificación, mejores horas de avistamiento y hoteles o posadas cercanas sin comisiones.',
  'aves de venezuela, aves de venezuela por zona, aviturismo en venezuela, turpial venezolano, flamenco morrocoy, corocoro rojo apure, guacharo caripe, condor de los andes merida, gallito de las rocas canaima, cotorra margaritena, hoteles ecoturismo venezuela',
  'https://hotelesdevenezuela.com/images/og-banner.jpg',
  '[
    {"icon":"bird","label":"Especies en guía","value":"10 Emblemáticas","bg":"#FF0096"},
    {"icon":"compass","label":"Biorregiones","value":"5 Zonas Clave","bg":"#00C8D4"},
    {"icon":"trees","label":"Áreas Protegidas","value":"8 Parques y Refugios","bg":"#9B00CC"},
    {"icon":"shield","label":"Hospedaje Cercano","value":"0% Comisiones","bg":"#10b981"}
  ]'::jsonb,
  'Explora por zona de Venezuela',
  'Filtra las especies por región natural o salta directamente a su ficha técnica.',
  '["Caribe y Costa","Llanos y Occidente","Andes","Guayana y Tepuyes","Cordillera y Oriente"]'::jsonb,
  '[
    {
      "id":"turpial-venezolano",
      "slug":"turpial-venezolano",
      "order":1,
      "title":"Turpial Venezolano",
      "subtitle":"Icterus icterus",
      "badge":"Ave Nacional de Venezuela",
      "filter_group":"Llanos y Occidente",
      "location_label":"Lara, Falcón, Zulia y Llanos Centrales",
      "habitat_or_context":"Bosques xerófilos, cardonales, espinares áridos y bordes del Parque Nacional Médanos de Coro y valles secos de Lara.",
      "status_badge":"Preocupación Menor (LC)",
      "highlights":[
        "Plumaje amarillo-anaranjado intenso en cuerpo y hombros que contrasta con cabeza, garganta y cola negro azabache.",
        "Anillo ocular azul celeste muy visible alrededor de un iris amarillo brillante.",
        "Franja blanca marcada en las alas y canto melodioso de notas fuertes que resuena al amanecer."
      ],
      "best_time_label":"Todo el año; mayor actividad vocal y visual entre 6:00 a. m. y 9:00 a. m., especialmente en estación seca (diciembre a abril).",
      "field_tip":"Búscalo posado en lo alto de cardones, cujíes o tunas en flor en zonas secas de Lara y Falcón; suele anunciarse primero con su silbido claro.",
      "image_key":null,
      "image_url":null,
      "fallback_image_path":"/images/aves/turpial-venezolano.svg",
      "image_alt":"Turpial Venezolano (Icterus icterus) — ave nacional en zonas xerófilas de Lara, Falcón y Llanos de Venezuela",
      "accent_hex":"#f59e0b",
      "links":{
        "primary_label":"Explorar destino Barquisimeto y Lara",
        "primary_href":"/destinos/barquisimeto",
        "secondary_label":"Parque Nacional Médanos de Coro",
        "secondary_href":"/parque/medanos-de-coro",
        "lodging_label":"Hoteles y posadas en Barquisimeto (0% comisiones)",
        "lodging_href":"/establecimientos?destination=barquisimeto"
      }
    },
    {
      "id":"flamenco-del-caribe",
      "slug":"flamenco-del-caribe",
      "order":2,
      "title":"Flamenco del Caribe",
      "subtitle":"Phoenicopterus ruber",
      "badge":"Ícono de Manglares y Albuferas",
      "filter_group":"Caribe y Costa",
      "location_label":"Falcón (Morrocoy, Cuare) y Nueva Esparta",
      "habitat_or_context":"Lagunas salobres, salinas costeras y manglares del Parque Nacional Morrocoy y el Refugio de Fauna Silvestre Cuare.",
      "status_badge":"Preocupación Menor (LC) · Protegido localmente",
      "highlights":[
        "Plumaje rosado salmón a carmesí intenso producto de los carotenoides de su dieta de microcrustáceos.",
        "Cuello largo y sinuoso en forma de S con patas zancudas muy esbeltas.",
        "Pico curvado hacia abajo de punta negra, especializado en filtrar agua salobre boca abajo."
      ],
      "best_time_label":"Todo el año, con grandes concentraciones entre enero y mayo; las horas doradas de 6:30 a. m. a 8:30 a. m. y 4:30 p. m. a 6:00 p. m. ofrecen luz ideal.",
      "field_tip":"Mantén distancia prudente y usa binoculares o teleobjetivo desde los miradores de Chichiriviche y Cuare para no espantar las bandadas.",
      "image_key":null,
      "image_url":null,
      "fallback_image_path":"/images/aves/flamenco-del-caribe.svg",
      "image_alt":"Flamenco del Caribe (Phoenicopterus ruber) — avistamiento en manglares y lagunas de Morrocoy, Venezuela",
      "accent_hex":"#FF0096",
      "links":{
        "primary_label":"Guía del destino Morrocoy",
        "primary_href":"/destinos/morrocoy",
        "secondary_label":"Parque Nacional Morrocoy",
        "secondary_href":"/parque/morrocoy",
        "lodging_label":"Posadas y hoteles en Morrocoy y Tucacas",
        "lodging_href":"/establecimientos?destination=morrocoy"
      }
    },
    {
      "id":"corocoro-rojo",
      "slug":"corocoro-rojo",
      "order":3,
      "title":"Corocoro Rojo",
      "subtitle":"Eudocimus ruber",
      "badge":"Espectáculo Escarlata del Llano",
      "filter_group":"Llanos y Occidente",
      "location_label":"Apure, Barinas, Guárico y Costa de Falcón",
      "habitat_or_context":"Esteros inundables, caños, sabanas húmedas de los Llanos de Apure y manglares costeros del Parque Nacional Morrocoy.",
      "status_badge":"Preocupación Menor (LC)",
      "highlights":[
        "Plumaje rojo escarlata encendido prácticamente uniforme en adultos, con puntas alares negras visibles en vuelo.",
        "Pico largo, delgado y decididamente curvado hacia abajo para sondear fango y aguas someras.",
        "Vuela en formaciones sincronizadas en V o en bandadas masivas al atardecer hacia sus dormideros."
      ],
      "best_time_label":"Temporada seca (enero a abril) para concentraciones en lagunas residuales del Llano; atardeceres (5:00 p. m. a 6:15 p. m.) en su regreso a los árboles dormidero.",
      "field_tip":"En los hatos llaneros de Apure puedes combinar paseos en curiara con observación del vuelo masivo de corocoros y garzas al ocaso.",
      "image_key":null,
      "image_url":null,
      "fallback_image_path":"/images/aves/corocoro-rojo.svg",
      "image_alt":"Corocoro Rojo (Eudocimus ruber) — humedales y esteros de los Llanos de Apure y Morrocoy, Venezuela",
      "accent_hex":"#e11d48",
      "links":{
        "primary_label":"Descubrir destino Apure y Llanos",
        "primary_href":"/destinos/apure",
        "secondary_label":"Parque Nacional Morrocoy",
        "secondary_href":"/parque/morrocoy",
        "lodging_label":"Hatos, posadas y campamentos en Apure",
        "lodging_href":"/establecimientos?destination=apure"
      }
    },
    {
      "id":"guacharo",
      "slug":"guacharo",
      "order":4,
      "title":"Guácharo",
      "subtitle":"Steatornis caripensis",
      "badge":"Única Ave Frugívora Nocturna",
      "filter_group":"Cordillera y Oriente",
      "location_label":"Monagas (Caripe) y Macizo del Turimiquire",
      "habitat_or_context":"Cavernas profundas y bosques húmedos montanos del Parque Nacional El Guácharo (Cueva del Guácharo, Caripe).",
      "status_badge":"Preocupación Menor (LC) · Especie Emblemática",
      "highlights":[
        "Plumaje pardo rojizo salpicado de motas blancas en forma de diamante sobre alas y nuca.",
        "Ojos adaptados a la penumbra y bigotes sensoriales alrededor de un pico ganchudo frugívoro.",
        "Navega en total oscuridad dentro de la caverna mediante ecolocalización audible de chasquidos y graznidos."
      ],
      "best_time_label":"Todo el año; la salida masiva al atardecer ocurre puntualmente entre 6:15 p. m. y 7:00 p. m. desde la boca principal de la Cueva del Guácharo.",
      "field_tip":"Prohibido usar flash dentro de la cueva; lleva abrigo ligero para la salida nocturna en Caripe y disfruta el espectáculo sonoro desde el mirador autorizado.",
      "image_key":null,
      "image_url":null,
      "fallback_image_path":"/images/aves/guacharo-caripe.svg",
      "image_alt":"Guácharo (Steatornis caripensis) — avistamiento nocturno en Parque Nacional El Guácharo, Caripe, Venezuela",
      "accent_hex":"#9B00CC",
      "links":{
        "primary_label":"Guía del destino Caripe",
        "primary_href":"/destinos/caripe",
        "secondary_label":"Parque Nacional El Guácharo",
        "secondary_href":"/parque/cueva-del-guacharo",
        "lodging_label":"Posadas y hoteles de montaña en Caripe",
        "lodging_href":"/establecimientos?destination=caripe"
      }
    },
    {
      "id":"condor-de-los-andes",
      "slug":"condor-de-los-andes",
      "order":5,
      "title":"Cóndor de los Andes",
      "subtitle":"Vultur gryphus",
      "badge":"En Peligro Crítico en Venezuela",
      "filter_group":"Andes",
      "location_label":"Mérida, Trujillo y Sierra de Perijá",
      "habitat_or_context":"Páramos de alta montaña, riscos rocosos y corredores térmicos del Parque Nacional Sierra Nevada y Sierra de La Culata.",
      "status_badge":"En Peligro Crítico (CR) a nivel nacional",
      "highlights":[
        "Una de las aves voladoras de mayor envergadura del planeta (hasta 3 metros de punta a punta de las alas).",
        "Plumaje negro con amplio collar blanco algodonoso en la base del cuello y grandes parches blancos en la cara superior de las alas.",
        "Cabeza desnuda; el macho luce una cresta carnosa prominente sobre la frente y planea aprovechando corrientes térmicas."
      ],
      "best_time_label":"Estación seca andina (noviembre a marzo) con cielos despejados; mejor visibilidad entre 9:30 a. m. y 1:00 p. m. cuando se activan las corrientes térmicas.",
      "field_tip":"Visita estaciones de conservación y miradores de páramo en Mérida (zona de Mifafí y Sierra Nevada) con guías certificados en ecoturismo andino.",
      "image_key":null,
      "image_url":null,
      "fallback_image_path":"/images/aves/condor-de-los-andes.svg",
      "image_alt":"Cóndor de los Andes (Vultur gryphus) — planeo sobre páramos del Parque Nacional Sierra Nevada en Mérida, Venezuela",
      "accent_hex":"#0284c7",
      "links":{
        "primary_label":"Guía de viaje de Mérida y Los Andes",
        "primary_href":"/destinos/merida",
        "secondary_label":"Parque Nacional Sierra Nevada",
        "secondary_href":"/parque/sierra-nevada",
        "lodging_label":"Cabañas y posadas en Mérida sin intermediarios",
        "lodging_href":"/establecimientos?destination=merida"
      }
    },
    {
      "id":"gallito-de-las-rocas-guayanes",
      "slug":"gallito-de-las-rocas-guayanes",
      "order":6,
      "title":"Gallito de las Rocas Guayanés",
      "subtitle":"Rupicola rupicola",
      "badge":"Joya del Escudo Guayanés",
      "filter_group":"Guayana y Tepuyes",
      "location_label":"Bolívar (Gran Sabana, Canaima) y Amazonas",
      "habitat_or_context":"Selvas húmedas de piedemonte, quebradas rocosas y laderas sombreadas cercanas a los tepuyes del Parque Nacional Canaima.",
      "status_badge":"Preocupación Menor (LC)",
      "highlights":[
        "Macho adulto de color naranja mandarina fosforescente inconfundible en la penumbra del sotobosque.",
        "Cresta semicircular aplanada en forma de abanico que cubre casi por completo el pico.",
        "Famoso por sus arenas de cortejo (''leks'') donde varios machos despliegan danzas sobre el suelo del bosque."
      ],
      "best_time_label":"De enero a abril (temporada principal de cortejo); las primeras horas de la mañana (6:00 a. m. a 8:30 a. m.) son clave en senderos guiados.",
      "field_tip":"Recorre los bosques de galería de la Gran Sabana y Canaima con guías indígenas Pemón, quienes conocen los sectores activos sin perturbar la nidificación.",
      "image_key":null,
      "image_url":null,
      "fallback_image_path":"/images/aves/gallito-de-las-rocas.svg",
      "image_alt":"Gallito de las Rocas Guayanés (Rupicola rupicola) — bosques húmedos del Parque Nacional Canaima, Venezuela",
      "accent_hex":"#ea580c",
      "links":{
        "primary_label":"Explorar Canaima y Gran Sabana",
        "primary_href":"/destinos/canaima",
        "secondary_label":"Parque Nacional Canaima",
        "secondary_href":"/parque/canaima",
        "lodging_label":"Campamentos y eco-lodges en Canaima",
        "lodging_href":"/establecimientos?destination=canaima"
      }
    },
    {
      "id":"guacamaya-azul-y-amarilla",
      "slug":"guacamaya-azul-y-amarilla",
      "order":7,
      "title":"Guacamaya Azul y Amarilla",
      "subtitle":"Ara ararauna",
      "badge":"Vuelo Diario en el Valle de Caracas",
      "filter_group":"Cordillera y Oriente",
      "location_label":"Caracas (El Ávila), Guayana, Delta y Llanos",
      "habitat_or_context":"Selvas de galería, morichales de Guayana y corredores arbóreos urbanos del Valle de Caracas y Parque Nacional Waraira Repano (El Ávila).",
      "status_badge":"Preocupación Menor (LC) · Monitoreo Urbano",
      "highlights":[
        "Dorso y alas de azul turquesa brillante con pecho y vientre amarillo dorado intenso.",
        "Rostro blanco desnudo surcado por finas líneas de plumas negras y frente verde esmeralda.",
        "Cola muy larga y puntiaguda; suele volar en parejas fieles emitiendo vocalizaciones potentes."
      ],
      "best_time_label":"Todo el año; en Caracas los vuelos más fotografiados ocurren entre 6:30 a. m. y 8:30 a. m., y nuevamente entre 4:00 p. m. y 5:30 p. m.",
      "field_tip":"Obsérvalas libremente en su paso por las laderas del Waraira Repano y parques arbolados del este de Caracas sin alterar su dieta natural.",
      "image_key":null,
      "image_url":null,
      "fallback_image_path":"/images/aves/guacamaya-azul-amarilla.svg",
      "image_alt":"Guacamaya Azul y Amarilla (Ara ararauna) — vuelo sobre El Ávila y selvas de Venezuela",
      "accent_hex":"#00C8D4",
      "links":{
        "primary_label":"Descubrir destino Gran Caracas",
        "primary_href":"/destinos/caracas",
        "secondary_label":"Parque Nacional Waraira Repano (El Ávila)",
        "secondary_href":"/parque/el-avila",
        "lodging_label":"Hoteles en Caracas con reserva directa",
        "lodging_href":"/establecimientos?destination=caracas"
      }
    },
    {
      "id":"cotorra-margaritena",
      "slug":"cotorra-margaritena",
      "order":8,
      "title":"Cotorra Margariteña",
      "subtitle":"Amazona barbadensis",
      "badge":"Ave Regional de Nueva Esparta",
      "filter_group":"Caribe y Costa",
      "location_label":"Isla de Margarita (Macanao), La Blanquilla y Falcón",
      "habitat_or_context":"Bosques secos xerófilos de la Península de Macanao, alrededores del Parque Nacional Laguna de la Restinga y zonas áridas costeras.",
      "status_badge":"Vulnerable (VU) · En Peligro en Margarita",
      "highlights":[
        "Plumaje predominantemente verde brillante con corona, mejillas y hombros amarillo intenso.",
        "Frente blanca característica, plumas de vuelo con destellos azules y parche rojo en el ala.",
        "Vuelo rápido de aleteo corto en parejas o grupos familiares ruidosos entre cardonales."
      ],
      "best_time_label":"Todo el año, con mayor actividad cerca de zonas de alimentación entre 6:00 a. m. y 8:00 a. m. y al caer la tarde (4:30 p. m. a 6:00 p. m.).",
      "field_tip":"Apoya el turismo responsable en la Península de Macanao y Laguna de la Restinga; la especie depende de proyectos locales de protección de nidos.",
      "image_key":null,
      "image_url":null,
      "fallback_image_path":"/images/aves/cotorra-margaritena.svg",
      "image_alt":"Cotorra Margariteña (Amazona barbadensis) — avistamiento en Isla de Margarita y Laguna de la Restinga, Venezuela",
      "accent_hex":"#10b981",
      "links":{
        "primary_label":"Guía de Isla de Margarita",
        "primary_href":"/destinos/isla-de-margarita",
        "secondary_label":"Parque Nacional Laguna de la Restinga",
        "secondary_href":"/parque/laguna-de-la-restinga",
        "lodging_label":"Hoteles y posadas en Isla de Margarita",
        "lodging_href":"/establecimientos?destination=isla-de-margarita"
      }
    },
    {
      "id":"aguila-arpia",
      "slug":"aguila-arpia",
      "order":9,
      "title":"Águila Arpía",
      "subtitle":"Harpia harpyja",
      "badge":"Rapaz Más Poderosa de América",
      "filter_group":"Guayana y Tepuyes",
      "location_label":"Bolívar (Imataca, Canaima), Amazonas y Cordillera",
      "habitat_or_context":"Dosel de selvas húmedas primarias del Escudo Guayanés y corredores boscosos conservados como el Parque Nacional Canaima y Henri Pittier.",
      "status_badge":"Vulnerable (VU) · Indicador de Selva Sana",
      "highlights":[
        "Doble cresta eréctil gris pizarra que despliega cuando está alerta, enmarcando un rostro discoidal.",
        "Dorso negro pizarra, amplia banda pectoral negra y vientre blanco con patas musculosas barradas.",
        "Garras extraordinariamente grandes adaptadas para cazar mamíferos arborícolas en el dosel."
      ],
      "best_time_label":"Estación seca en Guayana (enero a abril) facilita el acceso por senderos; observación más probable entre 7:00 a. m. y 10:30 a. m. en árboles emergentes.",
      "field_tip":"Por su carácter esquivo, planifica expediciones de varios días con guías especializados en conservación de rapaces en Bolívar o el corredor de Henri Pittier.",
      "image_key":null,
      "image_url":null,
      "fallback_image_path":"/images/aves/aguila-arpia.svg",
      "image_alt":"Águila Arpía (Harpia harpyja) — rapaz emblemática de selvas húmedas de Guayana y Henri Pittier, Venezuela",
      "accent_hex":"#475569",
      "links":{
        "primary_label":"Explorar destino Choroní y Costa",
        "primary_href":"/destinos/choroni",
        "secondary_label":"Parque Nacional Henri Pittier",
        "secondary_href":"/parque/henri-pittier",
        "lodging_label":"Posadas boutique en Choroní (trato directo)",
        "lodging_href":"/establecimientos?destination=choroni"
      }
    },
    {
      "id":"pajaro-campanero",
      "slug":"pajaro-campanero",
      "order":10,
      "title":"Pájaro Campanero",
      "subtitle":"Procnias averano",
      "badge":"El Canto Metálico del Bosque Nublado",
      "filter_group":"Cordillera y Oriente",
      "location_label":"Aragua (Henri Pittier), Colonia Tovar y Oriente",
      "habitat_or_context":"Bosques nublados y selvas montanas húmedas del Parque Nacional Henri Pittier (Paso Portachuelo / Rancho Grande) y Colonia Tovar.",
      "status_badge":"Preocupación Menor (LC)",
      "highlights":[
        "Macho de cuerpo blanco grisáceo, cabeza pardo chocolate, alas negras y llamativa ''barba'' de carúnculas negras colgantes bajo la garganta.",
        "Hembra verde oliva con pecho estriado de amarillo que se camufla entre el follaje alto.",
        "Emite un golpe sonoro metálico agudo (''bok!'') semejante a un martillo golpeando un yunque, audible a cientos de metros."
      ],
      "best_time_label":"Abril a septiembre (pico reproductivo y de canto); escucha su llamado inconfundible entre 6:30 a. m. y 10:00 a. m. en el dosel nublado.",
      "field_tip":"El Paso Portachuelo en Henri Pittier y los bosques altos cerca de la Colonia Tovar permiten escucharlo primero y luego ubicarlo en ramas expuestas con binoculares 8x42.",
      "image_key":null,
      "image_url":null,
      "fallback_image_path":"/images/aves/pajaro-campanero.svg",
      "image_alt":"Pájaro Campanero (Procnias averano) — bosques nublados de Henri Pittier y Colonia Tovar, Venezuela",
      "accent_hex":"#0f766e",
      "links":{
        "primary_label":"Explorar destino Colonia Tovar",
        "primary_href":"/destinos/colonia-tovar",
        "secondary_label":"Parque Nacional Henri Pittier",
        "secondary_href":"/parque/henri-pittier",
        "lodging_label":"Posadas y cabañas en Colonia Tovar",
        "lodging_href":"/establecimientos?destination=colonia-tovar"
      }
    }
  ]'::jsonb,
  '{
    "kicker":"BUENAS PRÁCTICAS EN CAMPO",
    "title":"Consejos para una ruta de aviturismo responsable",
    "items":[
      {"icon":"calendar","bg":"#00C8D4","title":"Planifica según la estación","body":"De noviembre a abril (temporada seca) el acceso por tierra a Llanos, Andes y Gran Sabana es más estable y las aves acuáticas se concentran en lagunas y esteros."},
      {"icon":"binoculars","bg":"#FF0096","title":"Equipo ligero y colores neutros","body":"Lleva binoculares 8x42 o 10x42, ropa en tonos tierra u oliva, repelente biodegradable y evita el uso de flash fotográfico cerca de nidos o cavernas como El Guácharo."},
      {"icon":"feather","bg":"#9B00CC","title":"Guías locales y hospedaje directo","body":"Apoya a guías comunitarios y posadas verificadas de cada parque nacional reservando directamente sin comisiones de intermediarios."}
    ]
  }'::jsonb,
  '{
    "kicker":"ORGANIZA TU EXPEDICIÓN DE AVITURISMO",
    "title":"Encuentra posadas, campamentos y eco-lodges en cada zona de Venezuela",
    "body":"Contacta directamente con los anfitriones por WhatsApp sin cargos ocultos ni comisiones de intermediación en Morrocoy, Mérida, Canaima, Apure, Caripe, Choroní e Isla de Margarita.",
    "primary_label":"Explorar Alojamientos",
    "primary_href":"/establecimientos",
    "secondary_label":"Ver Parques Nacionales",
    "secondary_href":"/parques"
  }'::jsonb,
  '0.8',
  'monthly',
  now()
)
ON CONFLICT (slug) DO NOTHING;

NOTIFY pgrst, 'reload schema';
