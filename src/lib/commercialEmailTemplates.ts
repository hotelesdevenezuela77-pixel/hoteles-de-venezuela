import { OFFICIAL_WHATSAPP_DISPLAY, OFFICIAL_WHATSAPP_NUMBER } from "@/config/whatsapp";
import {
  CORPORATE_EMAILS,
  DEFAULT_CORPORATE_FROM_EMAIL,
} from "@/config/corporateEmails";

export const EXECUTIVE_SIGNATURE_ID = "hdv_ventas_v2";
export const DEFAULT_COMMERCIAL_FROM_EMAIL = DEFAULT_CORPORATE_FROM_EMAIL;
export const OFFICIAL_LOGO_HTTPS_URL =
  "https://hotelesdevenezuela.com/images/logo-hdv-transparent.png";
export const OFFICIAL_HV_PIN_HTTPS_URL =
  "https://hotelesdevenezuela.com/images/favicon-hdv-192.png";

export interface CommercialEmailTemplate {
  key: string;
  name: string;
  description: string;
  defaultSubject: string;
  defaultBody: string;
}

export const COMMERCIAL_EMAIL_TEMPLATES: CommercialEmailTemplate[] = [
  {
    key: "libre",
    name: "Redacción libre",
    description: "Correo comercial redactado desde cero con la plantilla corporativa y firma oficial.",
    defaultSubject: "",
    defaultBody: "",
  },
  {
    key: "propuesta_alianza_50",
    name: "Propuesta Comercial · Alianza 50 Fundadores",
    description: "Presentación institucional para hoteles y posadas boutique (trato directo 0% comisiones).",
    defaultSubject: "Alianza estratégica de reservas directas sin comisiones — Hoteles de Venezuela",
    defaultBody: [
      "Estimado equipo comercial,",
      "",
      "Les saludamos desde el Departamento de Ventas y Alianzas de Hoteles de Venezuela (hotelesdevenezuela.com), la guía turística y directorio oficial posicionado en el 1er lugar de Google para búsquedas de hoteles en Venezuela.",
      "",
      "Nos encantaría presentarles nuestra Alianza Estratégica de Reservas Directas, diseñada para que su establecimiento reciba solicitudes de viajeros nacionales e internacionales directo a su canal oficial de WhatsApp y reservas, con 0% de comisiones por intermediación.",
      "",
      "Quedamos atentos a coordinar una breve llamada o responder por esta vía o por WhatsApp para compartirles la ficha oficial y los beneficios preferenciales disponibles para su propiedad.",
      "",
      "Reciban un cordial saludo,",
    ].join("\n"),
  },
  {
    key: "validacion_ficha_preregistro",
    name: "Validación de Ficha Pre-Registrada (con Folio)",
    description: "Invitación al titular para revisar y activar su ficha publicada en el directorio.",
    defaultSubject: "Validación de ficha oficial en Hoteles de Venezuela ({{FOLIO}})",
    defaultBody: [
      "Estimado equipo de dirección y ventas,",
      "",
      "Les informamos desde el Departamento de Ventas de Hoteles de Venezuela que hemos preparado y publicado la ficha informativa de su establecimiento bajo el folio de referencia {{FOLIO}}.",
      "",
      "Nuestro objetivo es canalizar consultas calificadas directamente hacia su equipo comercial sin intermediarios ni comisiones ocultas. Nos gustaría confirmar con ustedes los datos de contacto directo, servicios destacados y fotografías oficiales para mantener su perfil actualizado al 100%.",
      "",
      "Pueden responder a este correo o escribirnos directamente por WhatsApp indicando su folio de referencia.",
      "",
      "Atentamente,",
    ].join("\n"),
  },
  {
    key: "seguimiento_comercial",
    name: "Seguimiento Comercial · Reunión Ejecutiva",
    description: "Seguimiento breve y respetuoso tras un primer contacto o envío de propuesta.",
    defaultSubject: "Seguimiento propuesta de visibilidad y reservas directas — Hoteles de Venezuela",
    defaultBody: [
      "Estimado equipo,",
      "",
      "Les escribimos brevemente desde el Departamento de Ventas de Hoteles de Venezuela para dar seguimiento a nuestra comunicación anterior sobre la incorporación destacada de su establecimiento en hotelesdevenezuela.com.",
      "",
      "Seguimos a su entera disposición para revisar en 10 minutos cómo conectamos el tráfico orgánico calificado directo a su central de reservas sin comisiones.",
      "",
      "Quedamos a la orden para coordinar el horario que mejor les convenga.",
      "",
      "Cordialmente,",
    ].join("\n"),
  },
];

export const COMMERCIAL_FOLIO_REGEX = /^HDV-[A-Z0-9]{2,12}(?:-[A-Z0-9]{1,12})+$/;

export function normalizeCommercialFolio(raw?: string | null): string {
  const cleaned = String(raw || "").trim().toUpperCase();
  if (!cleaned || cleaned.includes("@")) return "";
  return cleaned;
}

export function isValidCommercialFolio(raw?: string | null): boolean {
  const normalized = normalizeCommercialFolio(raw);
  if (!normalized) return false;
  return COMMERCIAL_FOLIO_REGEX.test(normalized);
}

export function applyTemplateVariables(text: string, folio?: string): string {
  const normalized = normalizeCommercialFolio(folio);
  if (!normalized || !COMMERCIAL_FOLIO_REGEX.test(normalized)) {
    return text
      .replace(/\s*\(\{\{FOLIO\}\}\)/g, "")
      .replace(/\{\{FOLIO\}\}/g, "asignado");
  }
  return text.replace(/\{\{FOLIO\}\}/g, normalized);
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
 * Firma corporativa institucional en tabla HTML con estilos 100% inline.
 * Usa el monograma oficial HV (URL HTTPS pública) y paleta oficial HDV.
 */
export function buildExecutiveSignatureHtml(): string {
  const waHref = `https://wa.me/${OFFICIAL_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    "Hola equipo de Ventas de Hoteles de Venezuela, respondo a su correo comercial."
  )}`;

  return [
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;margin-top:24px;border-collapse:collapse;font-family:Montserrat,Arial,Helvetica,sans-serif;color:#1e293b;">',
    '  <tr>',
    '    <td style="padding:16px 0 14px 0;border-top:1px solid #e2e8f0;border-bottom:2px solid #00C8D4;">',
    '      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">',
    '        <tr>',
    '          <td style="vertical-align:middle;padding-right:14px;width:56px;">',
    `            <img src="${OFFICIAL_HV_PIN_HTTPS_URL}" alt="Hoteles de Venezuela HV" width="48" height="48" style="display:block;width:48px;height:48px;border:0;border-radius:10px;" />`,
    '          </td>',
    '          <td style="vertical-align:middle;">',
    '            <div style="font-size:15px;font-weight:800;color:#0e011f;line-height:1.25;">Hoteles de Venezuela &mdash; Dpto. de Ventas</div>',
    '            <div style="font-size:12px;font-weight:600;color:#9B00CC;line-height:1.35;margin-top:2px;">Departamento de Ventas &amp; Alianzas &middot; Su Gu&iacute;a Tur&iacute;stica</div>',
    `            <div style="font-size:11px;font-weight:600;color:#475569;line-height:1.35;margin-top:3px;">${CORPORATE_EMAILS.ventas} &middot; hotelesdevenezuela.com</div>`,
    '          </td>',
    '        </tr>',
    '      </table>',
    '    </td>',
    '  </tr>',
    '  <tr>',
    '    <td style="padding:12px 0 12px 0;">',
    '      <div style="font-size:12px;font-weight:700;color:#0f172a;letter-spacing:0.2px;">Reservas directas sin intermediarios &middot; <span style="color:#FF0096;">0% comisiones</span></div>',
    '    </td>',
    '  </tr>',
    '  <tr>',
    '    <td style="padding:0;">',
    '      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">',
    '        <tr>',
    '          <td style="padding-right:10px;padding-bottom:6px;">',
    '            <a href="https://hotelesdevenezuela.com" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:8px 15px;background-color:#00C8D4;color:#ffffff;font-size:11px;font-weight:700;text-decoration:none;border-radius:7px;letter-spacing:0.3px;">Visitar hotelesdevenezuela.com</a>',
    '          </td>',
    '          <td style="padding-bottom:6px;">',
    `            <a href="${waHref}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:8px 15px;background-color:#FF0096;color:#ffffff;font-size:11px;font-weight:700;text-decoration:none;border-radius:7px;letter-spacing:0.3px;">WhatsApp Directo: ${OFFICIAL_WHATSAPP_DISPLAY}</a>`,
    '          </td>',
    '        </tr>',
    '      </table>',
    '    </td>',
    '  </tr>',
    '</table>',
  ].join("\n");
}

/**
 * Construye el correo corporativo completo (table-based compatible con Gmail y Outlook)
 * para vista previa exacta en el panel administrativo.
 */
export function buildCorporateEmailPreviewHtml(params: {
  bodyText: string;
  includeSignature: boolean;
  folio?: string | null;
}): string {
  const normalizedBody = (params.bodyText || "").replace(/\r\n/g, "\n").trim();
  const safeFolio = isValidCommercialFolio(params.folio)
    ? normalizeCommercialFolio(params.folio)
    : null;

  const paragraphs = normalizedBody
    ? normalizedBody
        .split(/\n{2,}/)
        .map(
          (block) =>
            `<p style="margin:0 0 14px 0;font-size:14px;line-height:1.7;color:#1e293b;">${escapeHtml(block).replace(/\n/g, "<br />")}</p>`
        )
        .join("\n")
    : '<p style="margin:0 0 14px 0;font-size:14px;line-height:1.7;color:#94a3b8;font-style:italic;">Aquí aparecerá el cuerpo editorial de tu correo comercial...</p>';

  const folioRibbon = safeFolio
    ? [
        '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 18px 0;border-collapse:collapse;">',
        '  <tr>',
        '    <td style="padding:9px 14px;background-color:#f0fdfa;border-left:4px solid #00C8D4;border-radius:6px;font-size:12px;color:#0f172a;font-family:Montserrat,Arial,Helvetica,sans-serif;">',
        `      <strong style="color:#0e011f;">Folio de Referencia:</strong> <span style="font-family:monospace;font-weight:700;color:#0f766e;">${escapeHtml(safeFolio)}</span>`,
        '    </td>',
        '  </tr>',
        '</table>',
      ].join("\n")
    : "";

  const benefitsCallout = [
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:18px 0 8px 0;border-collapse:collapse;">',
    '  <tr>',
    '    <td style="padding:14px 16px;background-color:#fdf2f8;border-left:4px solid #FF0096;border-top:1px solid #f1f5f9;border-right:1px solid #f1f5f9;border-bottom:1px solid #f1f5f9;border-radius:8px;">',
    '      <div style="font-size:10px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#9B00CC;margin-bottom:4px;">Propuesta de Valor Oficial</div>',
    '      <div style="font-size:13px;font-weight:800;color:#0e011f;line-height:1.45;">0% Comisiones &middot; Trato Directo &middot; Posicionamiento Org&aacute;nico</div>',
    '      <div style="font-size:12px;color:#475569;line-height:1.5;margin-top:4px;">Conectamos viajeros verificados directamente con su central de reservas y WhatsApp oficial, sin intermediarios.</div>',
    '    </td>',
    '  </tr>',
    '</table>',
  ].join("\n");

  return [
    '<div style="margin:0;padding:18px 12px;background-color:#f1f5f9;font-family:Montserrat,Arial,Helvetica,sans-serif;color:#1e293b;">',
    '  <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:620px;margin:0 auto;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;border-collapse:collapse;">',
    '    <tr>',
    '      <td style="background-color:#0e011f;background-image:linear-gradient(135deg,#0e011f 0%,#1a0533 100%);padding:22px 26px 20px 26px;">',
    '        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">',
    '          <tr>',
    '            <td style="vertical-align:middle;width:136px;padding-right:16px;">',
    '              <div style="background-color:#ffffff;border-radius:10px;padding:8px 12px;display:inline-block;">',
    `                <img src="${OFFICIAL_LOGO_HTTPS_URL}" alt="Hoteles de Venezuela - Su Guía Turística" width="112" style="display:block;width:112px;height:auto;border:0;" />`,
    '              </div>',
    '            </td>',
    '            <td style="vertical-align:middle;text-align:right;">',
    '              <div style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#FF0096;color:#ffffff;font-size:10px;font-weight:800;letter-spacing:0.9px;text-transform:uppercase;">Departamento de Ventas &amp; Alianzas</div>',
    '              <div style="font-size:15px;font-weight:700;color:#ffffff;margin-top:8px;letter-spacing:0.2px;">Hoteles de Venezuela</div>',
    '              <div style="font-size:11px;font-weight:600;color:#00C8D4;margin-top:2px;">Su Gu&iacute;a Tur&iacute;stica &middot; Directorio Oficial</div>',
    '            </td>',
    '          </tr>',
    '        </table>',
    '      </td>',
    '    </tr>',
    '    <tr>',
    '      <td style="padding:0;font-size:0;line-height:0;">',
    '        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">',
    '          <tr>',
    '            <td style="width:50%;height:4px;background-color:#FF0096;font-size:0;line-height:0;">&nbsp;</td>',
    '            <td style="width:50%;height:4px;background-color:#00C8D4;font-size:0;line-height:0;">&nbsp;</td>',
    '          </tr>',
    '        </table>',
    '      </td>',
    '    </tr>',
    '    <tr>',
    '      <td style="padding:26px 28px 24px 28px;background-color:#ffffff;">',
    folioRibbon,
    paragraphs,
    benefitsCallout,
    params.includeSignature ? buildExecutiveSignatureHtml() : "",
    '      </td>',
    '    </tr>',
    '    <tr>',
    '      <td style="background-color:#0e011f;padding:16px 24px;text-align:center;border-top:2px solid #9B00CC;">',
    '        <div style="font-size:11px;font-weight:700;color:#ffffff;letter-spacing:0.2px;">&copy; 2026 Hoteles de Venezuela &middot; Su Gu&iacute;a Tur&iacute;stica &middot; Barquisimeto, Venezuela</div>',
    '        <div style="font-size:10px;color:#cbd5e1;margin-top:4px;">Comunicaci&oacute;n comercial directa &middot; <a href="https://hotelesdevenezuela.com" target="_blank" rel="noopener noreferrer" style="color:#00C8D4;text-decoration:none;font-weight:700;">https://hotelesdevenezuela.com</a></div>',
    '      </td>',
    '    </tr>',
    '  </table>',
    '</div>',
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Versión en texto plano equivalente de la firma institucional y cierre.
 */
export function buildExecutiveSignatureText(): string {
  return [
    "--------------------------------------------------",
    "Hoteles de Venezuela — Departamento de Ventas & Alianzas",
    "0% Comisiones · Trato Directo · Posicionamiento Orgánico",
    `Correo: ${CORPORATE_EMAILS.ventas}`,
    "Web: https://hotelesdevenezuela.com",
    `WhatsApp Directo: https://wa.me/${OFFICIAL_WHATSAPP_NUMBER} (${OFFICIAL_WHATSAPP_DISPLAY})`,
    "© 2026 Hoteles de Venezuela · Su Guía Turística · Barquisimeto, Venezuela",
  ].join("\n");
}
