// =============================================================================
// SERVICIO CMS DE REPORTAJES TOP-10 (SUPABASE JSONB + CLOUDFLARE R2 UPLOAD)
// =============================================================================

import { supabase } from "./supabase";
import {
  isTableUnavailable,
  markTableUnavailableIfMissing,
} from "./ownerPersistence";
import { optimizeEditorialImageToWebp } from "./editorialImageOptimizer";
import {
  AVES_CANONICAL_PATH,
  AVES_OG_IMAGE,
  AVES_SEO_DESCRIPTION,
  AVES_SEO_KEYWORDS,
  AVES_SEO_TITLE,
  BIRD_MACRO_REGIONS,
  VENEZUELA_BIRDS_BY_ZONE,
} from "@/data/avesVenezuela";
import {
  buildFaunaSingularSeedReportRecord,
  FAUNA_SINGULAR_CANONICAL_PATH,
  FAUNA_SINGULAR_SLUG,
} from "@/data/faunaSingularVenezuela";
import {
  buildPosadasExclusivasSeedReportRecord,
  POSADAS_EXCLUSIVAS_CANONICAL_PATH,
  POSADAS_EXCLUSIVAS_SLUG,
} from "@/data/posadasExclusivasVenezuela";
import type {
  EditorialReportItem,
  EditorialReportRecord,
  EditorialReportStatus,
} from "@/types/editorialReport";

export const EDITORIAL_REPORTS_TABLE = "editorial_reports";

export function slugifyEditorialText(raw: string): string {
  return String(raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/**
 * Construye el reportaje semilla de Aves de Venezuela por Zona desde el archivo
 * local para garantizar render inmediato y cero fallos incluso antes de aplicar SQL.
 */
export function buildAvesSeedReportRecord(): EditorialReportRecord {
  return {
    slug: "aves-de-venezuela-por-zona",
    canonical_path: AVES_CANONICAL_PATH,
    status: "published",
    category_kicker: "ECOTURISMO Y AVITURISMO EN VENEZUELA",
    breadcrumb_section_label: "Ecoturismo",
    breadcrumb_section_href: "/parques",
    title: "Aves de Venezuela por Zona",
    subtitle:
      "Con más de 1.400 especies registradas, Venezuela es uno de los países más megadiversos del planeta para el avistamiento de aves. Explora 10 aves emblemáticas por biorregión con su ficha de identificación, mejores horas de observación y posadas o campamentos cercanos con reserva directa 0% comisiones.",
    seo_title: AVES_SEO_TITLE,
    seo_description: AVES_SEO_DESCRIPTION,
    seo_keywords: AVES_SEO_KEYWORDS,
    og_image_url: AVES_OG_IMAGE,
    hero_metrics: [
      { icon: "bird", label: "Especies en guía", value: "10 Emblemáticas", bg: "#FF0096" },
      { icon: "compass", label: "Biorregiones", value: "5 Zonas Clave", bg: "#00C8D4" },
      { icon: "trees", label: "Áreas Protegidas", value: "8 Parques y Refugios", bg: "#9B00CC" },
      { icon: "shield", label: "Hospedaje Cercano", value: "0% Comisiones", bg: "#10b981" },
    ],
    filter_title: "Explora por zona de Venezuela",
    filter_subtitle:
      "Filtra las especies por región natural o salta directamente a su ficha técnica.",
    filter_groups: [...BIRD_MACRO_REGIONS],
    items: VENEZUELA_BIRDS_BY_ZONE.map((bird) => ({
      id: bird.id,
      slug: bird.slug,
      order: bird.order,
      title: bird.commonName,
      subtitle: bird.scientificName,
      badge: bird.distinctionBadge,
      filter_group: bird.macroRegion,
      location_label: bird.regionDetail,
      habitat_or_context: bird.habitatAndPark,
      status_badge: bird.conservationStatus,
      highlights: [...bird.identificationTraits],
      best_time_label: bird.bestTimeAndSeason,
      field_tip: bird.fieldTip,
      image_key: null,
      image_url: null,
      fallback_image_path: bird.imagePath,
      image_alt: bird.imageAlt,
      accent_hex: bird.accentHex,
      links: {
        primary_label: bird.links.destinationLabel,
        primary_href: bird.links.destinationHref,
        secondary_label: bird.links.parkLabel,
        secondary_href: bird.links.parkHref,
        lodging_label: bird.links.lodgingLabel,
        lodging_href: bird.links.lodgingHref,
      },
    })),
    tips_section: {
      kicker: "BUENAS PRÁCTICAS EN CAMPO",
      title: "Consejos para una ruta de aviturismo responsable",
      items: [
        {
          icon: "calendar",
          bg: "#00C8D4",
          title: "Planifica según la estación",
          body: "De noviembre a abril (temporada seca) el acceso por tierra a Llanos, Andes y Gran Sabana es más estable y las aves acuáticas se concentran en lagunas y esteros.",
        },
        {
          icon: "binoculars",
          bg: "#FF0096",
          title: "Equipo ligero y colores neutros",
          body: "Lleva binoculares 8x42 o 10x42, ropa en tonos tierra u oliva, repelente biodegradable y evita el uso de flash fotográfico cerca de nidos o cavernas como El Guácharo.",
        },
        {
          icon: "feather",
          bg: "#9B00CC",
          title: "Guías locales y hospedaje directo",
          body: "Apoya a guías comunitarios y posadas verificadas de cada parque nacional reservando directamente sin comisiones de intermediarios.",
        },
      ],
    },
    cta_section: {
      kicker: "ORGANIZA TU EXPEDICIÓN DE AVITURISMO",
      title: "Encuentra posadas, campamentos y eco-lodges en cada zona de Venezuela",
      body: "Contacta directamente con los anfitriones por WhatsApp sin cargos ocultos ni comisiones de intermediación en Morrocoy, Mérida, Canaima, Apure, Caripe, Choroní e Isla de Margarita.",
      primary_label: "Explorar Alojamientos",
      primary_href: "/establecimientos",
      secondary_label: "Ver Parques Nacionales",
      secondary_href: "/parques",
    },
    sitemap_priority: "0.8",
    sitemap_changefreq: "monthly",
    published_at: "2026-12-19T00:00:00.000Z",
    updated_at: "2026-12-19T00:00:00.000Z",
  };
}

export function normalizeEditorialReportRow(raw: any): EditorialReportRecord {
  const seed = buildAvesSeedReportRecord();
  const slug = slugifyEditorialText(raw?.slug || "reportaje-top-10");
  const rawCanonical = String(raw?.canonical_path || `/reportajes/${slug}`).trim();
  const canonicalPath = `/${rawCanonical.replace(/^\/+|\/+$/g, "")}`;
  const rawStatus = String(raw?.status || "draft").toLowerCase().trim();
  const status: EditorialReportStatus =
    rawStatus === "published"
      ? "published"
      : rawStatus === "archived"
        ? "archived"
        : "draft";

  const rawItems: EditorialReportItem[] = Array.isArray(raw?.items)
    ? raw.items.map((item: any, idx: number) => ({
        id: String(item?.id || `item-${idx + 1}`),
        slug: slugifyEditorialText(item?.slug || item?.title || `item-${idx + 1}`),
        order: Number(item?.order) || idx + 1,
        title: String(item?.title || `Elemento #${idx + 1}`),
        subtitle: String(item?.subtitle || ""),
        badge: item?.badge ? String(item.badge) : undefined,
        filter_group: String(item?.filter_group || "General"),
        location_label: String(item?.location_label || "Venezuela"),
        habitat_or_context: String(item?.habitat_or_context || ""),
        status_badge: String(item?.status_badge || "Verificado HDV"),
        highlights: Array.isArray(item?.highlights)
          ? item.highlights.map((h: any) => String(h)).filter(Boolean)
          : [],
        best_time_label: String(item?.best_time_label || "Todo el año"),
        field_tip: String(item?.field_tip || ""),
        image_key: item?.image_key ? String(item.image_key) : null,
        image_url: item?.image_url ? String(item.image_url) : null,
        fallback_image_path: item?.fallback_image_path
          ? String(item.fallback_image_path)
          : "/images/placeholder-hdv.svg",
        image_alt: String(item?.image_alt || `${item?.title || "Reportaje"} — Hoteles de Venezuela`),
        accent_hex: String(item?.accent_hex || "#00C8D4"),
        links: {
          primary_label: String(item?.links?.primary_label || "Explorar destino"),
          primary_href: String(item?.links?.primary_href || "/destinos"),
          secondary_label: item?.links?.secondary_label
            ? String(item.links.secondary_label)
            : undefined,
          secondary_href: item?.links?.secondary_href
            ? String(item.links.secondary_href)
            : undefined,
          lodging_label: String(item?.links?.lodging_label || "Ver hoteles y posadas"),
          lodging_href: String(item?.links?.lodging_href || "/establecimientos"),
        },
      }))
    : [];

  rawItems.sort((a, b) => a.order - b.order);

  const filterGroups =
    Array.isArray(raw?.filter_groups) && raw.filter_groups.length > 0
      ? raw.filter_groups.map((g: any) => String(g)).filter(Boolean)
      : Array.from(new Set(rawItems.map((it) => it.filter_group).filter(Boolean)));

  return {
    id: raw?.id ? String(raw.id) : undefined,
    slug,
    canonical_path: canonicalPath,
    status,
    category_kicker: String(raw?.category_kicker || "REPORTAJE TOP 10 · HOTELES DE VENEZUELA"),
    breadcrumb_section_label: String(raw?.breadcrumb_section_label || "Reportajes"),
    breadcrumb_section_href: String(raw?.breadcrumb_section_href || "/parques"),
    title: String(raw?.title || "Reportaje Top 10"),
    subtitle: String(raw?.subtitle || ""),
    seo_title: String(raw?.seo_title || `${raw?.title || "Reportaje Top 10"} | Hoteles de Venezuela`),
    seo_description: String(raw?.seo_description || raw?.subtitle || ""),
    seo_keywords: String(raw?.seo_keywords || ""),
    og_image_url: raw?.og_image_url ? String(raw.og_image_url) : AVES_OG_IMAGE,
    hero_metrics:
      Array.isArray(raw?.hero_metrics) && raw.hero_metrics.length > 0
        ? raw.hero_metrics
        : seed.hero_metrics,
    filter_title: String(raw?.filter_title || "Explora por zona o categoría"),
    filter_subtitle: String(
      raw?.filter_subtitle ||
        "Filtra los elementos del ranking o salta directamente a su ficha técnica."
    ),
    filter_groups: filterGroups,
    items: rawItems,
    tips_section:
      raw?.tips_section && Array.isArray(raw.tips_section.items)
        ? raw.tips_section
        : seed.tips_section,
    cta_section:
      raw?.cta_section && raw.cta_section.title ? raw.cta_section : seed.cta_section,
    sitemap_priority: String(raw?.sitemap_priority || "0.8"),
    sitemap_changefreq: String(raw?.sitemap_changefreq || "monthly"),
    published_at: raw?.published_at || null,
    created_at: raw?.created_at || undefined,
    updated_at: raw?.updated_at || undefined,
  };
}

export function getDefaultSeedEditorialReports(): EditorialReportRecord[] {
  return [
    buildAvesSeedReportRecord(),
    buildFaunaSingularSeedReportRecord(),
    buildPosadasExclusivasSeedReportRecord(),
  ];
}

function mergeSeedReportsWithRemote(remote: EditorialReportRecord[]): EditorialReportRecord[] {
  const bySlug = new Map<string, EditorialReportRecord>();
  for (const rep of remote) {
    bySlug.set(rep.slug, rep);
  }
  for (const seed of getDefaultSeedEditorialReports()) {
    if (!bySlug.has(seed.slug)) {
      bySlug.set(seed.slug, seed);
    }
  }
  return Array.from(bySlug.values());
}

export async function fetchPublishedEditorialReportBySlug(
  slug: string
): Promise<EditorialReportRecord | null> {
  const cleanSlug = slugifyEditorialText(slug);
  if (!cleanSlug) return null;

  if (!isTableUnavailable(EDITORIAL_REPORTS_TABLE)) {
    try {
      const { data, error } = await supabase
        .from(EDITORIAL_REPORTS_TABLE)
        .select("*")
        .eq("slug", cleanSlug)
        .eq("status", "published")
        .maybeSingle();

      if (error) {
        markTableUnavailableIfMissing(EDITORIAL_REPORTS_TABLE, error);
      } else if (data) {
        return normalizeEditorialReportRow(data);
      }
    } catch (err) {
      markTableUnavailableIfMissing(EDITORIAL_REPORTS_TABLE, err);
    }
  }

  if (cleanSlug === "aves-de-venezuela-por-zona") {
    return buildAvesSeedReportRecord();
  }
  if (cleanSlug === FAUNA_SINGULAR_SLUG) {
    return buildFaunaSingularSeedReportRecord();
  }
  if (cleanSlug === POSADAS_EXCLUSIVAS_SLUG) {
    return buildPosadasExclusivasSeedReportRecord();
  }
  return null;
}

export async function fetchPublishedEditorialReportByCanonicalPath(
  canonicalPath: string
): Promise<EditorialReportRecord | null> {
  const cleanPath = `/${String(canonicalPath || "").trim().replace(/^\/+|\/+$/g, "")}`;

  if (!isTableUnavailable(EDITORIAL_REPORTS_TABLE)) {
    try {
      const { data, error } = await supabase
        .from(EDITORIAL_REPORTS_TABLE)
        .select("*")
        .eq("canonical_path", cleanPath)
        .eq("status", "published")
        .maybeSingle();

      if (error) {
        markTableUnavailableIfMissing(EDITORIAL_REPORTS_TABLE, error);
      } else if (data) {
        return normalizeEditorialReportRow(data);
      }

      // Fallback por slug conocido si canonical_path difiere en formato
      const fallbackSlug =
        cleanPath === AVES_CANONICAL_PATH
          ? "aves-de-venezuela-por-zona"
          : cleanPath === FAUNA_SINGULAR_CANONICAL_PATH
            ? FAUNA_SINGULAR_SLUG
            : cleanPath === POSADAS_EXCLUSIVAS_CANONICAL_PATH
              ? POSADAS_EXCLUSIVAS_SLUG
              : "";

      if (fallbackSlug && !error) {
        const { data: slugData, error: slugErr } = await supabase
          .from(EDITORIAL_REPORTS_TABLE)
          .select("*")
          .eq("slug", fallbackSlug)
          .eq("status", "published")
          .maybeSingle();

        if (slugErr) {
          markTableUnavailableIfMissing(EDITORIAL_REPORTS_TABLE, slugErr);
        } else if (slugData) {
          return normalizeEditorialReportRow(slugData);
        }
      }
    } catch (err) {
      markTableUnavailableIfMissing(EDITORIAL_REPORTS_TABLE, err);
    }
  }

  if (cleanPath === AVES_CANONICAL_PATH) {
    return buildAvesSeedReportRecord();
  }
  if (cleanPath === FAUNA_SINGULAR_CANONICAL_PATH) {
    return buildFaunaSingularSeedReportRecord();
  }
  if (cleanPath === POSADAS_EXCLUSIVAS_CANONICAL_PATH) {
    return buildPosadasExclusivasSeedReportRecord();
  }
  return null;
}

export async function fetchPublishedEditorialReports(
  limit = 12
): Promise<EditorialReportRecord[]> {
  const safeLimit = Math.max(1, Math.min(50, Math.floor(limit)));
  const publishedSeeds = getDefaultSeedEditorialReports().filter(
    (seed) => seed.status === "published"
  );

  if (isTableUnavailable(EDITORIAL_REPORTS_TABLE)) {
    return publishedSeeds.slice(0, safeLimit);
  }

  try {
    const { data, error } = await supabase
      .from(EDITORIAL_REPORTS_TABLE)
      .select("*")
      .eq("status", "published")
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("updated_at", { ascending: false })
      .limit(safeLimit);

    if (error) {
      markTableUnavailableIfMissing(EDITORIAL_REPORTS_TABLE, error);
      return publishedSeeds.slice(0, safeLimit);
    }

    const remote = Array.isArray(data)
      ? data.map(normalizeEditorialReportRow).filter((rep) => rep.status === "published")
      : [];

    const bySlug = new Map<string, EditorialReportRecord>();
    for (const rep of remote) {
      bySlug.set(rep.slug, rep);
    }
    for (const seed of publishedSeeds) {
      if (!bySlug.has(seed.slug)) {
        bySlug.set(seed.slug, seed);
      }
    }

    return Array.from(bySlug.values()).slice(0, safeLimit);
  } catch (err) {
    markTableUnavailableIfMissing(EDITORIAL_REPORTS_TABLE, err);
    return publishedSeeds.slice(0, safeLimit);
  }
}

export async function fetchAdminEditorialReports(): Promise<{
  reports: EditorialReportRecord[];
  tableReady: boolean;
  error?: string;
}> {
  if (isTableUnavailable(EDITORIAL_REPORTS_TABLE)) {
    return {
      reports: getDefaultSeedEditorialReports(),
      tableReady: false,
      error: "Tabla public.editorial_reports aún no aplicada en Supabase (mostrando semillas locales).",
    };
  }

  try {
    const { data, error } = await supabase
      .from(EDITORIAL_REPORTS_TABLE)
      .select("*")
      .order("updated_at", { ascending: false });

    if (error) {
      const missing = markTableUnavailableIfMissing(EDITORIAL_REPORTS_TABLE, error);
      return {
        reports: getDefaultSeedEditorialReports(),
        tableReady: !missing,
        error: error.message,
      };
    }

    const normalized = Array.isArray(data) ? data.map(normalizeEditorialReportRow) : [];
    return {
      reports: mergeSeedReportsWithRemote(normalized),
      tableReady: true,
    };
  } catch (err: any) {
    markTableUnavailableIfMissing(EDITORIAL_REPORTS_TABLE, err);
    return {
      reports: getDefaultSeedEditorialReports(),
      tableReady: false,
      error: String(err?.message || "Error consultando public.editorial_reports"),
    };
  }
}

export async function saveEditorialReport(
  record: EditorialReportRecord
): Promise<EditorialReportRecord> {
  const cleanSlug = slugifyEditorialText(record.slug || record.title);
  if (!cleanSlug) {
    throw new Error("El slug del reportaje es obligatorio.");
  }

  const cleanCanonical =
    record.canonical_path && record.canonical_path.trim()
      ? `/${record.canonical_path.trim().replace(/^\/+|\/+$/g, "")}`
      : `/reportajes/${cleanSlug}`;

  const reorderedItems = record.items.map((item, idx) => ({
    ...item,
    order: idx + 1,
    slug: slugifyEditorialText(item.slug || item.title || `item-${idx + 1}`),
  }));

  const derivedGroups =
    record.filter_groups.length > 0
      ? record.filter_groups
      : Array.from(new Set(reorderedItems.map((i) => i.filter_group).filter(Boolean)));

  const payload = {
    slug: cleanSlug,
    canonical_path: cleanCanonical,
    status: record.status,
    category_kicker: record.category_kicker.trim() || "REPORTAJE TOP 10 · HOTELES DE VENEZUELA",
    breadcrumb_section_label: record.breadcrumb_section_label.trim() || "Reportajes",
    breadcrumb_section_href: record.breadcrumb_section_href.trim() || "/parques",
    title: record.title.trim() || "Nuevo Reportaje Top 10",
    subtitle: record.subtitle.trim(),
    seo_title: record.seo_title.trim() || `${record.title.trim()} | Hoteles de Venezuela`,
    seo_description: record.seo_description.trim() || record.subtitle.trim(),
    seo_keywords: record.seo_keywords.trim(),
    og_image_url: record.og_image_url?.trim() || AVES_OG_IMAGE,
    hero_metrics: record.hero_metrics,
    filter_title: record.filter_title.trim() || "Explora por zona o categoría",
    filter_subtitle: record.filter_subtitle.trim(),
    filter_groups: derivedGroups,
    items: reorderedItems,
    tips_section: record.tips_section,
    cta_section: record.cta_section,
    sitemap_priority: record.sitemap_priority || "0.8",
    sitemap_changefreq: record.sitemap_changefreq || "monthly",
    published_at:
      record.status === "published"
        ? record.published_at || new Date().toISOString()
        : record.published_at || null,
  };

  if (record.id) {
    const { data, error } = await supabase
      .from(EDITORIAL_REPORTS_TABLE)
      .update(payload)
      .eq("id", record.id)
      .select("*")
      .single();

    if (error) {
      throw new Error(error.message || "No se pudo actualizar el reportaje en Supabase.");
    }
    return normalizeEditorialReportRow(data);
  }

  const { data, error } = await supabase
    .from(EDITORIAL_REPORTS_TABLE)
    .upsert(payload, { onConflict: "slug" })
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message || "No se pudo guardar el reportaje en Supabase.");
  }
  return normalizeEditorialReportRow(data);
}

export async function deleteEditorialReport(id: string): Promise<void> {
  const { error } = await supabase
    .from(EDITORIAL_REPORTS_TABLE)
    .delete()
    .eq("id", id);
  if (error) {
    throw new Error(error.message || "No se pudo eliminar el reportaje.");
  }
}

export interface R2UploadProgressEvent {
  phase: "validating" | "optimizing" | "uploading";
  progressPct: number;
  label: string;
}

export interface R2UploadResult {
  image_key: string;
  image_url: string;
  content_type: string;
  size_bytes: number;
  storage_mode: string;
  converted_to_webp: boolean;
  original_bytes: number;
}

const CLIENT_ALLOWED_IMAGE_EXT = /\.(webp|jpe?g|png)$/i;
const CLIENT_ALLOWED_IMAGE_MIME = new Set([
  "image/webp",
  "image/jpeg",
  "image/jpg",
  "image/pjpeg",
  "image/png",
]);
const CLIENT_MAX_PRE_OPT_BYTES = 20 * 1024 * 1024; // 20 MB antes de compresión a WebP
const WORKER_MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB tras compresión

/**
 * Optimiza la imagen a WebP en cliente (con fallback a subida directa .jpg/.png)
 * y la sube con progreso real (XHR) al Worker autenticado de Cloudflare R2
 * (`POST /api/editorial-media-upload`). Cero credenciales R2 en el frontend.
 */
export async function uploadEditorialReportImageToR2(params: {
  file: File;
  reportSlug: string;
  itemSlug: string;
  onProgress?: (event: R2UploadProgressEvent) => void;
}): Promise<R2UploadResult> {
  const { file, reportSlug, itemSlug, onProgress } = params;

  onProgress?.({
    phase: "validating",
    progressPct: 8,
    label: `Validando ${file.name}...`,
  });

  if (!file || file.size <= 0) {
    throw new Error("El archivo seleccionado está vacío o no se pudo leer.");
  }

  const mimeLower = String(file.type || "").toLowerCase().trim();
  const hasAllowedMime = mimeLower !== "" && CLIENT_ALLOWED_IMAGE_MIME.has(mimeLower);
  const hasAllowedExt = CLIENT_ALLOWED_IMAGE_EXT.test(file.name || "");

  if (!hasAllowedMime && !hasAllowedExt) {
    throw new Error(
      `Formato no compatible (${file.type || file.name}). Selecciona una imagen WebP, JPG o PNG.`
    );
  }

  if (file.size > CLIENT_MAX_PRE_OPT_BYTES) {
    throw new Error(
      `La imagen pesa ${(file.size / (1024 * 1024)).toFixed(1)} MB y supera el límite previo de 20 MB.`
    );
  }

  const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
  const accessToken = sessionData?.session?.access_token;
  if (sessionErr || !accessToken) {
    throw new Error(
      "Tu sesión expiró o no tiene token JWT activo. Recarga o vuelve a iniciar sesión para subir imágenes a Cloudflare R2."
    );
  }

  onProgress?.({
    phase: "optimizing",
    progressPct: 22,
    label: "Optimizando y convirtiendo a .webp...",
  });

  const optimized = await optimizeEditorialImageToWebp(file, itemSlug);

  if (optimized.file.size > WORKER_MAX_UPLOAD_BYTES) {
    throw new Error(
      `Tras optimizar, la imagen aún pesa ${(optimized.file.size / (1024 * 1024)).toFixed(1)} MB (máximo permitido en servidor: 10 MB).`
    );
  }

  const formData = new FormData();
  formData.append("file", optimized.file);
  formData.append("report_slug", slugifyEditorialText(reportSlug || "general"));
  formData.append("item_slug", slugifyEditorialText(itemSlug || "imagen"));

  onProgress?.({
    phase: "uploading",
    progressPct: 35,
    label: "Subiendo imagen a Cloudflare R2...",
  });

  const uploadResult = await new Promise<{ status: number; bodyText: string }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/editorial-media-upload", true);
    xhr.setRequestHeader("Authorization", `Bearer ${accessToken}`);
    xhr.timeout = 45_000;

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        const pct = Math.min(95, Math.round(35 + (ev.loaded / ev.total) * 58));
        onProgress?.({
          phase: "uploading",
          progressPct: pct,
          label: `Subiendo a Cloudflare R2 (${Math.round((ev.loaded / ev.total) * 100)}%)...`,
        });
      }
    };

    xhr.onload = () => {
      resolve({
        status: xhr.status,
        bodyText: xhr.responseText || "",
      });
    };

    xhr.onerror = () => {
      reject(
        new Error(
          "Error de red o CORS al contactar POST /api/editorial-media-upload. Verifica tu conexión o que el despliegue en Cloudflare Pages esté activo."
        )
      );
    };

    xhr.ontimeout = () => {
      reject(
        new Error(
          "Tiempo de espera agotado (45s) subiendo la imagen a /api/editorial-media-upload."
        )
      );
    };

    xhr.send(formData);
  });

  let parsed: Record<string, any> = {};
  try {
    parsed = JSON.parse(uploadResult.bodyText);
  } catch {
    const snippet = uploadResult.bodyText.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
    if (uploadResult.status === 404 || uploadResult.status === 405) {
      throw new Error(
        `HTTP ${uploadResult.status}: El endpoint /api/editorial-media-upload no respondió como Cloudflare Pages Function (en desarrollo local 'vite dev' las Pages Functions no corren; prueba en producción/Cloudflare Pages o con 'wrangler pages dev').`
      );
    }
    throw new Error(
      `HTTP ${uploadResult.status}: Respuesta no JSON desde /api/editorial-media-upload${snippet ? ` — "${snippet}"` : ""}.`
    );
  }

  if (uploadResult.status < 200 || uploadResult.status >= 300 || parsed.ok !== true) {
    const serverMsg = String(parsed.error || "Error desconocido en el Worker R2.");
    throw new Error(`HTTP ${uploadResult.status}: ${serverMsg}`);
  }

  return {
    image_key: String(parsed.image_key),
    image_url: String(parsed.image_url),
    content_type: String(parsed.content_type || "image/webp"),
    size_bytes: Number(parsed.size_bytes || optimized.optimizedBytes),
    storage_mode: String(parsed.storage_mode || "r2_edge_proxy"),
    converted_to_webp: optimized.convertedToWebp,
    original_bytes: optimized.originalBytes,
  };
}

export type Top10PresetKey =
  | "top_10_destinos"
  | "top_10_posadas"
  | "top_10_hoteles"
  | "top_10_acuaticos"
  | "blank";

function createBlankTop10Items(prefix: string, defaultGroup: string): EditorialReportItem[] {
  return Array.from({ length: 10 }, (_, idx) => {
    const order = idx + 1;
    const itemSlug = `${prefix}-${order}`;
    return {
      id: `${itemSlug}-${Date.now().toString(36)}`,
      slug: itemSlug,
      order,
      title: `Elemento Top #${order}`,
      subtitle: "Subtítulo descriptivo o nombre científico",
      badge: order === 1 ? "Selección Destacada" : undefined,
      filter_group: defaultGroup,
      location_label: "Estado / Destino en Venezuela",
      habitat_or_context: "Describe el entorno, parque nacional o experiencia principal de esta parada.",
      status_badge: "Recomendado HDV",
      highlights: [
        "Rasgo diferenciador clave #1.",
        "Detalle práctico o atractivo visual #2.",
        "Beneficio directo para el viajero #3.",
      ],
      best_time_label: "Todo el año · Mejor luz al amanecer y atardecer",
      field_tip: "Consejo práctico de planificación, acceso o reserva directa sin comisiones.",
      image_key: null,
      image_url: null,
      fallback_image_path: "/images/placeholder-hdv.svg",
      image_alt: `Elemento Top #${order} — guía editorial en Hoteles de Venezuela`,
      accent_hex: idx % 2 === 0 ? "#00C8D4" : "#FF0096",
      links: {
        primary_label: "Explorar destinos",
        primary_href: "/destinos",
        secondary_label: "Parques Nacionales",
        secondary_href: "/parques",
        lodging_label: "Ver alojamientos cercanos (0% comisiones)",
        lodging_href: "/establecimientos",
      },
    };
  });
}

export function buildEditorialReportPreset(preset: Top10PresetKey): EditorialReportRecord {
  const stamp = Date.now().toString(36).slice(-4);
  const presetMap: Record<
    Top10PresetKey,
    {
      slug: string;
      title: string;
      kicker: string;
      subtitle: string;
      groups: string[];
      sectionLabel: string;
      sectionHref: string;
    }
  > = {
    top_10_destinos: {
      slug: `top-10-destinos-venezuela-${stamp}`,
      title: "Top 10 Destinos Imprescindibles de Venezuela",
      kicker: "GUÍA EDITORIAL · DESTINOS DE VENEZUELA",
      subtitle:
        "Recorrido por los 10 destinos turísticos más espectaculares de Venezuela, con logística, mejor temporada y reservas directas 0% comisiones.",
      groups: ["Caribe y Playas", "Andes", "Guayana y Tepuyes", "Llanos y Oriente"],
      sectionLabel: "Destinos",
      sectionHref: "/destinos",
    },
    top_10_posadas: {
      slug: `top-10-posadas-boutique-venezuela-${stamp}`,
      title: "Top 10 Posadas Boutique en Venezuela",
      kicker: "COLECCIÓN HOSPITALIDAD · TRATO DIRECTO",
      subtitle:
        "Selección curada de 10 posadas boutique en playa, montaña e islas de Venezuela con contacto directo por WhatsApp y 0% comisiones.",
      groups: ["Playa e Islas", "Montaña y Páramo", "Costa y Manglares", "Ciudad"],
      sectionLabel: "Alojamientos",
      sectionHref: "/establecimientos",
    },
    top_10_hoteles: {
      slug: `top-10-hoteles-venezuela-${stamp}`,
      title: "Top 10 Hoteles Recomendados en Venezuela",
      kicker: "GUÍA HOTELERA · RESERVA DIRECTA",
      subtitle:
        "Conoce 10 hoteles de referencia corporativa y vacacional en Venezuela con respaldo verificado y contacto directo sin intermediarios.",
      groups: ["Gran Caracas", "Occidente", "Oriente y Margarita", "Andes"],
      sectionLabel: "Hoteles",
      sectionHref: "/establecimientos",
    },
    top_10_acuaticos: {
      slug: `top-10-animales-acuaticos-autoctonos-venezuela-${stamp}`,
      title: "Top 10 Animales Acuáticos Autóctonos de Venezuela",
      kicker: "ECOTURISMO Y BIODIVERSIDAD ACUÁTICA",
      subtitle:
        "Desde la tonina del Orinoco hasta las tortugas marinas de Los Roques y Morrocoy: 10 especies acuáticas emblemáticas y dónde observarlas de forma responsable.",
      groups: ["Ríos y Orinoco", "Caribe y Arrecifes", "Manglares y Lagunas", "Llanos"],
      sectionLabel: "Ecoturismo",
      sectionHref: "/parques",
    },
    blank: {
      slug: `reportaje-top-10-${stamp}`,
      title: "Nuevo Reportaje Top 10 en Venezuela",
      kicker: "REPORTAJE ESPECIAL · HOTELES DE VENEZUELA",
      subtitle:
        "Guía curada de 10 imperdibles en Venezuela con ficha detallada, consejos de campo y enlaces directos a hospedaje verificado 0% comisiones.",
      groups: ["Caribe y Costa", "Andes", "Guayana", "Llanos"],
      sectionLabel: "Reportajes",
      sectionHref: "/parques",
    },
  };

  const cfg = presetMap[preset];
  const baseSeed = buildAvesSeedReportRecord();
  return {
    ...baseSeed,
    id: undefined,
    slug: cfg.slug,
    canonical_path: `/reportajes/${cfg.slug}`,
    status: "draft",
    category_kicker: cfg.kicker,
    breadcrumb_section_label: cfg.sectionLabel,
    breadcrumb_section_href: cfg.sectionHref,
    title: cfg.title,
    subtitle: cfg.subtitle,
    seo_title: `${cfg.title} | Hoteles de Venezuela`,
    seo_description: cfg.subtitle,
    seo_keywords: `${cfg.title.toLowerCase()}, hoteles en venezuela, posadas venezuela, 0 comisiones`,
    filter_groups: cfg.groups,
    items: createBlankTop10Items(cfg.slug.slice(0, 22), cfg.groups[0] || "General"),
    published_at: null,
  };
}

export function duplicateEditorialReportDraft(
  source: EditorialReportRecord
): EditorialReportRecord {
  const stamp = Date.now().toString(36).slice(-4);
  const nextSlug = slugifyEditorialText(`${source.slug}-copia-${stamp}`);
  return {
    ...source,
    id: undefined,
    slug: nextSlug,
    canonical_path: `/reportajes/${nextSlug}`,
    status: "draft",
    title: `${source.title} (Copia)`,
    seo_title: `${source.title} (Copia) | Hoteles de Venezuela`,
    published_at: null,
    created_at: undefined,
    updated_at: undefined,
    items: source.items.map((item, idx) => ({
      ...item,
      id: `${item.slug}-${idx + 1}-${stamp}`,
      highlights: [...item.highlights],
      links: { ...item.links },
    })),
  };
}
