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
  };
  version: number;
  is_active: boolean;
  updated_by_email: string;
  updated_at: string;
}

export interface ContractFormData {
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
const LOCAL_TEMPLATES_STORAGE_KEY = "hdv_admin_contract_templates_v1";
const LOCAL_CONTRACTS_STORAGE_KEY = "hdv_admin_issued_contracts_v1";

export const DEFAULT_CONTRACT_TEMPLATES: ContractTemplateRecord[] = [
  {
    id: "tpl-alianza-top50-2027",
    slug: "alianza_top50_prestigio_2027",
    name: "Alianza Top 50 / Prestigio 2027",
    category: "alianza_top50",
    public_route: "/contrato-alianzas",
    effective_period: "2026–2027",
    summary:
      "Alianza preferencial para establecimientos seleccionados en el cupo unificado Top 50 Fundadores / Colección Prestigio 2027: 0% comisiones por captación directa y WhatsApp, exoneración de membresía base ($0.00), tope de cortesía de 50 unidades con escalado automático y Valoración de Google verificada exclusivamente por Hoteles de Venezuela.",
    clauses_json: [
      {
        number: "PRIMERA",
        title: "Identificación de las Partes",
        body: "Entre Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5, operación tecnológica en Venezuela) y Hoteles de Venezuela LLC (408 W Poplar St, Olathe, KS 66061, EE. UU.), denominadas conjuntamente HOTELES DE VENEZUELA; y por la otra parte {{RAZON_SOCIAL}}, RIF {{RIF}}, domiciliada en {{CIUDAD}}, representada por {{CONTACTO}} ({{CARGO}}), identificada con Folio de Pre-Registro {{FOLIO}} (en adelante EL ESTABLECIMIENTO ALIADO), se suscribe la presente Alianza Comercial.",
      },
      {
        number: "SEGUNDA",
        title: "Objeto y Beneficio Fundador (0% Comisiones · Exoneración Base $0.00)",
        body: "EL ESTABLECIMIENTO ALIADO queda incorporado al cupo unificado Top 50 Fundadores / Colección Prestigio 2027 bajo la modalidad {{PLAN_CUPO}} (correlativo {{CORRELATIVO}}), gozando de exoneración de membresía base ($0.00), 0% comisiones en captación directa y trato directo por WhatsApp y canales oficiales del establecimiento, conservando el 100% de cada reservación.",
      },
      {
        number: "TERCERA",
        title: "Límite de Capacidad de Cortesía (50 Unidades) y Escalado",
        body: "La cortesía del cupo fundador contempla un límite inicial de {{CAPACIDAD_LIMITE}} (parámetro estándar de hasta 50 unidades/habitaciones y 5 fotografías por unidad). Este límite se libera automáticamente al activar una membresía paga vigente en https://hotelesdevenezuela.com/membresias o mediante ampliación temporal de capacidad en tiempo real bajo demanda para temporadas altas o eventos especiales.",
      },
      {
        number: "CUARTA",
        title: "Gobernanza de Valoración Pública (Valoración de Google)",
        body: "La puntuación exhibida al público en tarjetas, directorios y ficha oficial se presenta únicamente bajo la etiqueta Valoración de Google y es verificada y actualizada de forma exclusiva por Hoteles de Venezuela. Queda estrictamente prohibida y bloqueada a nivel de sistema cualquier autocalificación por parte del establecimiento.",
      },
      {
        number: "QUINTA",
        title: "Vigencia 2026–2027, Propiedad Intelectual y Titularidad de Datos",
        body: "Este instrumento rige bajo la Vigencia Oficial 2026–2027 (validez inmediata desde diciembre de 2026 y cobertura continua durante 2027), respetando la plena trazabilidad de folios históricos 2026. El software, arquitectura multi-tenant y Sello Oficial HDV son propiedad intelectual exclusiva de Webmasterpro Entertainment Corporation, C.A. y Hoteles de Venezuela LLC; toda la data comercial, leads y reservas pertenecen exclusivamente a EL ESTABLECIMIENTO ALIADO.",
      },
      {
        number: "SEXTA",
        title: "Confidencialidad y Resguardo Logístico In Situ (Mutuo Acuerdo)",
        body: "Ambas partes resguardan la confidencialidad de credenciales, datos personales y condiciones preferenciales de esta alianza. Cuando se coordinen auditorías técnicas presenciales, inspecciones o producción audiovisual en sitio, cualquier apoyo logístico u hospedaje para el equipo técnico designado quedará sujeto estrictamente a disponibilidad del alojamiento, notificación previa y mutuo acuerdo escrito.",
      },
    ],
    default_metadata: {
      plan_or_quota: "Alianza Top 50 Fundadores / Prestigio 2027 (Exoneración Base $0.00)",
      capacity_limit:
        "Hasta 50 unidades/habitaciones y 5 fotos por unidad (escalado automático al activar plan pago o bajo demanda por evento/temporada)",
    },
    version: 1,
    is_active: true,
    updated_by_email: "hotelesdevenezuela77@gmail.com",
    updated_at: "2026-12-17T00:00:00Z",
  },
  {
    id: "tpl-general-servicios-2026-2027",
    slug: "contrato_general_servicios_2026_2027",
    name: "Contrato General de Servicios (2026–2027)",
    category: "servicios_saas",
    public_route: "/contrato",
    effective_period: "2026–2027",
    summary:
      "Contrato marco vigente 2026–2027 para membresías y planes SaaS comerciales (HDV Esencial, HDV Hoteles 3 y 4★ · $1 Diario, HDV Pro Fundador y HDV Elite Corporativo), 0% comisiones por reserva, SLA 99%, corresponsabilidad de información, política antispam y firmas.",
    clauses_json: [
      {
        number: "PRIMERA",
        title: "Objeto del Contrato y Modelo 0% Comisiones",
        body: "Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5, Venezuela) y Hoteles de Venezuela LLC (EE. UU.) proveen a {{RAZON_SOCIAL}} (RIF: {{RIF}}), ubicado en {{CIUDAD}} y representado por {{CONTACTO}} ({{CARGO}}), acceso a la plataforma SaaS, directorio certificado y posicionamiento orgánico SEO en Google bajo un modelo estricto de 0% comisiones por intermediación y trato directo por WhatsApp.",
      },
      {
        number: "SEGUNDA",
        title: "Planes SaaS Vigentes, Capacidad e Infraestructura",
        body: "El servicio se rige por el plan contratado {{PLAN_CUPO}} (referencia {{CORRELATIVO}} / Folio {{FOLIO}}) con capacidad {{CAPACIDAD_LIMITE}}, conforme a las tarifas vigentes en https://hotelesdevenezuela.com/membresias (modalidad Mensual o Anual). En caso de pauta publicitaria externa (Meta Ads o Google Ads), el presupuesto de inversión corre exclusivamente por cuenta del establecimiento.",
      },
      {
        number: "TERCERA",
        title: "Vigencia 2026–2027 y Ejecución de Recursos",
        body: "El presente contrato rige para la Vigencia Oficial 2026–2027 conforme al ciclo mensual o anual suscrito. Dada la asignación inmediata de licencias, infraestructura cloud y configuración técnica, los montos abonados por periodos activados constituyen fondos de ejecución definitiva no reembolsables por cancelación anticipada.",
      },
      {
        number: "CUARTA",
        title: "Propiedad Intelectual del Software y Titularidad de Datos",
        body: "El software, código fuente, arquitectura multi-tenant y Sello Oficial HDV son propiedad intelectual exclusiva de las Entidades Operadoras (licencia de uso no transferible mientras la membresía esté activa). Toda la data comercial, leads de WhatsApp y reservas generadas pertenecen exclusivamente al Establecimiento Abonado.",
      },
      {
        number: "QUINTA",
        title: "Garantía de Disponibilidad (SLA 99%) y Corresponsabilidad",
        body: "Las Entidades Operadoras garantizan una meta de disponibilidad del 99% con compensación proporcional ante interrupción técnica imputable superior a 48 horas continuas. El establecimiento responde por la veracidad y actualización oportuna de tarifas, fotos y servicios; la puntuación Valoración de Google es verificada y actualizada exclusivamente por Hoteles de Venezuela.",
      },
      {
        number: "SEXTA",
        title: "Política Antispam, Seguridad Forense y Resguardo Logístico",
        body: "Queda prohibido el envío de correo masivo no solicitado (Spam), scraping o uso ilícito de dominios y canales. Cualquier auditoría técnica presencial o apoyo logístico u hospedaje en sitio para personal técnico quedará sujeto estrictamente a disponibilidad del alojamiento, notificación previa y mutuo acuerdo escrito.",
      },
    ],
    default_metadata: {
      plan_or_quota: "HDV Pro · Cupo Fundador ($390/año · $39/mes · 0% comisiones)",
      capacity_limit: "Capacidad liberada según membresía SaaS activa (sin tope de habitaciones)",
    },
    version: 1,
    is_active: true,
    updated_by_email: "hotelesdevenezuela77@gmail.com",
    updated_at: "2026-12-17T00:00:00Z",
  },
];

function cleanResidualInternalValue(raw?: string | null): string {
  const val = String(raw || "").trim();
  if (!val) return "";
  if (
    /^webmasterpro(?:\d*@.*)?$/i.test(val) ||
    /^hotelesdevenezuela77@gmail\.com$/i.test(val) ||
    /^agente\s+de\s+ventas\b/i.test(val) ||
    /\bAG-(?:\d+|HDV|CUSTOM)\b/i.test(val)
  ) {
    return "";
  }
  return val;
}

export function interpolateContractText(raw: string, form: ContractFormData): string {
  const safeName = cleanResidualInternalValue(form.establishmentName);
  const safeRif = cleanResidualInternalValue(form.rif);
  const safeContact = cleanResidualInternalValue(form.contactName);
  const safeRole = cleanResidualInternalValue(form.contactRole);
  const safeCity = cleanResidualInternalValue(form.cityDestination);

  const vars: Record<string, string> = {
    "{{RAZON_SOCIAL}}": safeName || "[RAZÓN SOCIAL / ESTABLECIMIENTO]",
    "{{RIF}}": safeRif || "[RIF / ID FISCAL]",
    "{{CONTACTO}}": safeContact || "[REPRESENTANTE LEGAL]",
    "{{CARGO}}": safeRole || "Representante Autorizado",
    "{{CIUDAD}}": safeCity || "[CIUDAD / ESTADO]",
    "{{FOLIO}}": form.folio.trim().toUpperCase() || "HDV-PR-2026-____",
    "{{CORRELATIVO}}": form.financialCorrelative.trim().toUpperCase() || "HDV-EXO-2027-____",
    "{{PLAN_CUPO}}": form.planOrQuota.trim() || "[PLAN O CUPO ASIGNADO]",
    "{{CAPACIDAD_LIMITE}}": form.capacityLimit.trim() || "Hasta 50 unidades/habitaciones",
    "{{FECHA}}": form.issueDate.trim() || "____ / ____ / 2027",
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
  const lines: string[] = [
    `HOTELES DE VENEZUELA — ${templateName.toUpperCase()}`,
    `Código de Contrato: ${contractCode} | Vigencia Oficial: 2026–2027`,
    `Entidades Operadoras: Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5) & Hoteles de Venezuela LLC (USA)`,
    `Establecimiento: ${form.establishmentName || "[POR COMPLETAR]"} | RIF: ${form.rif || "[POR COMPLETAR]"}`,
    `Contacto: ${form.contactName || "[POR COMPLETAR]"} (${form.contactRole || "Representante"}) | Folio: ${form.folio || "N/A"}`,
    `Plan / Cupo: ${form.planOrQuota} | Capacidad: ${form.capacityLimit}`,
    `Fecha de Emisión: ${form.issueDate}`,
    "----------------------------------------------------------------------",
  ];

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
    "Por Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5) & Hoteles de Venezuela LLC",
    `Por ${form.establishmentName || "[ESTABLECIMIENTO]"} (${form.rif || "RIF"}) — ${form.contactName || "[REPRESENTANTE]"}`,
    `Fecha: ${form.issueDate}`
  );

  return lines.join("\n");
}

export function buildContractPrivateLink(
  template: Pick<ContractTemplateRecord, "public_route" | "category">,
  form: ContractFormData,
  originOverride?: string
): string {
  const origin =
    originOverride ||
    (typeof window !== "undefined" ? window.location.origin : "https://hotelesdevenezuela.com");
  const basePath = template.public_route || (template.category === "alianza_top50" ? "/contrato-alianzas" : "/contrato");
  const params = new URLSearchParams();

  if (form.establishmentName.trim()) params.set("razon_social", form.establishmentName.trim());
  if (form.rif.trim()) params.set("rif", form.rif.trim());
  if (form.folio.trim()) params.set("folio", form.folio.trim().toUpperCase());
  if (form.financialCorrelative.trim() && !form.financialCorrelative.includes("____")) {
    params.set("exo", form.financialCorrelative.trim().toUpperCase());
  }
  if (form.contactName.trim()) params.set("representante", form.contactName.trim());
  if (form.contactRole.trim()) params.set("cargo", form.contactRole.trim());
  if (form.cityDestination.trim()) params.set("ciudad", form.cityDestination.trim());
  if (form.issueDate.trim()) params.set("fecha", form.issueDate.trim());

  const qs = params.toString();
  return `${origin}${basePath}${qs ? `?${qs}` : ""}`;
}

export function generateContractCode(existingCount: number): string {
  const year = Math.max(2026, new Date().getFullYear());
  const seq = String(existingCount + 1).padStart(4, "0");
  const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `HDV-CTR-${year}-${seq}-${rand}`;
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
 * Abre una vista imprimible A4 limpia lista para guardar como PDF con las cláusulas
 * exactas del contrato (incluyendo personalizaciones editadas por usuarios autorizados).
 */
export function openPrintableContractPdf(params: {
  contractCode: string;
  templateName: string;
  effectivePeriod?: string;
  form: ContractFormData;
  clauses: ContractClause[];
  version?: number;
}) {
  if (typeof window === "undefined") return;
  const win = window.open("", "_blank", "width=960,height=1050");
  if (!win) {
    alert("Habilita las ventanas emergentes para abrir la vista previa / PDF del contrato.");
    return;
  }

  const period = params.effectivePeriod || "2026–2027";
  const clausesHtml = params.clauses
    .map(
      (c) => `
      <section class="clause">
        <h2>${escapeHtml(c.number)}: ${escapeHtml(c.title)}</h2>
        <p>${escapeHtml(interpolateContractText(c.body, params.form)).replace(/\n/g, "<br/>")}</p>
      </section>`
    )
    .join("\n");

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(params.contractCode)} — ${escapeHtml(params.templateName)}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm 14mm 15mm 14mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0; padding: 24px;
      background: #f1f5f9;
      color: #0f172a;
      font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .toolbar {
      max-width: 820px; margin: 0 auto 16px auto;
      display: flex; justify-content: flex-end; gap: 10px;
    }
    .btn {
      padding: 10px 18px; border-radius: 10px; border: 0; cursor: pointer;
      font-weight: 800; font-size: 12px; letter-spacing: 0.4px;
    }
    .btn-primary { background: #0e011f; color: #ffffff; }
    .btn-secondary { background: #e2e8f0; color: #0f172a; }
    .sheet {
      max-width: 820px; margin: 0 auto; background: #ffffff;
      border: 1px solid #e2e8f0; border-radius: 16px; padding: 34px 38px;
      box-shadow: 0 12px 32px rgba(15, 23, 42, 0.08);
    }
    .top-bar {
      display: flex; justify-content: space-between; align-items: flex-start;
      border-bottom: 2px solid #0e011f; padding-bottom: 14px; margin-bottom: 18px; gap: 16px;
    }
    .badge {
      display: inline-block; font-size: 10px; font-weight: 800; text-transform: uppercase;
      letter-spacing: 1px; color: #9B00CC; margin-bottom: 4px;
    }
    h1 {
      margin: 0; font-size: 21px; line-height: 1.25; color: #0f172a;
      font-family: Georgia, 'Playfair Display', serif;
      font-variant-numeric: lining-nums;
    }
    .meta-grid {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;
      background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px;
      padding: 12px 14px; margin-bottom: 18px; font-size: 11px;
    }
    .meta-label { display: block; font-size: 9px; font-weight: 800; text-transform: uppercase; color: #64748b; }
    .meta-val { font-weight: 800; color: #0f172a; margin-top: 2px; display: block; word-break: break-word; }
    .clause {
      border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 15px;
      margin-bottom: 10px; break-inside: avoid; page-break-inside: avoid;
    }
    .clause h2 {
      margin: 0 0 6px 0; font-size: 13px; color: #0e011f;
      font-family: Georgia, 'Playfair Display', serif;
    }
    .clause p { margin: 0; font-size: 11.5px; line-height: 1.62; color: #1e293b; }
    .signatures {
      display: grid; grid-template-columns: 1fr 1fr; gap: 18px;
      margin-top: 22px; break-inside: avoid; page-break-inside: avoid;
    }
    .sig-box {
      border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px 16px; min-height: 136px;
      display: flex; flex-direction: column; justify-content: space-between; font-size: 11px;
    }
    .sig-line {
      border-top: 1px solid #64748b; padding-top: 6px; margin-top: 34px;
      font-size: 10px; color: #475569; font-weight: 600;
    }
    footer {
      margin-top: 18px; padding-top: 10px; border-top: 1px solid #cbd5e1;
      text-align: center; font-size: 10px; color: #475569;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .toolbar { display: none !important; }
      .sheet { border: none; border-radius: 0; box-shadow: none; padding: 0; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button class="btn btn-secondary" onclick="window.close()">Cerrar</button>
    <button class="btn btn-primary" onclick="window.print()">Imprimir / Guardar PDF</button>
  </div>
  <article class="sheet">
    <div class="top-bar">
      <div>
        <span class="badge">Hoteles de Venezuela · Vigencia Oficial ${escapeHtml(period)}</span>
        <h1>${escapeHtml(params.templateName)}</h1>
        <div style="font-size:11px;color:#475569;margin-top:4px;">
          Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5) &amp; Hoteles de Venezuela LLC (USA)
        </div>
      </div>
      <div style="text-align:right;font-size:10px;font-family:monospace;color:#0e011f;">
        <div><strong>${escapeHtml(params.contractCode)}</strong></div>
        <div>Versión v${params.version || 1}</div>
        <div>${escapeHtml(params.form.issueDate)}</div>
      </div>
    </div>

    <div class="meta-grid">
      <div><span class="meta-label">Establecimiento / Razón Social</span><span class="meta-val">${escapeHtml(params.form.establishmentName || "[POR COMPLETAR]")}</span></div>
      <div><span class="meta-label">RIF / ID Fiscal</span><span class="meta-val">${escapeHtml(params.form.rif || "[POR COMPLETAR]")}</span></div>
      <div><span class="meta-label">Folio de Pre-Registro</span><span class="meta-val" style="font-family:monospace;">${escapeHtml(params.form.folio || "N/A")}</span></div>
      <div><span class="meta-label">Contacto / Cargo</span><span class="meta-val">${escapeHtml(params.form.contactName || "[POR COMPLETAR]")} (${escapeHtml(params.form.contactRole || "Representante")})</span></div>
      <div><span class="meta-label">Plan / Cupo</span><span class="meta-val">${escapeHtml(params.form.planOrQuota || "N/A")}</span></div>
      <div><span class="meta-label">Capacidad / Límite</span><span class="meta-val">${escapeHtml(params.form.capacityLimit || "Estándar")}</span></div>
    </div>

    ${clausesHtml}

    <div class="signatures">
      <div class="sig-box">
        <div>
          <div style="font-size:9px;font-weight:800;text-transform:uppercase;color:#9B00CC;">Por Las Entidades Operadoras</div>
          <div style="font-weight:800;margin-top:4px;">Webmasterpro Entertainment Corporation, C.A.</div>
          <div style="font-family:monospace;color:#475569;">RIF: J-40505778-5 · Venezuela</div>
          <div style="font-weight:800;margin-top:6px;">Hoteles de Venezuela LLC</div>
          <div style="color:#475569;">hotelesdevenezuela.com · USA</div>
        </div>
        <div class="sig-line">Firma Autorizada y Sello Oficial HDV</div>
      </div>
      <div class="sig-box">
        <div>
          <div style="font-size:9px;font-weight:800;text-transform:uppercase;color:#009fb0;">Por El Establecimiento</div>
          <div style="font-weight:800;margin-top:4px;">${escapeHtml(params.form.establishmentName || "[ESTABLECIMIENTO]")}</div>
          <div style="font-family:monospace;color:#475569;">RIF: ${escapeHtml(params.form.rif || "[RIF]")} · Folio: ${escapeHtml(params.form.folio || "N/A")}</div>
          <div style="margin-top:6px;">Representante: <strong>${escapeHtml(params.form.contactName || "[NOMBRE]")}</strong></div>
          <div style="color:#475569;">Fecha: ${escapeHtml(params.form.issueDate)}</div>
        </div>
        <div class="sig-line">Firma del Titular / Representante Legal y Sello</div>
      </div>
    </div>

    <footer>
      © ${escapeHtml(period)} Hoteles de Venezuela LLC y Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5) ·
      Verificación: https://hotelesdevenezuela.com · ${escapeHtml(CORPORATE_EMAILS.alianzas)}
    </footer>
  </article>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

// =============================================================================
// PERSISTENCIA EN SUPABASE + RESPALDO LOCAL LIMPIO
// =============================================================================

function readLocalTemplates(): ContractTemplateRecord[] {
  if (typeof window === "undefined") return DEFAULT_CONTRACT_TEMPLATES;
  try {
    const raw = localStorage.getItem(LOCAL_TEMPLATES_STORAGE_KEY);
    if (!raw) return DEFAULT_CONTRACT_TEMPLATES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_CONTRACT_TEMPLATES;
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

export async function fetchContractTemplates(): Promise<{
  templates: ContractTemplateRecord[];
  source: "supabase" | "local";
}> {
  try {
    const { data, error } = await supabase
      .from("contract_templates")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: true });

    if (!error && Array.isArray(data) && data.length > 0) {
      const normalized = (data as any[]).map((row) => ({
        id: String(row.id),
        slug: String(row.slug),
        name: String(row.name),
        category: (row.category === "servicios_saas" ? "servicios_saas" : "alianza_top50") as ContractCategory,
        public_route: String(row.public_route || "/contrato-alianzas"),
        effective_period: String(row.effective_period || "2026–2027"),
        summary: String(row.summary || ""),
        clauses_json: Array.isArray(row.clauses_json) ? (row.clauses_json as ContractClause[]) : [],
        default_metadata: (row.default_metadata || {}) as {
          plan_or_quota?: string;
          capacity_limit?: string;
        },
        version: Number(row.version || 1),
        is_active: Boolean(row.is_active ?? true),
        updated_by_email: String(row.updated_by_email || ""),
        updated_at: String(row.updated_at || new Date().toISOString()),
      }));
      writeLocalTemplates(normalized);
      return { templates: normalized, source: "supabase" };
    }
  } catch {
    // fallback limpio sin romper UI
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
  const nextLocal: ContractTemplateRecord = {
    ...template,
    version: (template.version || 1) + 1,
    updated_by_email: normalizeAdminEmail(actorEmail),
    updated_at: nowIso,
  };

  try {
    const { data, error } = await supabase
      .from("contract_templates")
      .upsert(
        {
          slug: template.slug,
          name: template.name,
          category: template.category,
          public_route: template.public_route,
          effective_period: template.effective_period,
          summary: template.summary,
          clauses_json: template.clauses_json,
          default_metadata: template.default_metadata,
          is_active: true,
          updated_by_email: normalizeAdminEmail(actorEmail),
        },
        { onConflict: "slug" }
      )
      .select("*")
      .maybeSingle();

    if (!error && data) {
      const merged: ContractTemplateRecord = {
        ...nextLocal,
        id: String((data as any).id || nextLocal.id),
        version: Number((data as any).version || nextLocal.version),
        updated_at: String((data as any).updated_at || nowIso),
      };
      const all = readLocalTemplates().map((t) => (t.slug === merged.slug ? merged : t));
      writeLocalTemplates(all);
      return { saved: merged, persistedToSupabase: true };
    }

    const all = readLocalTemplates().map((t) => (t.slug === nextLocal.slug ? nextLocal : t));
    writeLocalTemplates(all);
    return {
      saved: nextLocal,
      persistedToSupabase: false,
      error: error?.message,
    };
  } catch (err: any) {
    const all = readLocalTemplates().map((t) => (t.slug === nextLocal.slug ? nextLocal : t));
    writeLocalTemplates(all);
    return {
      saved: nextLocal,
      persistedToSupabase: false,
      error: err?.message,
    };
  }
}

export async function fetchIssuedContracts(): Promise<{
  contracts: IssuedContractRecord[];
  source: "supabase" | "local";
}> {
  try {
    const { data, error } = await supabase
      .from("issued_contracts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);

    if (!error && Array.isArray(data)) {
      const normalized = data as IssuedContractRecord[];
      writeLocalIssuedContracts(normalized);
      return { contracts: normalized, source: "supabase" };
    }
  } catch {
    // fallback limpio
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

  const nowIso = new Date().toISOString();
  const privateLink = buildContractPrivateLink(template, form);
  const renderedText = renderContractPlainText(template.name, clauses, form, contractCode);

  const payload = {
    contract_code: contractCode,
    folio: form.folio.trim().toUpperCase() || "",
    financial_correlative: form.financialCorrelative.trim().toUpperCase() || "",
    template_slug: template.slug,
    template_name: template.name,
    template_version: template.version || 1,
    establishment_id: form.establishmentId || null,
    establishment_name: form.establishmentName.trim() || "Establecimiento Sin Nombre",
    rif: form.rif.trim(),
    contact_name: form.contactName.trim(),
    contact_role: form.contactRole.trim(),
    contact_email: form.contactEmail.trim(),
    contact_whatsapp: form.contactWhatsapp.trim(),
    city_destination: form.cityDestination.trim(),
    plan_or_quota: form.planOrQuota.trim(),
    capacity_limit: form.capacityLimit.trim(),
    issue_date: form.issueDate.trim(),
    status,
    data_snapshot: form,
    clauses_snapshot: clauses,
    rendered_text: renderedText,
    private_link: privateLink,
    last_edited_by_email: cleanActor,
    last_edited_at: nowIso,
    sent_at: sentAt,
    email_log_id: emailLogId,
  };

  try {
    const query = existingId
      ? supabase
          .from("issued_contracts")
          .update(payload)
          .eq("id", existingId)
          .select("*")
          .maybeSingle()
      : supabase
          .from("issued_contracts")
          .insert({
            ...payload,
            created_by_email: cleanActor,
            version: 1,
          })
          .select("*")
          .maybeSingle();

    const { data, error } = await query;
    if (!error && data) {
      const saved = data as IssuedContractRecord;
      const prev = readLocalIssuedContracts().filter((c) => c.id !== saved.id);
      writeLocalIssuedContracts([saved, ...prev]);
      return { saved, persistedToSupabase: true };
    }

    // Fallback local si la tabla aún no fue migrada en Supabase
    const localList = readLocalIssuedContracts();
    const prevRecord = existingId ? localList.find((c) => c.id === existingId) : null;
    const localSaved: IssuedContractRecord = {
      id: existingId || `local-ctr-${Date.now()}`,
      ...payload,
      version: prevRecord ? (prevRecord.version || 1) + 1 : 1,
      created_by_email: prevRecord?.created_by_email || cleanActor,
      created_at: prevRecord?.created_at || nowIso,
      updated_at: nowIso,
    };
    writeLocalIssuedContracts([
      localSaved,
      ...localList.filter((c) => c.id !== localSaved.id),
    ]);
    return {
      saved: localSaved,
      persistedToSupabase: false,
      error: error?.message,
    };
  } catch (err: any) {
    const localList = readLocalIssuedContracts();
    const prevRecord = existingId ? localList.find((c) => c.id === existingId) : null;
    const localSaved: IssuedContractRecord = {
      id: existingId || `local-ctr-${Date.now()}`,
      ...payload,
      version: prevRecord ? (prevRecord.version || 1) + 1 : 1,
      created_by_email: prevRecord?.created_by_email || cleanActor,
      created_at: prevRecord?.created_at || nowIso,
      updated_at: nowIso,
    };
    writeLocalIssuedContracts([
      localSaved,
      ...localList.filter((c) => c.id !== localSaved.id),
    ]);
    return {
      saved: localSaved,
      persistedToSupabase: false,
      error: err?.message,
    };
  }
}

export async function updateIssuedContractStatus(
  id: string,
  status: ContractStatus,
  actorEmail: string
): Promise<{ persistedToSupabase: boolean }> {
  const nowIso = new Date().toISOString();
  const cleanActor = normalizeAdminEmail(actorEmail);
  const patch: Record<string, unknown> = {
    status,
    last_edited_by_email: cleanActor,
    last_edited_at: nowIso,
  };
  if (status === "enviado") {
    patch.sent_at = nowIso;
  }

  try {
    const { error } = await supabase.from("issued_contracts").update(patch).eq("id", id);
    const local = readLocalIssuedContracts().map((c) =>
      c.id === id
        ? {
            ...c,
            status,
            last_edited_by_email: cleanActor,
            last_edited_at: nowIso,
            sent_at: status === "enviado" ? nowIso : c.sent_at,
          }
        : c
    );
    writeLocalIssuedContracts(local);
    return { persistedToSupabase: !error };
  } catch {
    const local = readLocalIssuedContracts().map((c) =>
      c.id === id ? { ...c, status, last_edited_by_email: cleanActor, last_edited_at: nowIso } : c
    );
    writeLocalIssuedContracts(local);
    return { persistedToSupabase: false };
  }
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
  try {
    const { error } = await supabase.from("issued_contracts").delete().eq("id", id);
    writeLocalIssuedContracts(readLocalIssuedContracts().filter((c) => c.id !== id));
    return { persistedToSupabase: !error };
  } catch {
    writeLocalIssuedContracts(readLocalIssuedContracts().filter((c) => c.id !== id));
    return { persistedToSupabase: false };
  }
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
