-- ============================================================================
-- MIGRACIÓN SQL IDEMPOTENTE Y NO DESTRUCTIVA:
-- SINCRONIZACIÓN GLOBAL MULTI-TENANT SAAS (/pre-registro -> 3 DESTINOS)
-- Fecha: 2026-12-18
-- Alcance: TODOS los establecimientos SaaS (resuelto por tenant_id / folio / slug / is_saas)
-- Reglas:
--   1. Nunca borra ni trunca registros históricos existentes.
--   2. Única fuente de verdad en PostgreSQL + JSONB (`public.establishments`, `public.rooms`, `public.establishment_images`).
--   3. Aislamiento estricto por tenant mediante Row Level Security (RLS).
--   4. Mantiene intacta la protección anti-autocalificación de rating_avg / google_rating.
-- ============================================================================

-- 1. Columnas aditivas multi-tenant SaaS en `public.establishments`
ALTER TABLE public.establishments
  ADD COLUMN IF NOT EXISTS is_saas BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS tenant_id TEXT,
  ADD COLUMN IF NOT EXISTS folio TEXT,
  ADD COLUMN IF NOT EXISTS saas_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS saas_synced_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS price_min NUMERIC(12, 2),
  ADD COLUMN IF NOT EXISTS base_price NUMERIC(12, 2);

-- Índices para resolución rápida y aislamiento por tenant_id / folio / is_saas
CREATE UNIQUE INDEX IF NOT EXISTS idx_establishments_tenant_id_unique
  ON public.establishments (lower(tenant_id))
  WHERE tenant_id IS NOT NULL AND btrim(tenant_id) <> '';

CREATE INDEX IF NOT EXISTS idx_establishments_folio_upper
  ON public.establishments (upper(folio))
  WHERE folio IS NOT NULL AND btrim(folio) <> '';

CREATE INDEX IF NOT EXISTS idx_establishments_is_saas
  ON public.establishments (is_saas)
  WHERE is_saas = true;

-- Backfill seguro (no destructivo) de `is_saas`, `tenant_id` y `folio` desde JSONB existente
UPDATE public.establishments
SET
  is_saas = true,
  tenant_id = COALESCE(NULLIF(btrim(tenant_id), ''), 'tenant:' || lower(slug)),
  folio = COALESCE(
    NULLIF(btrim(folio), ''),
    NULLIF(btrim(facility_photos -> 'saas_sync' ->> 'folio'), ''),
    NULLIF(btrim(saas_config ->> 'folio'), '')
  ),
  saas_synced_at = COALESCE(saas_synced_at, NOW())
WHERE
  is_saas = false
  AND (
    lower(COALESCE(membership_tier, '')) IN (
      'fundador', 'diamante', 'gold', 'premium', 'pro', 'elite', 'saas', 'connect', 'corporativo'
    )
    OR COALESCE(has_reservations_enabled, false) = true
    OR COALESCE((facility_photos -> 'saas_sync' ->> 'is_saas')::boolean, false) = true
    OR COALESCE((saas_config ->> 'is_saas')::boolean, false) = true
  );

-- 2. Columnas aditivas de trazabilidad e idempotencia en `public.rooms`
ALTER TABLE public.rooms
  ADD COLUMN IF NOT EXISTS beds_summary TEXT,
  ADD COLUMN IF NOT EXISTS size_m2 NUMERIC(10, 2),
  ADD COLUMN IF NOT EXISTS room_sync_key TEXT;

CREATE INDEX IF NOT EXISTS idx_rooms_establishment_sync_key
  ON public.rooms (establishment_id, room_sync_key)
  WHERE room_sync_key IS NOT NULL;

-- 3. Trigger automático para mantener coherente `is_saas`, `tenant_id`, `folio`, `saas_config` y `facility_photos.saas_sync`
CREATE OR REPLACE FUNCTION public.fn_sync_saas_establishment_metadata()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_saas_from_facility JSONB;
  v_effective_saas JSONB;
  v_tier TEXT;
BEGIN
  v_saas_from_facility := COALESCE(NEW.facility_photos -> 'saas_sync', '{}'::jsonb);
  v_effective_saas := COALESCE(NEW.saas_config, '{}'::jsonb) || v_saas_from_facility;
  v_tier := lower(COALESCE(NEW.membership_tier, ''));

  IF NEW.is_saas IS TRUE
     OR COALESCE((v_effective_saas ->> 'is_saas')::boolean, false) IS TRUE
     OR COALESCE(NEW.has_reservations_enabled, false) IS TRUE
     OR v_tier IN ('fundador', 'diamante', 'gold', 'premium', 'pro', 'elite', 'saas', 'connect', 'corporativo')
  THEN
    NEW.is_saas := true;
    IF NEW.tenant_id IS NULL OR btrim(NEW.tenant_id) = '' THEN
      NEW.tenant_id := COALESCE(
        NULLIF(btrim(v_effective_saas ->> 'tenant_id'), ''),
        'tenant:' || lower(COALESCE(NEW.slug, NEW.id::text))
      );
    END IF;
  END IF;

  IF (NEW.folio IS NULL OR btrim(NEW.folio) = '') AND NULLIF(btrim(v_effective_saas ->> 'folio'), '') IS NOT NULL THEN
    NEW.folio := upper(btrim(v_effective_saas ->> 'folio'));
  END IF;

  IF v_effective_saas <> '{}'::jsonb THEN
    NEW.saas_config := v_effective_saas;
    NEW.saas_synced_at := NOW();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_saas_establishment_metadata ON public.establishments;
CREATE TRIGGER trg_sync_saas_establishment_metadata
  BEFORE INSERT OR UPDATE ON public.establishments
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_sync_saas_establishment_metadata();

-- 4. Función auxiliar de verificación de propiedad del tenant (aislamiento estricto)
CREATE OR REPLACE FUNCTION public.is_hdv_establishment_owner(p_establishment_id BIGINT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.establishments e
    WHERE e.id = p_establishment_id
      AND (
        (e.owner_user_id IS NOT NULL AND e.owner_user_id::text = auth.uid()::text)
        OR (
          auth.jwt() ->> 'email' IS NOT NULL
          AND e.email IS NOT NULL
          AND lower(btrim(e.email)) = lower(btrim(auth.jwt() ->> 'email'))
        )
      )
  );
$$;

-- 5. Políticas RLS estrictas por tenant (aislamiento multi-tenant sin afectar otros clientes)
ALTER TABLE public.establishments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.establishment_images ENABLE ROW LEVEL SECURITY;

-- 5a. Establishments: actualización aislada solo para el propio propietario o admin estricto
DROP POLICY IF EXISTS "hdv_saas_owner_update_own_establishment" ON public.establishments;
CREATE POLICY "hdv_saas_owner_update_own_establishment"
  ON public.establishments
  FOR UPDATE
  TO authenticated
  USING (
    public.is_hdv_strict_admin()
    OR (owner_user_id IS NOT NULL AND owner_user_id::text = auth.uid()::text)
    OR (
      auth.jwt() ->> 'email' IS NOT NULL
      AND email IS NOT NULL
      AND lower(btrim(email)) = lower(btrim(auth.jwt() ->> 'email'))
    )
  )
  WITH CHECK (
    public.is_hdv_strict_admin()
    OR (owner_user_id IS NOT NULL AND owner_user_id::text = auth.uid()::text)
    OR (
      auth.jwt() ->> 'email' IS NOT NULL
      AND email IS NOT NULL
      AND lower(btrim(email)) = lower(btrim(auth.jwt() ->> 'email'))
    )
  );

-- 5b. Rooms: lectura pública de activas + gestión aislada estrictamente por `establishment_id` del tenant
DROP POLICY IF EXISTS "hdv_saas_public_select_active_rooms" ON public.rooms;
CREATE POLICY "hdv_saas_public_select_active_rooms"
  ON public.rooms
  FOR SELECT
  TO anon, authenticated
  USING (COALESCE(is_active, true) = true OR public.is_hdv_strict_admin() OR public.is_hdv_establishment_owner(establishment_id));

DROP POLICY IF EXISTS "hdv_saas_owner_manage_own_rooms" ON public.rooms;
CREATE POLICY "hdv_saas_owner_manage_own_rooms"
  ON public.rooms
  FOR ALL
  TO authenticated
  USING (
    public.is_hdv_strict_admin()
    OR public.is_hdv_establishment_owner(establishment_id)
  )
  WITH CHECK (
    public.is_hdv_strict_admin()
    OR public.is_hdv_establishment_owner(establishment_id)
  );

-- 5c. Establishment Images: lectura pública + gestión aislada estrictamente por `establishment_id` del tenant
DROP POLICY IF EXISTS "hdv_saas_public_select_images" ON public.establishment_images;
CREATE POLICY "hdv_saas_public_select_images"
  ON public.establishment_images
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "hdv_saas_owner_manage_own_images" ON public.establishment_images;
CREATE POLICY "hdv_saas_owner_manage_own_images"
  ON public.establishment_images
  FOR ALL
  TO authenticated
  USING (
    public.is_hdv_strict_admin()
    OR public.is_hdv_establishment_owner(establishment_id)
  )
  WITH CHECK (
    public.is_hdv_strict_admin()
    OR public.is_hdv_establishment_owner(establishment_id)
  );

-- 6. Notificar a PostgREST para recargar caché de esquema
NOTIFY pgrst, 'reload schema';
