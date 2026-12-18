-- =============================================================================
-- MIGRACIÓN SQL IDEMPOTENTE: Sincronización de estados y RLS estricto para
-- public.email_outbound_logs (Hoteles de Venezuela — /admin/correo-comercial)
-- No destructiva: preserva el 100% de los registros históricos enviados.
-- =============================================================================

-- 1. Ampliar CHECK de status para unificar draft, queued, sent, delivered, failed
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
    CHECK (status IN ('draft', 'queued', 'sent', 'delivered', 'failed'));

-- 2. Asegurar índices de consulta rápida en el esquema canónico (13 columnas reales)
CREATE INDEX IF NOT EXISTS idx_email_outbound_created_at_desc
    ON public.email_outbound_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_email_outbound_recipient_lower
    ON public.email_outbound_logs (lower(recipient_email), created_at DESC);

CREATE INDEX IF NOT EXISTS idx_email_outbound_status_created
    ON public.email_outbound_logs (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_email_outbound_folio_created
    ON public.email_outbound_logs (folio, created_at DESC)
    WHERE folio IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_email_outbound_provider_msg_id
    ON public.email_outbound_logs (provider_message_id)
    WHERE provider_message_id IS NOT NULL;

-- 3. Permisos y RLS estricto para los dos correos administrativos autorizados + service_role
REVOKE ALL ON public.email_outbound_logs FROM anon;
REVOKE ALL ON public.email_outbound_logs FROM public;
GRANT SELECT, INSERT, DELETE ON public.email_outbound_logs TO authenticated;
GRANT ALL ON public.email_outbound_logs TO service_role;

ALTER TABLE public.email_outbound_logs ENABLE ROW LEVEL SECURITY;

-- Limpiar cualquier política heredada restrictiva o contradictoria sobre public.email_outbound_logs
DO $$
DECLARE
    v_pol record;
BEGIN
    FOR v_pol IN
        SELECT policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'email_outbound_logs'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.email_outbound_logs', v_pol.policyname);
    END LOOP;
END $$;

CREATE POLICY "email_outbound_admin_select"
    ON public.email_outbound_logs
    FOR SELECT
    TO authenticated
    USING (
        lower(trim(coalesce(auth.jwt() ->> 'email', ''))) IN (
            'hotelesdevenezuela77@gmail.com',
            'webmasterpro177@gmail.com'
        )
    );

CREATE POLICY "email_outbound_admin_insert"
    ON public.email_outbound_logs
    FOR INSERT
    TO authenticated
    WITH CHECK (
        lower(trim(coalesce(auth.jwt() ->> 'email', ''))) IN (
            'hotelesdevenezuela77@gmail.com',
            'webmasterpro177@gmail.com'
        )
    );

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

CREATE POLICY "email_outbound_service_role_all"
    ON public.email_outbound_logs
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

NOTIFY pgrst, 'reload schema';
