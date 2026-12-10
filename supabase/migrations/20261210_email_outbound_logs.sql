-- =============================================================================
-- MIGRACIÓN SQL SUPABASE (POSTGRESQL): public.email_outbound_logs
-- Módulo: /admin/correo-comercial ("Historial de Correos Enviados") — HDV
-- Características:
--   - Idempotente y no destructiva (segura en BD nueva o con esquema previo)
--   - Arquitectura híbrida relacional + JSONB (metadata / payload)
--   - RLS estricto: solo administradores autenticados y service_role (sin acceso anon)
--   - Índices optimizados para historial, búsqueda por destinatario, folio y estado
--   - Trigger de auditoría forense no bloqueante + refresco de caché PostgREST
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. CREACIÓN IDEMPOTENTE DE LA TABLA public.email_outbound_logs
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.email_outbound_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_email text NOT NULL,
    sender_email text NOT NULL,
    subject text NOT NULL,
    folio text NULL,
    template_name text NULL,
    body_text text NULL,
    status text NOT NULL DEFAULT 'sent',
    provider_message_id text NULL,
    error_message text NULL,
    metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    -- Columnas de compatibilidad retroactiva (sincronizadas automáticamente)
    to_email text NULL,
    from_email text NULL,
    payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    sent_at timestamptz NOT NULL DEFAULT now()
);

-- Asegurar columnas en caso de que existiera una versión previa de la tabla
ALTER TABLE public.email_outbound_logs
    ADD COLUMN IF NOT EXISTS recipient_email text,
    ADD COLUMN IF NOT EXISTS sender_email text,
    ADD COLUMN IF NOT EXISTS subject text,
    ADD COLUMN IF NOT EXISTS folio text,
    ADD COLUMN IF NOT EXISTS template_name text,
    ADD COLUMN IF NOT EXISTS body_text text,
    ADD COLUMN IF NOT EXISTS status text DEFAULT 'sent',
    ADD COLUMN IF NOT EXISTS provider_message_id text,
    ADD COLUMN IF NOT EXISTS error_message text,
    ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now(),
    ADD COLUMN IF NOT EXISTS to_email text,
    ADD COLUMN IF NOT EXISTS from_email text,
    ADD COLUMN IF NOT EXISTS payload jsonb DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS sent_at timestamptz DEFAULT now();

-- Relleno seguro de columnas nuevas si existieran registros históricos previos
UPDATE public.email_outbound_logs
SET
    recipient_email = COALESCE(NULLIF(recipient_email, ''), to_email, ''),
    sender_email = COALESCE(NULLIF(sender_email, ''), from_email, 'ventas@hotelesdevenezuela.com'),
    template_name = COALESCE(template_name, payload ->> 'template_name'),
    body_text = COALESCE(body_text, payload ->> 'body'),
    provider_message_id = COALESCE(provider_message_id, payload ->> 'provider_message_id'),
    error_message = COALESCE(error_message, payload ->> 'error'),
    metadata = CASE
        WHEN metadata IS NULL OR metadata = '{}'::jsonb THEN COALESCE(payload, '{}'::jsonb)
        ELSE metadata
    END,
    created_at = COALESCE(created_at, sent_at, now()),
    to_email = COALESCE(NULLIF(to_email, ''), recipient_email),
    from_email = COALESCE(NULLIF(from_email, ''), sender_email),
    payload = CASE
        WHEN payload IS NULL OR payload = '{}'::jsonb THEN COALESCE(metadata, '{}'::jsonb)
        ELSE payload
    END,
    sent_at = COALESCE(sent_at, created_at, now())
WHERE recipient_email IS NULL
   OR sender_email IS NULL
   OR created_at IS NULL
   OR to_email IS NULL
   OR from_email IS NULL
   OR metadata IS NULL
   OR payload IS NULL;

-- Asegurar NOT NULL y defaults en columnas principales
ALTER TABLE public.email_outbound_logs
    ALTER COLUMN recipient_email SET NOT NULL,
    ALTER COLUMN sender_email SET NOT NULL,
    ALTER COLUMN subject SET NOT NULL,
    ALTER COLUMN status SET DEFAULT 'sent',
    ALTER COLUMN status SET NOT NULL,
    ALTER COLUMN metadata SET DEFAULT '{}'::jsonb,
    ALTER COLUMN metadata SET NOT NULL,
    ALTER COLUMN created_at SET DEFAULT now(),
    ALTER COLUMN created_at SET NOT NULL,
    ALTER COLUMN payload SET DEFAULT '{}'::jsonb,
    ALTER COLUMN sent_at SET DEFAULT now();

-- Actualizar restricción CHECK de status para soportar 'sent', 'failed' y 'queued'
DO $$
DECLARE
    v_constraint record;
BEGIN
    FOR v_constraint IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'public.email_outbound_logs'::regclass
          AND contype = 'c'
          AND pg_get_constraintdef(oid) ILIKE '%status%'
    LOOP
        EXECUTE format('ALTER TABLE public.email_outbound_logs DROP CONSTRAINT IF EXISTS %I', v_constraint.conname);
    END LOOP;
END $$;

ALTER TABLE public.email_outbound_logs
    ADD CONSTRAINT email_outbound_logs_status_check
    CHECK (status IN ('sent', 'failed', 'queued'));

COMMENT ON TABLE public.email_outbound_logs IS
    'Historial auditable de correos comerciales salientes enviados desde /admin/correo-comercial (Hoteles de Venezuela).';

-- -----------------------------------------------------------------------------
-- 2. TRIGGER DE NORMALIZACIÓN BEFORE INSERT (COMPATIBILIDAD NUEVO <-> LEGACY)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sync_email_outbound_log_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    NEW.recipient_email := COALESCE(NULLIF(trim(NEW.recipient_email), ''), NULLIF(trim(NEW.to_email), ''), '');
    NEW.sender_email := COALESCE(NULLIF(trim(NEW.sender_email), ''), NULLIF(trim(NEW.from_email), ''), 'ventas@hotelesdevenezuela.com');
    NEW.to_email := COALESCE(NULLIF(trim(NEW.to_email), ''), NEW.recipient_email);
    NEW.from_email := COALESCE(NULLIF(trim(NEW.from_email), ''), NEW.sender_email);

    NEW.status := COALESCE(NULLIF(lower(trim(NEW.status)), ''), 'sent');
    NEW.created_at := COALESCE(NEW.created_at, NEW.sent_at, now());
    NEW.sent_at := COALESCE(NEW.sent_at, NEW.created_at, now());
    NEW.created_by := COALESCE(NEW.created_by, auth.uid());

    NEW.metadata := COALESCE(NEW.metadata, '{}'::jsonb);
    NEW.payload := COALESCE(NEW.payload, '{}'::jsonb);

    IF NEW.metadata = '{}'::jsonb AND NEW.payload <> '{}'::jsonb THEN
        NEW.metadata := NEW.payload;
    ELSIF NEW.payload = '{}'::jsonb AND NEW.metadata <> '{}'::jsonb THEN
        NEW.payload := NEW.metadata;
    END IF;

    NEW.template_name := COALESCE(NEW.template_name, NULLIF(NEW.metadata ->> 'template_name', ''), NULLIF(NEW.payload ->> 'template_name', ''));
    NEW.body_text := COALESCE(NEW.body_text, NEW.metadata ->> 'body', NEW.payload ->> 'body');
    NEW.provider_message_id := COALESCE(NEW.provider_message_id, NULLIF(NEW.metadata ->> 'provider_message_id', ''), NULLIF(NEW.payload ->> 'provider_message_id', ''));
    NEW.error_message := COALESCE(NEW.error_message, NULLIF(NEW.metadata ->> 'error', ''), NULLIF(NEW.payload ->> 'error', ''));

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_email_outbound_log_fields ON public.email_outbound_logs;
CREATE TRIGGER trg_sync_email_outbound_log_fields
    BEFORE INSERT ON public.email_outbound_logs
    FOR EACH ROW
    EXECUTE FUNCTION public.sync_email_outbound_log_fields();

-- -----------------------------------------------------------------------------
-- 3. ÍNDICES DE CONSULTA Y FILTRADO RÁPIDO EN EL HISTORIAL
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_email_outbound_created_at_desc
    ON public.email_outbound_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_email_outbound_recipient_email
    ON public.email_outbound_logs (lower(recipient_email), created_at DESC);

CREATE INDEX IF NOT EXISTS idx_email_outbound_folio_created_at
    ON public.email_outbound_logs (folio, created_at DESC)
    WHERE folio IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_email_outbound_status_created_at
    ON public.email_outbound_logs (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_email_outbound_metadata_gin
    ON public.email_outbound_logs USING gin (metadata);

-- -----------------------------------------------------------------------------
-- 4. PERMISOS Y ROW LEVEL SECURITY (RLS) ESTRICTO (SIN ACCESO A anon)
-- -----------------------------------------------------------------------------
REVOKE ALL ON public.email_outbound_logs FROM anon;
REVOKE ALL ON public.email_outbound_logs FROM public;
GRANT SELECT, INSERT ON public.email_outbound_logs TO authenticated;
GRANT ALL ON public.email_outbound_logs TO service_role;

ALTER TABLE public.email_outbound_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "email_outbound_admin_select" ON public.email_outbound_logs;
CREATE POLICY "email_outbound_admin_select"
    ON public.email_outbound_logs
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

DROP POLICY IF EXISTS "email_outbound_admin_insert" ON public.email_outbound_logs;
CREATE POLICY "email_outbound_admin_insert"
    ON public.email_outbound_logs
    FOR INSERT
    TO authenticated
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

DROP POLICY IF EXISTS "email_outbound_service_role_all" ON public.email_outbound_logs;
CREATE POLICY "email_outbound_service_role_all"
    ON public.email_outbound_logs
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- -----------------------------------------------------------------------------
-- 5. AUDITORÍA FORENSE EN public.security_audit_logs (AISLADA Y NO BLOQUEANTE)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.audit_email_outbound_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_actor_email text;
    v_ip text;
    v_geo jsonb;
BEGIN
    v_actor_email := coalesce(
        nullif(trim(NEW.metadata ->> 'sent_by_email'), ''),
        nullif(trim(NEW.payload ->> 'sent_by_email'), ''),
        auth.jwt() ->> 'email',
        NEW.sender_email
    );
    v_ip := coalesce(
        nullif(trim(NEW.metadata ->> 'ip_address'), ''),
        nullif(trim(NEW.payload ->> 'ip_address'), '')
    );
    v_geo := CASE
        WHEN jsonb_typeof(NEW.metadata -> 'geo_data') = 'object' THEN NEW.metadata -> 'geo_data'
        WHEN jsonb_typeof(NEW.payload -> 'geo_data') = 'object' THEN NEW.payload -> 'geo_data'
        ELSE '{}'::jsonb
    END;

    INSERT INTO public.security_audit_logs (
        tenant_id,
        tenant_slug,
        source_domain,
        actor_id,
        actor_email,
        event_category,
        severity,
        action,
        table_name,
        record_id,
        ip_address,
        geo_data,
        changes
    ) VALUES (
        NULL,
        NULL,
        'hotelesdevenezuela.com',
        coalesce(NEW.created_by, auth.uid()),
        left(v_actor_email, 180),
        'SYSTEM',
        CASE WHEN NEW.status = 'failed' THEN 'WARNING' ELSE 'INFO' END,
        CASE
            WHEN NEW.status = 'sent' THEN 'COMMERCIAL_EMAIL_SENT'
            WHEN NEW.status = 'queued' THEN 'COMMERCIAL_EMAIL_QUEUED'
            ELSE 'COMMERCIAL_EMAIL_FAILED'
        END,
        'email_outbound_logs',
        NEW.id::text,
        left(v_ip, 64),
        v_geo,
        jsonb_build_object(
            'folio', NEW.folio,
            'recipient_email', NEW.recipient_email,
            'sender_email', NEW.sender_email,
            'subject', NEW.subject,
            'status', NEW.status,
            'template_name', NEW.template_name,
            'provider_message_id', NEW.provider_message_id,
            'error_message', NEW.error_message
        )
    );

    RETURN NEW;
EXCEPTION WHEN OTHERS THEN
    -- Aislamiento: nunca bloquear el registro del envío si security_audit_logs no existiera
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_email_outbound_insert ON public.email_outbound_logs;
CREATE TRIGGER trg_audit_email_outbound_insert
    AFTER INSERT ON public.email_outbound_logs
    FOR EACH ROW
    EXECUTE FUNCTION public.audit_email_outbound_insert();

-- -----------------------------------------------------------------------------
-- 6. REFRESCAR SCHEMA CACHE DE POSTGREST
-- -----------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';
