import { supabase } from "./supabase";

const LOCAL_STORAGE_PREFIX = "hdv_admin_pinned_modules_v1:";
const SUPABASE_KEY_PREFIX = "admin_pinned_modules_";
const MAX_PINNED_MODULES = 12;

export function normalizePinnedUserKey(rawId?: string | null, rawEmail?: string | null): string {
  const base = String(rawId || rawEmail || "default")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "_");
  return base || "default";
}

export function getPinnedStorageKey(userKey: string): string {
  return `${LOCAL_STORAGE_PREFIX}${userKey}`;
}

function getSupabaseSettingKey(userKey: string): string {
  return `${SUPABASE_KEY_PREFIX}${userKey}`;
}

export function sanitizePinnedHrefs(
  rawList: unknown,
  allowedHrefs?: Set<string>
): string[] {
  if (!Array.isArray(rawList)) return [];
  const seen = new Set<string>();
  const cleaned: string[] = [];

  for (const item of rawList) {
    if (typeof item !== "string") continue;
    const href = item.trim();
    if (!href || seen.has(href)) continue;
    if (allowedHrefs && !allowedHrefs.has(href)) continue;
    seen.add(href);
    cleaned.push(href);
    if (cleaned.length >= MAX_PINNED_MODULES) break;
  }

  return cleaned;
}

export function readLocalPinnedHrefs(
  userKey: string,
  allowedHrefs?: Set<string>
): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(getPinnedStorageKey(userKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return sanitizePinnedHrefs(parsed, allowedHrefs);
  } catch {
    return [];
  }
}

export function writeLocalPinnedHrefs(userKey: string, hrefs: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      getPinnedStorageKey(userKey),
      JSON.stringify(sanitizePinnedHrefs(hrefs))
    );
  } catch {
    // Ignorar errores de cuota/modo privado
  }
}

export async function fetchRemotePinnedHrefs(
  userKey: string,
  allowedHrefs?: Set<string>
): Promise<string[] | null> {
  try {
    const settingKey = getSupabaseSettingKey(userKey);
    const { data, error } = await supabase
      .from("site_settings")
      .select("setting_value")
      .eq("setting_key", settingKey)
      .maybeSingle();

    if (error || !data?.setting_value) return null;
    const parsed =
      typeof data.setting_value === "string"
        ? JSON.parse(data.setting_value)
        : data.setting_value;
    return sanitizePinnedHrefs(parsed, allowedHrefs);
  } catch {
    return null;
  }
}

export async function saveRemotePinnedHrefs(
  userKey: string,
  hrefs: string[]
): Promise<void> {
  try {
    const settingKey = getSupabaseSettingKey(userKey);
    const serialized = JSON.stringify(sanitizePinnedHrefs(hrefs));
    const { error } = await supabase.from("site_settings").upsert(
      {
        setting_key: settingKey,
        setting_value: serialized,
        setting_group: "admin_ui_preferences",
      },
      { onConflict: "setting_key" }
    );
    if (error) {
      // Fallback por si el esquema de site_settings no tiene columna setting_group
      await supabase.from("site_settings").upsert(
        {
          setting_key: settingKey,
          setting_value: serialized,
        },
        { onConflict: "setting_key" }
      );
    }
  } catch {
    // Respaldo asíncrono silencioso: nunca bloquea la UI ni la caché local
  }
}
