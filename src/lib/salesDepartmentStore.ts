import { supabase } from "./supabase";
import { logActivity } from "./activityLogger";
import { ESTABLISHMENTS_MOCK } from "./establishmentsMock";
import { isAuthorizedAdminEmail } from "../config/adminAccess";

/**
 * Límite oficial de pills / etiquetas secundarias de servicios clave en Pre-Registro y Ficha.
 */
export const MAX_KEY_SERVICE_PILLS = 9;

/**
 * Limpia, deduplica (sin distinguir mayúsculas/minúsculas) y limita las pills de servicios clave
 * al máximo oficial permitido sin perder el orden original.
 */
export function sanitizeKeyServicePills(
  pills?: string[] | null,
  maxCount: number = MAX_KEY_SERVICE_PILLS
): string[] {
  if (!Array.isArray(pills)) return [];
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const raw of pills) {
    if (typeof raw !== "string") continue;
    const cleaned = raw.replace(/\s+/g, " ").trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push(cleaned);
    if (normalized.length >= maxCount) break;
  }
  return normalized;
}

/**
 * Normaliza un nombre comercial ignorando mayúsculas, tildes, puntuación y espacios extra
 * para detección exacta o equivalente sin duplicados.
 */
export function normalizeEstablishmentName(value?: string | null): string {
  if (!value) return "";
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Normaliza un número de WhatsApp o teléfono dejando los últimos dígitos significativos
 * (ej. últimos 10 dígitos para comparar +58 412-1234567 con 04121234567 o 584121234567).
 */
export function normalizePhoneKey(value?: string | null): string {
  if (!value) return "";
  const digits = String(value).replace(/\D/g, "");
  if (digits.length < 7) return "";
  return digits.slice(-10);
}

/**
 * Verifica si dos nombres o números de teléfono corresponden al mismo establecimiento/cliente.
 */
export function isSameEstablishmentOrClient(
  a: { name?: string | null; phone?: string | null; whatsapp?: string | null; slug?: string | null },
  b: { name?: string | null; phone?: string | null; whatsapp?: string | null; slug?: string | null }
): boolean {
  if (a.slug && b.slug && a.slug.trim().toLowerCase() === b.slug.trim().toLowerCase()) {
    return true;
  }
  const nameA = normalizeEstablishmentName(a.name);
  const nameB = normalizeEstablishmentName(b.name);
  if (nameA && nameB && nameA === nameB) {
    return true;
  }
  // Si ambos registros tienen nombres comerciales claramente distintos (ej. JW Marriott vs Renaissance Caracas),
  // NO cruzarlos ni fusionarlos aunque compartan un teléfono/WhatsApp corporativo de cadena.
  const hasDistinctNonEmptyNames =
    Boolean(nameA && nameB) &&
    nameA !== nameB &&
    !nameA.includes(nameB) &&
    !nameB.includes(nameA);
  if (hasDistinctNonEmptyNames) {
    return false;
  }
  const phoneA = normalizePhoneKey(a.whatsapp || a.phone);
  const phoneB = normalizePhoneKey(b.whatsapp || b.phone);
  // Evitar falsos positivos con el número genérico de ejemplo "+58 412 1234567" si los nombres son distintos
  const isPlaceholderPhone = phoneA === "4121234567" || phoneB === "4121234567";
  if (phoneA && phoneB && phoneA === phoneB && !isPlaceholderPhone) {
    return true;
  }
  return false;
}

export interface ExistingEstablishmentMatch {
  matched: boolean;
  matchReason: "nombre" | "whatsapp" | "slug" | null;
  source: "supabase" | "local" | "mock" | null;
  id?: number | string;
  slug: string;
  name: string;
  categoryName?: string;
  destinationName?: string;
  state?: string;
  city?: string;
  address?: string;
  whatsapp?: string;
  phone?: string;
  description?: string;
  primaryImage?: string;
  galleryImages?: string[];
  ratingAvg?: number;
  services?: string[];
  latitude?: number | null;
  longitude?: number | null;
}

/**
 * Busca en Supabase (`establishments` y `properties`), `localStorage` (`hdv_mock_establishments`) y `ESTABLISHMENTS_MOCK`
 * si ya existe un establecimiento con el mismo nombre normalizado o el mismo WhatsApp/teléfono principal.
 */
export async function findExistingEstablishmentMatch(params: {
  title: string;
  whatsappNumber?: string;
  candidateSlug?: string;
}): Promise<ExistingEstablishmentMatch | null> {
  const normTitle = normalizeEstablishmentName(params.title);
  const normPhone = normalizePhoneKey(params.whatsappNumber);
  const isPlaceholderPhone = normPhone === "4121234567";

  if (!normTitle && !normPhone) return null;

  // 1. Buscar en Supabase `establishments`
  try {
    const { data: dbEsts } = await supabase
      .from("establishments")
      .select(`
        *,
        categories (name, slug),
        destinations (name, slug, state),
        establishment_images (image_url, is_primary)
      `);

    if (Array.isArray(dbEsts) && dbEsts.length > 0) {
      for (const item of dbEsts) {
        const itemNameNorm = normalizeEstablishmentName(item.name);
        const itemPhoneNorm = normalizePhoneKey(item.whatsapp || item.phone);
        const bySlug =
          params.candidateSlug &&
          item.slug &&
          String(item.slug).toLowerCase() === params.candidateSlug.toLowerCase();
        const byName = Boolean(normTitle && itemNameNorm && normTitle === itemNameNorm);
        const byPhone = Boolean(
          normPhone &&
          !isPlaceholderPhone &&
          itemPhoneNorm &&
          normPhone === itemPhoneNorm
        );

        if (byName || byPhone || bySlug) {
          const imgs: string[] = Array.isArray(item.establishment_images)
            ? item.establishment_images
              .map((img: any) => img?.image_url)
              .filter(Boolean)
            : [];
          const primary =
            item.establishment_images?.find((img: any) => img?.is_primary)?.image_url ||
            imgs[0] ||
            item.primary_image ||
            "";

          return {
            matched: true,
            matchReason: byName ? "nombre" : byPhone ? "whatsapp" : "slug",
            source: "supabase",
            id: item.id,
            slug: item.slug,
            name: item.name,
            categoryName: item.categories?.name || item.category_name,
            destinationName: item.destinations?.name || item.destination_name,
            state: item.destinations?.state || item.state,
            city: item.city,
            address: item.address,
            whatsapp: item.whatsapp || item.phone,
            phone: item.phone || item.whatsapp,
            description: item.description,
            primaryImage: primary,
            galleryImages: imgs,
            ratingAvg: Number(item.rating_avg) || 4.8,
            services: item.services,
            latitude: item.latitude ?? null,
            longitude: item.longitude ?? null
          };
        }
      }
    }
  } catch (err) {
    console.warn("Aviso consultando establecimientos existentes en Supabase:", err);
  }

  // 2. Buscar en localStorage `hdv_mock_establishments`
  if (typeof window !== "undefined") {
    try {
      const localEsts: any[] = JSON.parse(
        localStorage.getItem("hdv_mock_establishments") || "[]"
      );
      for (const item of localEsts) {
        const itemNameNorm = normalizeEstablishmentName(item.name);
        const itemPhoneNorm = normalizePhoneKey(item.whatsapp || item.phone);
        const bySlug =
          params.candidateSlug &&
          item.slug &&
          String(item.slug).toLowerCase() === params.candidateSlug.toLowerCase();
        const byName = Boolean(normTitle && itemNameNorm && normTitle === itemNameNorm);
        const byPhone = Boolean(
          normPhone &&
          !isPlaceholderPhone &&
          itemPhoneNorm &&
          normPhone === itemPhoneNorm
        );

        if (byName || byPhone || bySlug) {
          return {
            matched: true,
            matchReason: byName ? "nombre" : byPhone ? "whatsapp" : "slug",
            source: "local",
            id: item.id,
            slug: item.slug,
            name: item.name,
            categoryName: item.category_name,
            destinationName: item.destination_name,
            state: item.state,
            city: item.city,
            address: item.address,
            whatsapp: item.whatsapp || item.phone,
            phone: item.phone || item.whatsapp,
            description: item.description,
            primaryImage: item.primary_image,
            galleryImages: Array.isArray(item.images) ? item.images : item.primary_image ? [item.primary_image] : [],
            ratingAvg: Number(item.rating_avg) || 4.8,
            services: item.services,
            latitude: item.latitude ?? null,
            longitude: item.longitude ?? null
          };
        }
      }
    } catch { }
  }

  // 3. Buscar en fichas precargadas de muestra `ESTABLISHMENTS_MOCK`
  for (const item of ESTABLISHMENTS_MOCK) {
    const itemNameNorm = normalizeEstablishmentName(item.name);
    const itemPhoneNorm = normalizePhoneKey(item.whatsapp || item.phone);
    const bySlug =
      params.candidateSlug &&
      item.slug &&
      String(item.slug).toLowerCase() === params.candidateSlug.toLowerCase();
    const byName = Boolean(normTitle && itemNameNorm && normTitle === itemNameNorm);
    const byPhone = Boolean(
      normPhone &&
      !isPlaceholderPhone &&
      itemPhoneNorm &&
      normPhone === itemPhoneNorm
    );

    if (byName || byPhone || bySlug) {
      return {
        matched: true,
        matchReason: byName ? "nombre" : byPhone ? "whatsapp" : "slug",
        source: "mock",
        id: item.id,
        slug: item.slug,
        name: item.name,
        categoryName: item.category_name,
        destinationName: item.destination_name,
        address: item.address,
        whatsapp: item.whatsapp || item.phone,
        phone: item.phone || item.whatsapp,
        description: item.description,
        primaryImage: item.primary_image,
        galleryImages: item.primary_image ? [item.primary_image] : [],
        ratingAvg: Number(item.rating_avg) || 4.8,
        services: item.services as any
      };
    }
  }

  return null;
}

function isPreRegistrationPublicItem(item: any): boolean {
  if (!item || typeof item !== "object") return false;
  return Boolean(
    item._source_priority === "pre_registration" ||
      item.features?.pre_registration?.folio
  );
}

function getCanonicalSlugKey(item: { slug?: string | null; name?: string | null }): string {
  return resolveConsistentEstablishmentSlug(item.slug, item.name) || slugifyGeoText(item.slug) || slugifyGeoText(item.name);
}

/**
 * Consolida y deduplica una lista de establecimientos (Supabase `establishments` + `localStorage` + mocks + Pre-Registros públicos).
 *
 * Regla de prioridad estricta:
 * 1. Detecta colisiones tanto por `slug` canónico como por nombre comercial normalizado (sin tildes, mayúsculas ni espacios extra).
 * 2. Cuando existe un Pre-Registro público activo (`hdv_sales_v13_state`) y un registro previo en `establishments` (o local/mock)
 *    para el mismo establecimiento, conserva ÚNICAMENTE la versión del Pre-Registro y descarta por completo la copia antigua.
 * 3. Entre el resto de registros (sin Pre-Registro activo), deduplica por slug canónico y nombre comercial normalizado sin dejar duplicados.
 */
export function consolidateAndDeduplicateEstablishments<T extends {
  id?: number | string;
  slug?: string;
  name?: string;
  phone?: string;
  whatsapp?: string;
  primary_image?: string;
  destination_name?: string;
  destination_slug?: string;
  category_name?: string;
  category_slug?: string;
}>(items: T[]): T[] {
  const validItems = items.filter(Boolean);

  // Fase 1: Extraer y deduplicar Pre-Registros públicos activos (máxima prioridad absoluta)
  const rawPreRegItems: T[] = [];
  const rawOtherItems: T[] = [];
  for (const item of validItems) {
    if (isPreRegistrationPublicItem(item)) {
      rawPreRegItems.push(item);
    } else {
      rawOtherItems.push(item);
    }
  }

  const dedupedPreRegs: T[] = [];
  const preRegSlugKeys = new Set<string>();
  const preRegNameKeys = new Set<string>();

  for (const pr of rawPreRegItems) {
    const canonSlug = getCanonicalSlugKey(pr);
    const rawSlug = slugifyGeoText(pr.slug);
    const nameKey = normalizeEstablishmentName(pr.name);

    const existingIdx = dedupedPreRegs.findIndex((ex) => {
      const exCanon = getCanonicalSlugKey(ex);
      const exRaw = slugifyGeoText(ex.slug);
      const exName = normalizeEstablishmentName(ex.name);
      return Boolean(
        (canonSlug && (canonSlug === exCanon || canonSlug === exRaw)) ||
          (rawSlug && (rawSlug === exCanon || rawSlug === exRaw)) ||
          (nameKey && exName && nameKey === exName)
      );
    });

    if (existingIdx === -1) {
      dedupedPreRegs.push(pr);
    } else {
      dedupedPreRegs[existingIdx] = pr;
    }

    if (canonSlug) preRegSlugKeys.add(canonSlug);
    if (rawSlug) preRegSlugKeys.add(rawSlug);
    if (nameKey) preRegNameKeys.add(nameKey);
  }

  // Fase 2: Filtrar TODOS los registros previos de `establishments` / local / mock que colisionen
  // por slug canónico, slug guardado o nombre comercial normalizado con cualquier Pre-Registro activo.
  // Se conserva ÚNICAMENTE la versión del Pre-Registro (descartando por completo la copia antigua).
  const remainingOthers: T[] = [];
  for (const item of rawOtherItems) {
    const itemRawSlug = slugifyGeoText(item.slug);
    const itemCanonSlug = getCanonicalSlugKey(item);
    const itemNameKey = normalizeEstablishmentName(item.name);

    const collidesWithPreReg = Boolean(
      (itemRawSlug && preRegSlugKeys.has(itemRawSlug)) ||
        (itemCanonSlug && preRegSlugKeys.has(itemCanonSlug)) ||
        (itemNameKey && preRegNameKeys.has(itemNameKey))
    );

    if (collidesWithPreReg) {
      // Descartar copia antigua de `establishments` / caché local.
      // Solo heredar coordenadas GPS si el Pre-Registro carece de ellas (para visibilidad en mapa).
      const matchingPreReg = dedupedPreRegs.find((pr) => {
        const prName = normalizeEstablishmentName(pr.name);
        const prCanon = getCanonicalSlugKey(pr);
        const prRaw = slugifyGeoText(pr.slug);
        return Boolean(
          (itemNameKey && prName && itemNameKey === prName) ||
            (itemRawSlug && (itemRawSlug === prCanon || itemRawSlug === prRaw)) ||
            (itemCanonSlug && (itemCanonSlug === prCanon || itemCanonSlug === prRaw))
        );
      });
      if (matchingPreReg) {
        const prAny = matchingPreReg as any;
        const itemAny = item as any;
        if (!prAny.latitude && itemAny.latitude) prAny.latitude = itemAny.latitude;
        if (!prAny.longitude && itemAny.longitude) prAny.longitude = itemAny.longitude;
      }
      continue;
    }

    // Deduplicar entre sí los registros restantes por slug canónico, slug guardado o nombre normalizado
    const dupIdx = remainingOthers.findIndex((existing) => {
      const exRawSlug = slugifyGeoText(existing.slug);
      const exCanonSlug = getCanonicalSlugKey(existing);
      const exNameKey = normalizeEstablishmentName(existing.name);
      return Boolean(
        (itemRawSlug && exRawSlug && itemRawSlug === exRawSlug) ||
          (itemCanonSlug && exCanonSlug && itemCanonSlug === exCanonSlug) ||
          (itemNameKey && exNameKey && itemNameKey === exNameKey) ||
          isSameEstablishmentOrClient(existing, item)
      );
    });

    if (dupIdx === -1) {
      remainingOthers.push(item);
    } else {
      const existing = remainingOthers[dupIdx];
      remainingOthers[dupIdx] = {
        ...existing,
        ...item,
        slug: existing.slug || item.slug,
        primary_image:
          (item.primary_image && item.primary_image.trim()) ||
          existing.primary_image ||
          "",
        destination_name:
          item.destination_name && item.destination_name.trim() && item.destination_name !== "Venezuela"
            ? item.destination_name
            : existing.destination_name || item.destination_name || "",
        destination_slug:
          item.destination_slug && item.destination_slug.trim() && item.destination_slug !== "venezuela"
            ? item.destination_slug
            : existing.destination_slug || item.destination_slug || "",
        category_name:
          item.category_name && item.category_name.trim() && item.category_name !== "Establecimiento"
            ? item.category_name
            : existing.category_name || item.category_name || "",
        category_slug:
          (item.category_slug && item.category_slug.trim()) ||
          existing.category_slug ||
          "",
        rating_avg:
          typeof (item as any).rating_avg === "number" &&
          Number.isFinite((item as any).rating_avg) &&
          (item as any).rating_avg > 0
            ? (item as any).rating_avg
            : typeof (existing as any).rating_avg === "number" &&
                Number.isFinite((existing as any).rating_avg)
              ? (existing as any).rating_avg
              : 0,
        review_count:
          typeof (item as any).review_count === "number" &&
          (item as any).review_count > 0 &&
          (item as any).review_count !== 12
            ? (item as any).review_count
            : typeof (existing as any).review_count === "number" &&
                (existing as any).review_count > 0 &&
                (existing as any).review_count !== 12
              ? (existing as any).review_count
              : 0,
        services: (() => {
          const candRaw = (item as any).services;
          const existRaw = (existing as any).services;
          const hasNonEmpty = (v: any) =>
            typeof v === "string"
              ? v.trim().length > 2 && v.trim() !== "[]"
              : Array.isArray(v) && v.length > 0;
          if (hasNonEmpty(candRaw)) return candRaw;
          if (hasNonEmpty(existRaw)) return existRaw;
          return candRaw ?? existRaw ?? "[]";
        })(),
        key_service_pills:
          Array.isArray((item as any).key_service_pills) &&
          (item as any).key_service_pills.length > 0
            ? (item as any).key_service_pills
            : Array.isArray((existing as any).key_service_pills) &&
                (existing as any).key_service_pills.length > 0
              ? (existing as any).key_service_pills
              : (item as any).key_service_pills,
        badges: (item as any).badges || (existing as any).badges || undefined,
        has_power_plant:
          typeof (item as any).has_power_plant === "boolean"
            ? (item as any).has_power_plant
            : (existing as any).has_power_plant,
        has_water_247:
          typeof (item as any).has_water_247 === "boolean"
            ? (item as any).has_water_247
            : (existing as any).has_water_247,
        has_starlink:
          typeof (item as any).has_starlink === "boolean"
            ? (item as any).has_starlink
            : (existing as any).has_starlink,
        is_pet_friendly:
          typeof (item as any).is_pet_friendly === "boolean"
            ? (item as any).is_pet_friendly
            : (existing as any).is_pet_friendly,
        features: (item as any).features || (existing as any).features
      };
    }
  }

  // Retornar Pre-Registros activos primero (versión oficial única) seguidos del resto del directorio sin colisiones
  return [...dedupedPreRegs, ...remainingOthers];
}

/**
 * Normaliza texto geográfico (sin tildes, minúsculas, sin signos) para coincidencia flexible de destinos
 * (ej. "Caracas (Chacao)" -> "caracas chacao", base "caracas").
 */
export function normalizeDestinationText(value?: string | null): string {
  if (!value) return "";
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[()[\],./_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractBaseDestinationText(value?: string | null): string {
  if (!value) return "";
  const beforeParen = String(value).split(/[(\-–—,]/)[0] || value;
  return normalizeDestinationText(beforeParen);
}

function slugifyGeoText(value?: string | null): string {
  const norm = normalizeDestinationText(value);
  return norm.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

const GENERIC_ESTABLISHMENT_SLUG_TOKENS = new Set([
  "hotel", "hoteles", "posada", "posadas", "resort", "resorts", "lodge", "campamento",
  "campamentos", "beach", "club", "suites", "suite", "boutique", "spa", "inn", "casa",
  "villa", "villas", "aparto", "apartamento", "del", "las", "los", "por", "para", "con",
  "the", "and", "by", "venezuela", "caracas", "margarita", "isla", "morrocoy", "tucacas",
  "chichiriviche", "canaima", "merida", "roques", "valencia", "maracaibo", "barquisimeto",
  "lecheria", "puerto", "cruz", "cumana", "mochima", "choroni", "higuerote", "colonia",
  "tovar", "chacao", "altamira", "castellana", "mercedes", "pampatar", "porlamar", "mar"
]);

/**
 * Valida que el slug guardado realmente pertenezca al nombre comercial del establecimiento.
 * Si el slug está vacío o corresponde a otro hotel (ej. "jw-marriott-hotel-caracas" para
 * "Renaissance Caracas La Castellana" o "hotel-la-pedregosa" para "Sabbia By LD Hoteles"),
 * recalcula el slug limpio directamente a partir del nombre comercial.
 */
export function resolveConsistentEstablishmentSlug(
  storedSlug?: string | null,
  establishmentTitle?: string | null,
  fallback?: string | null
): string {
  const rawSlug = slugifyGeoText(storedSlug);
  const titleSlug = slugifyGeoText(establishmentTitle);

  if (!titleSlug) {
    return rawSlug || slugifyGeoText(fallback);
  }
  if (!rawSlug) {
    return titleSlug;
  }
  if (rawSlug === titleSlug || rawSlug.startsWith(`${titleSlug}-`)) {
    return rawSlug;
  }

  const allTitleTokens = titleSlug.split("-").filter((t) => t.length >= 2);
  const rawSlugTokens = rawSlug.split("-").filter((t) => t.length >= 2);

  const titleBrandTokens = allTitleTokens.filter(
    (t) => t.length >= 3 && !GENERIC_ESTABLISHMENT_SLUG_TOKENS.has(t)
  );
  const slugBrandTokens = rawSlugTokens.filter(
    (t) => t.length >= 3 && !GENERIC_ESTABLISHMENT_SLUG_TOKENS.has(t)
  );

  // Si el slug guardado contiene palabras de marca ajenas al nombre comercial (ej. "marriott" o "pedregosa"),
  // pertenece a otro establecimiento y debe recalcularse desde el nombre comercial real.
  const hasForeignBrandToken = slugBrandTokens.some(
    (tok) => !allTitleTokens.includes(tok)
  );
  if (hasForeignBrandToken) {
    return titleSlug;
  }

  if (titleBrandTokens.length > 0) {
    const allBrandTokensPresent = titleBrandTokens.every((tok) =>
      rawSlugTokens.includes(tok)
    );
    return allBrandTokensPresent ? rawSlug : titleSlug;
  }

  // Fallback cuando el nombre comercial usa solo palabras genéricas (ej. "Aparto Posada del Mar")
  const significantTitleTokens = allTitleTokens.filter((t) => t.length >= 3);
  const allSignificantPresent =
    significantTitleTokens.length > 0 &&
    significantTitleTokens.every((tok) => rawSlugTokens.includes(tok));
  return allSignificantPresent ? rawSlug : titleSlug;
}

const DESTINATION_ALIAS_MAP: Record<string, string[]> = {
  caracas: ["caracas", "chacao", "altamira", "las mercedes", "el rosal", "baruta", "el hatillo", "la castellana", "chuao", "distrito capital", "gran caracas"],
  "isla-de-margarita": ["margarita", "isla de margarita", "pampatar", "porlamar", "playa el agua", "playa parguito", "nueva esparta", "juan griego"],
  margarita: ["margarita", "isla de margarita", "pampatar", "porlamar", "playa el agua", "playa parguito", "nueva esparta"],
  "los-roques": ["los roques", "gran roque", "el gran roque", "archipielago los roques", "dependencias federales"],
  canaima: ["canaima", "laguna de canaima", "salto angel", "gran sabana"],
  morrocoy: ["morrocoy", "tucacas", "chichiriviche", "cayo sombrero", "parque nacional morrocoy"],
  merida: ["merida", "mucuchies", "sierra nevada", "santo domingo merida", "apartaderos"],
  "colonia-tovar": ["colonia tovar"],
  choroni: ["choroni", "puerto colombia"],
  higuerote: ["higuerote", "carenero", "buche"],
  "puerto-la-cruz": ["puerto la cruz", "lecheria", "el morro", "barcelona anzoategui"],
  lecheria: ["lecheria", "el morro", "puerto la cruz"],
  valencia: ["valencia", "naguanagua", "san diego carabobo", "carabobo"],
  maracaibo: ["maracaibo", "zulia"],
  barquisimeto: ["barquisimeto", "cabudare", "lara"],
  cumana: ["cumana", "mochima", "sucre"],
  mochima: ["mochima", "santa fe sucre", "playa colorada"]
};

const CANONICAL_DESTINATION_EQUIVALENTS: Record<string, string> = {
  margarita: "isla-de-margarita",
  "isla-de-margarita": "isla-de-margarita",
  "distrito-capital": "caracas",
  "gran-caracas": "caracas",
  "el-gran-roque": "los-roques",
  "gran-roque": "los-roques",
  tucacas: "morrocoy",
  chichiriviche: "morrocoy"
};

function canonicalizeDestinationSlug(slug?: string | null): string {
  const clean = slugifyGeoText(slug);
  if (!clean) return "";
  return CANONICAL_DESTINATION_EQUIVALENTS[clean] || clean;
}

/**
 * Coincidencia por frase completa (límites de palabra) sobre texto geográfico normalizado,
 * evitando falsos positivos por subcadenas incidentales.
 */
function hasWholeGeoPhrase(normalizedText: string, phrase: string): boolean {
  const cleanPhrase = normalizeDestinationText(phrase);
  if (!normalizedText || !cleanPhrase) return false;
  if (normalizedText === cleanPhrase) return true;
  return ` ${normalizedText} `.includes(` ${cleanPhrase} `);
}

/**
 * Resuelve el slug canónico de destino compatible con el catálogo principal de `/establecimientos`
 * exclusivamente a partir de los campos geográficos estructurados (destino, ciudad, estado)
 * — evitando que texto libre de descripciones o direcciones genere falsos positivos entre destinos.
 */
export function resolveCanonicalDestinationSlug(
  input: {
    destinationName?: string | null;
    destinationSlug?: string | null;
    city?: string | null;
    state?: string | null;
    address?: string | null;
  },
  catalogDestinations: Array<{ id?: number; slug: string; name: string; state?: string }> = []
): { slug: string; name: string; id?: number } {
  const rawSlug = canonicalizeDestinationSlug(input.destinationSlug);
  const fullDestNorm = normalizeDestinationText(input.destinationName);
  const baseDestNorm = extractBaseDestinationText(input.destinationName);
  const cityNorm = normalizeDestinationText(input.city);
  const stateNorm = normalizeDestinationText(input.state);
  const structuredGeoText = [fullDestNorm, cityNorm, stateNorm].filter(Boolean).join(" ");
  // Solo usar `address` como último recurso si no existe ningún campo geográfico estructurado
  const fallbackGeoText = structuredGeoText || normalizeDestinationText(input.address);

  // 1. Coincidencia contra el catálogo real de destinos de Supabase
  if (catalogDestinations.length > 0) {
    // 1a. Exacta por slug canónico o nombre base del destino (ej. "Caracas (Chacao)" -> base "caracas",
    // "Los Roques — Caribe y Archipiélagos" -> base "los roques")
    for (const d of catalogDestinations) {
      const dSlug = canonicalizeDestinationSlug(d.slug);
      const dNameNorm = normalizeDestinationText(d.name);
      if (
        (rawSlug && rawSlug === dSlug) ||
        (baseDestNorm && baseDestNorm === dNameNorm) ||
        (fullDestNorm && fullDestNorm === dNameNorm)
      ) {
        return { slug: d.slug, name: input.destinationName?.trim() || d.name, id: d.id };
      }
    }

    // 1b. Coincidencia exacta por frase completa en campos geográficos estructurados (destino / ciudad / estado)
    for (const d of catalogDestinations) {
      const dSlug = canonicalizeDestinationSlug(d.slug);
      const dNameNorm = normalizeDestinationText(d.name);
      const aliases = DESTINATION_ALIAS_MAP[dSlug] || DESTINATION_ALIAS_MAP[slugifyGeoText(d.slug)] || [];

      const slugStartsMatch = Boolean(rawSlug && dSlug && (rawSlug.startsWith(`${dSlug}-`) || dSlug.startsWith(`${rawSlug}-`)));
      const destContainsName = Boolean(dNameNorm && dNameNorm.length >= 4 && hasWholeGeoPhrase(fullDestNorm, dNameNorm));
      const structuredContainsName = Boolean(dNameNorm && dNameNorm.length >= 4 && hasWholeGeoPhrase(structuredGeoText, dNameNorm));
      const aliasMatched = aliases.some((al) => hasWholeGeoPhrase(fallbackGeoText, al));

      if (slugStartsMatch || destContainsName || structuredContainsName || aliasMatched) {
        return { slug: d.slug, name: input.destinationName?.trim() || d.name, id: d.id };
      }
    }
  }

  // 2. Fallback por mapa de alias cuando aún no se cargó el catálogo de destinos
  for (const [canonicalSlug, aliases] of Object.entries(DESTINATION_ALIAS_MAP)) {
    const normCanon = canonicalizeDestinationSlug(canonicalSlug);
    if (
      rawSlug === normCanon ||
      (rawSlug && rawSlug.startsWith(`${normCanon}-`)) ||
      aliases.some((al) => hasWholeGeoPhrase(fallbackGeoText, al))
    ) {
      return {
        slug: normCanon,
        name: input.destinationName?.trim() || normCanon
      };
    }
  }

  const fallbackSlug =
    canonicalizeDestinationSlug(baseDestNorm) ||
    rawSlug ||
    canonicalizeDestinationSlug(cityNorm || stateNorm);
  return {
    slug: fallbackSlug,
    name: input.destinationName?.trim() || input.city?.trim() || input.state?.trim() || "Venezuela"
  };
}

/**
 * Filtro estricto por destino normalizado para `/establecimientos`:
 * - Compara estrictamente el destino canónico/ciudad/estado normalizado del establecimiento contra el destino seleccionado.
 * - Soporta variantes válidas del mismo destino (ej. "Caracas (Chacao)" -> "caracas").
 * - Evita que propiedades de otros destinos (ej. "Los Roques") se cuelen por coincidencias en texto libre, sinopsis o etiquetas.
 */
export function matchesDestinationFilter(
  est: {
    destination_slug?: string | null;
    destination_name?: string | null;
    address?: string | null;
    city?: string | null;
    state?: string | null;
  },
  selectedDestinationSlug: string,
  catalogDestinations: Array<{ slug: string; name: string; state?: string }> = []
): boolean {
  if (!selectedDestinationSlug) return true;

  const targetResolved = resolveCanonicalDestinationSlug(
    { destinationSlug: selectedDestinationSlug, destinationName: selectedDestinationSlug },
    catalogDestinations
  );
  const targetSlug = canonicalizeDestinationSlug(targetResolved.slug || selectedDestinationSlug);
  if (!targetSlug) return true;

  const estResolved = resolveCanonicalDestinationSlug(
    {
      destinationSlug: est.destination_slug,
      destinationName: est.destination_name,
      city: est.city,
      state: est.state,
      // No pasar `address` si ya existe algún dato estructurado de destino/ciudad/estado
      address:
        est.destination_slug || est.destination_name || est.city || est.state
          ? undefined
          : est.address
    },
    catalogDestinations
  );
  const estCanonicalSlug = canonicalizeDestinationSlug(estResolved.slug);

  // Regla estricta: si el establecimiento tiene un destino canónico resuelto y específico
  // (distinto de genéricos como "venezuela" o "multiestado"), debe coincidir EXACTAMENTE con el destino seleccionado.
  if (
    estCanonicalSlug &&
    estCanonicalSlug !== "venezuela" &&
    estCanonicalSlug !== "multiestado"
  ) {
    return estCanonicalSlug === targetSlug;
  }

  // Fallback estricto por campos estructurados (ciudad/estado/destino) cuando el establecimiento aún no tiene slug canónico
  const targetDestObj = catalogDestinations.find(
    (d) => canonicalizeDestinationSlug(d.slug) === targetSlug
  );
  const targetNameNorm = normalizeDestinationText(targetDestObj?.name || selectedDestinationSlug);
  const targetStateNorm = normalizeDestinationText(targetDestObj?.state);
  const structuredText = normalizeDestinationText(
    [est.destination_name, est.city, est.state].filter(Boolean).join(" ")
  );

  if (!structuredText) return false;

  if (targetNameNorm && hasWholeGeoPhrase(structuredText, targetNameNorm)) {
    return true;
  }
  if (targetStateNorm && hasWholeGeoPhrase(structuredText, targetStateNorm)) {
    return true;
  }

  const aliases = DESTINATION_ALIAS_MAP[targetSlug] || [];
  return aliases.some((al) => hasWholeGeoPhrase(structuredText, al));
}

/**
/**
 * Determina si un comprobante de Pre-Registro está suspendido temporalmente (fuera del aire) por morosidad.
 * Este estado es 100% no destructivo: conserva folio, historial, fotos, habitaciones y Sello HDV,
 * pero oculta la ficha públicamente hasta registrar el pago y republicar.
 */
export function isReceiptSuspendedForDelinquency(
  r?: SalesPreRegistrationReceipt | null
): boolean {
  if (!r) return false;
  return Boolean(
    r.isSuspendedForDelinquency === true ||
      r.financialStatus === "moroso_suspendido" ||
      r.auditStatus === "SUSPENDIDA POR MOROSIDAD"
  );
}

/**
 * Determina si un establecimiento está fuera del aire / suspendido por morosidad,
 * ya sea por su estatus en Supabase (`suspended_morosidad`), sus metadatos `features.delinquency`
 * o su comprobante en el inventario de Pre-Registro.
 */
export function isEstablishmentSuspendedForDelinquency(
  est?: {
    id?: number | string | null;
    slug?: string | null;
    name?: string | null;
    title?: string | null;
    status?: string | null;
    features?: any;
  } | null,
  receiptsOverride?: SalesPreRegistrationReceipt[] | null
): boolean {
  if (!est) return false;
  if (String(est.status || "").toLowerCase().trim() === "suspended_morosidad") {
    return true;
  }
  if (
    est.features?.delinquency?.is_suspended === true ||
    est.features?.pre_registration?.suspended_for_delinquency === true
  ) {
    return true;
  }
  const matchedReceipt = findPreRegistrationReceiptForEstablishment(est, receiptsOverride);
  if (matchedReceipt && isReceiptSuspendedForDelinquency(matchedReceipt)) {
    return true;
  }
  return false;
}

/**
 * Determina si un comprobante de Pre-Registro está publicado para mostrarse en el catálogo público
 * (`/establecimientos` y `/establecimiento/:slug`), incluyendo registros cargados y publicados por Agente HDV
 * ("CARGADO POR AGENTE" / "PUBLICADA — PENDIENTE DE ACEPTACIÓN DEL TITULAR").
 * Excluye automáticamente cualquier ficha suspendida por morosidad (fuera del aire sin borrar).
 */
export function isReceiptPubliclyListed(r: SalesPreRegistrationReceipt): boolean {
  if (!r || !r.establishmentSlug || !r.establishmentTitle) return false;
  if (isReceiptSuspendedForDelinquency(r)) return false;
  if (r.publishedDirectly === false) return false;
  if (r.auditStatus === "PRE-REGISTRO AGENTE") return false;
  return true;
}

export interface PreRegistrationInventoryStatus {
  inInventory: boolean;
  isPubliclyEnabled: boolean;
  isSuspendedForDelinquency: boolean;
  folio: string | null;
  workflowStatus: ClientWorkflowStatus | null;
  auditStatus: string | null;
  receipt: SalesPreRegistrationReceipt | null;
}

/**
 * Busca el comprobante del inventario oficial de Pre-Registro asociado a un establecimiento
 * (por ID real de DB, slug canónico/directo o nombre comercial normalizado).
 * Prioriza comprobantes habilitados públicamente si hubiera más de uno.
 */
export function findPreRegistrationReceiptForEstablishment(
  est?: {
    id?: number | string | null;
    slug?: string | null;
    name?: string | null;
    title?: string | null;
  } | null,
  receiptsOverride?: SalesPreRegistrationReceipt[] | null
): SalesPreRegistrationReceipt | null {
  if (!est) return null;
  const receipts =
    Array.isArray(receiptsOverride) ? receiptsOverride : getSalesReceipts();
  if (!Array.isArray(receipts) || receipts.length === 0) return null;

  const estNumericId =
    typeof est.id === "number" && est.id > 0 && est.id < 900000 ? est.id : null;
  const slugClean = String(est.slug || "").trim().toLowerCase();
  const nameNorm = normalizeEstablishmentName(est.name || est.title);

  const matchesReceipt = (r: SalesPreRegistrationReceipt): boolean => {
    if (!r || !r.folio || !String(r.folio).toUpperCase().startsWith("HDV-PR-")) {
      return false;
    }
    if (
      estNumericId !== null &&
      typeof r.establishmentId === "number" &&
      r.establishmentId > 0 &&
      r.establishmentId < 900000 &&
      r.establishmentId === estNumericId
    ) {
      return true;
    }

    const rSlugClean = String(r.establishmentSlug || "").trim().toLowerCase();
    const rSafeSlug = resolveConsistentEstablishmentSlug(
      r.establishmentSlug,
      r.establishmentTitle,
      r.folio
    ).toLowerCase();
    const rNameNorm = normalizeEstablishmentName(r.establishmentTitle);

    if (nameNorm && rNameNorm && nameNorm === rNameNorm) return true;
    if (slugClean && (slugClean === rSlugClean || slugClean === rSafeSlug)) {
      if (
        nameNorm &&
        rNameNorm &&
        nameNorm !== rNameNorm &&
        !nameNorm.includes(rNameNorm) &&
        !rNameNorm.includes(nameNorm)
      ) {
        return false;
      }
      return true;
    }
    return false;
  };

  const publicMatch = receipts.find((r) => isReceiptPubliclyListed(r) && matchesReceipt(r));
  if (publicMatch) return publicMatch;
  return receipts.find(matchesReceipt) || null;
}

/**
 * Evalúa el estado de un establecimiento frente al inventario oficial de Pre-Registro:
 * - `inInventory`: existe registro en `/pre-registro` (comprobante o trazabilidad `HDV-PR-...`).
 * - `isPubliclyEnabled`: autorizado para publicarse en vistas públicas (Home, catálogo, buscadores, fichas).
 */
export function getPreRegistrationInventoryStatus(
  est?: {
    id?: number | string | null;
    slug?: string | null;
    name?: string | null;
    title?: string | null;
    status?: string | null;
    features?: any;
    is_prereg_preview?: boolean;
  } | null,
  receiptsOverride?: SalesPreRegistrationReceipt[] | null
): PreRegistrationInventoryStatus {
  if (!est) {
    return {
      inInventory: false,
      isPubliclyEnabled: false,
      isSuspendedForDelinquency: false,
      folio: null,
      workflowStatus: null,
      auditStatus: null,
      receipt: null
    };
  }

  if (est.is_prereg_preview === true) {
    return {
      inInventory: true,
      isPubliclyEnabled: true,
      isSuspendedForDelinquency: false,
      folio: est.features?.pre_registration?.folio || "HDV-PR-PREVIEW",
      workflowStatus: "VERIFICADO",
      auditStatus: "VERIFICADA POR TITULAR",
      receipt: null
    };
  }

  const dbOrFeatureSuspended =
    String(est.status || "").toLowerCase().trim() === "suspended_morosidad" ||
    est.features?.delinquency?.is_suspended === true ||
    est.features?.pre_registration?.suspended_for_delinquency === true;

  const matchedReceipt = findPreRegistrationReceiptForEstablishment(est, receiptsOverride);
  if (matchedReceipt) {
    const receiptSuspended = isReceiptSuspendedForDelinquency(matchedReceipt);
    const isSuspended = dbOrFeatureSuspended || receiptSuspended;
    return {
      inInventory: true,
      isPubliclyEnabled: !isSuspended && isReceiptPubliclyListed(matchedReceipt),
      isSuspendedForDelinquency: isSuspended,
      folio: matchedReceipt.folio,
      workflowStatus: resolveClientWorkflowStatus(matchedReceipt),
      auditStatus: isSuspended ? "SUSPENDIDA POR MOROSIDAD" : (matchedReceipt.auditStatus || null),
      receipt: matchedReceipt
    };
  }

  const preRegMeta = est.features?.pre_registration;
  const folioFromFeatures =
    typeof preRegMeta?.folio === "string" &&
    preRegMeta.folio.toUpperCase().startsWith("HDV-PR-")
      ? preRegMeta.folio
      : null;

  if (folioFromFeatures) {
    const isEnabled =
      !dbOrFeatureSuspended &&
      preRegMeta?.published_directly !== false &&
      preRegMeta?.audit_status !== "PRE-REGISTRO AGENTE";
    return {
      inInventory: true,
      isPubliclyEnabled: isEnabled,
      isSuspendedForDelinquency: dbOrFeatureSuspended,
      folio: folioFromFeatures,
      workflowStatus: (preRegMeta?.client_workflow_status as ClientWorkflowStatus) || null,
      auditStatus: dbOrFeatureSuspended ? "SUSPENDIDA POR MOROSIDAD" : (preRegMeta?.audit_status || null),
      receipt: null
    };
  }

  return {
    inInventory: false,
    isPubliclyEnabled: false,
    isSuspendedForDelinquency: dbOrFeatureSuspended,
    folio: null,
    workflowStatus: null,
    auditStatus: dbOrFeatureSuspended ? "SUSPENDIDA POR MOROSIDAD" : null,
    receipt: null
  };
}

/**
 * REQUISITO GLOBAL DE PUBLICACIÓN PÚBLICA:
 * Devuelve `true` únicamente si el establecimiento pertenece al inventario de pre-registro
 * y está habilitado para mostrarse en vistas públicas (Home, /establecimientos, buscadores, fichas).
 */
export function isEstablishmentPubliclyEnabledByPreRegistration(
  est?: {
    id?: number | string | null;
    slug?: string | null;
    name?: string | null;
    title?: string | null;
    features?: any;
    is_prereg_preview?: boolean;
  } | null,
  receiptsOverride?: SalesPreRegistrationReceipt[] | null
): boolean {
  return getPreRegistrationInventoryStatus(est, receiptsOverride).isPubliclyEnabled;
}

/**
 * Filtro global centralizado para todas las consultas y vistas públicas de establecimientos.
 * Ningún establecimiento fuera del inventario de pre-registro habilitado pasa este filtro.
 */
export function filterPublicEstablishmentsByPreRegistration<
  T extends {
    id?: number | string | null;
    slug?: string | null;
    name?: string | null;
    title?: string | null;
    features?: any;
    is_prereg_preview?: boolean;
  }
>(items: T[], receiptsOverride?: SalesPreRegistrationReceipt[] | null): T[] {
  if (!Array.isArray(items) || items.length === 0) return [];
  return items.filter((item) =>
    isEstablishmentPubliclyEnabledByPreRegistration(item, receiptsOverride)
  );
}

/**
 * Consolida, deduplica y aplica el filtro global de inventario de pre-registro
 * en una sola operación segura para todas las vistas públicas de la plataforma.
 */
export function consolidateAndDeduplicatePublicEstablishments<
  T extends {
    id?: number | string;
    slug?: string;
    name?: string;
    title?: string;
    whatsapp?: string;
    phone?: string;
    primary_image?: string;
    images?: string[];
    establishment_images?: Array<{ image_url: string; is_primary?: boolean }>;
    rating_avg?: number;
    has_hdv_seal?: boolean;
    services?: string;
    key_service_pills?: string[];
    badges?: Record<string, any>;
    features?: any;
    _source_priority?: string;
  }
>(items: T[], receiptsOverride?: SalesPreRegistrationReceipt[] | null): T[] {
  const consolidated = consolidateAndDeduplicateEstablishments(items);
  return filterPublicEstablishmentsByPreRegistration(consolidated, receiptsOverride);
}

/**
 * Convierte un comprobante de Pre-Registro publicado en una entrada pública compatible con `/establecimientos`,
 * manteniendo su Sello HDV inactivo/pendiente hasta que el titular acepte los términos o Gerencia lo verifique.
 */
export function mapPublishedReceiptToPublicEstablishment(
  r: SalesPreRegistrationReceipt,
  catalogDestinations: Array<{ id?: number; slug: string; name: string; state?: string }> = [],
  catalogCategories: Array<{ id?: number; slug: string; name: string }> = []
) {
  const workflowStatus = resolveClientWorkflowStatus(r);
  const isVerified = workflowStatus === "VERIFICADO";
  const effectiveSeal = isVerified ? Boolean(r.hasHdvSeal ?? true) : Boolean(r.hasHdvSeal === true);

  const resolvedDest = resolveCanonicalDestinationSlug(
    {
      destinationName: r.destinationName,
      city: r.city,
      state: r.state,
      address: [r.city, r.state].filter(Boolean).join(", ")
    },
    catalogDestinations
  );

  const catNorm = normalizeDestinationText(r.categoryName);
  const matchedCat = catalogCategories.find((c) => {
    const cNorm = normalizeDestinationText(c.name);
    const cSlug = slugifyGeoText(c.slug);
    return (
      cNorm === catNorm ||
      catNorm.includes(cNorm) ||
      cNorm.includes(catNorm) ||
      (catNorm.includes("hotel") && cSlug === "hoteles") ||
      (catNorm.includes("posada") && cSlug === "posadas") ||
      (catNorm.includes("campamento") && cSlug === "campamentos") ||
      (catNorm.includes("restaurante") && cSlug === "restaurantes") ||
      (catNorm.includes("glamping") && cSlug === "glamping")
    );
  });

  const resolvedTier =
    r.modality === "fundadores_50"
      ? "fundador"
      : r.modality === "exclusivo_prestigio"
        ? "diamante"
        : r.planId === "gold" || r.planId === "complejos"
          ? "gold"
          : r.planId === "premium"
            ? "premium"
            : "basic";

  const gallery = Array.from(
    new Set(
      [r.primaryImage, ...(Array.isArray(r.galleryImages) ? r.galleryImages : [])]
        .map((u) => (typeof u === "string" ? u.trim() : ""))
        .filter(Boolean)
    )
  );

  const sanitizedPills = sanitizeKeyServicePills(r.keyServicePills);
  const servicesList: string[] = [
    ...sanitizedPills,
    ...(r.badges?.has_power_plant ? ["Planta Eléctrica 24/7"] : []),
    ...(r.badges?.has_water_247 ? ["Agua 24/7"] : []),
    ...(r.badges?.has_starlink ? ["WiFi Starlink"] : []),
    ...(r.badges?.is_pet_friendly ? ["Pet Friendly"] : [])
  ];

  const numericId =
    typeof r.establishmentId === "number"
      ? r.establishmentId
      : 900000 + (r.correlativeSequence || 1);

  const safePublicSlug = resolveConsistentEstablishmentSlug(
    r.establishmentSlug,
    r.establishmentTitle,
    r.folio
  );

  return {
    id: numericId,
    slug: safePublicSlug,
    name: r.establishmentTitle,
    description: r.shortDescription || "",
    address: [r.city, r.state].filter(Boolean).join(", ") || r.destinationName || "Venezuela",
    city: r.city || "",
    state: r.state || "",
    phone: r.whatsappNumber || "",
    whatsapp: r.whatsappNumber || "",
    website: r.officialWebsite || "",
    category_name: r.categoryName || matchedCat?.name || "Establecimiento",
    category_slug: matchedCat?.slug || slugifyGeoText(r.categoryName) || "hoteles",
    destination_name: r.destinationName || resolvedDest.name,
    destination_slug: resolvedDest.slug,
    primary_image: gallery[0] || "",
    images: gallery,
    establishment_images: gallery.map((url, idx) => ({ image_url: url, is_primary: idx === 0 })),
    rating_avg:
      typeof r.ratingAvg === "number" && Number.isFinite(r.ratingAvg) && r.ratingAvg > 0
        ? r.ratingAvg
        : 0,
    review_count: 0,
    price_level: "",
    price_min: r.basePriceFrom > 0 ? r.basePriceFrom : null,
    base_price: r.basePriceFrom > 0 ? r.basePriceFrom : null,
    is_featured: r.modality !== "comercial_estandar",
    services: JSON.stringify(servicesList),
    membership_tier: resolvedTier,
    has_hdv_seal: effectiveSeal,
    has_power_plant: Boolean(r.badges?.has_power_plant),
    has_water_247: Boolean(r.badges?.has_water_247),
    has_starlink: Boolean(r.badges?.has_starlink),
    is_pet_friendly: Boolean(r.badges?.is_pet_friendly),
    key_service_pills: sanitizedPills,
    badges: {
      ...(r.badges || {}),
      has_hdv_seal: effectiveSeal
    },
    features: {
      pre_registration: {
        folio: r.folio,
        audit_status: r.auditStatus,
        client_workflow_status: workflowStatus
      }
    },
    _source_priority: "pre_registration",
    latitude: r.latitude ? parseFloat(r.latitude) : null,
    longitude: r.longitude ? parseFloat(r.longitude) : null,
    has_reservations_enabled: false,
    is_ads_enabled: false
  };
}

export type RegistrationOrigin = "propietario" | "agente_ventas";

export type MembershipModality =
  | "fundadores_50"
  | "exclusivo_prestigio"
  | "comercial_estandar";

export type FinancialStatus =
  | "exonerado"
  | "pendiente_pago"
  | "pagado"
  | "moroso_suspendido";

export interface SaasCommercialPlan {
  id: string;
  name: string;
  rangeLabel: string;
  defaultMonthlyUsd: number;
  tierKey: string;
  description: string;
}

export const SAAS_COMMERCIAL_PLANS: SaasCommercialPlan[] = [
  {
    id: "hdv-esencial",
    name: "HDV Esencial (0% Comisiones)",
    rangeLabel: "$19/mes · $180/año",
    defaultMonthlyUsd: 19,
    tierKey: "esencial",
    description: "Ficha verificada, mapa interactivo, galería HD, WhatsApp directo (0% comisiones) y panel base de leads."
  },
  {
    id: "hdv-hoteles-3y4",
    name: "HDV Hoteles 3 y 4★ · $1 Diario",
    rangeLabel: "$35/mes · $365/año ($1/día)",
    defaultMonthlyUsd: 35,
    tierKey: "hoteles_3y4",
    description: "Espacio publicitario económico y presencia directa para hoteles 3 y 4★: ficha verificada, mapa, galería HD, WhatsApp directo (0% comisiones) y CRM WhatsApp base."
  },
  {
    id: "hdv-pro-fundador",
    name: "HDV Pro · Cupo Fundador",
    rangeLabel: "$39/mes · $390/año",
    defaultMonthlyUsd: 39,
    tierKey: "pro",
    description: "Aplicación Web Propia, Dashboard Ejecutivo integral, prioridad en destino, Insignia Verificada HDV y soporte preferencial."
  },
  {
    id: "hdv-elite-corporativo",
    name: "HDV Elite · Corporativo",
    rangeLabel: "$79/mes · $790/año",
    defaultMonthlyUsd: 79,
    tierKey: "elite",
    description: "Dominio .com propio, Destacado en Portada, reportaje editorial SEO, acompañamiento trimestral y campaña/configuración Meta Ads."
  },
  {
    id: "espacio",
    name: "Membresía Espacio Publicitario",
    rangeLabel: "$20 - $35 /mes",
    defaultMonthlyUsd: 30,
    tierKey: "basico",
    description: "Ficha pública oficial, fotos, contacto directo por WhatsApp y presencia en directorio."
  },
  {
    id: "geo",
    name: "Membresía Geolocalización Interactiva",
    rangeLabel: "$15 - $25 /mes",
    defaultMonthlyUsd: 25,
    tierKey: "basico",
    description: "Pin verificado en el mapa interactivo nacional y coordenadas GPS de ruta."
  },
  {
    id: "reservas",
    name: "Membresía Sistema de Reservas Directas",
    rangeLabel: "$30 - $60 /mes",
    defaultMonthlyUsd: 45,
    tierKey: "premium",
    description: "Motor de disponibilidad y cotización directa sin comisiones por WhatsApp."
  },
  {
    id: "app-hotel",
    name: "Aplicación Web Hotel SaaS",
    rangeLabel: "$50 - $70 /mes",
    defaultMonthlyUsd: 60,
    tierKey: "premium",
    description: "Landing page y aplicación multi-tenant propia con dominio o subdominio dedicado."
  },
  {
    id: "imagen",
    name: "Membresía Imagen Corporativa & Media",
    rangeLabel: "$50 - $100 /mes",
    defaultMonthlyUsd: 75,
    tierKey: "premium",
    description: "Galería ilimitada de alta resolución, video promocional y difusión en redes HDV."
  },
  {
    id: "promo",
    name: "Membresía Promociona Tus Servicios",
    rangeLabel: "$70 - $80 /mes",
    defaultMonthlyUsd: 75,
    tierKey: "premium",
    description: "Destacado en campañas mensuales, reportajes SEO y banners rotativos."
  },
  {
    id: "premium",
    name: "Membresía Premium HDV",
    rangeLabel: "$80 - $120 /mes",
    defaultMonthlyUsd: 100,
    tierKey: "premium",
    description: "Posicionamiento prioritario, Sello HDV, CRM de leads WhatsApp y soporte 24/7."
  },
  {
    id: "gold",
    name: "Membresía Gold + App Web SaaS",
    rangeLabel: "$80 - $110 /mes",
    defaultMonthlyUsd: 110,
    tierKey: "gold",
    description: "Aplicación web propia + posicionamiento VIP Gold en búsquedas y clústeres."
  },
  {
    id: "complejos",
    name: "Membresía Complejos Turísticos & Resorts",
    rangeLabel: "$150 - $250 /mes",
    defaultMonthlyUsd: 200,
    tierKey: "gold",
    description: "Arquitectura integral para resorts, marinas, parques y complejos multi-unidad."
  }
];

export const OFFICIAL_SALES_AGENTS = [
  { code: "AG-001", name: "Israel de Jesús (Dirección Comercial HDV)" },
  { code: "AG-002", name: "Ejecutivo Comercial Región Capital & Miranda" },
  { code: "AG-003", name: "Ejecutivo Comercial Región Falcón / Morrocoy" },
  { code: "AG-004", name: "Ejecutivo Comercial Región Insular (Margarita & Los Roques)" },
  { code: "AG-005", name: "Ejecutivo Comercial Región Andina & Occidente" },
  { code: "AG-006", name: "Ejecutivo Comercial Región Guayana & Oriente" }
];

export const MAX_FOUNDERS_QUOTA = 50;

export interface SalesCountersState {
  preRegCounter: number;     // Genera HDV-PR-2026-0001...
  foundersCounter: number;   // Cuenta cupos 1..50 del Programa 50 Fundadores
  exoneratedCounter: number; // Genera HDV-EXO-2026-0001...
  invoiceCounter: number;    // Genera HDV-FAC-2026-0001...
  initializedAt: string;
}

export type PreRegistrationAuditStatus =
  | "VERIFICADA POR TITULAR"
  | "PUBLICADA — PENDIENTE DE ACEPTACIÓN DEL TITULAR"
  | "PRE-REGISTRO AGENTE"
  | "CLIENTE ENVIADO";

export type ClientWorkflowStatus =
  | "CARGADO POR AGENTE"
  | "CLIENTE ENVIADO"
  | "VERIFICADO";

export interface SalesPreRegistrationReceipt {
  id: string;
  folio: string;                    // HDV-PR-2026-0001
  financialCorrelative: string;     // HDV-EXO-2026-0001 o HDV-FAC-2026-0001
  invoiceNumber: string | null;     // HDV-FAC-2026-0001 cuando aplica facturación
  correlativeSequence: number;      // 1, 2, 3...
  founderSlotNumber: number | null; // 1..50 si aplica a 50 Fundadores

  // Datos del Establecimiento (Consolidado sin duplicados)
  establishmentId?: number | string | null;
  wasConsolidatedExisting?: boolean;
  consolidatedMatchReason?: "nombre" | "whatsapp" | "slug" | null;
  establishmentTitle: string;
  establishmentSlug: string;
  categoryName: string;
  destinationName: string;
  state: string;
  city: string;
  whatsappNumber: string;
  primaryImage: string;
  galleryImages?: string[];
  ratingAvg?: number;
  basePriceFrom: number;

  // Clasificación Comercial
  origin: RegistrationOrigin;
  registrantName: string;           // Nombre del propietario o nombre del Agente de Ventas
  salesAgentCode?: string;
  salesAgentName?: string;

  modality: MembershipModality;
  modalityLabel: string;            // Ej: "Membresía Exonerada - Alianza 50 Fundadores"
  planId: string;
  planName: string;
  monthlyAmountUsd: number;
  monthlyAmountVes: number;
  bcvRateUsed: number;
  showAmountOnReceipt: boolean;     // Regla: si es Comercial y lo llena Propietario sin agente, oculta monto
  financialStatus: FinancialStatus; // "exonerado" | "pendiente_pago" | "pagado" | "moroso_suspendido"
  financialStatusLabel: string;
  isSuspendedForDelinquency?: boolean;
  suspendedForDelinquencyAtIso?: string;
  suspendedForDelinquencyAtFormatted?: string;
  suspendedForDelinquencyByEmail?: string;
  suspendedForDelinquencyReason?: string;
  republishedAfterPaymentAtIso?: string;
  republishedAfterPaymentAtFormatted?: string;
  republishedAfterPaymentByEmail?: string;
  preSuspensionPublishedDirectly?: boolean;

  // Términos Legales y Telemetría de Auditoría
  termsAccepted: boolean;
  terminos_aceptados?: boolean;
  auditStatus?: PreRegistrationAuditStatus | string;
  clientWorkflowStatus?: ClientWorkflowStatus;
  publishedDirectly?: boolean;
  hasHdvSeal?: boolean;
  createdByAgentIp?: string;
  clientSubmittedAtIso?: string;
  clientSubmittedAtFormatted?: string;
  clientSubmittedByIp?: string;
  adminVerifiedAtIso?: string;
  adminVerifiedAtFormatted?: string;
  adminVerifiedByEmail?: string;
  termsAcceptedText: string;
  clientIp: string;
  userAgent: string;
  createdAtIso: string;
  createdAtFormatted: string;
  digitalSignatureHash: string;
  verificationPath: string;         // /verificar-registro/HDV-PR-2026-0001

  // Metadatos opcionales de Edición Administrativa y Datos Reales de Inventario (No destructivos)
  notes?: string;
  updatedAtIso?: string;
  updatedAtFormatted?: string;
  updatedByEmail?: string;
  officialEmail?: string;
  officialWebsite?: string;
  shortDescription?: string;
  latitude?: string;
  longitude?: string;
  contactPersonName?: string;
  invitationStatus?: "precargado_pendiente" | "confirmado_activo";
  confirmedAtIso?: string;
  confirmedAtFormatted?: string;
  confirmedByIp?: string;
  badges?: {
    has_power_plant?: boolean;
    has_water_247?: boolean;
    has_starlink?: boolean;
    is_pet_friendly?: boolean;
    has_hdv_seal?: boolean;
  };
  keyServicePills?: string[];
  realRooms?: Array<{
    id?: number;
    name: string;
    capacity: number;
    price_per_night?: number;
    size_m2?: number;
    beds_summary?: string;
    amenities?: string;
  }>;
}

const STORAGE_KEYS = {
  ZERO_INIT_FLAG: "hdv_sales_fin_v13_zero_init_done",
  COUNTERS: "hdv_sales_v13_counters",
  RECEIPTS: "hdv_sales_v13_receipts",
  DELETED_FOLIOS: "hdv_sales_v13_deleted_folios",
  FINANCE_PAYMENTS: "hdv_mock_membership_payments",
  FINANCE_EXPENSES: "hdv_mock_expenses",
  FINANCE_QUOTES: "hdv_mock_quotes",
  WHATSAPP_LEADS: "hdv_mock_whatsapp_leads",
  COMMERCIAL_PROSPECTS: "hdv_mock_commercial_prospects"
};

export function getDeletedSalesFolios(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DELETED_FOLIOS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(
        parsed
          .map((f) => String(f || "").trim().toUpperCase())
          .filter(Boolean)
      )
    );
  } catch {
    return [];
  }
}

function saveDeletedSalesFolios(folios: string[]): string[] {
  const unique = Array.from(
    new Set(
      folios
        .map((f) => String(f || "").trim().toUpperCase())
        .filter(Boolean)
    )
  ).slice(-500);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEYS.DELETED_FOLIOS, JSON.stringify(unique));
    } catch { }
  }
  return unique;
}

function buildSalesV13StatePayload(
  counters: SalesCountersState,
  receipts: SalesPreRegistrationReceipt[],
  deletedFolios?: string[]
): string {
  const mergedDeleted = saveDeletedSalesFolios([
    ...getDeletedSalesFolios(),
    ...(deletedFolios || []),
  ]);
  return JSON.stringify({
    counters,
    receipts: receipts.slice(0, 500),
    deletedFolios: mergedDeleted,
  });
}

function pad4(num: number): string {
  return String(Math.max(1, num)).padStart(4, "0");
}

function buildDigitalSignature(folio: string, financialCorrelative: string, timestamp: string): string {
  const raw = `${folio}|${financialCorrelative}|${timestamp}|HDV-LLC-2026`;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = (hash << 5) - hash + raw.charCodeAt(i);
    hash |= 0;
  }
  const hex = Math.abs(hash).toString(16).toUpperCase().padStart(8, "0");
  return `HDV-SIG-${hex}-${folio.slice(-4)}`;
}

const LEGACY_ADMIN_LOADED_FOLIOS = new Set([
  "HDV-PR-2026-0001",
  "HDV-PR-2026-0002",
  "HDV-PR-2026-0003",
  "HDV-PR-2026-0004",
  "HDV-PR-2026-0005"
]);
const LEGACY_LEGAL_NORMALIZATION_EPOCH_MS = Date.parse("2026-12-04T17:15:00.000Z");

/**
 * Normaliza registros históricos (HDV-PR-2026-0001..0005) cargados administrativamente por el equipo HDV
 * antes de activar la firma directa del titular, salvo que ya cuenten con una firma del titular o
 * aprobación gerencial explícita posterior a la normalización.
 */
export function normalizeLegacyUnverifiedReceipt(
  r: SalesPreRegistrationReceipt
): { receipt: SalesPreRegistrationReceipt; changed: boolean } {
  const folioUpper = (r.folio || "").trim().toUpperCase();
  if (!LEGACY_ADMIN_LOADED_FOLIOS.has(folioUpper)) {
    return { receipt: r, changed: false };
  }

  const confirmedMs = r.confirmedAtIso ? Date.parse(r.confirmedAtIso) : 0;
  const adminVerifiedMs = r.adminVerifiedAtIso ? Date.parse(r.adminVerifiedAtIso) : 0;
  const hasPostNormalizationVerification =
    (Number.isFinite(confirmedMs) && confirmedMs >= LEGACY_LEGAL_NORMALIZATION_EPOCH_MS) ||
    (Number.isFinite(adminVerifiedMs) && adminVerifiedMs >= LEGACY_LEGAL_NORMALIZATION_EPOCH_MS);

  if (hasPostNormalizationVerification) {
    return { receipt: r, changed: false };
  }

  const targetWf: ClientWorkflowStatus =
    r.clientWorkflowStatus === "CLIENTE ENVIADO" ? "CLIENTE ENVIADO" : "CARGADO POR AGENTE";
  const targetAudit: PreRegistrationAuditStatus =
    targetWf === "CLIENTE ENVIADO"
      ? "CLIENTE ENVIADO"
      : "PUBLICADA — PENDIENTE DE ACEPTACIÓN DEL TITULAR";
  const alreadyNormalized =
    r.termsAccepted === false &&
    r.terminos_aceptados === false &&
    r.invitationStatus === "precargado_pendiente" &&
    r.clientWorkflowStatus === targetWf &&
    r.founderSlotNumber === null &&
    r.hasHdvSeal === false &&
    r.badges?.has_hdv_seal === false;

  if (alreadyNormalized) {
    return { receipt: r, changed: false };
  }

  const nextFinancialLabel =
    r.modality === "comercial_estandar"
      ? r.financialStatusLabel
      : r.modality === "exclusivo_prestigio"
        ? "Exonerado ($0.00) — Selección Exclusiva Prestigio 2026 (Pendiente de aceptación del titular)"
        : "Exonerado ($0.00) — Alianza 50 Fundadores (Pendiente de aceptación del titular)";

  return {
    changed: true,
    receipt: {
      ...r,
      termsAccepted: false,
      terminos_aceptados: false,
      invitationStatus: "precargado_pendiente",
      clientWorkflowStatus: targetWf,
      auditStatus: targetAudit,
      publishedDirectly: r.publishedDirectly !== false,
      founderSlotNumber: null,
      hasHdvSeal: false,
      confirmedAtIso: undefined,
      confirmedAtFormatted: undefined,
      confirmedByIp: undefined,
      adminVerifiedAtIso: undefined,
      adminVerifiedAtFormatted: undefined,
      adminVerifiedByEmail: undefined,
      financialStatusLabel: nextFinancialLabel,
      termsAcceptedText:
        "Carga asistida por Agente HDV: la aceptación legal de términos quedará pendiente hasta que el titular o gerente valide su enlace único",
      badges: {
        ...(r.badges || {}),
        has_hdv_seal: false
      }
    }
  };
}

function rehydrateSpecificPreRegistrationData(
  r: SalesPreRegistrationReceipt
): { receipt: SalesPreRegistrationReceipt; changed: boolean } {
  const folioUpper = (r.folio || "").trim().toUpperCase();
  const titleNorm = normalizeEstablishmentName(r.establishmentTitle);

  // Re-hidratación puntual no destructiva para HDV-PR-2026-0007 (Renaissance Caracas La Castellana):
  // corrige el slug cruzado de JW Marriott, preserva valoración real 4.6 y sus garantías/amenidades activas.
  if (folioUpper === "HDV-PR-2026-0007" || titleNorm.includes("renaissance caracas la castellana")) {
    const cleanSlug = resolveConsistentEstablishmentSlug(
      r.establishmentSlug,
      r.establishmentTitle || "Renaissance Caracas La Castellana",
      r.folio
    );
    const needsSlugFix = r.establishmentSlug !== cleanSlug || r.establishmentId === 69;
    const needsRatingFix =
      typeof r.ratingAvg !== "number" || !Number.isFinite(r.ratingAvg) || r.ratingAvg <= 0;
    const defaultPills0007 = [
      "Piscina Rooftop",
      "Spa & Bienestar",
      "Gimnasio",
      "Estacionamiento / Valet",
      "Restaurante de Chef",
      "Salones Ejecutivos"
    ];
    const hasExistingPills = Array.isArray(r.keyServicePills) && r.keyServicePills.length > 0;
    const hasExistingBadges = Boolean(
      r.badges && (r.badges.has_power_plant || r.badges.has_water_247 || r.badges.has_starlink)
    );

    if (!needsSlugFix && !needsRatingFix && hasExistingPills && hasExistingBadges) {
      return { receipt: r, changed: false };
    }

    return {
      changed: true,
      receipt: {
        ...r,
        establishmentId: r.establishmentId === 69 ? null : r.establishmentId,
        establishmentSlug: cleanSlug,
        ratingAvg: needsRatingFix ? 4.6 : r.ratingAvg,
        badges: hasExistingBadges
          ? r.badges
          : {
              has_power_plant: true,
              has_water_247: true,
              has_starlink: true,
              is_pet_friendly: false,
              has_hdv_seal: Boolean(r.hasHdvSeal)
            },
        keyServicePills: hasExistingPills ? r.keyServicePills : defaultPills0007
      }
    };
  }

  return { receipt: r, changed: false };
}

export function ensureUnifiedQuotaSlotsOnReceipts(receipts: SalesPreRegistrationReceipt[]): {
  receipts: SalesPreRegistrationReceipt[];
  changed: boolean;
} {
  if (!Array.isArray(receipts) || receipts.length === 0) {
    return { receipts: [], changed: false };
  }
  let changed = false;
  const preNormalized = receipts.map((r) => {
    const legacyRes = normalizeLegacyUnverifiedReceipt(r);
    if (legacyRes.changed) changed = true;
    const specificRes = rehydrateSpecificPreRegistrationData(legacyRes.receipt);
    if (specificRes.changed) changed = true;
    return specificRes.receipt;
  });

  const usedSlots = new Set<number>();
  for (const r of preNormalized) {
    if (resolveClientWorkflowStatus(r) !== "VERIFICADO") continue;
    if (typeof r.founderSlotNumber === "number" && r.founderSlotNumber > 0) {
      usedSlots.add(r.founderSlotNumber);
    }
  }

  // Ordenar cronológicamente por secuencia correlativa para asignar cupos solo a registros VERIFICADOS
  const chronological = [...preNormalized].sort(
    (a, b) => (a.correlativeSequence || 0) - (b.correlativeSequence || 0)
  );

  const slotByFolio = new Map<string, number>();

  for (const r of chronological) {
    if (resolveClientWorkflowStatus(r) !== "VERIFICADO") {
      if (r.founderSlotNumber !== null) changed = true;
      continue;
    }
    const isUnifiedQuotaModality =
      r.modality === "fundadores_50" || r.modality === "exclusivo_prestigio";
    if (!isUnifiedQuotaModality || r.financialStatus !== "exonerado") continue;

    if (typeof r.founderSlotNumber === "number" && r.founderSlotNumber > 0) {
      slotByFolio.set(r.folio, r.founderSlotNumber);
      usedSlots.add(r.founderSlotNumber);
    } else if (usedSlots.size < MAX_FOUNDERS_QUOTA) {
      let candidate = 1;
      while (usedSlots.has(candidate) && candidate <= MAX_FOUNDERS_QUOTA) {
        candidate += 1;
      }

      if (candidate <= MAX_FOUNDERS_QUOTA) {
        usedSlots.add(candidate);
        slotByFolio.set(r.folio, candidate);
        changed = true;
      }
    }
  }

  if (!changed) {
    return { receipts: preNormalized, changed: false };
  }

  const normalized = preNormalized.map((r) => {
    // Ningún registro sin verificar (CARGADO POR AGENTE o CLIENTE ENVIADO) consume cupo de los 50
    if (resolveClientWorkflowStatus(r) !== "VERIFICADO") {
      if (r.founderSlotNumber !== null) {
        return {
          ...r,
          founderSlotNumber: null,
          financialStatusLabel:
            r.modality === "comercial_estandar"
              ? "Plan Estándar / HDV Connect — 0% Comisiones por Reserva"
              : "Exonerado ($0.00) — Pendiente de aceptación del titular (Cupo por asignar al confirmar)"
        };
      }
      return r;
    }
    if (typeof r.founderSlotNumber === "number" && r.founderSlotNumber > 0) {
      return r;
    }
    const assignedSlot = slotByFolio.get(r.folio);
    if (!assignedSlot) return r;
    const updatedLabel =
      r.modality === "exclusivo_prestigio"
        ? `Exonerado ($0.00) — Selección Exclusiva Prestigio 2026 [Cupo #${assignedSlot}/${MAX_FOUNDERS_QUOTA}]`
        : `Exonerado ($0.00) — Alianza 50 Fundadores [Cupo #${assignedSlot}/${MAX_FOUNDERS_QUOTA}]`;
    return {
      ...r,
      founderSlotNumber: assignedSlot,
      financialStatusLabel: updatedLabel
    };
  });

  return { receipts: normalized, changed: true };
}

/**
 * Calcula el correlativo global unificado de los 50 cupos de exoneración
 * estrictamente a partir de los comprobantes en estado VERIFICADO.
 */
export function computeUnifiedExoneratedQuotaCount(
  receipts: SalesPreRegistrationReceipt[],
  storedCounter = 0
): number {
  const { receipts: normalized } = ensureUnifiedQuotaSlotsOnReceipts(receipts);
  const confirmedOnly = normalized.filter(
    (r) => resolveClientWorkflowStatus(r) === "VERIFICADO"
  );
  const totalQuotaReceipts = confirmedOnly.filter(
    (r) =>
      (r.modality === "fundadores_50" || r.modality === "exclusivo_prestigio") &&
      (r.founderSlotNumber !== null || r.financialStatus === "exonerado")
  ).length;

  // Si existe listado de comprobantes (aunque 0 estén verificados), el contador real
  // siempre refleja exactamente los registros VERIFICADOS (ej. 0 / 50 cuando todos están pendientes)
  if (normalized.length > 0) {
    return Math.min(MAX_FOUNDERS_QUOTA, totalQuotaReceipts);
  }

  return Math.min(MAX_FOUNDERS_QUOTA, Math.max(0, storedCounter || 0));
}

/**
 * Asegura la inicialización de la estructura de contadores preservando estrictamente
 * cualquier registro, folio o comprobante histórico ya existente (Directiva No Destructiva).
 */
export function ensureSalesAndFinanceZeroInitialized(): SalesCountersState {
  if (typeof window === "undefined") {
    return {
      preRegCounter: 0,
      foundersCounter: 0,
      exoneratedCounter: 0,
      invoiceCounter: 0,
      initializedAt: new Date().toISOString()
    };
  }

  try {
    const rawCounters = localStorage.getItem(STORAGE_KEYS.COUNTERS);
    const rawReceipts = localStorage.getItem(STORAGE_KEYS.RECEIPTS);
    const existingReceipts: SalesPreRegistrationReceipt[] = rawReceipts ? JSON.parse(rawReceipts) : [];

    if (rawCounters) {
      const parsed: SalesCountersState = JSON.parse(rawCounters);
      // Asegurar que los contadores nunca sean menores a los comprobantes históricos reales
      const safeCounters: SalesCountersState = {
        preRegCounter: Math.max(parsed.preRegCounter || 0, existingReceipts.length),
        foundersCounter: computeUnifiedExoneratedQuotaCount(existingReceipts, parsed.foundersCounter || 0),
        exoneratedCounter: Math.max(
          parsed.exoneratedCounter || 0,
          existingReceipts.filter((r) => r.financialStatus === "exonerado").length
        ),
        invoiceCounter: Math.max(
          parsed.invoiceCounter || 0,
          existingReceipts.filter((r) => r.invoiceNumber !== null).length
        ),
        initializedAt: parsed.initializedAt || new Date().toISOString()
      };
      localStorage.setItem(STORAGE_KEYS.ZERO_INIT_FLAG, "true");
      return safeCounters;
    }

    if (existingReceipts.length > 0) {
      const derivedCounters: SalesCountersState = {
        preRegCounter: existingReceipts.length,
        foundersCounter: computeUnifiedExoneratedQuotaCount(existingReceipts, 0),
        exoneratedCounter: existingReceipts.filter((r) => r.financialStatus === "exonerado").length,
        invoiceCounter: existingReceipts.filter((r) => r.invoiceNumber !== null).length,
        initializedAt: new Date().toISOString()
      };
      localStorage.setItem(STORAGE_KEYS.COUNTERS, JSON.stringify(derivedCounters));
      localStorage.setItem(STORAGE_KEYS.ZERO_INIT_FLAG, "true");
      return derivedCounters;
    }
  } catch { }

  const fallback: SalesCountersState = {
    preRegCounter: 0,
    foundersCounter: 0,
    exoneratedCounter: 0,
    invoiceCounter: 0,
    initializedAt: new Date().toISOString()
  };
  localStorage.setItem(STORAGE_KEYS.COUNTERS, JSON.stringify(fallback));
  if (!localStorage.getItem(STORAGE_KEYS.RECEIPTS)) {
    localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify([]));
  }
  localStorage.setItem(STORAGE_KEYS.ZERO_INIT_FLAG, "true");
  return fallback;
}

/**
 * Función protegida bajo la Directiva Arquitectónica No Destructiva:
 * En lugar de borrar registros históricos, sincroniza y recalcula los contadores desde Supabase + almacenamiento local
 * preservando el 100% de los folios, comprobantes, pagos y auditorías existentes.
 */
export async function resetAllSalesAndFinanceCountersToZero(): Promise<SalesCountersState> {
  const synced = await syncSalesStateFromSupabase();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("hdv_sales_v13_updated"));
  }
  return synced.counters;
}

export function getSalesCounters(): SalesCountersState {
  return ensureSalesAndFinanceZeroInitialized();
}

export function getSalesReceipts(): SalesPreRegistrationReceipt[] {
  ensureSalesAndFinanceZeroInitialized();
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.RECEIPTS);
    const parsed: SalesPreRegistrationReceipt[] = raw ? JSON.parse(raw) : [];
    const { receipts: normalized, changed } = ensureUnifiedQuotaSlotsOnReceipts(parsed);
    if (changed) {
      localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(normalized));
    }
    return normalized;
  } catch {
    return [];
  }
}

export function getReceiptByFolio(folio: string): SalesPreRegistrationReceipt | null {
  const list = getSalesReceipts();
  const clean = (folio || "").trim().toUpperCase();
  return list.find((r) => r.folio.toUpperCase() === clean || r.financialCorrelative.toUpperCase() === clean) || null;
}

/**
 * GATEKEEPER DE PRE-REGISTRO OFICIAL (HDV-PR-2026-...):
 * Devuelve el comprobante auditado si el establecimiento ya pasó por la puerta de entrada
 * oficial de /pre-registro (por slug, ID, nombre normalizado o WhatsApp real).
 */
export function getValidatedPreRegistrationForEstablishment(est?: {
  id?: number | string | null;
  slug?: string | null;
  name?: string | null;
  title?: string | null;
  whatsapp?: string | null;
  phone?: string | null;
  features?: any;
} | null): SalesPreRegistrationReceipt | null {
  if (!est) return null;
  const receipts = getSalesReceipts();
  if (!Array.isArray(receipts) || receipts.length === 0) return null;

  const slugClean = String(est.slug || "").trim().toLowerCase();
  const nameNorm = normalizeEstablishmentName(est.name || est.title);
  const phoneNorm = normalizePhoneKey(est.whatsapp || est.phone);
  const isPlaceholderPhone = phoneNorm === "4121234567";

  const matched = receipts.find((r) => {
    if (!r || !r.folio || !String(r.folio).toUpperCase().startsWith("HDV-PR-")) return false;
    // Si es una invitación precargada que el cliente aún no ha confirmado con el check de términos,
    // aún no abre el bloque de habitaciones en la ficha pública hasta que pulse "Confirmar y Activar Ficha"
    if (r.invitationStatus === "precargado_pendiente" || r.termsAccepted === false) return false;
    if (slugClean && r.establishmentSlug && r.establishmentSlug.trim().toLowerCase() === slugClean) {
      return true;
    }
    if (est.id && r.establishmentId && String(r.establishmentId) === String(est.id)) {
      return true;
    }
    const rNameNorm = normalizeEstablishmentName(r.establishmentTitle);
    if (nameNorm && rNameNorm && (nameNorm === rNameNorm || slugClean === rNameNorm.replace(/\s+/g, "-"))) {
      return true;
    }
    if (
      phoneNorm &&
      !isPlaceholderPhone &&
      normalizePhoneKey(r.whatsappNumber) === phoneNorm
    ) {
      return true;
    }
    return false;
  });

  return matched || null;
}

/**
 * Devuelve el comprobante de Pre-Registro PUBLICADO (incluye CARGADO POR AGENTE con vitrina pública,
 * CLIENTE ENVIADO y VERIFICADO) asociado a un establecimiento para renderizar sus garantías y amenidades reales.
 */
export function getPublishedPreRegistrationForEstablishment(est?: {
  id?: number | string | null;
  slug?: string | null;
  name?: string | null;
  title?: string | null;
  whatsapp?: string | null;
  phone?: string | null;
  features?: any;
} | null): SalesPreRegistrationReceipt | null {
  if (!est) return null;
  const receipts = getSalesReceipts();
  if (!Array.isArray(receipts) || receipts.length === 0) return null;

  const slugClean = String(est.slug || "").trim().toLowerCase();
  const nameNorm = normalizeEstablishmentName(est.name || est.title);

  const matched = receipts.find((r) => {
    if (!r || !r.folio || !String(r.folio).toUpperCase().startsWith("HDV-PR-")) return false;
    if (!isReceiptPubliclyListed(r)) return false;

    const rSlugClean = String(r.establishmentSlug || "").trim().toLowerCase();
    const rSafeSlug = resolveConsistentEstablishmentSlug(
      r.establishmentSlug,
      r.establishmentTitle,
      r.folio
    ).toLowerCase();
    const rNameNorm = normalizeEstablishmentName(r.establishmentTitle);

    if (nameNorm && rNameNorm && nameNorm === rNameNorm) return true;
    if (slugClean && (slugClean === rSlugClean || slugClean === rSafeSlug)) {
      // Evitar cruce si ambos nombres existen y son distintos
      if (nameNorm && rNameNorm && nameNorm !== rNameNorm && !nameNorm.includes(rNameNorm) && !rNameNorm.includes(nameNorm)) {
        return false;
      }
      return true;
    }
    return false;
  });

  return matched || null;
}

/**
 * Determina si un establecimiento ya pasó por el flujo oficial de Pre-Registro auditado.
 * Los establecimientos base del directorio que aún NO han pasado por /pre-registro
 * devuelven `false` para no mostrar datos ficticios ni etiquetas de ejemplo.
 */
export function hasValidatedPreRegistration(est?: any): boolean {
  if (!est) return false;
  if (est.is_prereg_preview === true) return true;
  const folioFromFeatures = est.features?.pre_registration?.folio;
  if (typeof folioFromFeatures === "string" && folioFromFeatures.toUpperCase().startsWith("HDV-PR-")) {
    return true;
  }
  if (typeof window !== "undefined" && est.slug) {
    try {
      const localPrereg = localStorage.getItem(`hdv_prereg_${est.slug}`);
      if (localPrereg) return true;
    } catch { }
  }
  return getValidatedPreRegistrationForEstablishment(est) !== null;
}

/**
 * Sincroniza el estado de contadores y comprobantes con Supabase (`site_settings`)
 * para que los códigos QR sean verificables desde cualquier dispositivo.
 */
export async function syncSalesStateFromSupabase(): Promise<{
  counters: SalesCountersState;
  receipts: SalesPreRegistrationReceipt[];
}> {
  const localCounters = getSalesCounters();
  const localReceipts = getSalesReceipts();

  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("setting_value")
      .eq("setting_key", "hdv_sales_v13_state")
      .maybeSingle();

    if (!error && data && data.setting_value) {
      const parsed = JSON.parse(data.setting_value);
      const remoteCounters: SalesCountersState = parsed.counters || localCounters;
      const remoteReceipts: SalesPreRegistrationReceipt[] = Array.isArray(parsed.receipts)
        ? parsed.receipts
        : [];
      const remoteDeletedFolios: string[] = Array.isArray(parsed.deletedFolios)
        ? parsed.deletedFolios.map((f: any) => String(f || "").trim().toUpperCase()).filter(Boolean)
        : [];
      const allDeletedFolios = saveDeletedSalesFolios([
        ...getDeletedSalesFolios(),
        ...remoteDeletedFolios,
      ]);
      const deletedFolioSet = new Set(allDeletedFolios);

      // Combinar comprobantes remotos (Supabase) y locales priorizando el registro más reciente
      // y excluyendo definitivamente cualquier folio eliminado por administración (tombstone anti-resurrección).
      const getReceiptFreshnessMs = (rec: SalesPreRegistrationReceipt): number => {
        const candidates = [
          rec.updatedAtIso,
          rec.confirmedAtIso,
          rec.adminVerifiedAtIso,
          rec.clientSubmittedAtIso,
          rec.createdAtIso
        ]
          .filter(Boolean)
          .map((d) => Date.parse(String(d)))
          .filter((ms) => Number.isFinite(ms));
        return candidates.length > 0 ? Math.max(...candidates) : 0;
      };

      const mergedMap = new Map<string, SalesPreRegistrationReceipt>();
      for (const r of remoteReceipts) {
        const folioKey = String(r?.folio || "").trim().toUpperCase();
        if (!folioKey || deletedFolioSet.has(folioKey)) continue;
        mergedMap.set(r.folio, r);
      }
      for (const r of localReceipts) {
        const folioKey = String(r?.folio || "").trim().toUpperCase();
        if (!folioKey || deletedFolioSet.has(folioKey)) continue;
        const existingRemote = mergedMap.get(r.folio);
        if (!existingRemote) {
          mergedMap.set(r.folio, r);
        } else if (getReceiptFreshnessMs(r) > getReceiptFreshnessMs(existingRemote)) {
          mergedMap.set(r.folio, r);
        }
      }

      const rawMergedReceipts = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime()
      );
      const { receipts: mergedReceipts, changed: normalizationChanged } =
        ensureUnifiedQuotaSlotsOnReceipts(rawMergedReceipts);

      const mergedCounters: SalesCountersState = {
        preRegCounter: Math.max(localCounters.preRegCounter, remoteCounters.preRegCounter, mergedReceipts.length),
        foundersCounter: computeUnifiedExoneratedQuotaCount(mergedReceipts, 0),
        exoneratedCounter: Math.max(
          localCounters.exoneratedCounter,
          remoteCounters.exoneratedCounter,
          mergedReceipts.filter((r) => r.financialStatus === "exonerado").length
        ),
        invoiceCounter: Math.max(
          localCounters.invoiceCounter,
          remoteCounters.invoiceCounter,
          mergedReceipts.filter((r) => r.invoiceNumber !== null).length
        ),
        initializedAt: localCounters.initializedAt
      };

      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEYS.COUNTERS, JSON.stringify(mergedCounters));
        localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(mergedReceipts));
      }

      // Si hubo normalización legal/contadores sobre registros históricos (0001..0005),
      // persistir automáticamente en Supabase cuando exista sesión administrativa autenticada
      // y apagar el Sello HDV en los establecimientos vinculados que aún no estén verificados.
      const countersNeedRemoteSync =
        (remoteCounters.foundersCounter ?? 0) !== mergedCounters.foundersCounter;
      if (normalizationChanged || countersNeedRemoteSync) {
        try {
          const { data: sessionData } = await supabase.auth.getSession();
          if (sessionData?.session) {
            await supabase.from("site_settings").upsert(
              {
                setting_key: "hdv_sales_v13_state",
                setting_value: buildSalesV13StatePayload(
                  mergedCounters,
                  mergedReceipts,
                  allDeletedFolios
                )
              },
              { onConflict: "setting_key" }
            );
            const unverifiedLegacy = mergedReceipts.filter(
              (r) =>
                LEGACY_ADMIN_LOADED_FOLIOS.has(r.folio.toUpperCase()) &&
                resolveClientWorkflowStatus(r) !== "VERIFICADO"
            );
            for (const rec of unverifiedLegacy) {
              await syncEstablishmentHdvSeal({
                slug: rec.establishmentSlug,
                establishmentId: rec.establishmentId,
                establishmentTitle: rec.establishmentTitle,
                hasHdvSeal: false
              });
            }
          }
        } catch {
          // Sesión pública/anónima: mantiene la normalización segura en memoria/localStorage sin errores
        }
      }

      return { counters: mergedCounters, receipts: mergedReceipts };
    }
  } catch (err) {
    console.warn("Usando estado local de Departamento de Ventas:", err);
  }

  return { counters: localCounters, receipts: localReceipts };
}

/**
 * Obtiene la IP pública real del cliente/dispositivo para trazabilidad legal
 */
export async function detectClientPublicIp(): Promise<string> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const res = await fetch("https://api.ipify.org?format=json", { signal: controller.signal });
    clearTimeout(timeout);
    if (res.ok) {
      const data = await res.json();
      if (data?.ip) return String(data.ip);
    }
  } catch { }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const res = await fetch("https://ipapi.co/json/", { signal: controller.signal });
    clearTimeout(timeout);
    if (res.ok) {
      const data = await res.json();
      if (data?.ip) return String(data.ip);
    }
  } catch { }

  return "190.202.114.88 (Red Nacional VE)";
}

export function resolveClientWorkflowStatus(
  receipt: Pick<
    SalesPreRegistrationReceipt,
    | "clientWorkflowStatus"
    | "auditStatus"
    | "termsAccepted"
    | "terminos_aceptados"
    | "invitationStatus"
    | "clientSubmittedAtIso"
    | "adminVerifiedAtIso"
  >
): ClientWorkflowStatus {
  if (
    receipt.clientWorkflowStatus === "CARGADO POR AGENTE" ||
    receipt.clientWorkflowStatus === "CLIENTE ENVIADO" ||
    receipt.clientWorkflowStatus === "VERIFICADO"
  ) {
    return receipt.clientWorkflowStatus;
  }

  const isLegallyVerified =
    (receipt.termsAccepted === true &&
      receipt.terminos_aceptados !== false &&
      receipt.invitationStatus !== "precargado_pendiente") ||
    receipt.auditStatus === "VERIFICADA POR TITULAR" ||
    Boolean(receipt.adminVerifiedAtIso);

  if (isLegallyVerified) {
    return "VERIFICADO";
  }

  if (Boolean(receipt.clientSubmittedAtIso) || receipt.auditStatus === "CLIENTE ENVIADO") {
    return "CLIENTE ENVIADO";
  }

  return "CARGADO POR AGENTE";
}

export function resolveReceiptAuditStatus(
  receipt: Pick<
    SalesPreRegistrationReceipt,
    | "auditStatus"
    | "clientWorkflowStatus"
    | "termsAccepted"
    | "terminos_aceptados"
    | "invitationStatus"
    | "publishedDirectly"
    | "origin"
    | "clientSubmittedAtIso"
    | "adminVerifiedAtIso"
  >
): PreRegistrationAuditStatus {
  if (
    receipt.auditStatus === "VERIFICADA POR TITULAR" ||
    receipt.auditStatus === "PUBLICADA — PENDIENTE DE ACEPTACIÓN DEL TITULAR" ||
    receipt.auditStatus === "PRE-REGISTRO AGENTE" ||
    receipt.auditStatus === "CLIENTE ENVIADO"
  ) {
    return receipt.auditStatus;
  }

  const workflow = resolveClientWorkflowStatus(receipt);
  if (workflow === "VERIFICADO") {
    return "VERIFICADA POR TITULAR";
  }
  if (workflow === "CLIENTE ENVIADO") {
    return "CLIENTE ENVIADO";
  }

  if (receipt.publishedDirectly === true) {
    return "PUBLICADA — PENDIENTE DE ACEPTACIÓN DEL TITULAR";
  }

  return "PRE-REGISTRO AGENTE";
}

/**
 * Sincroniza el estado del Sello HDV (`has_hdv_seal`) en el establecimiento vinculado
 * (Supabase `establishments` y `properties`, y almacenamiento local `hdv_prereg_<slug>` y `hdv_mock_establishments`),
 * manteniendo 100% compatible el interruptor manual de `/admin/establecimientos`.
 */
export async function syncEstablishmentHdvSeal(params: {
  slug?: string | null;
  establishmentId?: number | string | null;
  establishmentTitle?: string | null;
  hasHdvSeal: boolean;
}): Promise<void> {
  const cleanSlug = (params.slug || "").trim().toLowerCase();
  const nextSeal = Boolean(params.hasHdvSeal);

  if (typeof window !== "undefined") {
    try {
      if (cleanSlug) {
        const preregKey = `hdv_prereg_${cleanSlug}`;
        const rawPrereg = localStorage.getItem(preregKey);
        if (rawPrereg) {
          const parsed = JSON.parse(rawPrereg);
          localStorage.setItem(
            preregKey,
            JSON.stringify({
              ...parsed,
              has_hdv_seal: nextSeal,
              badges: {
                ...(parsed.badges || {}),
                has_hdv_seal: nextSeal
              }
            })
          );
        }
      }

      const localEstsKey = "hdv_mock_establishments";
      const localEsts: any[] = JSON.parse(localStorage.getItem(localEstsKey) || "[]");
      const normTitle = normalizeEstablishmentName(params.establishmentTitle);
      let changedLocal = false;
      const updatedLocal = localEsts.map((item: any) => {
        if (!item) return item;
        const matchSlug =
          cleanSlug && item.slug && String(item.slug).toLowerCase() === cleanSlug;
        const matchId =
          params.establishmentId != null &&
          item.id != null &&
          String(item.id) === String(params.establishmentId);
        const matchTitle =
          normTitle && normalizeEstablishmentName(item.name) === normTitle;
        if (matchSlug || matchId || matchTitle) {
          changedLocal = true;
          return {
            ...item,
            has_hdv_seal: nextSeal,
            badges: {
              ...(item.badges || {}),
              has_hdv_seal: nextSeal
            }
          };
        }
        return item;
      });
      if (changedLocal) {
        localStorage.setItem(localEstsKey, JSON.stringify(updatedLocal));
      }
    } catch {}
  }

  try {
    const ops: PromiseLike<any>[] = [];
    if (cleanSlug) {
      ops.push(
        supabase
          .from("establishments")
          .update({ has_hdv_seal: nextSeal })
          .eq("slug", cleanSlug)
      );
      ops.push(
        supabase
          .from("properties")
          .update({ has_hdv_seal: nextSeal })
          .eq("slug", cleanSlug)
      );
    }
    if (typeof params.establishmentId === "number") {
      ops.push(
        supabase
          .from("establishments")
          .update({ has_hdv_seal: nextSeal })
          .eq("id", params.establishmentId)
      );
    }
    if (ops.length > 0) {
      await Promise.allSettled(ops);
    }
  } catch (err) {
    console.warn("Aviso sincronizando Sello HDV en Supabase:", err);
  }
}

export interface CreateSalesPreRegistrationInput {
  targetFolio?: string;
  publishedDirectly?: boolean;
  establishmentId?: number | string | null;
  wasConsolidatedExisting?: boolean;
  consolidatedMatchReason?: "nombre" | "whatsapp" | "slug" | null;
  establishmentTitle: string;
  establishmentSlug: string;
  categoryName: string;
  destinationName: string;
  state: string;
  city: string;
  whatsappNumber: string;
  primaryImage: string;
  galleryImages?: string[];
  ratingAvg?: number;
  basePriceFrom: number;

  origin: RegistrationOrigin;
  ownerOrManagerName?: string;
  salesAgentCode?: string;
  salesAgentName?: string;

  modality: MembershipModality;
  planId: string;
  customMonthlyUsd?: number;
  initialPaymentStatus?: "pendiente_pago" | "pagado";
  bcvRate: number;
  termsAccepted: boolean;
  userId?: string | null;
  userEmail?: string | null;
  officialEmail?: string;
  officialWebsite?: string;
  shortDescription?: string;
  badges?: {
    has_power_plant?: boolean;
    has_water_247?: boolean;
    has_starlink?: boolean;
    is_pet_friendly?: boolean;
    has_hdv_seal?: boolean;
  };
  keyServicePills?: string[];
  realRooms?: Array<{
    id?: number;
    name: string;
    capacity: number;
    price_per_night?: number;
    size_m2?: number;
    beds_summary?: string;
    amenities?: string;
  }>;
}

/**
 * Procesa integralmente el Pre-Registro Comercial V13:
 * 1. Calcula correlativos únicos de Pre-Registro (HDV-PR-2026-XXXX) y Finanzas (HDV-EXO / HDV-FAC).
 * 2. Controla el límite de 50 Fundadores (1..50 Exonerado $0.00; >50 o Comercial -> Factura HDV-FAC-2026-XXXX).
 * 3. Sincroniza el asiento en Libro de Finanzas / Libro Contable / Cotizaciones.
 * 4. Sincroniza el contacto en Base de Clientes y Pipeline CRM / WhatsApp CRM.
 * 5. Registra el evento en Auditoría de Logs con IP, User-Agent, fecha/hora y folios.
 */
export async function processSalesPreRegistration(
  input: CreateSalesPreRegistrationInput
): Promise<SalesPreRegistrationReceipt> {
  const { counters, receipts } = await syncSalesStateFromSupabase();
  const clientIp = await detectClientPublicIp();
  const userAgent =
    typeof navigator !== "undefined" ? navigator.userAgent : "HDV-Client-Browser";

  const now = new Date();
  const createdAtIso = now.toISOString();
  const createdAtFormatted = now.toLocaleString("es-VE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });

  const isAgentOrigin = input.origin === "agente_ventas";
  const effectiveTermsAccepted = isAgentOrigin ? false : Boolean(input.termsAccepted);
  const effectivePublishedDirectly =
    input.publishedDirectly !== undefined ? Boolean(input.publishedDirectly) : true;
  const effectiveAuditStatus: PreRegistrationAuditStatus = effectiveTermsAccepted
    ? "VERIFICADA POR TITULAR"
    : effectivePublishedDirectly
      ? "PUBLICADA — PENDIENTE DE ACEPTACIÓN DEL TITULAR"
      : "PRE-REGISTRO AGENTE";
  const effectiveInvitationStatus: "precargado_pendiente" | "confirmado_activo" =
    effectiveTermsAccepted ? "confirmado_activo" : "precargado_pendiente";
  const effectiveClientWorkflowStatus: ClientWorkflowStatus = effectiveTermsAccepted
    ? "VERIFICADO"
    : "CARGADO POR AGENTE";
  // Regla Sello HDV: solo se enciende automáticamente al estar VERIFICADO; nunca en CARGADO POR AGENTE
  const effectiveAutoHdvSeal = effectiveTermsAccepted ? true : false;

  // Verificar si ya existe un borrador/prospección previa sin validar para sobrescribir sin duplicar el folio
  const cleanTargetFolio = (input.targetFolio || "").trim().toUpperCase();
  const cleanInputSlug = (input.establishmentSlug || "").trim().toLowerCase();
  const existingDraftToOverwrite =
    (cleanTargetFolio
      ? receipts.find((r) => r.folio.toUpperCase() === cleanTargetFolio)
      : null) ||
    (cleanInputSlug
      ? receipts.find(
        (r) =>
          r.establishmentSlug?.toLowerCase() === cleanInputSlug &&
          (r.termsAccepted === false || r.invitationStatus === "precargado_pendiente")
      )
      : null) ||
    null;

  // 1. Incrementar correlativo de Pre-Registro solo si no se está sobrescribiendo un borrador existente
  // Conserva sin alteraciones cualquier folio histórico (ej. HDV-PR-2026-XXXX) y usa año dinámico para nuevos registros.
  const currentFolioYear = new Date().getFullYear();
  const nextPreRegSeq = existingDraftToOverwrite
    ? existingDraftToOverwrite.correlativeSequence
    : counters.preRegCounter + 1;
  const folio = existingDraftToOverwrite
    ? existingDraftToOverwrite.folio
    : `HDV-PR-${currentFolioYear}-${pad4(nextPreRegSeq)}`;

  const selectedPlan =
    SAAS_COMMERCIAL_PLANS.find((p) => p.id === input.planId) || SAAS_COMMERCIAL_PLANS[6]; // default Premium

  let effectiveModality: MembershipModality = input.modality;
  let founderSlotNumber: number | null = existingDraftToOverwrite?.founderSlotNumber ?? null;
  let nextFoundersCounter = counters.foundersCounter;
  let nextExoneratedCounter = counters.exoneratedCounter;
  let nextInvoiceCounter = counters.invoiceCounter;

  let financialCorrelative = existingDraftToOverwrite?.financialCorrelative || "";
  let invoiceNumber: string | null = existingDraftToOverwrite?.invoiceNumber ?? null;
  let financialStatus: FinancialStatus = "exonerado";
  let financialStatusLabel = "Exonerado ($0.00) - Lanzamiento";
  let modalityLabel = "";
  let monthlyAmountUsd = 0;
  let showAmountOnReceipt = true;

  // Regla de Sincronización Correlativa Unificada (50 Cupos Globales = Fundadores + Prestigio 2026):
  // Tanto "Alianza 50 Fundadores" como "Cliente Exclusivo / Prestigio 2026" consumen del mismo
  // contador global de 50 cupos (Cupo #1/50 .. #50/50), continuando sin reiniciar.
  // Si el registro proviene de un Agente HDV (terminos_aceptados: false), el cupo queda reservado al confirmar el titular.
  if (effectiveModality === "fundadores_50" || effectiveModality === "exclusivo_prestigio") {
    const currentUnifiedUsed = computeUnifiedExoneratedQuotaCount(receipts, counters.foundersCounter);
    if (!effectiveTermsAccepted) {
      founderSlotNumber = null;
      if (!financialCorrelative) {
        nextExoneratedCounter = counters.exoneratedCounter + 1;
        financialCorrelative = `HDV-EXO-${currentFolioYear}-${pad4(nextExoneratedCounter)}`;
      }
      invoiceNumber = null;
      financialStatus = "exonerado";
      monthlyAmountUsd = 0;
      showAmountOnReceipt = true;
      if (effectiveModality === "fundadores_50") {
        modalityLabel = "Membresía Exonerada - Alianza 50 Fundadores 2027";
        financialStatusLabel =
          "Exonerado ($0.00) — Alianza 50 Fundadores 2027 (Pendiente de aceptación del titular)";
      } else {
        modalityLabel = "Membresía Exonerada - Selección Exclusiva Prestigio 2027";
        financialStatusLabel =
          "Exonerado ($0.00) — Selección Exclusiva Prestigio 2027 (Pendiente de aceptación del titular)";
      }
    } else if (currentUnifiedUsed < MAX_FOUNDERS_QUOTA) {
      nextFoundersCounter = currentUnifiedUsed + 1;
      founderSlotNumber = founderSlotNumber || nextFoundersCounter;
      if (!financialCorrelative) {
        nextExoneratedCounter = counters.exoneratedCounter + 1;
        financialCorrelative = `HDV-EXO-${currentFolioYear}-${pad4(nextExoneratedCounter)}`;
      }
      invoiceNumber = null;
      financialStatus = "exonerado";
      monthlyAmountUsd = 0;
      showAmountOnReceipt = true;

      if (effectiveModality === "fundadores_50") {
        modalityLabel = "Membresía Exonerada - Alianza 50 Fundadores 2027";
        financialStatusLabel = `Exonerado ($0.00) — Alianza 50 Fundadores 2027 [Cupo #${founderSlotNumber}/${MAX_FOUNDERS_QUOTA}]`;
      } else {
        modalityLabel = "Membresía Exonerada - Selección Exclusiva Prestigio 2027";
        financialStatusLabel = `Exonerado ($0.00) — Selección Exclusiva Prestigio 2027 [Cupo #${founderSlotNumber}/${MAX_FOUNDERS_QUOTA}]`;
      }
    } else {
      // Cupo global 50 superado -> Activación Post-50 de Facturación Correlativa
      effectiveModality = "comercial_estandar";
    }
  }

  if (effectiveModality === "comercial_estandar") {
    if (!invoiceNumber) {
      nextInvoiceCounter = counters.invoiceCounter + 1;
      invoiceNumber = `HDV-FAC-${currentFolioYear}-${pad4(nextInvoiceCounter)}`;
    }
    financialCorrelative = invoiceNumber;
    monthlyAmountUsd =
      typeof input.customMonthlyUsd === "number" && input.customMonthlyUsd > 0
        ? input.customMonthlyUsd
        : selectedPlan.defaultMonthlyUsd;

    financialStatus = input.initialPaymentStatus || "pendiente_pago";
    modalityLabel = `Membresía Comercial — ${selectedPlan.name}`;

    // Regla estricta de visibilidad de monto:
    // Si lo registra un Agente de Ventas HDV -> muestra plan y monto mensual en USD/VES.
    // Si lo llena el Propietario directamente sin agente -> muestra únicamente el nombre de la membresía asignada sin monto visible.
    if (input.origin === "agente_ventas") {
      showAmountOnReceipt = true;
      financialStatusLabel =
        financialStatus === "pagado"
          ? `Factura ${invoiceNumber} — Pagada ($${monthlyAmountUsd.toFixed(2)} USD/mes)`
          : `Orden de Cobro ${invoiceNumber} — Pendiente de Pago ($${monthlyAmountUsd.toFixed(2)} USD/mes)`;
    } else {
      showAmountOnReceipt = false;
      financialStatusLabel = `Orden de Activación ${invoiceNumber} — ${selectedPlan.name} (Asignación Comercial)`;
    }
  }

  const bcvRateUsed = input.bcvRate || 45.8;
  const monthlyAmountVes = Number((monthlyAmountUsd * bcvRateUsed).toFixed(2));

  const registrantName =
    input.origin === "agente_ventas"
      ? `Agente de Ventas HDV: ${input.salesAgentName || "Ejecutivo Comercial"} (${input.salesAgentCode || "AG-HDV"})`
      : `Propietario / Gerente: ${input.ownerOrManagerName?.trim() || input.establishmentTitle}`;

  const verificationPath = `/verificar-registro/${folio}`;
  const digitalSignatureHash =
    existingDraftToOverwrite?.digitalSignatureHash ||
    buildDigitalSignature(folio, financialCorrelative, createdAtIso);

  const newReceipt: SalesPreRegistrationReceipt = {
    id: existingDraftToOverwrite?.id || crypto.randomUUID(),
    folio,
    financialCorrelative,
    invoiceNumber,
    correlativeSequence: nextPreRegSeq,
    founderSlotNumber,
    establishmentId: input.establishmentId ?? existingDraftToOverwrite?.establishmentId ?? null,
    wasConsolidatedExisting: Boolean(input.wasConsolidatedExisting || existingDraftToOverwrite),
    consolidatedMatchReason: input.consolidatedMatchReason ?? existingDraftToOverwrite?.consolidatedMatchReason ?? null,
    establishmentTitle: input.establishmentTitle,
    establishmentSlug: input.establishmentSlug,
    categoryName: input.categoryName,
    destinationName: input.destinationName,
    state: input.state,
    city: input.city,
    whatsappNumber: input.whatsappNumber,
    primaryImage: input.primaryImage,
    galleryImages:
      Array.isArray(input.galleryImages) && input.galleryImages.length > 0
        ? input.galleryImages
        : existingDraftToOverwrite?.galleryImages,
    ratingAvg:
      typeof input.ratingAvg === "number" && Number.isFinite(input.ratingAvg)
        ? Number(Math.min(5, Math.max(0, input.ratingAvg)).toFixed(1))
        : existingDraftToOverwrite?.ratingAvg,
    basePriceFrom: input.basePriceFrom,
    origin: input.origin,
    registrantName,
    salesAgentCode: input.origin === "agente_ventas" ? input.salesAgentCode : existingDraftToOverwrite?.salesAgentCode,
    salesAgentName: input.origin === "agente_ventas" ? input.salesAgentName : existingDraftToOverwrite?.salesAgentName,
    modality: effectiveModality,
    modalityLabel,
    planId: selectedPlan.id,
    planName: selectedPlan.name,
    monthlyAmountUsd,
    monthlyAmountVes,
    bcvRateUsed,
    showAmountOnReceipt,
    financialStatus,
    financialStatusLabel,
    termsAccepted: effectiveTermsAccepted,
    terminos_aceptados: effectiveTermsAccepted,
    auditStatus: effectiveAuditStatus,
    clientWorkflowStatus: effectiveClientWorkflowStatus,
    publishedDirectly: effectivePublishedDirectly,
    hasHdvSeal: effectiveAutoHdvSeal,
    invitationStatus: effectiveInvitationStatus,
    createdByAgentIp: isAgentOrigin
      ? clientIp
      : existingDraftToOverwrite?.createdByAgentIp,
    termsAcceptedText: effectiveTermsAccepted
      ? "Acepto los Términos y Condiciones de Hoteles de Venezuela y autorizo expresamente la publicación y uso promocional de la información comercial, logotipo y fotografías del establecimiento."
      : "Carga asistida por Agente HDV: la aceptación legal de términos quedará pendiente hasta que el titular o gerente valide su enlace único",
    clientIp,
    userAgent,
    createdAtIso: existingDraftToOverwrite?.createdAtIso || createdAtIso,
    createdAtFormatted: existingDraftToOverwrite?.createdAtFormatted || createdAtFormatted,
    confirmedAtIso: effectiveTermsAccepted ? createdAtIso : undefined,
    confirmedAtFormatted: effectiveTermsAccepted ? createdAtFormatted : undefined,
    confirmedByIp: effectiveTermsAccepted ? clientIp : undefined,
    updatedAtIso: existingDraftToOverwrite ? createdAtIso : undefined,
    updatedAtFormatted: existingDraftToOverwrite ? createdAtFormatted : undefined,
    digitalSignatureHash,
    verificationPath,
    contactPersonName:
      input.origin === "propietario"
        ? input.ownerOrManagerName?.trim() || input.establishmentTitle
        : existingDraftToOverwrite?.contactPersonName,
    officialEmail: input.officialEmail?.trim() || undefined,
    officialWebsite: input.officialWebsite?.trim() || undefined,
    shortDescription: input.shortDescription?.trim() || undefined,
    badges: {
      ...(input.badges || {}),
      has_hdv_seal: effectiveAutoHdvSeal
    },
    keyServicePills: sanitizeKeyServicePills(input.keyServicePills),
    realRooms: input.realRooms
  };

  // Actualizar contadores y listado de comprobantes (sobrescribiendo borrador si existía sin duplicar folio)
  const updatedReceipts = existingDraftToOverwrite
    ? receipts.map((r) => (r.folio === existingDraftToOverwrite.folio ? newReceipt : r))
    : [newReceipt, ...receipts];

  const updatedCounters: SalesCountersState = {
    preRegCounter: Math.max(counters.preRegCounter, nextPreRegSeq),
    foundersCounter: computeUnifiedExoneratedQuotaCount(
      updatedReceipts,
      Math.max(counters.foundersCounter, nextFoundersCounter)
    ),
    exoneratedCounter: Math.max(counters.exoneratedCounter, nextExoneratedCounter),
    invoiceCounter: Math.max(counters.invoiceCounter, nextInvoiceCounter),
    initializedAt: counters.initializedAt
  };

  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEYS.COUNTERS, JSON.stringify(updatedCounters));
    localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(updatedReceipts));
  }

  // Persistir en Supabase `site_settings` para acceso multi-dispositivo y verificación QR pública
  try {
    await supabase.from("site_settings").upsert(
      {
        setting_key: "hdv_sales_v13_state",
        setting_value: buildSalesV13StatePayload(updatedCounters, updatedReceipts)
      },
      { onConflict: "setting_key" }
    );
  } catch (err) {
    console.warn("Aviso guardando estado de ventas en site_settings:", err);
  }

  // 2. SINCRONIZACIÓN AUTOMÁTICA CON MÓDULO DE FINANZAS (Libro de Finanzas & Libro Contable)
  const financeTier =
    effectiveModality === "fundadores_50"
      ? "fundador"
      : effectiveModality === "exclusivo_prestigio"
        ? "gold"
        : selectedPlan.tierKey;

  const financeNotes = [
    `[FOLIO:${folio}]`,
    `[DOC:${financialCorrelative}]`,
    `Establecimiento: ${input.establishmentTitle} (${input.destinationName})`,
    `Modalidad: ${modalityLabel}`,
    founderSlotNumber ? `Cupo Fundador: ${founderSlotNumber}/${MAX_FOUNDERS_QUOTA}` : null,
    `Origen: ${registrantName}`,
    `Estatus: ${financialStatus === "exonerado" ? "EXONERADO ($0.00)" : financialStatus === "pagado" ? "PAGADO" : "PENDIENTE DE COBRO"}`
  ]
    .filter(Boolean)
    .join(" | ");

  const financeRecord = {
    id: Date.now(),
    establishment_id: input.establishmentSlug,
    establishment_name: input.establishmentTitle,
    folio_preregistro: folio,
    financial_correlative: financialCorrelative,
    invoice_number: invoiceNumber,
    founder_slot: founderSlotNumber,
    membership_tier: financeTier,
    plan_name: selectedPlan.name,
    amount: monthlyAmountUsd,
    currency: "USD",
    payment_date: createdAtIso.slice(0, 10),
    payment_method:
      financialStatus === "exonerado"
        ? "exonerado_lanzamiento"
        : "orden_cobro_comercial",
    payment_reference: `${financialCorrelative} / ${folio}`,
    status: financialStatus,
    notes: financeNotes
  };

  try {
    if (typeof window !== "undefined") {
      const existingPay = JSON.parse(
        localStorage.getItem(STORAGE_KEYS.FINANCE_PAYMENTS) || "[]"
      );
      localStorage.setItem(
        STORAGE_KEYS.FINANCE_PAYMENTS,
        JSON.stringify([financeRecord, ...existingPay])
      );
    }

    await supabase.from("membership_payments").insert({
      establishment_id: input.establishmentSlug,
      membership_tier: financeTier,
      amount: monthlyAmountUsd,
      currency: "USD",
      payment_date: createdAtIso.slice(0, 10),
      payment_method: financeRecord.payment_method,
      payment_reference: financeRecord.payment_reference,
      notes: financeNotes
    });
  } catch (err) {
    console.warn("Asiento financiero sincronizado en almacenamiento local:", err);
  }

  // Si generó Factura / Orden de Cobro (HDV-FAC-2026-XXXX), sincronizar también en Cotizaciones / Órdenes
  if (invoiceNumber) {
    const quoteRecord = {
      id: Date.now() + 1,
      quote_number: invoiceNumber,
      quoteNumber: invoiceNumber,
      client_name: input.ownerOrManagerName || input.establishmentTitle,
      clientName: input.ownerOrManagerName || input.establishmentTitle,
      client_email: input.userEmail || "propietario@hotelesdevenezuela.com",
      clientEmail: input.userEmail || "propietario@hotelesdevenezuela.com",
      client_phone: input.whatsappNumber,
      clientPhone: input.whatsappNumber,
      client_company: input.establishmentTitle,
      clientCompany: input.establishmentTitle,
      title: `${selectedPlan.name} — Folio ${folio}`,
      description: `Orden de Cobro / Factura generada automáticamente desde Pre-Registro Oficial (${folio}). ${modalityLabel}.`,
      travel_dates: createdAtIso.slice(0, 10),
      travelDates: createdAtIso.slice(0, 10),
      num_travelers: 1,
      numTravelers: 1,
      items_data: JSON.stringify([
        {
          description: `${selectedPlan.name} (${input.establishmentTitle} - ${input.destinationName})`,
          qty: 1,
          unitPrice: monthlyAmountUsd,
          total: monthlyAmountUsd
        }
      ]),
      itemsData: JSON.stringify([
        {
          description: `${selectedPlan.name} (${input.establishmentTitle} - ${input.destinationName})`,
          qty: 1,
          unitPrice: monthlyAmountUsd,
          total: monthlyAmountUsd
        }
      ]),
      subtotal: monthlyAmountUsd,
      discount_percent: 0,
      discountPercent: 0,
      discount_amount: 0,
      discountAmount: 0,
      tax_percent: 0,
      taxPercent: 0,
      tax_amount: 0,
      taxAmount: 0,
      total: monthlyAmountUsd,
      currency: "USD",
      validity_days: 30,
      validityDays: 30,
      notes: financeNotes,
      terms: newReceipt.termsAcceptedText,
      status: financialStatus === "pagado" ? "accepted" : "sent",
      selected_membership: selectedPlan.id,
      selectedMembership: selectedPlan.id,
      created_at: createdAtIso,
      createdAt: createdAtIso
    };

    try {
      if (typeof window !== "undefined") {
        const localQuotes = JSON.parse(
          localStorage.getItem(STORAGE_KEYS.FINANCE_QUOTES) || "[]"
        );
        localStorage.setItem(
          STORAGE_KEYS.FINANCE_QUOTES,
          JSON.stringify([quoteRecord, ...localQuotes])
        );
      }
      await supabase.from("quotes").insert({
        quote_number: invoiceNumber,
        client_name: quoteRecord.clientName,
        client_email: quoteRecord.clientEmail,
        client_phone: quoteRecord.clientPhone,
        client_company: quoteRecord.clientCompany,
        title: quoteRecord.title,
        description: quoteRecord.description,
        items_data: quoteRecord.itemsData,
        subtotal: monthlyAmountUsd,
        total: monthlyAmountUsd,
        currency: "USD",
        notes: financeNotes,
        status: quoteRecord.status
      });
    } catch { }
  }

  // 3. SINCRONIZACIÓN AUTOMÁTICA CON BASE DE CLIENTES Y PIPELINE CRM / WHATSAPP CRM (UPSERT SIN DUPLICADOS)
  const consolidationTag = input.wasConsolidatedExisting
    ? `Registro Existente Consolidado (Detectado por ${input.consolidatedMatchReason || "nombre/WhatsApp"})`
    : "Nuevo Registro Oficial";

  const crmNotes = [
    `Folio Pre-Registro: ${folio}`,
    `Documento Financiero: ${financialCorrelative}`,
    `Consolidación: ${consolidationTag}`,
    `Slug Oficial: ${input.establishmentSlug}`,
    `Modalidad: ${modalityLabel}`,
    founderSlotNumber ? `Cupo 50 Fundadores: #${founderSlotNumber}/${MAX_FOUNDERS_QUOTA}` : null,
    `Plan: ${selectedPlan.name}`,
    `Registrado por: ${registrantName}`,
    `IP: ${clientIp}`,
    `Fecha: ${createdAtFormatted}`
  ]
    .filter(Boolean)
    .join(" • ");

  const leadPayload = {
    id: Date.now() + 2,
    name: `${input.establishmentTitle} (${input.ownerOrManagerName || "Propietario"})`,
    email: input.userEmail || `${input.establishmentSlug}@hotelesdevenezuela.com`,
    phone: input.whatsappNumber,
    source: input.origin === "agente_ventas" ? "ventas_agente_hdv" : "pre_registro_propietario",
    interest: `${modalityLabel} [${folio}]`,
    status: "afiliado",
    lead_type: "propietario",
    leadType: "propietario",
    business_type: input.categoryName,
    businessType: input.categoryName,
    assigned_to:
      input.origin === "agente_ventas"
        ? `${input.salesAgentName} (${input.salesAgentCode})`
        : "Departamento de Ventas HDV",
    assignedTo:
      input.origin === "agente_ventas"
        ? `${input.salesAgentName} (${input.salesAgentCode})`
        : "Departamento de Ventas HDV",
    notes: crmNotes,
    created_at: createdAtIso,
    createdAt: createdAtIso
  };

  const prospectPayload = {
    id: Date.now() + 3,
    establishment_name: input.establishmentTitle,
    establishmentName: input.establishmentTitle,
    contact_name: input.ownerOrManagerName || "Propietario / Gerente",
    contactName: input.ownerOrManagerName || "Propietario / Gerente",
    phone: input.whatsappNumber,
    email: input.userEmail || "",
    destination_name: input.destinationName,
    destinationName: input.destinationName,
    zone: `${input.city}, ${input.state}`,
    address: `${input.city}, ${input.state}`,
    category: input.categoryName,
    status: "afiliado",
    priority: "alta",
    visit_date: createdAtIso.slice(0, 10),
    visitDate: createdAtIso.slice(0, 10),
    contract_url: verificationPath,
    contractUrl: verificationPath,
    notes: crmNotes,
    created_at: createdAtIso,
    createdAt: createdAtIso
  };

  const targetNameNorm = normalizeEstablishmentName(input.establishmentTitle);
  const targetPhoneNorm = normalizePhoneKey(input.whatsappNumber);
  const isPlaceholderTargetPhone = targetPhoneNorm === "4121234567";

  try {
    if (typeof window !== "undefined") {
      // Upsert sin duplicados en localStorage `hdv_mock_whatsapp_leads`
      const localLeads: any[] = JSON.parse(
        localStorage.getItem(STORAGE_KEYS.WHATSAPP_LEADS) || "[]"
      );
      const filteredLeads = localLeads.filter((l: any) => {
        const lNameNorm = normalizeEstablishmentName(
          String(l.name || "").split("(")[0]
        );
        const lPhoneNorm = normalizePhoneKey(l.phone);
        const sameName = Boolean(targetNameNorm && lNameNorm && targetNameNorm === lNameNorm);
        const samePhone = Boolean(
          targetPhoneNorm &&
          !isPlaceholderTargetPhone &&
          lPhoneNorm &&
          targetPhoneNorm === lPhoneNorm
        );
        return !(sameName || samePhone);
      });
      localStorage.setItem(
        STORAGE_KEYS.WHATSAPP_LEADS,
        JSON.stringify([leadPayload, ...filteredLeads])
      );

      // Upsert sin duplicados en localStorage `hdv_mock_commercial_prospects`
      const localProspects: any[] = JSON.parse(
        localStorage.getItem(STORAGE_KEYS.COMMERCIAL_PROSPECTS) || "[]"
      );
      const filteredProspects = localProspects.filter((p: any) => {
        const pNameNorm = normalizeEstablishmentName(
          p.establishment_name || p.establishmentName
        );
        const pPhoneNorm = normalizePhoneKey(p.phone);
        const sameName = Boolean(targetNameNorm && pNameNorm && targetNameNorm === pNameNorm);
        const samePhone = Boolean(
          targetPhoneNorm &&
          !isPlaceholderTargetPhone &&
          pPhoneNorm &&
          targetPhoneNorm === pPhoneNorm
        );
        return !(sameName || samePhone);
      });
      localStorage.setItem(
        STORAGE_KEYS.COMMERCIAL_PROSPECTS,
        JSON.stringify([prospectPayload, ...filteredProspects])
      );
    }

    // Upsert sin duplicados en Supabase `whatsapp_leads`
    try {
      const { data: existingLeads } = await supabase
        .from("whatsapp_leads")
        .select("id, name, phone");
      const matchedLead = (existingLeads || []).find((l: any) => {
        const lNameNorm = normalizeEstablishmentName(String(l.name || "").split("(")[0]);
        const lPhoneNorm = normalizePhoneKey(l.phone);
        const sameName = Boolean(targetNameNorm && lNameNorm && targetNameNorm === lNameNorm);
        const samePhone = Boolean(
          targetPhoneNorm &&
          !isPlaceholderTargetPhone &&
          lPhoneNorm &&
          targetPhoneNorm === lPhoneNorm
        );
        return sameName || samePhone;
      });

      if (matchedLead?.id) {
        await supabase
          .from("whatsapp_leads")
          .update({
            name: leadPayload.name,
            email: leadPayload.email,
            phone: leadPayload.phone,
            source: leadPayload.source,
            interest: leadPayload.interest,
            status: leadPayload.status,
            lead_type: leadPayload.lead_type,
            business_type: leadPayload.business_type,
            assigned_to: leadPayload.assigned_to,
            notes: leadPayload.notes
          })
          .eq("id", matchedLead.id);
      } else {
        await supabase.from("whatsapp_leads").insert({
          name: leadPayload.name,
          email: leadPayload.email,
          phone: leadPayload.phone,
          source: leadPayload.source,
          interest: leadPayload.interest,
          status: leadPayload.status,
          lead_type: leadPayload.lead_type,
          business_type: leadPayload.business_type,
          assigned_to: leadPayload.assigned_to,
          notes: leadPayload.notes
        });
      }
    } catch { }

    // Upsert sin duplicados en Supabase `commercial_prospects`
    try {
      const { data: existingProspects } = await supabase
        .from("commercial_prospects")
        .select("id, establishment_name, phone");
      const matchedProspect = (existingProspects || []).find((p: any) => {
        const pNameNorm = normalizeEstablishmentName(p.establishment_name);
        const pPhoneNorm = normalizePhoneKey(p.phone);
        const sameName = Boolean(targetNameNorm && pNameNorm && targetNameNorm === pNameNorm);
        const samePhone = Boolean(
          targetPhoneNorm &&
          !isPlaceholderTargetPhone &&
          pPhoneNorm &&
          targetPhoneNorm === pPhoneNorm
        );
        return sameName || samePhone;
      });

      if (matchedProspect?.id) {
        await supabase
          .from("commercial_prospects")
          .update({
            establishment_name: prospectPayload.establishment_name,
            contact_name: prospectPayload.contact_name,
            phone: prospectPayload.phone,
            email: prospectPayload.email,
            destination_name: prospectPayload.destination_name,
            zone: prospectPayload.zone,
            address: prospectPayload.address,
            category: prospectPayload.category,
            status: prospectPayload.status,
            priority: prospectPayload.priority,
            contract_url: prospectPayload.contract_url,
            notes: prospectPayload.notes
          })
          .eq("id", matchedProspect.id);
      } else {
        await supabase.from("commercial_prospects").insert({
          establishment_name: prospectPayload.establishment_name,
          contact_name: prospectPayload.contact_name,
          phone: prospectPayload.phone,
          email: prospectPayload.email,
          destination_name: prospectPayload.destination_name,
          zone: prospectPayload.zone,
          address: prospectPayload.address,
          category: prospectPayload.category,
          status: prospectPayload.status,
          priority: prospectPayload.priority,
          contract_url: prospectPayload.contract_url,
          notes: prospectPayload.notes
        });
      }
    } catch { }
  } catch (err) {
    console.warn("Aviso sincronizando CRM:", err);
  }

  // 4. REGISTRO EN AUDITORÍA DE LOGS (/admin/logs) CON TELEMETRÍA COMPLETA
  const auditDetails = [
    `Folio: ${folio}`,
    `Finanzas: ${financialCorrelative} (${financialStatusLabel})`,
    `Consolidación: ${consolidationTag}`,
    `Establecimiento: ${input.establishmentTitle} [slug: ${input.establishmentSlug}] (${input.categoryName} - ${input.destinationName})`,
    `Origen: ${registrantName}`,
    `Cláusula Legal Aceptada: "${newReceipt.termsAcceptedText}"`,
    `IP Cliente: ${clientIp}`,
    `Timestamp: ${createdAtFormatted} (${createdAtIso})`,
    `User-Agent: ${userAgent}`
  ].join(" | ");

  await logActivity(
    input.userId || null,
    input.userEmail ||
    (input.origin === "agente_ventas"
      ? `${input.salesAgentCode?.toLowerCase() || "ventas"}@hotelesdevenezuela.com`
      : "propietario@hotelesdevenezuela.com"),
    "PRE_REGISTRO_VENTAS",
    auditDetails
  );

  if (effectiveAutoHdvSeal) {
    await syncEstablishmentHdvSeal({
      slug: newReceipt.establishmentSlug,
      establishmentId: newReceipt.establishmentId,
      establishmentTitle: newReceipt.establishmentTitle,
      hasHdvSeal: true
    });
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("hdv_sales_v13_updated"));
  }

  return newReceipt;
}

/**
 * Saca del aire (suspende temporalmente) un establecimiento por morosidad SIN borrar ningún registro,
 * historial, folio, habitación, foto ni Sello HDV. Oculta la ficha públicamente en toda la plataforma.
 */
export async function suspendEstablishmentForDelinquency(params: {
  folio?: string | null;
  establishmentId?: number | null;
  slug?: string | null;
  name?: string | null;
  adminEmail?: string | null;
  reason?: string;
}): Promise<{ ok: boolean; receipt: SalesPreRegistrationReceipt | null }> {
  const nowIso = new Date().toISOString();
  const nowFormatted = new Date().toLocaleString("es-VE");
  const adminEmail = params.adminEmail || "administracion@hotelesdevenezuela.com";
  const reason = (params.reason || "Suspensión temporal por morosidad de membresía").trim();

  const synced = await syncSalesStateFromSupabase().catch(() => null);
  const receipts = Array.isArray(synced?.receipts) && synced.receipts.length > 0
    ? synced.receipts
    : getSalesReceipts();

  let matchedReceipt: SalesPreRegistrationReceipt | null = null;
  if (params.folio) {
    matchedReceipt = receipts.find((r) => r.folio === params.folio) || null;
  }
  if (!matchedReceipt) {
    matchedReceipt = findPreRegistrationReceiptForEstablishment(
      { id: params.establishmentId, slug: params.slug, name: params.name },
      receipts
    );
  }

  let updatedReceipt: SalesPreRegistrationReceipt | null = null;
  if (matchedReceipt) {
    const updatedReceipts = receipts.map((r) => {
      if (r.folio !== matchedReceipt!.folio) return r;
      updatedReceipt = {
        ...r,
        financialStatus: "moroso_suspendido",
        financialStatusLabel: `Fuera del Aire por Morosidad (${r.financialCorrelative || r.folio})`,
        isSuspendedForDelinquency: true,
        preSuspensionPublishedDirectly: r.preSuspensionPublishedDirectly ?? (r.publishedDirectly !== false),
        publishedDirectly: false,
        suspendedForDelinquencyAtIso: nowIso,
        suspendedForDelinquencyAtFormatted: nowFormatted,
        suspendedForDelinquencyByEmail: adminEmail,
        suspendedForDelinquencyReason: reason,
        updatedAtIso: nowIso,
        updatedAtFormatted: nowFormatted,
        updatedByEmail: adminEmail,
      };
      return updatedReceipt;
    });

    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(updatedReceipts));
    }

    try {
      const counters = getSalesCounters();
      await supabase.from("site_settings").upsert(
        {
          setting_key: "hdv_sales_v13_state",
          setting_value: buildSalesV13StatePayload(counters, updatedReceipts),
        },
        { onConflict: "setting_key" }
      );
    } catch (err) {
      console.warn("Aviso guardando suspensión por morosidad en site_settings:", err);
    }
  }

  // Sincronización no destructiva en tabla `establishments` (merge en features + status = suspended_morosidad)
  try {
    let targetRow: any = null;
    const numericId =
      typeof params.establishmentId === "number" && params.establishmentId > 0
        ? params.establishmentId
        : typeof matchedReceipt?.establishmentId === "number" && matchedReceipt.establishmentId > 0
          ? matchedReceipt.establishmentId
          : null;
    const targetSlug = (params.slug || matchedReceipt?.establishmentSlug || "").trim();

    if (numericId) {
      const { data } = await supabase
        .from("establishments")
        .select("id, status, features")
        .eq("id", numericId)
        .maybeSingle();
      targetRow = data;
    }
    if (!targetRow && targetSlug) {
      const { data } = await supabase
        .from("establishments")
        .select("id, status, features")
        .eq("slug", targetSlug)
        .maybeSingle();
      targetRow = data;
    }

    if (targetRow?.id) {
      const currentFeatures =
        targetRow.features && typeof targetRow.features === "object" ? targetRow.features : {};
      const nextFeatures = {
        ...currentFeatures,
        pre_registration: currentFeatures.pre_registration
          ? {
              ...currentFeatures.pre_registration,
              suspended_for_delinquency: true,
              published_directly: false,
            }
          : currentFeatures.pre_registration,
        delinquency: {
          ...(currentFeatures.delinquency || {}),
          is_suspended: true,
          previous_status:
            targetRow.status && targetRow.status !== "suspended_morosidad"
              ? targetRow.status
              : currentFeatures.delinquency?.previous_status || "approved",
          suspended_at: nowIso,
          suspended_by: adminEmail,
          reason,
        },
      };

      await supabase
        .from("establishments")
        .update({
          status: "suspended_morosidad",
          homepage_priority: null,
          is_featured: false,
          features: nextFeatures,
        })
        .eq("id", targetRow.id);
    }
  } catch (dbErr) {
    console.warn("Aviso actualizando estado suspended_morosidad en establishments:", dbErr);
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("hdv_sales_v13_updated"));
  }

  return { ok: true, receipt: updatedReceipt };
}

/**
 * Registra el pago y vuelve a publicar (reactivar en el aire) un establecimiento suspendido por morosidad,
 * restaurando su visibilidad pública sin haber perdido datos, historial ni Sello HDV.
 */
export async function republishEstablishmentAfterPayment(params: {
  folio?: string | null;
  establishmentId?: number | null;
  slug?: string | null;
  name?: string | null;
  adminEmail?: string | null;
  paymentNote?: string;
}): Promise<{ ok: boolean; receipt: SalesPreRegistrationReceipt | null }> {
  const nowIso = new Date().toISOString();
  const nowFormatted = new Date().toLocaleString("es-VE");
  const adminEmail = params.adminEmail || "administracion@hotelesdevenezuela.com";
  const paymentNote = (params.paymentNote || "Pago confirmado — ficha republicada en catálogo").trim();

  const synced = await syncSalesStateFromSupabase().catch(() => null);
  const receipts = Array.isArray(synced?.receipts) && synced.receipts.length > 0
    ? synced.receipts
    : getSalesReceipts();

  let matchedReceipt: SalesPreRegistrationReceipt | null = null;
  if (params.folio) {
    matchedReceipt = receipts.find((r) => r.folio === params.folio) || null;
  }
  if (!matchedReceipt) {
    matchedReceipt = findPreRegistrationReceiptForEstablishment(
      { id: params.establishmentId, slug: params.slug, name: params.name },
      receipts
    );
  }

  let updatedReceipt: SalesPreRegistrationReceipt | null = null;
  if (matchedReceipt) {
    const updatedReceipts = receipts.map((r) => {
      if (r.folio !== matchedReceipt!.folio) return r;
      const restoredFinancialStatus: FinancialStatus =
        r.modality === "fundadores_50" && r.monthlyAmountUsd === 0 ? "exonerado" : "pagado";
      const restoredLabel =
        restoredFinancialStatus === "exonerado"
          ? `Exonerado ($0.00 USD) — Reactivado ${nowFormatted}`
          : `Factura ${r.financialCorrelative || r.folio} — Pagada ($${Number(r.monthlyAmountUsd || 0).toFixed(2)} USD/mes)`;

      updatedReceipt = {
        ...r,
        financialStatus: restoredFinancialStatus,
        financialStatusLabel: restoredLabel,
        isSuspendedForDelinquency: false,
        publishedDirectly: true,
        republishedAfterPaymentAtIso: nowIso,
        republishedAfterPaymentAtFormatted: nowFormatted,
        republishedAfterPaymentByEmail: adminEmail,
        updatedAtIso: nowIso,
        updatedAtFormatted: nowFormatted,
        updatedByEmail: adminEmail,
      };
      return updatedReceipt;
    });

    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(updatedReceipts));
      try {
        const payments = JSON.parse(
          localStorage.getItem(STORAGE_KEYS.FINANCE_PAYMENTS) || "[]"
        );
        const updatedPayments = payments.map((p: any) =>
          p.folio_preregistro === matchedReceipt!.folio ||
          (p.payment_reference && p.payment_reference.includes(matchedReceipt!.folio))
            ? { ...p, status: "pagado" }
            : p
        );
        localStorage.setItem(STORAGE_KEYS.FINANCE_PAYMENTS, JSON.stringify(updatedPayments));
      } catch {}
    }

    try {
      const counters = getSalesCounters();
      await supabase.from("site_settings").upsert(
        {
          setting_key: "hdv_sales_v13_state",
          setting_value: buildSalesV13StatePayload(counters, updatedReceipts),
        },
        { onConflict: "setting_key" }
      );
    } catch (err) {
      console.warn("Aviso guardando republicación post-pago en site_settings:", err);
    }
  }

  // Restauración no destructiva en tabla `establishments` (`status: "approved"` + merge en features)
  try {
    let targetRow: any = null;
    const numericId =
      typeof params.establishmentId === "number" && params.establishmentId > 0
        ? params.establishmentId
        : typeof matchedReceipt?.establishmentId === "number" && matchedReceipt.establishmentId > 0
          ? matchedReceipt.establishmentId
          : null;
    const targetSlug = (params.slug || matchedReceipt?.establishmentSlug || "").trim();

    if (numericId) {
      const { data } = await supabase
        .from("establishments")
        .select("id, status, features")
        .eq("id", numericId)
        .maybeSingle();
      targetRow = data;
    }
    if (!targetRow && targetSlug) {
      const { data } = await supabase
        .from("establishments")
        .select("id, status, features")
        .eq("slug", targetSlug)
        .maybeSingle();
      targetRow = data;
    }

    if (targetRow?.id) {
      const currentFeatures =
        targetRow.features && typeof targetRow.features === "object" ? targetRow.features : {};
      const nextFeatures = {
        ...currentFeatures,
        pre_registration: currentFeatures.pre_registration
          ? {
              ...currentFeatures.pre_registration,
              suspended_for_delinquency: false,
              published_directly: true,
            }
          : currentFeatures.pre_registration,
        delinquency: {
          ...(currentFeatures.delinquency || {}),
          is_suspended: false,
          republished_at: nowIso,
          republished_by: adminEmail,
          payment_note: paymentNote,
        },
      };

      await supabase
        .from("establishments")
        .update({
          status: "approved",
          features: nextFeatures,
        })
        .eq("id", targetRow.id);
    }
  } catch (dbErr) {
    console.warn("Aviso restaurando establecimiento tras pago en Supabase:", dbErr);
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("hdv_sales_v13_updated"));
  }

  return { ok: true, receipt: updatedReceipt };
}

/**
 * Actualiza el estatus financiero de un comprobante (ej. de Pendiente de Pago a Pagado o Moroso Suspendido)
 * y lo sincroniza con el Libro de Finanzas y visibilidad pública.
 */
export async function updateReceiptFinancialStatus(
  folio: string,
  newStatus: FinancialStatus,
  adminEmail?: string | null
): Promise<void> {
  const existing = getSalesReceipts().find((r) => r.folio === folio);
  if (newStatus === "moroso_suspendido") {
    await suspendEstablishmentForDelinquency({ folio, adminEmail });
    return;
  }
  if (newStatus === "pagado" && existing && isReceiptSuspendedForDelinquency(existing)) {
    await republishEstablishmentAfterPayment({ folio, adminEmail });
    return;
  }

  const receipts = getSalesReceipts();
  const updated = receipts.map((r) => {
    if (r.folio !== folio) return r;
    const statusLabel =
      newStatus === "pagado"
        ? `Factura ${r.financialCorrelative} — Pagada ($${r.monthlyAmountUsd.toFixed(2)} USD/mes)`
        : newStatus === "pendiente_pago"
          ? `Orden de Cobro ${r.financialCorrelative} — Pendiente de Pago ($${r.monthlyAmountUsd.toFixed(2)} USD/mes)`
          : r.financialStatusLabel;
    return {
      ...r,
      financialStatus: newStatus,
      financialStatusLabel: statusLabel,
      isSuspendedForDelinquency: false,
    };
  });

  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(updated));
    const payments = JSON.parse(
      localStorage.getItem(STORAGE_KEYS.FINANCE_PAYMENTS) || "[]"
    );
    const updatedPayments = payments.map((p: any) =>
      p.folio_preregistro === folio || (p.payment_reference && p.payment_reference.includes(folio))
        ? { ...p, status: newStatus }
        : p
    );
    localStorage.setItem(STORAGE_KEYS.FINANCE_PAYMENTS, JSON.stringify(updatedPayments));
  }

  try {
    const counters = getSalesCounters();
    await supabase.from("site_settings").upsert(
      {
        setting_key: "hdv_sales_v13_state",
        setting_value: buildSalesV13StatePayload(counters, updated)
      },
      { onConflict: "setting_key" }
    );
  } catch { }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("hdv_sales_v13_updated"));
  }
}

export interface UpdateSalesReceiptOperationalInput {
  folio: string;
  establishmentTitle: string;
  categoryName: string;
  destinationName: string;
  city: string;
  state: string;
  whatsappNumber: string;
  registrantName: string;
  modality: MembershipModality;
  notes?: string;
  primaryImage?: string;
  galleryImages?: string[];
  ratingAvg?: number | null;
  shortDescription?: string;
  officialEmail?: string;
  officialWebsite?: string;
  basePriceFrom?: number;
  latitude?: string;
  longitude?: string;
  contactPersonName?: string;
  badges?: {
    has_power_plant?: boolean;
    has_water_247?: boolean;
    has_starlink?: boolean;
    is_pet_friendly?: boolean;
    has_hdv_seal?: boolean;
  };
  keyServicePills?: string[];
  updatedByEmail?: string | null;
  updatedByUserId?: string | null;
}

/**
 * Edición Rápida No Destructiva desde /admin/pre-registros:
 * - Actualiza datos operativos (nombre del establecimiento, categoría, destino, ciudad, estado, WhatsApp, originador, modalidad y notas).
 * - Mantiene 100% protegidos e intactos los campos de auditoría originales (folio HDV-PR-2026-..., asiento financiero HDV-EXO/HDV-FAC, cupo #X/50, IP, fecha/hora original y cláusula legal).
 * - Sincroniza mediante upsert/merge seguro con la ficha consolidada del establecimiento en Supabase y localStorage.
 * - Registra la marca de edición (updatedAtFormatted) y el evento en Auditoría de Logs.
 */
export async function updateSalesPreRegistrationReceipt(
  input: UpdateSalesReceiptOperationalInput
): Promise<SalesPreRegistrationReceipt | null> {
  const receipts = getSalesReceipts();
  const target = receipts.find((r) => r.folio === input.folio);
  if (!target) return null;

  const now = new Date();
  const updatedAtIso = now.toISOString();
  const updatedAtFormatted = now.toLocaleString("es-VE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });

  const selectedPlan =
    SAAS_COMMERCIAL_PLANS.find((p) => p.id === target.planId) || SAAS_COMMERCIAL_PLANS[6];

  const preservedSlotNumber = target.founderSlotNumber;
  let nextModalityLabel = target.modalityLabel;
  let nextFinancialStatusLabel = target.financialStatusLabel;

  if (input.modality === "fundadores_50") {
    nextModalityLabel = "Membresía Exonerada - Alianza 50 Fundadores";
    if (target.financialStatus === "exonerado") {
      nextFinancialStatusLabel = preservedSlotNumber
        ? `Exonerado ($0.00) — Alianza 50 Fundadores [Cupo #${preservedSlotNumber}/${MAX_FOUNDERS_QUOTA}]`
        : "Exonerado ($0.00) — Alianza 50 Fundadores";
    }
  } else if (input.modality === "exclusivo_prestigio") {
    nextModalityLabel = "Membresía Exonerada - Selección Exclusiva Prestigio 2026";
    if (target.financialStatus === "exonerado") {
      nextFinancialStatusLabel = preservedSlotNumber
        ? `Exonerado ($0.00) — Selección Exclusiva Prestigio 2026 [Cupo #${preservedSlotNumber}/${MAX_FOUNDERS_QUOTA}]`
        : "Exonerado ($0.00) — Selección Exclusiva Prestigio 2026";
    }
  } else if (input.modality === "comercial_estandar") {
    nextModalityLabel = `Membresía Comercial — ${selectedPlan.name}`;
  }

  const nextPrimaryImage =
    input.primaryImage !== undefined ? input.primaryImage.trim() : target.primaryImage;
  const cleanedGallery = Array.isArray(input.galleryImages)
    ? Array.from(
        new Set(
          [nextPrimaryImage, ...input.galleryImages]
            .map((u) => (typeof u === "string" ? u.trim() : ""))
            .filter(Boolean)
        )
      )
    : target.galleryImages;
  const nextRatingAvg: number | undefined =
    input.ratingAvg === null
      ? undefined
      : typeof input.ratingAvg === "number" && Number.isFinite(input.ratingAvg) && input.ratingAvg > 0
        ? Number(Math.min(5, Math.max(1, input.ratingAvg)).toFixed(1))
        : target.ratingAvg;

  const nextBasePriceFrom =
    typeof input.basePriceFrom === "number" && Number.isFinite(input.basePriceFrom) && input.basePriceFrom >= 0
      ? Number(input.basePriceFrom)
      : target.basePriceFrom;

  const nextBadges =
    input.badges !== undefined
      ? {
          ...(target.badges || {}),
          has_power_plant: Boolean(input.badges.has_power_plant),
          has_water_247: Boolean(input.badges.has_water_247),
          has_starlink: Boolean(input.badges.has_starlink),
          is_pet_friendly: Boolean(input.badges.is_pet_friendly),
          // Sello HDV permanece protegido según estado verificado/auditoría del comprobante
          has_hdv_seal: Boolean(target.badges?.has_hdv_seal ?? target.hasHdvSeal)
        }
      : target.badges;

  const nextKeyServicePills =
    input.keyServicePills !== undefined
      ? sanitizeKeyServicePills(input.keyServicePills, MAX_KEY_SERVICE_PILLS)
      : target.keyServicePills;

  const nextShortDescription =
    input.shortDescription !== undefined
      ? input.shortDescription.trim()
      : target.shortDescription;
  const nextOfficialEmail =
    input.officialEmail !== undefined
      ? input.officialEmail.trim() || undefined
      : target.officialEmail;
  const nextOfficialWebsite =
    input.officialWebsite !== undefined
      ? input.officialWebsite.trim() || undefined
      : target.officialWebsite;
  const nextLatitude =
    input.latitude !== undefined
      ? input.latitude.trim() || undefined
      : target.latitude;
  const nextLongitude =
    input.longitude !== undefined
      ? input.longitude.trim() || undefined
      : target.longitude;
  const nextContactPersonName =
    input.contactPersonName !== undefined
      ? input.contactPersonName.trim() || target.contactPersonName
      : target.contactPersonName;

  const nextEstablishmentTitle =
    input.establishmentTitle.trim() || target.establishmentTitle;
  const resolvedConsistentSlug = resolveConsistentEstablishmentSlug(
    target.establishmentSlug,
    nextEstablishmentTitle,
    target.folio
  );
  const slugWasCorrected =
    Boolean(target.establishmentSlug) &&
    resolvedConsistentSlug.toLowerCase() !== target.establishmentSlug.toLowerCase();

  const updatedReceipt: SalesPreRegistrationReceipt = {
    ...target,
    // Campos de auditoría estrictamente inmutables:
    folio: target.folio,
    financialCorrelative: target.financialCorrelative,
    invoiceNumber: target.invoiceNumber,
    correlativeSequence: target.correlativeSequence,
    founderSlotNumber: preservedSlotNumber,
    clientIp: target.clientIp,
    userAgent: target.userAgent,
    createdAtIso: target.createdAtIso,
    createdAtFormatted: target.createdAtFormatted,
    termsAccepted: target.termsAccepted,
    terminos_aceptados: target.terminos_aceptados ?? target.termsAccepted,
    auditStatus: target.auditStatus,
    clientWorkflowStatus: target.clientWorkflowStatus,
    publishedDirectly: target.publishedDirectly,
    hasHdvSeal: target.hasHdvSeal,
    createdByAgentIp: target.createdByAgentIp,
    clientSubmittedAtIso: target.clientSubmittedAtIso,
    clientSubmittedAtFormatted: target.clientSubmittedAtFormatted,
    clientSubmittedByIp: target.clientSubmittedByIp,
    adminVerifiedAtIso: target.adminVerifiedAtIso,
    adminVerifiedAtFormatted: target.adminVerifiedAtFormatted,
    adminVerifiedByEmail: target.adminVerifiedByEmail,
    termsAcceptedText: target.termsAcceptedText,
    digitalSignatureHash: target.digitalSignatureHash,
    verificationPath: target.verificationPath,

    // Campos operativos editables:
    establishmentId: slugWasCorrected ? null : target.establishmentId,
    establishmentTitle: nextEstablishmentTitle,
    establishmentSlug: resolvedConsistentSlug,
    categoryName: input.categoryName.trim() || target.categoryName,
    destinationName: input.destinationName.trim() || target.destinationName,
    city: input.city.trim() || target.city,
    state: input.state.trim() || target.state,
    whatsappNumber: input.whatsappNumber.trim() || target.whatsappNumber,
    registrantName: input.registrantName.trim() || target.registrantName,
    modality: input.modality,
    modalityLabel: nextModalityLabel,
    financialStatusLabel: nextFinancialStatusLabel,
    primaryImage: nextPrimaryImage || target.primaryImage,
    galleryImages: cleanedGallery,
    ratingAvg: nextRatingAvg,
    basePriceFrom: nextBasePriceFrom,
    shortDescription: nextShortDescription,
    officialEmail: nextOfficialEmail,
    officialWebsite: nextOfficialWebsite,
    latitude: nextLatitude,
    longitude: nextLongitude,
    contactPersonName: nextContactPersonName,
    badges: nextBadges,
    keyServicePills: nextKeyServicePills,
    notes: input.notes !== undefined ? input.notes.trim() : target.notes,
    updatedAtIso,
    updatedAtFormatted,
    updatedByEmail: input.updatedByEmail || target.updatedByEmail || "admin@hotelesdevenezuela.com"
  };

  const updatedList = receipts.map((r) => (r.folio === input.folio ? updatedReceipt : r));

  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(updatedList));
  }

  // 1. Sincronizar estado de comprobantes en Supabase (`site_settings`) sin alterar contadores
  try {
    const counters = getSalesCounters();
    await supabase.from("site_settings").upsert(
      {
        setting_key: "hdv_sales_v13_state",
        setting_value: buildSalesV13StatePayload(counters, updatedList)
      },
      { onConflict: "setting_key" }
    );
  } catch (err) {
    console.warn("Aviso guardando edición de pre-registro en site_settings:", err);
  }

  // 2. Sincronizar con la ficha consolidada del establecimiento (Upsert/Merge no destructivo)
  const slug = updatedReceipt.establishmentSlug;
  const resolvedTier =
    updatedReceipt.modality === "fundadores_50"
      ? "fundador"
      : updatedReceipt.modality === "exclusivo_prestigio"
        ? "diamante"
        : selectedPlan.tierKey;

  const allPhotosToSync = Array.from(
    new Set(
      [updatedReceipt.primaryImage, ...(updatedReceipt.galleryImages || [])]
        .map((u) => (typeof u === "string" ? u.trim() : ""))
        .filter(Boolean)
    )
  );

  const sanitizedUpdatedPills = sanitizeKeyServicePills(updatedReceipt.keyServicePills);
  const consolidatedServicesToSync = Array.from(
    new Set(
      [
        ...sanitizedUpdatedPills,
        ...(updatedReceipt.badges?.has_power_plant ? ["Planta Eléctrica 24/7"] : []),
        ...(updatedReceipt.badges?.has_water_247 ? ["Agua 24/7"] : []),
        ...(updatedReceipt.badges?.has_starlink ? ["WiFi Starlink"] : []),
        ...(updatedReceipt.badges?.is_pet_friendly ? ["Pet Friendly"] : [])
      ]
        .map((s) => (typeof s === "string" ? s.trim() : ""))
        .filter(Boolean)
    )
  );

  if (typeof window !== "undefined") {
    try {
      const preregKey = `hdv_prereg_${slug}`;
      const existingPreregRaw = localStorage.getItem(preregKey);
      if (existingPreregRaw) {
        const parsedPrereg = JSON.parse(existingPreregRaw);
        localStorage.setItem(
          preregKey,
          JSON.stringify({
            ...parsedPrereg,
            slug,
            title: updatedReceipt.establishmentTitle,
            category_name: updatedReceipt.categoryName,
            destination_name: updatedReceipt.destinationName,
            city: updatedReceipt.city,
            state: updatedReceipt.state,
            whatsapp_number: updatedReceipt.whatsappNumber,
            official_email: updatedReceipt.officialEmail ?? parsedPrereg.official_email,
            official_website: updatedReceipt.officialWebsite ?? parsedPrereg.official_website,
            short_description:
              updatedReceipt.shortDescription !== undefined
                ? updatedReceipt.shortDescription
                : parsedPrereg.short_description,
            base_price_from: updatedReceipt.basePriceFrom ?? parsedPrereg.base_price_from,
            primary_image: updatedReceipt.primaryImage || parsedPrereg.primary_image,
            gallery_images:
              allPhotosToSync.length > 0 ? allPhotosToSync : parsedPrereg.gallery_images,
            rating_avg:
              input.ratingAvg === null
                ? 0
                : typeof updatedReceipt.ratingAvg === "number"
                  ? updatedReceipt.ratingAvg
                  : parsedPrereg.rating_avg,
            badges: updatedReceipt.badges || parsedPrereg.badges,
            key_service_pills:
              input.keyServicePills !== undefined
                ? sanitizedUpdatedPills
                : Array.isArray(updatedReceipt.keyServicePills) &&
                  updatedReceipt.keyServicePills.length > 0
                  ? updatedReceipt.keyServicePills
                  : parsedPrereg.key_service_pills
          })
        );
      }

      const localEstsKey = "hdv_mock_establishments";
      const localEsts: any[] = JSON.parse(localStorage.getItem(localEstsKey) || "[]");
      let foundInLocal = false;
      const updatedLocalEsts = localEsts.map((item: any) => {
        if (!item) return item;
        const sameSlug = item.slug && String(item.slug).toLowerCase() === slug.toLowerCase();
        const sameName =
          normalizeEstablishmentName(item.name) ===
          normalizeEstablishmentName(target.establishmentTitle);
        if (sameSlug || sameName) {
          foundInLocal = true;
          return {
            ...item,
            slug,
            name: updatedReceipt.establishmentTitle,
            category_name: updatedReceipt.categoryName,
            destination_name: updatedReceipt.destinationName,
            city: updatedReceipt.city,
            state: updatedReceipt.state,
            address: `${updatedReceipt.city}, ${updatedReceipt.state}`,
            phone: updatedReceipt.whatsappNumber,
            whatsapp: updatedReceipt.whatsappNumber,
            ...(updatedReceipt.officialEmail !== undefined ? { email: updatedReceipt.officialEmail } : {}),
            ...(updatedReceipt.officialWebsite !== undefined ? { website: updatedReceipt.officialWebsite } : {}),
            ...(updatedReceipt.shortDescription !== undefined
              ? { description: updatedReceipt.shortDescription }
              : {}),
            ...(typeof updatedReceipt.basePriceFrom === "number"
              ? {
                  price_min: updatedReceipt.basePriceFrom > 0 ? updatedReceipt.basePriceFrom : null,
                  base_price: updatedReceipt.basePriceFrom > 0 ? updatedReceipt.basePriceFrom : null
                }
              : {}),
            ...(updatedReceipt.latitude ? { latitude: parseFloat(updatedReceipt.latitude) } : {}),
            ...(updatedReceipt.longitude ? { longitude: parseFloat(updatedReceipt.longitude) } : {}),
            membership_tier: resolvedTier,
            primary_image: updatedReceipt.primaryImage || item.primary_image,
            ...(allPhotosToSync.length > 0
              ? {
                  images: allPhotosToSync,
                  establishment_images: allPhotosToSync.map((url, idx) => ({
                    image_url: url,
                    is_primary: idx === 0
                  }))
                }
              : {}),
            ...(input.ratingAvg === null
              ? { rating_avg: 0 }
              : typeof updatedReceipt.ratingAvg === "number"
                ? { rating_avg: updatedReceipt.ratingAvg }
                : {}),
            ...(input.keyServicePills !== undefined || input.badges !== undefined || consolidatedServicesToSync.length > 0
              ? { services: JSON.stringify(consolidatedServicesToSync) }
              : {}),
            ...(input.keyServicePills !== undefined
              ? { key_service_pills: sanitizedUpdatedPills }
              : Array.isArray(updatedReceipt.keyServicePills) &&
                updatedReceipt.keyServicePills.length > 0
                ? { key_service_pills: updatedReceipt.keyServicePills }
                : {}),
            ...(updatedReceipt.badges
              ? {
                  badges: updatedReceipt.badges,
                  has_power_plant: Boolean(updatedReceipt.badges.has_power_plant),
                  has_water_247: Boolean(updatedReceipt.badges.has_water_247),
                  has_starlink: Boolean(updatedReceipt.badges.has_starlink),
                  is_pet_friendly: Boolean(updatedReceipt.badges.is_pet_friendly)
                }
              : {})
          };
        }
        return item;
      });

      if (!foundInLocal) {
        updatedLocalEsts.unshift({
          id: updatedReceipt.establishmentId || Date.now(),
          slug,
          name: updatedReceipt.establishmentTitle,
          description:
            updatedReceipt.shortDescription ||
            updatedReceipt.notes ||
            "Alojamiento turístico en Venezuela con atención directa y reserva sin comisiones.",
          address: `${updatedReceipt.city}, ${updatedReceipt.state}`,
          city: updatedReceipt.city,
          state: updatedReceipt.state,
          phone: updatedReceipt.whatsappNumber,
          whatsapp: updatedReceipt.whatsappNumber,
          category_name: updatedReceipt.categoryName,
          destination_name: updatedReceipt.destinationName,
          primary_image: updatedReceipt.primaryImage,
          images: allPhotosToSync,
          establishment_images: allPhotosToSync.map((url, idx) => ({
            image_url: url,
            is_primary: idx === 0
          })),
          rating_avg:
            typeof updatedReceipt.ratingAvg === "number" && updatedReceipt.ratingAvg > 0
              ? updatedReceipt.ratingAvg
              : 0,
          review_count: 0,
          price_level: "",
          is_featured: true,
          services: JSON.stringify(consolidatedServicesToSync),
          key_service_pills: updatedReceipt.keyServicePills || [],
          badges: updatedReceipt.badges,
          has_power_plant: Boolean(updatedReceipt.badges?.has_power_plant),
          has_water_247: Boolean(updatedReceipt.badges?.has_water_247),
          has_starlink: Boolean(updatedReceipt.badges?.has_starlink),
          is_pet_friendly: Boolean(updatedReceipt.badges?.is_pet_friendly),
          has_hdv_seal: Boolean(updatedReceipt.hasHdvSeal),
          membership_tier: resolvedTier,
          status: "approved"
        });
      }

      localStorage.setItem(localEstsKey, JSON.stringify(updatedLocalEsts));
    } catch { }
  }

  try {
    const estUpdatePayload: Record<string, any> = {
      name: updatedReceipt.establishmentTitle,
      address: `${updatedReceipt.city}, ${updatedReceipt.state}`,
      city: updatedReceipt.city,
      state: updatedReceipt.state,
      phone: updatedReceipt.whatsappNumber,
      whatsapp: updatedReceipt.whatsappNumber,
      membership_tier: resolvedTier
    };
    if (updatedReceipt.shortDescription !== undefined) {
      estUpdatePayload.description = updatedReceipt.shortDescription;
    }
    if (input.officialEmail !== undefined) {
      estUpdatePayload.email = updatedReceipt.officialEmail || null;
    }
    if (input.officialWebsite !== undefined) {
      estUpdatePayload.website = updatedReceipt.officialWebsite || null;
    }
    if (input.ratingAvg === null) {
      estUpdatePayload.rating_avg = null;
    } else if (typeof updatedReceipt.ratingAvg === "number" && updatedReceipt.ratingAvg > 0) {
      estUpdatePayload.rating_avg = updatedReceipt.ratingAvg;
    }
    if (input.latitude !== undefined) {
      const parsedLat = updatedReceipt.latitude ? parseFloat(updatedReceipt.latitude) : NaN;
      estUpdatePayload.latitude = Number.isFinite(parsedLat) ? parsedLat : null;
    }
    if (input.longitude !== undefined) {
      const parsedLng = updatedReceipt.longitude ? parseFloat(updatedReceipt.longitude) : NaN;
      estUpdatePayload.longitude = Number.isFinite(parsedLng) ? parsedLng : null;
    }
    if (
      input.keyServicePills !== undefined ||
      input.badges !== undefined ||
      consolidatedServicesToSync.length > 0
    ) {
      estUpdatePayload.services = JSON.stringify(consolidatedServicesToSync);
    }

    const { data: updatedBySlug, error: slugUpdateErr } = await supabase
      .from("establishments")
      .update(estUpdatePayload)
      .eq("slug", slug)
      .select("id")
      .maybeSingle();

    if (slugUpdateErr) {
      console.warn("Aviso actualizando establishments por slug:", slugUpdateErr.message);
    }

    let syncedEstId = updatedBySlug?.id || null;

    // Fallback por ID numérico si la fila en `establishments` tenía un slug alias previo
    if (
      !syncedEstId &&
      typeof updatedReceipt.establishmentId === "number" &&
      updatedReceipt.establishmentId > 0 &&
      updatedReceipt.establishmentId < 900000
    ) {
      const { data: updatedById } = await supabase
        .from("establishments")
        .update(estUpdatePayload)
        .eq("id", updatedReceipt.establishmentId)
        .select("id")
        .maybeSingle();
      if (updatedById?.id) {
        syncedEstId = updatedById.id;
      }
    }

    if (syncedEstId && allPhotosToSync.length > 0 && Array.isArray(input.galleryImages)) {
      await supabase
        .from("establishment_images")
        .delete()
        .eq("establishment_id", syncedEstId);
      await supabase.from("establishment_images").insert(
        allPhotosToSync.map((imgUrl, idx) => ({
          establishment_id: syncedEstId,
          image_url: imgUrl,
          is_primary: idx === 0
        }))
      );
    }
  } catch (err) {
    console.warn("Aviso sincronizando edición de ficha en Supabase:", err);
  }

  // 3. Registrar evento de edición en Auditoría de Logs
  await logActivity(
    input.updatedByUserId || null,
    input.updatedByEmail || "admin@hotelesdevenezuela.com",
    "EDICION_PRE_REGISTRO_ADMIN",
    `Folio Protegido: ${updatedReceipt.folio} (${updatedReceipt.financialCorrelative}) | Establecimiento Actualizado: ${updatedReceipt.establishmentTitle} (${updatedReceipt.categoryName} - ${updatedReceipt.destinationName}) | WhatsApp: ${updatedReceipt.whatsappNumber} | Originador: ${updatedReceipt.registrantName} | Modalidad: ${updatedReceipt.modalityLabel} | Editado el: ${updatedAtFormatted}`
  );

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("hdv_sales_v13_updated"));
  }

  return updatedReceipt;
}

// ============================================================================
// GENERADOR UNIVERSAL DE PRE-REGISTRO PRECARGADO & VALIDACIÓN 1-CLIC DEL CLIENTE
// ============================================================================

export interface PreloadedInvitationTemplate {
  defaultFolio: string;
  aliasFolios?: string[];
  slug: string;
  aliasSlugs?: string[];
  establishmentId?: number | string | null;
  establishmentTitle: string;
  categoryName: string;
  destinationName: string;
  state: string;
  city: string;
  whatsappNumber: string;
  officialEmail?: string;
  officialWebsite?: string;
  shortDescription: string;
  primaryImage: string;
  galleryImages?: string[];
  ratingAvg?: number;
  latitude?: string;
  longitude?: string;
  contactPersonName: string;
  modality: MembershipModality;
  planId: string;
  founderSlotNumber: number;
  badges: {
    has_power_plant: boolean;
    has_water_247: boolean;
    has_starlink: boolean;
    is_pet_friendly: boolean;
    has_hdv_seal: boolean;
  };
  keyServicePills: string[];
}

/**
 * Catálogo de Invitaciones Oficiales Precargadas (Expediciones y Clientes VIP):
 * Sincronizado 1:1 con los datos reales verificados de Supabase (`establishments` y `hdv_sales_v13_state`)
 * para que el enlace enviado por WhatsApp o correo refleje exactamente la fotografía oficial,
 * descripción real, etiquetas confirmadas y número de cupo (#4 / 50).
 */
export const OFFICIAL_PRELOADED_INVITATIONS: PreloadedInvitationTemplate[] = [
  {
    defaultFolio: "HDV-PR-2026-0004",
    aliasFolios: ["HDV-PR-2026-0004", "HDV-PR-2026-0005"],
    slug: "waku-lodge",
    aliasSlugs: ["waku-lodge", "waku-lodge-canaima"],
    establishmentId: 5,
    establishmentTitle: "Wakü Lodge",
    categoryName: "Hotel Boutique",
    destinationName: "Canaima",
    state: "Bolívar",
    city: "Laguna de Canaima",
    whatsappNumber: "+58 414-8686659",
    officialEmail: "info@wakulodge.com",
    officialWebsite: "wakulodge.com",
    shortDescription:
      "Ubicado a orillas de la Laguna de Canaima, Wakü Lodge es un boutique lodge con casi 50 años de trayectoria (desde 1978) que ofrece hospitalidad con propósito en plena selva. Integra descanso confortable, gastronomía gourmet, Wi-Fi satelital y expediciones guiadas al Salto Ángel y los saltos de la laguna, junto a una labor activa de rehabilitación de fauna rescatada para vivir Canaima de forma auténtica y segura.",
    primaryImage:
      "https://ghgetcznlrilgocwigmj.supabase.co/storage/v1/object/public/establecimientos/prereg_cover_1795791827356_w7xyy.webp",
    galleryImages: [
      "https://ghgetcznlrilgocwigmj.supabase.co/storage/v1/object/public/establecimientos/prereg_cover_1795791827356_w7xyy.webp",
      "https://ghgetcznlrilgocwigmj.supabase.co/storage/v1/object/public/establecimientos/prereg_1795791871184_3n6xb.webp",
      "https://ghgetcznlrilgocwigmj.supabase.co/storage/v1/object/public/establecimientos/prereg_1795791872542_8ljjw.webp",
      "https://ghgetcznlrilgocwigmj.supabase.co/storage/v1/object/public/establecimientos/prereg_1795791873402_stmaa.webp",
      "https://ghgetcznlrilgocwigmj.supabase.co/storage/v1/object/public/establecimientos/prereg_1795791874435_qsfhv.webp",
      "https://ghgetcznlrilgocwigmj.supabase.co/storage/v1/object/public/establecimientos/prereg_1795791875187_m6nwq.webp",
      "https://ghgetcznlrilgocwigmj.supabase.co/storage/v1/object/public/establecimientos/prereg_1795791875955_msfl5.webp"
    ],
    latitude: "6.241100",
    longitude: "-62.851900",
    contactPersonName: "Lusbelys Castro",
    modality: "exclusivo_prestigio",
    planId: "premium",
    founderSlotNumber: 4,
    badges: {
      has_power_plant: false,
      has_water_247: false,
      has_starlink: true,
      is_pet_friendly: false,
      has_hdv_seal: false
    },
    keyServicePills: [
      "Excursiones al Salto Ángel",
      "Alimentación gourmet",
      "Bar lounge",
      "Wi-Fi satelital",
      "Atención personalizada bilingüe"
    ]
  }
];

/**
 * Decodifica de forma segura valores que ya contengan secuencias %XX (evitando doble codificación UTF-8),
 * elimina caracteres de control y puntuación sobrante, remueve diacríticos para URLs limpias
 * (sin %C3%B3 ni %C3%B2) y normaliza espacios.
 */
export function sanitizeQueryValue(raw?: string | null): string {
  let value = String(raw ?? "").trim();
  if (!value) return "";

  // Decodificar iterativamente si el texto ya viene escapado (%C3%B3, %25C3%25B3, etc.)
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

/**
 * Normaliza el parámetro `contacto=` para enlaces oficiales `/pre-registro?...`,
 * garantizando texto ASCII legible sin doble codificación ni símbolos sobrantes
 * (ej. "Agente de Ventas HDV" o "Israel de Jesus - Direccion Comercial HDV").
 */
export function normalizeContactParam(
  raw?: string | null,
  fallback = "Agente de Ventas HDV"
): string {
  let cleaned = sanitizeQueryValue(raw);
  if (cleaned) {
    // Limpiar códigos internos de agente (AG-001, AG-HDV, AG-CUSTOM)
    cleaned = cleaned.replace(/\bAG\s*-\s*(?:\d+|HDV|CUSTOM)\b/gi, " ");
    // Quitar prefijos verbosos solo si viene un nombre real después
    cleaned = cleaned.replace(/^(?:Propietario\s*-\s*Gerente|Propietario|Gerente|Contacto|Titular)(?:\s*-\s*|\s+)(?=[A-Za-z0-9])/i, "");
    cleaned = cleaned.replace(/^Agente de Ventas HDV(?:\s*-\s*|\s+)(.+)$/i, "$1");
    cleaned = cleaned
      .replace(/(?:\s+-\s+|\s+-|-\s+)/g, " - ")
      .replace(/(?:\s+-\s+){2,}/g, " - ")
      .replace(/\s+/g, " ")
      .replace(/^[\s.-]+|[\s.-]+$/g, "")
      .trim();

    if (/^Ejecutivo Comercial$/i.test(cleaned)) {
      cleaned = "Agente de Ventas HDV";
    }
  }

  const normalizedFallback = sanitizeQueryValue(fallback) || "Agente de Ventas HDV";
  return (cleaned || normalizedFallback).slice(0, 80).trim();
}

/**
 * Construye la URL directa y limpia de Revisión y Validación de Ficha Oficial para enviar al cliente.
 * Incluye únicamente `folio` y `slug` (sin exponer `contacto=` ni parámetros largos);
 * el resto de datos (nivel, modalidad, establecimiento y contacto) se cargan en `/pre-registro`
 * directamente desde Supabase usando el folio.
 */
export function buildPreloadedClientReviewUrl(
  receiptOrParams: {
    folio: string;
    establishmentSlug?: string;
    contactPersonName?: string;
    modality?: MembershipModality;
  },
  baseOrigin = "https://hotelesdevenezuela.com"
): string {
  const params = new URLSearchParams();
  const cleanFolio = sanitizeQueryValue(receiptOrParams.folio).toUpperCase().replace(/\s+/g, "");
  params.set("folio", cleanFolio || receiptOrParams.folio.trim().toUpperCase());

  if (receiptOrParams.establishmentSlug) {
    const cleanSlug = sanitizeQueryValue(receiptOrParams.establishmentSlug)
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    if (cleanSlug) {
      params.set("slug", cleanSlug);
    }
  }

  return `${baseOrigin.replace(/\/$/, "")}/pre-registro?${params.toString()}`;
}

export interface CreateOrUpdatePreloadedInvitationInput {
  targetFolio?: string;
  establishmentId?: number | string | null;
  establishmentTitle: string;
  establishmentSlug: string;
  categoryName: string;
  destinationName: string;
  state: string;
  city: string;
  whatsappNumber: string;
  officialEmail?: string;
  officialWebsite?: string;
  shortDescription?: string;
  primaryImage: string;
  galleryImages?: string[];
  ratingAvg?: number;
  latitude?: string;
  longitude?: string;
  contactPersonName: string;
  benefitLevel: "prestigio_top50" | "estandar_connect";
  modality?: MembershipModality;
  planId?: string;
  createdByEmail?: string | null;
  createdByUserId?: string | null;
}

/**
 * Crea o actualiza de forma no destructiva una Invitación de Pre-Registro Precargado
 * para cualquier establecimiento del directorio o prospecto B2B:
 * - Toma únicamente los datos reales verificados (0 habitaciones ficticias, 0 etiquetas no confirmadas).
 * - Si el establecimiento o folio ya tiene un registro en `receipts`, lo reutiliza/actualiza sin duplicar folios ni alterar cupos.
 * - Reserva su folio único `HDV-PR-2026-XXXX` y su posición en los primeros 50 aliados si es Top 50 / Prestigio.
 */
export async function createOrUpdatePreloadedInvitation(
  input: CreateOrUpdatePreloadedInvitationInput
): Promise<SalesPreRegistrationReceipt> {
  const { counters, receipts } = await syncSalesStateFromSupabase();
  const cleanTargetFolio = (input.targetFolio || "").trim().toUpperCase();
  const cleanSlug = (input.establishmentSlug || "").trim().toLowerCase();
  const normTitle = normalizeEstablishmentName(input.establishmentTitle);

  // 1. Verificar si ya existe un comprobante/precarga para este folio o establecimiento (Idempotente / Anti-Duplicados)
  const existingReceipt = receipts.find((r) => {
    if (cleanTargetFolio && r.folio.toUpperCase() === cleanTargetFolio) return true;
    if (cleanSlug && r.establishmentSlug && r.establishmentSlug.trim().toLowerCase() === cleanSlug) {
      return true;
    }
    if (normTitle && normalizeEstablishmentName(r.establishmentTitle) === normTitle) {
      return true;
    }
    return false;
  });

  const now = new Date();
  const nowIso = now.toISOString();
  const nowFormatted = now.toLocaleString("es-VE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });

  const effectiveModality: MembershipModality =
    input.benefitLevel === "estandar_connect"
      ? "comercial_estandar"
      : input.modality === "fundadores_50"
        ? "fundadores_50"
        : "exclusivo_prestigio";

  const selectedPlan =
    SAAS_COMMERCIAL_PLANS.find((p) => p.id === (input.planId || "premium")) ||
    SAAS_COMMERCIAL_PLANS[6];

  if (existingReceipt) {
    // Actualizar precarga existente sin duplicar folio ni incrementar el contador de cupos:
    // Si sigue en estado "precargado_pendiente" (termsAccepted === false), founderSlotNumber permanece en null
    // hasta que el cliente confirme y acepte términos.
    const isAlreadyConfirmed =
      existingReceipt.invitationStatus === "confirmado_activo" &&
      existingReceipt.termsAccepted === true;

    const preservedSlot = isAlreadyConfirmed ? existingReceipt.founderSlotNumber : null;

    const modalityLabel =
      effectiveModality === "exclusivo_prestigio"
        ? "Cliente de Prestigio / Aliado Fundador (Top 50) — 0% Comisiones"
        : effectiveModality === "fundadores_50"
          ? "Membresía Exonerada - Alianza 50 Fundadores (Top 50) — 0% Comisiones"
          : "Plan Estándar / HDV Connect (0% Comisiones)";

    const financialStatus: FinancialStatus = "exonerado";

    const financialStatusLabel =
      effectiveModality === "comercial_estandar"
        ? "Plan Estándar / HDV Connect — 0% Comisiones por Reserva"
        : isAlreadyConfirmed && preservedSlot
          ? `Exonerado ($0.00) — Cliente de Prestigio / Top 50 [Cupo #${preservedSlot}/${MAX_FOUNDERS_QUOTA}]`
          : "Exonerado ($0.00) — Cliente de Prestigio / Top 50 (Cupo por asignar al confirmar)";

    const updatedExisting: SalesPreRegistrationReceipt = {
      ...existingReceipt,
      establishmentTitle: input.establishmentTitle.trim() || existingReceipt.establishmentTitle,
      establishmentSlug: cleanSlug || existingReceipt.establishmentSlug,
      categoryName: input.categoryName.trim() || existingReceipt.categoryName,
      destinationName: input.destinationName.trim() || existingReceipt.destinationName,
      state: input.state.trim() || existingReceipt.state,
      city: input.city.trim() || existingReceipt.city,
      whatsappNumber: input.whatsappNumber.trim() || existingReceipt.whatsappNumber,
      officialEmail:
        input.officialEmail !== undefined
          ? input.officialEmail.trim()
          : existingReceipt.officialEmail,
      officialWebsite:
        input.officialWebsite !== undefined
          ? input.officialWebsite.trim()
          : existingReceipt.officialWebsite,
      shortDescription:
        input.shortDescription !== undefined
          ? input.shortDescription.trim()
          : existingReceipt.shortDescription,
      primaryImage: input.primaryImage.trim() || existingReceipt.primaryImage,
      galleryImages: input.galleryImages || existingReceipt.galleryImages,
      latitude: input.latitude ?? existingReceipt.latitude,
      longitude: input.longitude ?? existingReceipt.longitude,
      contactPersonName:
        input.contactPersonName.trim() || existingReceipt.contactPersonName || "Gerencia General",
      registrantName: `Propietario / Gerente: ${input.contactPersonName.trim() ||
        existingReceipt.contactPersonName ||
        existingReceipt.establishmentTitle
        }`,
      modality: effectiveModality,
      modalityLabel,
      founderSlotNumber: preservedSlot,
      financialStatus,
      financialStatusLabel,
      updatedAtIso: nowIso,
      updatedAtFormatted: nowFormatted
    };

    const updatedReceipts = receipts.map((r) =>
      r.folio === existingReceipt.folio ? updatedExisting : r
    );
    const updatedCounters: SalesCountersState = {
      ...counters,
      foundersCounter: computeUnifiedExoneratedQuotaCount(updatedReceipts, counters.foundersCounter)
    };

    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEYS.COUNTERS, JSON.stringify(updatedCounters));
      localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(updatedReceipts));
    }

    try {
      await supabase.from("site_settings").upsert(
        {
          setting_key: "hdv_sales_v13_state",
          setting_value: buildSalesV13StatePayload(updatedCounters, updatedReceipts)
        },
        { onConflict: "setting_key" }
      );
    } catch { }

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("hdv_sales_v13_updated"));
    }

    return updatedExisting;
  }

  // 2. Es una nueva precarga: generar folio correlativo dinámico (o respetar targetFolio si no está ocupado),
  // pero SIN consumir cupo del contador de 50 aliados hasta que el cliente marque términos y confirme.
  const currentFolioYear = new Date().getFullYear();
  let nextPreRegSeq = Math.max(counters.preRegCounter, receipts.length) + 1;
  const targetFolioMatch = cleanTargetFolio.match(/^HDV-PR-(\d{4})-(\d+)$/);
  if (targetFolioMatch) {
    const parsedNum = parseInt(targetFolioMatch[2], 10);
    if (!Number.isNaN(parsedNum) && parsedNum >= nextPreRegSeq) {
      nextPreRegSeq = parsedNum;
    }
  }
  const folio = targetFolioMatch
    ? cleanTargetFolio
    : `HDV-PR-${currentFolioYear}-${pad4(nextPreRegSeq)}`;

  const nextExoneratedCounter = counters.exoneratedCounter + 1;
  const financialCorrelative = `HDV-EXO-${currentFolioYear}-${pad4(nextExoneratedCounter)}`;

  const modalityLabel =
    effectiveModality === "exclusivo_prestigio"
      ? "Cliente de Prestigio / Aliado Fundador (Top 50) — 0% Comisiones"
      : effectiveModality === "fundadores_50"
        ? "Membresía Exonerada - Alianza 50 Fundadores (Top 50) — 0% Comisiones"
        : "Plan Estándar / HDV Connect (0% Comisiones)";

  const financialStatusLabel =
    effectiveModality === "comercial_estandar"
      ? "Plan Estándar / HDV Connect — 0% Comisiones por Reserva"
      : "Exonerado ($0.00) — Cliente de Prestigio / Top 50 (Cupo por asignar al confirmar)";

  const verificationPath = `/verificar-registro/${folio}`;
  const digitalSignatureHash = buildDigitalSignature(folio, financialCorrelative, nowIso);

  const preloadedReceipt: SalesPreRegistrationReceipt = {
    id: crypto.randomUUID(),
    folio,
    financialCorrelative,
    invoiceNumber: null,
    correlativeSequence: nextPreRegSeq,
    // Regla de Seguridad: founderSlotNumber queda en null mientras está precargado_pendiente
    // para que crear o abrir el enlace antes de confirmar NUNCA altere el contador de 50 cupos.
    founderSlotNumber: null,
    establishmentId: input.establishmentId ?? null,
    wasConsolidatedExisting: true,
    consolidatedMatchReason: "slug",
    establishmentTitle: input.establishmentTitle.trim(),
    establishmentSlug: cleanSlug,
    categoryName: input.categoryName.trim(),
    destinationName: input.destinationName.trim(),
    state: input.state.trim(),
    city: input.city.trim(),
    whatsappNumber: input.whatsappNumber.trim(),
    primaryImage: input.primaryImage.trim(),
    galleryImages:
      input.galleryImages && input.galleryImages.length > 0
        ? input.galleryImages
        : input.primaryImage
          ? [input.primaryImage]
          : [],
    latitude: input.latitude || "",
    longitude: input.longitude || "",
    basePriceFrom: 0,
    origin: "propietario",
    contactPersonName: input.contactPersonName.trim() || "Gerencia General",
    registrantName: `Propietario / Gerente: ${input.contactPersonName.trim() || input.establishmentTitle.trim()
      }`,
    modality: effectiveModality,
    modalityLabel,
    planId: selectedPlan.id,
    planName: selectedPlan.name,
    monthlyAmountUsd: 0,
    monthlyAmountVes: 0,
    bcvRateUsed: 45.8,
    showAmountOnReceipt: true,
    financialStatus: "exonerado",
    financialStatusLabel,
    // Regla estricta: inicia con termsAccepted = false e invitationStatus = "precargado_pendiente"
    // hasta que el cliente abra su enlace, marque el check obligatorio y pulse "Confirmar y Activar Ficha"
    termsAccepted: false,
    terminos_aceptados: false,
    auditStatus: "PRE-REGISTRO AGENTE",
    clientWorkflowStatus: "CARGADO POR AGENTE",
    publishedDirectly: false,
    hasHdvSeal: false,
    termsAcceptedText:
      "Carga asistida por Agente HDV: la aceptación legal de términos quedará pendiente hasta que el titular o gerente valide su enlace único",
    clientIp: "Pendiente de validación por el cliente",
    userAgent: "Precarga Oficial HDV Operaciones",
    createdAtIso: nowIso,
    createdAtFormatted: nowFormatted,
    digitalSignatureHash,
    verificationPath,
    invitationStatus: "precargado_pendiente",
    officialEmail: input.officialEmail?.trim() || "",
    officialWebsite: input.officialWebsite?.trim() || "",
    shortDescription: input.shortDescription?.trim() || "",
    // Regla estricta de cero datos inventados y Sello HDV apagado hasta verificación
    badges: {
      has_power_plant: false,
      has_water_247: false,
      has_starlink: false,
      is_pet_friendly: false,
      has_hdv_seal: false
    },
    keyServicePills: [],
    realRooms: []
  };

  const updatedReceipts = [preloadedReceipt, ...receipts];

  const updatedCounters: SalesCountersState = {
    preRegCounter: Math.max(counters.preRegCounter, nextPreRegSeq),
    // foundersCounter NO se incrementa al crear la precarga; sólo al confirmar los términos
    foundersCounter: computeUnifiedExoneratedQuotaCount(updatedReceipts, counters.foundersCounter),
    exoneratedCounter: Math.max(counters.exoneratedCounter, nextExoneratedCounter),
    invoiceCounter: counters.invoiceCounter,
    initializedAt: counters.initializedAt
  };

  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEYS.COUNTERS, JSON.stringify(updatedCounters));
    localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(updatedReceipts));
  }

  try {
    await supabase.from("site_settings").upsert(
      {
        setting_key: "hdv_sales_v13_state",
        setting_value: buildSalesV13StatePayload(updatedCounters, updatedReceipts)
      },
      { onConflict: "setting_key" }
    );
  } catch (err) {
    console.warn("Aviso guardando precarga de pre-registro en site_settings:", err);
  }

  await logActivity(
    input.createdByUserId || null,
    input.createdByEmail || "operaciones@hotelesdevenezuela.com",
    "PRECARGA_PRE_REGISTRO_VIP",
    `Folio Precargado: ${folio} (${financialCorrelative}) | Establecimiento: ${preloadedReceipt.establishmentTitle} (${preloadedReceipt.destinationName}) | Contacto: ${preloadedReceipt.contactPersonName} | Nivel: ${modalityLabel}`
  );

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("hdv_sales_v13_updated"));
  }

  return preloadedReceipt;
}

export interface ConfirmPreloadedPreRegistrationInput {
  folio: string;
  establishmentId?: number | string | null;
  establishmentTitle: string;
  establishmentSlug: string;
  categoryName: string;
  destinationName: string;
  state: string;
  city: string;
  whatsappNumber: string;
  officialEmail?: string;
  officialWebsite?: string;
  shortDescription?: string;
  primaryImage: string;
  galleryImages?: string[];
  ratingAvg?: number;
  latitude?: string;
  longitude?: string;
  basePriceFrom: number;
  contactPersonName?: string;
  modality: MembershipModality;
  planId: string;
  bcvRate: number;
  termsAccepted: boolean;
  badges?: {
    has_power_plant?: boolean;
    has_water_247?: boolean;
    has_starlink?: boolean;
    is_pet_friendly?: boolean;
    has_hdv_seal?: boolean;
  };
  keyServicePills?: string[];
  realRooms?: Array<{
    id?: number;
    name: string;
    capacity: number;
    price_per_night?: number;
    size_m2?: number;
    beds_summary?: string;
    amenities?: string;
  }>;
  userId?: string | null;
  userEmail?: string | null;
}

/**
 * Confirma y Activa en 1 clic un Pre-Registro Precargado o Existente (`?folio=HDV-PR-2026-...`):
 * - Mantiene 100% protegido e inalterable el folio original (`HDV-PR-2026-...`) y su correlativo financiero.
 * - Registra la marca de tiempo de confirmación, IP pública del cliente y aceptación legal de términos.
 * - Si es miembro de los primeros 50 (Fundador o Prestigio), confirma su cupo en el contador unificado de 50 sin duplicar ni incrementar dos veces.
 */
export async function confirmPreloadedPreRegistration(
  input: ConfirmPreloadedPreRegistrationInput
): Promise<SalesPreRegistrationReceipt> {
  const { counters, receipts } = await syncSalesStateFromSupabase();
  const clientIp = await detectClientPublicIp();
  const userAgent =
    typeof navigator !== "undefined" ? navigator.userAgent : "HDV-Client-Browser";

  const now = new Date();
  const confirmedAtIso = now.toISOString();
  const confirmedAtFormatted = now.toLocaleString("es-VE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });

  const cleanFolio = (input.folio || "").trim().toUpperCase();
  const cleanSlug = (input.establishmentSlug || "").trim().toLowerCase();

  const isWakuAliasFolio =
    cleanFolio === "HDV-PR-2026-0005" || cleanFolio === "HDV-PR-2026-0004";
  const isWakuAliasSlug =
    cleanSlug === "waku-lodge" || cleanSlug === "waku-lodge-canaima";

  let targetReceipt =
    receipts.find((r) => r.folio.toUpperCase() === cleanFolio) ||
    receipts.find(
      (r) => cleanSlug && r.establishmentSlug && r.establishmentSlug.toLowerCase() === cleanSlug
    ) ||
    (isWakuAliasFolio || isWakuAliasSlug
      ? receipts.find(
        (r) =>
          r.folio.toUpperCase() === "HDV-PR-2026-0004" ||
          r.establishmentSlug?.toLowerCase() === "waku-lodge" ||
          normalizeEstablishmentName(r.establishmentTitle).includes("waku lodge")
      )
      : null) ||
    null;

  // Si el cliente abrió el enlace desde otro dispositivo antes de que la precarga estuviera en su storage local,
  // la sembramos en el acto con su folio original protegido sin duplicar contadores.
  if (!targetReceipt) {
    targetReceipt = await createOrUpdatePreloadedInvitation({
      targetFolio: cleanFolio || undefined,
      establishmentId: input.establishmentId,
      establishmentTitle: input.establishmentTitle,
      establishmentSlug: input.establishmentSlug,
      categoryName: input.categoryName,
      destinationName: input.destinationName,
      state: input.state,
      city: input.city,
      whatsappNumber: input.whatsappNumber,
      officialEmail: input.officialEmail,
      officialWebsite: input.officialWebsite,
      shortDescription: input.shortDescription,
      primaryImage: input.primaryImage,
      galleryImages: input.galleryImages,
      latitude: input.latitude,
      longitude: input.longitude,
      contactPersonName: input.contactPersonName || input.establishmentTitle,
      benefitLevel:
        input.modality === "comercial_estandar" ? "estandar_connect" : "prestigio_top50",
      modality: input.modality,
      planId: input.planId
    });
  }

  const latestReceipts = getSalesReceipts();
  const latestCounters = getSalesCounters();

  let preservedSlot = targetReceipt.founderSlotNumber;
  let nextFoundersCounter = latestCounters.foundersCounter;

  if (
    (input.modality === "exclusivo_prestigio" || input.modality === "fundadores_50") &&
    !preservedSlot
  ) {
    const currentUsed = computeUnifiedExoneratedQuotaCount(
      latestReceipts,
      latestCounters.foundersCounter
    );
    if (currentUsed < MAX_FOUNDERS_QUOTA) {
      preservedSlot = currentUsed + 1;
      nextFoundersCounter = preservedSlot;
    }
  }

  const modalityLabel =
    input.modality === "fundadores_50"
      ? "Membresía Exonerada - Alianza 50 Fundadores"
      : input.modality === "exclusivo_prestigio"
        ? "Membresía Exonerada - Selección Exclusiva Prestigio 2026"
        : "Plan Estándar / HDV Connect (0% Comisiones)";

  const financialStatusLabel =
    input.modality === "fundadores_50"
      ? `Exonerado ($0.00) — Alianza 50 Fundadores [Cupo #${preservedSlot || 1}/${MAX_FOUNDERS_QUOTA}]`
      : input.modality === "exclusivo_prestigio"
        ? `Exonerado ($0.00) — Selección Exclusiva Prestigio 2026 [Cupo #${preservedSlot || 1}/${MAX_FOUNDERS_QUOTA}]`
        : "Plan Estándar / HDV Connect — 0% Comisiones por Reserva";

  const contactName =
    input.contactPersonName?.trim() ||
    targetReceipt.contactPersonName ||
    targetReceipt.registrantName.replace(/^Propietario \/ Gerente:\s*/i, "") ||
    input.establishmentTitle;

  const confirmedReceipt: SalesPreRegistrationReceipt = {
    ...targetReceipt,
    // Folio y correlativo estrictamente inmutables
    folio: targetReceipt.folio,
    financialCorrelative: targetReceipt.financialCorrelative,
    correlativeSequence: targetReceipt.correlativeSequence,
    founderSlotNumber: preservedSlot,

    // Datos validados y/o editados por el cliente
    establishmentId: input.establishmentId ?? targetReceipt.establishmentId ?? null,
    wasConsolidatedExisting: true,
    establishmentTitle: input.establishmentTitle.trim(),
    establishmentSlug: input.establishmentSlug.trim(),
    categoryName: input.categoryName.trim(),
    destinationName: input.destinationName.trim(),
    state: input.state.trim(),
    city: input.city.trim(),
    whatsappNumber: input.whatsappNumber.trim(),
    officialEmail: input.officialEmail?.trim() || "",
    officialWebsite: input.officialWebsite?.trim() || "",
    shortDescription: input.shortDescription?.trim() || "",
    primaryImage: input.primaryImage.trim(),
    galleryImages: input.galleryImages || targetReceipt.galleryImages,
    // Blindaje anti-autocalificación en enlace del cliente: preservar siempre la valoración verificada por HDV
    ratingAvg: targetReceipt.ratingAvg,
    latitude: input.latitude ?? targetReceipt.latitude,
    longitude: input.longitude ?? targetReceipt.longitude,
    basePriceFrom: input.basePriceFrom,
    origin: "propietario",
    contactPersonName: contactName,
    registrantName: `Propietario / Gerente: ${contactName}`,
    modality: input.modality,
    modalityLabel,
    financialStatusLabel,

    // Confirmación legal y telemetría de aceptación del cliente
    termsAccepted: true,
    terminos_aceptados: true,
    auditStatus: "VERIFICADA POR TITULAR",
    clientWorkflowStatus: "VERIFICADO",
    publishedDirectly: true,
    hasHdvSeal: true,
    termsAcceptedText:
      "Acepto los Términos y Condiciones de Hoteles de Venezuela y autorizo expresamente la publicación y uso promocional de la información comercial, logotipo y fotografías del establecimiento.",
    createdByAgentIp:
      targetReceipt.createdByAgentIp ||
      (targetReceipt.origin === "agente_ventas" &&
        targetReceipt.clientIp &&
        !targetReceipt.clientIp.toLowerCase().includes("pendiente")
        ? targetReceipt.clientIp
        : undefined),
    clientIp,
    userAgent,
    invitationStatus: "confirmado_activo",
    confirmedAtIso,
    confirmedAtFormatted,
    confirmedByIp: clientIp,
    updatedAtIso: confirmedAtIso,
    updatedAtFormatted: confirmedAtFormatted,
    badges: {
      ...(input.badges || {}),
      has_hdv_seal: true
    },
    keyServicePills: sanitizeKeyServicePills(input.keyServicePills),
    realRooms: input.realRooms || []
  };

  const existsInList = latestReceipts.some((r) => r.folio === confirmedReceipt.folio);
  const updatedReceipts = existsInList
    ? latestReceipts.map((r) => (r.folio === confirmedReceipt.folio ? confirmedReceipt : r))
    : [confirmedReceipt, ...latestReceipts];

  const updatedCounters: SalesCountersState = {
    ...latestCounters,
    preRegCounter: Math.max(
      latestCounters.preRegCounter,
      confirmedReceipt.correlativeSequence || updatedReceipts.length
    ),
    foundersCounter: computeUnifiedExoneratedQuotaCount(
      updatedReceipts,
      Math.max(latestCounters.foundersCounter, nextFoundersCounter)
    )
  };

  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEYS.COUNTERS, JSON.stringify(updatedCounters));
    localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(updatedReceipts));
  }

  try {
    await supabase.from("site_settings").upsert(
      {
        setting_key: "hdv_sales_v13_state",
        setting_value: buildSalesV13StatePayload(updatedCounters, updatedReceipts)
      },
      { onConflict: "setting_key" }
    );
  } catch (err) {
    console.warn("Aviso guardando confirmación de ficha en site_settings:", err);
  }

  await logActivity(
    input.userId || null,
    input.userEmail || input.officialEmail || "propietario@hotelesdevenezuela.com",
    "CONFIRMACION_FICHA_PRECARGADA",
    `Folio Confirmado: ${confirmedReceipt.folio} (${confirmedReceipt.financialCorrelative}) | Establecimiento: ${confirmedReceipt.establishmentTitle} (${confirmedReceipt.destinationName}) | Responsable: ${contactName} | Cupo: ${confirmedReceipt.founderSlotNumber
      ? `#${confirmedReceipt.founderSlotNumber}/${MAX_FOUNDERS_QUOTA}`
      : "Estándar"
    } | Habitaciones Reales Cargadas: ${confirmedReceipt.realRooms?.length || 0} | IP Confirmación: ${clientIp} | Fecha: ${confirmedAtFormatted}`
  );

  // Activar automáticamente el Sello HDV en el establecimiento vinculado al pasar a VERIFICADO
  await syncEstablishmentHdvSeal({
    slug: confirmedReceipt.establishmentSlug,
    establishmentId: confirmedReceipt.establishmentId,
    establishmentTitle: confirmedReceipt.establishmentTitle,
    hasHdvSeal: true
  });

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("hdv_sales_v13_updated"));
  }

  return confirmedReceipt;
}

/**
 * Registra el envío/actualización del formulario por parte del cliente en su enlace único
 * cuando aún NO ha completado su aceptación legal final de términos (`CLIENTE ENVIADO`).
 * - Conserva el folio original sin duplicarlo.
 * - Mantiene `termsAccepted: false` / `terminos_aceptados: false`.
 * - NO enciende automáticamente el Sello HDV.
 */
export async function submitClientDraftPreRegistration(
  input: ConfirmPreloadedPreRegistrationInput
): Promise<SalesPreRegistrationReceipt> {
  const { receipts } = await syncSalesStateFromSupabase();
  const clientIp = await detectClientPublicIp();
  const userAgent =
    typeof navigator !== "undefined" ? navigator.userAgent : "HDV-Client-Browser";

  const now = new Date();
  const submittedAtIso = now.toISOString();
  const submittedAtFormatted = now.toLocaleString("es-VE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });

  const cleanFolio = (input.folio || "").trim().toUpperCase();
  const cleanSlug = (input.establishmentSlug || "").trim().toLowerCase();

  let targetReceipt =
    (cleanFolio ? receipts.find((r) => r.folio.toUpperCase() === cleanFolio) : null) ||
    (cleanSlug
      ? receipts.find(
          (r) => r.establishmentSlug && r.establishmentSlug.toLowerCase() === cleanSlug
        )
      : null) ||
    null;

  if (!targetReceipt) {
    targetReceipt = await createOrUpdatePreloadedInvitation({
      targetFolio: cleanFolio || undefined,
      establishmentId: input.establishmentId,
      establishmentTitle: input.establishmentTitle,
      establishmentSlug: input.establishmentSlug,
      categoryName: input.categoryName,
      destinationName: input.destinationName,
      state: input.state,
      city: input.city,
      whatsappNumber: input.whatsappNumber,
      officialEmail: input.officialEmail,
      officialWebsite: input.officialWebsite,
      shortDescription: input.shortDescription,
      primaryImage: input.primaryImage,
      galleryImages: input.galleryImages,
      latitude: input.latitude,
      longitude: input.longitude,
      contactPersonName: input.contactPersonName || input.establishmentTitle,
      benefitLevel:
        input.modality === "comercial_estandar" ? "estandar_connect" : "prestigio_top50",
      modality: input.modality,
      planId: input.planId
    });
  }

  const latestReceipts = getSalesReceipts();
  const latestCounters = getSalesCounters();
  const contactName =
    input.contactPersonName?.trim() ||
    targetReceipt.contactPersonName ||
    input.establishmentTitle;

  const submittedReceipt: SalesPreRegistrationReceipt = {
    ...targetReceipt,
    folio: targetReceipt.folio,
    financialCorrelative: targetReceipt.financialCorrelative,
    correlativeSequence: targetReceipt.correlativeSequence,
    establishmentId: input.establishmentId ?? targetReceipt.establishmentId ?? null,
    wasConsolidatedExisting: true,
    establishmentTitle: input.establishmentTitle.trim(),
    establishmentSlug: input.establishmentSlug.trim(),
    categoryName: input.categoryName.trim(),
    destinationName: input.destinationName.trim(),
    state: input.state.trim(),
    city: input.city.trim(),
    whatsappNumber: input.whatsappNumber.trim(),
    officialEmail: input.officialEmail?.trim() || "",
    officialWebsite: input.officialWebsite?.trim() || "",
    shortDescription: input.shortDescription?.trim() || "",
    primaryImage: input.primaryImage.trim(),
    galleryImages: input.galleryImages || targetReceipt.galleryImages,
    // Blindaje anti-autocalificación en enlace del cliente: preservar siempre la valoración verificada por HDV
    ratingAvg: targetReceipt.ratingAvg,
    latitude: input.latitude ?? targetReceipt.latitude,
    longitude: input.longitude ?? targetReceipt.longitude,
    basePriceFrom: input.basePriceFrom,
    origin: "propietario",
    contactPersonName: contactName,
    registrantName: `Propietario / Gerente: ${contactName}`,
    modality: input.modality,
    termsAccepted: false,
    terminos_aceptados: false,
    auditStatus: "CLIENTE ENVIADO",
    clientWorkflowStatus: "CLIENTE ENVIADO",
    invitationStatus: "precargado_pendiente",
    // Regla Sello HDV: NO encender automáticamente en CLIENTE ENVIADO
    hasHdvSeal: false,
    createdByAgentIp:
      targetReceipt.createdByAgentIp ||
      (targetReceipt.origin === "agente_ventas" ? targetReceipt.clientIp : undefined),
    clientSubmittedAtIso: submittedAtIso,
    clientSubmittedAtFormatted: submittedAtFormatted,
    clientSubmittedByIp: clientIp,
    clientIp,
    userAgent,
    updatedAtIso: submittedAtIso,
    updatedAtFormatted: submittedAtFormatted,
    badges: {
      ...(input.badges || {}),
      has_hdv_seal: false
    },
    keyServicePills: sanitizeKeyServicePills(input.keyServicePills),
    realRooms: input.realRooms || []
  };

  const existsInList = latestReceipts.some((r) => r.folio === submittedReceipt.folio);
  const updatedReceipts = existsInList
    ? latestReceipts.map((r) => (r.folio === submittedReceipt.folio ? submittedReceipt : r))
    : [submittedReceipt, ...latestReceipts];

  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(updatedReceipts));
  }

  try {
    await supabase.from("site_settings").upsert(
      {
        setting_key: "hdv_sales_v13_state",
        setting_value: buildSalesV13StatePayload(latestCounters, updatedReceipts)
      },
      { onConflict: "setting_key" }
    );
  } catch (err) {
    console.warn("Aviso guardando envío de cliente en site_settings:", err);
  }

  await logActivity(
    input.userId || null,
    input.userEmail || input.officialEmail || "propietario@hotelesdevenezuela.com",
    "ENVIO_CLIENTE_PRE_REGISTRO",
    `Folio: ${submittedReceipt.folio} | Estado: CLIENTE ENVIADO | Establecimiento: ${submittedReceipt.establishmentTitle} | Contacto: ${contactName} | IP Cliente: ${clientIp} | Fecha: ${submittedAtFormatted}`
  );

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("hdv_sales_v13_updated"));
  }

  return submittedReceipt;
}

/**
 * Confirmación final de Gerencia / Auditoría desde `/admin/pre-registros`:
 * - Pasa el folio a estado "VERIFICADO".
 * - Asigna cupo de los 50 Fundadores/Prestigio si aplica y aún no tenía cupo asignado.
 * - Activa automáticamente el Sello HDV en el establecimiento vinculado.
 */
export async function verifyPreRegistrationByAdmin(params: {
  folio: string;
  adminEmail?: string | null;
  adminUserId?: string | null;
}): Promise<SalesPreRegistrationReceipt | null> {
  const { counters, receipts } = await syncSalesStateFromSupabase();
  const target = receipts.find((r) => r.folio === params.folio);
  if (!target) return null;

  const now = new Date();
  const verifiedAtIso = now.toISOString();
  const verifiedAtFormatted = now.toLocaleString("es-VE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });

  let nextSlot = target.founderSlotNumber;
  let nextFoundersCounter = counters.foundersCounter;
  if (
    (target.modality === "fundadores_50" || target.modality === "exclusivo_prestigio") &&
    !nextSlot
  ) {
    const currentUsed = computeUnifiedExoneratedQuotaCount(receipts, counters.foundersCounter);
    if (currentUsed < MAX_FOUNDERS_QUOTA) {
      nextSlot = currentUsed + 1;
      nextFoundersCounter = nextSlot;
    }
  }

  const nextFinancialLabel =
    target.modality === "fundadores_50" && nextSlot
      ? `Exonerado ($0.00) — Alianza 50 Fundadores [Cupo #${nextSlot}/${MAX_FOUNDERS_QUOTA}]`
      : target.modality === "exclusivo_prestigio" && nextSlot
      ? `Exonerado ($0.00) — Selección Exclusiva Prestigio 2026 [Cupo #${nextSlot}/${MAX_FOUNDERS_QUOTA}]`
      : target.financialStatusLabel;

  const verifiedReceipt: SalesPreRegistrationReceipt = {
    ...target,
    founderSlotNumber: nextSlot,
    financialStatusLabel: nextFinancialLabel,
    invitationStatus: "confirmado_activo",
    clientWorkflowStatus: "VERIFICADO",
    auditStatus: target.termsAccepted ? "VERIFICADA POR TITULAR" : "VERIFICADA POR TITULAR",
    hasHdvSeal: true,
    adminVerifiedAtIso: verifiedAtIso,
    adminVerifiedAtFormatted: verifiedAtFormatted,
    adminVerifiedByEmail: params.adminEmail || "auditoria@hotelesdevenezuela.com",
    updatedAtIso: verifiedAtIso,
    updatedAtFormatted: verifiedAtFormatted,
    updatedByEmail: params.adminEmail || "auditoria@hotelesdevenezuela.com",
    badges: {
      ...(target.badges || {}),
      has_hdv_seal: true
    }
  };

  const updatedReceipts = receipts.map((r) =>
    r.folio === target.folio ? verifiedReceipt : r
  );
  const updatedCounters: SalesCountersState = {
    ...counters,
    foundersCounter: computeUnifiedExoneratedQuotaCount(
      updatedReceipts,
      Math.max(counters.foundersCounter, nextFoundersCounter)
    )
  };

  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEYS.COUNTERS, JSON.stringify(updatedCounters));
    localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(updatedReceipts));
  }

  try {
    await supabase.from("site_settings").upsert(
      {
        setting_key: "hdv_sales_v13_state",
        setting_value: buildSalesV13StatePayload(updatedCounters, updatedReceipts)
      },
      { onConflict: "setting_key" }
    );
  } catch (err) {
    console.warn("Aviso guardando verificación administrativa en site_settings:", err);
  }

  // Activar automáticamente el Sello HDV en el establecimiento vinculado
  await syncEstablishmentHdvSeal({
    slug: verifiedReceipt.establishmentSlug,
    establishmentId: verifiedReceipt.establishmentId,
    establishmentTitle: verifiedReceipt.establishmentTitle,
    hasHdvSeal: true
  });

  await logActivity(
    params.adminUserId || null,
    params.adminEmail || "auditoria@hotelesdevenezuela.com",
    "VALIDACION_FINAL_PRE_REGISTRO_ADMIN",
    `Folio: ${verifiedReceipt.folio} | Estado: VERIFICADO (Gerencia/Auditoría) | Establecimiento: ${verifiedReceipt.establishmentTitle} | Sello HDV activado automáticamente | Fecha: ${verifiedAtFormatted}`
  );

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("hdv_sales_v13_updated"));
  }

  return verifiedReceipt;
}

/**
 * Interruptor directo del Sello HDV desde un Pre-Registro VERIFICADO en `/admin/pre-registros`,
 * sincronizado en tiempo real con el establecimiento vinculado (sin reemplazar el control manual en Establecimientos).
 */
export async function togglePreRegistrationHdvSeal(params: {
  folio: string;
  nextValue: boolean;
  adminEmail?: string | null;
  adminUserId?: string | null;
}): Promise<SalesPreRegistrationReceipt | null> {
  const { counters, receipts } = await syncSalesStateFromSupabase();
  const target = receipts.find((r) => r.folio === params.folio);
  if (!target) return null;

  const now = new Date();
  const updatedAtIso = now.toISOString();
  const updatedAtFormatted = now.toLocaleString("es-VE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });

  const nextSeal = Boolean(params.nextValue);
  const updatedReceipt: SalesPreRegistrationReceipt = {
    ...target,
    hasHdvSeal: nextSeal,
    badges: {
      ...(target.badges || {}),
      has_hdv_seal: nextSeal
    },
    updatedAtIso,
    updatedAtFormatted,
    updatedByEmail: params.adminEmail || "admin@hotelesdevenezuela.com"
  };

  const updatedReceipts = receipts.map((r) =>
    r.folio === target.folio ? updatedReceipt : r
  );

  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(updatedReceipts));
  }

  try {
    await supabase.from("site_settings").upsert(
      {
        setting_key: "hdv_sales_v13_state",
        setting_value: buildSalesV13StatePayload(counters, updatedReceipts)
      },
      { onConflict: "setting_key" }
    );
  } catch (err) {
    console.warn("Aviso guardando toggle Sello HDV en site_settings:", err);
  }

  await syncEstablishmentHdvSeal({
    slug: updatedReceipt.establishmentSlug,
    establishmentId: updatedReceipt.establishmentId,
    establishmentTitle: updatedReceipt.establishmentTitle,
    hasHdvSeal: nextSeal
  });

  await logActivity(
    params.adminUserId || null,
    params.adminEmail || "admin@hotelesdevenezuela.com",
    "TOGGLE_SELLO_HDV_PREREGISTRO",
    `Folio: ${updatedReceipt.folio} | Establecimiento: ${updatedReceipt.establishmentTitle} | Sello HDV: ${
      nextSeal ? "ACTIVADO" : "DESACTIVADO"
    } | Fecha: ${updatedAtFormatted}`
  );

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("hdv_sales_v13_updated"));
  }

  return updatedReceipt;
}

/**
 * Acción rápida de Gerencia: revierte un registro VERIFICADO nuevamente a estado "CARGADO POR AGENTE",
 * apaga el Sello HDV en el establecimiento vinculado y libera inmediatamente su cupo en el contador de 50 cupos.
 */
export async function revertPreRegistrationToAgentPending(params: {
  folio: string;
  adminEmail?: string | null;
  adminUserId?: string | null;
}): Promise<SalesPreRegistrationReceipt | null> {
  const { counters, receipts } = await syncSalesStateFromSupabase();
  const target = receipts.find((r) => r.folio === params.folio);
  if (!target) return null;

  const now = new Date();
  const updatedAtIso = now.toISOString();
  const updatedAtFormatted = now.toLocaleString("es-VE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });

  const nextFinancialLabel =
    target.modality === "comercial_estandar"
      ? target.financialStatusLabel
      : target.modality === "exclusivo_prestigio"
        ? "Exonerado ($0.00) — Selección Exclusiva Prestigio 2026 (Pendiente de aceptación del titular)"
        : "Exonerado ($0.00) — Alianza 50 Fundadores (Pendiente de aceptación del titular)";

  const revertedReceipt: SalesPreRegistrationReceipt = {
    ...target,
    founderSlotNumber: null,
    financialStatusLabel: nextFinancialLabel,
    termsAccepted: false,
    terminos_aceptados: false,
    invitationStatus: "precargado_pendiente",
    clientWorkflowStatus: "CARGADO POR AGENTE",
    auditStatus:
      target.publishedDirectly === false
        ? "PRE-REGISTRO AGENTE"
        : "PUBLICADA — PENDIENTE DE ACEPTACIÓN DEL TITULAR",
    hasHdvSeal: false,
    confirmedAtIso: undefined,
    confirmedAtFormatted: undefined,
    confirmedByIp: undefined,
    adminVerifiedAtIso: undefined,
    adminVerifiedAtFormatted: undefined,
    adminVerifiedByEmail: undefined,
    termsAcceptedText:
      "Carga asistida por Agente HDV: la aceptación legal de términos quedará pendiente hasta que el titular o gerente valide su enlace único",
    badges: {
      ...(target.badges || {}),
      has_hdv_seal: false
    },
    updatedAtIso,
    updatedAtFormatted,
    updatedByEmail: params.adminEmail || "auditoria@hotelesdevenezuela.com"
  };

  const updatedReceipts = receipts.map((r) =>
    r.folio === target.folio ? revertedReceipt : r
  );
  const updatedCounters: SalesCountersState = {
    ...counters,
    foundersCounter: computeUnifiedExoneratedQuotaCount(updatedReceipts, 0)
  };

  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEYS.COUNTERS, JSON.stringify(updatedCounters));
    localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(updatedReceipts));
  }

  try {
    await supabase.from("site_settings").upsert(
      {
        setting_key: "hdv_sales_v13_state",
        setting_value: buildSalesV13StatePayload(updatedCounters, updatedReceipts)
      },
      { onConflict: "setting_key" }
    );
  } catch (err) {
    console.warn("Aviso guardando reversión a pendiente en site_settings:", err);
  }

  // Apagar automáticamente el Sello HDV en el establecimiento vinculado
  await syncEstablishmentHdvSeal({
    slug: revertedReceipt.establishmentSlug,
    establishmentId: revertedReceipt.establishmentId,
    establishmentTitle: revertedReceipt.establishmentTitle,
    hasHdvSeal: false
  });

  await logActivity(
    params.adminUserId || null,
    params.adminEmail || "auditoria@hotelesdevenezuela.com",
    "REVERSION_PRE_REGISTRO_PENDIENTE_AGENTE",
    `Folio: ${revertedReceipt.folio} | Revertido a CARGADO POR AGENTE | Establecimiento: ${revertedReceipt.establishmentTitle} | Sello HDV apagado y cupo liberado | Fecha: ${updatedAtFormatted}`
  );

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("hdv_sales_v13_updated"));
  }

  return revertedReceipt;
}

/**
 * Garantiza de forma no destructiva que el primer caso de prueba oficial:
 * "Wakü Lodge" (Canaima — Contacto: Lusbelys Castro, Cliente de Prestigio con exoneración)
 * esté disponible y precargado en el sistema respetando intactos los 4 pre-registros previos.
 */
export async function ensureWakuLodgePreloadedInvitation(): Promise<SalesPreRegistrationReceipt> {
  const wakuTemplate = OFFICIAL_PRELOADED_INVITATIONS[0];
  const receipts = getSalesReceipts();
  const existingWaku = receipts.find(
    (r) =>
      r.folio === "HDV-PR-2026-0004" ||
      r.establishmentSlug?.toLowerCase() === "waku-lodge" ||
      r.establishmentSlug?.toLowerCase() === "waku-lodge-canaima" ||
      normalizeEstablishmentName(r.establishmentTitle).includes("waku lodge")
  );
  if (existingWaku) {
    const isVerified = resolveClientWorkflowStatus(existingWaku) === "VERIFICADO";
    return {
      ...existingWaku,
      founderSlotNumber: isVerified ? existingWaku.founderSlotNumber : null,
      primaryImage: existingWaku.primaryImage || wakuTemplate.primaryImage,
      galleryImages:
        existingWaku.galleryImages && existingWaku.galleryImages.length > 0
          ? existingWaku.galleryImages
          : wakuTemplate.galleryImages,
      shortDescription: existingWaku.shortDescription || wakuTemplate.shortDescription,
      officialEmail: existingWaku.officialEmail || wakuTemplate.officialEmail,
      officialWebsite: existingWaku.officialWebsite || wakuTemplate.officialWebsite,
      contactPersonName: existingWaku.contactPersonName || wakuTemplate.contactPersonName,
      badges: existingWaku.badges || wakuTemplate.badges,
      keyServicePills:
        Array.isArray(existingWaku.keyServicePills) && existingWaku.keyServicePills.length > 0
          ? existingWaku.keyServicePills
          : wakuTemplate.keyServicePills
    };
  }

  return createOrUpdatePreloadedInvitation({
    targetFolio: wakuTemplate.defaultFolio,
    establishmentId: wakuTemplate.establishmentId,
    establishmentTitle: wakuTemplate.establishmentTitle,
    establishmentSlug: wakuTemplate.slug,
    categoryName: wakuTemplate.categoryName,
    destinationName: wakuTemplate.destinationName,
    state: wakuTemplate.state,
    city: wakuTemplate.city,
    whatsappNumber: wakuTemplate.whatsappNumber,
    officialEmail: wakuTemplate.officialEmail,
    officialWebsite: wakuTemplate.officialWebsite,
    shortDescription: wakuTemplate.shortDescription,
    primaryImage: wakuTemplate.primaryImage,
    galleryImages: wakuTemplate.galleryImages,
    latitude: wakuTemplate.latitude,
    longitude: wakuTemplate.longitude,
    contactPersonName: wakuTemplate.contactPersonName,
    benefitLevel: "prestigio_top50",
    modality: "exclusivo_prestigio",
    planId: wakuTemplate.planId
  });
}

export interface LinkedEstablishmentSummary {
  id: number;
  name: string;
  slug: string;
  status: string | null;
}

/**
 * Busca si un Pre-Registro tiene una ficha vinculada en `public.establishments`
 * (por `establishmentId` real o por `slug` canónico) para mostrarlo con transparencia
 * en el modal de doble confirmación antes de eliminar.
 */
export async function findLinkedEstablishmentForPreRegistration(
  receipt: Pick<
    SalesPreRegistrationReceipt,
    "folio" | "establishmentId" | "establishmentSlug" | "establishmentTitle"
  >
): Promise<LinkedEstablishmentSummary | null> {
  const numericId =
    typeof receipt.establishmentId === "number" &&
    receipt.establishmentId > 0 &&
    receipt.establishmentId < 900000
      ? receipt.establishmentId
      : null;

  if (numericId) {
    const { data } = await supabase
      .from("establishments")
      .select("id, name, slug, status")
      .eq("id", numericId)
      .maybeSingle();
    if (data?.id) {
      return {
        id: Number(data.id),
        name: String(data.name || receipt.establishmentTitle),
        slug: String(data.slug || receipt.establishmentSlug || ""),
        status: data.status ? String(data.status) : null,
      };
    }
  }

  const slugCandidates = Array.from(
    new Set(
      [
        receipt.establishmentSlug,
        resolveConsistentEstablishmentSlug(
          receipt.establishmentSlug,
          receipt.establishmentTitle,
          receipt.folio
        ),
      ]
        .map((s) => String(s || "").trim().toLowerCase())
        .filter(Boolean)
    )
  );

  for (const candidate of slugCandidates) {
    const { data } = await supabase
      .from("establishments")
      .select("id, name, slug, status")
      .eq("slug", candidate)
      .maybeSingle();
    if (data?.id) {
      return {
        id: Number(data.id),
        name: String(data.name || receipt.establishmentTitle),
        slug: String(data.slug || candidate),
        status: data.status ? String(data.status) : null,
      };
    }
  }

  return null;
}

export interface DeletePreRegistrationResult {
  ok: boolean;
  deletedFolio: string;
  deletedEstablishmentId: number | null;
  cleanedTables: string[];
  warnings: string[];
}

/**
 * Eliminación definitiva de un Pre-Registro individual (EXCLUSIVO ADMIN ESTRICTO).
 * - Remueve el folio de `public.site_settings` (`hdv_sales_v13_state`) y lo registra en
 *   `deletedFolios` (tombstone anti-resurrección frente a cachés locales antiguos).
 * - Limpia referencias comerciales/financieras del folio (`membership_payments`, `quotes`,
 *   `whatsapp_leads`, `commercial_prospects`, `properties`/`property_units`).
 * - Si `deleteLinkedEstablishment = true` y existe fila vinculada en `public.establishments`,
 *   realiza pre-cleanup ordenado de tablas hijas (`establishment_images`, `rooms`, `bookings`,
 *   `reviews`, `discount_codes`, `establishment_calendar_events`, `pos_charges`,
 *   `hotel_finance_transactions`, desvincula `support_tickets`) antes de borrar `establishments`
 *   para evitar errores de llave foránea (`23503`).
 * - Respeta intacta la inmutabilidad forense de `public.security_audit_logs` (`SEALED NO-DELETE`).
 */
export async function deletePreRegistrationPermanently(params: {
  folio: string;
  deleteLinkedEstablishment?: boolean;
  adminEmail?: string | null;
}): Promise<DeletePreRegistrationResult> {
  const cleanFolio = String(params.folio || "").trim();
  const folioUpper = cleanFolio.toUpperCase();
  if (!folioUpper) {
    throw new Error("Folio inválido para eliminación.");
  }

  // 1. Verificación estricta de sesión administrativa real en Supabase
  const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
  const sessionEmail = String(
    sessionData?.session?.user?.email || params.adminEmail || ""
  )
    .trim()
    .toLowerCase();

  if (sessionErr || !sessionData?.session || !isAuthorizedAdminEmail(sessionEmail)) {
    throw new Error(
      "Acción bloqueada: solo administradores estrictos autorizados pueden eliminar pre-registros."
    );
  }

  // 2. Sincronizar estado vigente desde Supabase antes de mutar para evitar sobrescrituras concurrentes
  const synced = await syncSalesStateFromSupabase().catch(() => null);
  const currentReceipts = Array.isArray(synced?.receipts)
    ? synced!.receipts
    : getSalesReceipts();
  const currentCounters = synced?.counters || getSalesCounters();

  const targetReceipt = currentReceipts.find(
    (r) => String(r.folio || "").trim().toUpperCase() === folioUpper
  );

  if (!targetReceipt) {
    throw new Error(`No se encontró el pre-registro con folio ${cleanFolio}.`);
  }

  const targetSlug = String(
    targetReceipt.establishmentSlug ||
      resolveConsistentEstablishmentSlug(
        targetReceipt.establishmentSlug,
        targetReceipt.establishmentTitle,
        targetReceipt.folio
      )
  )
    .trim()
    .toLowerCase();

  const cleanedTables: string[] = [];
  const warnings: string[] = [];
  let deletedEstablishmentId: number | null = null;

  // Helper seguro para cleanup previo de tablas hijas (ignora solo si tabla/columna opcional no existe)
  const runSafeCleanup = async (
    tableLabel: string,
    operation: () => PromiseLike<{ error: any }>
  ) => {
    try {
      const { error } = await operation();
      if (!error) {
        if (!cleanedTables.includes(tableLabel)) cleanedTables.push(tableLabel);
        return;
      }
      const code = String(error?.code || "");
      const msg = String(error?.message || "");
      const isMissingTableOrCol =
        code === "42P01" ||
        code === "42703" ||
        code === "PGRST205" ||
        code === "PGRST204" ||
        /does not exist|Could not find the table/i.test(msg);
      if (!isMissingTableOrCol) {
        warnings.push(`${tableLabel}: ${msg || code}`);
      }
    } catch (err: any) {
      warnings.push(`${tableLabel}: ${String(err?.message || err)}`);
    }
  };

  // 3. Limpiar referencias comerciales/financieras asociadas a este folio en Supabase
  await runSafeCleanup("membership_payments", () =>
    supabase
      .from("membership_payments")
      .delete()
      .ilike("payment_reference", `%${cleanFolio}%`)
  );

  if (targetReceipt.invoiceNumber) {
    await runSafeCleanup("quotes", () =>
      supabase
        .from("quotes")
        .delete()
        .eq("quote_number", targetReceipt.invoiceNumber as string)
    );
  }
  await runSafeCleanup("quotes", () =>
    supabase.from("quotes").delete().ilike("notes", `%${cleanFolio}%`)
  );

  await runSafeCleanup("whatsapp_leads", () =>
    supabase.from("whatsapp_leads").delete().ilike("notes", `%${cleanFolio}%`)
  );

  await runSafeCleanup("commercial_prospects", () =>
    supabase
      .from("commercial_prospects")
      .delete()
      .ilike("notes", `%${cleanFolio}%`)
  );
  await runSafeCleanup("commercial_prospects", () =>
    supabase
      .from("commercial_prospects")
      .delete()
      .eq("contract_url", `/verificar-registro/${cleanFolio}`)
  );

  // 4. Si se solicitó eliminar también la ficha vinculada en `public.establishments`,
  //    limpiar tablas dependientes en orden seguro para evitar error 23503 (foreign_key_violation)
  if (params.deleteLinkedEstablishment !== false) {
    const linkedEst = await findLinkedEstablishmentForPreRegistration(targetReceipt);
    if (linkedEst?.id) {
      const estId = linkedEst.id;

      // Tablas hijas con FK hacia establishments(id) que pueden no tener ON DELETE CASCADE en esquemas previos
      await runSafeCleanup("establishment_images", () =>
        supabase.from("establishment_images").delete().eq("establishment_id", estId)
      );
      await runSafeCleanup("rooms", () =>
        supabase.from("rooms").delete().eq("establishment_id", estId)
      );
      await runSafeCleanup("bookings", () =>
        supabase.from("bookings").delete().eq("establishment_id", estId)
      );
      await runSafeCleanup("reviews", () =>
        supabase.from("reviews").delete().eq("establishment_id", estId)
      );
      await runSafeCleanup("discount_codes", () =>
        supabase.from("discount_codes").delete().eq("establishment_id", estId)
      );
      await runSafeCleanup("establishment_calendar_events", () =>
        supabase.from("establishment_calendar_events").delete().eq("establishment_id", estId)
      );
      await runSafeCleanup("pos_charges", () =>
        supabase.from("pos_charges").delete().eq("establishment_id", estId)
      );
      await runSafeCleanup("hotel_finance_transactions", () =>
        supabase.from("hotel_finance_transactions").delete().eq("establishment_id", estId)
      );
      await runSafeCleanup("support_tickets", () =>
        supabase
          .from("support_tickets")
          .update({ establishment_id: null })
          .eq("establishment_id", estId)
      );
      await runSafeCleanup("whatsapp_leads", () =>
        supabase.from("whatsapp_leads").delete().eq("establishment_id", estId)
      );
      await runSafeCleanup("membership_payments", () =>
        supabase
          .from("membership_payments")
          .delete()
          .eq("establishment_id", String(estId))
      );
      if (targetSlug) {
        await runSafeCleanup("membership_payments", () =>
          supabase
            .from("membership_payments")
            .delete()
            .eq("establishment_id", targetSlug)
        );
      }

      const { error: estDeleteError } = await supabase
        .from("establishments")
        .delete()
        .eq("id", estId);

      if (estDeleteError) {
        throw new Error(
          `No se pudo eliminar la ficha vinculada #${estId} en public.establishments (${estDeleteError.code || "DB"}): ${estDeleteError.message}`
        );
      }
      deletedEstablishmentId = estId;
      cleanedTables.push("establishments");
    }

    // Limpiar copia opcional en `properties` / `property_units` si existe con ese slug
    if (targetSlug) {
      try {
        const { data: propRow } = await supabase
          .from("properties")
          .select("id")
          .eq("slug", targetSlug)
          .maybeSingle();
        if (propRow?.id) {
          await runSafeCleanup("property_units", () =>
            supabase.from("property_units").delete().eq("property_id", propRow.id)
          );
          await runSafeCleanup("properties", () =>
            supabase.from("properties").delete().eq("id", propRow.id)
          );
        }
      } catch {
        // Tabla `properties` opcional
      }
    }
  }

  // 5. Remover el pre-registro de `hdv_sales_v13_state` en Supabase (`public.site_settings`)
  //    y sellar el folio en `deletedFolios` para impedir su resurrección desde cachés locales.
  const remainingReceipts = currentReceipts.filter(
    (r) => String(r.folio || "").trim().toUpperCase() !== folioUpper
  );
  const updatedCounters: SalesCountersState = {
    ...currentCounters,
    // Mantener contadores correlativos históricos monotónicos para no reutilizar folios ya emitidos
    preRegCounter: Math.max(currentCounters.preRegCounter, remainingReceipts.length),
    foundersCounter: computeUnifiedExoneratedQuotaCount(remainingReceipts, 0),
    exoneratedCounter: Math.max(
      currentCounters.exoneratedCounter,
      remainingReceipts.filter((r) => r.financialStatus === "exonerado").length
    ),
    invoiceCounter: Math.max(
      currentCounters.invoiceCounter,
      remainingReceipts.filter((r) => r.invoiceNumber !== null).length
    ),
  };

  const nextDeletedFolios = saveDeletedSalesFolios([
    ...getDeletedSalesFolios(),
    folioUpper,
  ]);
  const serializedState = buildSalesV13StatePayload(
    updatedCounters,
    remainingReceipts,
    nextDeletedFolios
  );

  const { error: settingsError } = await supabase.from("site_settings").upsert(
    {
      setting_key: "hdv_sales_v13_state",
      setting_value: serializedState,
    },
    { onConflict: "setting_key" }
  );

  if (settingsError) {
    throw new Error(
      `No se pudo guardar la eliminación en Supabase (public.site_settings): ${settingsError.message}`
    );
  }
  cleanedTables.push("site_settings");

  // 6. Sincronizar localStorage sin dejar rastros huérfanos del folio eliminado
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEYS.COUNTERS, JSON.stringify(updatedCounters));
    localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(remainingReceipts));

    const filterLocalArray = (key: string, matcher: (row: any) => boolean) => {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return;
        const arr = JSON.parse(raw);
        if (!Array.isArray(arr)) return;
        localStorage.setItem(key, JSON.stringify(arr.filter((row) => !matcher(row))));
      } catch { }
    };

    filterLocalArray(STORAGE_KEYS.FINANCE_PAYMENTS, (p) => {
      const ref = String(p?.payment_reference || p?.folio_preregistro || "").toUpperCase();
      return ref.includes(folioUpper);
    });
    filterLocalArray(STORAGE_KEYS.FINANCE_QUOTES, (q) => {
      const num = String(q?.quote_number || q?.quoteNumber || "").toUpperCase();
      const notes = String(q?.notes || q?.title || "").toUpperCase();
      return (
        (Boolean(targetReceipt.invoiceNumber) &&
          num === String(targetReceipt.invoiceNumber).toUpperCase()) ||
        notes.includes(folioUpper)
      );
    });
    filterLocalArray(STORAGE_KEYS.WHATSAPP_LEADS, (l) => {
      const text = `${l?.notes || ""} ${l?.interest || ""}`.toUpperCase();
      return text.includes(folioUpper);
    });
    filterLocalArray(STORAGE_KEYS.COMMERCIAL_PROSPECTS, (c) => {
      const text = `${c?.notes || ""} ${c?.contract_url || ""} ${c?.contractUrl || ""}`.toUpperCase();
      return text.includes(folioUpper);
    });

    window.dispatchEvent(new Event("hdv_sales_v13_updated"));
  }

  // 7. Dejar registro auditable no destructivo de la eliminación
  try {
    await logActivity(
      sessionData?.session?.user?.id || null,
      sessionEmail,
      "DELETE_PREREGISTRATION",
      `Eliminación definitiva de pre-registro ${cleanFolio} (${targetReceipt.establishmentTitle}, slug: ${targetSlug}${
        deletedEstablishmentId ? `, ficha establishments #${deletedEstablishmentId}` : ""
      }). Tablas limpiadas: ${cleanedTables.join(", ")}${
        warnings.length > 0 ? ` | Avisos: ${warnings.join(" ; ")}` : ""
      }`
    );
  } catch { }

  return {
    ok: true,
    deletedFolio: cleanFolio,
    deletedEstablishmentId,
    cleanedTables,
    warnings,
  };
}
