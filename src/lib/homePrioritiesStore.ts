import { supabase } from "./supabase";
import type { Establishment } from "../components/layout/EstablishmentCard";
import {
  filterPublicEstablishmentsByPreRegistration,
  type SalesPreRegistrationReceipt,
} from "./salesDepartmentStore";

export type HomeEstablishmentBlockKey = "hoteles" | "posadas" | "complejos_servicios";
export type HomePriorityBlockKey = HomeEstablishmentBlockKey | "reportajes";

export const HOME_PRIORITY_SEATS_PER_BLOCK = 9;
export const HOME_PRIORITY_TOTAL_SEATS = 36;
export const HOME_PRIORITIES_SETTING_KEY = "hdv_home_priority_seats_v1";
export const HOME_PRIORITIES_LOCAL_KEY = "hdv_home_priority_seats_v1";

export const DEFAULT_REPORTAJES_PRIORITY_SEATS: HomePrioritySeatEntry[] = [
  {
    id: 24,
    slug: "guia-de-viaje-a-la-isla-de-margarita-vuelos-ferries-y-hoteles-de-lujo",
    name: "Guía de Viaje a la Isla de Margarita: Vuelos, Ferries y Hoteles de Lujo",
    categorySlug: "reportajes",
    categoryName: "Reportaje & Guía",
  },
  {
    id: 8,
    slug: "guia-salto-angel-canaima",
    name: "Guía Completa para Visitar el Salto Ángel en Canaima",
    categorySlug: "reportajes",
    categoryName: "Reportaje & Guía",
  },
  {
    id: 21,
    slug: "guia-de-viaje-a-morrocoy-posadas-exclusivas-vuelos-y-rutas-via-maiquetia",
    name: "Guía de Viaje a Morrocoy: Posadas Exclusivas, Vuelos y Rutas Vía Maiquetía",
    categorySlug: "reportajes",
    categoryName: "Reportaje & Guía",
  },
  {
    id: 23,
    slug: "viajar-a-merida-desde-el-extranjero-guia-de-vuelos-a-el-vigia-y-los-andes",
    name: "Viajar a Mérida desde el Extranjero: Guía de Vuelos a El Vigía y los Andes",
    categorySlug: "reportajes",
    categoryName: "Reportaje & Guía",
  },
  {
    id: 25,
    slug: "guia-para-viajar-a-los-llanos-venezolanos-hatos-safaris-y-rutas-via-maiquetia",
    name: "Guía para Viajar a los Llanos Venezolanos: Hatos, Safaris y Rutas Vía Maiquetía",
    categorySlug: "reportajes",
    categoryName: "Reportaje & Guía",
  },
  {
    id: 49,
    slug: "joyas-de-la-hoteleria-venezolana-historia-vanguardia-y-naturaleza",
    name: "Joyas de la Hotelería Venezolana: Historia, Vanguardia y Naturaleza",
    categorySlug: "reportajes",
    categoryName: "Reportaje & Guía",
  },
  {
    id: 202,
    slug: "guia-sierra-de-la-culata-paramo-valle-hermoso-posadas-merida",
    name: "Guía del Parque Nacional Sierra de La Culata y Valle Hermoso: Glaciares, Frailejones Gigantes, Paseos a Caballo y Cabañas de Altura en Mérida",
    categorySlug: "reportajes",
    categoryName: "Reportaje & Guía",
  },
  {
    id: 204,
    slug: "guia-chichiriviche-de-la-costa-buceo-puerto-cruz-posadas-la-guaira",
    name: "Guía de Chichiriviche de la Costa y Puerto Cruz: La Meca del Buceo Submarino, Playas Escondidas y Posadas Acogedoras en La Guaira",
    categorySlug: "reportajes",
    categoryName: "Reportaje & Guía",
  },
  {
    id: 203,
    slug: "guia-golfo-de-cariaco-aguas-de-moises-aguas-calientes-posadas-sucre",
    name: "Guía del Golfo de Cariaco y Aguas de Moisés: Pozas Termales Azules, Cascadas, Manantiales y Posadas Exóticas en Sucre",
    categorySlug: "reportajes",
    categoryName: "Reportaje & Guía",
  },
];

export interface HomePrioritySeatEntry {
  slug: string;
  id?: number | null;
  name: string;
  categorySlug?: string;
  categoryName?: string;
}

export interface HomePrioritySeatsConfig {
  version: 1;
  updatedAt: string;
  blockConfigured: Record<HomePriorityBlockKey, boolean>;
  blocks: Record<HomePriorityBlockKey, Array<HomePrioritySeatEntry | null>>;
}

export interface HomeBlockMeta {
  key: HomePriorityBlockKey;
  number: 1 | 2 | 3 | 4;
  title: string;
  shortTitle: string;
  eyebrow: string;
  description: string;
  accentHex: string;
  ctaLabel: string;
  ctaHref: string;
  allowedDescription: string;
  entityType: "establishment" | "blog";
}

export interface HomeEstablishmentBlockMeta extends HomeBlockMeta {
  key: HomeEstablishmentBlockKey;
  number: 1 | 2 | 3;
  entityType: "establishment";
}

export const HOME_ESTABLISHMENT_BLOCKS_META: HomeEstablishmentBlockMeta[] = [
  {
    key: "hoteles",
    number: 1,
    title: "Hoteles y Resorts en Venezuela",
    shortTitle: "Hoteles y Resorts",
    eyebrow: "Bloque 1 · Hoteles y Resorts",
    description:
      "Hoteles ejecutivos, resorts y hospedajes de alta categoría con reserva directa sin intermediarios.",
    accentHex: "#FF0096",
    ctaLabel: "Ver todos los hoteles y resorts",
    ctaHref: "/establecimientos?category=hoteles",
    allowedDescription:
      "Solo establecimientos de categoría Hoteles y Resorts habilitados en el inventario de pre-registro",
    entityType: "establishment",
  },
  {
    key: "posadas",
    number: 2,
    title: "Posadas Boutique",
    shortTitle: "Posadas Boutique",
    eyebrow: "Bloque 2 · Posadas Boutique",
    description:
      "Posadas boutique, hostales y refugios con identidad local verificados en los mejores destinos del país.",
    accentHex: "#00C8D4",
    ctaLabel: "Ver todas las posadas",
    ctaHref: "/establecimientos?category=posadas",
    allowedDescription:
      "Solo establecimientos de categoría Posadas habilitados en el inventario de pre-registro",
    entityType: "establishment",
  },
  {
    key: "complejos_servicios",
    number: 3,
    title: "Complejos Turísticos, Gastronomía & Otros",
    shortTitle: "Complejos, Gastronomía & Otros",
    eyebrow: "Bloque 3 · Complejos, Gastronomía & Otros",
    description:
      "Complejos turísticos, restaurantes, parques acuáticos, agencias de viajes, alquiler de yates, carros, marinas y más.",
    accentHex: "#9B00CC",
    ctaLabel: "Explorar complejos y servicios",
    ctaHref: "/establecimientos",
    allowedDescription:
      "Complejos turísticos, restaurantes, parques acuáticos, agencias, yates, carros, marinas y demás categorías (excepto hoteles, resorts y posadas) en inventario de pre-registro",
    entityType: "establishment",
  },
];

export const HOME_REPORTAJES_BLOCK_META: HomeBlockMeta = {
  key: "reportajes",
  number: 4,
  title: "Consejos de Turismo & Guías / Reportajes",
  shortTitle: "Reportajes & Guías",
  eyebrow: "Bloque 4 · Consejos de Turismo & Guías",
  description:
    "Reportajes editoriales y guías turísticas con fotografía realista que se muestran en la sección Consejos de Turismo & Guías del Home.",
  accentHex: "#D4AF37",
  ctaLabel: "Ver todos los reportajes",
  ctaHref: "/blog",
  allowedDescription:
    "Reportajes publicados en el blog editorial (blog_posts con estado published)",
  entityType: "blog",
};

export const HOME_PRIORITY_BLOCKS_META: HomeBlockMeta[] = [
  ...HOME_ESTABLISHMENT_BLOCKS_META,
  HOME_REPORTAJES_BLOCK_META,
];

function createEmptySeats(): Array<HomePrioritySeatEntry | null> {
  return Array.from({ length: HOME_PRIORITY_SEATS_PER_BLOCK }, () => null);
}

export function createDefaultReportajesSeats(): Array<HomePrioritySeatEntry | null> {
  const seats = createEmptySeats();
  for (let i = 0; i < Math.min(HOME_PRIORITY_SEATS_PER_BLOCK, DEFAULT_REPORTAJES_PRIORITY_SEATS.length); i++) {
    seats[i] = { ...DEFAULT_REPORTAJES_PRIORITY_SEATS[i] };
  }
  return seats;
}

export function createEmptyHomePriorityConfig(): HomePrioritySeatsConfig {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    blockConfigured: {
      hoteles: false,
      posadas: false,
      complejos_servicios: false,
      reportajes: true,
    },
    blocks: {
      hoteles: createEmptySeats(),
      posadas: createEmptySeats(),
      complejos_servicios: createEmptySeats(),
      reportajes: createDefaultReportajesSeats(),
    },
  };
}

function normalizeText(value?: string | null): string {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

const EXPLICIT_BLOCK_3_SLUGS = new Set([
  "complejos",
  "complejos-turisticos",
  "restaurantes",
  "restaurante",
  "gastronomia",
  "parques",
  "parques-nacionales",
  "parques-acuaticos",
  "marinas",
  "yates",
  "alquiler-de-yates",
  "carros",
  "alquiler-de-carros",
  "agencias",
  "agencias-de-viajes",
  "sitios",
  "sitios-turisticos",
  "farmacias",
  "markets",
  "servicios",
  "beach-club",
  "entertainment corporation",
  "zoologicos-acuarios-parques-tematicos",
  "zoologicos-y-acuarios",
  "zoologicos",
  "acuarios",
]);

/**
 * Clasifica de forma estricta cada establecimiento en uno de los 3 bloques del Home:
 * - hoteles: Hoteles y Resorts
 * - posadas: solo posadas / hostales
 * - complejos_servicios: todo el resto del directorio
 */
export function classifyEstablishmentBlock(est: {
  category_slug?: string | null;
  categorySlug?: string | null;
  category_name?: string | null;
  categoryName?: string | null;
}): HomeEstablishmentBlockKey {
  const slug = normalizeText(est.category_slug ?? est.categorySlug);
  const name = normalizeText(est.category_name ?? est.categoryName);

  if (
    slug === "posadas" ||
    slug === "posada" ||
    slug === "posadas-boutique" ||
    slug === "hostales" ||
    name.includes("posada") ||
    name.includes("hostal")
  ) {
    return "posadas";
  }

  if (
    slug === "hoteles" ||
    slug === "hotel" ||
    slug === "hoteles-boutique" ||
    slug === "resort" ||
    slug === "resorts" ||
    slug === "hotel-resort" ||
    slug === "hoteles-resorts" ||
    name.includes("hotel") ||
    name.includes("resort")
  ) {
    return "hoteles";
  }

  if (slug && EXPLICIT_BLOCK_3_SLUGS.has(slug)) {
    return "complejos_servicios";
  }

  return "complejos_servicios";
}

function sanitizeSeatArray(raw: unknown): Array<HomePrioritySeatEntry | null> {
  const result = createEmptySeats();
  if (!Array.isArray(raw)) return result;

  const seenSlugs = new Set<string>();
  for (let i = 0; i < HOME_PRIORITY_SEATS_PER_BLOCK; i++) {
    const entry = raw[i];
    if (!entry || typeof entry !== "object") continue;
    const rec = entry as Record<string, unknown>;
    const slug = String(rec.slug || "").trim();
    if (!slug || seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);
    result[i] = {
      slug,
      id: typeof rec.id === "number" ? rec.id : null,
      name: String(rec.name || slug).trim(),
      categorySlug: typeof rec.categorySlug === "string" ? rec.categorySlug : undefined,
      categoryName: typeof rec.categoryName === "string" ? rec.categoryName : undefined,
    };
  }
  return result;
}

export function sanitizeHomePriorityConfig(raw: unknown): HomePrioritySeatsConfig {
  const empty = createEmptyHomePriorityConfig();
  if (!raw || typeof raw !== "object") return empty;
  const obj = raw as Record<string, unknown>;
  const rawBlocks = (obj.blocks && typeof obj.blocks === "object"
    ? obj.blocks
    : {}) as Record<string, unknown>;
  const rawConfigured = (obj.blockConfigured && typeof obj.blockConfigured === "object"
    ? obj.blockConfigured
    : {}) as Record<string, unknown>;

  const hoteles = sanitizeSeatArray(rawBlocks.hoteles);
  const posadas = sanitizeSeatArray(rawBlocks.posadas);
  const complejos_servicios = sanitizeSeatArray(rawBlocks.complejos_servicios);
  const hasPersistedReportajes =
    Object.prototype.hasOwnProperty.call(rawBlocks, "reportajes") ||
    typeof rawConfigured.reportajes === "boolean";
  const reportajes = hasPersistedReportajes
    ? sanitizeSeatArray(rawBlocks.reportajes)
    : createDefaultReportajesSeats();

  return {
    version: 1,
    updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : empty.updatedAt,
    blockConfigured: {
      hoteles:
        typeof rawConfigured.hoteles === "boolean"
          ? rawConfigured.hoteles
          : hoteles.some(Boolean),
      posadas:
        typeof rawConfigured.posadas === "boolean"
          ? rawConfigured.posadas
          : posadas.some(Boolean),
      complejos_servicios:
        typeof rawConfigured.complejos_servicios === "boolean"
          ? rawConfigured.complejos_servicios
          : complejos_servicios.some(Boolean),
      reportajes:
        typeof rawConfigured.reportajes === "boolean"
          ? rawConfigured.reportajes
          : reportajes.some(Boolean),
    },
    blocks: {
      hoteles,
      posadas,
      complejos_servicios,
      reportajes,
    },
  };
}

/**
 * Migra de forma no destructiva prioridades heredadas de establishments.homepage_priority (1..9)
 * cuando todavía no existe el mapa JSONB en site_settings.
 */
export function buildInitialConfigFromLegacyEstablishments(
  establishments: Array<{
    id?: number | null;
    slug: string;
    name: string;
    category_slug?: string | null;
    categorySlug?: string | null;
    category_name?: string | null;
    categoryName?: string | null;
    homepage_priority?: number | null;
    homepagePriority?: number | null;
  }>
): HomePrioritySeatsConfig {
  const cfg = createEmptyHomePriorityConfig();
  for (const est of establishments) {
    const prio = est.homepage_priority ?? est.homepagePriority ?? null;
    if (typeof prio !== "number" || prio < 1 || prio > HOME_PRIORITY_SEATS_PER_BLOCK) {
      continue;
    }
    const blockKey = classifyEstablishmentBlock(est);
    const idx = prio - 1;
    if (!cfg.blocks[blockKey][idx] && !cfg.blocks[blockKey].some((s) => s?.slug === est.slug)) {
      cfg.blocks[blockKey][idx] = {
        slug: est.slug,
        id: typeof est.id === "number" ? est.id : null,
        name: est.name,
        categorySlug: est.category_slug ?? est.categorySlug ?? undefined,
        categoryName: est.category_name ?? est.categoryName ?? undefined,
      };
      cfg.blockConfigured[blockKey] = true;
    }
  }
  return cfg;
}

export function readLocalHomePriorityConfig(): HomePrioritySeatsConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(HOME_PRIORITIES_LOCAL_KEY);
    if (!raw) return null;
    return sanitizeHomePriorityConfig(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function writeLocalHomePriorityConfig(config: HomePrioritySeatsConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HOME_PRIORITIES_LOCAL_KEY, JSON.stringify(config));
    window.dispatchEvent(new Event("hdv_home_priorities_updated"));
  } catch {
    // Ignorar errores de cuota/modo privado
  }
}

export async function fetchHomePriorityConfig(): Promise<HomePrioritySeatsConfig | null> {
  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("setting_value")
      .eq("setting_key", HOME_PRIORITIES_SETTING_KEY)
      .maybeSingle();

    if (!error && data?.setting_value) {
      const parsed =
        typeof data.setting_value === "string"
          ? JSON.parse(data.setting_value)
          : data.setting_value;
      const clean = sanitizeHomePriorityConfig(parsed);
      writeLocalHomePriorityConfig(clean);
      return clean;
    }
  } catch (err) {
    console.warn("No se pudo leer hdv_home_priority_seats_v1 desde site_settings:", err);
  }
  return readLocalHomePriorityConfig();
}

/**
 * Persiste el mapa 3×9 en site_settings (JSONB serializado) y mantiene sincronizada
 * la columna legacy establishments.homepage_priority / is_featured para fichas reales de DB.
 */
export async function saveHomePriorityConfig(
  config: HomePrioritySeatsConfig,
  allDbEstablishments?: Array<{ id: number; slug: string; homepagePriority?: number | null }>
): Promise<{ ok: boolean; error?: string }> {
  const sanitized: HomePrioritySeatsConfig = {
    ...sanitizeHomePriorityConfig(config),
    updatedAt: new Date().toISOString(),
  };

  writeLocalHomePriorityConfig(sanitized);

  // 1. Guardar en site_settings (fuente de verdad retrocompatible, sin migraciones SQL)
  const serialized = JSON.stringify(sanitized);
  let settingErr: any = null;
    const res1 = await supabase.from("site_settings").upsert(
    {
      setting_key: HOME_PRIORITIES_SETTING_KEY,
      setting_value: serialized,
      setting_label: "Mapa de Prioridades de Portada (4 Bloques x 9 Puestos)",
      setting_group: "homepage_priorities",
    },
    { onConflict: "setting_key" }
  );
  if (res1.error) {
    const res2 = await supabase.from("site_settings").upsert(
      {
        setting_key: HOME_PRIORITIES_SETTING_KEY,
        setting_value: serialized,
      },
      { onConflict: "setting_key" }
    );
    settingErr = res2.error;
  }

  // 2. Sincronizar establishments.homepage_priority / is_featured de forma no destructiva
  if (Array.isArray(allDbEstablishments) && allDbEstablishments.length > 0) {
    const desiredPriorityById = new Map<number, number>();
    const dbBySlug = new Map<string, number>();
    for (const row of allDbEstablishments) {
      if (row.id > 0 && row.id < 900000) {
        dbBySlug.set(row.slug, row.id);
      }
    }

    (["hoteles", "posadas", "complejos_servicios"] as HomeEstablishmentBlockKey[]).forEach(
      (blockKey) => {
        sanitized.blocks[blockKey].forEach((seat, idx) => {
          if (!seat) return;
          const dbId =
            typeof seat.id === "number" && seat.id > 0 && seat.id < 900000
              ? seat.id
              : dbBySlug.get(seat.slug);
          if (dbId) {
            desiredPriorityById.set(dbId, idx + 1);
          }
        });
      }
    );

    const updates: Array<PromiseLike<unknown>> = [];
    for (const row of allDbEstablishments) {
      if (row.id <= 0 || row.id >= 900000) continue;
      const nextPrio = desiredPriorityById.get(row.id) ?? null;
      const currPrio = row.homepagePriority ?? null;
      if (nextPrio !== currPrio) {
        updates.push(
          supabase
            .from("establishments")
            .update({
              homepage_priority: nextPrio,
            })
            .eq("id", row.id)
        );
      }
    }
    if (updates.length > 0) {
      await Promise.allSettled(updates);
    }
  }

  if (settingErr) {
    return {
      ok: false,
      error: settingErr.message || "Error guardando prioridades en Supabase site_settings.",
    };
  }
  return { ok: true };
}

/**
 * Resuelve los hasta 9 establecimientos por bloque para el Home Público:
 * - Si el bloque fue configurado en /admin/prioridades, devuelve ESTRICTAMENTE
 *   los puestos ocupados en su orden exacto (#1..#9), sin tarjetas vacías ni rellenos.
 * - Si el bloque aún no tiene configuración guardada, usa el orden natural de las
 *   fichas disponibles de esa categoría (priorizando homepage_priority legacy 1..9),
 *   máximo 9 tarjetas, sin tarjetas vacías.
 */
export function resolveHomeBlocksForPublic(
  allEstablishments: Establishment[],
  config: HomePrioritySeatsConfig | null,
  receiptsOverride?: SalesPreRegistrationReceipt[] | null
): Record<HomeEstablishmentBlockKey, Establishment[]> {
  // Blindaje global: solo establecimientos habilitados en el inventario de pre-registro
  const eligibleEstablishments = filterPublicEstablishmentsByPreRegistration(
    allEstablishments,
    receiptsOverride
  );
  const bySlug = new Map<string, Establishment>();
  const bySlugLower = new Map<string, Establishment>();
  const byId = new Map<number, Establishment>();
  const byNormalizedName = new Map<string, Establishment>();
  const grouped: Record<HomeEstablishmentBlockKey, Establishment[]> = {
    hoteles: [],
    posadas: [],
    complejos_servicios: [],
  };

  for (const est of eligibleEstablishments) {
    if (!est || !est.slug) continue;
    const trimmedSlug = est.slug.trim();
    const lowerSlug = trimmedSlug.toLowerCase();
    bySlug.set(trimmedSlug, est);
    if (!bySlugLower.has(lowerSlug)) bySlugLower.set(lowerSlug, est);
    if (typeof est.id === "number") {
      // Priorizar registros reales de DB (< 900000) si hubiera colisión
      if (!byId.has(est.id) || (est.id > 0 && est.id < 900000)) {
        byId.set(est.id, est);
      }
    }
    const normName = normalizeText(est.name);
    if (normName && !byNormalizedName.has(normName)) {
      byNormalizedName.set(normName, est);
    }
    const blockKey = classifyEstablishmentBlock(est);
    grouped[blockKey].push(est);
  }

  const effectiveConfig =
    config || buildInitialConfigFromLegacyEstablishments(eligibleEstablishments);

  const resolveBlock = (blockKey: HomeEstablishmentBlockKey): Establishment[] => {
    const seats = effectiveConfig.blocks[blockKey] || [];
    const hasOccupiedSeats = seats.some(Boolean);
    const isExplicitlyConfigured =
      Boolean(effectiveConfig.blockConfigured?.[blockKey]) || hasOccupiedSeats;

    if (isExplicitlyConfigured) {
      const ordered: Establishment[] = [];
      const seen = new Set<string>();
      for (const seat of seats) {
        if (!seat) continue;
        const cleanSeatSlug = String(seat.slug || "").trim();
        const lowerSeatSlug = cleanSeatSlug.toLowerCase();
        const normSeatName = normalizeText(seat.name);
        const matched =
          bySlug.get(cleanSeatSlug) ||
          bySlugLower.get(lowerSeatSlug) ||
          (typeof seat.id === "number" ? byId.get(seat.id) : undefined) ||
          (normSeatName ? byNormalizedName.get(normSeatName) : undefined);
        if (!matched) continue;
        const matchedKey = matched.slug.trim().toLowerCase();
        if (seen.has(matchedKey)) continue;
        seen.add(matchedKey);
        ordered.push(matched);
        if (ordered.length >= HOME_PRIORITY_SEATS_PER_BLOCK) break;
      }
      return ordered;
    }

    // Sin configuración explícita aún para este bloque: ordenar por homepage_priority legacy y luego featured/rating
    const pool = [...grouped[blockKey]].sort((a, b) => {
      const aPrio =
        typeof a.homepage_priority === "number" && a.homepage_priority >= 1
          ? a.homepage_priority
          : 999;
      const bPrio =
        typeof b.homepage_priority === "number" && b.homepage_priority >= 1
          ? b.homepage_priority
          : 999;
      if (aPrio !== bPrio) return aPrio - bPrio;
      if (Boolean(a.is_featured) !== Boolean(b.is_featured)) {
        return a.is_featured ? -1 : 1;
      }
      return (b.rating_avg || 0) - (a.rating_avg || 0);
    });

    return pool.slice(0, HOME_PRIORITY_SEATS_PER_BLOCK);
  };

  return {
    hoteles: resolveBlock("hoteles"),
    posadas: resolveBlock("posadas"),
    complejos_servicios: resolveBlock("complejos_servicios"),
  };
}

/**
 * Devuelve la lista completa de establecimientos ordenada colocando primero, en orden estricto,
 * los puestos configurados en /admin/prioridades (Bloque 1 #1..#9, Bloque 2 #1..#9, Bloque 3 #1..#9)
 * y a continuación el resto del catálogo ordenado por homepage_priority / is_featured / rating.
 */
export function orderEstablishmentsByHomePriorities(
  allEstablishments: Establishment[],
  config: HomePrioritySeatsConfig | null,
  receiptsOverride?: SalesPreRegistrationReceipt[] | null
): Establishment[] {
  if (!Array.isArray(allEstablishments) || allEstablishments.length === 0) return [];
  const eligible = filterPublicEstablishmentsByPreRegistration(
    allEstablishments,
    receiptsOverride
  );
  if (eligible.length === 0) return [];
  const blocks = resolveHomeBlocksForPublic(eligible, config, receiptsOverride);
  const ordered: Establishment[] = [];
  const seen = new Set<string>();

  const pushUnique = (est: Establishment) => {
    if (!est || !est.slug) return;
    const key = est.slug.trim().toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    ordered.push(est);
  };

  // 1. Puestos explícitos / prioritarios de los 3 bloques en orden exacto (#1..#9)
  (["hoteles", "posadas", "complejos_servicios"] as HomeEstablishmentBlockKey[]).forEach(
    (blockKey) => {
      for (const est of blocks[blockKey]) {
        pushUnique(est);
      }
    }
  );

  // 2. Resto del catálogo elegible (en inventario de pre-registro) ordenado de forma determinística
  const remainder = eligible
    .filter((est) => est?.slug && !seen.has(est.slug.trim().toLowerCase()))
    .sort((a, b) => {
      const aPrio =
        typeof a.homepage_priority === "number" && a.homepage_priority >= 1
          ? a.homepage_priority
          : 999;
      const bPrio =
        typeof b.homepage_priority === "number" && b.homepage_priority >= 1
          ? b.homepage_priority
          : 999;
      if (aPrio !== bPrio) return aPrio - bPrio;
      if (Boolean(a.is_featured) !== Boolean(b.is_featured)) {
        return a.is_featured ? -1 : 1;
      }
      return (b.rating_avg || 0) - (a.rating_avg || 0);
    });

  for (const est of remainder) {
    pushUnique(est);
  }

  return ordered;
}

/**
 * Resuelve hasta 9 reportajes publicados para la sección "Consejos de Turismo & Guías" del Home
 * respetando el orden exacto de Puesto #1..#9 configurado en /admin/prioridades (Bloque 4),
 * sin tarjetas vacías ni duplicados.
 */
export function resolveHomeReportajesForPublic<
  T extends {
    id: number;
    slug: string;
    title: string;
    published_at?: string | null;
    created_at?: string | null;
  }
>(allPosts: T[], config: HomePrioritySeatsConfig | null): T[] {
  if (!Array.isArray(allPosts) || allPosts.length === 0) return [];

  const bySlug = new Map<string, T>();
  const bySlugLower = new Map<string, T>();
  const byId = new Map<number, T>();
  const byNormTitle = new Map<string, T>();

  for (const post of allPosts) {
    if (!post || !post.slug) continue;
    const cleanSlug = post.slug.trim();
    const lowerSlug = cleanSlug.toLowerCase();
    bySlug.set(cleanSlug, post);
    if (!bySlugLower.has(lowerSlug)) bySlugLower.set(lowerSlug, post);
    if (typeof post.id === "number" && !byId.has(post.id)) byId.set(post.id, post);
    const normTitle = normalizeText(post.title);
    if (normTitle && !byNormTitle.has(normTitle)) byNormTitle.set(normTitle, post);
  }

  const effectiveSeats = config?.blocks?.reportajes ?? createDefaultReportajesSeats();
  const hasOccupiedSeats = effectiveSeats.some(Boolean);
  const isConfigured =
    config === null ? true : Boolean(config.blockConfigured?.reportajes) || hasOccupiedSeats;

  if (isConfigured) {
    const ordered: T[] = [];
    const seen = new Set<string>();
    for (const seat of effectiveSeats) {
      if (!seat) continue;
      const cleanSeatSlug = String(seat.slug || "").trim();
      const lowerSeatSlug = cleanSeatSlug.toLowerCase();
      const normSeatName = normalizeText(seat.name);
      const matched =
        bySlug.get(cleanSeatSlug) ||
        bySlugLower.get(lowerSeatSlug) ||
        (typeof seat.id === "number" ? byId.get(seat.id) : undefined) ||
        (normSeatName ? byNormTitle.get(normSeatName) : undefined);
      if (!matched) continue;
      const key = matched.slug.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      ordered.push(matched);
      if (ordered.length >= HOME_PRIORITY_SEATS_PER_BLOCK) break;
    }
    return ordered;
  }

  return allPosts.slice(0, HOME_PRIORITY_SEATS_PER_BLOCK);
}
