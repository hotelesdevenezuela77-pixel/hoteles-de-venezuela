import { supabase } from "@/lib/supabase";
import {
  AUTHORIZED_ADMIN_EMAILS,
  getAuthenticatedUserEmail,
  normalizeAdminEmail,
} from "@/config/adminAccess";
import { CORPORATE_EMAILS } from "@/config/corporateEmails";

/**
 * ÚNICOS correos autorizados para editar cláusulas de contratos individuales,
 * modificar plantillas maestras o eliminar registros en el Módulo de Contratos.
 * Comparación estricta en minúsculas y sin espacios.
 */
export const CONTRACT_EDITOR_AUTHORIZED_EMAILS = [
  ...AUTHORIZED_ADMIN_EMAILS,
] as readonly string[];

const CONTRACT_EDITOR_EMAIL_SET: ReadonlySet<string> = new Set(
  CONTRACT_EDITOR_AUTHORIZED_EMAILS.map((e) => normalizeAdminEmail(e))
);

export function isAuthorizedContractEditorEmail(email?: string | null): boolean {
  const normalized = normalizeAdminEmail(email);
  if (!normalized) return false;
  return CONTRACT_EDITOR_EMAIL_SET.has(normalized);
}

export function canUserEditContracts(
  user?: {
    email?: string | null;
    user_metadata?: { email?: string | null } | null;
    identities?: Array<{ identity_data?: { email?: string | null } | null }> | null;
  } | null,
  profile?: { email?: string | null } | null
): boolean {
  const email = getAuthenticatedUserEmail(user, profile);
  return isAuthorizedContractEditorEmail(email);
}

export type SigningEntityKey = "webmasterpro_ve" | "hdv_llc_us";

export interface SigningEntityProfile {
  key: SigningEntityKey;
  legalName: string;
  taxIdLabel: string;
  taxIdValue: string;
  jurisdictionCountry: string;
  address: string;
  operationalScope: string;
  governingLawClause: string;
  counterpartLegalName: string;
  counterpartRole: string;
}

export const SIGNING_ENTITY_PROFILES: Record<SigningEntityKey, SigningEntityProfile> = {
  webmasterpro_ve: {
    key: "webmasterpro_ve",
    legalName: "Webmasterpro Entertainment Corporation, C.A.",
    taxIdLabel: "RIF",
    taxIdValue: "J-40505778-5",
    jurisdictionCountry: "República Bolivariana de Venezuela",
    address: "Barquisimeto, Estado Lara, República Bolivariana de Venezuela",
    operationalScope:
      "operación comercial en Venezuela, desarrollo tecnológico, soporte técnico, implementaciones SaaS y gestión administrativa local",
    governingLawClause:
      "Las leyes de la República Bolivariana de Venezuela; toda controversia será sometida primero a negociación directa o mediación obligatoria por quince (15) días hábiles y, en defecto de acuerdo, a los tribunales competentes de Barquisimeto, Estado Lara, Venezuela.",
    counterpartLegalName: "Hoteles de Venezuela LLC (EE. UU.)",
    counterpartRole:
      "titular de la marca y del portal internacional hotelesdevenezuela.com como persona jurídica independiente en Estados Unidos de América",
  },
  hdv_llc_us: {
    key: "hdv_llc_us",
    legalName: "Hoteles de Venezuela LLC",
    taxIdLabel: "Jurisdicción",
    taxIdValue: "Kansas LLC (EE. UU.)",
    jurisdictionCountry: "Estados Unidos de América",
    address: "408 W Poplar St, Olathe, KS 66061, Estados Unidos de América",
    operationalScope:
      "titularidad del portal hotelesdevenezuela.com, licenciamiento digital internacional, visibilidad orgánica y ecosistema SaaS transfronterizo",
    governingLawClause:
      "Las leyes del Estado de Kansas, Estados Unidos de América (sin aplicación de normas de conflicto); toda controversia se someterá primero a negociación directa o mediación escrita por quince (15) días hábiles y, en defecto de acuerdo, a los tribunales competentes del Condado de Johnson, Kansas, EE. UU.",
    counterpartLegalName: "Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5)",
    counterpartRole:
      "aliado tecnológico independiente en la República Bolivariana de Venezuela para soporte técnico y servicios locales",
  },
};

export function resolveSigningEntityProfile(
  key?: SigningEntityKey | string | null
): SigningEntityProfile {
  return key === "hdv_llc_us"
    ? SIGNING_ENTITY_PROFILES.hdv_llc_us
    : SIGNING_ENTITY_PROFILES.webmasterpro_ve;
}

export interface ContractClause {
  number: string;
  title: string;
  body: string;
}

export type ContractCategory = "alianza_top50" | "servicios_saas";
export type ContractStatus = "borrador" | "enviado" | "firmado" | "aprobado";

export interface ContractTemplateRecord {
  id: string;
  slug: string;
  name: string;
  category: ContractCategory;
  public_route: string;
  effective_period: string;
  summary: string;
  clauses_json: ContractClause[];
  default_metadata: {
    plan_or_quota?: string;
    capacity_limit?: string;
    signing_entity?: SigningEntityKey;
  };
  version: number;
  is_active: boolean;
  updated_by_email: string;
  updated_at: string;
}

export interface ContractFormData {
  signingEntity?: SigningEntityKey;
  establishmentId?: string;
  establishmentName: string;
  rif: string;
  contactName: string;
  contactRole: string;
  contactEmail: string;
  contactWhatsapp: string;
  cityDestination: string;
  folio: string;
  financialCorrelative: string;
  planOrQuota: string;
  capacityLimit: string;
  issueDate: string;
}

export interface IssuedContractRecord {
  id: string;
  contract_code: string;
  folio: string;
  financial_correlative: string;
  template_slug: string;
  template_name: string;
  template_version: number;
  establishment_id: string | null;
  establishment_name: string;
  rif: string;
  contact_name: string;
  contact_role: string;
  contact_email: string;
  contact_whatsapp: string;
  city_destination: string;
  plan_or_quota: string;
  capacity_limit: string;
  issue_date: string;
  status: ContractStatus;
  data_snapshot: ContractFormData;
  clauses_snapshot: ContractClause[];
  rendered_text: string;
  private_link: string;
  version: number;
  created_by_email: string;
  last_edited_by_email: string;
  last_edited_at: string;
  sent_at: string | null;
  email_log_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ContractEmailHandoffPayload {
  contractCode: string;
  contractId: string;
  toEmail: string;
  folio: string;
  subject: string;
  body: string;
  privateLink: string;
  establishmentName: string;
  templateName: string;
  createdAt: string;
}

export const CONTRACT_EMAIL_HANDOFF_STORAGE_KEY = "hdv_contract_email_handoff_v1";
const CONTRACTS_SITE_SETTINGS_KEY = "hdv_contracts_module_state_v1";
const LOCAL_TEMPLATES_STORAGE_KEY = "hdv_admin_contract_templates_v4";
const LOCAL_CONTRACTS_STORAGE_KEY = "hdv_admin_issued_contracts_v1";
const LOCAL_USED_CODES_STORAGE_KEY = "hdv_admin_contract_used_codes_v1";
export const CONTRACT_LEGAL_SCHEMA_VERSION = 4;

export const DEFAULT_CONTRACT_TEMPLATES: ContractTemplateRecord[] = [
  {
    id: "tpl-alianza-top50-2027",
    slug: "alianza_top50_prestigio_2027",
    name: "Alianza Top 50 / Prestigio 2027",
    category: "alianza_top50",
    public_route: "/contrato-alianzas",
    effective_period: "2026–2027",
    summary:
      "Contrato blindado 2026–2027 para establecimientos seleccionados en el cupo Top 50 Fundadores / Colección Prestigio 2027: deslinde societario explícito, 0% comisiones sin intermediación, exoneración base ($0.00), tope de cortesía de 50 unidades con escalado, titularidad/licenciamiento expreso de marca, privacidad/datos personales, tope de responsabilidad ($0.00), fuerza mayor, indemnidad, suspensión y ley aplicable.",
    clauses_json: [
      {
        number: "PRIMERA",
        title: "Entidad Suscriptora, Deslinde Societario e Identificación de las Partes",
        body: "El presente Contrato de Alianza Comercial es suscrito por {{ENTIDAD_SUSCRIPTORA}} ({{ENTIDAD_ID}}, con domicilio en {{ENTIDAD_DOMICILIO}}), actuando en calidad de Entidad Suscriptora y Responsable Principal para {{ENTIDAD_ALCANCE}} (en adelante LA ENTIDAD SUSCRIPTORA); y por la otra parte {{RAZON_SOCIAL}}{{RIF_BLOQUE}}{{CIUDAD_BLOQUE}}, actuando {{CONTACTO_BLOQUE}}{{FOLIO_BLOQUE}} (en adelante EL ESTABLECIMIENTO ALIADO).\n\nDeslinde expreso de entidades: Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5, Venezuela) y Hoteles de Venezuela LLC (408 W Poplar St, Olathe, KS 66061, EE. UU.) son personas jurídicas independientes, autónomas y con patrimonios separados. Cada entidad responde exclusivamente por los actos y obligaciones que asume en forma directa; no existe solidaridad pasiva, mancomunidad ni responsabilidad subsidiaria automática de {{ENTIDAD_CONTRAPARTE}} ({{ENTIDAD_CONTRAPARTE_ROL}}) respecto de las obligaciones asumidas por LA ENTIDAD SUSCRIPTORA.",
      },
      {
        number: "SEGUNDA",
        title: "Objeto, Beneficio Fundador (Exoneración $0.00) y Cláusula de No Intermediación",
        body: "EL ESTABLECIMIENTO ALIADO ingresa al cupo unificado Top 50 Fundadores / Colección Prestigio 2027 bajo la modalidad {{PLAN_CUPO}}{{CORRELATIVO_BLOQUE}}, gozando de exoneración de membresía base ($0.00 USD) y 0% comisiones por reservaciones concretadas directamente con los viajeros.\n\nNo intermediación y trato directo: La plataforma Hoteles de Venezuela provee exclusivamente un directorio digital, software SaaS y visibilidad orgánica. En ningún caso actúa como agencia de viajes, operadora turística, OTA, recaudador de fondos, mandatario comercial ni garante de pagos, depósitos, reembolsos, cancelaciones, contracargos o no-shows entre huéspedes y EL ESTABLECIMIENTO ALIADO. Toda negociación, cobro y relación contractual de hospedaje ocurre de manera directa y exclusiva entre el viajero y EL ESTABLECIMIENTO ALIADO.",
      },
      {
        number: "TERCERA",
        title: "Límite de Capacidad de Cortesía (50 Unidades) y Escalado Bajo Demanda",
        body: "El cupo de cortesía fundador contempla un límite operativo inicial de {{CAPACIDAD_LIMITE}} (parámetro base de hasta 50 unidades/habitaciones y 5 fotografías por unidad). Dicho límite se libera automáticamente al activar una membresía SaaS paga vigente publicada en https://hotelesdevenezuela.com/membresias, o mediante ampliación temporal de capacidad bajo demanda en tiempo real para eventos, congresos o temporadas altas, previa coordinación comercial.",
      },
      {
        number: "CUARTA",
        title: "Gobernanza de Valoración Pública (Valoración de Google)",
        body: "La puntuación pública exhibida en tarjetas, directorios y ficha oficial se presenta únicamente bajo la etiqueta Valoración de Google y es verificada y actualizada exclusivamente por la administración de Hoteles de Venezuela con base en fuentes públicas verificables. Queda prohibida y bloqueada a nivel de sistema cualquier forma de autocalificación o manipulación por parte de EL ESTABLECIMIENTO ALIADO.",
      },
      {
        number: "QUINTA",
        title: "SLA, Exclusión de Fuerza Mayor, Fallas de Terceros y Límite de Responsabilidad",
        body: "Disponibilidad y terceros: LA ENTIDAD SUSCRIPTORA procura una meta técnica de disponibilidad del 99%, excluyendo expresamente mantenimientos programados, eventos de fuerza mayor, caso fortuito o fallas de terceros fuera de control razonable, incluyendo cortes eléctricos, fallas de ISP o telecomunicaciones, propagación DNS, CDN (Cloudflare), infraestructura cloud o bases de datos (Supabase), proveedores de correo electrónico (Resend), plataformas de mensajería (WhatsApp/Meta) o cambios en APIs, políticas o algoritmos de Google.\n\nTope objetivo de responsabilidad: Al tratarse de un cupo fundador/prestigio exonerado de pago ($0.00 USD), la responsabilidad máxima acumulada de LA ENTIDAD SUSCRIPTORA por cualquier reclamo, interrupción o daño derivado del presente instrumento queda limitada estrictamente a $0.00 USD o al mínimo irrenunciable exigido por la ley aplicable, sin lugar a indemnizaciones por lucro cesante ni daños indirectos. Si EL ESTABLECIMIENTO ALIADO migrara posteriormente a un plan pago, cualquier compensación por interrupción imputable superior a 48 horas continuas se limitará exclusivamente a un crédito proporcional en días de vigencia, nunca superior al monto efectivamente cobrado en el ciclo vigente.",
      },
      {
        number: "SEXTA",
        title: "Indemnidad de Contenido, Propiedad Intelectual y Licenciamiento de Marca",
        body: "Declaración e indemnidad del establecimiento: EL ESTABLECIMIENTO ALIADO declara ser titular legítimo o contar con autorizaciones vigentes sobre todas las fotografías, videos, marcas, logotipos, tarifas, permisos turísticos/sanitarios y líneas de WhatsApp cargadas o suministradas, obligándose a mantener indemne y libre de toda reclamación, multa o gasto legal a LA ENTIDAD SUSCRIPTORA y a las entidades del ecosistema Hoteles de Venezuela frente a reclamos de terceros o autoridades.\n\nTitularidad y licenciamiento expreso de marca y software: La marca Hoteles de Venezuela, el dominio hotelesdevenezuela.com y el Sello Oficial HDV son propiedad exclusiva de Hoteles de Venezuela LLC (EE. UU.) y se utilizan y licencian en el presente contrato bajo autorización comercial vigente otorgada por su titular a Webmasterpro Entertainment Corporation, C.A. (cuando esta actúa como Entidad Suscriptora en Venezuela) o de forma directa por Hoteles de Venezuela LLC (cuando suscribe directamente). Por su parte, el software, código fuente, arquitectura multi-tenant e interfaces técnicas desarrolladas para el ecosistema son propiedad intelectual exclusiva de Webmasterpro Entertainment Corporation, C.A., licenciados bajo autorización vigente para la operación de la plataforma. Ninguna disposición transfiere derechos de titularidad sobre tales marcas, sellos o software a EL ESTABLECIMIENTO ALIADO.",
      },
      {
        number: "SÉPTIMA",
        title: "Tratamiento de Datos Personales, Respaldos, Leads y Privacidad",
        body: "Titularidad, ámbito operativo y respaldos del establecimiento: Toda la data comercial, contactos, leads de WhatsApp y registros de reservaciones generados por la operación del alojamiento pertenecen exclusivamente a EL ESTABLECIMIENTO ALIADO. Cada establecimiento es responsable de mantener sus propios respaldos operativos, comerciales y fotográficos; LA ENTIDAD SUSCRIPTORA no garantiza la recuperación de datos ante eliminaciones, alteraciones o cargas erróneas realizadas por el usuario o su personal autorizado.\n\nCumplimiento y resguardo de privacidad: Cada parte actúa como responsable independiente del tratamiento de los datos personales dentro de su propio ámbito operativo —LA ENTIDAD SUSCRIPTORA respecto de cuentas de acceso, auditoría técnica y operación del portal; EL ESTABLECIMIENTO ALIADO respecto de los datos personales, documentos, comunicaciones y reservas directas de sus huéspedes y prospectos—, obligándose ambas partes a aplicar medidas razonables de confidencialidad, seguridad y uso lícito conforme a la normativa aplicable y a la Política de Privacidad vigente publicada en https://hotelesdevenezuela.com/privacidad (/privacidad).",
      },
      {
        number: "OCTAVA",
        title: "Vigencia 2026–2027, Confidencialidad, Suspensión y Resguardo Logístico",
        body: "Vigencia y confidencialidad: Este instrumento rige bajo la Vigencia Oficial 2026–2027 (conservando plena trazabilidad de folios 2026). Ambas partes resguardan la confidencialidad de credenciales y condiciones preferenciales.\n\nCausales de suspensión o resolución inmediata: LA ENTIDAD SUSCRIPTORA podrá suspender preventiva o definitivamente la publicación, accesos o canales (preservando la trazabilidad de auditoría) en caso de fraude, suplantación de identidad, scraping automatizado, envío de spam, falsedad manifiesta en tarifas/servicios o incumplimiento material de este contrato.\n\nResguardo logístico in situ: Cualquier visita de verificación técnica, auditoría o levantamiento fotográfico con apoyo logístico u hospedaje para personal técnico queda sujeta estrictamente a disponibilidad del alojamiento, notificación previa y mutuo acuerdo escrito.",
      },
      {
        number: "NOVENA",
        title: "Ley Aplicable, Resolución de Disputas y Prelación de Idioma y Versión",
        body: "Ley aplicable y jurisdicción: {{LEY_APLICABLE}}\n\nPrelación de idioma y versión: El idioma español prevalece sobre cualquier traducción. En caso de discrepancia entre borradores, correos promocionales o impresiones previas, prevalece la versión más reciente del presente instrumento identificada por su código único de contrato y versión, complementada por los Términos y Condiciones (/terminos) y la Política de Privacidad (/privacidad).",
      },
    ],
    default_metadata: {
      plan_or_quota: "Alianza Top 50 Fundadores / Prestigio 2027 (Exoneración Base $0.00)",
      capacity_limit:
        "Hasta 50 unidades/habitaciones y 5 fotos por unidad (escalado automático al activar plan pago o bajo demanda por evento/temporada)",
      signing_entity: "webmasterpro_ve",
    },
    version: CONTRACT_LEGAL_SCHEMA_VERSION,
    is_active: true,
    updated_by_email: "hotelesdevenezuela77@gmail.com",
    updated_at: "2026-12-18T00:00:00Z",
  },
  {
    id: "tpl-general-servicios-2026-2027",
    slug: "contrato_general_servicios_2026_2027",
    name: "Contrato General de Servicios (2026–2027)",
    category: "servicios_saas",
    public_route: "/contrato",
    effective_period: "2026–2027",
    summary:
      "Contrato marco blindado 2026–2027 para membresías y planes SaaS comerciales: deslinde societario explícito, no intermediación (0% comisiones), moneda de referencia USD/BCV y condiciones fiscales, titularidad/licenciamiento expreso de marca, privacidad/datos personales, tope de responsabilidad limitado a crédito en vigencia, fuerza mayor, suspensión y ley aplicable.",
    clauses_json: [
      {
        number: "PRIMERA",
        title: "Entidad Suscriptora, Deslinde Societario e Identificación de las Partes",
        body: "El presente Contrato General de Servicios Tecnológicos SaaS es suscrito por {{ENTIDAD_SUSCRIPTORA}} ({{ENTIDAD_ID}}, con domicilio en {{ENTIDAD_DOMICILIO}}), actuando como Entidad Suscriptora y Responsable Principal para {{ENTIDAD_ALCANCE}} (en adelante LA ENTIDAD SUSCRIPTORA); y por la otra parte {{RAZON_SOCIAL}}{{RIF_BLOQUE}}{{CIUDAD_BLOQUE}}, actuando {{CONTACTO_BLOQUE}}{{FOLIO_BLOQUE}} (en adelante EL ESTABLECIMIENTO ABONADO).\n\nDeslinde expreso de entidades: Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5, Venezuela) y Hoteles de Venezuela LLC (408 W Poplar St, Olathe, KS 66061, EE. UU.) son personas jurídicas independientes y autónomas con patrimonios y regímenes fiscales separados. No existe solidaridad pasiva ni responsabilidad subsidiaria automática de {{ENTIDAD_CONTRAPARTE}} ({{ENTIDAD_CONTRAPARTE_ROL}}) frente a las obligaciones asumidas por LA ENTIDAD SUSCRIPTORA.",
      },
      {
        number: "SEGUNDA",
        title: "Objeto, Planes SaaS Vigentes y Cláusula de No Intermediación (0% Comisiones)",
        body: "LA ENTIDAD SUSCRIPTORA otorga acceso al plan contratado {{PLAN_CUPO}}{{CORRELATIVO_COMERCIAL_BLOQUE}} con capacidad operativa {{CAPACIDAD_LIMITE}}, conforme a las tarifas vigentes en https://hotelesdevenezuela.com/membresias (modalidad Mensual o Anual). En caso de campañas externas de pauta pagada (Meta Ads / Google Ads), el presupuesto de pauta corre exclusivamente por cuenta de EL ESTABLECIMIENTO ABONADO.\n\nNo intermediación y trato directo: El ecosistema Hoteles de Venezuela actúa únicamente como proveedor de directorio digital, plataforma SaaS y posicionamiento orgánico bajo 0% comisiones por reserva. No actúa como agencia de viajes, OTA, recaudador de fondos ni garante de pagos, cancelaciones, contracargos o no-shows entre huéspedes y EL ESTABLECIMIENTO ABONADO.",
      },
      {
        number: "TERCERA",
        title: "Moneda de Referencia, Facturación, Conversión y Condiciones Fiscales",
        body: "Moneda de referencia y modalidad de pago: Todas las tarifas de membresías SaaS vigentes (incluyendo planes anuales de $180, $365, $390 o $790 USD/año, así como modalidades mensuales de $19, $35, $39 o $79 USD/mes) se expresan en dólares estadounidenses (USD) como moneda de referencia. Cuando la Entidad Suscriptora sea Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5), el pago podrá efectuarse en bolívares (VES) calculados a la tasa de cambio oficial publicada por el Banco Central de Venezuela (BCV) vigente para la fecha efectiva de pago, o en divisas mediante los canales autorizados por LA ENTIDAD SUSCRIPTORA; cuando suscriba directamente Hoteles de Venezuela LLC (EE. UU.), el pago se liquida en USD por los medios internacionales habilitados.\n\nFacturación, tributos, retenciones y separación de exoneraciones: Cada ciclo pago activado genera su factura o comprobante comercial correspondiente (serie comercial HDV-FAC-... o documento fiscal aplicable según la Entidad Suscriptora). Las tarifas base publicadas no incluyen impuestos indirectos o bancarios que resulten exigibles conforme a la normativa vigente (tales como IVA o IGTF en Venezuela cuando apliquen). Si EL ESTABLECIMIENTO ABONADO califica como contribuyente especial sujeto a retención, deberá remitir oportunamente los comprobantes de retención legales para la conciliación fiscal del periodo. Se deja expresa constancia de que los correlativos de exoneración (HDV-EXO-...) corresponden únicamente al Programa 50 Fundadores / Colección Prestigio ($0.00 base) y no aplican ni interfieren con los planes SaaS pagos regulados en este contrato.",
      },
      {
        number: "CUARTA",
        title: "Vigencia 2026–2027, Ejecución Definitiva de Recursos, Reembolsos y Contracargos",
        body: "Vigencia y ejecución definitiva: El presente contrato rige bajo la Vigencia Oficial 2026–2027 por el ciclo mensual o anual contratado, renovable por periodos iguales previa confirmación y pago. Dada la asignación inmediata de licencias, infraestructura cloud y configuración técnica, los montos abonados por periodos activados constituyen fondos de ejecución definitiva no reembolsables por cancelación anticipada.\n\nReembolsos, disputas y contracargos: Toda disputa de cobro, solicitud de reversión o contracargo tramitado ante bancos, emisores de tarjetas o pasarelas de pago se regirá estrictamente por la política vigente publicada en los Términos y Condiciones (https://hotelesdevenezuela.com/terminos) y por los registros de activación y comprobantes del canal de pago utilizado.",
      },
      {
        number: "QUINTA",
        title: "SLA, Fuerza Mayor, Fallas de Terceros y Tope de Responsabilidad",
        body: "Meta de disponibilidad y exclusiones: Se procura una disponibilidad operativa del 99%, excluyendo mantenimientos programados, fuerza mayor, caso fortuito y fallas de terceros fuera de control razonable (cortes eléctricos, ISP, DNS, CDN/Cloudflare, Supabase, Resend, WhatsApp/Meta o cambios de APIs/políticas de Google).\n\nLímite objetivo de responsabilidad: En planes pagos, ante una interrupción continua imputable exclusivamente a LA ENTIDAD SUSCRIPTORA superior a cuarenta y ocho (48) horas, el único y exclusivo remedio consistirá en un crédito proporcional en días de vigencia de la suscripción, sin exceder nunca el monto efectivamente cobrado durante el ciclo vigente ni generar responsabilidad por lucro cesante o daños indirectos. En periodos promocionales o exonerados ($0.00), la responsabilidad máxima queda limitada a $0.00 USD o al mínimo legal irrenunciable.",
      },
      {
        number: "SEXTA",
        title: "Indemnidad de Contenido, Valoración de Google, Propiedad Intelectual y Licenciamiento de Marca",
        body: "Indemnidad y veracidad: EL ESTABLECIMIENTO ABONADO declara contar con derechos vigentes sobre todas las fotografías, marcas, tarifas, licencias comerciales y líneas de WhatsApp cargadas, y mantendrá indemne a LA ENTIDAD SUSCRIPTORA y al ecosistema Hoteles de Venezuela frente a cualquier reclamo de terceros o autoridades. La puntuación Valoración de Google es verificada y actualizada exclusivamente por Hoteles de Venezuela sin autocalificación.\n\nTitularidad y licenciamiento expreso de marca y software: La marca Hoteles de Venezuela, el dominio hotelesdevenezuela.com y el Sello Oficial HDV son propiedad exclusiva de Hoteles de Venezuela LLC (EE. UU.) y se utilizan y licencian bajo autorización comercial vigente otorgada a Webmasterpro Entertainment Corporation, C.A. (cuando esta suscribe en Venezuela) o de forma directa por Hoteles de Venezuela LLC (cuando suscribe directamente). El software, código fuente, arquitectura multi-tenant e interfaces de la plataforma son propiedad intelectual exclusiva de Webmasterpro Entertainment Corporation, C.A., licenciados bajo autorización vigente para la operación del servicio. Ninguna cláusula confiere derechos de propiedad sobre tales marcas, sellos o software a EL ESTABLECIMIENTO ABONADO.",
      },
      {
        number: "SÉPTIMA",
        title: "Tratamiento de Datos Personales, Respaldos, Leads y Privacidad",
        body: "Titularidad, respaldos operativos y no recuperación por borrados del usuario: Toda la data comercial, contactos, leads de WhatsApp y registros de reservas pertenecen exclusivamente a EL ESTABLECIMIENTO ABONADO. Cada establecimiento es único responsable de mantener sus propios respaldos operativos, comerciales y multimedia fuera de la plataforma; LA ENTIDAD SUSCRIPTORA no garantiza la recuperación de datos, tarifas, inventario ni archivos ante eliminaciones, alteraciones, sobrescrituras o cargas erróneas realizadas por el usuario o personal con acceso a su cuenta.\n\nCumplimiento y resguardo de privacidad: Cada parte trata los datos personales como responsable independiente dentro de su propio ámbito operativo —LA ENTIDAD SUSCRIPTORA respecto de cuentas de usuario, facturación, logs de seguridad y operación técnica de la plataforma; EL ESTABLECIMIENTO ABONADO respecto de los datos personales, comunicaciones y reservaciones directas de sus huéspedes—, obligándose a resguardarlos con diligencia y conforme a la normativa aplicable y a la Política de Privacidad vigente publicada en https://hotelesdevenezuela.com/privacidad (/privacidad).",
      },
      {
        number: "OCTAVA",
        title: "Causales de Suspensión/Resolución, Antispam y Resguardo Logístico",
        body: "Seguridad y causales de suspensión: Queda prohibido el fraude, la suplantación, el scraping automatizado, el envío masivo no solicitado (Spam) o el uso ilícito de los canales. LA ENTIDAD SUSCRIPTORA podrá suspender o resolver el acceso de forma inmediata (conservando la trazabilidad histórica) ante cualquiera de estas causales o morosidad prolongada.\n\nResguardo logístico in situ: Toda auditoría técnica presencial, inspección o levantamiento fotográfico con apoyo logístico u hospedaje queda sujeta estrictamente a disponibilidad del establecimiento, notificación previa y mutuo acuerdo escrito.",
      },
      {
        number: "NOVENA",
        title: "Ley Aplicable, Resolución de Disputas y Prelación de Idioma y Versión",
        body: "Ley aplicable y jurisdicción: {{LEY_APLICABLE}}\n\nPrelación de idioma y versión: El idioma español prevalece sobre cualquier traducción. En caso de conflicto entre borradores, propuestas previas o versiones impresas, prevalece la versión más reciente identificada por su código único de contrato y versión, complementada por los Términos y Condiciones (/terminos) y la Política de Privacidad (/privacidad).",
      },
    ],
    default_metadata: {
      plan_or_quota: "HDV Pro · Cupo Fundador ($390/año · $39/mes · 0% comisiones)",
      capacity_limit: "Capacidad liberada según membresía SaaS activa (sin tope de habitaciones)",
      signing_entity: "webmasterpro_ve",
    },
    version: CONTRACT_LEGAL_SCHEMA_VERSION,
    is_active: true,
    updated_by_email: "hotelesdevenezuela77@gmail.com",
    updated_at: "2026-12-18T00:00:00Z",
  },
];

export function cleanResidualInternalValue(raw?: string | null): string {
  const val = String(raw || "").trim();
  if (!val) return "";
  if (
    /^webmasterpro(?:\d*@.*)?$/i.test(val) ||
    /^hotelesdevenezuela77@gmail\.com$/i.test(val) ||
    /^agente\s+de\s+ventas\b/i.test(val) ||
    /\bAG-(?:\d+|HDV|CUSTOM)\b/i.test(val) ||
    /^(?:n\/a|na|por completar|\[por completar\]|sin folio|null|undefined)$/i.test(val)
  ) {
    return "";
  }
  return val;
}

export function interpolateContractText(raw: string, form: ContractFormData): string {
  const entity = resolveSigningEntityProfile(form.signingEntity);
  const safeName = cleanResidualInternalValue(form.establishmentName);
  const safeRif = cleanResidualInternalValue(form.rif);
  const safeContact = cleanResidualInternalValue(form.contactName);
  const safeRole = cleanResidualInternalValue(form.contactRole);
  const safeCity = cleanResidualInternalValue(form.cityDestination);
  const safeFolio = cleanResidualInternalValue(form.folio).toUpperCase();
  const safeCorr = cleanResidualInternalValue(form.financialCorrelative).toUpperCase();
  const safePlan = cleanResidualInternalValue(form.planOrQuota);
  const safeCap = cleanResidualInternalValue(form.capacityLimit);
  const safeDate = cleanResidualInternalValue(form.issueDate);

  const rifBloque = safeRif ? `, identificada con RIF ${safeRif}` : "";
  const ciudadBloque = safeCity ? `, domiciliada en ${safeCity}` : "";
  const contactoBloque = safeContact
    ? safeRole
      ? `a través de ${safeContact}, en su carácter de ${safeRole}`
      : `a través de ${safeContact}`
    : "a través de su representante legal debidamente autorizado";
  const folioBloque = safeFolio ? `, bajo el Folio de Pre-Registro Oficial ${safeFolio}` : "";
  const isExoCorrelative = /^HDV-EXO-/i.test(safeCorr);
  const correlativoBloque =
    safeCorr && !safeCorr.includes("____") ? ` (correlativo ${safeCorr})` : "";
  // En contratos SaaS pagos nunca inyectar un correlativo de exoneración (HDV-EXO-...)
  const correlativoComercialBloque =
    safeCorr && !safeCorr.includes("____") && !isExoCorrelative
      ? ` (referencia comercial ${safeCorr})`
      : "";

  const vars: Record<string, string> = {
    "{{ENTIDAD_SUSCRIPTORA}}": entity.legalName,
    "{{ENTIDAD_ID}}": `${entity.taxIdLabel}: ${entity.taxIdValue}`,
    "{{ENTIDAD_DOMICILIO}}": entity.address,
    "{{ENTIDAD_ALCANCE}}": entity.operationalScope,
    "{{ENTIDAD_CONTRAPARTE}}": entity.counterpartLegalName,
    "{{ENTIDAD_CONTRAPARTE_ROL}}": entity.counterpartRole,
    "{{LEY_APLICABLE}}": entity.governingLawClause,
    "{{RAZON_SOCIAL}}": safeName || "el Establecimiento Aliado suscriptor",
    "{{RIF}}": safeRif || "pendiente de consignación",
    "{{RIF_BLOQUE}}": rifBloque,
    "{{CONTACTO}}": safeContact || "su representante legal autorizado",
    "{{CARGO}}": safeRole || "Representante Legal",
    "{{CONTACTO_BLOQUE}}": contactoBloque,
    "{{CIUDAD}}": safeCity || "República Bolivariana de Venezuela",
    "{{CIUDAD_BLOQUE}}": ciudadBloque,
    "{{FOLIO}}": safeFolio || "en trámite de emisión",
    "{{FOLIO_BLOQUE}}": folioBloque,
    "{{CORRELATIVO}}": safeCorr || "en trámite de emisión",
    "{{CORRELATIVO_BLOQUE}}": correlativoBloque,
    "{{CORRELATIVO_COMERCIAL_BLOQUE}}": correlativoComercialBloque,
    "{{PLAN_CUPO}}": safePlan || "la modalidad seleccionada en el presente instrumento",
    "{{CAPACIDAD_LIMITE}}": safeCap || "hasta 50 unidades/habitaciones",
    "{{FECHA}}": safeDate || "la fecha de suscripción",
  };

  let out = raw;
  for (const [token, value] of Object.entries(vars)) {
    out = out.split(token).join(value);
  }
  return out;
}

export function renderContractPlainText(
  templateName: string,
  clauses: ContractClause[],
  form: ContractFormData,
  contractCode: string
): string {
  const entity = resolveSigningEntityProfile(form.signingEntity);
  const safeName = cleanResidualInternalValue(form.establishmentName) || "Establecimiento Aliado";
  const safeRif = cleanResidualInternalValue(form.rif);
  const safeContact = cleanResidualInternalValue(form.contactName);
  const safeRole = cleanResidualInternalValue(form.contactRole);
  const safeFolio = cleanResidualInternalValue(form.folio).toUpperCase();

  const lines: string[] = [
    `HOTELES DE VENEZUELA — ${templateName.toUpperCase()}`,
    `Código de Contrato: ${contractCode} | Vigencia Oficial: 2026–2027`,
    `Entidad Suscriptora / Responsable Principal: ${entity.legalName} (${entity.taxIdLabel}: ${entity.taxIdValue})`,
    `Establecimiento: ${safeName}${safeRif ? ` | RIF: ${safeRif}` : ""}`,
    safeContact
      ? `Representante: ${safeContact}${safeRole ? ` (${safeRole})` : ""}${safeFolio ? ` | Folio: ${safeFolio}` : ""}`
      : safeFolio
        ? `Folio de Pre-Registro: ${safeFolio}`
        : "",
    `Plan / Cupo: ${form.planOrQuota} | Capacidad: ${form.capacityLimit}`,
    `Fecha de Emisión: ${form.issueDate}`,
    "----------------------------------------------------------------------",
  ].filter(Boolean);

  for (const clause of clauses) {
    lines.push(
      "",
      `${clause.number}: ${clause.title}`,
      interpolateContractText(clause.body, form)
    );
  }

  lines.push(
    "",
    "----------------------------------------------------------------------",
    "Firmas de Conformidad:",
    `Por la Entidad Suscriptora: ${entity.legalName} (${entity.taxIdLabel}: ${entity.taxIdValue})`,
    `Por El Establecimiento: ${safeName}${safeRif ? ` (${safeRif})` : ""}${safeContact ? ` — ${safeContact}` : ""}`,
    `Fecha: ${form.issueDate}`,
    "Trazabilidad institucional del ecosistema: Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5, Venezuela) & Hoteles de Venezuela LLC (EE. UU.) — personas jurídicas independientes."
  );

  return lines.join("\n");
}

export function buildContractPrivateLink(
  template: Pick<ContractTemplateRecord, "public_route" | "category">,
  form: ContractFormData,
  originOverride?: string,
  contractCode?: string
): string {
  const origin =
    originOverride ||
    (typeof window !== "undefined" ? window.location.origin : "https://hotelesdevenezuela.com");
  const basePath =
    template.public_route ||
    (template.category === "alianza_top50" ? "/contrato-alianzas" : "/contrato");
  const params = new URLSearchParams();

  const safeCode = cleanResidualInternalValue(contractCode).toUpperCase();
  const safeName = cleanResidualInternalValue(form.establishmentName);
  const safeRif = cleanResidualInternalValue(form.rif);
  const safeFolio = cleanResidualInternalValue(form.folio).toUpperCase();
  const safeCorr = cleanResidualInternalValue(form.financialCorrelative).toUpperCase();
  const safeContact = cleanResidualInternalValue(form.contactName);
  const safeRole = cleanResidualInternalValue(form.contactRole);
  const safeCity = cleanResidualInternalValue(form.cityDestination);

  if (safeCode) params.set("codigo", safeCode);
  if (form.signingEntity) params.set("entidad", form.signingEntity);
  if (safeName) params.set("razon_social", safeName);
  if (safeRif) params.set("rif", safeRif);
  if (safeFolio) params.set("folio", safeFolio);
  if (
    template.category === "alianza_top50" &&
    safeCorr &&
    !safeCorr.includes("____")
  ) {
    params.set("exo", safeCorr);
  }
  if (safeContact) params.set("representante", safeContact);
  if (safeRole) params.set("cargo", safeRole);
  if (safeCity) params.set("ciudad", safeCity);
  if (form.issueDate.trim()) params.set("fecha", form.issueDate.trim());

  const qs = params.toString();
  return `${origin}${basePath}${qs ? `?${qs}` : ""}`;
}

const RUNTIME_USED_CONTRACT_CODES = new Set<string>();
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function readPersistedUsedCodes(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_USED_CODES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((v) => String(v).toUpperCase()) : [];
  } catch {
    return [];
  }
}

function registerIssuedContractCode(code: string) {
  const upper = String(code || "").trim().toUpperCase();
  if (!upper) return;
  RUNTIME_USED_CONTRACT_CODES.add(upper);
  if (typeof window === "undefined") return;
  try {
    const prev = readPersistedUsedCodes();
    const next = Array.from(new Set([upper, ...prev])).slice(0, 600);
    localStorage.setItem(LOCAL_USED_CODES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

function extractContractSuffix(code: string): string {
  const parts = String(code || "").trim().toUpperCase().split("-");
  return parts.length >= 5 ? parts[parts.length - 1] : "";
}

function extractContractSequence(code: string): number {
  const match = String(code || "").match(/^HDV-CTR-\d{4}-(\d{4,})-/i);
  return match ? Number(match[1]) || 0 : 0;
}

function randomUniqueSuffix(length = 4): string {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = "";
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

/**
 * Genera un código único e irrepetible de contrato (`HDV-CTR-YYYY-NNNN-XXXX`)
 * verificando contra los contratos persistidos, el registro local y la sesión actual
 * para garantizar que ningún sufijo ni código completo se reutilice entre documentos.
 */
export function generateContractCode(
  existingCount: number,
  existingCodes?: Iterable<string>
): string {
  const year = Math.max(2026, new Date().getFullYear());
  const usedCodes = new Set<string>([
    ...RUNTIME_USED_CONTRACT_CODES,
    ...readPersistedUsedCodes(),
  ]);
  const usedSuffixes = new Set<string>();

  if (existingCodes) {
    for (const c of existingCodes) {
      const upper = String(c || "").trim().toUpperCase();
      if (upper) usedCodes.add(upper);
    }
  }
  for (const c of usedCodes) {
    const suf = extractContractSuffix(c);
    if (suf) usedSuffixes.add(suf);
  }

  let maxSeq = Math.max(0, Number(existingCount) || 0);
  for (const c of usedCodes) {
    const seqNum = extractContractSequence(c);
    if (seqNum > maxSeq) maxSeq = seqNum;
  }

  const seq = String(maxSeq + 1).padStart(4, "0");
  let candidate = "";
  for (let attempt = 0; attempt < 40; attempt++) {
    const suffix = randomUniqueSuffix(attempt < 25 ? 4 : 5);
    candidate = `HDV-CTR-${year}-${seq}-${suffix}`;
    if (!usedCodes.has(candidate) && !usedSuffixes.has(suffix)) {
      break;
    }
  }
  registerIssuedContractCode(candidate);
  return candidate;
}

function escapeHtml(raw: string): string {
  return String(raw || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Abre una vista imprimible A4 institucional libre de `about:blank`, etiquetas residuales
 * o cortes de columna en PDF (usa Blob URL + @page { margin: 0 } con márgenes repetitivos
 * seguros en tabla de impresión para suprimir encabezados/pies de navegador en Chrome/Edge).
 */
export function openPrintableContractPdf(params: {
  contractCode: string;
  templateName: string;
  effectivePeriod?: string;
  form: ContractFormData;
  clauses: ContractClause[];
  version?: number;
  silentFallback?: boolean;
}): boolean {
  if (typeof window === "undefined") return false;

  const entity = resolveSigningEntityProfile(params.form.signingEntity);
  const period = params.effectivePeriod || "2026–2027";
  const safeName = cleanResidualInternalValue(params.form.establishmentName);
  const safeRif = cleanResidualInternalValue(params.form.rif);
  const safeFolio = cleanResidualInternalValue(params.form.folio).toUpperCase();
  const safeCorr = cleanResidualInternalValue(params.form.financialCorrelative).toUpperCase();
  const safeContact = cleanResidualInternalValue(params.form.contactName);
  const safeRole = cleanResidualInternalValue(params.form.contactRole) || "Representante Legal";
  const safeCity = cleanResidualInternalValue(params.form.cityDestination);
  const safePlan = cleanResidualInternalValue(params.form.planOrQuota);
  const safeCap = cleanResidualInternalValue(params.form.capacityLimit);
  const safeDate = cleanResidualInternalValue(params.form.issueDate);
  const isPaidGeneralContract = /general\s+de\s+servicios|saas/i.test(params.templateName);
  const showCorrelative =
    Boolean(safeCorr) &&
    !safeCorr.includes("____") &&
    (!isPaidGeneralContract || !/^HDV-EXO-/i.test(safeCorr));

  const establishmentDisplay = safeName || "Por consignar por el Establecimiento";
  const rifDisplay = safeRif || "Por consignar al suscribir";
  const repDisplay = safeContact || "Titular / Representante Legal Autorizado";
  const folioDisplay =
    safeFolio ||
    (isPaidGeneralContract ? "Emisión directa SaaS" : "Pendiente de asignación");

  const metaItems: Array<{ label: string; value: string; mono?: boolean }> = [
    {
      label: "Código Único de Contrato",
      value: params.contractCode,
      mono: true,
    },
    {
      label: "Entidad Suscriptora Principal",
      value: `${entity.legalName} (${entity.taxIdLabel}: ${entity.taxIdValue})`,
    },
    {
      label: "Establecimiento / Razón Social",
      value: establishmentDisplay,
    },
    {
      label: "RIF / Identificación Fiscal",
      value: rifDisplay,
      mono: Boolean(safeRif),
    },
    {
      label: "Representante Legal",
      value: repDisplay,
    },
    {
      label: "Cargo del Representante",
      value: safeRole,
    },
    {
      label: "Folio de Pre-Registro",
      value: folioDisplay,
      mono: Boolean(safeFolio),
    },
    ...(showCorrelative
      ? [
          {
            label: isPaidGeneralContract
              ? "Referencia Comercial / Facturación"
              : "Correlativo de Exoneración",
            value: safeCorr,
            mono: true,
          },
        ]
      : []),
    ...(safeCity ? [{ label: "Ciudad / Destino", value: safeCity }] : []),
    ...(safePlan ? [{ label: "Plan / Cupo Aplicable", value: safePlan }] : []),
    ...(safeCap ? [{ label: "Capacidad / Límite Operativo", value: safeCap }] : []),
  ];

  const metaHtml = metaItems
    .map(
      (item) => `
      <div class="meta-item">
        <span class="meta-label">${escapeHtml(item.label)}</span>
        <span class="meta-val${item.mono ? " mono" : ""}">${escapeHtml(item.value)}</span>
      </div>`
    )
    .join("");

  const clausesHtml = params.clauses
    .map((c) => {
      const paragraphs = interpolateContractText(c.body, params.form)
        .split(/\n{2,}/)
        .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br/>")}</p>`)
        .join("");
      return `
      <section class="clause">
        <h2>${escapeHtml(c.number)}: ${escapeHtml(c.title)}</h2>
        ${paragraphs}
      </section>`;
    })
    .join("\n");

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(params.contractCode)} — ${escapeHtml(safeName || params.templateName)}</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0;
      background: #f1f5f9;
      color: #0f172a;
      font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Arial, Helvetica, sans-serif;
      letter-spacing: 0.01em;
      word-spacing: 0.03em;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .toolbar {
      max-width: 820px; margin: 18px auto 12px auto; padding: 12px 16px;
      background: #0e011f; color: #ffffff; border-radius: 14px;
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
    }
    .toolbar-note { font-size: 11px; color: #cbd5e1; line-height: 1.4; }
    .toolbar-actions { display: flex; gap: 8px; flex-shrink: 0; }
    .btn {
      padding: 9px 16px; border-radius: 10px; border: 0; cursor: pointer;
      font-weight: 800; font-size: 12px; letter-spacing: 0.3px;
    }
    .btn-primary { background: #00C8D4; color: #0e011f; }
    .btn-secondary { background: rgba(255,255,255,0.14); color: #ffffff; }
    .print-frame {
      width: 100%; border-collapse: collapse; table-layout: fixed;
    }
    .print-margin-top { height: 0; }
    .print-margin-bottom { height: 0; }
    .sheet {
      max-width: 820px; margin: 0 auto 28px auto; background: #ffffff;
      border: 1px solid #e2e8f0; border-radius: 16px; padding: 30px 36px;
      box-shadow: 0 12px 32px rgba(15, 23, 42, 0.08);
    }
    .top-bar {
      display: flex; justify-content: space-between; align-items: flex-start;
      border-bottom: 2px solid #0e011f; padding-bottom: 12px; margin-bottom: 14px; gap: 16px;
    }
    .badge {
      display: inline-block; font-size: 9.5px; font-weight: 800; text-transform: uppercase;
      letter-spacing: 1px; color: #9B00CC; margin-bottom: 4px;
    }
    h1 {
      margin: 0; font-size: 19px; line-height: 1.25; color: #0f172a;
      font-family: Georgia, 'Playfair Display', serif;
      font-variant-numeric: lining-nums;
    }
    .meta-grid {
      display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 14px;
      background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px;
      padding: 11px 14px; margin-bottom: 14px; font-size: 10.5px;
    }
    .meta-item { min-width: 0; }
    .meta-label { display: block; font-size: 8.5px; font-weight: 800; text-transform: uppercase; color: #64748b; }
    .meta-val { font-weight: 700; color: #0f172a; margin-top: 2px; display: block; overflow-wrap: break-word; word-break: normal; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    .clause {
      border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 14px;
      margin-bottom: 9px; break-inside: avoid; page-break-inside: avoid;
    }
    .clause h2 {
      margin: 0 0 5px 0; font-size: 12px; color: #0e011f;
      font-family: Georgia, 'Playfair Display', serif;
      font-variant-numeric: lining-nums;
    }
    .clause p {
      margin: 0 0 6px 0; font-size: 10.6px; line-height: 1.58; color: #1e293b;
      overflow-wrap: break-word; word-break: normal; hyphens: none;
    }
    .clause p:last-child { margin-bottom: 0; }
    .signatures {
      display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px;
      margin-top: 16px; break-inside: avoid; page-break-inside: avoid;
    }
    .sig-box {
      border: 1px solid #cbd5e1; border-radius: 10px; padding: 13px 15px; min-height: 148px;
      display: flex; flex-direction: column; justify-content: space-between; font-size: 10px;
      min-width: 0; overflow-wrap: break-word; word-break: normal;
    }
    .sig-row {
      margin-top: 3px; line-height: 1.45; color: #334155;
    }
    .sig-k {
      font-weight: 700; color: #475569; white-space: nowrap;
    }
    .sig-v {
      font-weight: 700; color: #0f172a;
    }
    .sig-nowrap {
      white-space: nowrap;
    }
    .sig-line {
      border-top: 1px solid #64748b; padding-top: 6px; margin-top: 26px;
      font-size: 9.5px; color: #475569; font-weight: 600;
    }
    footer {
      margin-top: 14px; padding-top: 9px; border-top: 1px solid #cbd5e1;
      text-align: center; font-size: 9px; color: #475569; line-height: 1.5;
      break-inside: avoid; page-break-inside: avoid;
    }
    @media print {
      html, body { background: #ffffff !important; }
      .toolbar { display: none !important; }
      .print-margin-top { height: 12mm; }
      .print-margin-bottom { height: 12mm; }
      .sheet {
        border: none; border-radius: 0; box-shadow: none;
        padding: 0 14mm; margin: 0; max-width: 100%;
      }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div class="toolbar-note">
      <strong>Vista institucional lista para PDF.</strong> Para un documento limpio sin URL del navegador, selecciona <em>Guardar como PDF</em> y desactiva <em>Encabezados y pies de página</em> si tu navegador los muestra.
    </div>
    <div class="toolbar-actions">
      <button class="btn btn-secondary" onclick="window.close()">Cerrar</button>
      <button class="btn btn-primary" onclick="window.print()">Imprimir / Guardar PDF</button>
    </div>
  </div>

  <table class="print-frame" role="presentation">
    <thead><tr><td class="print-margin-top"></td></tr></thead>
    <tbody>
      <tr>
        <td>
          <article class="sheet">
            <div class="top-bar">
              <div style="min-width:0;flex:1;">
                <span class="badge">Hoteles de Venezuela · Vigencia Oficial ${escapeHtml(period)}</span>
                <h1>${escapeHtml(params.templateName)}</h1>
                <div style="font-size:10.5px;color:#475569;margin-top:4px;">
                  Entidad Suscriptora Principal: <strong>${escapeHtml(entity.legalName)}</strong> (${escapeHtml(entity.taxIdLabel)}: ${escapeHtml(entity.taxIdValue)})
                </div>
              </div>
              <div style="text-align:right;font-size:9.5px;color:#0e011f;flex-shrink:0;" class="mono">
                <div><strong>${escapeHtml(params.contractCode)}</strong></div>
                <div>Versión v${params.version || CONTRACT_LEGAL_SCHEMA_VERSION}</div>
                ${safeDate ? `<div>${escapeHtml(safeDate)}</div>` : ""}
              </div>
            </div>

            <div class="meta-grid">${metaHtml}</div>

            ${clausesHtml}

            <div class="signatures">
              <div class="sig-box">
                <div>
                  <div style="font-size:8.5px;font-weight:800;text-transform:uppercase;color:#9B00CC;">Por La Entidad Suscriptora Principal</div>
                  <div style="font-weight:800;margin-top:4px;">${escapeHtml(entity.legalName)}</div>
                  <div class="mono" style="color:#475569;font-size:9.5px;">${escapeHtml(entity.taxIdLabel)}: ${escapeHtml(entity.taxIdValue)}</div>
                  <div style="color:#475569;font-size:9.5px;margin-top:3px;">${escapeHtml(entity.address)}</div>
                </div>
                <div class="sig-line">Firma Autorizada y Sello Corporativo</div>
              </div>
              <div class="sig-box">
                <div>
                  <div style="font-size:8.5px;font-weight:800;text-transform:uppercase;color:#008f99;">Por El Establecimiento</div>
                  <div style="font-weight:800;font-size:10.5px;color:#0f172a;margin-top:4px;">${escapeHtml(establishmentDisplay)}</div>
                  <div class="sig-row">
                    <span class="sig-k">RIF / ID Fiscal:</span>
                    <span class="sig-v mono sig-nowrap">${escapeHtml(rifDisplay)}</span>
                  </div>
                  <div class="sig-row">
                    <span class="sig-k">Folio de Pre-Registro:</span>
                    <span class="sig-v mono sig-nowrap">${escapeHtml(folioDisplay)}</span>
                  </div>
                  <div class="sig-row">
                    <span class="sig-k">Representante Legal:</span>
                    <span class="sig-v">${escapeHtml(repDisplay)}</span>
                  </div>
                  <div class="sig-row">
                    <span class="sig-k">Cargo:</span>
                    <span class="sig-v">${escapeHtml(safeRole)}</span>
                  </div>
                  <div class="sig-row" style="color:#475569;font-size:9.5px;">
                    ${safeCity ? `${escapeHtml(safeCity)} · ` : ""}${safeDate ? `Fecha: ${escapeHtml(safeDate)}` : ""}
                  </div>
                </div>
                <div class="sig-line">Firma del Titular / Representante Legal y Sello</div>
              </div>
            </div>

            <footer>
              <div><strong>Trazabilidad Documental Oficial — Código ${escapeHtml(params.contractCode)} (v${params.version || CONTRACT_LEGAL_SCHEMA_VERSION}) · Vigencia ${escapeHtml(period)}</strong></div>
              <div>Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5, Venezuela) &amp; Hoteles de Venezuela LLC (Olathe, KS, EE. UU.) — Personas jurídicas independientes sin solidaridad pasiva automática.</div>
              <div>Verificación oficial: https://hotelesdevenezuela.com · ${escapeHtml(CORPORATE_EMAILS.alianzas)} · ${escapeHtml(CORPORATE_EMAILS.gerencia)}</div>
            </footer>
          </article>
        </td>
      </tr>
    </tbody>
    <tfoot><tr><td class="print-margin-bottom"></td></tr></tfoot>
  </table>
</body>
</html>`;

  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const blobUrl = URL.createObjectURL(blob);
  const win = window.open(blobUrl, "_blank", "width=960,height=1050");
  if (!win) {
    URL.revokeObjectURL(blobUrl);
    if (!params.silentFallback) {
      alert("Habilita las ventanas emergentes para abrir la vista previa / PDF del contrato.");
    }
    return false;
  }
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
  return true;
}

// =============================================================================
// PERSISTENCIA EN SUPABASE (site_settings HTTP 200) + RESPALDO LOCAL LIMPIO
// =============================================================================

function mergeWithUpgradedDefaults(
  savedTemplates: ContractTemplateRecord[]
): ContractTemplateRecord[] {
  if (!Array.isArray(savedTemplates) || savedTemplates.length === 0) {
    return DEFAULT_CONTRACT_TEMPLATES;
  }
  return DEFAULT_CONTRACT_TEMPLATES.map((defTpl) => {
    const existing = savedTemplates.find((t) => t.slug === defTpl.slug);
    // Si una plantilla guardada proviene del esquema v1 anterior al blindaje legal v2, promover v2 automáticamente
    if (!existing || (existing.version || 1) < CONTRACT_LEGAL_SCHEMA_VERSION) {
      return defTpl;
    }
    return existing;
  }).concat(
    savedTemplates.filter(
      (t) => !DEFAULT_CONTRACT_TEMPLATES.some((defTpl) => defTpl.slug === t.slug)
    )
  );
}

function readLocalTemplates(): ContractTemplateRecord[] {
  if (typeof window === "undefined") return DEFAULT_CONTRACT_TEMPLATES;
  try {
    const raw = localStorage.getItem(LOCAL_TEMPLATES_STORAGE_KEY);
    if (!raw) return DEFAULT_CONTRACT_TEMPLATES;
    const parsed = JSON.parse(raw);
    return mergeWithUpgradedDefaults(Array.isArray(parsed) ? parsed : []);
  } catch {
    return DEFAULT_CONTRACT_TEMPLATES;
  }
}

function writeLocalTemplates(list: ContractTemplateRecord[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_TEMPLATES_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

function readLocalIssuedContracts(): IssuedContractRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_CONTRACTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalIssuedContracts(list: IssuedContractRecord[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_CONTRACTS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

interface ContractsCloudState {
  templates: ContractTemplateRecord[];
  contracts: IssuedContractRecord[];
  updatedAt: string;
}

async function readContractsStateFromSupabase(): Promise<ContractsCloudState | null> {
  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("setting_value")
      .eq("setting_key", CONTRACTS_SITE_SETTINGS_KEY)
      .maybeSingle();

    if (error || !data?.setting_value) return null;
    const parsed =
      typeof data.setting_value === "string"
        ? JSON.parse(data.setting_value)
        : data.setting_value;
    if (!parsed || typeof parsed !== "object") return null;

    return {
      templates: mergeWithUpgradedDefaults(
        Array.isArray(parsed.templates) ? (parsed.templates as ContractTemplateRecord[]) : []
      ),
      contracts: Array.isArray(parsed.contracts)
        ? (parsed.contracts as IssuedContractRecord[])
        : [],
      updatedAt: String(parsed.updatedAt || new Date().toISOString()),
    };
  } catch {
    return null;
  }
}

async function writeContractsStateToSupabase(
  templates: ContractTemplateRecord[],
  contracts: IssuedContractRecord[]
): Promise<{ ok: boolean; error?: string }> {
  try {
    const { error } = await supabase.from("site_settings").upsert(
      {
        setting_key: CONTRACTS_SITE_SETTINGS_KEY,
        setting_value: JSON.stringify({
          templates,
          contracts: contracts.slice(0, 300),
          updatedAt: new Date().toISOString(),
        }),
      },
      { onConflict: "setting_key" }
    );
    return { ok: !error, error: error?.message };
  } catch (err: any) {
    return { ok: false, error: err?.message };
  }
}

export async function fetchContractTemplates(): Promise<{
  templates: ContractTemplateRecord[];
  source: "supabase" | "local";
}> {
  const remote = await readContractsStateFromSupabase();
  if (remote && remote.templates.length > 0) {
    writeLocalTemplates(remote.templates);
    return { templates: remote.templates, source: "supabase" };
  }
  return { templates: readLocalTemplates(), source: "local" };
}

export async function saveMasterContractTemplate(
  template: ContractTemplateRecord,
  actorEmail: string
): Promise<{ saved: ContractTemplateRecord; persistedToSupabase: boolean; error?: string }> {
  if (!isAuthorizedContractEditorEmail(actorEmail)) {
    throw new Error(
      "Permiso denegado: solo hotelesdevenezuela77@gmail.com y webmasterpro177@gmail.com pueden editar plantillas maestras."
    );
  }

  const nowIso = new Date().toISOString();
  const nextTemplate: ContractTemplateRecord = {
    ...template,
    version: Math.max(CONTRACT_LEGAL_SCHEMA_VERSION, template.version || 1) + 1,
    updated_by_email: normalizeAdminEmail(actorEmail),
    updated_at: nowIso,
  };

  const remote = await readContractsStateFromSupabase();
  const currentTemplates = remote?.templates || readLocalTemplates();
  const currentContracts = remote?.contracts || readLocalIssuedContracts();

  const updatedTemplates = currentTemplates.some((t) => t.slug === nextTemplate.slug)
    ? currentTemplates.map((t) => (t.slug === nextTemplate.slug ? nextTemplate : t))
    : [...currentTemplates, nextTemplate];

  writeLocalTemplates(updatedTemplates);
  const persisted = await writeContractsStateToSupabase(updatedTemplates, currentContracts);

  return {
    saved: nextTemplate,
    persistedToSupabase: persisted.ok,
    error: persisted.error,
  };
}

export async function fetchIssuedContracts(): Promise<{
  contracts: IssuedContractRecord[];
  source: "supabase" | "local";
}> {
  const remote = await readContractsStateFromSupabase();
  if (remote) {
    writeLocalIssuedContracts(remote.contracts);
    return { contracts: remote.contracts, source: "supabase" };
  }
  return { contracts: readLocalIssuedContracts(), source: "local" };
}

export async function upsertIssuedContract(params: {
  existingId?: string | null;
  contractCode: string;
  template: ContractTemplateRecord;
  form: ContractFormData;
  clauses: ContractClause[];
  status: ContractStatus;
  actorEmail: string;
  clausesWereEdited: boolean;
  sentAt?: string | null;
  emailLogId?: string | null;
}): Promise<{ saved: IssuedContractRecord; persistedToSupabase: boolean; error?: string }> {
  const {
    existingId,
    contractCode,
    template,
    form,
    clauses,
    status,
    actorEmail,
    clausesWereEdited,
    sentAt = null,
    emailLogId = null,
  } = params;

  const cleanActor = normalizeAdminEmail(actorEmail) || "equipo-comercial@hotelesdevenezuela.com";

  if (clausesWereEdited && !isAuthorizedContractEditorEmail(cleanActor)) {
    throw new Error(
      "Permiso denegado: solo hotelesdevenezuela77@gmail.com y webmasterpro177@gmail.com pueden editar cláusulas de un contrato."
    );
  }

  const sanitizedCorr = cleanResidualInternalValue(form.financialCorrelative).toUpperCase();
  const effectiveCorr =
    template.category === "servicios_saas" && /^HDV-EXO-/i.test(sanitizedCorr)
      ? ""
      : sanitizedCorr;

  const sanitizedForm: ContractFormData = {
    ...form,
    signingEntity: form.signingEntity || "webmasterpro_ve",
    establishmentName: cleanResidualInternalValue(form.establishmentName),
    rif: cleanResidualInternalValue(form.rif),
    contactName: cleanResidualInternalValue(form.contactName),
    contactRole: cleanResidualInternalValue(form.contactRole) || "Representante Legal",
    contactEmail: cleanResidualInternalValue(form.contactEmail),
    cityDestination: cleanResidualInternalValue(form.cityDestination),
    folio: cleanResidualInternalValue(form.folio).toUpperCase(),
    financialCorrelative: effectiveCorr,
  };

  const nowIso = new Date().toISOString();

  const remote = await readContractsStateFromSupabase();
  const currentTemplates = remote?.templates || readLocalTemplates();
  const currentContracts = remote?.contracts || readLocalIssuedContracts();
  const prevRecord = existingId ? currentContracts.find((c) => c.id === existingId) : null;

  // Garantía estricta de unicidad de código: nunca reutilizar el mismo código en contratos distintos
  const otherCodes = new Set(
    currentContracts
      .filter((c) => c.id !== existingId)
      .map((c) => String(c.contract_code || "").trim().toUpperCase())
      .filter(Boolean)
  );
  const normalizedIncomingCode = String(contractCode || "").trim().toUpperCase();
  const finalContractCode =
    !normalizedIncomingCode || (!prevRecord && otherCodes.has(normalizedIncomingCode)) || otherCodes.has(normalizedIncomingCode)
      ? generateContractCode(currentContracts.length, otherCodes)
      : normalizedIncomingCode;
  registerIssuedContractCode(finalContractCode);

  const privateLink = buildContractPrivateLink(template, sanitizedForm, undefined, finalContractCode);
  const renderedText = renderContractPlainText(
    template.name,
    clauses,
    sanitizedForm,
    finalContractCode
  );

  const saved: IssuedContractRecord = {
    id: existingId || `ctr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    contract_code: finalContractCode,
    folio: sanitizedForm.folio,
    financial_correlative: sanitizedForm.financialCorrelative,
    template_slug: template.slug,
    template_name: template.name,
    template_version: template.version || CONTRACT_LEGAL_SCHEMA_VERSION,
    establishment_id: sanitizedForm.establishmentId || null,
    establishment_name: sanitizedForm.establishmentName || "Establecimiento Aliado",
    rif: sanitizedForm.rif,
    contact_name: sanitizedForm.contactName,
    contact_role: sanitizedForm.contactRole,
    contact_email: sanitizedForm.contactEmail,
    contact_whatsapp: sanitizedForm.contactWhatsapp.trim(),
    city_destination: sanitizedForm.cityDestination,
    plan_or_quota: sanitizedForm.planOrQuota.trim(),
    capacity_limit: sanitizedForm.capacityLimit.trim(),
    issue_date: sanitizedForm.issueDate.trim(),
    status,
    data_snapshot: sanitizedForm,
    clauses_snapshot: clauses,
    rendered_text: renderedText,
    private_link: privateLink,
    version: prevRecord ? (prevRecord.version || 1) + 1 : 1,
    created_by_email: prevRecord?.created_by_email || cleanActor,
    last_edited_by_email: cleanActor,
    last_edited_at: nowIso,
    sent_at: sentAt ?? prevRecord?.sent_at ?? null,
    email_log_id: emailLogId ?? prevRecord?.email_log_id ?? null,
    created_at: prevRecord?.created_at || nowIso,
    updated_at: nowIso,
  };

  const nextContracts = [saved, ...currentContracts.filter((c) => c.id !== saved.id)];
  writeLocalIssuedContracts(nextContracts);
  const persisted = await writeContractsStateToSupabase(currentTemplates, nextContracts);

  return {
    saved,
    persistedToSupabase: persisted.ok,
    error: persisted.error,
  };
}

export async function updateIssuedContractStatus(
  id: string,
  status: ContractStatus,
  actorEmail: string
): Promise<{ persistedToSupabase: boolean }> {
  const nowIso = new Date().toISOString();
  const cleanActor = normalizeAdminEmail(actorEmail);
  const remote = await readContractsStateFromSupabase();
  const currentTemplates = remote?.templates || readLocalTemplates();
  const currentContracts = remote?.contracts || readLocalIssuedContracts();

  const updatedContracts = currentContracts.map((c) =>
    c.id === id
      ? {
          ...c,
          status,
          last_edited_by_email: cleanActor,
          last_edited_at: nowIso,
          updated_at: nowIso,
          sent_at: status === "enviado" ? nowIso : c.sent_at,
        }
      : c
  );

  writeLocalIssuedContracts(updatedContracts);
  const persisted = await writeContractsStateToSupabase(currentTemplates, updatedContracts);
  return { persistedToSupabase: persisted.ok };
}

export async function deleteIssuedContract(
  id: string,
  actorEmail: string
): Promise<{ persistedToSupabase: boolean }> {
  if (!isAuthorizedContractEditorEmail(actorEmail)) {
    throw new Error(
      "Permiso denegado: solo hotelesdevenezuela77@gmail.com y webmasterpro177@gmail.com pueden eliminar contratos emitidos."
    );
  }
  const remote = await readContractsStateFromSupabase();
  const currentTemplates = remote?.templates || readLocalTemplates();
  const currentContracts = remote?.contracts || readLocalIssuedContracts();
  const nextContracts = currentContracts.filter((c) => c.id !== id);

  writeLocalIssuedContracts(nextContracts);
  const persisted = await writeContractsStateToSupabase(currentTemplates, nextContracts);
  return { persistedToSupabase: persisted.ok };
}

export function stageContractEmailHandoff(payload: ContractEmailHandoffPayload) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(CONTRACT_EMAIL_HANDOFF_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

export function consumeContractEmailHandoff(): ContractEmailHandoffPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(CONTRACT_EMAIL_HANDOFF_STORAGE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(CONTRACT_EMAIL_HANDOFF_STORAGE_KEY);
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as ContractEmailHandoffPayload) : null;
  } catch {
    return null;
  }
}
