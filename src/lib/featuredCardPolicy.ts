import { useEffect, useState } from "react";
import { supabase } from "./supabase";

/**
 * Regla oficial de estilo de Ficha Destacada vs. Ficha Normal (blanca):
 * - Valoración <= 4.4 (o sin calificación): ficha normal/blanca por defecto,
 *   salvo que exista una excepción explícita configurada para ese establecimiento.
 * - Valoración >= 4.5: habilitada para estilo destacado según la lógica del catálogo/destacados.
 */
export const FEATURED_CARD_MIN_RATING = 4.5;
export const FEATURED_EXCEPTIONS_SETTING_KEY = "hdv_featured_card_exceptions_v1";
export const FEATURED_EXCEPTIONS_LOCAL_KEY = "hdv_featured_card_exceptions_v1";
export const FEATURED_EXCEPTIONS_UPDATED_EVENT = "hdv_featured_exceptions_updated";

export interface FeaturedCardExceptionEntry {
  slug: string;
  id?: number | null;
  name?: string;
  enabledAt: string;
  reason?: string;
}

export interface FeaturedCardExceptionsConfig {
  version: 1;
  updatedAt: string;
  bySlug: Record<string, FeaturedCardExceptionEntry>;
}

export interface FeaturedCardCandidate {
  id?: number | null;
  slug?: string | null;
  name?: string | null;
  rating_avg?: number | string | null;
  is_featured?: boolean | null;
  has_hdv_seal?: boolean | null;
  membership_tier?: string | null;
  featured_exception?: boolean | null;
  features?: any;
}

function createEmptyExceptionsConfig(): FeaturedCardExceptionsConfig {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    bySlug: {},
  };
}

function normalizeSlugKey(slug?: string | null): string {
  return String(slug || "").trim().toLowerCase();
}

export function sanitizeFeaturedCardExceptionsConfig(raw: unknown): FeaturedCardExceptionsConfig {
  const empty = createEmptyExceptionsConfig();
  if (!raw || typeof raw !== "object") return empty;
  const obj = raw as Record<string, unknown>;
  const rawBySlug =
    obj.bySlug && typeof obj.bySlug === "object"
      ? (obj.bySlug as Record<string, unknown>)
      : {};

  const bySlug: Record<string, FeaturedCardExceptionEntry> = {};
  for (const [k, val] of Object.entries(rawBySlug)) {
    const cleanKey = normalizeSlugKey(k);
    if (!cleanKey || !val || typeof val !== "object") continue;
    const rec = val as Record<string, unknown>;
    bySlug[cleanKey] = {
      slug: normalizeSlugKey(typeof rec.slug === "string" ? rec.slug : cleanKey),
      id: typeof rec.id === "number" ? rec.id : null,
      name: typeof rec.name === "string" ? rec.name : undefined,
      enabledAt:
        typeof rec.enabledAt === "string" ? rec.enabledAt : empty.updatedAt,
      reason: typeof rec.reason === "string" ? rec.reason : undefined,
    };
  }

  return {
    version: 1,
    updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : empty.updatedAt,
    bySlug,
  };
}

let inMemoryExceptionsCache: FeaturedCardExceptionsConfig | null = null;
let inFlightExceptionsPromise: Promise<FeaturedCardExceptionsConfig> | null = null;

export function readLocalFeaturedCardExceptions(): FeaturedCardExceptionsConfig {
  if (inMemoryExceptionsCache) return inMemoryExceptionsCache;
  if (typeof window === "undefined") return createEmptyExceptionsConfig();
  try {
    const raw = window.localStorage.getItem(FEATURED_EXCEPTIONS_LOCAL_KEY);
    if (!raw) return createEmptyExceptionsConfig();
    const clean = sanitizeFeaturedCardExceptionsConfig(JSON.parse(raw));
    inMemoryExceptionsCache = clean;
    return clean;
  } catch {
    return createEmptyExceptionsConfig();
  }
}

export function writeLocalFeaturedCardExceptions(config: FeaturedCardExceptionsConfig): void {
  const clean = sanitizeFeaturedCardExceptionsConfig(config);
  inMemoryExceptionsCache = clean;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FEATURED_EXCEPTIONS_LOCAL_KEY, JSON.stringify(clean));
    window.dispatchEvent(new Event(FEATURED_EXCEPTIONS_UPDATED_EVENT));
  } catch {
    // Ignorar errores de cuota/modo privado
  }
}

export async function fetchFeaturedCardExceptions(
  forceRefresh = false
): Promise<FeaturedCardExceptionsConfig> {
  if (!forceRefresh && inFlightExceptionsPromise) {
    return inFlightExceptionsPromise;
  }

  const run = async (): Promise<FeaturedCardExceptionsConfig> => {
    try {
      const { data, error } = await supabase
        .from("site_settings")
        .select("setting_value")
        .eq("setting_key", FEATURED_EXCEPTIONS_SETTING_KEY)
        .maybeSingle();

      if (!error && data?.setting_value) {
        const parsed =
          typeof data.setting_value === "string"
            ? JSON.parse(data.setting_value)
            : data.setting_value;
        const clean = sanitizeFeaturedCardExceptionsConfig(parsed);
        writeLocalFeaturedCardExceptions(clean);
        return clean;
      }
    } catch (err) {
      console.warn("Aviso leyendo excepciones de ficha destacada:", err);
    }
    return readLocalFeaturedCardExceptions();
  };

  inFlightExceptionsPromise = run().finally(() => {
    inFlightExceptionsPromise = null;
  });
  return inFlightExceptionsPromise;
}

export async function saveFeaturedCardExceptions(
  config: FeaturedCardExceptionsConfig
): Promise<{ ok: boolean; config: FeaturedCardExceptionsConfig; error?: string }> {
  const sanitized: FeaturedCardExceptionsConfig = {
    ...sanitizeFeaturedCardExceptionsConfig(config),
    updatedAt: new Date().toISOString(),
  };

  writeLocalFeaturedCardExceptions(sanitized);

  const serialized = JSON.stringify(sanitized);
  let settingErr: any = null;
  const res1 = await supabase.from("site_settings").upsert(
    {
      setting_key: FEATURED_EXCEPTIONS_SETTING_KEY,
      setting_value: serialized,
      setting_label: "Excepciones Explícitas de Ficha Destacada (rating <= 4.4)",
      setting_group: "featured_cards",
    },
    { onConflict: "setting_key" }
  );

  if (res1.error) {
    const res2 = await supabase.from("site_settings").upsert(
      {
        setting_key: FEATURED_EXCEPTIONS_SETTING_KEY,
        setting_value: serialized,
      },
      { onConflict: "setting_key" }
    );
    settingErr = res2.error;
  }

  if (settingErr) {
    return {
      ok: false,
      config: sanitized,
      error: settingErr.message || "Error guardando excepciones de ficha destacada en Supabase.",
    };
  }
  return { ok: true, config: sanitized };
}

export async function toggleFeaturedCardException(target: {
  slug: string;
  id?: number | null;
  name?: string;
  enabled: boolean;
  reason?: string;
}): Promise<{ ok: boolean; config: FeaturedCardExceptionsConfig; error?: string }> {
  const current = await fetchFeaturedCardExceptions();
  const cleanSlug = normalizeSlugKey(target.slug);
  const nextBySlug: Record<string, FeaturedCardExceptionEntry> = { ...current.bySlug };

  if (target.enabled) {
    if (cleanSlug) {
      nextBySlug[cleanSlug] = {
        slug: cleanSlug,
        id: typeof target.id === "number" ? target.id : null,
        name: target.name,
        enabledAt: new Date().toISOString(),
        reason: target.reason || "Excepción manual aprobada desde /admin/establecimientos",
      };
    }
  } else {
    if (cleanSlug) {
      delete nextBySlug[cleanSlug];
    }
    if (typeof target.id === "number") {
      for (const [k, entry] of Object.entries(nextBySlug)) {
        if (entry.id === target.id) {
          delete nextBySlug[k];
        }
      }
    }
  }

  return saveFeaturedCardExceptions({
    version: 1,
    updatedAt: new Date().toISOString(),
    bySlug: nextBySlug,
  });
}

/**
 * Normaliza rating_avg a 1 decimal (ej. 4.1, 4.4, 4.5, 4.9, 5.0) o devuelve 0 si no existe.
 */
export function getNormalizedEstablishmentRating(
  est?: { rating_avg?: number | string | null } | null
): number {
  if (!est || est.rating_avg === null || est.rating_avg === undefined || est.rating_avg === "") {
    return 0;
  }
  const parsed =
    typeof est.rating_avg === "number"
      ? est.rating_avg
      : parseFloat(String(est.rating_avg).replace(",", "."));
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.round(parsed * 10) / 10;
}

/**
 * Comprueba si existe una excepción explícita configurada para un establecimiento puntual.
 */
export function hasExplicitFeaturedCardException(
  est?: FeaturedCardCandidate | null,
  exceptions?: FeaturedCardExceptionsConfig | null
): boolean {
  if (!est) return false;
  if (est.featured_exception === true) return true;
  if (est.features?.commercial?.featured_exception === true) return true;

  const cfg = exceptions || readLocalFeaturedCardExceptions();
  const slugKey = normalizeSlugKey(est.slug);
  if (slugKey && Boolean(cfg.bySlug[slugKey])) {
    return true;
  }

  if (typeof est.id === "number" && est.id > 0) {
    for (const entry of Object.values(cfg.bySlug)) {
      if (entry.id === est.id) return true;
    }
  }

  return false;
}

/**
 * Evalúa si una tarjeta de establecimiento debe renderizarse con estilo destacado (oscuro)
 * o con estilo normal (blanco):
 *
 * 1. Si existe una excepción explícita para ese establecimiento => true (destacada).
 * 2. Si rating <= 4.4 (o sin valoración) => false (ficha normal/blanca por defecto).
 * 3. Si rating >= 4.5 => habilitada para estilo destacado según la lógica del catálogo/destacados
 *    (is_featured, isPriority, has_hdv_seal, tier diamante/gold/oro/fundador o excelencia >= 4.9).
 */
export function shouldRenderFeaturedCardStyle(
  est?: FeaturedCardCandidate | null,
  options?: {
    isPriority?: boolean;
    exceptions?: FeaturedCardExceptionsConfig | null;
  }
): boolean {
  if (!est) return false;

  // 1. Excepción explícita para un establecimiento puntual
  if (hasExplicitFeaturedCardException(est, options?.exceptions)) {
    return true;
  }

  // 2. Valoración <= 4.4 (o sin calificación) => ficha normal/blanca por defecto
  const rating = getNormalizedEstablishmentRating(est);
  if (rating < FEATURED_CARD_MIN_RATING) {
    return false;
  }

  // 3. Valoración >= 4.5 => habilitada para estilo destacado según lógica del catálogo/destacados
  const tier = String(est.membership_tier || "").toLowerCase().trim();
  const isCatalogFeatured =
    Boolean(options?.isPriority) ||
    Boolean(est.is_featured) ||
    Boolean(est.has_hdv_seal) ||
    tier === "diamante" ||
    tier === "gold" ||
    tier === "oro" ||
    tier === "fundador" ||
    rating >= 4.9;

  return isCatalogFeatured;
}

let hasHydratedExceptionsOnce = false;

/**
 * Hook reactivo compartido para leer e hidratar las excepciones de ficha destacada
 * sin generar múltiples consultas redundantes por cada tarjeta montada.
 */
export function useFeaturedCardExceptions(): FeaturedCardExceptionsConfig {
  const [config, setConfig] = useState<FeaturedCardExceptionsConfig>(() =>
    readLocalFeaturedCardExceptions()
  );

  useEffect(() => {
    let active = true;

    if (!hasHydratedExceptionsOnce) {
      hasHydratedExceptionsOnce = true;
      fetchFeaturedCardExceptions().then((fresh) => {
        if (active) setConfig(fresh);
      });
    }

    const handleSync = () => {
      if (active) setConfig(readLocalFeaturedCardExceptions());
    };
    const handleStorage = (e: StorageEvent) => {
      if (!e.key || e.key === FEATURED_EXCEPTIONS_LOCAL_KEY) {
        inMemoryExceptionsCache = null;
        handleSync();
      }
    };

    window.addEventListener(FEATURED_EXCEPTIONS_UPDATED_EVENT, handleSync);
    window.addEventListener("storage", handleStorage);
    return () => {
      active = false;
      window.removeEventListener(FEATURED_EXCEPTIONS_UPDATED_EVENT, handleSync);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  return config;
}
