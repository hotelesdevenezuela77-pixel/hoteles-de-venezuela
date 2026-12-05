import { OFFICIAL_WHATSAPP_DISPLAY, OFFICIAL_WHATSAPP_NUMBER } from "@/config/whatsapp";

export const EXECUTIVE_SIGNATURE_ID = "hdv_director_v1";
export const DEFAULT_COMMERCIAL_FROM_EMAIL = "Israel de Jesús <direccion@hotelesdevenezuela.com>";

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
    description: "Correo comercial redactado desde cero con la firma ejecutiva oficial.",
    defaultSubject: "",
    defaultBody: "",
  },
  {
    key: "propuesta_alianza_50",
    name: "Propuesta Comercial · Alianza 50 Fundadores",
    description: "Presentación ejecutiva para hoteles y posadas boutique (trato directo 0% comisiones).",
    defaultSubject: "Alianza estratégica de reservas directas sin comisiones — Hoteles de Venezuela",
    defaultBody: [
      "Estimado equipo comercial,",
      "",
      "Les saluda Israel de Jesús, Director de Hoteles de Venezuela (hotelesdevenezuela.com), la guía turística y directorio oficial posicionado en el 1er lugar de Google para búsquedas de hoteles en Venezuela.",
      "",
      "Nos encantaría presentarles nuestra Alianza Estratégica de Reservas Directas, diseñada para que su establecimiento reciba solicitudes de viajeros nacionales e internacionales directo a su canal oficial de WhatsApp y reservas, con 0% de comisiones por intermediación.",
      "",
      "Quedo atento a coordinar una breve llamada o responder por esta vía o por WhatsApp para compartirles la ficha oficial y los beneficios preferenciales disponibles para su propiedad.",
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
      "Les informamos que hemos preparado y publicado la ficha informativa de su establecimiento en Hoteles de Venezuela bajo el folio de referencia {{FOLIO}}.",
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
      "Les escribo brevemente para dar seguimiento a nuestra comunicación anterior sobre la incorporación destacada de su establecimiento en hotelesdevenezuela.com.",
      "",
      "Seguimos a su entera disposición para revisar en 10 minutos cómo conectamos el tráfico orgánico calificado directo a su central de reservas sin comisiones.",
      "",
      "Quedo a la orden para coordinar el horario que mejor les convenga.",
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

/**
 * Firma ejecutiva profesional en tabla HTML con estilos 100% inline.
 * Compatible con Gmail, Outlook Desktop/Web, Apple Mail y clientes móviles.
 * Sin CSS externo ni imágenes base64 pesadas.
 */
export function buildExecutiveSignatureHtml(): string {
  const waHref = `https://wa.me/${OFFICIAL_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    "Hola Israel, respondo a su correo comercial de Hoteles de Venezuela."
  )}`;

  return [
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;margin-top:24px;border-collapse:collapse;font-family:Montserrat,Arial,Helvetica,sans-serif;color:#1e293b;">',
    '  <tr>',
    '    <td style="padding:0 0 12px 0;border-bottom:2px solid #00C8D4;">',
    '      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">',
    '        <tr>',
    '          <td style="vertical-align:middle;padding-right:14px;width:44px;">',
    '            <div style="width:40px;height:40px;border-radius:10px;background-color:#0e011f;color:#00C8D4;font-family:Georgia,serif;font-size:16px;font-weight:700;line-height:40px;text-align:center;letter-spacing:0.5px;">HDV</div>',
    '          </td>',
    '          <td style="vertical-align:middle;">',
    '            <div style="font-size:16px;font-weight:700;color:#0e011f;line-height:1.25;">Israel de Jes&uacute;s</div>',
    '            <div style="font-size:12px;font-weight:600;color:#9B00CC;line-height:1.35;margin-top:2px;">Director &mdash; Hoteles de Venezuela</div>',
    '          </td>',
    '        </tr>',
    '      </table>',
    '    </td>',
    '  </tr>',
    '  <tr>',
    '    <td style="padding:10px 0 12px 0;">',
    '      <div style="font-size:12px;font-weight:700;color:#0f172a;letter-spacing:0.2px;">Reservas directas sin intermediarios &middot; <span style="color:#FF0096;">0% comisiones</span></div>',
    '    </td>',
    '  </tr>',
    '  <tr>',
    '    <td style="padding:0;">',
    '      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">',
    '        <tr>',
    '          <td style="padding-right:10px;padding-bottom:6px;">',
    '            <a href="https://hotelesdevenezuela.com" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:7px 13px;background-color:#00C8D4;color:#ffffff;font-size:11px;font-weight:700;text-decoration:none;border-radius:6px;letter-spacing:0.3px;">hotelesdevenezuela.com</a>',
    '          </td>',
    '          <td style="padding-bottom:6px;">',
    `            <a href="${waHref}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:7px 13px;background-color:#FF0096;color:#ffffff;font-size:11px;font-weight:700;text-decoration:none;border-radius:6px;letter-spacing:0.3px;">WhatsApp Directo: ${OFFICIAL_WHATSAPP_DISPLAY}</a>`,
    '          </td>',
    '        </tr>',
    '      </table>',
    '    </td>',
    '  </tr>',
    '</table>',
  ].join("\n");
}

/**
 * Versión en texto plano equivalente de la firma ejecutiva.
 */
export function buildExecutiveSignatureText(): string {
  return [
    "--------------------------------------------------",
    "Israel de Jesús | Director — Hoteles de Venezuela",
    "Reservas directas sin intermediarios · 0% comisiones",
    "Web: https://hotelesdevenezuela.com",
    `WhatsApp Directo: https://wa.me/${OFFICIAL_WHATSAPP_NUMBER} (${OFFICIAL_WHATSAPP_DISPLAY})`,
  ].join("\n");
}
