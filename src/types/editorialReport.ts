// =============================================================================
// TIPOS CANÓNICOS: MOTOR CMS DE REPORTAJES TOP-10 (`public.editorial_reports`)
// Soporta imágenes públicas hospedadas en Cloudflare R2 (`image_key` + `image_url`)
// con fallback automático a placeholders locales SVG (`fallback_image_path`).
// =============================================================================

export type EditorialReportStatus = "draft" | "published" | "archived";

export type EditorialIconKey =
  | "bird"
  | "compass"
  | "trees"
  | "shield"
  | "map_pin"
  | "building"
  | "waves"
  | "sparkles"
  | "calendar"
  | "binoculars"
  | "feather"
  | "star";

export interface EditorialHeroMetric {
  icon: EditorialIconKey;
  label: string;
  value: string;
  bg: string;
}

export interface EditorialItemLinks {
  primary_label: string;
  primary_href: string;
  secondary_label?: string;
  secondary_href?: string;
  lodging_label: string;
  lodging_href: string;
}

export interface EditorialReportItem {
  id: string;
  slug: string;
  order: number;
  title: string;
  subtitle: string;
  badge?: string;
  filter_group: string;
  location_label: string;
  habitat_or_context: string;
  status_badge: string;
  highlights: string[];
  best_time_label: string;
  field_tip: string;
  /** Clave del objeto dentro del bucket de Cloudflare R2 (ej. editorial-reports/{slug}/{file}.webp) */
  image_key?: string | null;
  /** URL pública resuelta desde Cloudflare R2 / CDN */
  image_url?: string | null;
  /** Placeholder SVG local temporal mientras no se suba foto real a R2 */
  fallback_image_path?: string | null;
  image_alt: string;
  accent_hex: string;
  links: EditorialItemLinks;
}

export interface EditorialTipItem {
  icon: EditorialIconKey;
  bg: string;
  title: string;
  body: string;
}

export interface EditorialTipsSection {
  kicker: string;
  title: string;
  items: EditorialTipItem[];
}

export interface EditorialCtaSection {
  kicker: string;
  title: string;
  body: string;
  primary_label: string;
  primary_href: string;
  secondary_label?: string;
  secondary_href?: string;
}

export interface EditorialReportRecord {
  id?: string;
  slug: string;
  canonical_path: string;
  status: EditorialReportStatus;
  category_kicker: string;
  breadcrumb_section_label: string;
  breadcrumb_section_href: string;
  title: string;
  subtitle: string;
  seo_title: string;
  seo_description: string;
  seo_keywords: string;
  og_image_url?: string | null;
  hero_metrics: EditorialHeroMetric[];
  filter_title: string;
  filter_subtitle: string;
  filter_groups: string[];
  items: EditorialReportItem[];
  tips_section: EditorialTipsSection;
  cta_section: EditorialCtaSection;
  sitemap_priority: string;
  sitemap_changefreq: string;
  published_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export function getPublicMediaCdnBaseUrl(): string {
  const raw = String(
    (import.meta as any)?.env?.VITE_MEDIA_CDN_BASE_URL || ""
  )
    .trim()
    .replace(/\/+$/, "");
  return raw;
}

/**
 * Resuelve la URL pública de imagen para cualquier ítem del reportaje:
 *   1. `image_url` (URL pública R2 confirmada tras subir el .webp real)
 *   2. `fallback_image_path` (SVG local temporal cuando `image_key` es solo slot reservado aún sin subir)
 *   3. `${VITE_MEDIA_CDN_BASE_URL}/${image_key}` o `/media/${image_key}` si no existe fallback
 *   4. `/images/placeholder-hdv.svg`
 */
export function resolveEditorialItemImageUrl(item: Partial<EditorialReportItem>): string {
  const explicitUrl = String(item.image_url || "").trim();
  if (explicitUrl) {
    return explicitUrl;
  }

  const fallback = String(item.fallback_image_path || "").trim();
  if (fallback) {
    return fallback;
  }

  const key = String(item.image_key || "")
    .trim()
    .replace(/^\/+/, "");
  if (key) {
    const cdnBase = getPublicMediaCdnBaseUrl();
    return cdnBase ? `${cdnBase}/${key}` : `/media/${key}`;
  }

  return "/images/placeholder-hdv.svg";
}

export function resolveAbsoluteCanonicalUrl(canonicalPath: string): string {
  const clean = `/${String(canonicalPath || "").trim().replace(/^\/+|\/+$/g, "")}`;
  return `https://hotelesdevenezuela.com${clean === "/" ? "" : clean}`;
}

export function resolveAbsoluteMediaUrl(pathOrUrl?: string | null): string {
  const raw = String(pathOrUrl || "").trim();
  if (!raw) return "https://hotelesdevenezuela.com/images/og-banner.jpg";
  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://hotelesdevenezuela.com${raw.startsWith("/") ? raw : `/${raw}`}`;
}

/**
 * Resuelve la imagen de portada para una tarjeta de Reportaje Top-10:
 *   1. `og_image_url` personalizada si fue subida a R2 / editorial-reports
 *   2. Primera `item.image_url` real hospedada en Cloudflare R2 dentro de `items`
 *   3. Primera `item.fallback_image_path` específica (distinta del placeholder genérico)
 *   4. `og_image_url` o `/images/placeholder-hdv.svg`
 */
export function resolveEditorialReportCoverUrl(report: Partial<EditorialReportRecord>): {
  primaryUrl: string;
  fallbackUrl: string;
  r2Count: number;
} {
  const items = Array.isArray(report.items) ? report.items : [];
  const r2Items = items.filter((item) => Boolean(item?.image_url && String(item.image_url).trim()));
  const firstR2Url = r2Items.length > 0 ? String(r2Items[0].image_url).trim() : "";

  const ogRaw = String(report.og_image_url || "").trim();
  const isCustomR2Og =
    Boolean(ogRaw) &&
    (/\.r2\.dev\//i.test(ogRaw) ||
      /\/media\/editorial-reports\//i.test(ogRaw) ||
      /\/editorial-reports\//i.test(ogRaw));

  const firstSpecificFallback =
    items
      .map((item) => String(item?.fallback_image_path || "").trim())
      .find((p) => Boolean(p) && p !== "/images/placeholder-hdv.svg") || "";

  const fallbackUrl =
    firstSpecificFallback ||
    (ogRaw && ogRaw !== "/images/placeholder-hdv.svg" ? ogRaw : "") ||
    "/images/placeholder-hdv.svg";

  const primaryUrl = isCustomR2Og
    ? ogRaw
    : firstR2Url || fallbackUrl;

  return {
    primaryUrl,
    fallbackUrl,
    r2Count: r2Items.length,
  };
}
