-- =============================================================================
-- MIGRACIÓN SQL SUPABASE (POSTGRESQL) — 100% IDEMPOTENTE Y NO DESTRUCTIVA:
-- Categoría Nativa: "Zoológicos, Acuarios y Parques Temáticos"
--   slug: zoologicos-acuarios-parques-tematicos
-- + Columna JSONB extensible `category_metadata` en `public.establishments`
-- + Teléfono / WhatsApp opcionales (permitir NULL o cadena vacía)
-- + Políticas RLS coherentes y recarga inmediata de esquema PostgREST
-- =============================================================================

-- 1. Registrar o actualizar de forma segura la categoría en `public.categories`
--    (si existía el slug previo `zoologicos-y-acuarios`, migra referencias sin romper FKs)
DO $$
DECLARE
  v_old_id integer;
  v_new_id integer;
BEGIN
  IF to_regclass('public.categories') IS NOT NULL THEN
    SELECT id INTO v_old_id FROM public.categories WHERE slug = 'zoologicos-y-acuarios' LIMIT 1;
    SELECT id INTO v_new_id FROM public.categories WHERE slug = 'zoologicos-acuarios-parques-tematicos' LIMIT 1;

    IF v_old_id IS NOT NULL AND v_new_id IS NULL THEN
      -- Actualizar directamente el registro existente preservando su ID y todas las FKs
      UPDATE public.categories
      SET slug = 'zoologicos-acuarios-parques-tematicos',
          name = 'Zoológicos, Acuarios y Parques Temáticos',
          icon = 'PawPrint',
          updated_at = now()
      WHERE id = v_old_id;
    ELSE
      INSERT INTO public.categories (slug, name, icon)
      VALUES (
        'zoologicos-acuarios-parques-tematicos',
        'Zoológicos, Acuarios y Parques Temáticos',
        'PawPrint'
      )
      ON CONFLICT (slug) DO UPDATE
        SET name = EXCLUDED.name,
            icon = EXCLUDED.icon,
            updated_at = now();

      -- Si ambos existían por ejecuciones anteriores, reasignar establecimientos al nuevo ID sin borrar datos
      IF v_old_id IS NOT NULL THEN
        SELECT id INTO v_new_id FROM public.categories WHERE slug = 'zoologicos-acuarios-parques-tematicos' LIMIT 1;
        IF v_new_id IS NOT NULL AND v_new_id <> v_old_id AND to_regclass('public.establishments') IS NOT NULL THEN
          UPDATE public.establishments
          SET category_id = v_new_id
          WHERE category_id = v_old_id;
        END IF;
      END IF;
    END IF;
  END IF;
END $$;

-- 2. Agregar columna JSONB extensible `category_metadata` + índice GIN en `public.establishments`
--    y asegurar que `phone` y `whatsapp` sean opcionales (nullable)
DO $$
BEGIN
  IF to_regclass('public.establishments') IS NOT NULL THEN
    ALTER TABLE public.establishments
      ADD COLUMN IF NOT EXISTS category_metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

    COMMENT ON COLUMN public.establishments.category_metadata IS
      'Metadatos JSONB específicos por categoría (ej. theme_park_zoo: subtipo, gestion, estado_operativo, destacados_clave, enfoque_resumen, insignias_destacadas, horario_referencial, reportajes_vinculados).';

    CREATE INDEX IF NOT EXISTS idx_establishments_category_metadata_gin
      ON public.establishments USING gin (category_metadata);

    -- Asegurar que phone y whatsapp puedan ser NULL (opcionales para zoológicos/parques sin contacto directo)
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'establishments' AND column_name = 'phone' AND is_nullable = 'NO'
    ) THEN
      ALTER TABLE public.establishments ALTER COLUMN phone DROP NOT NULL;
    END IF;

    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'establishments' AND column_name = 'whatsapp' AND is_nullable = 'NO'
    ) THEN
      ALTER TABLE public.establishments ALTER COLUMN whatsapp DROP NOT NULL;
    END IF;
  END IF;

  IF to_regclass('public.properties') IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'properties' AND column_name = 'whatsapp_number' AND is_nullable = 'NO'
    ) THEN
      ALTER TABLE public.properties ALTER COLUMN whatsapp_number DROP NOT NULL;
    END IF;
  END IF;
END $$;

-- 3. RLS coherente en `public.categories` (lectura pública; gestión solo admin estricto / service_role)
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

-- 4. Asegurar permiso de actualización de `category_metadata` para propietario o admin estricto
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
