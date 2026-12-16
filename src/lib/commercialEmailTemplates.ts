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
    key: "cliente_exclusivo_prestigio_2026",
    name: "Cliente Exclusivo · Prestigio 2026 (Top 50)",
    description: "Invitación ejecutiva personalizada para propiedades seleccionadas en la Colección Prestigio 2026 (cupos limitados Top 50, 0% comisiones).",
    defaultSubject: "Invitación Exclusiva · Colección Prestigio 2026 (Top 50) — {{ESTABLECIMIENTO}} ({{FOLIO}})",
    defaultBody: [
      "Estimado equipo directivo y comercial de {{ESTABLECIMIENTO}},",
      "",
      "Les saludamos cordialmente desde el Departamento de Ventas y Alianzas de Hoteles de Venezuela (hotelesdevenezuela.com). Por la trayectoria y estándar de excelencia de su propiedad{{DESTINO_EN}}, hemos seleccionado a {{ESTABLECIMIENTO}} como candidato exclusivo dentro de nuestra Colección Prestigio 2026 (Alianza Top 50 Fundadores).",
      "",
      "Nuestro modelo opera bajo 0% comisiones y trato directo sin intermediarios: los viajeros nacionales e internacionales que nos encuentran en Google conectan directamente con su central de reservas y WhatsApp oficial, conservando el 100% de cada estadía.",
      "",
      "Ya hemos adelantado su ficha oficial bajo el folio de referencia {{FOLIO}} dentro de los 50 cupos fundadores unificados. Pueden revisar, confirmar sus datos y activar su presencia destacada desde su enlace privado de validación:",
      "",
      "{{ENLACE_PREREGISTRO}}",
      "",
      "Quedamos a su entera disposición por esta vía o por WhatsApp directo para acompañarles en la validación de su ficha y activar los beneficios exclusivos de Prestigio 2026.",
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

export interface CommercialEmailTemplateContext {
  folio?: string;
  establishmentName?: string;
  destination?: string;
  preRegistrationUrl?: string;
}

export const PRE_REGISTRATION_URL_REGEX =
  /https?:\/\/[^\s<>"']*\/pre-registro(?:\?[^\s<>"']*)?/gi;

export function applyTemplateVariables(
  text: string,
  folio?: string,
  context?: CommercialEmailTemplateContext
): string {
  const normalized = normalizeCommercialFolio(context?.folio ?? folio);
  const hasValidFolio = Boolean(normalized && COMMERCIAL_FOLIO_REGEX.test(normalized));
  const estName = (context?.establishmentName || "").trim();
  const dest = (context?.destination || "").trim();
  const preRegUrl = (context?.preRegistrationUrl || "").trim();

  let result = text;

  if (hasValidFolio) {
    result = result.replace(/\{\{FOLIO\}\}/g, normalized);
  } else {
    result = result
      .replace(/\s*\(\{\{FOLIO\}\}\)/g, "")
      .replace(/\{\{FOLIO\}\}/g, "asignado");
  }

  if (estName) {
    result = result.replace(/\{\{ESTABLECIMIENTO\}\}/g, estName);
  } else {
    result = result
      .replace(/\s+de\s+\{\{ESTABLECIMIENTO\}\}/g, "")
      .replace(/\s+a\s+\{\{ESTABLECIMIENTO\}\}/g, " a su establecimiento")
      .replace(/\s*—\s*\{\{ESTABLECIMIENTO\}\}/g, "")
      .replace(/\{\{ESTABLECIMIENTO\}\}/g, "su establecimiento");
  }

  if (dest) {
    result = result
      .replace(/\{\{DESTINO_EN\}\}/g, ` en ${dest}`)
      .replace(/\{\{DESTINO\}\}/g, dest);
  } else {
    result = result
      .replace(/\{\{DESTINO_EN\}\}/g, "")
      .replace(/\{\{DESTINO\}\}/g, "Venezuela");
  }

  const fallbackUrl = hasValidFolio
    ? `https://hotelesdevenezuela.com/pre-registro?folio=${encodeURIComponent(normalized)}`
    : "https://hotelesdevenezuela.com/pre-registro";

  result = result.replace(/\{\{ENLACE_PREREGISTRO\}\}/g, preRegUrl || fallbackUrl);
  return result;
}

/**
 * Inserta o reemplaza de forma no destructiva el enlace oficial de pre-registro en el cuerpo
 * del correo, conservando el resto del texto redactado.
 */
export function insertPreRegistrationLinkIntoBody(params: {
  currentBody: string;
  url: string;
  folio: string;
  establishmentName: string;
  destination?: string;
  cursorStart?: number | null;
  cursorEnd?: number | null;
}): { nextBody: string; mode: "replaced_marker" | "replaced_url" | "inserted_cursor" | "inserted_block" } {
  const { currentBody, url, folio, establishmentName, destination, cursorStart, cursorEnd } = params;
  const cleanUrl = url.trim();
  const safeFolio = normalizeCommercialFolio(folio);
  const estName = establishmentName.trim();

  let working = currentBody || "";

  // Actualizar marcadores si existen en el borrador
  if (working.includes("{{FOLIO}}") && safeFolio) {
    working = working.replace(/\{\{FOLIO\}\}/g, safeFolio);
  }
  if (working.includes("{{ESTABLECIMIENTO}}") && estName) {
    working = working.replace(/\{\{ESTABLECIMIENTO\}\}/g, estName);
  }
  if (working.includes("{{DESTINO}}") && destination) {
    working = working.replace(/\{\{DESTINO\}\}/g, destination.trim());
  }
  if (working.includes("{{DESTINO_EN}}")) {
    working = working.replace(/\{\{DESTINO_EN\}\}/g, destination ? ` en ${destination.trim()}` : "");
  }

  // Si existe un código folio previo distinto (HDV-PR-...), actualizarlo limpiamente
  if (safeFolio) {
    working = working.replace(/\bHDV-PR-\d{4}-\d{3,6}\b/gi, safeFolio);
  }

  // 1. Si el cuerpo tiene el marcador explícito {{ENLACE_PREREGISTRO}}, reemplazarlo
  if (working.includes("{{ENLACE_PREREGISTRO}}")) {
    return {
      nextBody: working.replace(/\{\{ENLACE_PREREGISTRO\}\}/g, cleanUrl),
      mode: "replaced_marker",
    };
  }

  // 2. Si el cuerpo ya contiene una URL previa de /pre-registro?..., reemplazarla sin tocar el resto
  if (PRE_REGISTRATION_URL_REGEX.test(working)) {
    PRE_REGISTRATION_URL_REGEX.lastIndex = 0;
    return {
      nextBody: working.replace(PRE_REGISTRATION_URL_REGEX, cleanUrl),
      mode: "replaced_url",
    };
  }

  const labelLine = estName
    ? `Enlace privado de revisión y validación (${estName}${safeFolio ? ` · Folio ${safeFolio}` : ""}):`
    : `Enlace privado de revisión y validación${safeFolio ? ` (Folio ${safeFolio})` : ""}:`;
  const blockText = `${labelLine}\n${cleanUrl}`;

  // 3. Si el cuerpo está vacío, crear un bloque claro inicial
  if (!working.trim()) {
    return {
      nextBody: `${blockText}\n`,
      mode: "inserted_block",
    };
  }

  // 4. Si el usuario ubicó el cursor explícitamente dentro del textarea, insertar en esa posición
  if (
    typeof cursorStart === "number" &&
    cursorStart >= 0 &&
    cursorStart <= working.length &&
    (cursorStart > 0 || (typeof cursorEnd === "number" && cursorEnd > 0))
  ) {
    const end = typeof cursorEnd === "number" && cursorEnd >= cursorStart ? cursorEnd : cursorStart;
    const before = working.slice(0, cursorStart);
    const after = working.slice(end);
    const needsLeadingBreak = before.length > 0 && !before.endsWith("\n");
    const needsTrailingBreak = after.length > 0 && !after.startsWith("\n");
    const inserted = `${needsLeadingBreak ? "\n\n" : ""}${blockText}${needsTrailingBreak ? "\n\n" : ""}`;
    return {
      nextBody: `${before}${inserted}${after}`,
      mode: "inserted_cursor",
    };
  }

  // 5. Sin cursor explícito: insertar limpiamente justo antes de la despedida si existe
  const closingMatch = working.match(
    /\n\n(Reciban un cordial saludo,|Atentamente,|Cordialmente,|Saludos cordiales,|Un cordial saludo,)/i
  );
  if (closingMatch && typeof closingMatch.index === "number") {
    const idx = closingMatch.index;
    return {
      nextBody: `${working.slice(0, idx)}\n\n${blockText}${working.slice(idx)}`,
      mode: "inserted_block",
    };
  }

  return {
    nextBody: `${working.trimEnd()}\n\n${blockText}`,
    mode: "inserted_block",
  };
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
        .map((block) => {
          const escaped = escapeHtml(block).replace(/\n/g, "<br />");
          const linkified = escaped.replace(
            /(https?:\/\/[^\s<]+)/g,
            '<a href="$1" target="_blank" rel="noopener noreferrer" style="color:#009fb0;font-weight:700;text-decoration:underline;word-break:break-all;">$1</a>'
          );
          return `<p style="margin:0 0 14px 0;font-size:14px;line-height:1.7;color:#1e293b;">${linkified}</p>`;
        })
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
