-- =============================================================================
-- MIGRACIÓN SQL SUPABASE (POSTGRESQL): GUÍAS DE EXPEDICIÓN GPS DINÁMICAS (HDV)
-- Tablas:
--   1. public.expedition_guides       (una URL única /guia/:slug por expedición)
--   2. public.expedition_tag_catalog  (etiquetas y amenidades personalizadas persistentes)
-- Características:
--   - Idempotente y no destructiva
--   - Arquitectura relacional + JSONB (route_data, guide_data)
--   - RLS: lectura pública solo para status = 'published'; gestión completa solo admins
--   - Refresco inmediato de caché PostgREST
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. TABLA PRINCIPAL: public.expedition_guides
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.expedition_guides (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug text NOT NULL UNIQUE,
    title text NOT NULL,
    one_line_summary text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'review', 'published', 'archived')),
    destination_slug text NULL,
    destination_name text NULL,
    state_name text NULL,
    environment_type text NULL,
    expedition_recorded_at timestamptz NOT NULL DEFAULT now(),
    field_updated_at timestamptz NULL,
    distance_km numeric(8,2) NOT NULL DEFAULT 0,
    duration_sec integer NOT NULL DEFAULT 0,
    route_data jsonb NOT NULL DEFAULT '{}'::jsonb,
    guide_data jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.expedition_guides IS
    'Fichas turísticas cortas y rutas GPS levantadas en campo; cada expedición genera su propia URL única bajo /guia/:slug.';

CREATE INDEX IF NOT EXISTS idx_expedition_guides_status_recorded
    ON public.expedition_guides (status, expedition_recorded_at DESC);

CREATE INDEX IF NOT EXISTS idx_expedition_guides_destination
    ON public.expedition_guides (destination_slug, expedition_recorded_at DESC)
    WHERE destination_slug IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_expedition_guides_environment
    ON public.expedition_guides (environment_type, expedition_recorded_at DESC)
    WHERE environment_type IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_expedition_guides_guide_data_gin
    ON public.expedition_guides USING gin (guide_data);

CREATE OR REPLACE FUNCTION public.touch_expedition_guides_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_touch_expedition_guides_updated_at ON public.expedition_guides;
CREATE TRIGGER trg_touch_expedition_guides_updated_at
    BEFORE UPDATE ON public.expedition_guides
    FOR EACH ROW
    EXECUTE FUNCTION public.touch_expedition_guides_updated_at();

-- -----------------------------------------------------------------------------
-- 2. CATÁLOGO PERSISTENTE DE ETIQUETAS PERSONALIZADAS: public.expedition_tag_catalog
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.expedition_tag_catalog (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug text NOT NULL UNIQUE,
    label text NOT NULL,
    group_key text NOT NULL DEFAULT 'general',
    environment_scope text[] NOT NULL DEFAULT ARRAY['general']::text[],
    usage_count integer NOT NULL DEFAULT 1,
    is_custom boolean NOT NULL DEFAULT true,
    created_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.expedition_tag_catalog IS
    'Catálogo reutilizable y extensible de etiquetas de campo y amenidades por tipo de destino para expediciones GPS.';

CREATE INDEX IF NOT EXISTS idx_expedition_tag_catalog_group
    ON public.expedition_tag_catalog (group_key, usage_count DESC);

-- Semilla inicial no destructiva de etiquetas prácticas reutilizables
INSERT INTO public.expedition_tag_catalog (slug, label, group_key, environment_scope, is_custom)
VALUES
    ('acceso-sedan', 'Acceso en sedán', 'vialidad', ARRAY['general'], false),
    ('recomendado-4x4', 'Recomendado 4x4', 'vialidad', ARRAY['montana','llanos','selva_tepuyes','dunas_medanos'], false),
    ('tramo-tierra-granzon', 'Tramo tierra / granzón', 'vialidad', ARRAY['montana','andes','llanos'], false),
    ('curvas-pronunciadas', 'Curvas pronunciadas', 'vialidad', ARRAY['montana','andes'], false),
    ('neblina-tarde', 'Neblina en la tarde', 'vialidad', ARRAY['montana','andes'], false),
    ('clima-fresco', 'Clima fresco', 'experiencia', ARRAY['montana','andes'], false),
    ('mirador-panoramico', 'Mirador panorámico', 'experiencia', ARRAY['montana','andes','costa'], false),
    ('parada-gastronomica', 'Parada gastronómica local', 'gastronomia', ARRAY['general'], false),
    ('estacion-servicio-previa', 'Cargar combustible antes', 'logistica', ARRAY['general'], false),
    ('senal-intermitente', 'Señal móvil intermitente', 'logistica', ARRAY['montana','cayos','selva_tepuyes','llanos'], false),
    ('llevar-efectivo', 'Llevar efectivo y pago móvil', 'logistica', ARRAY['general'], false),
    ('zarpe-lancha-temprano', 'Zarpe recomendado temprano', 'nautico', ARRAY['costa','cayos'], false),
    ('oleaje-tarde', 'Oleaje fuerte en la tarde', 'nautico', ARRAY['costa','cayos'], false),
    ('estacionamiento-muelle', 'Estacionamiento cerca del muelle', 'nautico', ARRAY['costa','cayos'], false),
    ('protector-salitre', 'Exposición a sol y salitre', 'nautico', ARRAY['costa','cayos','dunas_medanos'], false),
    ('avistamiento-fauna', 'Avistamiento de fauna local', 'experiencia', ARRAY['llanos','selva_tepuyes','cayos'], false),
    ('guia-local-recomendado', 'Guía local recomendado', 'servicios', ARRAY['selva_tepuyes','andes','llanos'], false)
ON CONFLICT (slug) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 3. PERMISOS Y ROW LEVEL SECURITY (RLS)
-- -----------------------------------------------------------------------------
GRANT SELECT ON public.expedition_guides TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.expedition_guides TO authenticated;
GRANT ALL ON public.expedition_guides TO service_role;

GRANT SELECT ON public.expedition_tag_catalog TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.expedition_tag_catalog TO authenticated;
GRANT ALL ON public.expedition_tag_catalog TO service_role;

ALTER TABLE public.expedition_guides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expedition_tag_catalog ENABLE ROW LEVEL SECURITY;

-- Lectura pública exclusiva de fichas publicadas
DROP POLICY IF EXISTS "expedition_guides_public_select_published" ON public.expedition_guides;
CREATE POLICY "expedition_guides_public_select_published"
    ON public.expedition_guides
    FOR SELECT
    TO anon, authenticated
    USING (status = 'published');

-- Lectura completa para administradores (borradores, revisión, archivadas)
DROP POLICY IF EXISTS "expedition_guides_admin_select_all" ON public.expedition_guides;
CREATE POLICY "expedition_guides_admin_select_all"
    ON public.expedition_guides
    FOR SELECT
    TO authenticated
    USING (
        lower(coalesce(auth.jwt() ->> 'email', '')) IN (
            'hotelesdevenezuela77@gmail.com',
            'webmasterpro177@gmail.com',
            'admin@hotelesdevenezuela.com'
        )
        OR EXISTS (
            SELECT 1
            FROM public.user_profiles up
            WHERE up.user_id = auth.uid()
              AND lower(coalesce(up.role, '')) IN ('admin', 'superadmin', 'administrator')
        )
    );

-- Inserción, actualización y borrado exclusivo para administradores
DROP POLICY IF EXISTS "expedition_guides_admin_write" ON public.expedition_guides;
CREATE POLICY "expedition_guides_admin_write"
    ON public.expedition_guides
    FOR ALL
    TO authenticated
    USING (
        lower(coalesce(auth.jwt() ->> 'email', '')) IN (
            'hotelesdevenezuela77@gmail.com',
            'webmasterpro177@gmail.com',
            'admin@hotelesdevenezuela.com'
        )
        OR EXISTS (
            SELECT 1
            FROM public.user_profiles up
            WHERE up.user_id = auth.uid()
              AND lower(coalesce(up.role, '')) IN ('admin', 'superadmin', 'administrator')
        )
    )
    WITH CHECK (
        lower(coalesce(auth.jwt() ->> 'email', '')) IN (
            'hotelesdevenezuela77@gmail.com',
            'webmasterpro177@gmail.com',
            'admin@hotelesdevenezuela.com'
        )
        OR EXISTS (
            SELECT 1
            FROM public.user_profiles up
            WHERE up.user_id = auth.uid()
              AND lower(coalesce(up.role, '')) IN ('admin', 'superadmin', 'administrator')
        )
    );

DROP POLICY IF EXISTS "expedition_guides_service_role_all" ON public.expedition_guides;
CREATE POLICY "expedition_guides_service_role_all"
    ON public.expedition_guides
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- Políticas de catálogo de etiquetas
DROP POLICY IF EXISTS "expedition_tags_public_select" ON public.expedition_tag_catalog;
CREATE POLICY "expedition_tags_public_select"
    ON public.expedition_tag_catalog
    FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "expedition_tags_admin_write" ON public.expedition_tag_catalog;
CREATE POLICY "expedition_tags_admin_write"
    ON public.expedition_tag_catalog
    FOR ALL
    TO authenticated
    USING (
        lower(coalesce(auth.jwt() ->> 'email', '')) IN (
            'hotelesdevenezuela77@gmail.com',
            'webmasterpro177@gmail.com',
            'admin@hotelesdevenezuela.com'
        )
        OR EXISTS (
            SELECT 1
            FROM public.user_profiles up
            WHERE up.user_id = auth.uid()
              AND lower(coalesce(up.role, '')) IN ('admin', 'superadmin', 'administrator')
        )
    )
    WITH CHECK (
        lower(coalesce(auth.jwt() ->> 'email', '')) IN (
            'hotelesdevenezuela77@gmail.com',
            'webmasterpro177@gmail.com',
            'admin@hotelesdevenezuela.com'
        )
        OR EXISTS (
            SELECT 1
            FROM public.user_profiles up
            WHERE up.user_id = auth.uid()
              AND lower(coalesce(up.role, '')) IN ('admin', 'superadmin', 'administrator')
        )
    );

DROP POLICY IF EXISTS "expedition_tags_service_role_all" ON public.expedition_tag_catalog;
CREATE POLICY "expedition_tags_service_role_all"
    ON public.expedition_tag_catalog
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- -----------------------------------------------------------------------------
-- 4. REFRESCAR SCHEMA CACHE DE POSTGREST
-- -----------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
