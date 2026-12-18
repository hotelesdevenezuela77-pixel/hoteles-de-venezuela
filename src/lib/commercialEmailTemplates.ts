import { OFFICIAL_WHATSAPP_DISPLAY, OFFICIAL_WHATSAPP_NUMBER } from "@/config/whatsapp";
import {
  CORPORATE_EMAILS,
  DEFAULT_CORPORATE_FROM_EMAIL,
} from "@/config/corporateEmails";
import { sanitizeQueryValue } from "@/lib/salesDepartmentStore";

export const EXECUTIVE_SIGNATURE_ID = "hdv_ventas_v2";
export const DEFAULT_COMMERCIAL_FROM_EMAIL = DEFAULT_CORPORATE_FROM_EMAIL;
export const OFFICIAL_LOGO_HTTPS_URL =
  "https://hotelesdevenezuela.com/images/logo-hdv-transparent.png";
export const OFFICIAL_HV_PIN_HTTPS_URL =
  "https://hotelesdevenezuela.com/images/favicon-hdv-192.png";
export const OFFICIAL_SEAL_HTTPS_URL =
  "https://hotelesdevenezuela.com/images/sello-hdv.png";
export const OFFICIAL_FLAG_VE_HTTPS_URL =
  "https://hotelesdevenezuela.com/images/flags/ve.png";
export const OFFICIAL_FLAG_US_HTTPS_URL =
  "https://hotelesdevenezuela.com/images/flags/us.png";
export const OFFICIAL_EMAIL_BANNER_HTTPS_URL =
  "https://hotelesdevenezuela.com/images/hoteles-de-venezuela-77.jpg";
export const LEGAL_DUAL_ENTITY_TEXT =
  "Operado por Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5) 🇻🇪 & Hoteles de Venezuela LLC (USA) 🇺🇸";

export type RecipientRoleKey = "recepcion_general" | "ventas_gerencia";

export interface RecipientRoleOption {
  key: RecipientRoleKey;
  label: string;
  shortLabel: string;
  description: string;
}

export const DEFAULT_RECIPIENT_ROLE: RecipientRoleKey = "ventas_gerencia";

export const RECIPIENT_ROLE_OPTIONS: RecipientRoleOption[] = [
  {
    key: "recepcion_general",
    label: "Recepción / Redes / Canal General",
    shortLabel: "Recepción / General",
    description:
      "Solicita amablemente derivar al área comercial, gerencia o propietario y facilita el reenvío con el enlace del pre-registro.",
  },
  {
    key: "ventas_gerencia",
    label: "Ventas / Gerencia / Propietario",
    shortLabel: "Ventas / Gerencia",
    description:
      "Enfoque ejecutivo directo: captación directa, visibilidad SEO en Google, 0% comisiones y validación de ficha/cupo.",
  },
];

export interface CommercialEmailRoleVariant {
  subject?: string;
  body: string;
}

export interface CommercialEmailTemplate {
  key: string;
  name: string;
  description: string;
  defaultSubject: string;
  defaultBody: string;
  roleVariants?: Partial<Record<RecipientRoleKey, CommercialEmailRoleVariant>>;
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
    name: "Propuesta Comercial · Alianza 50 Fundadores 2027",
    description: "Presentación institucional para hoteles y posadas boutique (Alianza Top 50 Fundadores 2027 · trato directo 0% comisiones).",
    defaultSubject: "Alianza Top 50 Fundadores 2027 · Reservas directas sin comisiones — Hoteles de Venezuela",
    defaultBody: [
      "Estimado equipo de Ventas, Gerencia y Propietarios de {{ESTABLECIMIENTO}},",
      "",
      "Les saludamos desde el Departamento de Ventas y Alianzas de Hoteles de Venezuela (hotelesdevenezuela.com), la guía turística y directorio oficial posicionado en el 1er lugar de Google para búsquedas de hoteles en Venezuela.",
      "",
      "Nos ponemos en contacto para presentarles nuestra Alianza Top 50 Fundadores 2027 (50 Cupos Fundadores unificados), enfocada en visibilidad orgánica SEO en Google y captación directa hacia su central de reservas y WhatsApp oficial, con 0% comisiones / trato directo sin intermediarios (100% de cada reserva para el establecimiento).",
      "",
      "Quedamos atentos para validar su ficha oficial bajo el folio asignado ({{FOLIO}}), confirmar su cupo dentro de los 50 Fundadores y avanzar en la activación comercial por esta vía o por WhatsApp directo.",
      "",
      "Reciban un cordial saludo,",
    ].join("\n"),
    roleVariants: {
      recepcion_general: {
        subject: "Para derivar a Ventas / Gerencia · Alianza 50 Fundadores 2027 — Hoteles de Venezuela",
        body: [
          "Estimado equipo de Recepción y Atención al Cliente de {{ESTABLECIMIENTO}},",
          "",
          "Les saludamos cordialmente desde el Departamento de Ventas y Alianzas de Hoteles de Venezuela (hotelesdevenezuela.com). Mucho les agradeceremos poder derivar o reenviar este correo al Departamento de Ventas, Gerencia General o Propietario/a de {{ESTABLECIMIENTO}}.",
          "",
          "Resumen breve para facilitar el reenvío: se trata de nuestra Alianza Top 50 Fundadores 2027 (50 cupos unificados), que ofrece visibilidad orgánica SEO en Google y reservas directas con 0% comisiones ni intermediarios directo al WhatsApp y canal oficial del establecimiento.",
          "",
          "Si pueden reenviarles este mensaje junto con la referencia de ficha ({{FOLIO}}) y el enlace de pre-registro cuando esté adjunto, o indicarnos el correo directo del área comercial, se los agradeceremos enormemente.",
          "",
          "Muchas gracias de antemano y un cordial saludo,",
        ].join("\n"),
      },
    },
  },
  {
    key: "cliente_exclusivo_prestigio_2026",
    name: "Cliente Exclusivo · Prestigio 2027 (Top 50)",
    description: "Invitación ejecutiva personalizada para propiedades seleccionadas en la Colección Prestigio 2027 (Alianza Top 50 Fundadores 2027, 0% comisiones).",
    defaultSubject: "Invitación Exclusiva · Colección Prestigio 2027 (Top 50) — {{ESTABLECIMIENTO}} ({{FOLIO}})",
    defaultBody: [
      "Estimado equipo de Ventas, Gerencia y Propietarios de {{ESTABLECIMIENTO}},",
      "",
      "Les saludamos cordialmente desde el Departamento de Ventas y Alianzas de Hoteles de Venezuela (hotelesdevenezuela.com). Por la trayectoria y estándar de excelencia de su propiedad{{DESTINO_EN}}, hemos seleccionado a {{ESTABLECIMIENTO}} como candidato exclusivo dentro de nuestra Colección Prestigio 2027 (Alianza Top 50 Fundadores 2027).",
      "",
      "Nuestro modelo está diseñado para captación directa y visibilidad orgánica SEO en Google bajo 0% comisiones y trato directo sin intermediarios: cada viajero conecta directamente con su central de reservas y WhatsApp oficial, conservando el 100% de cada estadía para el establecimiento.",
      "",
      "Ya hemos adelantado su ficha oficial bajo el folio asignado {{FOLIO}} dentro de los 50 cupos fundadores unificados. Pueden revisar, validar sus datos y confirmar su cupo desde su enlace privado:",
      "",
      "{{ENLACE_PREREGISTRO}}",
      "",
      "Quedamos a su entera disposición por esta vía o por WhatsApp directo para completar la validación de su ficha y cerrar la activación preferencial de Prestigio 2027.",
      "",
      "Reciban un cordial saludo,",
    ].join("\n"),
    roleVariants: {
      recepcion_general: {
        subject: "Para remitir a Gerencia / Ventas · Invitación Prestigio 2027 — {{ESTABLECIMIENTO}} ({{FOLIO}})",
        body: [
          "Estimado equipo de Recepción y Atención de {{ESTABLECIMIENTO}},",
          "",
          "Les saludamos cordialmente desde el Departamento de Ventas y Alianzas de Hoteles de Venezuela (hotelesdevenezuela.com). Mucho les agradeceremos poder derivar o reenviar esta invitación ejecutiva a la Gerencia General, Departamento de Ventas o Propietario/a de {{ESTABLECIMIENTO}}.",
          "",
          "Resumen breve para facilitar el reenvío: por su trayectoria{{DESTINO_EN}}, preseleccionamos a {{ESTABLECIMIENTO}} dentro de la Colección Prestigio 2027 (Alianza Top 50 Fundadores 2027 · 50 cupos unificados), con visibilidad orgánica SEO en Google y reservas directas con 0% comisiones, bajo el folio {{FOLIO}}.",
          "",
          "Dejamos listo el enlace oficial de la ficha pre-registrada para reenviar y revisar en un clic:",
          "",
          "{{ENLACE_PREREGISTRO}}",
          "",
          "Agradecemos de antemano su apoyo haciendo llegar este correo al responsable comercial o de dirección. Quedamos a la orden por esta vía o por WhatsApp directo.",
          "",
          "Muchas gracias y un cordial saludo,",
        ].join("\n"),
      },
    },
  },
  {
    key: "validacion_ficha_preregistro",
    name: "Validación de Ficha Pre-Registrada (con Folio)",
    description: "Invitación al titular para revisar y activar su ficha publicada en el directorio.",
    defaultSubject: "Validación de ficha oficial en Hoteles de Venezuela ({{FOLIO}})",
    defaultBody: [
      "Estimado equipo de Ventas, Gerencia y Propietarios de {{ESTABLECIMIENTO}},",
      "",
      "Les informamos desde el Departamento de Ventas de Hoteles de Venezuela que hemos preparado la ficha oficial de su establecimiento bajo el folio asignado {{FOLIO}}, dentro de los 50 cupos fundadores unificados.",
      "",
      "Nuestro enfoque es potenciar su visibilidad orgánica SEO en Google y captación directa hacia su equipo comercial y WhatsApp oficial con 0% comisiones / trato directo sin intermediarios (100% para el establecimiento). Nos gustaría validar sus datos de contacto directo, servicios destacados y fotografías oficiales para activar y cerrar su incorporación.",
      "",
      "Pueden responder a este correo o escribirnos directamente por WhatsApp indicando su folio de referencia.",
      "",
      "Atentamente,",
    ].join("\n"),
    roleVariants: {
      recepcion_general: {
        subject: "Para derivar a Gerencia / Ventas · Validación de ficha oficial ({{FOLIO}})",
        body: [
          "Estimado equipo de Recepción y Comunicaciones de {{ESTABLECIMIENTO}},",
          "",
          "Les escribimos desde el Departamento de Ventas de Hoteles de Venezuela (hotelesdevenezuela.com) para solicitarles amablemente que puedan derivar o reenviar este correo al Departamento de Ventas, Gerencia o Propietario/a de {{ESTABLECIMIENTO}}.",
          "",
          "Resumen breve para facilitar el reenvío: adelantamos la ficha oficial del establecimiento bajo el folio {{FOLIO}} dentro de nuestros 50 cupos unificados, orientada a visibilidad SEO en Google y reservas directas con 0% comisiones.",
          "",
          "Pueden reenviarles este mismo mensaje (junto con el enlace oficial de la ficha para validación) o indicarnos a qué correo podemos escribirles directamente.",
          "",
          "Muchas gracias por su apoyo y un cordial saludo,",
        ].join("\n"),
      },
    },
  },
  {
    key: "seguimiento_comercial",
    name: "Seguimiento Comercial · Reunión Ejecutiva",
    description: "Seguimiento breve y respetuoso tras un primer contacto o envío de propuesta.",
    defaultSubject: "Seguimiento propuesta de visibilidad y reservas directas — Hoteles de Venezuela",
    defaultBody: [
      "Estimado equipo de Ventas, Gerencia y Propietarios de {{ESTABLECIMIENTO}},",
      "",
      "Les escribimos brevemente desde el Departamento de Ventas de Hoteles de Venezuela para dar seguimiento a nuestra comunicación anterior sobre la visibilidad orgánica SEO en Google y captación directa de su establecimiento en hotelesdevenezuela.com.",
      "",
      "Seguimos a su entera disposición para revisar en 10 minutos cómo canalizamos tráfico calificado directo a su central de reservas con 0% comisiones (100% para el establecimiento), validar su ficha bajo el folio asignado ({{FOLIO}}) y confirmar su cupo dentro de los 50 cupos unificados.",
      "",
      "Quedamos a la orden para coordinar el horario que mejor les convenga y concretar su activación.",
      "",
      "Cordialmente,",
    ].join("\n"),
    roleVariants: {
      recepcion_general: {
        subject: "Seguimiento · Derivación a Ventas / Gerencia — Hoteles de Venezuela",
        body: [
          "Estimado equipo de Recepción y Atención de {{ESTABLECIMIENTO}},",
          "",
          "Les saludamos nuevamente desde el Departamento de Ventas de Hoteles de Venezuela (hotelesdevenezuela.com) para consultar si tuvieron oportunidad de derivar o reenviar nuestra comunicación anterior a Gerencia, Ventas o Propietario/a.",
          "",
          "Resumen breve para el reenvío: se trata de la validación de su ficha ({{FOLIO}}) dentro de los 50 cupos unificados, con visibilidad SEO en Google y reservas directas con 0% comisiones. Pueden reenviar este mismo mensaje con el enlace oficial de la ficha o compartirnos el contacto directo del área comercial.",
          "",
          "Agradecemos mucho su colaboración y quedamos atentos.",
          "",
          "Muchas gracias y un cordial saludo,",
        ].join("\n"),
      },
    },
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
  /(?:https?:\/\/[^\s<>"']*|(?:www\.)?hotelesdevenezuela\.com)\/pre-registro(?:\?[^\s<>"']*)?|(?<=^|[\s(])\/pre-registro(?:\?[^\s<>"']*)?/gi;

export function ensureFullPreRegistrationUrl(
  rawUrl: string,
  folio?: string | null,
  slug?: string | null
): string {
  const safeFolio = normalizeCommercialFolio(folio);
  const safeSlugInput = sanitizeQueryValue(slug)
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  const trimmed = String(rawUrl || "").trim();
  const base = trimmed || "https://hotelesdevenezuela.com/pre-registro";
  try {
    const parsed = new URL(
      base.startsWith("http") ? base : `https://hotelesdevenezuela.com${base.startsWith("/") ? base : `/${base}`}`
    );
    const existingFolio = normalizeCommercialFolio(parsed.searchParams.get("folio"));
    const finalFolio = existingFolio || safeFolio;

    const existingSlug = sanitizeQueryValue(parsed.searchParams.get("slug"))
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    const finalSlug = existingSlug || safeSlugInput;

    // URL limpia: conservar únicamente `folio` y `slug` (sin `contacto=` ni parámetros largos)
    const cleanParams = new URLSearchParams();
    if (finalFolio) cleanParams.set("folio", finalFolio);
    if (finalSlug) cleanParams.set("slug", finalSlug);

    const cleanQuery = cleanParams.toString();
    return `${parsed.origin}/pre-registro${cleanQuery ? `?${cleanQuery}` : ""}`;
  } catch {
    const cleanParams = new URLSearchParams();
    if (safeFolio) cleanParams.set("folio", safeFolio);
    if (safeSlugInput) cleanParams.set("slug", safeSlugInput);
    const cleanQuery = cleanParams.toString();
    return `https://hotelesdevenezuela.com/pre-registro${cleanQuery ? `?${cleanQuery}` : ""}`;
  }
}

export function sanitizePreRegistrationUrlsInText(text: string, fallbackFolio?: string | null): string {
  if (!text) return "";
  return text.replace(
    /https?:\/\/[^\s<>"')]*\/pre-registro(?:\?[^\s<>"')]*)?/gi,
    (rawMatch) => {
      const trailing = rawMatch.match(/[.,;:]+$/)?.[0] || "";
      const cleanRaw = trailing ? rawMatch.slice(0, -trailing.length) : rawMatch;
      return `${ensureFullPreRegistrationUrl(cleanRaw, fallbackFolio)}${trailing}`;
    }
  );
}

export function extractPreRegistrationUrlFromBody(body: string): string | null {
  if (!body) return null;
  const match = body.match(/https?:\/\/[^\s<>"']*\/pre-registro(?:\?[^\s<>"']*)?/i);
  return match ? match[0].trim().replace(/[.,;:]+$/, "") : null;
}

export function resolveCommercialTemplateForRole(params: {
  template: CommercialEmailTemplate;
  role: RecipientRoleKey;
  folio?: string;
  context?: CommercialEmailTemplateContext;
  preserveInsertedUrl?: string | null;
}): { subject: string; body: string } {
  const { template, role, folio, context, preserveInsertedUrl } = params;
  const variant = template.roleVariants?.[role];
  const rawSubject = variant?.subject ?? template.defaultSubject;
  const rawBody = variant?.body ?? template.defaultBody;

  const effectiveUrl = (preserveInsertedUrl || context?.preRegistrationUrl || "").trim();
  const mergedContext: CommercialEmailTemplateContext = {
    ...context,
    folio: context?.folio ?? folio,
    preRegistrationUrl: effectiveUrl || undefined,
  };

  const resolvedSubject = applyTemplateVariables(rawSubject, folio, mergedContext);
  let resolvedBody = applyTemplateVariables(rawBody, folio, mergedContext);

  // Si ya había un enlace /pre-registro?... insertado manualmente en el cuerpo y la plantilla
  // actual no incluye {{ENLACE_PREREGISTRO}}, re-inyectarlo automáticamente para nunca perderlo al cambiar de rol.
  if (effectiveUrl && !rawBody.includes("{{ENLACE_PREREGISTRO}}") && !extractPreRegistrationUrlFromBody(resolvedBody)) {
    const inserted = insertPreRegistrationLinkIntoBody({
      currentBody: resolvedBody,
      url: effectiveUrl,
      folio: mergedContext.folio || "",
      establishmentName: mergedContext.establishmentName || "",
      destination: mergedContext.destination,
      recipientRole: role,
    });
    resolvedBody = inserted.nextBody;
  }

  return { subject: resolvedSubject, body: resolvedBody };
}

/**
 * Adapta saludo y apertura en modo "Redacción libre" según el rol elegido,
 * conservando íntegramente el resto del borrador y cualquier enlace de pre-registro ya insertado.
 */
export function adaptFreeformBodyForRole(params: {
  currentBody: string;
  role: RecipientRoleKey;
  context?: CommercialEmailTemplateContext;
}): string {
  const { currentBody, role, context } = params;
  const estName = (context?.establishmentName || "").trim();
  const safeFolio = normalizeCommercialFolio(context?.folio);

  const greeting =
    role === "recepcion_general"
      ? estName
        ? `Estimado equipo de Recepción y Atención de ${estName},`
        : "Estimado equipo de Recepción y Atención,"
      : estName
        ? `Estimado equipo de Ventas, Gerencia y Dirección de ${estName},`
        : "Estimado equipo de Ventas, Gerencia y Dirección,";

  const introByRole: Record<RecipientRoleKey, string> = {
    recepcion_general:
      "Les saludamos desde Hoteles de Venezuela (hotelesdevenezuela.com). Mucho les agradeceremos derivar o reenviar este mensaje al área comercial, gerencia o propietario/a para facilitar la revisión de su ficha y enlace de pre-registro (trato directo, 0% comisiones).",
    ventas_gerencia:
      "Les saludamos desde el Departamento de Ventas y Alianzas de Hoteles de Venezuela (hotelesdevenezuela.com). Nos ponemos en contacto directo para conversar sobre captación directa de viajeros, visibilidad orgánica SEO en Google, 0% comisiones y validación de su ficha dentro de los 50 cupos fundadores unificados.",
  };

  const trimmed = (currentBody || "").replace(/\r\n/g, "\n").trim();
  if (!trimmed) {
    const folioNote = safeFolio ? `\n\nFolio de referencia: ${safeFolio}` : "";
    const urlNote = context?.preRegistrationUrl
      ? `\n\n${
          role === "recepcion_general"
            ? "Enlace listo para reenviar al área comercial / gerencia:"
            : "Enlace privado de revisión y validación:"
        }\n${context.preRegistrationUrl}`
      : "";
    return `${greeting}\n\n${introByRole[role]}${folioNote}${urlNote}\n\nReciban un cordial saludo,`;
  }

  const blocks = trimmed.split(/\n{2,}/);
  const firstIsGreeting =
    /^(estimad[oa]s?|hola|buenos d[ií]as|buenas tardes|saludos|distinguid[oa]s?)/i.test(blocks[0]) &&
    blocks[0].length <= 140;

  const isManagedIntro = (text: string) =>
    text === introByRole.recepcion_general || text === introByRole.ventas_gerencia;

  if (firstIsGreeting) {
    blocks[0] = greeting;
    if (blocks[1] && isManagedIntro(blocks[1])) {
      blocks[1] = introByRole[role];
    }
    return blocks.join("\n\n");
  }

  if (isManagedIntro(blocks[0])) {
    blocks[0] = introByRole[role];
    return `${greeting}\n\n${blocks.join("\n\n")}`;
  }

  return `${greeting}\n\n${trimmed}`;
}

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
  recipientRole?: RecipientRoleKey;
}): { nextBody: string; mode: "replaced_marker" | "replaced_url" | "inserted_cursor" | "inserted_block" } {
  const {
    currentBody,
    url,
    folio,
    establishmentName,
    destination,
    cursorStart,
    cursorEnd,
    recipientRole = DEFAULT_RECIPIENT_ROLE,
  } = params;
  const cleanUrl = ensureFullPreRegistrationUrl(url, folio);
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

  // 2. Si el cuerpo ya contiene cualquier URL o ruta previa de /pre-registro (genérica o con parámetros), reemplazarla sin tocar el resto
  PRE_REGISTRATION_URL_REGEX.lastIndex = 0;
  if (PRE_REGISTRATION_URL_REGEX.test(working)) {
    PRE_REGISTRATION_URL_REGEX.lastIndex = 0;
    return {
      nextBody: working.replace(PRE_REGISTRATION_URL_REGEX, cleanUrl),
      mode: "replaced_url",
    };
  }

  const linkPrefix =
    recipientRole === "recepcion_general"
      ? "Enlace listo para reenviar al área de Ventas / Gerencia"
      : "Enlace privado de revisión y validación";
  const labelLine = estName
    ? `${linkPrefix} (${estName}${safeFolio ? ` · Folio ${safeFolio}` : ""}):`
    : `${linkPrefix}${safeFolio ? ` (Folio ${safeFolio})` : ""}:`;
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
    /\n\n(Reciban un cordial saludo,|Atentamente,|Cordialmente,|Saludos cordiales,|Un cordial saludo,|Muchas gracias)/i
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
 * Incluye monograma HV, banderas PNG de Venezuela y USA (compatibles con Gmail/Outlook),
 * sello oficial verificado de Hoteles de Venezuela y botones de acción responsivos.
 */
export function buildExecutiveSignatureHtml(options?: { includeLegalFooter?: boolean }): string {
  const waHref = `https://wa.me/${OFFICIAL_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    "Hola equipo de Ventas de Hoteles de Venezuela, respondo a su correo comercial."
  )}`;
  const flagVeHeader = `<img src="${OFFICIAL_FLAG_VE_HTTPS_URL}" alt="VE" width="18" height="12" style="display:inline-block;width:18px;height:12px;vertical-align:middle;border:0;border-radius:2px;margin-left:4px;box-shadow:0 0 0 1px rgba(15,23,42,0.12);" />`;
  const flagUsHeader = `<img src="${OFFICIAL_FLAG_US_HTTPS_URL}" alt="US" width="18" height="12" style="display:inline-block;width:18px;height:12px;vertical-align:middle;border:0;border-radius:2px;margin-left:4px;box-shadow:0 0 0 1px rgba(15,23,42,0.12);" />`;
  const flagVeFooter = `<img src="${OFFICIAL_FLAG_VE_HTTPS_URL}" alt="🇻🇪" width="16" height="11" style="display:inline-block;width:16px;height:11px;vertical-align:middle;border:0;border-radius:2px;margin:0 2px;" />`;
  const flagUsFooter = `<img src="${OFFICIAL_FLAG_US_HTTPS_URL}" alt="🇺🇸" width="16" height="11" style="display:inline-block;width:16px;height:11px;vertical-align:middle;border:0;border-radius:2px;margin:0 2px;" />`;

  const optionalLegalFooterRow = options?.includeLegalFooter
    ? [
        '  <tr>',
        '    <td style="padding-top:12px;">',
        '      <div style="border-radius:10px;overflow:hidden;">',
        '        <a href="https://hotelesdevenezuela.com" target="_blank" rel="noopener noreferrer" style="display:block;border:0;text-decoration:none;line-height:0;font-size:0;">',
        `          <img src="${OFFICIAL_EMAIL_BANNER_HTTPS_URL}" alt="Hoteles de Venezuela - Su Guía Turística" width="100%" style="display:block; width:100%; height:auto; border:0;" />`,
        '        </a>',
        '        <div style="background-color:#0e011f;padding:12px 14px;border-top:2px solid #9B00CC;text-align:center;">',
        '          <div style="font-size:11px;font-weight:700;color:#ffffff;letter-spacing:0.2px;line-height:1.45;">&copy; 2026&ndash;2027 Hoteles de Venezuela &middot; Su Gu&iacute;a Tur&iacute;stica &middot; Barquisimeto, Venezuela</div>',
        `          <div style="font-size:10px;color:#e2e8f0;margin-top:5px;line-height:1.5;">Operado por Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5) ${flagVeFooter} &amp; Hoteles de Venezuela LLC (USA) ${flagUsFooter}</div>`,
        '        </div>',
        '      </div>',
        '    </td>',
        '  </tr>',
      ].join("\n")
    : "";

  return [
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;margin-top:24px;border-collapse:collapse;font-family:Montserrat,Arial,Helvetica,sans-serif;color:#1e293b;">',
    '  <tr>',
    '    <td style="padding:16px 0 14px 0;border-top:1px solid #e2e8f0;border-bottom:2px solid #00C8D4;">',
    '      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">',
    '        <tr>',
    '          <td style="vertical-align:middle;padding-right:12px;width:54px;">',
    `            <img src="${OFFICIAL_HV_PIN_HTTPS_URL}" alt="Hoteles de Venezuela HV" width="46" height="46" style="display:block;width:46px;height:46px;border:0;border-radius:10px;" />`,
    '          </td>',
    '          <td style="vertical-align:middle;padding-right:8px;">',
    `            <div style="font-size:14px;font-weight:800;color:#0e011f;line-height:1.3;">Hoteles de Venezuela &mdash; Dpto. de Ventas ${flagVeHeader}${flagUsHeader}</div>`,
    '            <div style="font-size:12px;font-weight:600;color:#9B00CC;line-height:1.35;margin-top:2px;">Departamento de Ventas &amp; Alianzas &middot; Su Gu&iacute;a Tur&iacute;stica</div>',
    `            <div style="font-size:11px;font-weight:600;color:#475569;line-height:1.35;margin-top:3px;word-break:break-word;">${CORPORATE_EMAILS.ventas} &middot; hotelesdevenezuela.com</div>`,
    '          </td>',
    '          <td style="vertical-align:middle;text-align:right;width:62px;padding-left:6px;">',
    `            <img src="${OFFICIAL_SEAL_HTTPS_URL}" alt="Sello Oficial Verificado Hoteles de Venezuela" width="56" height="56" style="display:inline-block;width:56px;height:56px;max-width:56px;border:0;" />`,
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
    `        <a href="${waHref}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin:0 0 8px 0;padding:8px 15px;background-color:#FF0096;color:#ffffff;font-size:11px;line-height:1.3;font-weight:700;text-decoration:none;border-radius:7px;letter-spacing:0.3px;">WhatsApp Directo: ${OFFICIAL_WHATSAPP_DISPLAY}</a>`,
    '      </div>',
    '    </td>',
    '  </tr>',
    optionalLegalFooterRow,
    '</table>',
  ]
    .filter(Boolean)
    .join("\n");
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
  const normalizedBody = sanitizePreRegistrationUrlsInText(
    (params.bodyText || "").replace(/\r\n/g, "\n").trim(),
    params.folio
  );
  const safeFolio = isValidCommercialFolio(params.folio)
    ? normalizeCommercialFolio(params.folio)
    : null;

  const paragraphs = normalizedBody
    ? normalizedBody
        .split(/\n{2,}/)
        .map((block) => {
          const escaped = escapeHtml(block).replace(/\n/g, "<br />");
          const linkified = escaped.replace(
            /(https?:\/\/[^\s<>"')]+)/g,
            (rawMatch) => {
              const trailing = rawMatch.match(/[.,;:]+$/)?.[0] || "";
              const cleanHref = trailing ? rawMatch.slice(0, -trailing.length) : rawMatch;
              return `<a href="${cleanHref}" target="_blank" rel="noopener noreferrer" style="color:#009fb0;font-weight:700;text-decoration:underline;word-break:break-all;">${cleanHref}</a>${trailing}`;
            }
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

  const preRegCtaUrl = extractPreRegistrationUrlFromBody(normalizedBody);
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
    '      <td style="padding:26px 28px 18px 28px;background-color:#ffffff;">',
    folioRibbon,
    paragraphs,
    preRegCtaBlock,
    benefitsCallout,
    params.includeSignature ? buildExecutiveSignatureHtml() : "",
    '      </td>',
    '    </tr>',
    '    <tr>',
    '      <td style="padding:0;line-height:0;font-size:0;background-color:#0e011f;">',
    '        <a href="https://hotelesdevenezuela.com" target="_blank" rel="noopener noreferrer" style="display:block;border:0;text-decoration:none;">',
    `          <img src="${OFFICIAL_EMAIL_BANNER_HTTPS_URL}" alt="Hoteles de Venezuela - Su Guía Turística" width="100%" style="display:block; width:100%; height:auto; border:0;" />`,
    '        </a>',
    '      </td>',
    '    </tr>',
    '    <tr>',
    '      <td style="background-color:#0e011f;padding:16px 20px;text-align:center;border-top:2px solid #9B00CC;">',
    '        <div style="font-size:11px;font-weight:700;color:#ffffff;letter-spacing:0.2px;line-height:1.45;">&copy; 2026&ndash;2027 Hoteles de Venezuela &middot; Su Gu&iacute;a Tur&iacute;stica &middot; Barquisimeto, Venezuela</div>',
    `        <div style="font-size:10px;color:#e2e8f0;margin-top:5px;line-height:1.5;">Operado por Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5) <img src="${OFFICIAL_FLAG_VE_HTTPS_URL}" alt="🇻🇪" width="16" height="11" style="display:inline-block;width:16px;height:11px;vertical-align:middle;border:0;border-radius:2px;margin:0 2px;" /> &amp; Hoteles de Venezuela LLC (USA) <img src="${OFFICIAL_FLAG_US_HTTPS_URL}" alt="🇺🇸" width="16" height="11" style="display:inline-block;width:16px;height:11px;vertical-align:middle;border:0;border-radius:2px;margin:0 2px;" /></div>`,
    '        <div style="font-size:10px;color:#cbd5e1;margin-top:5px;">Comunicaci&oacute;n comercial directa &middot; <a href="https://hotelesdevenezuela.com" target="_blank" rel="noopener noreferrer" style="color:#00C8D4;text-decoration:none;font-weight:700;">https://hotelesdevenezuela.com</a></div>',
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
    "Hoteles de Venezuela — Dpto. de Ventas 🇻🇪 🇺🇸",
    "Departamento de Ventas & Alianzas · Sello Oficial Verificado HDV",
    "0% Comisiones · Trato Directo · Posicionamiento Orgánico",
    `Correo: ${CORPORATE_EMAILS.ventas}`,
    "Web: https://hotelesdevenezuela.com",
    `WhatsApp Directo: https://wa.me/${OFFICIAL_WHATSAPP_NUMBER} (${OFFICIAL_WHATSAPP_DISPLAY})`,
    "© 2026–2027 Hoteles de Venezuela · Su Guía Turística · Barquisimeto, Venezuela",
    LEGAL_DUAL_ENTITY_TEXT,
  ].join("\n");
}
