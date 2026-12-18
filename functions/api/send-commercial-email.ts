// =============================================================================
// CLOUDFLARE PAGES FUNCTION: /api/send-commercial-email
// Envío puntual de correos comerciales con firma ejecutiva (HTML + Texto Plano),
// verificación administrativa por JWT de Supabase y registro en email_outbound_logs.
// Variables de entorno esperadas en Cloudflare Pages Secrets:
//   - EMAIL_API_KEY       (API key transaccional, compatible con Resend por defecto)
//   - DEFAULT_FROM_EMAIL  (ej. "Hoteles de Venezuela (Dpto. Ventas) <ventas@hotelesdevenezuela.com>")
//   - REPLY_TO_EMAIL      (opcional; buzón real para recibir respuestas)
//   - EMAIL_API_URL       (opcional; por defecto "https://api.resend.com/emails")
//   - SUPABASE_SERVICE_ROLE_KEY (opcional; si falta usa el JWT verificado del admin)
// =============================================================================

import { verifyStrictAdminRequest } from "../_lib/adminAccess";

const DEFAULT_SUPABASE_URL = "https://ghgetcznlrilgocwigmj.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY = "sb_publishable_0ycztlhClHILzkaEml6gyw_rADY60GR";
const DEFAULT_EMAIL_API_URL = "https://api.resend.com/emails";
const FALLBACK_FROM_EMAIL = "Hoteles de Venezuela (Dpto. Ventas) <ventas@hotelesdevenezuela.com>";
const SIGNATURE_ID = "hdv_ventas_v2";
const OFFICIAL_LOGO_URL = "https://hotelesdevenezuela.com/images/logo-hdv-transparent.png";
const OFFICIAL_HV_PIN_URL = "https://hotelesdevenezuela.com/images/favicon-hdv-192.png";
const OFFICIAL_SEAL_URL = "https://hotelesdevenezuela.com/images/sello-hdv.png";
const OFFICIAL_FLAG_VE_URL = "https://hotelesdevenezuela.com/images/flags/ve.png";
const OFFICIAL_FLAG_US_URL = "https://hotelesdevenezuela.com/images/flags/us.png";
const OFFICIAL_EMAIL_BANNER_URL = "https://hotelesdevenezuela.com/images/hoteles-de-venezuela-77.jpg";
const LEGAL_DUAL_ENTITY_TEXT =
  "Operado por Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5) 🇻🇪 & Hoteles de Venezuela LLC (USA) 🇺🇸";
const OFFICIAL_WA_NUMBER = "584145069774";
const OFFICIAL_WA_DISPLAY = "+58 414-5069774";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

interface SendEmailBody {
  to_email?: string;
  from_email?: string;
  bcc?: string | string[] | null;
  subject?: string;
  body?: string;
  folio?: string | null;
  include_signature?: boolean;
  template_key?: string | null;
  template_name?: string | null;
  recipient_role?: "recepcion_general" | "ventas_gerencia" | null;
}

interface VerifiedAdmin {
  userId: string;
  email: string;
}

function jsonResponse(payload: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

function escapeHtml(raw: string): string {
  return String(raw || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const COMMERCIAL_FOLIO_REGEX = /^HDV-[A-Z0-9]{2,12}(?:-[A-Z0-9]{1,12})+$/;

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

function isValidCommercialFolio(raw: string): boolean {
  const cleaned = raw.trim().toUpperCase();
  if (!cleaned || cleaned.includes("@")) return false;
  return COMMERCIAL_FOLIO_REGEX.test(cleaned);
}

function extractAddressEmail(fromValue: string): string {
  const match = fromValue.match(/<([^>]+)>/);
  return (match ? match[1] : fromValue).trim();
}

/**
 * Sanea el Display Name del header From a ASCII limpio para máxima entregabilidad
 * en Gmail/Outlook sin alterar la dirección de correo entre <...>.
 */
function sanitizeFromHeader(rawFrom: string): string {
  const trimmed = String(rawFrom || "").trim();
  const match = trimmed.match(/^(.*?)<([^>]+)>$/);
  if (!match) {
    return trimmed.replace(/[\r\n]/g, "").trim();
  }
  const rawName = match[1].trim().replace(/^["']|["']$/g, "");
  const addr = match[2].trim().replace(/[\r\n]/g, "");
  const asciiName = rawName
    .replace(/[©®™]/g, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/[<>"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return asciiName ? `${asciiName} <${addr}>` : addr;
}

function buildSignatureHtml(): string {
  const waHref = `https://wa.me/${OFFICIAL_WA_NUMBER}?text=${encodeURIComponent(
    "Hola equipo de Ventas de Hoteles de Venezuela, respondo a su correo comercial."
  )}`;
  const flagVeHeader = `<img src="${OFFICIAL_FLAG_VE_URL}" alt="VE" width="18" height="12" style="display:inline-block;width:18px;height:12px;vertical-align:middle;border:0;border-radius:2px;margin-left:4px;box-shadow:0 0 0 1px rgba(15,23,42,0.12);" />`;
  const flagUsHeader = `<img src="${OFFICIAL_FLAG_US_URL}" alt="US" width="18" height="12" style="display:inline-block;width:18px;height:12px;vertical-align:middle;border:0;border-radius:2px;margin-left:4px;box-shadow:0 0 0 1px rgba(15,23,42,0.12);" />`;

  return [
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;margin-top:24px;border-collapse:collapse;font-family:Montserrat,Arial,Helvetica,sans-serif;color:#1e293b;">',
    '  <tr>',
    '    <td style="padding:16px 0 14px 0;border-top:1px solid #e2e8f0;border-bottom:2px solid #00C8D4;">',
    '      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">',
    '        <tr>',
    '          <td style="vertical-align:middle;padding-right:12px;width:54px;">',
    `            <img src="${OFFICIAL_HV_PIN_URL}" alt="Hoteles de Venezuela HV" width="46" height="46" style="display:block;width:46px;height:46px;border:0;border-radius:10px;" />`,
    '          </td>',
    '          <td style="vertical-align:middle;padding-right:8px;">',
    `            <div style="font-size:14px;font-weight:800;color:#0e011f;line-height:1.3;">Hoteles de Venezuela &mdash; Dpto. de Ventas ${flagVeHeader}${flagUsHeader}</div>`,
    '            <div style="font-size:12px;font-weight:600;color:#9B00CC;line-height:1.35;margin-top:2px;">Departamento de Ventas &amp; Alianzas &middot; Su Gu&iacute;a Tur&iacute;stica</div>',
    '            <div style="font-size:11px;font-weight:600;color:#475569;line-height:1.35;margin-top:3px;word-break:break-word;">ventas@hotelesdevenezuela.com &middot; hotelesdevenezuela.com</div>',
    '          </td>',
    '          <td style="vertical-align:middle;text-align:right;width:62px;padding-left:6px;">',
    `            <img src="${OFFICIAL_SEAL_URL}" alt="Sello Oficial Verificado Hoteles de Venezuela" width="56" height="56" style="display:inline-block;width:56px;height:56px;max-width:56px;border:0;" />`,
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
    '      <div style="font-size:0;line-height:0;">',
    '        <a href="https://hotelesdevenezuela.com" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin:0 8px 8px 0;padding:8px 15px;background-color:#00C8D4;color:#ffffff;font-size:11px;line-height:1.3;font-weight:700;text-decoration:none;border-radius:7px;letter-spacing:0.3px;">Visitar hotelesdevenezuela.com</a>',
    `        <a href="${waHref}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin:0 0 8px 0;padding:8px 15px;background-color:#FF0096;color:#ffffff;font-size:11px;line-height:1.3;font-weight:700;text-decoration:none;border-radius:7px;letter-spacing:0.3px;">WhatsApp Directo: ${OFFICIAL_WA_DISPLAY}</a>`,
    '      </div>',
    '    </td>',
    '  </tr>',
    '</table>',
  ].join("\n");
}

function buildSignatureText(): string {
  return [
    "--------------------------------------------------",
    "Hoteles de Venezuela — Dpto. de Ventas 🇻🇪 🇺🇸",
    "Departamento de Ventas & Alianzas · Sello Oficial Verificado HDV",
    "0% Comisiones · Trato Directo · Posicionamiento Orgánico",
    "Correo: ventas@hotelesdevenezuela.com",
    "Web: https://hotelesdevenezuela.com",
    `WhatsApp Directo: https://wa.me/${OFFICIAL_WA_NUMBER} (${OFFICIAL_WA_DISPLAY})`,
    "© 2026–2027 Hoteles de Venezuela · Su Guía Turística · Barquisimeto, Venezuela",
    LEGAL_DUAL_ENTITY_TEXT,
  ].join("\n");
}

function sanitizeQueryValue(raw?: string | null): string {
  let value = String(raw ?? "").trim();
  if (!value) return "";

  for (let i = 0; i < 3; i++) {
    if (!/%[0-9a-fA-F]{2}/.test(value)) break;
    try {
      const decoded = decodeURIComponent(value.replace(/\+/g, " "));
      if (decoded === value) break;
      value = decoded;
    } catch {
      break;
    }
  }

  return value
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, " ")
    .replace(/[—–|·•/\\]+/g, " - ")
    .replace(/[()[\]{}<>"'`~^@#$%*=+?!,;:\u2026]+/g, " ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9.\s-]/g, " ")
    .replace(/(?:\s+-\s+|\s+-|-\s+)/g, " - ")
    .replace(/(?:\s+-\s+){2,}/g, " - ")
    .replace(/\s+/g, " ")
    .replace(/^[\s.-]+|[\s.-]+$/g, "")
    .trim();
}

function sanitizePreRegistrationUrlsInText(text: string, fallbackFolio: string | null): string {
  if (!text) return "";
  return text.replace(
    /https?:\/\/[^\s<>"')]*\/pre-registro(?:\?[^\s<>"')]*)?/gi,
    (rawMatch) => {
      const trailing = rawMatch.match(/[.,;:]+$/)?.[0] || "";
      const cleanRaw = trailing ? rawMatch.slice(0, -trailing.length) : rawMatch;
      try {
        const parsed = new URL(cleanRaw);
        const existingFolio = String(parsed.searchParams.get("folio") || "").trim().toUpperCase();
        const finalFolio = existingFolio || (fallbackFolio ? fallbackFolio.trim().toUpperCase() : "");
        const existingSlug = sanitizeQueryValue(parsed.searchParams.get("slug"))
          .toLowerCase()
          .replace(/\s+/g, "-")
          .replace(/-+/g, "-")
          .replace(/^-|-$/g, "");

        // URL limpia: únicamente `folio` y `slug` (sin `contacto=` ni parámetros largos)
        const cleanParams = new URLSearchParams();
        if (finalFolio) cleanParams.set("folio", finalFolio);
        if (existingSlug) cleanParams.set("slug", existingSlug);
        const cleanQuery = cleanParams.toString();
        return `${parsed.origin}/pre-registro${cleanQuery ? `?${cleanQuery}` : ""}${trailing}`;
      } catch {
        return rawMatch;
      }
    }
  );
}

function extractPreRegistrationUrlFromText(text: string): string | null {
  if (!text) return null;
  const match = text.match(/https?:\/\/[^\s<>"')]*\/pre-registro(?:\?[^\s<>"')]*)?/i);
  return match ? match[0].trim().replace(/[.,;:]+$/, "") : null;
}

function buildFinalEmailDocument(
  bodyText: string,
  includeSignature: boolean,
  folio: string | null
): { html: string; text: string } {
  const normalizedBody = sanitizePreRegistrationUrlsInText(
    bodyText.replace(/\r\n/g, "\n").trim(),
    folio
  );
  const paragraphs = normalizedBody
    .split(/\n{2,}/)
    .map((block) => {
      const escaped = escapeHtml(block).replace(/\n/g, "<br />");
      const linkified = escaped.replace(/(https?:\/\/[^\s<>"')]+)/g, (rawMatch) => {
        const trailing = rawMatch.match(/[.,;:]+$/)?.[0] || "";
        const cleanHref = trailing ? rawMatch.slice(0, -trailing.length) : rawMatch;
        return `<a href="${cleanHref}" target="_blank" rel="noopener noreferrer" style="color:#009fb0;font-weight:700;text-decoration:underline;word-break:break-all;">${cleanHref}</a>${trailing}`;
      });
      return `<p style="margin:0 0 14px 0;font-size:14px;line-height:1.7;color:#1e293b;">${linkified}</p>`;
    })
    .join("\n");

  const folioRibbon = folio
    ? [
        '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 18px 0;border-collapse:collapse;">',
        '  <tr>',
        '    <td style="padding:9px 14px;background-color:#f0fdfa;border-left:4px solid #00C8D4;border-radius:6px;font-size:12px;color:#0f172a;font-family:Montserrat,Arial,Helvetica,sans-serif;">',
        `      <strong style="color:#0e011f;">Folio de Referencia:</strong> <span style="font-family:monospace;font-weight:700;color:#0f766e;">${escapeHtml(folio)}</span>`,
        '    </td>',
        '  </tr>',
        '</table>',
      ].join("\n")
    : "";

  const preRegCtaUrl = extractPreRegistrationUrlFromText(normalizedBody);
  const preRegCtaBlock = preRegCtaUrl
    ? [
        '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:18px 0 14px 0;border-collapse:collapse;">',
        '  <tr>',
        '    <td align="center" style="padding:16px 18px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">',
        `      <a href="${escapeHtml(preRegCtaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 26px;background-color:#FF0096;background-image:linear-gradient(135deg,#FF0096 0%,#9B00CC 100%);color:#ffffff;font-size:13px;font-weight:800;text-decoration:none;border-radius:9px;letter-spacing:0.3px;">Revisar y Validar Ficha</a>`,
        `      <div style="font-size:11px;color:#64748b;margin-top:10px;line-height:1.45;word-break:break-all;">Enlace directo: <a href="${escapeHtml(preRegCtaUrl)}" target="_blank" rel="noopener noreferrer" style="color:#009fb0;font-weight:700;text-decoration:underline;">${escapeHtml(preRegCtaUrl)}</a></div>`,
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

  const html = [
    '<!doctype html>',
    '<html lang="es">',
    '<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>',
    '<body style="margin:0;padding:24px 14px;background-color:#f1f5f9;font-family:Montserrat,Arial,Helvetica,sans-serif;color:#1e293b;">',
    '  <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:620px;margin:0 auto;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;border-collapse:collapse;">',
    '    <tr>',
    '      <td style="background-color:#0e011f;background-image:linear-gradient(135deg,#0e011f 0%,#1a0533 100%);padding:22px 26px 20px 26px;">',
    '        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">',
    '          <tr>',
    '            <td style="vertical-align:middle;width:136px;padding-right:16px;">',
    '              <div style="background-color:#ffffff;border-radius:10px;padding:8px 12px;display:inline-block;">',
    `                <img src="${OFFICIAL_LOGO_URL}" alt="Hoteles de Venezuela - Su Guía Turística" width="112" style="display:block;width:112px;height:auto;border:0;" />`,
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
    '      <td style="padding:26px 28px 18px 28px;background-color:#ffffff;">',
    folioRibbon,
    paragraphs,
    preRegCtaBlock,
    benefitsCallout,
    includeSignature ? buildSignatureHtml() : "",
    '      </td>',
    '    </tr>',
    '    <tr>',
    '      <td style="padding:0;line-height:0;font-size:0;background-color:#0e011f;">',
    '        <a href="https://hotelesdevenezuela.com" target="_blank" rel="noopener noreferrer" style="display:block;border:0;text-decoration:none;">',
    `          <img src="${OFFICIAL_EMAIL_BANNER_URL}" alt="Hoteles de Venezuela - Su Guía Turística" width="100%" style="display:block; width:100%; height:auto; border:0;" />`,
    '        </a>',
    '      </td>',
    '    </tr>',
    '    <tr>',
    '      <td style="background-color:#0e011f;padding:16px 20px;text-align:center;border-top:2px solid #9B00CC;">',
    '        <div style="font-size:11px;font-weight:700;color:#ffffff;letter-spacing:0.2px;line-height:1.45;">&copy; 2026&ndash;2027 Hoteles de Venezuela &middot; Su Gu&iacute;a Tur&iacute;stica &middot; Barquisimeto, Venezuela</div>',
    `        <div style="font-size:10px;color:#e2e8f0;margin-top:5px;line-height:1.5;">Operado por Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5) <img src="${OFFICIAL_FLAG_VE_URL}" alt="🇻🇪" width="16" height="11" style="display:inline-block;width:16px;height:11px;vertical-align:middle;border:0;border-radius:2px;margin:0 2px;" /> &amp; Hoteles de Venezuela LLC (USA) <img src="${OFFICIAL_FLAG_US_URL}" alt="🇺🇸" width="16" height="11" style="display:inline-block;width:16px;height:11px;vertical-align:middle;border:0;border-radius:2px;margin:0 2px;" /></div>`,
    '        <div style="font-size:10px;color:#cbd5e1;margin-top:5px;">Comunicaci&oacute;n comercial directa &middot; <a href="https://hotelesdevenezuela.com" target="_blank" rel="noopener noreferrer" style="color:#00C8D4;text-decoration:none;font-weight:700;">https://hotelesdevenezuela.com</a></div>',
    '      </td>',
    '    </tr>',
    '  </table>',
    '</body>',
    '</html>',
  ]
    .filter(Boolean)
    .join("\n");

  const textParts: string[] = [
    "HOTELES DE VENEZUELA — Su Guía Turística",
    "Departamento de Ventas & Alianzas",
    "",
  ];
  if (folio) {
    textParts.push(`Folio de Referencia: ${folio}`, "");
  }
  textParts.push(
    normalizedBody,
    "",
    "0% Comisiones · Trato Directo · Posicionamiento Orgánico"
  );
  if (includeSignature) {
    textParts.push("", buildSignatureText());
  } else {
    textParts.push(
      "",
      "© 2026–2027 Hoteles de Venezuela · Su Guía Turística · Barquisimeto, Venezuela",
      LEGAL_DUAL_ENTITY_TEXT
    );
  }

  return {
    html,
    text: textParts.join("\n"),
  };
}

async function verifyAdminFromJwt(
  authHeader: string | null,
  supabaseUrl: string,
  anonKey: string,
  serviceRoleKey?: string
): Promise<{ admin?: VerifiedAdmin; status?: number; error?: string }> {
  const result = await verifyStrictAdminRequest(
    authHeader,
    supabaseUrl,
    anonKey,
    serviceRoleKey
  );
  if (!result.admin) {
    return { status: result.status || 401, error: result.error || "Acceso denegado." };
  }
  return {
    admin: {
      userId: result.admin.userId,
      email: result.admin.email,
    },
  };
}

export async function onRequestOptions(): Promise<Response> {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet(context: any): Promise<Response> {
  const { request, env } = context;

  try {
    const supabaseUrl = env?.VITE_SUPABASE_URL || env?.SUPABASE_URL || DEFAULT_SUPABASE_URL;
    const anonKey = env?.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;
    const serviceRoleKey = env?.SUPABASE_SERVICE_ROLE_KEY as string | undefined;
    const authHeader = request.headers.get("Authorization");

    const authCheck = await verifyAdminFromJwt(authHeader, supabaseUrl, anonKey, serviceRoleKey);
    if (!authCheck.admin) {
      return jsonResponse(
        { ok: false, error: authCheck.error || "No autorizado." },
        authCheck.status || 401
      );
    }

    const url = new URL(request.url);
    const action = String(url.searchParams.get("action") || "").trim().toLowerCase();

    // Modo historial autenticado: consulta real de public.email_outbound_logs para los 2 admins estrictos
    if (action === "list") {
      const rawLimit = Number.parseInt(url.searchParams.get("limit") || "150", 10);
      const limit = Number.isFinite(rawLimit) ? Math.min(300, Math.max(1, rawLimit)) : 150;
      const dbApiKey = serviceRoleKey || anonKey;
      const dbAuthHeader = serviceRoleKey ? `Bearer ${serviceRoleKey}` : authHeader!;

      const fetchLogsWithOrder = async (orderCol: "created_at" | "sent_at") => {
        const queryUrl = `${supabaseUrl}/rest/v1/email_outbound_logs?select=*&order=${orderCol}.desc&limit=${limit}`;
        const res = await fetch(queryUrl, {
          method: "GET",
          headers: {
            apikey: dbApiKey,
            Authorization: dbAuthHeader,
            Accept: "application/json",
          },
        });
        const bodyText = await res.text();
        let parsedBody: unknown = null;
        try {
          parsedBody = JSON.parse(bodyText);
        } catch {
          parsedBody = bodyText;
        }
        return { ok: res.ok, status: res.status, body: parsedBody, rawText: bodyText };
      };

      let dbRes = await fetchLogsWithOrder("created_at");
      if (!dbRes.ok && /created_at/i.test(dbRes.rawText || "")) {
        dbRes = await fetchLogsWithOrder("sent_at");
      }

      if (!dbRes.ok) {
        const errObj =
          dbRes.body && typeof dbRes.body === "object"
            ? (dbRes.body as Record<string, unknown>)
            : null;
        const errMessage =
          typeof errObj?.message === "string"
            ? errObj.message
            : typeof errObj?.hint === "string"
              ? errObj.hint
              : `Error HTTP ${dbRes.status} consultando public.email_outbound_logs.`;
        return jsonResponse(
          {
            ok: false,
            error: errMessage,
            status_code: dbRes.status,
            source: serviceRoleKey ? "service_role" : "admin_jwt",
          },
          dbRes.status >= 400 && dbRes.status < 600 ? dbRes.status : 500
        );
      }

      const rows = Array.isArray(dbRes.body) ? dbRes.body : [];
      return jsonResponse(
        {
          ok: true,
          logs: rows,
          count: rows.length,
          source: serviceRoleKey ? "service_role" : "admin_jwt",
        },
        200
      );
    }

    const providerId = String(url.searchParams.get("provider_id") || "").trim();
    if (!providerId || !/^[a-zA-Z0-9_-]{6,120}$/.test(providerId)) {
      return jsonResponse(
        { ok: false, error: "Parámetro provider_id inválido o faltante." },
        400
      );
    }

    const emailApiKey = String(env?.EMAIL_API_KEY || "").trim();
    if (!emailApiKey) {
      return jsonResponse(
        { ok: false, error: "Falta configurar EMAIL_API_KEY en Cloudflare Pages para consultar Resend." },
        400
      );
    }

    const emailApiUrl = String(env?.EMAIL_API_URL || DEFAULT_EMAIL_API_URL)
      .trim()
      .replace(/\/+$/, "");

    const statusRes = await fetch(`${emailApiUrl}/${encodeURIComponent(providerId)}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${emailApiKey}`,
        Accept: "application/json",
      },
    });

    const rawText = await statusRes.text();
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      parsed = { raw: rawText.slice(0, 500) };
    }

    if (!statusRes.ok) {
      const errMsg =
        typeof parsed?.message === "string"
          ? parsed.message
          : `Error consultando estado en Resend (HTTP ${statusRes.status}).`;
      return jsonResponse({ ok: false, provider_id: providerId, error: errMsg, raw: parsed }, 200);
    }

    return jsonResponse(
      {
        ok: true,
        provider_id: providerId,
        last_event: typeof parsed?.last_event === "string" ? parsed.last_event : null,
        from: typeof parsed?.from === "string" ? parsed.from : null,
        to: Array.isArray(parsed?.to) ? parsed.to : [],
        subject: typeof parsed?.subject === "string" ? parsed.subject : null,
        created_at: typeof parsed?.created_at === "string" ? parsed.created_at : null,
        raw: parsed,
      },
      200
    );
  } catch (err: any) {
    return jsonResponse(
      { ok: false, error: String(err?.message || "Error consultando estado en Resend.") },
      500
    );
  }
}

export async function onRequestPost(context: any): Promise<Response> {
  const { request, env } = context;

  try {
    const supabaseUrl = env?.VITE_SUPABASE_URL || env?.SUPABASE_URL || DEFAULT_SUPABASE_URL;
    const anonKey = env?.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;
    const serviceRoleKey = env?.SUPABASE_SERVICE_ROLE_KEY as string | undefined;
    const authHeader = request.headers.get("Authorization");

    // 1. Verificar JWT y rol de administrador autorizado
    const authCheck = await verifyAdminFromJwt(authHeader, supabaseUrl, anonKey, serviceRoleKey);
    if (!authCheck.admin) {
      return jsonResponse(
        { ok: false, status: "failed", error: authCheck.error || "No autorizado." },
        authCheck.status || 401
      );
    }

    // 2. Parsear y validar entrada
    const input = (await request.json().catch(() => ({}))) as SendEmailBody;
    const toEmail = String(input.to_email || "").trim();
    const defaultFrom = String(env?.DEFAULT_FROM_EMAIL || FALLBACK_FROM_EMAIL).trim();
    const requestedFrom = String(input.from_email || "").trim();
    const fromEmail = sanitizeFromHeader(requestedFrom || defaultFrom);
    const configuredReplyTo = String(env?.REPLY_TO_EMAIL || "").trim();
    const replyToEmail =
      configuredReplyTo && isValidEmail(extractAddressEmail(configuredReplyTo))
        ? extractAddressEmail(configuredReplyTo)
        : extractAddressEmail(fromEmail);
    const subject = String(input.subject || "").trim();
    const bodyText = String(input.body || "").trim();
    const rawFolio = input.folio ? String(input.folio).trim().slice(0, 80) : "";

    // Parsear y validar Copia Oculta (BCC) sin duplicar `toEmail` ni entradas repetidas
    const rawBccTokens: string[] = Array.isArray(input.bcc)
      ? input.bcc.flatMap((entry) => String(entry || "").split(/[,;\n]+/))
      : typeof input.bcc === "string"
        ? input.bcc.split(/[,;\n]+/)
        : [];
    const invalidBccEmails: string[] = [];
    const seenBcc = new Set<string>([toEmail.toLowerCase()]);
    const bccList: string[] = [];
    for (const token of rawBccTokens) {
      const cleaned = token.trim();
      if (!cleaned) continue;
      if (!isValidEmail(cleaned)) {
        invalidBccEmails.push(cleaned);
        continue;
      }
      const lower = cleaned.toLowerCase();
      if (!seenBcc.has(lower)) {
        seenBcc.add(lower);
        bccList.push(cleaned);
      }
    }
    if (invalidBccEmails.length > 0) {
      return jsonResponse(
        {
          ok: false,
          status: "failed",
          error: `Dirección(es) de copia oculta (BCC) inválida(s): ${invalidBccEmails.join(", ")}`,
        },
        400
      );
    }
    if (rawFolio && !isValidCommercialFolio(rawFolio)) {
      return jsonResponse(
        {
          ok: false,
          status: "failed",
          error:
            "El campo folio solo acepta códigos válidos tipo HDV-PR-2026-0006 (no direcciones de correo) o debe quedar vacío.",
        },
        400
      );
    }
    const folio = rawFolio ? rawFolio.toUpperCase() : null;
    const includeSignature = input.include_signature !== false;
    const templateKey = input.template_key ? String(input.template_key).trim().slice(0, 80) : null;
    const templateName = input.template_name ? String(input.template_name).trim().slice(0, 120) : null;
    const recipientRole =
      input.recipient_role === "recepcion_general" || input.recipient_role === "ventas_gerencia"
        ? input.recipient_role
        : null;

    if (!isValidEmail(toEmail)) {
      return jsonResponse(
        { ok: false, status: "failed", error: "El correo destinatario (to_email) no tiene un formato válido." },
        400
      );
    }
    if (!isValidEmail(extractAddressEmail(fromEmail))) {
      return jsonResponse(
        { ok: false, status: "failed", error: "El correo remitente (from_email) no tiene un formato válido." },
        400
      );
    }
    if (!subject || subject.length > 240) {
      return jsonResponse(
        { ok: false, status: "failed", error: "El asunto es obligatorio (máximo 240 caracteres)." },
        400
      );
    }
    if (!bodyText || bodyText.length > 20000) {
      return jsonResponse(
        { ok: false, status: "failed", error: "El cuerpo del correo es obligatorio (máximo 20.000 caracteres)." },
        400
      );
    }

    // 3. Construir correo final (HTML + Texto Plano)
    const { html, text } = buildFinalEmailDocument(bodyText, includeSignature, folio);

    // 4. Capturar telemetría Edge para auditoría
    const ipAddress =
      request.headers.get("CF-Connecting-IP") ||
      request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
      null;
    const cf = (request as any).cf || {};
    const geoData = {
      country: request.headers.get("CF-IPCountry") || cf.country || null,
      city: cf.city || null,
      region: cf.region || null,
      timezone: cf.timezone || "America/Caracas",
      user_agent: request.headers.get("User-Agent") || null,
      edge_timestamp: new Date().toISOString(),
    };

    // 5. Despachar vía API transaccional (sin SMTP de hosting compartido)
    const emailApiKey = String(env?.EMAIL_API_KEY || "").trim();
    const emailApiUrl = String(env?.EMAIL_API_URL || DEFAULT_EMAIL_API_URL).trim();

    let sendStatus: "sent" | "failed" = "failed";
    let providerMessageId: string | null = null;
    let providerResponse: unknown = null;
    let errorMessage: string | null = null;
    const missingEnv: string[] = [];

    if (!emailApiKey) {
      missingEnv.push("EMAIL_API_KEY");
      if (!env?.DEFAULT_FROM_EMAIL) missingEnv.push("DEFAULT_FROM_EMAIL");
      errorMessage =
        "Falta configurar EMAIL_API_KEY (y DEFAULT_FROM_EMAIL con dominio autenticado SPF/DKIM/DMARC) en Cloudflare Pages → Environment variables.";
    } else {
      try {
        const providerRes = await fetch(emailApiUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${emailApiKey}`,
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [toEmail],
            ...(bccList.length > 0 ? { bcc: bccList } : {}),
            subject,
            html,
            text,
            reply_to: replyToEmail,
          }),
        });

        const rawProviderBody = await providerRes.text();
        try {
          providerResponse = JSON.parse(rawProviderBody);
        } catch {
          providerResponse = { raw: rawProviderBody.slice(0, 500) };
        }

        if (providerRes.ok) {
          sendStatus = "sent";
          const respObj = providerResponse as Record<string, unknown>;
          providerMessageId =
            typeof respObj?.id === "string"
              ? respObj.id
              : typeof respObj?.messageId === "string"
                ? respObj.messageId
                : null;
        } else {
          sendStatus = "failed";
          const respObj = providerResponse as Record<string, unknown>;
          errorMessage =
            typeof respObj?.message === "string"
              ? respObj.message
              : typeof respObj?.error === "string"
                ? respObj.error
                : `Error del proveedor transaccional (HTTP ${providerRes.status}).`;
        }
      } catch (networkErr: any) {
        sendStatus = "failed";
        errorMessage = `Error de red al conectar con el proveedor de correo: ${String(networkErr?.message || networkErr)}`;
      }
    }

    // 6. Registrar resultado de forma atómica en public.email_outbound_logs (13 columnas canónicas verificadas)
    const sentAtIso = new Date().toISOString();
    const recordId = crypto.randomUUID();
    const senderAliasEmail = extractAddressEmail(fromEmail);
    const payloadJson = {
      body: bodyText,
      sender_alias: senderAliasEmail,
      sender_header: fromEmail,
      template_key: templateKey,
      template_name: templateName,
      recipient_role: recipientRole,
      signature_included: includeSignature,
      signature_id: includeSignature ? SIGNATURE_ID : null,
      provider: emailApiUrl.includes("resend.com") ? "resend" : "transactional_api",
      provider_message_id: providerMessageId,
      reply_to: replyToEmail,
      bcc: bccList,
      bcc_backup_enabled: bccList.length > 0,
      provider_response: providerResponse,
      error: errorMessage,
      sent_by_email: authCheck.admin.email,
      ip_address: ipAddress,
      geo_data: geoData,
    };

    // Esquema real verificado en producción (public.email_outbound_logs)
    const canonicalOnlyRow = {
      id: recordId,
      recipient_email: toEmail,
      sender_email: senderAliasEmail,
      subject,
      folio,
      template_name: templateName,
      body_text: bodyText,
      status: sendStatus,
      provider_message_id: providerMessageId,
      error_message: errorMessage,
      metadata: payloadJson,
      created_by: authCheck.admin.userId,
      created_at: sentAtIso,
    };

    const legacyOnlyRow = {
      id: recordId,
      folio,
      to_email: toEmail,
      from_email: senderAliasEmail,
      subject,
      status: sendStatus,
      payload: payloadJson,
      sent_at: sentAtIso,
    };

    const dbApiKey = serviceRoleKey || anonKey;
    const dbAuthHeader = serviceRoleKey ? `Bearer ${serviceRoleKey}` : authHeader!;
    let persisted = false;
    let persistError: string | null = null;
    let persistedRecord: Record<string, unknown> = canonicalOnlyRow;

    const tryInsertRow = async (candidateRow: Record<string, unknown>) => {
      const res = await fetch(`${supabaseUrl}/rest/v1/email_outbound_logs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: dbApiKey,
          Authorization: dbAuthHeader,
          Prefer: "return=representation",
        },
        body: JSON.stringify(candidateRow),
      });
      const textBody = await res.text();
      if (res.ok) {
        let returnedRow = candidateRow;
        try {
          const parsedBody = JSON.parse(textBody);
          if (Array.isArray(parsedBody) && parsedBody[0]) {
            returnedRow = parsedBody[0] as Record<string, unknown>;
          } else if (parsedBody && typeof parsedBody === "object") {
            returnedRow = parsedBody as Record<string, unknown>;
          }
        } catch {
          // conservar candidateRow si no vino representación
        }
        return { ok: true, errText: null as string | null, row: returnedRow };
      }
      return { ok: false, errText: textBody.slice(0, 350), row: candidateRow };
    };

    try {
      // 1er intento directo con las 13 columnas canónicas reales (cero HTTP 400 innecesarios)
      const canonicalAttempt = await tryInsertRow(canonicalOnlyRow);
      persisted = canonicalAttempt.ok;
      persistError = canonicalAttempt.errText;
      if (canonicalAttempt.ok) {
        persistedRecord = canonicalAttempt.row;
      } else if (persistError && /recipient_email|column|PGRST204/i.test(persistError)) {
        // Fallback solo si existiera una instancia antigua con columnas legacy
        const legacyAttempt = await tryInsertRow(legacyOnlyRow);
        if (legacyAttempt.ok) {
          persisted = true;
          persistError = null;
          persistedRecord = legacyAttempt.row;
        } else {
          persistError = canonicalAttempt.errText || legacyAttempt.errText;
        }
      }
    } catch (dbErr: any) {
      persistError = String(dbErr?.message || dbErr);
    }

    const buildPersistHint = (errText: string | null): string | null => {
      if (!errText) return null;
      if (/PGRST205|42P01|does not exist|schema cache/i.test(errText)) {
        return "Falta crear la tabla public.email_outbound_logs en Supabase. Ejecuta la migración SQL 20261210_email_outbound_logs.sql.";
      }
      if (/42501|row-level security|permission denied/i.test(errText)) {
        return serviceRoleKey
          ? "Supabase rechazó la escritura por permisos/RLS en public.email_outbound_logs. Revisa las políticas RLS de inserción."
          : "Permiso bloqueado por RLS en public.email_outbound_logs. Configura SUPABASE_SERVICE_ROLE_KEY en Cloudflare Pages o ejecuta 20261218_email_outbound_logs_canonical_rls_sync.sql.";
      }
      if (/401|403|JWT|Invalid API key/i.test(errText)) {
        return "Credenciales de Supabase inválidas o expiradas en el servidor. Verifica SUPABASE_SERVICE_ROLE_KEY y VITE_SUPABASE_ANON_KEY en Cloudflare Pages.";
      }
      return "Verifica la tabla public.email_outbound_logs y las variables de Supabase en Cloudflare Pages.";
    };

    const persistHint = persisted ? null : buildPersistHint(persistError);

    return jsonResponse(
      {
        ok: sendStatus === "sent",
        status: sendStatus,
        id: recordId,
        from_email: fromEmail,
        sender_alias: senderAliasEmail,
        reply_to: replyToEmail,
        bcc: bccList,
        provider_message_id: providerMessageId,
        sent_at: sentAtIso,
        persisted,
        persist_error: persistError,
        persist_hint: persistHint,
        record: persistedRecord,
        error: errorMessage || undefined,
        missing_env: missingEnv.length > 0 ? missingEnv : undefined,
      },
      200
    );
  } catch (err: any) {
    return jsonResponse(
      {
        ok: false,
        status: "failed",
        error: String(err?.message || "Error interno procesando el envío de correo."),
      },
      500
    );
  }
}
