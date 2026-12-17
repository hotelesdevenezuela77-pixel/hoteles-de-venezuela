export interface GuiaContactoDirecto {
  whatsapp?: string | null;
  telefono?: string | null;
  correo?: string | null;
  web?: string | null;
  instagram?: string | null;
}

export interface GuiaZonaEntorno {
  destino?: string | null;
  sector?: string | null;
  resumen_entorno?: string | null;
}

export interface GuiaSitioCercano {
  nombre: string;
  relacion?: string | null;
}

export interface GuiaReportajeRelacionado {
  titulo: string;
  slug_o_url: string;
}

export interface GuiaEnlaceSugerido {
  titulo: string;
  url: string;
  descripcion?: string | null;
}

export interface DatosGuiaJSONB {
  extracto_corto?: string | null;
  enfoque_viajero?: string | null;
  servicios_confirmados?: string[] | null;
  contacto_directo?: GuiaContactoDirecto | null;
  direccion_referencia?: string | null;
  como_llegar?: string | null;
  notas_operativas?: string | string[] | null;
  zona?: GuiaZonaEntorno | null;
  sitio_cercano?: GuiaSitioCercano | null;
  sitios_cercanos?: GuiaSitioCercano[] | null;
  consejos_practicos?: string[] | null;
  reportaje_relacionado?: GuiaReportajeRelacionado | null;
  enlaces_sugeridos?: GuiaEnlaceSugerido[] | null;
  destino_slug?: string | null;
  guia_relacionada_slug?: string | null;
  guia_relacionada_titulo?: string | null;
}

export interface GuiaEntity {
  id?: string | number;
  slug: string;
  titulo: string;
  categoria?: string | null;
  destino?: string | null;
  ciudad?: string | null;
  sector?: string | null;
  estado?: string | null;
  latitud?: number | null;
  longitud?: number | null;
  coordenadas_texto?: string | null;
  status?: "published" | "draft" | "archived" | string;
  updated_at?: string | null;
  datos_guia: DatosGuiaJSONB;
}

/**
 * Devuelve una cadena limpia o null si está vacía, es solo espacios o contiene
 * literales inválidos ("undefined", "null").
 */
export function cleanGuiaText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower === "undefined" || lower === "null" || lower === "n/a") return null;
  return trimmed;
}

/**
 * Filtra y deduplica listas de textos eliminando vacíos o valores nulos.
 */
export function cleanGuiaStringList(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of values) {
    const cleaned = cleanGuiaText(item);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(cleaned);
    }
  }
  return result;
}

/**
 * Formatea notas_operativas aceptando tanto texto plano como arreglo de viñetas.
 */
export function normalizeNotasOperativas(value: DatosGuiaJSONB["notas_operativas"]): string[] {
  if (Array.isArray(value)) {
    return cleanGuiaStringList(value);
  }
  const single = cleanGuiaText(value);
  return single ? [single] : [];
}

/**
 * Normaliza un número o enlace de WhatsApp para generar una URL segura wa.me.
 */
export function buildWhatsAppHref(raw: string): string | null {
  const cleaned = cleanGuiaText(raw);
  if (!cleaned) return null;
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  const digits = cleaned.replace(/[^0-9]/g, "");
  if (digits.length < 7) return null;
  return `https://wa.me/${digits}`;
}

/**
 * Normaliza un handle o URL de Instagram.
 */
export function buildInstagramHref(raw: string): { href: string; label: string } | null {
  const cleaned = cleanGuiaText(raw);
  if (!cleaned) return null;
  if (/^https?:\/\//i.test(cleaned)) {
    const handleMatch = cleaned.match(/instagram\.com\/([^/?#]+)/i);
    const label = handleMatch?.[1] ? `@${handleMatch[1].replace(/^@/, "")}` : cleaned;
    return { href: cleaned, label };
  }
  const handle = cleaned.replace(/^@/, "").replace(/\/+$/, "");
  if (!handle) return null;
  return {
    href: `https://instagram.com/${encodeURIComponent(handle)}`,
    label: `@${handle}`,
  };
}

/**
 * Normaliza una URL externa agregando https:// si falta protocolo.
 */
export function normalizeExternalUrl(raw: string): string | null {
  const cleaned = cleanGuiaText(raw);
  if (!cleaned) return null;
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  if (cleaned.startsWith("/")) return cleaned;
  return `https://${cleaned}`;
}

/**
 * Normaliza slug_o_url de un reportaje relacionado a ruta interna (/blog/...) o URL externa.
 */
export function resolveReportajeHref(slugOrUrl: string): { href: string; isExternal: boolean } | null {
  const cleaned = cleanGuiaText(slugOrUrl);
  if (!cleaned) return null;
  if (/^https?:\/\//i.test(cleaned)) {
    return { href: cleaned, isExternal: true };
  }
  if (cleaned.startsWith("/")) {
    return { href: cleaned, isExternal: false };
  }
  return { href: `/blog/${cleaned.replace(/^\/+/, "")}`, isExternal: false };
}
