-- =============================================================================
-- MIGRACIÓN SQL SUPABASE (POSTGRESQL):
-- Categoría Nativa "Zoológicos y Acuarios" (slug: zoologicos-y-acuarios)
-- + Columna JSONB extensible `category_metadata` en `public.establishments`
--
-- Características:
--   - 100% idempotente y no destructiva (nunca borra datos ni historial)
--   - Sin tablas rígidas adicionales: usa JSONB + índice GIN para consultas rápidas
--   - Políticas RLS coherentes con el control estricto de Hoteles de Venezuela
--   - Refresco inmediato del schema cache de PostgREST
-- =============================================================================

-- 1. Registrar categoría nativa "Zoológicos y Acuarios" en public.categories
DO $$
BEGIN
  IF to_regclass('public.categories') IS NOT NULL THEN
    INSERT INTO public.categories (slug, name, icon)
    VALUES ('zoologicos-y-acuarios', 'Zoológicos y Acuarios', 'PawPrint')
    ON CONFLICT (slug) DO UPDATE
      SET name = EXCLUDED.name,
          icon = EXCLUDED.icon,
          updated_at = now();
  END IF;
END $$;

-- 2. Agregar columna JSONB extensible `category_metadata` a public.establishments
DO $$
BEGIN
  IF to_regclass('public.establishments') IS NOT NULL THEN
    ALTER TABLE public.establishments
      ADD COLUMN IF NOT EXISTS category_metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

    COMMENT ON COLUMN public.establishments.category_metadata IS
      'Metadatos estructurados JSONB específicos por categoría (ej. zoo_aquarium: tipo_recinto, gestion, regimen_fauna, fauna_destacada, estado_operativo, servicios_visitante, enfoque_conservacion, reportajes_vinculados).';

    CREATE INDEX IF NOT EXISTS idx_establishments_category_metadata_gin
      ON public.establishments USING gin (category_metadata);
  END IF;
END $$;

-- 3. RLS coherente en public.categories (lectura pública; escritura solo admin estricto / service_role)
DO $$
DECLARE
  v_pol record;
BEGIN
  IF to_regclass('public.categories') IS NOT NULL THEN
    ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

    FOR v_pol IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'categories'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.categories', v_pol.policyname);
    END LOOP;

    CREATE POLICY "categories_public_select"
      ON public.categories
      FOR SELECT
      TO anon, authenticated
      USING (true);

    IF to_regprocedure('public.is_hdv_strict_admin()') IS NOT NULL THEN
      CREATE POLICY "categories_strict_admin_all"
        ON public.categories
        FOR ALL
        TO authenticated
        USING (public.is_hdv_strict_admin())
        WITH CHECK (public.is_hdv_strict_admin());
    ELSE
      CREATE POLICY "categories_strict_admin_all"
        ON public.categories
        FOR ALL
        TO authenticated
        USING (
          lower(trim(coalesce(auth.jwt() ->> 'email', ''))) IN (
            'hotelesdevenezuela77@gmail.com',
            'webmasterpro177@gmail.com'
          )
        )
        WITH CHECK (
          lower(trim(coalesce(auth.jwt() ->> 'email', ''))) IN (
            'hotelesdevenezuela77@gmail.com',
            'webmasterpro177@gmail.com'
          )
        );
    END IF;

    CREATE POLICY "categories_service_role_all"
      ON public.categories
      FOR ALL
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

-- 4. Asegurar permiso de actualización de category_metadata para propietarios sobre su propia ficha y admins estrictos
--    (sin borrar ni alterar políticas de lectura pública existentes en public.establishments)
DO $$
BEGIN
  IF to_regclass('public.establishments') IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public'
        AND tablename = 'establishments'
        AND policyname = 'establishments_owner_or_strict_admin_update'
    ) THEN
      CREATE POLICY "establishments_owner_or_strict_admin_update"
        ON public.establishments
        FOR UPDATE
        TO authenticated
        USING (
          owner_user_id::text = auth.uid()::text
          OR lower(trim(coalesce(auth.jwt() ->> 'email', ''))) IN (
            'hotelesdevenezuela77@gmail.com',
            'webmasterpro177@gmail.com'
          )
        )
        WITH CHECK (
          owner_user_id::text = auth.uid()::text
          OR lower(trim(coalesce(auth.jwt() ->> 'email', ''))) IN (
            'hotelesdevenezuela77@gmail.com',
            'webmasterpro177@gmail.com'
          )
        );
    END IF;
  END IF;
END $$;

-- 5. Refrescar schema cache de PostgREST
NOTIFY pgrst, 'reload schema';
