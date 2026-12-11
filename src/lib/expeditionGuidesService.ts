import { supabase } from "@/lib/supabase";
import {
  DEFAULT_EXPEDITION_TAGS,
  DEFAULT_INTEGRITY_DISCLAIMER,
  type ExpeditionCustomTag,
  type ExpeditionEnvironmentType,
  type ExpeditionGuideData,
  type ExpeditionGuideRecord,
  type ExpeditionGuideStatus,
  type ExpeditionQuickPin,
  type ExpeditionRouteData,
  type ExpeditionTagGroupKey,
  type RouteCoordinate,
  slugifyGuideText,
} from "@/types/expeditionGuide";

const LOCAL_GUIDES_KEY = "hdv_expedition_guides_v2";
const LEGACY_EXPEDITIONS_KEY = "hdv_expediciones";
const LOCAL_TAGS_KEY = "hdv_expedition_tag_catalog_v2";
const SYNC_QUEUE_KEY = "hdv_expedition_sync_queue_v2";
const ACTIVE_DRAFT_KEY = "hdv_active_expedition_draft_v2";

export interface ExpeditionSyncQueueState {
  pendingGuideIds: string[];
  pendingTagSlugs: string[];
  lastSyncedAt: string | null;
}

export interface ActiveExpeditionDraft {
  startedAt: string;
  updatedAt: string;
  coords: RouteCoordinate[];
  quickPins: ExpeditionQuickPin[];
  distanceKm: number;
  elapsedSec: number;
}

export interface ExpeditionSyncResult {
  syncedGuides: number;
  syncedTags: number;
  remainingGuides: number;
  remainingTags: number;
  tableMissing: boolean;
  message: string;
}

export function isExpeditionTableMissingError(err: any): boolean {
  const code = String(err?.code || "");
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    code === "PGRST205" ||
    msg.includes("could not find the table") ||
    msg.includes("schema cache") ||
    (msg.includes("expedition_guides") && msg.includes("does not exist")) ||
    (msg.includes("expedition_tag_catalog") && msg.includes("does not exist"))
  );
}

function formatFriendlyStorageWarning(err: any): string {
  if (isExpeditionTableMissingError(err)) {
    return "Respaldo local activo: la tabla public.expedition_guides aún no está creada en Supabase. Ejecuta supabase/migrations/20261211_expedition_guides.sql en el SQL Editor y pulsa Sincronizar.";
  }
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return "Sin conexión a internet: tu recorrido, pines y fichas quedan guardados en la cola local y se sincronizarán al recuperar señal.";
  }
  return "No se pudo conectar con Supabase ahora: los datos se guardaron en el respaldo local y quedan en cola para sincronizar.";
}

export function readExpeditionSyncQueue(): ExpeditionSyncQueueState {
  if (typeof window === "undefined") {
    return { pendingGuideIds: [], pendingTagSlugs: [], lastSyncedAt: null };
  }
  const parsed = safeParseJson<Partial<ExpeditionSyncQueueState>>(
    localStorage.getItem(SYNC_QUEUE_KEY),
    {}
  );
  return {
    pendingGuideIds: Array.isArray(parsed.pendingGuideIds)
      ? Array.from(new Set(parsed.pendingGuideIds.map(String)))
      : [],
    pendingTagSlugs: Array.isArray(parsed.pendingTagSlugs)
      ? Array.from(new Set(parsed.pendingTagSlugs.map(String)))
      : [],
    lastSyncedAt: parsed.lastSyncedAt || null,
  };
}

function writeExpeditionSyncQueue(queue: ExpeditionSyncQueueState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // ignore storage quota errors
  }
}

function enqueuePendingGuide(id: string) {
  const q = readExpeditionSyncQueue();
  if (!q.pendingGuideIds.includes(id)) {
    writeExpeditionSyncQueue({ ...q, pendingGuideIds: [...q.pendingGuideIds, id] });
  }
}

function dequeuePendingGuide(id: string) {
  const q = readExpeditionSyncQueue();
  if (q.pendingGuideIds.includes(id)) {
    writeExpeditionSyncQueue({
      ...q,
      pendingGuideIds: q.pendingGuideIds.filter((item) => item !== id),
    });
  }
}

function enqueuePendingTag(slug: string) {
  const q = readExpeditionSyncQueue();
  if (!q.pendingTagSlugs.includes(slug)) {
    writeExpeditionSyncQueue({ ...q, pendingTagSlugs: [...q.pendingTagSlugs, slug] });
  }
}

function dequeuePendingTag(slug: string) {
  const q = readExpeditionSyncQueue();
  if (q.pendingTagSlugs.includes(slug)) {
    writeExpeditionSyncQueue({
      ...q,
      pendingTagSlugs: q.pendingTagSlugs.filter((item) => item !== slug),
    });
  }
}

export function getPendingSyncSummary(): {
  pendingGuideIds: string[];
  pendingTagSlugs: string[];
  totalPending: number;
  lastSyncedAt: string | null;
} {
  const q = readExpeditionSyncQueue();
  return {
    pendingGuideIds: q.pendingGuideIds,
    pendingTagSlugs: q.pendingTagSlugs,
    totalPending: q.pendingGuideIds.length + q.pendingTagSlugs.length,
    lastSyncedAt: q.lastSyncedAt,
  };
}

export function saveActiveExpeditionDraft(draft: ActiveExpeditionDraft): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ACTIVE_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Si las fotos/audio superan cuota local, guardar al menos trazado y metadatos de pines sin binarios grandes
    try {
      const compactDraft: ActiveExpeditionDraft = {
        ...draft,
        quickPins: draft.quickPins.map((p) => ({
          ...p,
          photo_url: p.photo_url && p.photo_url.length < 150000 ? p.photo_url : null,
          voice_note_url: p.voice_note_url && p.voice_note_url.length < 150000 ? p.voice_note_url : null,
        })),
      };
      localStorage.setItem(ACTIVE_DRAFT_KEY, JSON.stringify(compactDraft));
    } catch {
      // ignore
    }
  }
}

export function readActiveExpeditionDraft(): ActiveExpeditionDraft | null {
  if (typeof window === "undefined") return null;
  const parsed = safeParseJson<ActiveExpeditionDraft | null>(
    localStorage.getItem(ACTIVE_DRAFT_KEY),
    null
  );
  if (!parsed || !parsed.startedAt) return null;
  return {
    startedAt: String(parsed.startedAt),
    updatedAt: String(parsed.updatedAt || parsed.startedAt),
    coords: Array.isArray(parsed.coords) ? parsed.coords : [],
    quickPins: Array.isArray(parsed.quickPins) ? parsed.quickPins : [],
    distanceKm: Number(parsed.distanceKm || 0),
    elapsedSec: Number(parsed.elapsedSec || 0),
  };
}

export function clearActiveExpeditionDraft(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(ACTIVE_DRAFT_KEY);
  } catch {
    // ignore
  }
}

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function readLocalGuides(): ExpeditionGuideRecord[] {
  if (typeof window === "undefined") return [];
  const modern = safeParseJson<ExpeditionGuideRecord[]>(
    localStorage.getItem(LOCAL_GUIDES_KEY),
    []
  );
  // Migración no destructiva en memoria de expediciones previas guardadas en hdv_expediciones
  const legacyRaw = safeParseJson<any[]>(localStorage.getItem(LEGACY_EXPEDITIONS_KEY), []);
  const existingIds = new Set(modern.map((g) => g.id));
  const convertedLegacy: ExpeditionGuideRecord[] = [];

  for (const item of legacyRaw) {
    if (!item || !item.id || existingIds.has(String(item.id))) continue;
    const title = String(item.name || "Expedición GPS").trim();
    const baseSlug = slugifyGuideText(title) || `ruta-${String(item.id).slice(0, 6)}`;
    const recordedAt = item.date || new Date().toISOString();
    const coords = Array.isArray(item.coords) ? item.coords : [];
    const pts = Array.isArray(item.points) ? item.points : [];

    convertedLegacy.push({
      id: String(item.id),
      slug: baseSlug,
      title,
      one_line_summary: "Recorrido GPS importado del historial local; completa sus notas de campo antes de publicar.",
      status: "draft",
      destination_slug: null,
      destination_name: null,
      state_name: null,
      environment_type: "ciudad_ruta",
      expedition_recorded_at: recordedAt,
      field_updated_at: null,
      distance_km: Number(item.distance || 0),
      duration_sec: Number(item.duration || 0),
      route_data: {
        coords,
        start_coord: coords[0] ? { lat: coords[0].lat, lng: coords[0].lng } : null,
        end_coord: coords.length > 0 ? { lat: coords[coords.length - 1].lat, lng: coords[coords.length - 1].lng } : null,
        quick_pins: pts.map((pt: any, idx: number) => ({
          id: String(pt.id || `legacy_pin_${idx}`),
          category: pt.type === "establishment" ? "comida" : "sitio_turistico",
          label: String(pt.name || `Punto ${idx + 1}`),
          lat: Number(pt.latitude || 0),
          lng: Number(pt.longitude || 0),
          captured_at: pt.created_at || recordedAt,
          route_km: 0,
          photo_url: pt.imageUrl || null,
          field_note: pt.description || null,
          reviewed_in_debrief: false,
        })),
      },
      guide_data: {
        road_access: null,
        marina_access: null,
        stops_and_costs: pts.map((pt: any, idx: number) => ({
          pin_id: String(pt.id || `legacy_pin_${idx}`),
          category: pt.type === "establishment" ? "comida" : "sitio_turistico",
          title: String(pt.name || `Punto ${idx + 1}`),
          detail: pt.description || "",
          photo_url: pt.imageUrl || null,
        })),
        practical_warning: null,
        field_comment: null,
        logistics: null,
        tags: [],
        internal_links: {},
        integrity_disclaimer: DEFAULT_INTEGRITY_DISCLAIMER,
      },
      created_at: recordedAt,
      updated_at: recordedAt,
    });
  }

  return [...modern, ...convertedLegacy].sort(
    (a, b) =>
      new Date(b.expedition_recorded_at || b.created_at).getTime() -
      new Date(a.expedition_recorded_at || a.created_at).getTime()
  );
}

function writeLocalGuides(guides: ExpeditionGuideRecord[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_GUIDES_KEY, JSON.stringify(guides));
  } catch (err) {
    console.warn("No se pudo guardar caché local de guías de expedición:", err);
  }
}

export function normalizeExpeditionGuide(row: any): ExpeditionGuideRecord {
  const routeData: ExpeditionRouteData =
    row?.route_data && typeof row.route_data === "object"
      ? {
          origin_label: row.route_data.origin_label || "",
          destination_label: row.route_data.destination_label || "",
          start_coord: row.route_data.start_coord || null,
          end_coord: row.route_data.end_coord || null,
          coords: Array.isArray(row.route_data.coords) ? row.route_data.coords : [],
          quick_pins: Array.isArray(row.route_data.quick_pins) ? row.route_data.quick_pins : [],
        }
      : { coords: [], quick_pins: [] };

  const rawGuide = row?.guide_data && typeof row.guide_data === "object" ? row.guide_data : {};
  const guideData: ExpeditionGuideData = {
    road_access: rawGuide.road_access || null,
    marina_access: rawGuide.marina_access || null,
    stops_and_costs: Array.isArray(rawGuide.stops_and_costs) ? rawGuide.stops_and_costs : [],
    practical_warning: rawGuide.practical_warning || null,
    field_comment: rawGuide.field_comment || null,
    logistics: rawGuide.logistics || null,
    tags: Array.isArray(rawGuide.tags) ? rawGuide.tags : [],
    internal_links: rawGuide.internal_links || {},
    integrity_disclaimer: rawGuide.integrity_disclaimer || DEFAULT_INTEGRITY_DISCLAIMER,
  };

  return {
    id: String(row?.id || crypto.randomUUID()),
    slug: String(row?.slug || ""),
    title: String(row?.title || "Ruta de campo"),
    one_line_summary: String(row?.one_line_summary || ""),
    status: (row?.status || "draft") as ExpeditionGuideStatus,
    destination_slug: row?.destination_slug || null,
    destination_name: row?.destination_name || null,
    state_name: row?.state_name || null,
    environment_type: row?.environment_type || null,
    expedition_recorded_at: String(row?.expedition_recorded_at || row?.created_at || new Date().toISOString()),
    field_updated_at: row?.field_updated_at || null,
    distance_km: Number(row?.distance_km || 0),
    duration_sec: Number(row?.duration_sec || 0),
    route_data: routeData,
    guide_data: guideData,
    created_by: row?.created_by || null,
    created_at: String(row?.created_at || new Date().toISOString()),
    updated_at: String(row?.updated_at || new Date().toISOString()),
  };
}

/**
 * Genera un slug único garantizado bajo /guia/:slug verificando contra
 * la lista cargada y contra Supabase para prevenir colisiones.
 */
export async function ensureUniqueGuideSlug(
  desiredTitleOrSlug: string,
  excludeId?: string,
  knownSlugs: string[] = []
): Promise<string> {
  const base = slugifyGuideText(desiredTitleOrSlug) || `ruta-${Date.now().toString(36).slice(-5)}`;
  const taken = new Set(knownSlugs.map((s) => s.toLowerCase()));

  try {
    const { data } = await supabase
      .from("expedition_guides")
      .select("id, slug")
      .like("slug", `${base}%`)
      .limit(50);

    if (Array.isArray(data)) {
      for (const row of data) {
        if (excludeId && String(row.id) === String(excludeId)) continue;
        if (row.slug) taken.add(String(row.slug).toLowerCase());
      }
    }
  } catch {
    // Continuar con verificación local
  }

  if (!taken.has(base)) return base;

  let counter = 2;
  while (taken.has(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

export async function fetchAllExpeditionGuidesAdmin(): Promise<{
  guides: ExpeditionGuideRecord[];
  source: "supabase" | "local";
  pendingGuideIds: string[];
  pendingTagCount: number;
  tableMissing?: boolean;
  warning?: string;
}> {
  const localGuides = readLocalGuides();
  const queue = readExpeditionSyncQueue();
  const pendingSet = new Set(queue.pendingGuideIds);

  try {
    const { data, error } = await supabase
      .from("expedition_guides")
      .select("*")
      .order("expedition_recorded_at", { ascending: false })
      .limit(300);

    if (error) throw error;

    const remote = (data || []).map(normalizeExpeditionGuide);
    const localById = new Map(localGuides.map((g) => [g.id, g]));
    const remoteById = new Map(remote.map((g) => [g.id, g]));
    const merged: ExpeditionGuideRecord[] = [];
    const unsyncedIds = new Set(queue.pendingGuideIds);

    // Respetar ediciones locales pendientes si aún no se han subido
    for (const r of remote) {
      const loc = localById.get(r.id);
      if (loc && pendingSet.has(r.id)) {
        merged.push(loc);
      } else {
        merged.push(r);
      }
    }

    for (const loc of localGuides) {
      if (!remoteById.has(loc.id) && !merged.some((m) => m.slug === loc.slug)) {
        merged.push(loc);
        unsyncedIds.add(loc.id);
      }
    }

    merged.sort(
      (a, b) =>
        new Date(b.expedition_recorded_at).getTime() -
        new Date(a.expedition_recorded_at).getTime()
    );

    return {
      guides: merged,
      source: "supabase",
      pendingGuideIds: Array.from(unsyncedIds),
      pendingTagCount: queue.pendingTagSlugs.length,
    };
  } catch (err: any) {
    const allLocalIds = Array.from(new Set([...queue.pendingGuideIds, ...localGuides.map((g) => g.id)]));
    return {
      guides: localGuides,
      source: "local",
      pendingGuideIds: allLocalIds,
      pendingTagCount: queue.pendingTagSlugs.length,
      tableMissing: isExpeditionTableMissingError(err),
      warning: formatFriendlyStorageWarning(err),
    };
  }
}

export async function fetchPublishedExpeditionGuides(limit = 100): Promise<ExpeditionGuideRecord[]> {
  try {
    const { data, error } = await supabase
      .from("expedition_guides")
      .select("*")
      .eq("status", "published")
      .order("expedition_recorded_at", { ascending: false })
      .limit(limit);

    if (error) throw error;
    return (data || []).map(normalizeExpeditionGuide);
  } catch {
    return readLocalGuides().filter((g) => g.status === "published");
  }
}

export async function fetchExpeditionGuideBySlug(
  slug: string,
  includeDraftsForAdmin = false
): Promise<ExpeditionGuideRecord | null> {
  const cleanSlug = slugifyGuideText(slug);
  if (!cleanSlug) return null;

  try {
    let query = supabase
      .from("expedition_guides")
      .select("*")
      .eq("slug", cleanSlug);

    if (!includeDraftsForAdmin) {
      query = query.eq("status", "published");
    }

    const { data, error } = await query.maybeSingle();
    if (!error && data) {
      return normalizeExpeditionGuide(data);
    }
  } catch {
    // Fallback local
  }

  const localMatch = readLocalGuides().find(
    (g) => g.slug === cleanSlug && (includeDraftsForAdmin || g.status === "published")
  );
  return localMatch || null;
}

export async function saveExpeditionGuide(
  guide: ExpeditionGuideRecord
): Promise<{
  saved: ExpeditionGuideRecord;
  persistedInSupabase: boolean;
  tableMissing?: boolean;
  error?: string;
}> {
  const nowIso = new Date().toISOString();
  const normalized: ExpeditionGuideRecord = {
    ...guide,
    slug: slugifyGuideText(guide.slug || guide.title),
    updated_at: nowIso,
    guide_data: {
      ...guide.guide_data,
      integrity_disclaimer:
        guide.guide_data.integrity_disclaimer || DEFAULT_INTEGRITY_DISCLAIMER,
    },
  };

  // 1. Guardar siempre copia local inmediata (protección offline / en carretera)
  const currentLocal = readLocalGuides();
  const nextLocal = [
    normalized,
    ...currentLocal.filter((item) => item.id !== normalized.id),
  ];
  writeLocalGuides(nextLocal);

  // 2. Persistir en Supabase PostgreSQL (upsert seguro por id)
  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      normalized.id
    );
    const dbId = isUuid ? normalized.id : crypto.randomUUID();
    const payload = {
      id: dbId,
      slug: normalized.slug,
      title: normalized.title,
      one_line_summary: normalized.one_line_summary,
      status: normalized.status,
      destination_slug: normalized.destination_slug || null,
      destination_name: normalized.destination_name || null,
      state_name: normalized.state_name || null,
      environment_type: normalized.environment_type || null,
      expedition_recorded_at: normalized.expedition_recorded_at,
      field_updated_at: normalized.field_updated_at || null,
      distance_km: Number(normalized.distance_km || 0),
      duration_sec: Math.round(Number(normalized.duration_sec || 0)),
      route_data: normalized.route_data,
      guide_data: normalized.guide_data,
      created_by: normalized.created_by || null,
    };

    const { data, error } = await supabase
      .from("expedition_guides")
      .upsert(payload, { onConflict: "id" })
      .select("*")
      .single();

    if (error) throw error;

    const savedRemote = normalizeExpeditionGuide(data);
    // Sincronizar ID final en caché local si se promovió desde un ID legacy
    const syncedLocal = [
      savedRemote,
      ...currentLocal.filter((item) => item.id !== normalized.id && item.id !== savedRemote.id),
    ];
    writeLocalGuides(syncedLocal);
    dequeuePendingGuide(normalized.id);
    dequeuePendingGuide(savedRemote.id);
    return { saved: savedRemote, persistedInSupabase: true };
  } catch (err: any) {
    enqueuePendingGuide(normalized.id);
    return {
      saved: normalized,
      persistedInSupabase: false,
      tableMissing: isExpeditionTableMissingError(err),
      error: formatFriendlyStorageWarning(err),
    };
  }
}

export async function deleteExpeditionGuide(id: string): Promise<void> {
  const remaining = readLocalGuides().filter((g) => g.id !== id);
  writeLocalGuides(remaining);
  dequeuePendingGuide(id);
  try {
    await supabase.from("expedition_guides").delete().eq("id", id);
  } catch {
    // Silencioso si solo existía en local
  }
}

/**
 * Sincroniza con Supabase todas las fichas y etiquetas personalizadas en cola local.
 */
export async function syncPendingExpeditionsToSupabase(
  extraGuideIds: string[] = []
): Promise<ExpeditionSyncResult> {
  const queue = readExpeditionSyncQueue();
  const guideIdsToSync = Array.from(new Set([...queue.pendingGuideIds, ...extraGuideIds]));
  const tagSlugsToSync = [...queue.pendingTagSlugs];

  if (guideIdsToSync.length === 0 && tagSlugsToSync.length === 0) {
    return {
      syncedGuides: 0,
      syncedTags: 0,
      remainingGuides: 0,
      remainingTags: 0,
      tableMissing: false,
      message: "Todo está sincronizado con Supabase.",
    };
  }

  let syncedTags = 0;
  let syncedGuides = 0;
  let tableMissing = false;

  // 1. Sincronizar etiquetas personalizadas pendientes
  const localTags = readLocalTags();
  for (const slug of tagSlugsToSync) {
    const tag = localTags.find((t) => t.slug === slug);
    if (!tag) {
      dequeuePendingTag(slug);
      continue;
    }
    try {
      const { error } = await supabase
        .from("expedition_tag_catalog")
        .upsert(
          {
            slug: tag.slug,
            label: tag.label,
            group_key: tag.group_key,
            environment_scope: tag.environment_scope,
            is_custom: true,
          },
          { onConflict: "slug" }
        );
      if (error) {
        if (isExpeditionTableMissingError(error)) {
          tableMissing = true;
          break;
        }
      } else {
        dequeuePendingTag(slug);
        syncedTags += 1;
      }
    } catch (err) {
      if (isExpeditionTableMissingError(err)) {
        tableMissing = true;
        break;
      }
    }
  }

  // 2. Sincronizar fichas pendientes
  if (!tableMissing) {
    const localGuides = readLocalGuides();
    for (const id of guideIdsToSync) {
      const guide = localGuides.find((g) => g.id === id);
      if (!guide) {
        dequeuePendingGuide(id);
        continue;
      }
      const res = await saveExpeditionGuide(guide);
      if (res.persistedInSupabase) {
        syncedGuides += 1;
      } else if (res.tableMissing) {
        tableMissing = true;
        break;
      }
    }
  }

  const afterQueue = readExpeditionSyncQueue();
  if (syncedGuides > 0 || syncedTags > 0) {
    writeExpeditionSyncQueue({
      ...afterQueue,
      lastSyncedAt: new Date().toISOString(),
    });
  }

  const finalQueue = readExpeditionSyncQueue();
  let message = "Sincronización completada.";
  if (tableMissing) {
    message =
      "Aún no se detecta public.expedition_guides en Supabase. Ejecuta 20261211_expedition_guides.sql y vuelve a sincronizar.";
  } else if (syncedGuides > 0 || syncedTags > 0) {
    message = `Sincronizado con Supabase: ${syncedGuides} ficha(s) y ${syncedTags} etiqueta(s).`;
  } else if (finalQueue.pendingGuideIds.length > 0 || finalQueue.pendingTagSlugs.length > 0) {
    message = "No se pudo completar la sincronización; los datos siguen protegidos en tu cola local.";
  }

  return {
    syncedGuides,
    syncedTags,
    remainingGuides: finalQueue.pendingGuideIds.length,
    remainingTags: finalQueue.pendingTagSlugs.length,
    tableMissing,
    message,
  };
}

// =============================================================================
// CATÁLOGO PERSISTENTE DE ETIQUETAS PERSONALIZADAS
// =============================================================================

function readLocalTags(): ExpeditionCustomTag[] {
  if (typeof window === "undefined") return [...DEFAULT_EXPEDITION_TAGS];
  const saved = safeParseJson<ExpeditionCustomTag[]>(localStorage.getItem(LOCAL_TAGS_KEY), []);
  const bySlug = new Map<string, ExpeditionCustomTag>();
  for (const tag of DEFAULT_EXPEDITION_TAGS) {
    bySlug.set(tag.slug, tag);
  }
  for (const tag of saved) {
    if (tag?.slug) bySlug.set(tag.slug, tag);
  }
  return Array.from(bySlug.values());
}

function writeLocalTags(tags: ExpeditionCustomTag[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_TAGS_KEY, JSON.stringify(tags));
  } catch {
    // ignore
  }
}

export async function fetchExpeditionTagCatalog(): Promise<ExpeditionCustomTag[]> {
  const localTags = readLocalTags();
  try {
    const { data, error } = await supabase
      .from("expedition_tag_catalog")
      .select("id, slug, label, group_key, environment_scope, usage_count, is_custom")
      .order("usage_count", { ascending: false })
      .limit(250);

    if (error) throw error;

    const bySlug = new Map<string, ExpeditionCustomTag>();
    for (const t of localTags) bySlug.set(t.slug, t);
    for (const row of data || []) {
      if (!row?.slug) continue;
      bySlug.set(String(row.slug), {
        id: row.id,
        slug: String(row.slug),
        label: String(row.label),
        group_key: (row.group_key || "general") as ExpeditionTagGroupKey,
        environment_scope: Array.isArray(row.environment_scope) ? row.environment_scope : ["general"],
        usage_count: Number(row.usage_count || 1),
        is_custom: Boolean(row.is_custom),
      });
    }
    const merged = Array.from(bySlug.values());
    writeLocalTags(merged);
    return merged;
  } catch {
    return localTags;
  }
}

export async function createOrReuseCustomTag(params: {
  label: string;
  group_key?: ExpeditionTagGroupKey;
  environment?: ExpeditionEnvironmentType | null;
  created_by?: string | null;
}): Promise<ExpeditionCustomTag> {
  const cleanLabel = params.label.trim().replace(/\s+/g, " ").slice(0, 60);
  const slug = slugifyGuideText(cleanLabel);
  const newTag: ExpeditionCustomTag = {
    slug,
    label: cleanLabel,
    group_key: params.group_key || "general",
    environment_scope: params.environment ? [params.environment] : ["general"],
    usage_count: 1,
    is_custom: true,
  };

  const current = readLocalTags();
  const existingLocal = current.find((t) => t.slug === slug);
  if (existingLocal) {
    return existingLocal;
  }

  writeLocalTags([...current, newTag]);

  try {
    const { data, error } = await supabase
      .from("expedition_tag_catalog")
      .upsert(
        {
          slug: newTag.slug,
          label: newTag.label,
          group_key: newTag.group_key,
          environment_scope: newTag.environment_scope,
          is_custom: true,
          created_by: params.created_by || null,
        },
        { onConflict: "slug" }
      )
      .select("id, slug, label, group_key, environment_scope, usage_count, is_custom")
      .single();

    if (!error && data) {
      const persisted: ExpeditionCustomTag = {
        id: data.id,
        slug: data.slug,
        label: data.label,
        group_key: (data.group_key || "general") as ExpeditionTagGroupKey,
        environment_scope: Array.isArray(data.environment_scope) ? data.environment_scope : ["general"],
        usage_count: Number(data.usage_count || 1),
        is_custom: Boolean(data.is_custom),
      };
      writeLocalTags([...current.filter((t) => t.slug !== slug), persisted]);
      dequeuePendingTag(slug);
      return persisted;
    }
    enqueuePendingTag(slug);
  } catch {
    // Mantiene respaldo local en cola para sincronizarse
    enqueuePendingTag(slug);
  }

  return newTag;
}

/**
 * Comprime una foto capturada en campo a WebP/JPEG ligero (máx 1000px) para ahorrar datos móviles
 * y facilitar almacenamiento en JSONB o Supabase Storage.
 */
export async function compressFieldPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer la fotografía."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Formato de imagen no soportado."));
      img.onload = () => {
        const maxSide = 960;
        let width = img.width;
        let height = img.height;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result || ""));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL("image/webp", 0.72);
        resolve(compressed.startsWith("data:image/webp") ? compressed : canvas.toDataURL("image/jpeg", 0.74));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Convierte un Blob de nota de voz corta a Data URL ligero para conservarlo junto al pin.
 */
export async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo procesar la nota de voz."));
    reader.onloadend = () => resolve(String(reader.result || ""));
    reader.readAsDataURL(blob);
  });
}
