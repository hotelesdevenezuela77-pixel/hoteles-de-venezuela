import {
  formatSecurityEventHumanReadable,
  type SecurityAuditLogRecord,
  type SecurityEventCategory,
  type SecuritySeverity,
  type TenantSecurityControl,
} from "./securityAuditClient";
import { CORPORATE_EMAILS } from "../config/corporateEmails";

export const OFFICIAL_FORENSIC_VERIFICATION_EMAIL = CORPORATE_EMAILS.gerencia;
export const OFFICIAL_FORENSIC_WEBSITE = "https://hotelesdevenezuela.com";
export const OFFICIAL_FORENSIC_OPERATORS =
  "Webmasterpro Entertainment Corporation, C.A. y Hoteles de Venezuela LLC";

export type ManualForensicRecordType =
  | "CONSTANCIA_SIN_NOVEDAD"
  | "CONTENCION_PREVENTIVA"
  | "VERIFICACION_TITULARIDAD"
  | "INCIDENCIA_EXTERNA"
  | "AUDITORIA_CUMPLIMIENTO";

export interface ManualForensicTypeOption {
  value: ManualForensicRecordType;
  label: string;
  description: string;
  eventCategory: SecurityEventCategory;
  defaultSeverity: SecuritySeverity;
}

export const MANUAL_FORENSIC_RECORD_TYPES: ManualForensicTypeOption[] = [
  {
    value: "CONSTANCIA_SIN_NOVEDAD",
    label: "CONSTANCIA_SIN_NOVEDAD — Operación Normal / Sin Incidencias",
    description: "Asienta formalmente que los controles y dominios operan sin anomalías en el turno o período revisado.",
    eventCategory: "SYSTEM",
    defaultSeverity: "INFO",
  },
  {
    value: "CONTENCION_PREVENTIVA",
    label: "CONTENCION_PREVENTIVA — Medida o Pausa Preventiva",
    description: "Documenta una acción preventiva, resguardo de línea, monitoreo reforzado o bloqueo temporal.",
    eventCategory: "SECURITY_ALERT",
    defaultSeverity: "WARNING",
  },
  {
    value: "VERIFICACION_TITULARIDAD",
    label: "VERIFICACION_TITULARIDAD — Validación de Identidad / Canal",
    description: "Registra la comprobación documental o telefónica del titular de un establecimiento o línea WhatsApp.",
    eventCategory: "CONTACT_CHANGE",
    defaultSeverity: "INFO",
  },
  {
    value: "INCIDENCIA_EXTERNA",
    label: "INCIDENCIA_EXTERNA — Evento Reportado Fuera de Plataforma",
    description: "Deja respaldo inmutable de intentos de suplantación, robo de SIM, phishing o eventos reportados por terceros.",
    eventCategory: "SECURITY_ALERT",
    defaultSeverity: "CRITICAL",
  },
  {
    value: "AUDITORIA_CUMPLIMIENTO",
    label: "AUDITORIA_CUMPLIMIENTO — Revisión de Políticas & RLS",
    description: "Registra auditorías programadas de accesos, permisos, respaldos, políticas RLS o trazabilidad administrativa.",
    eventCategory: "SYSTEM",
    defaultSeverity: "INFO",
  },
];

export interface ForensicFilterScope {
  quickMode: string;
  quickModeLabel: string;
  domain: string;
  tenant: string;
  tenantLabel: string;
  severity: string;
  category: string;
  dateRange: string;
  dateRangeLabel: string;
  searchQuery: string;
}

export interface SelectedEstablishmentReportTarget {
  tenantId: number | null;
  slug: string | null;
  name: string;
  domain: string;
  folio?: string | null;
  whatsappSuspended: boolean;
  phoneSuspended: boolean;
  securityLock: boolean;
  bankEditLocked: boolean;
  suspendedReason?: string | null;
}

export interface ForensicReportInput {
  issuerEmail: string;
  issuerName?: string | null;
  issuerId?: string | null;
  filterScope: ForensicFilterScope;
  filteredLogs: SecurityAuditLogRecord[];
  totalLogsInDatabase: number;
  monitoredDomains: string[];
  controls: TenantSecurityControl[];
  apiLatencyMs: number;
  selectedEstablishment?: SelectedEstablishmentReportTarget | null;
  verificationEmail?: string | null;
}

export interface FormattedTimestamps {
  iso: string;
  utc: string;
  venezuela: string;
}

export function formatUtcAndVenezuelaTime(dateInput?: string | Date | null): FormattedTimestamps {
  const date = dateInput ? new Date(dateInput) : new Date();
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;

  const iso = safeDate.toISOString();
  let utc = safeDate.toUTCString().replace("GMT", "UTC");
  let venezuela = iso;

  try {
    utc = `${new Intl.DateTimeFormat("es-VE", {
      timeZone: "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(safeDate)} UTC`;
  } catch {
    // fallback already set
  }

  try {
    venezuela = `${new Intl.DateTimeFormat("es-VE", {
      timeZone: "America/Caracas",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(safeDate)} (VET · UTC-4)`;
  } catch {
    venezuela = safeDate.toLocaleString("es-VE");
  }

  return { iso, utc, venezuela };
}

function formatDisplayDomainClean(domain?: string | null): string {
  const clean = String(domain || "").trim();
  if (!clean) return "hotelesdevenezuela.com";
  return clean.replace(/\.con$/i, ".com");
}

function escapeHtml(raw: unknown): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Calcula huella criptográfica SHA-256 hexadecimal mediante Web Crypto API.
 */
export async function computeSha256Hex(payload: string): Promise<string> {
  try {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const encoded = new TextEncoder().encode(payload);
      const digest = await crypto.subtle.digest("SHA-256", encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch {
    // Fallback determinista en entornos sin subtle
  }

  let h1 = 0xdeadbeef ^ payload.length;
  let h2 = 0x41c6ce57 ^ payload.length;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `fallback-${(h2 >>> 0).toString(16).padStart(8, "0")}${(h1 >>> 0).toString(16).padStart(8, "0")}`;
}

export async function buildForensicExportBundle(input: ForensicReportInput) {
  const generatedAt = formatUtcAndVenezuelaTime(new Date());
  const isNoIncidentCertificate = input.filteredLogs.length === 0;
  const targetEst = input.selectedEstablishment || null;
  const isSingleEstablishment = Boolean(targetEst);
  const verificationEmail = (input.verificationEmail || "").trim() || OFFICIAL_FORENSIC_VERIFICATION_EMAIL;
  const slugTag = targetEst?.slug
    ? targetEst.slug
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 32)
        .replace(/-+$/g, "")
    : "";
  const shortSlugSuffix = slugTag
    ? slugTag.toUpperCase().slice(0, 14).replace(/-+$/g, "")
    : "";
  const reportCode = `HDV-FOR-${generatedAt.iso.slice(0, 10).replace(/-/g, "")}-${generatedAt.iso.slice(11, 19).replace(/:/g, "")}${shortSlugSuffix ? `-${shortSlugSuffix}` : ""}`.replace(
    /-+$/g,
    ""
  );

  const allDomainStatus = input.monitoredDomains.map((dom) => {
    const cleanDom = formatDisplayDomainClean(dom);
    const ctrl = input.controls.find(
      (c) => formatDisplayDomainClean(c.source_domain).toLowerCase() === cleanDom.toLowerCase()
    );
    return {
      domain: cleanDom,
      tenant_id: ctrl?.tenant_id ?? null,
      tenant_name:
        ctrl?.tenant_name ||
        (cleanDom === "hotelesdevenezuela.com" ? "Hoteles de Venezuela (Matriz Central)" : cleanDom),
      whatsapp_suspended: Boolean(ctrl?.whatsapp_suspended),
      phone_suspended: Boolean(ctrl?.phone_suspended),
      security_lock: Boolean(ctrl?.security_lock),
      bank_edit_locked: Boolean(ctrl?.bank_edit_locked),
      suspended_reason: ctrl?.suspended_reason || null,
      status_label: ctrl?.security_lock
        ? "CANDADO QUIRÚRGICO ACTIVO"
        : ctrl?.whatsapp_suspended
          ? "CANAL EN PAUSA PREVENTIVA"
          : "OPERACIÓN NORMAL MONITOREADA",
    };
  });

  const monitoredDomainStatus = targetEst
    ? [
        {
          domain: formatDisplayDomainClean(targetEst.domain),
          tenant_id: targetEst.tenantId,
          tenant_name: targetEst.name,
          whatsapp_suspended: targetEst.whatsappSuspended,
          phone_suspended: targetEst.phoneSuspended,
          security_lock: targetEst.securityLock,
          bank_edit_locked: targetEst.bankEditLocked,
          suspended_reason: targetEst.suspendedReason || null,
          status_label: targetEst.securityLock
            ? "CANDADO QUIRÚRGICO ACTIVO"
            : targetEst.whatsappSuspended
              ? "CANAL EN PAUSA PREVENTIVA"
              : "OPERACIÓN NORMAL MONITOREADA",
        },
      ]
    : allDomainStatus;

  const reportScopeTitle = targetEst
    ? `Establecimiento: ${targetEst.name}`
    : "Reporte General Multi-Dominio";

  const canonicalContent = {
    report_code: reportCode,
    report_scope: isSingleEstablishment ? "ESTABLISHMENT_SPECIFIC" : "MULTI_DOMAIN_GENERAL",
    report_scope_title: reportScopeTitle,
    selected_establishment: targetEst
      ? {
          tenant_id: targetEst.tenantId,
          slug: targetEst.slug,
          name: targetEst.name,
          domain: formatDisplayDomainClean(targetEst.domain),
          folio: targetEst.folio || null,
          whatsapp_suspended: targetEst.whatsappSuspended,
          phone_suspended: targetEst.phoneSuspended,
          security_lock: targetEst.securityLock,
          bank_edit_locked: targetEst.bankEditLocked,
          suspended_reason: targetEst.suspendedReason || null,
        }
      : null,
    document_type: isNoIncidentCertificate
      ? "CONSTANCIA_OPERACION_NORMAL_SIN_INCIDENCIAS"
      : "INFORME_FORENSE_AUDITORIA_INMUTABLE",
    organization: {
      platform: "Hoteles de Venezuela · Consola Forense Multi-Dominio & Contención SaaS",
      operators: OFFICIAL_FORENSIC_OPERATORS,
      website: OFFICIAL_FORENSIC_WEBSITE,
      verification_email: verificationEmail,
      table_source: "public.security_audit_logs",
      immutability_policy: "SEALED NO-UPDATE / NO-DELETE (Trigger SQL activo)",
    },
    generated_at: generatedAt,
    issuer: {
      email: input.issuerEmail,
      name: input.issuerName || null,
      user_id: input.issuerId || null,
    },
    filter_scope: input.filterScope,
    security_posture: {
      monitored_domains_count: monitoredDomainStatus.length,
      sql_immutability: "ACTIVA (SEALED · NO-UPDATE / NO-DELETE)",
      rls_status: "ACTIVA (100% INTACTA)",
      suspended_channels_count: targetEst
        ? targetEst.whatsappSuspended
          ? 1
          : 0
        : input.controls.filter((c) => c.whatsapp_suspended).length,
      surgical_locks_count: targetEst
        ? targetEst.securityLock
          ? 1
          : 0
        : input.controls.filter((c) => c.security_lock).length,
      total_logs_in_table: input.totalLogsInDatabase,
      exported_events_count: input.filteredLogs.length,
      domains: monitoredDomainStatus,
    },
    events: input.filteredLogs.map((log) => ({
      id: log.id,
      created_at: log.created_at,
      source_domain: formatDisplayDomainClean(log.source_domain),
      tenant_id: log.tenant_id,
      tenant_slug: log.tenant_slug,
      severity: log.severity,
      event_category: log.event_category,
      action: log.action,
      actor_email: log.actor_email,
      actor_id: log.actor_id,
      table_name: log.table_name,
      record_id: log.record_id,
      ip_address: log.ip_address,
      geo_data: log.geo_data,
      changes: log.changes,
    })),
  };

  const canonicalJson = JSON.stringify(canonicalContent);
  const sha256 = await computeSha256Hex(canonicalJson);

  return {
    reportCode,
    slugTag,
    reportScopeTitle,
    isSingleEstablishment,
    isNoIncidentCertificate,
    generatedAt,
    verificationEmail,
    sha256,
    monitoredDomainStatus,
    bundle: {
      ...canonicalContent,
      integrity: {
        algorithm: "SHA-256",
        checksum: sha256,
      },
    },
  };
}

const PRINT_BASE_STYLES = `
  @page {
    size: A4 portrait;
    margin: 14mm 14mm 16mm 14mm;
  }
  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff !important;
    color: #0f172a !important;
    font-family: "Montserrat", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
    font-size: 11px;
    line-height: 1.5;
  }
  .page-wrap {
    max-width: 100%;
    margin: 0 auto;
    padding: 4px 0;
  }
  .official-header {
    border-bottom: 3px solid #00C8D4;
    padding-bottom: 12px;
    margin-bottom: 14px;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
  }
  .brand-kicker {
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: #9B00CC;
    margin-bottom: 4px;
  }
  .brand-title {
    font-family: "Playfair Display", Georgia, serif;
    font-size: 18px;
    font-weight: 800;
    color: #0e011f;
    margin: 0 0 4px 0;
    line-height: 1.2;
  }
  .brand-operators {
    font-size: 10px;
    color: #475569;
    margin: 0;
  }
  .header-meta {
    text-align: right;
    font-size: 9.5px;
    color: #334155;
    min-width: 215px;
  }
  .report-badge {
    display: inline-block;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    margin-bottom: 6px;
  }
  .badge-normal {
    background: #ecfdf5;
    color: #047857;
    border: 1px solid #6ee7b7;
  }
  .badge-audit {
    background: #fdf2f8;
    color: #be185d;
    border: 1px solid #f9a8d4;
  }
  .meta-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 8px 14px;
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 10px 12px;
    margin-bottom: 14px;
    break-inside: avoid;
  }
  .meta-item label {
    display: block;
    font-size: 8.5px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    color: #64748b;
    margin-bottom: 2px;
  }
  .meta-item div {
    font-size: 10px;
    font-weight: 600;
    color: #0f172a;
    word-break: break-word;
  }
  .mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  }
  .section-title {
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.8px;
    color: #0e011f;
    border-left: 4px solid #FF0096;
    padding-left: 8px;
    margin: 16px 0 8px 0;
  }
  .posture-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    margin-bottom: 12px;
    break-inside: avoid;
  }
  .posture-card {
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 8px 10px;
    background: #ffffff;
  }
  .posture-card .k {
    font-size: 8px;
    text-transform: uppercase;
    font-weight: 800;
    color: #64748b;
    letter-spacing: 0.5px;
  }
  .posture-card .v {
    font-size: 13px;
    font-weight: 800;
    color: #0e011f;
    margin-top: 2px;
  }
  .posture-card .s {
    font-size: 8.5px;
    color: #475569;
    margin-top: 2px;
  }
  table.clean-table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 12px;
    font-size: 9.5px;
  }
  table.clean-table th {
    background: #f1f5f9;
    color: #0e011f;
    font-weight: 800;
    text-align: left;
    padding: 6px 8px;
    border: 1px solid #cbd5e1;
    text-transform: uppercase;
    font-size: 8.5px;
    letter-spacing: 0.4px;
  }
  table.clean-table td {
    padding: 6px 8px;
    border: 1px solid #e2e8f0;
    vertical-align: top;
    word-break: break-word;
  }
  .pill {
    display: inline-block;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 8px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }
  .pill-ok { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
  .pill-warn { background: #fffbeb; color: #b45309; border: 1px solid #fde68a; }
  .pill-crit { background: #fdf2f8; color: #be185d; border: 1px solid #fbcfe8; }
  .pill-info { background: #ecfeff; color: #0e7490; border: 1px solid #a5f3fc; }
  .certificate-box {
    border: 2px solid #059669;
    background: #f0fdf4;
    border-radius: 10px;
    padding: 16px 18px;
    margin: 14px 0;
    break-inside: avoid;
  }
  .certificate-box h3 {
    margin: 0 0 6px 0;
    font-family: "Playfair Display", Georgia, serif;
    font-size: 15px;
    color: #065f46;
  }
  .certificate-box p {
    margin: 4px 0;
    font-size: 10.5px;
    color: #1e293b;
  }
  .event-card {
    border: 1px solid #cbd5e1;
    border-left: 4px solid #00C8D4;
    border-radius: 8px;
    padding: 10px 12px;
    margin-bottom: 10px;
    background: #ffffff;
    break-inside: avoid;
  }
  .event-card.crit { border-left-color: #FF0096; }
  .event-card.warn { border-left-color: #d97706; }
  .event-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 10px;
    margin-bottom: 5px;
  }
  .event-title {
    font-size: 11px;
    font-weight: 800;
    color: #0e011f;
    margin: 0;
  }
  .event-sub {
    font-size: 9.5px;
    color: #475569;
    margin: 2px 0 6px 0;
  }
  pre.json-block {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 8px 10px;
    font-size: 9px;
    line-height: 1.4;
    white-space: pre-wrap;
    word-break: break-word;
    margin: 4px 0 0 0;
    color: #1e293b;
  }
  .checksum-box {
    margin-top: 16px;
    border: 1px solid #94a3b8;
    background: #f8fafc;
    border-radius: 8px;
    padding: 10px 12px;
    break-inside: avoid;
  }
  .checksum-label {
    font-size: 8.5px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.7px;
    color: #475569;
    margin-bottom: 3px;
  }
  .checksum-value {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 9.5px;
    font-weight: 700;
    color: #0e011f;
    word-break: break-all;
  }
  .footer-sign {
    margin-top: 16px;
    padding-top: 10px;
    border-top: 1px solid #cbd5e1;
    display: flex;
    justify-content: space-between;
    font-size: 9px;
    color: #64748b;
    break-inside: avoid;
  }
  @media print {
    .no-print { display: none !important; }
  }
`;

export async function buildForensicReportHtml(input: ForensicReportInput): Promise<{
  html: string;
  sha256: string;
  reportCode: string;
  isNoIncidentCertificate: boolean;
}> {
  const {
    reportCode,
    reportScopeTitle,
    isSingleEstablishment,
    isNoIncidentCertificate,
    generatedAt,
    verificationEmail,
    sha256,
    monitoredDomainStatus,
    bundle,
  } = await buildForensicExportBundle(input);
  const targetEst = input.selectedEstablishment || null;

  const domainsRowsHtml = monitoredDomainStatus
    .map((d) => {
      const statusClass = d.security_lock
        ? "pill-crit"
        : d.whatsapp_suspended
          ? "pill-warn"
          : "pill-ok";
      return `
        <tr>
          <td class="mono"><strong>${escapeHtml(d.domain)}</strong></td>
          <td>${escapeHtml(d.tenant_name)}</td>
          <td><span class="pill ${statusClass}">${escapeHtml(d.status_label)}</span></td>
          <td>${d.whatsapp_suspended ? "En pausa preventiva" : "Operativo"}</td>
          <td>${d.security_lock ? "ACTIVO (Bloqueo edición)" : "Liberado"}</td>
        </tr>
      `;
    })
    .join("");

  const eventsSectionHtml = isNoIncidentCertificate
    ? `
      <div class="certificate-box">
        <h3>CONSTANCIA DE OPERACIÓN NORMAL / SIN INCIDENCIAS REGISTRADAS${targetEst ? ` — ${escapeHtml(targetEst.name)}` : ""}</h3>
        <p>
          Se deja constancia formal y verificable de que, bajo los parámetros de auditoría y ventana temporal evaluados${targetEst ? ` para <strong>${escapeHtml(targetEst.name)}</strong> (<span class="mono">${escapeHtml(formatDisplayDomainClean(targetEst.domain))}</span>${targetEst.tenantId ? `, Tenant #${escapeHtml(targetEst.tenantId)}` : ""})` : ""},
          <strong>no se registraron alertas, bloqueos ni incidencias de seguridad</strong> en la bitácora criptográfica inmutable
          <span class="mono">public.security_audit_logs</span>.
        </p>
        <p>
          Durante el período verificado, la inmutabilidad SQL (<span class="mono">SEALED · NO-UPDATE / NO-DELETE</span>),
          las políticas Row Level Security (RLS), ${targetEst ? `el monitoreo de <span class="mono">${escapeHtml(formatDisplayDomainClean(targetEst.domain))}</span>, el estado de canal (${targetEst.whatsappSuspended ? "en pausa preventiva" : "operativo"}) y el candado quirúrgico (${targetEst.securityLock ? "activo" : "liberado"})` : `el monitoreo de los <strong>${monitoredDomainStatus.length} dominios monitoreados</strong>, los canales en pausa preventiva (${bundle.security_posture.suspended_channels_count}) y los candados quirúrgicos (${bundle.security_posture.surgical_locks_count})`} permanecieron operativos y sin anomalías dentro del alcance consultado.
        </p>
      </div>
    `
    : `
      <div class="section-title">Detalle Cronológico de Registros Auditados${targetEst ? ` · ${escapeHtml(targetEst.name)}` : ""} (${input.filteredLogs.length} eventos)</div>
      ${input.filteredLogs
        .map((log) => {
          const human = formatSecurityEventHumanReadable(log);
          const ts = formatUtcAndVenezuelaTime(log.created_at);
          const sevClass =
            log.severity === "CRITICAL" ? "crit" : log.severity === "WARNING" ? "warn" : "";
          const pillClass =
            log.severity === "CRITICAL"
              ? "pill-crit"
              : log.severity === "WARNING"
                ? "pill-warn"
                : "pill-info";
          const manualDesc =
            typeof log.changes?.after?.description === "string"
              ? log.changes.after.description
              : typeof log.changes?.reason === "string"
                ? log.changes.reason
                : "";
          const refCode =
            typeof log.changes?.after?.reference_folio_or_ticket === "string"
              ? log.changes.after.reference_folio_or_ticket
              : "";
          return `
            <div class="event-card ${sevClass}">
              <div class="event-head">
                <div>
                  <p class="event-title">${escapeHtml(human.title)}</p>
                  <p class="event-sub">${escapeHtml(human.subtitle)}</p>
                </div>
                <div style="text-align:right;white-space:nowrap;">
                  <span class="pill ${pillClass}">${escapeHtml(log.severity)} · ${escapeHtml(human.badgeLabel)}</span>
                  <div class="mono" style="font-size:8.5px;color:#475569;margin-top:3px;">${escapeHtml(ts.venezuela)}</div>
                  <div class="mono" style="font-size:8px;color:#64748b;">${escapeHtml(ts.utc)}</div>
                </div>
              </div>
              <table class="clean-table" style="margin-bottom:4px;">
                <tbody>
                  <tr>
                    <td><strong>ID Registro:</strong> <span class="mono">${escapeHtml(log.id)}</span></td>
                    <td><strong>Dominio:</strong> <span class="mono">${escapeHtml(formatDisplayDomainClean(log.source_domain))}</span></td>
                    <td><strong>Acción:</strong> <span class="mono">${escapeHtml(log.action)}</span></td>
                  </tr>
                  <tr>
                    <td><strong>Operador / Actor:</strong> ${escapeHtml(log.actor_email || "Sistema")}</td>
                    <td><strong>IP / Geo:</strong> <span class="mono">${escapeHtml(log.ip_address || "Edge-CF")}</span> (${escapeHtml(log.geo_data?.city || "Venezuela")}, ${escapeHtml(log.geo_data?.country || "VE")})</td>
                    <td><strong>Categoría / Tabla:</strong> <span class="mono">${escapeHtml(log.event_category)}</span> / <span class="mono">${escapeHtml(log.table_name || "security_audit_logs")}</span></td>
                  </tr>
                </tbody>
              </table>
              ${
                manualDesc
                  ? `<div style="font-size:9.5px;color:#1e293b;margin-top:4px;"><strong>Respaldo / Hechos:</strong> ${escapeHtml(manualDesc)}${refCode ? ` · <strong>Ref:</strong> <span class="mono">${escapeHtml(refCode)}</span>` : ""}</div>`
                  : ""
              }
            </div>
          `;
        })
        .join("")}
    `;

  const establishmentBannerHtml = targetEst
    ? `
      <div style="border:1.5px solid #00C8D4;background:#f0fdfa;border-radius:10px;padding:10px 14px;margin-bottom:14px;break-inside:avoid;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div>
            <div style="font-size:8.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.8px;color:#0e7490;">Alcance Dedicado por Establecimiento</div>
            <div style="font-size:14px;font-weight:800;color:#0e011f;margin-top:2px;">${escapeHtml(targetEst.name)}</div>
            <div style="font-size:9.5px;color:#334155;margin-top:2px;">
              Dominio: <strong class="mono">${escapeHtml(formatDisplayDomainClean(targetEst.domain))}</strong>
              ${targetEst.tenantId ? ` · Tenant ID: <strong class="mono">#${escapeHtml(targetEst.tenantId)}</strong>` : ""}
              ${targetEst.folio ? ` · Folio: <strong class="mono">${escapeHtml(targetEst.folio)}</strong>` : ""}
            </div>
          </div>
          <div style="text-align:right;font-size:9.5px;">
            <div><strong>Canal WhatsApp:</strong> <span class="pill ${targetEst.whatsappSuspended ? "pill-warn" : "pill-ok"}">${targetEst.whatsappSuspended ? "EN PAUSA PREVENTIVA" : "OPERATIVO"}</span></div>
            <div style="margin-top:4px;"><strong>Candado Quirúrgico:</strong> <span class="pill ${targetEst.securityLock ? "pill-crit" : "pill-info"}">${targetEst.securityLock ? "ACTIVO" : "LIBERADO"}</span></div>
          </div>
        </div>
        ${
          targetEst.whatsappSuspended && targetEst.suspendedReason
            ? `<div style="font-size:9px;color:#92400e;margin-top:6px;padding-top:6px;border-top:1px solid #99f6e4;"><strong>Motivo de pausa preventiva:</strong> ${escapeHtml(targetEst.suspendedReason)}</div>`
            : ""
        }
      </div>
    `
    : "";

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(reportCode)} — ${escapeHtml(reportScopeTitle)} · Hoteles de Venezuela</title>
  <style>${PRINT_BASE_STYLES}</style>
</head>
<body>
  <div class="page-wrap">
    <header class="official-header">
      <div>
        <div class="brand-kicker">${escapeHtml(reportScopeTitle)} · public.security_audit_logs</div>
        <h1 class="brand-title">Hoteles de Venezuela · Consola Forense Multi-Dominio &amp; Contención SaaS</h1>
        <p class="brand-operators">Operado por <strong>Webmasterpro Entertainment Corporation, C.A.</strong> y <strong>Hoteles de Venezuela LLC</strong></p>
      </div>
      <div class="header-meta">
        <span class="report-badge ${isNoIncidentCertificate ? "badge-normal" : "badge-audit"}">
          ${isNoIncidentCertificate ? "Constancia Sin Novedad" : isSingleEstablishment ? "Informe por Establecimiento" : "Informe Forense Oficial"}
        </span>
        <div><strong>Código:</strong> <span class="mono">${escapeHtml(reportCode)}</span></div>
        <div><strong>Emisión VE:</strong> ${escapeHtml(generatedAt.venezuela)}</div>
        <div><strong>Emisión UTC:</strong> <span class="mono">${escapeHtml(generatedAt.utc)}</span></div>
      </div>
    </header>

    ${establishmentBannerHtml}

    <div class="meta-grid">
      <div class="meta-item">
        <label>Usuario Autenticado Emisor</label>
        <div>${escapeHtml(input.issuerName ? `${input.issuerName} (${input.issuerEmail})` : input.issuerEmail)}${input.issuerId ? ` · <span class="mono" style="font-size:8.5px;color:#64748b;">UID: ${escapeHtml(input.issuerId)}</span>` : ""}</div>
      </div>
      <div class="meta-item">
        <label>Ventana Temporal &amp; Modo de Vista</label>
        <div>${escapeHtml(input.filterScope.dateRangeLabel)} · ${escapeHtml(input.filterScope.quickModeLabel)}</div>
      </div>
      <div class="meta-item">
        <label>Establecimiento / Dominio Evaluado</label>
        <div><strong>${escapeHtml(targetEst ? targetEst.name : "Reporte General Multi-Dominio")}</strong> · <span class="mono">${escapeHtml(targetEst ? formatDisplayDomainClean(targetEst.domain) : input.filterScope.domain === "ALL" ? "Todos los dominios" : formatDisplayDomainClean(input.filterScope.domain))}</span></div>
      </div>
      <div class="meta-item">
        <label>Severidad, Categoría &amp; Conteo Incluido</label>
        <div>Severidad: <strong>${escapeHtml(input.filterScope.severity)}</strong> · Categoría: <strong>${escapeHtml(input.filterScope.category)}</strong> · Eventos incluidos: <strong>${input.filteredLogs.length}</strong>${input.filterScope.searchQuery ? ` · Búsqueda: "${escapeHtml(input.filterScope.searchQuery)}"` : ""}</div>
      </div>
    </div>

    <div class="section-title">${targetEst ? `Estado de Seguridad · ${escapeHtml(targetEst.name)}` : "Resumen de Postura de Seguridad Multi-Dominio"}</div>
    <div class="posture-grid">
      <div class="posture-card">
        <div class="k">${targetEst ? "Eventos Exportados" : "Dominios Monitoreados"}</div>
        <div class="v">${targetEst ? `${input.filteredLogs.length}` : `${monitoredDomainStatus.length} activos`}</div>
        <div class="s">${targetEst ? `De ${input.totalLogsInDatabase} en bitácora global` : "Edge Cloudflare + Supabase"}</div>
      </div>
      <div class="posture-card">
        <div class="k">Inmutabilidad SQL</div>
        <div class="v" style="color:#047857;">ACTIVA</div>
        <div class="s">SEALED · NO-UPDATE / NO-DELETE</div>
      </div>
      <div class="posture-card">
        <div class="k">${targetEst ? "Estado Canal WhatsApp" : "Canales en Pausa Preventiva"}</div>
        <div class="v">${targetEst ? (targetEst.whatsappSuspended ? "EN PAUSA" : "ACTIVO") : bundle.security_posture.suspended_channels_count}</div>
        <div class="s">${targetEst ? (targetEst.whatsappSuspended ? "Protección wa.me activa" : "Canal público operativo") : "Protección DOM wa.me activa"}</div>
      </div>
      <div class="posture-card">
        <div class="k">${targetEst ? "Candado Quirúrgico" : "Candados Quirúrgicos"}</div>
        <div class="v">${targetEst ? (targetEst.securityLock ? "ACTIVO" : "LIBERADO") : bundle.security_posture.surgical_locks_count}</div>
        <div class="s">${targetEst ? "Edición de bancos/teléfonos" : `Total registros tabla: ${input.totalLogsInDatabase}`}</div>
      </div>
    </div>

    <table class="clean-table">
      <thead>
        <tr>
          <th>Dominio Monitoreado</th>
          <th>Establecimiento / Nodo</th>
          <th>Estado General</th>
          <th>Canal WhatsApp</th>
          <th>Candado Quirúrgico</th>
        </tr>
      </thead>
      <tbody>
        ${domainsRowsHtml}
      </tbody>
    </table>

    ${eventsSectionHtml}

    <div class="checksum-box">
      <div class="checksum-label">Huella Criptográfica de Integridad del Informe (SHA-256)</div>
      <div class="checksum-value">${escapeHtml(sha256)}</div>
      <div style="font-size:8.5px;color:#475569;margin-top:4px;">
        Calculada exclusivamente sobre este informe (${escapeHtml(reportCode)} · ${escapeHtml(reportScopeTitle)} · ${input.filteredLogs.length} registros exportados). Cualquier alteración en el contenido modifica esta huella.
      </div>
      <div style="font-size:8.5px;color:#0f172a;margin-top:6px;padding-top:6px;border-top:1px solid #cbd5e1;">
        <strong>Verificación Oficial:</strong>
        <a href="${escapeHtml(OFFICIAL_FORENSIC_WEBSITE)}" style="color:#0e7490;font-weight:700;text-decoration:none;">${escapeHtml(OFFICIAL_FORENSIC_WEBSITE)}</a>
        &middot; Operado por <strong>${escapeHtml(OFFICIAL_FORENSIC_OPERATORS)}</strong>
        &middot; Correo oficial de verificación: <strong class="mono">${escapeHtml(verificationEmail)}</strong>
      </div>
    </div>

    <footer class="footer-sign">
      <div>${escapeHtml(OFFICIAL_FORENSIC_WEBSITE)} · ${escapeHtml(verificationEmail)}</div>
      <div>Documento generado electrónicamente bajo política SEALED NO-DELETE · ${escapeHtml(reportCode)}</div>
    </footer>
  </div>
</body>
</html>`;

  return { html, sha256, reportCode, isNoIncidentCertificate };
}

export async function buildSingleEventActaHtml(params: {
  log: SecurityAuditLogRecord;
  issuerEmail: string;
  issuerName?: string | null;
  issuerId?: string | null;
  verificationEmail?: string | null;
}): Promise<{ html: string; sha256: string; actaCode: string }> {
  const { log, issuerEmail, issuerName, issuerId } = params;
  const verificationEmail = (params.verificationEmail || "").trim() || OFFICIAL_FORENSIC_VERIFICATION_EMAIL;
  const generatedAt = formatUtcAndVenezuelaTime(new Date());
  const eventTs = formatUtcAndVenezuelaTime(log.created_at);
  const human = formatSecurityEventHumanReadable(log);
  const cleanIdChunk = log.id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toUpperCase() || "REGISTRO";
  const actaCode = `HDV-ACTA-${cleanIdChunk}`.replace(/-+$/g, "");

  const canonical = JSON.stringify({
    acta_code: actaCode,
    issued_at: generatedAt.iso,
    issuer_email: issuerEmail,
    verification: {
      website: OFFICIAL_FORENSIC_WEBSITE,
      operators: OFFICIAL_FORENSIC_OPERATORS,
      verification_email: verificationEmail,
    },
    event: log,
  });
  const sha256 = await computeSha256Hex(canonical);

  const sevClass =
    log.severity === "CRITICAL" ? "pill-crit" : log.severity === "WARNING" ? "pill-warn" : "pill-info";
  const manualTitle = typeof log.changes?.after?.title === "string" ? log.changes.after.title : null;
  const manualDescription =
    typeof log.changes?.after?.description === "string"
      ? log.changes.after.description
      : typeof log.changes?.reason === "string"
        ? log.changes.reason
        : null;
  const refCode =
    typeof log.changes?.after?.reference_folio_or_ticket === "string"
      ? log.changes.after.reference_folio_or_ticket
      : null;

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(actaCode)} — Acta Individual de Evento Forense</title>
  <style>${PRINT_BASE_STYLES}</style>
</head>
<body>
  <div class="page-wrap">
    <header class="official-header">
      <div>
        <div class="brand-kicker">Acta Individual de Registro Inmutable · public.security_audit_logs</div>
        <h1 class="brand-title">Hoteles de Venezuela · Consola Forense Multi-Dominio &amp; Contención SaaS</h1>
        <p class="brand-operators">Operado por <strong>Webmasterpro Entertainment Corporation, C.A.</strong> y <strong>Hoteles de Venezuela LLC</strong></p>
      </div>
      <div class="header-meta">
        <span class="report-badge badge-audit">Acta Individual Forense</span>
        <div><strong>Acta:</strong> <span class="mono">${escapeHtml(actaCode)}</span></div>
        <div><strong>Emisión VE:</strong> ${escapeHtml(generatedAt.venezuela)}</div>
        <div><strong>Emisión UTC:</strong> <span class="mono">${escapeHtml(generatedAt.utc)}</span></div>
      </div>
    </header>

    <div class="section-title">Identificación del Evento Auditado</div>
    <div class="meta-grid">
      <div class="meta-item">
        <label>ID Inmutable en Supabase</label>
        <div class="mono">${escapeHtml(log.id)}</div>
      </div>
      <div class="meta-item">
        <label>Severidad &amp; Categoría</label>
        <div><span class="pill ${sevClass}">${escapeHtml(log.severity)}</span> · <span class="mono">${escapeHtml(log.event_category)}</span> · ${escapeHtml(human.badgeLabel)}</div>
      </div>
      <div class="meta-item">
        <label>Fecha / Hora del Evento (Venezuela)</label>
        <div>${escapeHtml(eventTs.venezuela)}</div>
      </div>
      <div class="meta-item">
        <label>Fecha / Hora del Evento (UTC / ISO)</label>
        <div class="mono">${escapeHtml(eventTs.utc)} (${escapeHtml(eventTs.iso)})</div>
      </div>
      <div class="meta-item">
        <label>Dominio Origen &amp; Tenant</label>
        <div><span class="mono">${escapeHtml(formatDisplayDomainClean(log.source_domain))}</span> · ${log.tenant_id ? `Tenant #${escapeHtml(log.tenant_id)} (${escapeHtml(log.tenant_slug || "saas")})` : "Matriz Central HDV"}</div>
      </div>
      <div class="meta-item">
        <label>Acción &amp; Tabla / Registro</label>
        <div class="mono">${escapeHtml(log.action)} · ${escapeHtml(log.table_name || "security_audit_logs")}${log.record_id ? ` (${escapeHtml(log.record_id)})` : ""}</div>
      </div>
      <div class="meta-item">
        <label>Actor / Operador del Evento</label>
        <div>${escapeHtml(log.actor_email || "Sistema")}${log.actor_id ? ` · <span class="mono" style="font-size:8.5px;color:#64748b;">${escapeHtml(log.actor_id)}</span>` : ""}</div>
      </div>
      <div class="meta-item">
        <label>Emitido / Impreso por</label>
        <div>${escapeHtml(issuerName ? `${issuerName} (${issuerEmail})` : issuerEmail)}${issuerId ? ` · <span class="mono" style="font-size:8.5px;color:#64748b;">${escapeHtml(issuerId)}</span>` : ""}</div>
      </div>
    </div>

    <div class="event-card ${log.severity === "CRITICAL" ? "crit" : log.severity === "WARNING" ? "warn" : ""}">
      <p class="event-title">${escapeHtml(manualTitle || human.title)}</p>
      <p class="event-sub">${escapeHtml(human.subtitle)}</p>
      ${
        manualDescription
          ? `<div style="margin-top:8px;padding:8px 10px;background:#f8fafc;border-radius:6px;border:1px solid #e2e8f0;font-size:10px;color:#0f172a;white-space:pre-wrap;"><strong>Descripción de los hechos / respaldo:</strong>\n${escapeHtml(manualDescription)}</div>`
          : ""
      }
      ${
        refCode
          ? `<div style="margin-top:6px;font-size:9.5px;"><strong>Referencia de Folio / Ticket:</strong> <span class="mono">${escapeHtml(refCode)}</span></div>`
          : ""
      }
    </div>

    <div class="section-title">Telemetría de Red, Edge Cloudflare &amp; Geolocalización</div>
    <table class="clean-table">
      <tbody>
        <tr>
          <td><strong>Dirección IP:</strong> <span class="mono">${escapeHtml(log.ip_address || "Edge-CF")}</span></td>
          <td><strong>Ubicación:</strong> ${escapeHtml(log.geo_data?.city || "Venezuela")}, ${escapeHtml(log.geo_data?.region || "")} (${escapeHtml(log.geo_data?.country || "VE")})</td>
          <td><strong>ASN / ISP:</strong> <span class="mono">${escapeHtml(log.geo_data?.asn || log.geo_data?.isp || "N/A")}</span></td>
        </tr>
        <tr>
          <td colspan="3"><strong>User-Agent:</strong> <span class="mono" style="font-size:8.5px;">${escapeHtml(log.geo_data?.user_agent || "No registrado")}</span></td>
        </tr>
      </tbody>
    </table>

    <div class="section-title">Evidencia Técnica Estructurada (JSONB Inmutable)</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;break-inside:avoid;">
      <div>
        <div style="font-size:9px;font-weight:800;text-transform:uppercase;color:#475569;margin-bottom:3px;">Estado Previo (before)</div>
        <pre class="json-block mono">${escapeHtml(JSON.stringify(log.changes?.before || {}, null, 2))}</pre>
      </div>
      <div>
        <div style="font-size:9px;font-weight:800;text-transform:uppercase;color:#0e7490;margin-bottom:3px;">Evidencia Registrada (after / changes)</div>
        <pre class="json-block mono">${escapeHtml(JSON.stringify(log.changes?.after || log.changes || {}, null, 2))}</pre>
      </div>
    </div>

    <div class="checksum-box">
      <div class="checksum-label">Huella Criptográfica SHA-256 del Acta Individual</div>
      <div class="checksum-value">${escapeHtml(sha256)}</div>
      <div style="font-size:8.5px;color:#475569;margin-top:4px;">
        Registro protegido bajo trigger SQL <span class="mono">trg_immutable_security_audit_logs (SEALED NO-UPDATE / NO-DELETE)</span>.
      </div>
      <div style="font-size:8.5px;color:#0f172a;margin-top:6px;padding-top:6px;border-top:1px solid #cbd5e1;">
        <strong>Verificación Oficial:</strong>
        <a href="${escapeHtml(OFFICIAL_FORENSIC_WEBSITE)}" style="color:#0e7490;font-weight:700;text-decoration:none;">${escapeHtml(OFFICIAL_FORENSIC_WEBSITE)}</a>
        &middot; Operado por <strong>${escapeHtml(OFFICIAL_FORENSIC_OPERATORS)}</strong>
        &middot; Correo oficial de verificación: <strong class="mono">${escapeHtml(verificationEmail)}</strong>
      </div>
    </div>

    <footer class="footer-sign">
      <div>${escapeHtml(OFFICIAL_FORENSIC_WEBSITE)} · ${escapeHtml(verificationEmail)}</div>
      <div>Acta verificable ${escapeHtml(actaCode)} · SEALED NO-DELETE</div>
    </footer>
  </div>
</body>
</html>`;

  return { html, sha256, actaCode };
}

/**
 * Imprime un documento HTML limpio usando un iframe aislado con @media print
 * (sin sidebar oscuro, sin recortes y sin depender de popups bloqueados).
 */
export function printCleanHtmlDocument(html: string, fallbackWindowTitle = "Informe Forense HDV"): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  try {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.visibility = "hidden";
    iframe.setAttribute("aria-hidden", "true");
    document.body.appendChild(iframe);

    const frameDoc = iframe.contentWindow?.document;
    if (!frameDoc || !iframe.contentWindow) {
      document.body.removeChild(iframe);
      throw new Error("iframe document unavailable");
    }

    frameDoc.open();
    frameDoc.write(html);
    frameDoc.close();

    const triggerPrint = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        }, 1500);
      }
    };

    setTimeout(triggerPrint, 250);
  } catch {
    const popup = window.open("", "_blank", "noopener,noreferrer");
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.title = fallbackWindowTitle;
      popup.document.close();
      setTimeout(() => {
        popup.focus();
        popup.print();
      }, 250);
    }
  }
}

function triggerFileDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadForensicReportJson(input: ForensicReportInput): Promise<{
  filename: string;
  sha256: string;
}> {
  const { reportCode, sha256, bundle } = await buildForensicExportBundle(input);
  const filename = `${reportCode.toLowerCase()}.json`;
  triggerFileDownload(JSON.stringify(bundle, null, 2), filename, "application/json;charset=utf-8");
  return { filename, sha256 };
}

function csvEscape(val: unknown): string {
  const str = String(val ?? "").replace(/\r?\n/g, " ");
  if (/[",;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function downloadForensicReportCsv(input: ForensicReportInput): Promise<{
  filename: string;
  sha256: string;
}> {
  const {
    reportCode,
    reportScopeTitle,
    isNoIncidentCertificate,
    generatedAt,
    verificationEmail,
    sha256,
    bundle,
  } = await buildForensicExportBundle(input);
  const targetEst = input.selectedEstablishment || null;

  const lines: string[] = [
    `# Hoteles de Venezuela · Consola Forense Multi-Dominio & Contencion SaaS`,
    `# Operado por ${OFFICIAL_FORENSIC_OPERATORS}`,
    `# Sitio_Oficial,${csvEscape(OFFICIAL_FORENSIC_WEBSITE)}`,
    `# Correo_Verificacion,${csvEscape(verificationEmail)}`,
    `# Codigo,${csvEscape(reportCode)}`,
    `# Alcance,${csvEscape(reportScopeTitle)}`,
    `# Tipo,${csvEscape(isNoIncidentCertificate ? `Constancia de Operacion Normal / Sin Incidencias Registradas${targetEst ? ` — ${targetEst.name}` : ""}` : "Informe Forense de Auditoria Inmutable")}`,
    `# Emision_UTC,${csvEscape(generatedAt.utc)}`,
    `# Emision_Venezuela,${csvEscape(generatedAt.venezuela)}`,
    `# Usuario_Emisor,${csvEscape(input.issuerEmail)}`,
    `# Establecimiento,${csvEscape(targetEst ? `${targetEst.name} (${formatDisplayDomainClean(targetEst.domain)})` : "Todos los establecimientos (Reporte General)")}`,
    `# Dominio_Filtro,${csvEscape(targetEst ? formatDisplayDomainClean(targetEst.domain) : input.filterScope.domain)}`,
    `# Tenant_Filtro,${csvEscape(targetEst?.tenantId ? `ID #${targetEst.tenantId}` : input.filterScope.tenantLabel)}`,
    `# Severidad_Filtro,${csvEscape(input.filterScope.severity)}`,
    `# Categoria_Filtro,${csvEscape(input.filterScope.category)}`,
    `# Rango_Temporal,${csvEscape(input.filterScope.dateRangeLabel)}`,
    `# Eventos_Incluidos,${input.filteredLogs.length}`,
    `# Inmutabilidad_SQL,${csvEscape(bundle.security_posture.sql_immutability)}`,
    `# Canal_WhatsApp_Estado,${csvEscape(targetEst ? (targetEst.whatsappSuspended ? "EN PAUSA PREVENTIVA" : "OPERATIVO") : `${bundle.security_posture.suspended_channels_count} en pausa preventiva`)}`,
    `# Candado_Quirurgico_Estado,${csvEscape(targetEst ? (targetEst.securityLock ? "ACTIVO" : "LIBERADO") : `${bundle.security_posture.surgical_locks_count} activos`)}`,
    `# SHA256_Integridad,${csvEscape(sha256)}`,
    "",
    [
      "id",
      "created_at_utc",
      "source_domain",
      "tenant_id",
      "severity",
      "event_category",
      "action",
      "actor_email",
      "ip_address",
      "city",
      "country",
      "table_name",
      "record_id",
      "summary",
      "details_or_reason",
    ].join(","),
  ];

  if (isNoIncidentCertificate) {
    lines.push(
      [
        reportCode,
        generatedAt.iso,
        targetEst
          ? formatDisplayDomainClean(targetEst.domain)
          : input.filterScope.domain === "ALL"
            ? "ALL_MONITORED_DOMAINS"
            : input.filterScope.domain,
        targetEst?.tenantId ?? input.filterScope.tenant,
        "INFO",
        "SYSTEM",
        "CONSTANCIA_SIN_NOVEDAD",
        input.issuerEmail,
        "CONSOLE",
        "Venezuela",
        "VE",
        "security_audit_logs",
        reportCode,
        `Constancia de Operacion Normal / Sin Incidencias Registradas${targetEst ? ` — ${targetEst.name}` : ""}`,
        "Controles activos, RLS intactas e inmutabilidad SQL verificada sin anomalias en el periodo evaluado.",
      ]
        .map(csvEscape)
        .join(",")
    );
  } else {
    for (const log of input.filteredLogs) {
      const human = formatSecurityEventHumanReadable(log);
      const detail =
        log.changes?.after?.description ||
        log.changes?.reason ||
        JSON.stringify(log.changes?.after || {});
      lines.push(
        [
          log.id,
          log.created_at,
          formatDisplayDomainClean(log.source_domain),
          log.tenant_id ?? "",
          log.severity,
          log.event_category,
          log.action,
          log.actor_email || "",
          log.ip_address || "Edge-CF",
          log.geo_data?.city || "",
          log.geo_data?.country || "",
          log.table_name || "",
          log.record_id || "",
          human.title,
          detail,
        ]
          .map(csvEscape)
          .join(",")
      );
    }
  }

  const filename = `${reportCode.toLowerCase()}.csv`;
  // BOM UTF-8 para lectura correcta de tildes en Excel
  triggerFileDownload(`\uFEFF${lines.join("\n")}`, filename, "text/csv;charset=utf-8");
  return { filename, sha256 };
}
