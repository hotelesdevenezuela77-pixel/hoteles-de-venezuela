-- =============================================================================
-- MÓDULO LIGERO DE CORREO COMERCIAL SALIENTE + AUDITORÍA (HDV)
-- Tabla: public.email_outbound_logs (PostgreSQL + JSONB)
-- No destructivo | RLS estricto solo administradores | Integrado con security_audit_logs
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. TABLA LIGERA DE ENVÍOS SALIENTES: public.email_outbound_logs
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.email_outbound_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    folio text NULL,
    to_email text NOT NULL,
    from_email text NOT NULL,
    subject text NOT NULL,
    status text NOT NULL CHECK (status IN ('sent', 'failed')),
    payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    sent_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.email_outbound_logs IS
    'Registro ligero de correos comerciales puntuales enviados desde el panel administrativo HDV (sin buzón entrante ni adjuntos pesados).';

-- Índices para consulta y filtrado rápido en el panel administrativo
CREATE INDEX IF NOT EXISTS idx_email_outbound_sent_at
    ON public.email_outbound_logs (sent_at DESC);

CREATE INDEX IF NOT EXISTS idx_email_outbound_to_email
    ON public.email_outbound_logs (lower(to_email), sent_at DESC);

CREATE INDEX IF NOT EXISTS idx_email_outbound_status_sent_at
    ON public.email_outbound_logs (status, sent_at DESC);

CREATE INDEX IF NOT EXISTS idx_email_outbound_folio
    ON public.email_outbound_logs (folio, sent_at DESC)
    WHERE folio IS NOT NULL;

GRANT SELECT, INSERT ON public.email_outbound_logs TO authenticated;

-- -----------------------------------------------------------------------------
-- 2. POLÍTICAS RLS ESTRICTAS (SOLO ADMINISTRADORES AUTORIZADOS)
--    Sin políticas UPDATE ni DELETE para preservar integridad histórica.
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- 3. AUDITORÍA AUTOMÁTICA EN public.security_audit_logs (AISLADA Y NO BLOQUEANTE)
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
        nullif(trim(NEW.payload ->> 'sent_by_email'), ''),
        auth.jwt() ->> 'email',
        NEW.from_email
    );
    v_ip := nullif(trim(NEW.payload ->> 'ip_address'), '');
    v_geo := CASE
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
        auth.uid(),
        left(v_actor_email, 180),
        'SYSTEM',
        CASE WHEN NEW.status = 'failed' THEN 'WARNING' ELSE 'INFO' END,
        CASE WHEN NEW.status = 'sent' THEN 'COMMERCIAL_EMAIL_SENT' ELSE 'COMMERCIAL_EMAIL_FAILED' END,
        'email_outbound_logs',
        NEW.id::text,
        left(v_ip, 64),
        v_geo,
        jsonb_build_object(
            'folio', NEW.folio,
            'to_email', NEW.to_email,
            'from_email', NEW.from_email,
            'subject', NEW.subject,
            'status', NEW.status,
            'template_name', NEW.payload ->> 'template_name',
            'signature_included', coalesce((NEW.payload ->> 'signature_included')::boolean, false),
            'signature_id', NEW.payload ->> 'signature_id',
            'provider_message_id', NEW.payload ->> 'provider_message_id',
            'error', NEW.payload ->> 'error'
        )
    );

    RETURN NEW;
EXCEPTION WHEN OTHERS THEN
    -- Aislamiento: nunca bloquear el registro del envío si la tabla de auditoría no estuviera disponible
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_email_outbound_insert ON public.email_outbound_logs;
CREATE TRIGGER trg_audit_email_outbound_insert
    AFTER INSERT ON public.email_outbound_logs
    FOR EACH ROW
    EXECUTE FUNCTION public.audit_email_outbound_insert();

NOTIFY pgrst, 'reload schema';
