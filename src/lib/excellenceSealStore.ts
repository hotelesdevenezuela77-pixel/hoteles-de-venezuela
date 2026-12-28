import { useEffect, useState } from "react";
import { supabase } from "./supabase";

/**
 * Motor oficial del Sello "Certificado de Excelencia 2027 — Premio a la Excelencia"
 * de Hoteles de Venezuela.
 *
 * Distinción editorial exclusiva adjudicada únicamente por administración estricta
 * a establecimientos fuera de serie / alto perfil (independiente del Sello de Verificado HDV;
 * ambos sellos pueden coexistir en una propiedad verificada y galardonada).
 */
export const EXCELLENCE_SEAL_SETTING_KEY = "hdv_excellence_seals_v1";
export const EXCELLENCE_SEAL_LOCAL_KEY = "hdv_excellence_seals_v1";
export const EXCELLENCE_SEAL_UPDATED_EVENT = "hdv_excellence_seals_updated";

export const EXCELLENCE_SEAL_IMAGE_URL = "/images/certificado-excelencia-2027.png";
export const EXCELLENCE_SEAL_IMAGE_SM_URL = "/images/certificado-excelencia-2027-sm.png";
export const EXCELLENCE_SEAL_DEFAULT_EDITION = "2027";

export interface ExcellenceSealAward {
  slug: string;
  id?: number | null;
  name: string;
  edition: string;
  awardCode: string;
  citation?: string;
  destination?: string;
  category?: string;
  awardedAt: string;
  awardedBy?: string;
}

export interface ExcellenceSealsConfig {
  version: 1;
  updatedAt: string;
  bySlug: Record<string, ExcellenceSealAward>;
}

export interface ExcellenceSealCandidate {
  id?: string | number | null;
  slug?: string | null;
  name?: string | null;
  establishmentTitle?: string | null;
  establishmentSlug?: string | null;
  has_excellence_seal?: boolean | null;
  features?: any;
}

const GENERIC_SLUG_TOKENS = new Set([
  "hotel", "hoteles", "posada", "posadas", "resort", "resorts", "lodge", "campamento",
  "campamentos", "beach", "club", "suites", "suite", "boutique", "spa", "inn", "casa",
  "villa", "villas", "aparto", "apartamento", "del", "las", "los", "por", "para", "con",
  "the", "and", "by", "venezuela", "caracas", "margarita", "isla", "morrocoy", "tucacas",
  "chichiriviche", "canaima", "merida", "roques", "valencia", "maracaibo", "barquisimeto",
  "lecheria", "puerto", "cruz", "cumana", "mochima", "choroni", "higuerote", "colonia",
  "tovar", "chacao", "altamira", "castellana", "mercedes", "pampatar", "porlamar", "mar",
]);

export function slugifyExcellenceKey(value?: string | null): string {
  if (!value) return "";
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[()[\],./_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function resolveCanonicalExcellenceSlug(
  storedSlug?: string | null,
  establishmentName?: string | null
): string {
  const rawSlug = slugifyExcellenceKey(storedSlug);
  const titleSlug = slugifyExcellenceKey(establishmentName);
  if (!titleSlug) return rawSlug;
  if (!rawSlug) return titleSlug;
  if (rawSlug === titleSlug || rawSlug.startsWith(`${titleSlug}-`)) return rawSlug;

  const allTitleTokens = titleSlug.split("-").filter((t) => t.length >= 2);
  const rawSlugTokens = rawSlug.split("-").filter((t) => t.length >= 2);
  const titleBrandTokens = allTitleTokens.filter(
    (t) => t.length >= 3 && !GENERIC_SLUG_TOKENS.has(t)
  );
  const slugBrandTokens = rawSlugTokens.filter(
    (t) => t.length >= 3 && !GENERIC_SLUG_TOKENS.has(t)
  );

  if (slugBrandTokens.some((tok) => !allTitleTokens.includes(tok))) {
    return titleSlug;
  }
  if (titleBrandTokens.length > 0) {
    return titleBrandTokens.every((tok) => rawSlugTokens.includes(tok))
      ? rawSlug
      : titleSlug;
  }
  const significantTitleTokens = allTitleTokens.filter((t) => t.length >= 3);
  return significantTitleTokens.length > 0 &&
    significantTitleTokens.every((tok) => rawSlugTokens.includes(tok))
    ? rawSlug
    : titleSlug;
}

function normalizeNameForMatch(value?: string | null): string {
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
 * Galardón inaugural por defecto mientras aún no exista registro en site_settings.
 * Al guardar cualquier cambio desde /admin/certificado-excelencia, el estado en Supabase
 * pasa a ser la única fuente de verdad (permitiendo editar o revocar cualquier propiedad).
 */
export function createDefaultExcellenceSealsConfig(): ExcellenceSealsConfig {
  const nowIso = "2026-12-28T16:00:00.000Z";
  return {
    version: 1,
    updatedAt: nowIso,
    bySlug: {
      "posada-la-ardilena": {
        slug: "posada-la-ardilena",
        id: 7,
        name: "Posada La Ardileña",
        edition: EXCELLENCE_SEAL_DEFAULT_EDITION,
        awardCode: "HDV-EXC-2027-0001",
        citation:
          "Establecimiento boutique fuera de serie distinguido por su diseño arquitectónico, gastronomía de autor y hospitalidad excepcional en Morrocoy.",
        destination: "Morrocoy",
        category: "Posadas",
        awardedAt: nowIso,
        awardedBy: "Dirección Editorial · Hoteles de Venezuela",
      },
    },
  };
}

export function sanitizeExcellenceSealsConfig(raw: unknown): ExcellenceSealsConfig {
  const empty: ExcellenceSealsConfig = {
    version: 1,
    updatedAt: new Date().toISOString(),
    bySlug: {},
  };
  if (!raw || typeof raw !== "object") return empty;
  const obj = raw as Record<string, unknown>;
  const rawBySlug =
    obj.bySlug && typeof obj.bySlug === "object"
      ? (obj.bySlug as Record<string, unknown>)
      : {};

  const bySlug: Record<string, ExcellenceSealAward> = {};
  for (const [k, val] of Object.entries(rawBySlug)) {
    const cleanKey = slugifyExcellenceKey(k);
    if (!cleanKey || !val || typeof val !== "object") continue;
    const rec = val as Record<string, unknown>;
    const name = typeof rec.name === "string" && rec.name.trim() ? rec.name.trim() : cleanKey;
    const canonSlug = resolveCanonicalExcellenceSlug(
      typeof rec.slug === "string" ? rec.slug : cleanKey,
      name
    );
    const keyToUse = canonSlug || cleanKey;
    bySlug[keyToUse] = {
      slug: keyToUse,
      id: typeof rec.id === "number" && Number.isFinite(rec.id) ? rec.id : null,
      name,
      edition:
        typeof rec.edition === "string" && rec.edition.trim()
          ? rec.edition.trim()
          : EXCELLENCE_SEAL_DEFAULT_EDITION,
      awardCode:
        typeof rec.awardCode === "string" && rec.awardCode.trim()
          ? rec.awardCode.trim().toUpperCase()
          : generateNextAwardCode(bySlug, EXCELLENCE_SEAL_DEFAULT_EDITION),
      citation: typeof rec.citation === "string" ? rec.citation.trim() : "",
      destination: typeof rec.destination === "string" ? rec.destination.trim() : "",
      category: typeof rec.category === "string" ? rec.category.trim() : "",
      awardedAt:
        typeof rec.awardedAt === "string" && rec.awardedAt.trim()
          ? rec.awardedAt
          : empty.updatedAt,
      awardedBy: typeof rec.awardedBy === "string" ? rec.awardedBy.trim() : undefined,
    };
  }

  return {
    version: 1,
    updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : empty.updatedAt,
    bySlug,
  };
}

export function generateNextAwardCode(
  existingBySlug: Record<string, ExcellenceSealAward>,
  edition = EXCELLENCE_SEAL_DEFAULT_EDITION
): string {
  const year = String(edition || EXCELLENCE_SEAL_DEFAULT_EDITION).replace(/[^0-9]/g, "") || "2027";
  let maxSeq = 0;
  for (const award of Object.values(existingBySlug)) {
    const match = String(award.awardCode || "").match(/(\d{4})$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
    }
  }
  const nextSeq = String(maxSeq + 1).padStart(4, "0");
  return `HDV-EXC-${year}-${nextSeq}`;
}

let inMemoryExcellenceCache: ExcellenceSealsConfig | null = null;
let inFlightExcellencePromise: Promise<ExcellenceSealsConfig> | null = null;

export function readLocalExcellenceSeals(): ExcellenceSealsConfig {
  if (inMemoryExcellenceCache) return inMemoryExcellenceCache;
  if (typeof window === "undefined") return createDefaultExcellenceSealsConfig();
  try {
    const raw = window.localStorage.getItem(EXCELLENCE_SEAL_LOCAL_KEY);
    if (!raw) {
      const def = createDefaultExcellenceSealsConfig();
      inMemoryExcellenceCache = def;
      return def;
    }
    const clean = sanitizeExcellenceSealsConfig(JSON.parse(raw));
    inMemoryExcellenceCache = clean;
    return clean;
  } catch {
    return createDefaultExcellenceSealsConfig();
  }
}

export function writeLocalExcellenceSeals(config: ExcellenceSealsConfig): void {
  const clean = sanitizeExcellenceSealsConfig(config);
  inMemoryExcellenceCache = clean;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(EXCELLENCE_SEAL_LOCAL_KEY, JSON.stringify(clean));
    window.dispatchEvent(new Event(EXCELLENCE_SEAL_UPDATED_EVENT));
  } catch {
    // Ignorar errores de cuota/modo privado
  }
}

export async function fetchExcellenceSeals(
  forceRefresh = false
): Promise<ExcellenceSealsConfig> {
  if (!forceRefresh && inFlightExcellencePromise) {
    return inFlightExcellencePromise;
  }

  const run = async (): Promise<ExcellenceSealsConfig> => {
    try {
      const { data, error } = await supabase
        .from("site_settings")
        .select("setting_value")
        .eq("setting_key", EXCELLENCE_SEAL_SETTING_KEY)
        .maybeSingle();

      if (!error && data?.setting_value) {
        const parsed =
          typeof data.setting_value === "string"
            ? JSON.parse(data.setting_value)
            : data.setting_value;
        const clean = sanitizeExcellenceSealsConfig(parsed);
        writeLocalExcellenceSeals(clean);
        return clean;
      }

      // Si todavía no existe el key en site_settings, devolver la configuración inaugural limpia
      if (!error && !data) {
        const defaults = createDefaultExcellenceSealsConfig();
        writeLocalExcellenceSeals(defaults);
        return defaults;
      }
    } catch (err) {
      console.warn("Aviso leyendo Certificado de Excelencia 2027:", err);
    }
    return readLocalExcellenceSeals();
  };

  inFlightExcellencePromise = run().finally(() => {
    inFlightExcellencePromise = null;
  });
  return inFlightExcellencePromise;
}

export async function saveExcellenceSeals(
  config: ExcellenceSealsConfig
): Promise<{ ok: boolean; config: ExcellenceSealsConfig; error?: string }> {
  const sanitized: ExcellenceSealsConfig = {
    ...sanitizeExcellenceSealsConfig(config),
    updatedAt: new Date().toISOString(),
  };

  writeLocalExcellenceSeals(sanitized);

  const serialized = JSON.stringify(sanitized);
  let settingErr: any = null;
  const res1 = await supabase.from("site_settings").upsert(
    {
      setting_key: EXCELLENCE_SEAL_SETTING_KEY,
      setting_value: serialized,
      setting_label: "Certificado de Excelencia 2027 — Establecimientos Galardonados",
      setting_group: "excellence_awards",
    },
    { onConflict: "setting_key" }
  );

  if (res1.error) {
    const res2 = await supabase.from("site_settings").upsert(
      {
        setting_key: EXCELLENCE_SEAL_SETTING_KEY,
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
      error:
        settingErr.message ||
        "Error guardando galardones de Certificado de Excelencia en Supabase.",
    };
  }

  return { ok: true, config: sanitized };
}

export async function awardExcellenceSeal(params: {
  slug: string;
  id?: number | null;
  name: string;
  edition?: string;
  awardCode?: string;
  citation?: string;
  destination?: string;
  category?: string;
  awardedBy?: string;
}): Promise<{ ok: boolean; config: ExcellenceSealsConfig; award?: ExcellenceSealAward; error?: string }> {
  const current = await fetchExcellenceSeals(true);
  const canonSlug = resolveCanonicalExcellenceSlug(params.slug, params.name);
  if (!canonSlug) {
    return { ok: false, config: current, error: "Slug inválido para adjudicar el sello." };
  }

  const existing = current.bySlug[canonSlug];
  const edition = (params.edition || existing?.edition || EXCELLENCE_SEAL_DEFAULT_EDITION).trim();
  const awardCode = (
    params.awardCode ||
    existing?.awardCode ||
    generateNextAwardCode(current.bySlug, edition)
  )
    .trim()
    .toUpperCase();

  const award: ExcellenceSealAward = {
    slug: canonSlug,
    id: typeof params.id === "number" && Number.isFinite(params.id) ? params.id : (existing?.id ?? null),
    name: params.name.trim(),
    edition,
    awardCode,
    citation:
      params.citation !== undefined
        ? params.citation.trim()
        : (existing?.citation ||
          "Establecimiento de alto perfil seleccionado por Hoteles de Venezuela por su hospitalidad, estándares de calidad y experiencia fuera de serie."),
    destination: (params.destination || existing?.destination || "").trim(),
    category: (params.category || existing?.category || "").trim(),
    awardedAt: existing?.awardedAt || new Date().toISOString(),
    awardedBy: params.awardedBy || existing?.awardedBy || "Dirección Editorial · Hoteles de Venezuela",
  };

  const nextBySlug: Record<string, ExcellenceSealAward> = {
    ...current.bySlug,
    [canonSlug]: award,
  };

  const saved = await saveExcellenceSeals({
    version: 1,
    updatedAt: new Date().toISOString(),
    bySlug: nextBySlug,
  });

  return { ...saved, award };
}

export async function revokeExcellenceSeal(params: {
  slug?: string | null;
  name?: string | null;
  id?: number | null;
}): Promise<{ ok: boolean; config: ExcellenceSealsConfig; error?: string }> {
  const current = await fetchExcellenceSeals(true);
  const nextBySlug: Record<string, ExcellenceSealAward> = { ...current.bySlug };

  const canonSlug = resolveCanonicalExcellenceSlug(params.slug, params.name);
  const rawSlug = slugifyExcellenceKey(params.slug);
  const normName = normalizeNameForMatch(params.name);

  if (canonSlug) delete nextBySlug[canonSlug];
  if (rawSlug) delete nextBySlug[rawSlug];

  for (const [k, entry] of Object.entries(nextBySlug)) {
    if (
      (typeof params.id === "number" && params.id > 0 && entry.id === params.id) ||
      (normName && normalizeNameForMatch(entry.name) === normName)
    ) {
      delete nextBySlug[k];
    }
  }

  return saveExcellenceSeals({
    version: 1,
    updatedAt: new Date().toISOString(),
    bySlug: nextBySlug,
  });
}

/**
 * Comprueba si un establecimiento posee el Certificado de Excelencia activo
 * y devuelve su ficha de galardón (edición, código, mención).
 */
export function getExcellenceSealAward(
  est?: ExcellenceSealCandidate | null,
  config?: ExcellenceSealsConfig | null
): ExcellenceSealAward | null {
  if (!est) return null;
  const cfg = config || readLocalExcellenceSeals();
  const estName = est.name || est.establishmentTitle || "";
  const estSlug = est.slug || est.establishmentSlug || "";

  const canonSlug = resolveCanonicalExcellenceSlug(estSlug, estName);
  if (canonSlug && cfg.bySlug[canonSlug]) {
    return cfg.bySlug[canonSlug];
  }

  const rawSlug = slugifyExcellenceKey(estSlug);
  if (rawSlug && cfg.bySlug[rawSlug]) {
    // Evitar falso positivo por slug heredado de otra propiedad (ej. sabbia-by-ld-hoteles -> Posada La Ardileña)
    const candidateAward = cfg.bySlug[rawSlug];
    if (!estName || normalizeNameForMatch(candidateAward.name) === normalizeNameForMatch(estName)) {
      return candidateAward;
    }
  }

  const normName = normalizeNameForMatch(estName);
  if (normName) {
    for (const award of Object.values(cfg.bySlug)) {
      if (normalizeNameForMatch(award.name) === normName) {
        return award;
      }
    }
  }

  return null;
}

let hasHydratedExcellenceOnce = false;

/**
 * Hook reactivo compartido para leer e hidratar el registro del Certificado de Excelencia 2027
 * con una sola consulta global (cero tráfico redundante al renderizar decenas de tarjetas).
 */
export function useExcellenceSeals(): ExcellenceSealsConfig {
  const [config, setConfig] = useState<ExcellenceSealsConfig>(() =>
    readLocalExcellenceSeals()
  );

  useEffect(() => {
    let active = true;

    if (!hasHydratedExcellenceOnce) {
      hasHydratedExcellenceOnce = true;
      fetchExcellenceSeals().then((fresh) => {
        if (active) setConfig(fresh);
      });
    }

    const handleSync = () => {
      if (active) setConfig(readLocalExcellenceSeals());
    };
    const handleStorage = (e: StorageEvent) => {
      if (!e.key || e.key === EXCELLENCE_SEAL_LOCAL_KEY) {
        inMemoryExcellenceCache = null;
        handleSync();
      }
    };

    window.addEventListener(EXCELLENCE_SEAL_UPDATED_EVENT, handleSync);
    window.addEventListener("storage", handleStorage);
    return () => {
      active = false;
      window.removeEventListener(EXCELLENCE_SEAL_UPDATED_EVENT, handleSync);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  return config;
}
