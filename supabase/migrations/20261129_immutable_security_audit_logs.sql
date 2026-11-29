-- =============================================================================
-- MIGRACIÓN DE SEGURIDAD INMUTABLE & AUDITORÍA MULTI-DOMINIO (HDV + SAAS)
-- Cero impacto en RLS operativo | Triggers con aislamiento EXCEPTION WHEN OTHERS
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. TABLA DE AUDITORÍA INMUTABLE: public.security_audit_logs
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.security_audit_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Compatible con public.establishments(id) que es BIGINT/INTEGER (ej. 2 = Aparto Posada del Mar)
    tenant_id bigint NULL,
    tenant_slug text NULL,
    source_domain text NOT NULL DEFAULT 'hotelesdevenezuela.com',
    actor_id uuid NULL,
    actor_email text NULL,
    event_category text NOT NULL CHECK (
        event_category IN ('AUTH', 'FINANCE_CHANGE', 'RATE_UPDATE', 'CONTACT_CHANGE', 'SECURITY_ALERT', 'SYSTEM')
    ),
    severity text NOT NULL DEFAULT 'INFO' CHECK (
        severity IN ('INFO', 'WARNING', 'CRITICAL')
    ),
    action text NOT NULL,
    table_name text NULL,
    record_id text NULL,
    ip_address text NULL,
    geo_data jsonb NOT NULL DEFAULT '{}'::jsonb,
    changes jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Índices compuestos de alto rendimiento para consultas por cliente, dominio y severidad
CREATE INDEX IF NOT EXISTS idx_sec_audit_tenant_created
    ON public.security_audit_logs (tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_sec_audit_domain_created
    ON public.security_audit_logs (source_domain, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_sec_audit_severity_created
    ON public.security_audit_logs (severity, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_sec_audit_category_created
    ON public.security_audit_logs (event_category, created_at DESC);

-- -----------------------------------------------------------------------------
-- 2. RLS EXCLUSIVO E INMUTABLE EN public.security_audit_logs
--    (Prohibido UPDATE y DELETE para cualquier rol; INSERT restringido)
-- -----------------------------------------------------------------------------
ALTER TABLE public.security_audit_logs ENABLE ROW LEVEL SECURITY;

-- Política INSERT endurecida:
-- 1) En el servidor de Cloudflare Pages (/api/audit-log) se usa SUPABASE_SERVICE_ROLE_KEY (bypassa RLS del lado del servidor).
-- 2) Los triggers SQL y la función RPC controlada usan SECURITY DEFINER.
-- 3) Para inserciones directas desde sesión autenticada, exige usuario autenticado y correspondencia de actor_id/email.
DROP POLICY IF EXISTS "sec_audit_insert_policy" ON public.security_audit_logs;
CREATE POLICY "sec_audit_insert_policy"
    ON public.security_audit_logs
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() IS NOT NULL
        AND (actor_id IS NULL OR actor_id = auth.uid())
        AND (
            actor_email IS NULL
            OR lower(trim(actor_email)) = lower(coalesce(auth.jwt() ->> 'email', ''))
        )
    );

-- Política SELECT:
-- 1) SuperAdmin / Gerencia General HDV ve todos los registros.
-- 2) Cada propietario SaaS ve únicamente los logs donde tenant_id pertenece a su establecimiento.
DROP POLICY IF EXISTS "sec_audit_select_policy" ON public.security_audit_logs;
CREATE POLICY "sec_audit_select_policy"
    ON public.security_audit_logs
    FOR SELECT
    USING (
        lower(coalesce(auth.jwt() ->> 'email', '')) IN ('hotelesdevenezuela77@gmail.com', 'webmasterpro177@gmail.com', 'admin@hotelesdevenezuela.com')
        OR EXISTS (
            SELECT 1 FROM public.user_profiles up
            WHERE up.user_id = auth.uid() AND up.role IN ('admin', 'superadmin')
        )
        OR EXISTS (
            SELECT 1 FROM public.establishments e
            WHERE e.id = security_audit_logs.tenant_id
              AND e.owner_user_id = auth.uid()
        )
        OR (actor_id IS NOT NULL AND actor_id = auth.uid())
    );

-- Trigger de Inmutabilidad Absoluta (sin UPDATE ni DELETE para ningún rol)
CREATE OR REPLACE FUNCTION public.prevent_security_audit_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'INMUTABILIDAD HDV: Los registros de security_audit_logs son inmutables y no pueden ser modificados ni eliminados.';
END;
$$;

DROP TRIGGER IF EXISTS trg_immutable_security_audit_logs ON public.security_audit_logs;
CREATE TRIGGER trg_immutable_security_audit_logs
    BEFORE UPDATE OR DELETE ON public.security_audit_logs
    FOR EACH ROW
    EXECUTE FUNCTION public.prevent_security_audit_mutation();

-- Función RPC controlada (SECURITY DEFINER) con validación estricta de parámetros
-- para inserción segura desde el Edge o eventos pre-autenticación (ej. LOGIN_FAILED)
CREATE OR REPLACE FUNCTION public.log_security_event_rpc(
    p_tenant_id bigint DEFAULT NULL,
    p_tenant_slug text DEFAULT NULL,
    p_source_domain text DEFAULT 'hotelesdevenezuela.com',
    p_actor_id uuid DEFAULT NULL,
    p_actor_email text DEFAULT NULL,
    p_event_category text DEFAULT 'SYSTEM',
    p_severity text DEFAULT 'INFO',
    p_action text DEFAULT 'SYSTEM_EVENT',
    p_table_name text DEFAULT NULL,
    p_record_id text DEFAULT NULL,
    p_ip_address text DEFAULT NULL,
    p_geo_data jsonb DEFAULT '{}'::jsonb,
    p_changes jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_new_id uuid;
    v_cat text := CASE
        WHEN p_event_category IN ('AUTH', 'FINANCE_CHANGE', 'RATE_UPDATE', 'CONTACT_CHANGE', 'SECURITY_ALERT', 'SYSTEM')
            THEN p_event_category
        ELSE 'SYSTEM'
    END;
    v_sev text := CASE
        WHEN p_severity IN ('INFO', 'WARNING', 'CRITICAL')
            THEN p_severity
        ELSE 'INFO'
    END;
BEGIN
    INSERT INTO public.security_audit_logs (
        tenant_id, tenant_slug, source_domain, actor_id, actor_email,
        event_category, severity, action, table_name, record_id,
        ip_address, geo_data, changes
    ) VALUES (
        p_tenant_id,
        left(coalesce(p_tenant_slug, ''), 120),
        left(coalesce(nullif(trim(p_source_domain), ''), 'hotelesdevenezuela.com'), 180),
        coalesce(p_actor_id, auth.uid()),
        left(coalesce(p_actor_email, auth.jwt() ->> 'email', 'anonimo@hotelesdevenezuela.com'), 180),
        v_cat,
        v_sev,
        left(coalesce(nullif(trim(p_action), ''), 'SYSTEM_EVENT'), 120),
        left(p_table_name, 120),
        left(p_record_id, 120),
        left(p_ip_address, 64),
        coalesce(p_geo_data, '{}'::jsonb),
        coalesce(p_changes, '{}'::jsonb)
    )
    RETURNING id INTO v_new_id;

    RETURN v_new_id;
EXCEPTION WHEN OTHERS THEN
    RETURN NULL;
END;
$$;

-- -----------------------------------------------------------------------------
-- 3. TABLA AUXILIAR DE CONTENCIÓN Y BLOQUEO QUIRÚRGICO POR TENANT
--    (No altera el RLS de establishments ni interrumpe reservas públicas)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tenant_security_controls (
    tenant_id bigint PRIMARY KEY,
    tenant_slug text NOT NULL,
    source_domain text NOT NULL,
    security_lock boolean NOT NULL DEFAULT false,
    whatsapp_suspended boolean NOT NULL DEFAULT false,
    phone_suspended boolean NOT NULL DEFAULT false,
    bank_edit_locked boolean NOT NULL DEFAULT false,
    suspended_reason text NULL,
    trusted_country_code text NOT NULL DEFAULT 'VE',
    last_verified_ip text NULL,
    last_verified_location text NULL,
    updated_by_email text NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tenant_security_controls ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tenant_sec_ctrl_select_public" ON public.tenant_security_controls;
CREATE POLICY "tenant_sec_ctrl_select_public"
    ON public.tenant_security_controls
    FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "tenant_sec_ctrl_write_owner_admin" ON public.tenant_security_controls;
CREATE POLICY "tenant_sec_ctrl_write_owner_admin"
    ON public.tenant_security_controls
    FOR ALL
    TO authenticated
    USING (
        lower(coalesce(auth.jwt() ->> 'email', '')) IN ('hotelesdevenezuela77@gmail.com', 'webmasterpro177@gmail.com', 'admin@hotelesdevenezuela.com')
        OR EXISTS (
            SELECT 1 FROM public.user_profiles up
            WHERE up.user_id = auth.uid() AND up.role IN ('admin', 'superadmin')
        )
        OR EXISTS (
            SELECT 1 FROM public.establishments e
            WHERE e.id = tenant_security_controls.tenant_id
              AND e.owner_user_id = auth.uid()
        )
    )
    WITH CHECK (
        lower(coalesce(auth.jwt() ->> 'email', '')) IN ('hotelesdevenezuela77@gmail.com', 'webmasterpro177@gmail.com', 'admin@hotelesdevenezuela.com')
        OR EXISTS (
            SELECT 1 FROM public.user_profiles up
            WHERE up.user_id = auth.uid() AND up.role IN ('admin', 'superadmin')
        )
        OR EXISTS (
            SELECT 1 FROM public.establishments e
            WHERE e.id = tenant_security_controls.tenant_id
              AND e.owner_user_id = auth.uid()
        )
    );

-- Semilla oficial para Aparto Posada del Mar (id = 2) con canal WhatsApp 04144815321
-- en pausa preventiva hasta verificación y recuperación de línea:
INSERT INTO public.tenant_security_controls (
    tenant_id, tenant_slug, source_domain, security_lock,
    whatsapp_suspended, phone_suspended, bank_edit_locked,
    suspended_reason, trusted_country_code
) VALUES (
    2,
    'aparto-posada-del-mar',
    'apartoposadadelmar.net',
    false,
    true,
    true,
    false,
    'Contacto por WhatsApp temporalmente en pausa preventiva. Estará activo nuevamente tras la recuperación y verificación oficial de la línea.',
    'VE'
) ON CONFLICT (tenant_id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 4. TRIGGERS AFTER UPDATE (SECURITY DEFINER + EXCEPTION WHEN OTHERS)
--    EN TABLAS CRÍTICAS REALES: establishments, rooms, site_settings, user_profiles
-- -----------------------------------------------------------------------------

-- 4.1 Trigger en public.establishments (WhatsApp, teléfono, email, website/dominio, titularidad)
CREATE OR REPLACE FUNCTION public.fn_audit_establishments_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_before jsonb := '{}'::jsonb;
    v_after  jsonb := '{}'::jsonb;
    v_cat    text  := 'SYSTEM';
    v_sev    text  := 'INFO';
    v_action text  := 'ESTABLISHMENT_UPDATED';
    v_domain text  := 'hotelesdevenezuela.com';
    v_uid    uuid  := NULL;
    v_email  text  := NULL;
BEGIN
    BEGIN
        v_uid := auth.uid();
        v_email := coalesce(auth.jwt() ->> 'email', current_setting('request.jwt.claim.email', true), 'sistema@hotelesdevenezuela.com');

        IF NEW.website IS NOT NULL AND length(trim(NEW.website)) > 0 THEN
            v_domain := regexp_replace(regexp_replace(lower(trim(NEW.website)), '^https?://', ''), '/.*$', '');
        ELSIF NEW.slug = 'aparto-posada-del-mar' OR NEW.id = 2 THEN
            v_domain := 'apartoposadadelmar.net';
        END IF;

        IF OLD.whatsapp IS DISTINCT FROM NEW.whatsapp THEN
            v_before := v_before || jsonb_build_object('whatsapp', OLD.whatsapp);
            v_after  := v_after  || jsonb_build_object('whatsapp', NEW.whatsapp);
            v_cat    := 'CONTACT_CHANGE';
            v_sev    := 'CRITICAL';
            v_action := 'WHATSAPP_MODIFIED';
        END IF;

        IF OLD.phone IS DISTINCT FROM NEW.phone THEN
            v_before := v_before || jsonb_build_object('phone', OLD.phone);
            v_after  := v_after  || jsonb_build_object('phone', NEW.phone);
            v_cat    := 'CONTACT_CHANGE';
            v_sev    := CASE WHEN v_sev = 'CRITICAL' THEN 'CRITICAL' ELSE 'WARNING' END;
            IF v_action = 'ESTABLISHMENT_UPDATED' THEN v_action := 'PHONE_MODIFIED'; END IF;
        END IF;

        IF OLD.email IS DISTINCT FROM NEW.email THEN
            v_before := v_before || jsonb_build_object('email', OLD.email);
            v_after  := v_after  || jsonb_build_object('email', NEW.email);
            v_cat    := 'CONTACT_CHANGE';
            v_sev    := 'CRITICAL';
            v_action := 'CONTACT_EMAIL_MODIFIED';
        END IF;

        IF OLD.owner_user_id IS DISTINCT FROM NEW.owner_user_id THEN
            v_before := v_before || jsonb_build_object('owner_user_id', OLD.owner_user_id);
            v_after  := v_after  || jsonb_build_object('owner_user_id', NEW.owner_user_id);
            v_cat    := 'AUTH';
            v_sev    := 'CRITICAL';
            v_action := 'OWNERSHIP_TRANSFERRED';
        END IF;

        IF OLD.website IS DISTINCT FROM NEW.website THEN
            v_before := v_before || jsonb_build_object('website', OLD.website);
            v_after  := v_after  || jsonb_build_object('website', NEW.website);
            v_cat    := 'SECURITY_ALERT';
            v_sev    := 'WARNING';
            IF v_action = 'ESTABLISHMENT_UPDATED' THEN v_action := 'DOMAIN_WEBSITE_MODIFIED'; END IF;
        END IF;

        IF v_before <> '{}'::jsonb THEN
            INSERT INTO public.security_audit_logs (
                tenant_id, tenant_slug, source_domain, actor_id, actor_email,
                event_category, severity, action, table_name, record_id, changes
            ) VALUES (
                NEW.id, NEW.slug, v_domain, v_uid, v_email,
                v_cat, v_sev, v_action, 'establishments', NEW.id::text,
                jsonb_build_object('before', v_before, 'after', v_after)
            );
        END IF;
    EXCEPTION WHEN OTHERS THEN
        NULL;
    END;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_establishments_changes ON public.establishments;
CREATE TRIGGER trg_audit_establishments_changes
    AFTER UPDATE ON public.establishments
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_audit_establishments_changes();

-- 4.2 Trigger en public.rooms (Tarifas price_per_night y disponibilidad is_active)
CREATE OR REPLACE FUNCTION public.fn_audit_rooms_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_before jsonb := '{}'::jsonb;
    v_after  jsonb := '{}'::jsonb;
    v_slug   text  := NULL;
    v_domain text  := 'hotelesdevenezuela.com';
    v_uid    uuid  := NULL;
    v_email  text  := NULL;
    v_sev    text  := 'INFO';
    v_action text  := 'ROOM_RATE_UPDATED';
BEGIN
    BEGIN
        v_uid := auth.uid();
        v_email := coalesce(auth.jwt() ->> 'email', current_setting('request.jwt.claim.email', true), 'sistema@hotelesdevenezuela.com');

        IF OLD.price_per_night IS DISTINCT FROM NEW.price_per_night THEN
            v_before := v_before || jsonb_build_object('price_per_night', OLD.price_per_night, 'room_name', OLD.name);
            v_after  := v_after  || jsonb_build_object('price_per_night', NEW.price_per_night, 'room_name', NEW.name);
            v_sev    := 'WARNING';
            v_action := 'ROOM_RATE_UPDATED';
        END IF;

        IF OLD.is_active IS DISTINCT FROM NEW.is_active THEN
            v_before := v_before || jsonb_build_object('is_active', OLD.is_active, 'room_name', OLD.name);
            v_after  := v_after  || jsonb_build_object('is_active', NEW.is_active, 'room_name', NEW.name);
            IF v_action = 'ROOM_RATE_UPDATED' AND OLD.price_per_night IS NOT DISTINCT FROM NEW.price_per_night THEN
                v_action := 'ROOM_AVAILABILITY_TOGGLED';
            END IF;
        END IF;

        IF v_before <> '{}'::jsonb THEN
            SELECT slug,
                   CASE
                     WHEN website IS NOT NULL AND length(trim(website)) > 0
                       THEN regexp_replace(regexp_replace(lower(trim(website)), '^https?://', ''), '/.*$', '')
                     WHEN slug = 'aparto-posada-del-mar' OR id = 2
                       THEN 'apartoposadadelmar.net'
                     ELSE 'hotelesdevenezuela.com'
                   END
              INTO v_slug, v_domain
              FROM public.establishments
             WHERE id = NEW.establishment_id;

            INSERT INTO public.security_audit_logs (
                tenant_id, tenant_slug, source_domain, actor_id, actor_email,
                event_category, severity, action, table_name, record_id, changes
            ) VALUES (
                NEW.establishment_id, v_slug, coalesce(v_domain, 'hotelesdevenezuela.com'), v_uid, v_email,
                'RATE_UPDATE', v_sev, v_action, 'rooms', NEW.id::text,
                jsonb_build_object('before', v_before, 'after', v_after)
            );
        END IF;
    EXCEPTION WHEN OTHERS THEN
        NULL;
    END;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_rooms_changes ON public.rooms;
CREATE TRIGGER trg_audit_rooms_changes
    AFTER UPDATE ON public.rooms
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_audit_rooms_changes();

-- 4.3 Trigger en public.site_settings (Cuentas bancarias Zelle, Pago Móvil, Binance, teléfonos)
CREATE OR REPLACE FUNCTION public.fn_audit_site_settings_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid    uuid := NULL;
    v_email  text := NULL;
    v_cat    text := 'SYSTEM';
    v_sev    text := 'WARNING';
    v_action text := 'SITE_SETTING_MODIFIED';
BEGIN
    BEGIN
        IF OLD.setting_value IS DISTINCT FROM NEW.setting_value THEN
            v_uid := auth.uid();
            v_email := coalesce(auth.jwt() ->> 'email', current_setting('request.jwt.claim.email', true), 'sistema@hotelesdevenezuela.com');

            IF NEW.setting_key ILIKE '%payment%' OR NEW.setting_key ILIKE '%zelle%' OR NEW.setting_key ILIKE '%bank%' OR NEW.setting_key ILIKE '%pago_movil%' OR NEW.setting_key ILIKE '%usdt%' THEN
                v_cat    := 'FINANCE_CHANGE';
                v_sev    := 'CRITICAL';
                v_action := 'BANK_OR_PAYMENT_ACCOUNT_MODIFIED';
            ELSIF NEW.setting_key ILIKE '%whatsapp%' OR NEW.setting_key ILIKE '%phone%' THEN
                v_cat    := 'CONTACT_CHANGE';
                v_sev    := 'CRITICAL';
                v_action := 'GLOBAL_CONTACT_CHANNEL_MODIFIED';
            END IF;

            INSERT INTO public.security_audit_logs (
                tenant_id, tenant_slug, source_domain, actor_id, actor_email,
                event_category, severity, action, table_name, record_id, changes
            ) VALUES (
                NULL, 'hoteles-de-venezuela', 'hotelesdevenezuela.com', v_uid, v_email,
                v_cat, v_sev, v_action, 'site_settings', NEW.setting_key,
                jsonb_build_object(
                    'before', jsonb_build_object(NEW.setting_key, OLD.setting_value),
                    'after',  jsonb_build_object(NEW.setting_key, NEW.setting_value)
                )
            );
        END IF;
    EXCEPTION WHEN OTHERS THEN
        NULL;
    END;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_site_settings_changes ON public.site_settings;
CREATE TRIGGER trg_audit_site_settings_changes
    AFTER UPDATE ON public.site_settings
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_audit_site_settings_changes();

-- 4.4 Trigger en public.user_profiles (Roles administrativos y teléfono de perfil)
CREATE OR REPLACE FUNCTION public.fn_audit_user_profiles_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_before jsonb := '{}'::jsonb;
    v_after  jsonb := '{}'::jsonb;
    v_uid    uuid  := NULL;
    v_email  text  := NULL;
BEGIN
    BEGIN
        v_uid := auth.uid();
        v_email := coalesce(auth.jwt() ->> 'email', NEW.email, 'sistema@hotelesdevenezuela.com');

        IF OLD.role IS DISTINCT FROM NEW.role THEN
            v_before := v_before || jsonb_build_object('role', OLD.role);
            v_after  := v_after  || jsonb_build_object('role', NEW.role);
        END IF;

        IF OLD.phone IS DISTINCT FROM NEW.phone THEN
            v_before := v_before || jsonb_build_object('phone', OLD.phone);
            v_after  := v_after  || jsonb_build_object('phone', NEW.phone);
        END IF;

        IF v_before <> '{}'::jsonb THEN
            INSERT INTO public.security_audit_logs (
                tenant_id, tenant_slug, source_domain, actor_id, actor_email,
                event_category, severity, action, table_name, record_id, changes
            ) VALUES (
                NULL, NULL, 'hotelesdevenezuela.com', v_uid, v_email,
                'AUTH', 'CRITICAL', 'USER_ROLE_OR_PROFILE_SECURITY_CHANGED', 'user_profiles', NEW.user_id::text,
                jsonb_build_object('before', v_before, 'after', v_after)
            );
        END IF;
    EXCEPTION WHEN OTHERS THEN
        NULL;
    END;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_user_profiles_changes ON public.user_profiles;
CREATE TRIGGER trg_audit_user_profiles_changes
    AFTER UPDATE ON public.user_profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_audit_user_profiles_changes();
