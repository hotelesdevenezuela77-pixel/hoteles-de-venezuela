-- =============================================================================
-- MIGRACIÓN SQL IDEMPOTENTE: Soporte de Borradores (status = 'draft') en
-- public.email_outbound_logs para /admin/correo-comercial (Hoteles de Venezuela)
-- Características:
--   - Aditiva y no destructiva (conserva intacto todo el historial sent/failed/queued)
--   - Agrega columnas `slug` y `updated_at`
--   - Amplía CHECK de status para incluir 'draft'
--   - Permite UPDATE y DELETE mediante RLS ÚNICAMENTE sobre filas con status = 'draft'
--     y SOLO para los dos correos administrativos autorizados (o service_role)
-- =============================================================================

ALTER TABLE public.email_outbound_logs
    ADD COLUMN IF NOT EXISTS slug text NULL,
    ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Actualizar restricción CHECK de status para soportar 'draft' además de 'sent', 'failed', 'queued'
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
    CHECK (status IN ('sent', 'failed', 'queued', 'draft'));

-- Actualizar trigger de normalización para soportar INSERT y UPDATE y refrescar updated_at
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
    NEW.updated_at := now();
    NEW.created_by := COALESCE(NEW.created_by, auth.uid());

    NEW.metadata := COALESCE(NEW.metadata, '{}'::jsonb);
    NEW.payload := COALESCE(NEW.payload, '{}'::jsonb);

    IF NEW.metadata = '{}'::jsonb AND NEW.payload <> '{}'::jsonb THEN
        NEW.metadata := NEW.payload;
    ELSIF NEW.payload = '{}'::jsonb AND NEW.metadata <> '{}'::jsonb THEN
        NEW.payload := NEW.metadata;
    END IF;

    NEW.slug := COALESCE(NULLIF(trim(NEW.slug), ''), NULLIF(trim(NEW.metadata ->> 'slug'), ''), NULLIF(trim(NEW.payload ->> 'slug'), ''));
    NEW.template_name := COALESCE(NEW.template_name, NULLIF(NEW.metadata ->> 'template_name', ''), NULLIF(NEW.payload ->> 'template_name', ''));
    NEW.body_text := COALESCE(NEW.body_text, NEW.metadata ->> 'body', NEW.payload ->> 'body');
    NEW.provider_message_id := COALESCE(NEW.provider_message_id, NULLIF(NEW.metadata ->> 'provider_message_id', ''), NULLIF(NEW.payload ->> 'provider_message_id', ''));
    NEW.error_message := COALESCE(NEW.error_message, NULLIF(NEW.metadata ->> 'error', ''), NULLIF(NEW.payload ->> 'error', ''));

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_email_outbound_log_fields ON public.email_outbound_logs;
CREATE TRIGGER trg_sync_email_outbound_log_fields
    BEFORE INSERT OR UPDATE ON public.email_outbound_logs
    FOR EACH ROW
    EXECUTE FUNCTION public.sync_email_outbound_log_fields();

-- Evitar ruido en auditoría forense cuando se guarda un borrador (mantener auditoría intacta en sent/failed/queued)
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
    IF lower(coalesce(NEW.status, '')) = 'draft' THEN
        RETURN NEW;
    END IF;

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
    RETURN NEW;
END;
$$;

-- Índice dedicado para borradores recientes
CREATE INDEX IF NOT EXISTS idx_email_outbound_drafts_updated
    ON public.email_outbound_logs (updated_at DESC)
    WHERE status = 'draft';

-- Permisos y políticas RLS estrictas: UPDATE y DELETE SOLO en borradores (status = 'draft')
-- Los correos enviados/fallidos/en cola permanecen estrictamente inmutables.
GRANT UPDATE, DELETE ON public.email_outbound_logs TO authenticated;

DROP POLICY IF EXISTS "email_outbound_admin_update_drafts" ON public.email_outbound_logs;
CREATE POLICY "email_outbound_admin_update_drafts"
    ON public.email_outbound_logs
    FOR UPDATE
    TO authenticated
    USING (
        status = 'draft'
        AND lower(trim(coalesce(auth.jwt() ->> 'email', ''))) IN (
            'hotelesdevenezuela77@gmail.com',
            'webmasterpro177@gmail.com'
        )
    )
    WITH CHECK (
        status = 'draft'
        AND lower(trim(coalesce(auth.jwt() ->> 'email', ''))) IN (
            'hotelesdevenezuela77@gmail.com',
            'webmasterpro177@gmail.com'
        )
    );

DROP POLICY IF EXISTS "email_outbound_admin_delete_drafts" ON public.email_outbound_logs;
CREATE POLICY "email_outbound_admin_delete_drafts"
    ON public.email_outbound_logs
    FOR DELETE
    TO authenticated
    USING (
        status = 'draft'
        AND lower(trim(coalesce(auth.jwt() ->> 'email', ''))) IN (
            'hotelesdevenezuela77@gmail.com',
            'webmasterpro177@gmail.com'
        )
    );

NOTIFY pgrst, 'reload schema';
