-- =============================================================================
-- MIGRACIÓN SQL IDEMPOTENTE: MÓDULO DE CONTRATOS COMERCIALES (/admin/contratos)
-- Hoteles de Venezuela LLC & Webmasterpro Entertainment Corporation, C.A.
-- Tablas:
--   1. public.contract_templates (plantillas maestras versionadas 2026–2027)
--   2. public.issued_contracts   (contratos emitidos con snapshot, versión y trazabilidad)
-- Seguridad estricta:
--   ÚNICAMENTE hotelesdevenezuela77@gmail.com y webmasterpro177@gmail.com
--   (o service_role) pueden editar plantillas maestras, modificar cláusulas de
--   contratos emitidos o eliminar registros.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Función auxiliar estricta de autorización para edición de contratos/plantillas
CREATE OR REPLACE FUNCTION public.is_hdv_contract_editor()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    auth.role() = 'service_role'
    OR lower(trim(coalesce(auth.jwt() ->> 'email', ''))) IN (
      'hotelesdevenezuela77@gmail.com',
      'webmasterpro177@gmail.com'
    );
$$;

-- 2. Tabla de Plantillas Maestras de Contratos
CREATE TABLE IF NOT EXISTS public.contract_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'alianza_top50',
  public_route text NOT NULL DEFAULT '/contrato-alianzas',
  effective_period text NOT NULL DEFAULT '2026–2027',
  summary text NOT NULL DEFAULT '',
  clauses_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  default_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  version integer NOT NULL DEFAULT 1,
  is_active boolean NOT NULL DEFAULT true,
  updated_by_email text NOT NULL DEFAULT 'hotelesdevenezuela77@gmail.com',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contract_templates_slug ON public.contract_templates (slug);
CREATE INDEX IF NOT EXISTS idx_contract_templates_category ON public.contract_templates (category);

-- 3. Tabla de Contratos Emitidos
CREATE TABLE IF NOT EXISTS public.issued_contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_code text NOT NULL UNIQUE,
  folio text,
  financial_correlative text,
  template_slug text NOT NULL,
  template_name text NOT NULL,
  template_version integer NOT NULL DEFAULT 1,
  establishment_id text,
  establishment_name text NOT NULL,
  rif text NOT NULL DEFAULT '',
  contact_name text NOT NULL DEFAULT '',
  contact_role text NOT NULL DEFAULT '',
  contact_email text NOT NULL DEFAULT '',
  contact_whatsapp text NOT NULL DEFAULT '',
  city_destination text NOT NULL DEFAULT '',
  plan_or_quota text NOT NULL DEFAULT '',
  capacity_limit text NOT NULL DEFAULT '',
  issue_date text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'borrador' CHECK (status IN ('borrador', 'enviado', 'firmado', 'aprobado')),
  data_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  clauses_snapshot jsonb NOT NULL DEFAULT '[]'::jsonb,
  rendered_text text NOT NULL DEFAULT '',
  private_link text NOT NULL DEFAULT '',
  version integer NOT NULL DEFAULT 1,
  created_by_email text NOT NULL DEFAULT '',
  last_edited_by_email text NOT NULL DEFAULT '',
  last_edited_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  email_log_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_issued_contracts_created_at ON public.issued_contracts (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_issued_contracts_folio ON public.issued_contracts (folio);
CREATE INDEX IF NOT EXISTS idx_issued_contracts_status ON public.issued_contracts (status);
CREATE INDEX IF NOT EXISTS idx_issued_contracts_template_slug ON public.issued_contracts (template_slug);

-- 4. Trigger de protección estricta en UPDATE/DELETE de cláusulas y plantillas
CREATE OR REPLACE FUNCTION public.enforce_hdv_contract_edit_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_TABLE_NAME = 'contract_templates' THEN
    IF NOT public.is_hdv_contract_editor() THEN
      RAISE EXCEPTION 'Acceso denegado: solo hotelesdevenezuela77@gmail.com y webmasterpro177@gmail.com pueden modificar o eliminar plantillas maestras de contratos.';
    END IF;
    IF TG_OP = 'UPDATE' THEN
      NEW.updated_at := now();
      NEW.version := COALESCE(OLD.version, 1) + 1;
    END IF;
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
  END IF;

  IF TG_TABLE_NAME = 'issued_contracts' THEN
    IF TG_OP = 'DELETE' THEN
      IF NOT public.is_hdv_contract_editor() THEN
        RAISE EXCEPTION 'Acceso denegado: solo hotelesdevenezuela77@gmail.com y webmasterpro177@gmail.com pueden eliminar contratos emitidos.';
      END IF;
      RETURN OLD;
    END IF;

    IF TG_OP = 'UPDATE' THEN
      -- Bloquear edición de cláusulas o contenido legal a cualquier usuario fuera de los 2 correos autorizados
      IF (NEW.clauses_snapshot IS DISTINCT FROM OLD.clauses_snapshot
          OR NEW.rendered_text IS DISTINCT FROM OLD.rendered_text)
         AND NOT public.is_hdv_contract_editor() THEN
        RAISE EXCEPTION 'Acceso denegado: solo hotelesdevenezuela77@gmail.com y webmasterpro177@gmail.com pueden editar cláusulas o texto legal de un contrato.';
      END IF;

      NEW.updated_at := now();
      NEW.last_edited_at := now();
      IF NEW.clauses_snapshot IS DISTINCT FROM OLD.clauses_snapshot
         OR NEW.rendered_text IS DISTINCT FROM OLD.rendered_text
         OR NEW.data_snapshot IS DISTINCT FROM OLD.data_snapshot THEN
        NEW.version := COALESCE(OLD.version, 1) + 1;
      END IF;
      RETURN NEW;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_contract_templates ON public.contract_templates;
CREATE TRIGGER trg_guard_contract_templates
  BEFORE INSERT OR UPDATE OR DELETE ON public.contract_templates
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_hdv_contract_edit_guard();

DROP TRIGGER IF EXISTS trg_guard_issued_contracts ON public.issued_contracts;
CREATE TRIGGER trg_guard_issued_contracts
  BEFORE UPDATE OR DELETE ON public.issued_contracts
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_hdv_contract_edit_guard();

-- 5. Habilitar RLS y políticas idempotentes
ALTER TABLE public.contract_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issued_contracts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "contract_templates_select_authenticated" ON public.contract_templates;
CREATE POLICY "contract_templates_select_authenticated"
  ON public.contract_templates
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "contract_templates_write_strict_editors" ON public.contract_templates;
CREATE POLICY "contract_templates_write_strict_editors"
  ON public.contract_templates
  FOR ALL
  TO authenticated
  USING (public.is_hdv_contract_editor())
  WITH CHECK (public.is_hdv_contract_editor());

DROP POLICY IF EXISTS "issued_contracts_select_authenticated" ON public.issued_contracts;
CREATE POLICY "issued_contracts_select_authenticated"
  ON public.issued_contracts
  FOR SELECT
  TO authenticated
  USING (
    public.is_hdv_contract_editor()
    OR lower(trim(coalesce(created_by_email, ''))) = lower(trim(coalesce(auth.jwt() ->> 'email', '')))
  );

DROP POLICY IF EXISTS "issued_contracts_insert_authenticated" ON public.issued_contracts;
CREATE POLICY "issued_contracts_insert_authenticated"
  ON public.issued_contracts
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "issued_contracts_update_guarded" ON public.issued_contracts;
CREATE POLICY "issued_contracts_update_guarded"
  ON public.issued_contracts
  FOR UPDATE
  TO authenticated
  USING (
    public.is_hdv_contract_editor()
    OR lower(trim(coalesce(created_by_email, ''))) = lower(trim(coalesce(auth.jwt() ->> 'email', '')))
  )
  WITH CHECK (
    public.is_hdv_contract_editor()
    OR lower(trim(coalesce(created_by_email, ''))) = lower(trim(coalesce(auth.jwt() ->> 'email', '')))
  );

DROP POLICY IF EXISTS "issued_contracts_delete_strict_editors" ON public.issued_contracts;
CREATE POLICY "issued_contracts_delete_strict_editors"
  ON public.issued_contracts
  FOR DELETE
  TO authenticated
  USING (public.is_hdv_contract_editor());

-- 6. Seed idempotente de las 2 plantillas maestras 2026–2027
INSERT INTO public.contract_templates (
  slug,
  name,
  category,
  public_route,
  effective_period,
  summary,
  clauses_json,
  default_metadata,
  version,
  is_active,
  updated_by_email
)
VALUES
  (
    'alianza_top50_prestigio_2027',
    'Alianza Top 50 / Prestigio 2027',
    'alianza_top50',
    '/contrato-alianzas',
    '2026–2027',
    'Contrato preferencial para establecimientos seleccionados en el cupo unificado Top 50 Fundadores / Colección Prestigio 2027: 0% comisiones, exoneración de membresía base ($0.00), tope de cortesía de 50 unidades con escalado automático y Valoración de Google administrada exclusivamente por Hoteles de Venezuela.',
    '[
      {"number":"PRIMERA","title":"Identificación de las Partes","body":"Suscrito entre Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5, Venezuela) y Hoteles de Venezuela LLC (USA), conjuntamente Hoteles de Venezuela, y {{RAZON_SOCIAL}} (RIF: {{RIF}}), ubicado en {{CIUDAD}}, representado por {{CONTACTO}} ({{CARGO}}), bajo el Folio {{FOLIO}}."},
      {"number":"SEGUNDA","title":"Objeto y Beneficio Fundador (0% Comisiones · Exoneración $0.00)","body":"El Establecimiento Aliado ingresa al cupo unificado Top 50 Fundadores / Colección Prestigio 2027 ({{PLAN_CUPO}}) con exoneración de membresía base ($0.00), 0% comisiones en captación directa y trato directo por WhatsApp y canales oficiales del alojamiento (100% de cada reserva para el establecimiento)."},
      {"number":"TERCERA","title":"Límite de Capacidad de Cortesía (50 Unidades) y Escalado","body":"El beneficio fundador incluye un límite de cortesía de {{CAPACIDAD_LIMITE}} (parámetros base de hasta 50 unidades/habitaciones y 5 fotografías por unidad). El límite se libera automáticamente al activar una membresía paga vigente en /membresias o mediante ampliación temporal bajo demanda en tiempo real para temporadas altas o eventos."},
      {"number":"CUARTA","title":"Gobernanza de Valoración Pública (Valoración de Google)","body":"La puntuación pública exhibida bajo la etiqueta oficial Valoración de Google es verificada y actualizada exclusivamente por Hoteles de Venezuela. Queda prohibida y bloqueada a nivel de sistema cualquier autocalificación por parte del establecimiento."},
      {"number":"QUINTA","title":"Vigencia 2026–2027, Propiedad Intelectual y Titularidad de Datos","body":"Rige bajo vigencia oficial 2026–2027 conservando trazabilidad de folios históricos 2026. El software, arquitectura multi-tenant y Sello Oficial HDV son propiedad exclusiva de Webmasterpro Entertainment Corporation, C.A. y Hoteles de Venezuela LLC; toda la data comercial, leads y reservas pertenecen exclusivamente al Establecimiento Aliado."},
      {"number":"SEXTA","title":"Confidencialidad y Resguardo Logístico In Situ (Mutuo Acuerdo)","body":"Las partes mantienen estricta confidencialidad sobre credenciales y condiciones preferenciales. Cualquier auditoría técnica presencial, inspección o levantamiento fotográfico con apoyo logístico u hospedaje para el personal técnico queda sujeta estrictamente a disponibilidad del establecimiento, notificación previa y mutuo acuerdo escrito."}
    ]'::jsonb,
    '{"plan_or_quota":"Alianza Top 50 Fundadores / Prestigio 2027 (Exoneración Base $0.00)","capacity_limit":"Hasta 50 unidades/habitaciones y 5 fotos por unidad (liberación automática al activar plan pago o ampliación por evento/temporada)"}'::jsonb,
    1,
    true,
    'hotelesdevenezuela77@gmail.com'
  ),
  (
    'contrato_general_servicios_2026_2027',
    'Contrato General de Servicios (2026–2027)',
    'servicios_saas',
    '/contrato',
    '2026–2027',
    'Contrato marco vigente 2026–2027 para membresías y planes SaaS comerciales (HDV Esencial, HDV Hoteles 3 y 4★ · $1 Diario, HDV Pro Fundador y HDV Elite Corporativo), 0% comisiones, SLA 99%, corresponsabilidad de información, política antispam y firmas.',
    '[
      {"number":"PRIMERA","title":"Objeto del Contrato y Modelo 0% Comisiones","body":"Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5) y Hoteles de Venezuela LLC proveen a {{RAZON_SOCIAL}} (RIF: {{RIF}}) acceso al ecosistema SaaS, directorio oficial y posicionamiento SEO en Google bajo un modelo estricto de 0% comisiones y trato directo por WhatsApp."},
      {"number":"SEGUNDA","title":"Planes SaaS Vigentes, Capacidad e Infraestructura","body":"Aplica el plan contratado {{PLAN_CUPO}} con capacidad {{CAPACIDAD_LIMITE}}, conforme a las tarifas vigentes en https://hotelesdevenezuela.com/membresias (modalidad Mensual o Anual). La pauta publicitaria externa (Meta Ads / Google Ads) corre por cuenta del establecimiento."},
      {"number":"TERCERA","title":"Vigencia 2026–2027 y Ejecución de Recursos","body":"Rige durante la vigencia oficial 2026–2027 por el ciclo mensual o anual contratado. Los montos abonados por periodos activados o infraestructura reservada son fondos de ejecución definitiva no reembolsables por cancelación anticipada."},
      {"number":"CUARTA","title":"Propiedad Intelectual del Software y Titularidad de Datos","body":"El código fuente, plataforma multi-tenant y Sello HDV son propiedad exclusiva de las Entidades Operadoras. Toda la información comercial, leads y reservas generadas pertenecen exclusivamente al Establecimiento Abonado."},
      {"number":"QUINTA","title":"Garantía de Disponibilidad (SLA 99%) y Corresponsabilidad","body":"Meta operativa del 99% con compensación proporcional ante interrupción imputable superior a 48 horas continuas. El establecimiento responde por la veracidad de tarifas, fotos y servicios declarados; la Valoración de Google es verificada exclusivamente por Hoteles de Venezuela."},
      {"number":"SEXTA","title":"Seguridad Técnica, Antispam y Resguardo Logístico","body":"Prohibición estricta de Spam, scraping o suplantación. Cualquier auditoría técnica presencial o apoyo logístico in situ queda sujeto a disponibilidad, notificación previa y mutuo acuerdo escrito entre las partes."}
    ]'::jsonb,
    '{"plan_or_quota":"HDV Pro · Cupo Fundador ($390/año · $39/mes · 0% comisiones)","capacity_limit":"Capacidad liberada según membresía SaaS activa (sin límite de habitaciones)"}'::jsonb,
    1,
    true,
    'hotelesdevenezuela77@gmail.com'
  )
ON CONFLICT (slug) DO NOTHING;

NOTIFY pgrst, 'reload schema';
