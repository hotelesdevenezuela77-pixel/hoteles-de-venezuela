import { supabase } from "./supabase";
import { isValidCommercialFolio, normalizeCommercialFolio } from "./commercialEmailTemplates";
import {
  createClientUuid,
  isTableUnavailable,
  markTableUnavailableIfMissing,
} from "./ownerPersistence";

export type EmailOutboundStatus = "sent" | "delivered" | "failed" | "queued" | "draft";

export function isSentOrDeliveredStatus(status?: string | null): boolean {
  const s = String(status || "").toLowerCase().trim();
  return s === "sent" || s === "delivered";
}

export interface EmailOutboundPayload {
  body?: string;
  body_html?: string | null;
  slug?: string | null;
  template_key?: string | null;
  template_name?: string | null;
  recipient_role?: "recepcion_general" | "ventas_gerencia" | null;
  signature_included?: boolean;
  signature_id?: string | null;
  provider?: string;
  provider_message_id?: string | null;
  reply_to?: string | null;
  bcc?: string[];
  bcc_backup_enabled?: boolean;
  provider_response?: unknown;
  error?: string | null;
  sent_by_email?: string | null;
  ip_address?: string | null;
  geo_data?: Record<string, unknown> | null;
}

export interface EmailOutboundLog {
  id: string;
  recipient_email: string;
  sender_email: string;
  subject: string;
  folio: string | null;
  slug: string | null;
  template_name: string | null;
  body_text: string | null;
  status: EmailOutboundStatus;
  provider_message_id: string | null;
  error_message: string | null;
  metadata: EmailOutboundPayload;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  // Alias retrocompatibles para consumidores existentes
  to_email: string;
  from_email: string;
  payload: EmailOutboundPayload;
  sent_at: string;
  local_only?: boolean;
}

export function normalizeEmailOutboundLog(raw: any): EmailOutboundLog {
  const meta: EmailOutboundPayload =
    raw?.metadata && typeof raw.metadata === "object"
      ? raw.metadata
      : raw?.payload && typeof raw.payload === "object"
        ? raw.payload
        : {};
  const payloadObj: EmailOutboundPayload =
    raw?.payload && typeof raw.payload === "object" ? raw.payload : meta;

  const recipientEmail = String(raw?.recipient_email || raw?.to_email || "").trim();
  const senderEmail = String(raw?.sender_email || raw?.from_email || "").trim();
  const createdAt = String(raw?.created_at || raw?.sent_at || new Date().toISOString());
  const updatedAt = String(raw?.updated_at || createdAt);
  const rawStatus = String(raw?.status || "sent").toLowerCase().trim();
  const status: EmailOutboundStatus =
    rawStatus === "draft"
      ? "draft"
      : rawStatus === "delivered"
        ? "delivered"
        : rawStatus === "failed"
          ? "failed"
          : rawStatus === "queued"
            ? "queued"
            : "sent";
  const slug = raw?.slug ?? meta.slug ?? payloadObj.slug ?? null;
  const templateName = raw?.template_name ?? meta.template_name ?? payloadObj.template_name ?? null;
  const bodyText = raw?.body_text ?? meta.body ?? payloadObj.body ?? null;
  const providerMessageId =
    raw?.provider_message_id ?? meta.provider_message_id ?? payloadObj.provider_message_id ?? null;
  const errorMessage = raw?.error_message ?? meta.error ?? payloadObj.error ?? null;

  const mergedPayload: EmailOutboundPayload = {
    ...meta,
    ...payloadObj,
    body: bodyText ?? payloadObj.body ?? meta.body,
    slug,
    template_name: templateName,
    provider_message_id: providerMessageId,
    error: errorMessage,
  };

  return {
    id: String(raw?.id || ""),
    recipient_email: recipientEmail,
    sender_email: senderEmail,
    subject: String(raw?.subject || ""),
    folio: raw?.folio ?? null,
    slug,
    template_name: templateName,
    body_text: bodyText,
    status,
    provider_message_id: providerMessageId,
    error_message: errorMessage,
    metadata: mergedPayload,
    created_by: raw?.created_by ?? null,
    created_at: createdAt,
    updated_at: updatedAt,
    to_email: recipientEmail,
    from_email: senderEmail,
    payload: mergedPayload,
    sent_at: updatedAt,
    local_only: Boolean(raw?.local_only),
  };
}

export interface SendCommercialEmailInput {
  to_email: string;
  from_email?: string;
  bcc?: string[] | string | null;
  subject: string;
  body: string;
  folio?: string | null;
  include_signature: boolean;
  template_key?: string | null;
  template_name?: string | null;
  recipient_role?: "recepcion_general" | "ventas_gerencia" | null;
}

export interface SendCommercialEmailResult {
  ok: boolean;
  status: EmailOutboundStatus;
  id?: string;
  from_email?: string;
  sender_alias?: string;
  reply_to?: string;
  bcc?: string[];
  provider_message_id?: string | null;
  sent_at?: string;
  persisted?: boolean;
  persist_error?: string | null;
  persist_hint?: string | null;
  record?: EmailOutboundLog;
  error?: string;
  missing_env?: string[];
}

export interface ResendEmailStatusResult {
  ok: boolean;
  provider_id: string;
  last_event?: string | null;
  from?: string | null;
  to?: string[];
  subject?: string | null;
  created_at?: string | null;
  raw?: Record<string, unknown>;
  error?: string;
}

const EMAIL_OUTBOUND_DRAFTS_TABLE = "email_outbound_drafts";
const LOCAL_EMAIL_DRAFTS_FALLBACK_KEY = "hdv_commercial_email_drafts_fallback_v2";
const LEGACY_LOCAL_EMAIL_DRAFTS_KEY = "hdv_commercial_email_drafts_v1";
const EMAIL_DRAFTS_SITE_SETTINGS_KEY = "hdv_commercial_email_drafts_v1";

function parseTimestampMs(iso?: string | null): number {
  if (!iso) return 0;
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeEmailOutboundDraftRow(raw: any): EmailOutboundLog {
  const meta: EmailOutboundPayload =
    raw?.metadata && typeof raw.metadata === "object" ? raw.metadata : {};
  const bccList = Array.isArray(raw?.bcc)
    ? raw.bcc.map((item: unknown) => String(item).trim()).filter(Boolean)
    : Array.isArray(meta.bcc)
      ? meta.bcc
      : [];

  return normalizeEmailOutboundLog({
    id: String(raw?.draft_id || raw?.id || ""),
    recipient_email: String(raw?.recipient_email || ""),
    sender_email: String(raw?.sender_email || "ventas@hotelesdevenezuela.com"),
    subject: String(raw?.subject || "(Borrador sin asunto)"),
    folio: raw?.folio ?? null,
    slug: raw?.slug ?? meta.slug ?? null,
    template_name: raw?.template_name ?? meta.template_name ?? "Redacción libre",
    body_text: raw?.body_text ?? meta.body ?? "",
    status: "draft",
    created_by: raw?.user_id ?? raw?.created_by ?? null,
    created_at: raw?.created_at || raw?.updated_at || new Date().toISOString(),
    updated_at: raw?.updated_at || raw?.created_at || new Date().toISOString(),
    metadata: {
      ...meta,
      body: raw?.body_text ?? meta.body ?? "",
      body_html: raw?.body_html ?? meta.body_html ?? null,
      slug: raw?.slug ?? meta.slug ?? null,
      template_key: raw?.template_key ?? meta.template_key ?? "libre",
      template_name: raw?.template_name ?? meta.template_name ?? "Redacción libre",
      recipient_role: raw?.recipient_role ?? meta.recipient_role ?? null,
      signature_included:
        typeof raw?.include_signature === "boolean"
          ? raw.include_signature
          : meta.signature_included ?? true,
      bcc: bccList,
      bcc_backup_enabled:
        typeof raw?.bcc_backup_enabled === "boolean"
          ? raw.bcc_backup_enabled
          : meta.bcc_backup_enabled ?? bccList.length > 0,
    },
    local_only: false,
  });
}

function readLocalFallbackEmailDrafts(): EmailOutboundLog[] {
  if (typeof window === "undefined") return [];
  const merged = new Map<string, EmailOutboundLog>();
  for (const key of [LOCAL_EMAIL_DRAFTS_FALLBACK_KEY, LEGACY_LOCAL_EMAIL_DRAFTS_KEY]) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) continue;
      for (const item of parsed) {
        const normalized = normalizeEmailOutboundLog({
          ...item,
          status: "draft",
          local_only: true,
        });
        if (!normalized.id) continue;
        const existing = merged.get(normalized.id);
        if (
          !existing ||
          parseTimestampMs(normalized.updated_at) >= parseTimestampMs(existing.updated_at)
        ) {
          merged.set(normalized.id, normalized);
        }
      }
    } catch {
      // ignore corrupted storage
    }
  }
  return Array.from(merged.values());
}

function writeLocalFallbackEmailDrafts(drafts: EmailOutboundLog[]) {
  if (typeof window === "undefined") return;
  try {
    if (drafts.length === 0) {
      localStorage.removeItem(LOCAL_EMAIL_DRAFTS_FALLBACK_KEY);
    } else {
      localStorage.setItem(
        LOCAL_EMAIL_DRAFTS_FALLBACK_KEY,
        JSON.stringify(drafts.map((d) => ({ ...d, status: "draft", local_only: true })))
      );
    }
  } catch {
    // ignore storage quota errors
  }
}

function removeLocalFallbackEmailDraftById(draftId: string) {
  if (typeof window === "undefined" || !draftId) return;
  try {
    const remaining = readLocalFallbackEmailDrafts().filter((d) => d.id !== draftId);
    writeLocalFallbackEmailDrafts(remaining);
    const legacyRaw = localStorage.getItem(LEGACY_LOCAL_EMAIL_DRAFTS_KEY);
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw);
      if (Array.isArray(parsed)) {
        const nextLegacy = parsed.filter((d: any) => String(d?.id || "") !== draftId);
        if (nextLegacy.length === 0) {
          localStorage.removeItem(LEGACY_LOCAL_EMAIL_DRAFTS_KEY);
        } else {
          localStorage.setItem(LEGACY_LOCAL_EMAIL_DRAFTS_KEY, JSON.stringify(nextLegacy));
        }
      }
    }
  } catch {
    // ignore storage errors
  }
}

async function readRemoteEmailDraftsFromTable(): Promise<{
  ok: boolean;
  drafts: EmailOutboundLog[];
  error?: string;
}> {
  if (isTableUnavailable(EMAIL_OUTBOUND_DRAFTS_TABLE)) {
    return { ok: false, drafts: [], error: "Tabla email_outbound_drafts no disponible" };
  }
  try {
    const { data, error } = await supabase
      .from(EMAIL_OUTBOUND_DRAFTS_TABLE)
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(100);

    if (error) {
      markTableUnavailableIfMissing(EMAIL_OUTBOUND_DRAFTS_TABLE, error);
      return { ok: false, drafts: [], error: error.message };
    }

    return {
      ok: true,
      drafts: Array.isArray(data) ? data.map(normalizeEmailOutboundDraftRow) : [],
    };
  } catch (err: any) {
    markTableUnavailableIfMissing(EMAIL_OUTBOUND_DRAFTS_TABLE, err);
    return { ok: false, drafts: [], error: String(err?.message || "Error de red") };
  }
}

async function readLegacyRemoteEmailDraftsFromSiteSettings(): Promise<EmailOutboundLog[] | null> {
  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("setting_value")
      .eq("setting_key", EMAIL_DRAFTS_SITE_SETTINGS_KEY)
      .maybeSingle();

    if (error || !data?.setting_value) return null;
    const parsed =
      typeof data.setting_value === "string"
        ? JSON.parse(data.setting_value)
        : data.setting_value;
    const list = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.drafts)
        ? parsed.drafts
        : [];
    return list.map((d: any) => normalizeEmailOutboundLog({ ...d, status: "draft", local_only: false }));
  } catch {
    return null;
  }
}

async function removeDraftFromLegacySiteSettings(draftId: string): Promise<void> {
  try {
    const legacy = await readLegacyRemoteEmailDraftsFromSiteSettings();
    if (!legacy || !legacy.some((d) => d.id === draftId)) return;
    const next = legacy.filter((d) => d.id !== draftId);
    await supabase.from("site_settings").upsert(
      {
        setting_key: EMAIL_DRAFTS_SITE_SETTINGS_KEY,
        setting_value: JSON.stringify({
          drafts: next.slice(0, 100),
          updatedAt: new Date().toISOString(),
        }),
      },
      { onConflict: "setting_key" }
    );
  } catch {
    // non-fatal legacy cleanup
  }
}

export interface SaveCommercialEmailDraftInput {
  draft_id?: string | null;
  user_id?: string | null;
  to_email: string;
  from_email?: string;
  bcc?: string[];
  bcc_backup_enabled?: boolean;
  subject: string;
  body: string;
  body_html?: string;
  folio?: string | null;
  slug?: string | null;
  include_signature: boolean;
  template_key?: string | null;
  template_name?: string | null;
  recipient_role?: "recepcion_general" | "ventas_gerencia" | null;
}

export interface SaveCommercialEmailDraftResult {
  draft: EmailOutboundLog;
  persistedToSupabase: boolean;
  syncStorage: "supabase" | "local_fallback";
  error?: string;
}

export async function saveCommercialEmailDraft(
  input: SaveCommercialEmailDraftInput
): Promise<SaveCommercialEmailDraftResult> {
  const nowIso = new Date().toISOString();
  const cleanRecipient = input.to_email.trim();
  const cleanSender = input.from_email?.trim() || "ventas@hotelesdevenezuela.com";
  const cleanSubject = input.subject.trim() || "(Borrador sin asunto)";
  const cleanFolio = input.folio?.trim()
    ? normalizeCommercialFolio(input.folio)
    : null;
  const cleanSlug = input.slug?.trim() || null;
  const draftId = String(input.draft_id || "").trim() || createClientUuid();
  const cleanBcc = Array.isArray(input.bcc)
    ? input.bcc.map((b) => b.trim()).filter(Boolean)
    : [];

  let resolvedUserId = String(input.user_id || "").trim();
  if (!resolvedUserId) {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      resolvedUserId = String(sessionData?.session?.user?.id || "").trim();
    } catch {
      resolvedUserId = "";
    }
  }

  const metadata: EmailOutboundPayload = {
    body: input.body,
    body_html: input.body_html || null,
    slug: cleanSlug,
    template_key: input.template_key || "libre",
    template_name: input.template_name || "Redacción libre",
    recipient_role: input.recipient_role || null,
    signature_included: input.include_signature,
    bcc: cleanBcc,
    bcc_backup_enabled: Boolean(input.bcc_backup_enabled),
  };

  let dbError: string | undefined;

  // 1. Persistencia primaria atómica: UPSERT en public.email_outbound_drafts por (draft_id, user_id)
  if (resolvedUserId && !isTableUnavailable(EMAIL_OUTBOUND_DRAFTS_TABLE)) {
    try {
      const upsertRow = {
        draft_id: draftId,
        user_id: resolvedUserId,
        recipient_email: cleanRecipient,
        sender_email: cleanSender,
        subject: cleanSubject,
        body_text: input.body,
        body_html: input.body_html || null,
        folio: cleanFolio,
        slug: cleanSlug,
        template_key: input.template_key || "libre",
        template_name: input.template_name || "Redacción libre",
        recipient_role: input.recipient_role || null,
        include_signature: Boolean(input.include_signature),
        bcc: cleanBcc,
        bcc_backup_enabled: Boolean(input.bcc_backup_enabled),
        metadata,
        updated_at: nowIso,
      };

      const { data, error } = await supabase
        .from(EMAIL_OUTBOUND_DRAFTS_TABLE)
        .upsert(upsertRow, { onConflict: "draft_id,user_id" })
        .select("*")
        .maybeSingle();

      if (!error && data) {
        // Éxito en BD: limpiar cualquier copia local pendiente de este borrador
        removeLocalFallbackEmailDraftById(draftId);
        return {
          draft: normalizeEmailOutboundDraftRow(data),
          persistedToSupabase: true,
          syncStorage: "supabase",
        };
      }

      if (error) {
        markTableUnavailableIfMissing(EMAIL_OUTBOUND_DRAFTS_TABLE, error);
        dbError = error.message || "Error al guardar borrador en Supabase";
      }
    } catch (err: any) {
      markTableUnavailableIfMissing(EMAIL_OUTBOUND_DRAFTS_TABLE, err);
      dbError = String(err?.message || "Error de red al guardar borrador");
    }
  } else if (!resolvedUserId) {
    dbError = "Sesión sin user_id activo para sincronizar en Supabase";
  } else {
    dbError = "Tabla public.email_outbound_drafts pendiente de migración en Supabase";
  }

  // 2. Fallback en localStorage SOLO cuando falla la red o la base de datos
  const existingLocal = readLocalFallbackEmailDrafts();
  const prevLocal = existingLocal.find((d) => d.id === draftId);
  const localDraft = normalizeEmailOutboundLog({
    id: draftId,
    recipient_email: cleanRecipient,
    sender_email: cleanSender,
    subject: cleanSubject,
    folio: cleanFolio,
    slug: cleanSlug,
    template_name: input.template_name || "Redacción libre",
    body_text: input.body,
    status: "draft",
    created_by: resolvedUserId || null,
    created_at: prevLocal?.created_at || nowIso,
    updated_at: nowIso,
    metadata,
    local_only: true,
  });

  writeLocalFallbackEmailDrafts([
    localDraft,
    ...existingLocal.filter((d) => d.id !== draftId),
  ]);

  return {
    draft: localDraft,
    persistedToSupabase: false,
    syncStorage: "local_fallback",
    error: dbError,
  };
}

export async function deleteCommercialEmailDraft(
  draftId: string
): Promise<{ deletedFromSupabase: boolean }> {
  removeLocalFallbackEmailDraftById(draftId);

  let deletedRemote = false;

  if (!isTableUnavailable(EMAIL_OUTBOUND_DRAFTS_TABLE)) {
    try {
      const { error } = await supabase
        .from(EMAIL_OUTBOUND_DRAFTS_TABLE)
        .delete()
        .eq("draft_id", draftId);
      if (!error) {
        deletedRemote = true;
      } else {
        markTableUnavailableIfMissing(EMAIL_OUTBOUND_DRAFTS_TABLE, error);
      }
    } catch (err) {
      markTableUnavailableIfMissing(EMAIL_OUTBOUND_DRAFTS_TABLE, err);
    }
  }

  await removeDraftFromLegacySiteSettings(draftId);

  // Si además existía un borrador nativo en email_outbound_logs con UUID válido, eliminarlo limpiamente
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(draftId)) {
    const { error: logDelErr } = await supabase
      .from("email_outbound_logs")
      .delete()
      .eq("id", draftId)
      .eq("status", "draft");
    if (!logDelErr) {
      deletedRemote = true;
    }
  }

  return { deletedFromSupabase: deletedRemote };
}

async function fetchEmailOutboundLogsViaAdminApi(limit: number): Promise<{
  ok: boolean;
  logs: EmailOutboundLog[];
  error?: string;
  source?: string;
}> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData?.session?.access_token;
    if (!accessToken) {
      return {
        ok: false,
        logs: [],
        error: "Sesión administrativa sin token activo para consultar /api/send-commercial-email.",
      };
    }

    const response = await fetch(
      `/api/send-commercial-email?action=list&limit=${encodeURIComponent(String(limit))}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: "application/json",
        },
      }
    );

    const rawText = await response.text();
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      return {
        ok: false,
        logs: [],
        error: `Respuesta no JSON (HTTP ${response.status}) desde /api/send-commercial-email?action=list.`,
      };
    }

    if (!response.ok || parsed?.ok !== true) {
      return {
        ok: false,
        logs: [],
        error:
          typeof parsed?.error === "string"
            ? parsed.error
            : `Error HTTP ${response.status} leyendo historial de correos.`,
      };
    }

    const rawLogs = Array.isArray(parsed.logs) ? parsed.logs : [];
    return {
      ok: true,
      logs: rawLogs.map(normalizeEmailOutboundLog),
      source: typeof parsed.source === "string" ? parsed.source : "admin_api",
    };
  } catch (err: any) {
    return {
      ok: false,
      logs: [],
      error: String(err?.message || "Error de red al consultar /api/send-commercial-email?action=list."),
    };
  }
}

export async function fetchEmailOutboundLogs(limit = 150): Promise<EmailOutboundLog[]> {
  const [outboundRes, tableDraftsRes, legacySiteDrafts] = await Promise.all([
    supabase
      .from("email_outbound_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit),
    readRemoteEmailDraftsFromTable(),
    readLegacyRemoteEmailDraftsFromSiteSettings(),
  ]);

  let { data, error } = outboundRes;

  // Respaldo transparente si la tabla en BD todavía ordena por sent_at (esquema previo)
  if (error && /created_at/i.test(error.message || "")) {
    const legacyRes = await supabase
      .from("email_outbound_logs")
      .select("*")
      .order("sent_at", { ascending: false })
      .limit(limit);
    data = legacyRes.data;
    error = legacyRes.error;
  }

  let remoteLogs: EmailOutboundLog[] = Array.isArray(data)
    ? data.map(normalizeEmailOutboundLog)
    : [];

  // Si la lectura directa en PostgREST falló o devolvió 0 filas (síntoma típico de RLS SELECT pendiente),
  // consultar el endpoint administrativo verificado (/api/send-commercial-email?action=list)
  if (error || remoteLogs.length === 0) {
    const apiRes = await fetchEmailOutboundLogsViaAdminApi(limit);
    if (apiRes.ok) {
      if (apiRes.logs.length > 0 && remoteLogs.length === 0) {
        console.warn(
          `[Correo Comercial] Historial cargado (${apiRes.logs.length} registros) vía endpoint admin autenticado (${apiRes.source}). Ejecuta 20261218_email_outbound_logs_canonical_rls_sync.sql en Supabase para habilitar también SELECT directo por RLS.`
        );
      }
      remoteLogs = apiRes.logs;
    } else if (error) {
      const combinedError = `Supabase RLS/SELECT: ${error.message || "Error de consulta"} | API Admin: ${apiRes.error || "No disponible"}`;
      console.error("[Correo Comercial] Error consultando public.email_outbound_logs:", combinedError);
      throw new Error(combinedError);
    } else if (apiRes.error && !/Respuesta no JSON/i.test(apiRes.error)) {
      // En entorno desplegado (Cloudflare Pages), reportar explícitamente cualquier error real de lectura
      console.error("[Correo Comercial] Error leyendo historial desde API Admin:", apiRes.error);
      throw new Error(apiRes.error);
    }
  }

  const byId = new Map<string, EmailOutboundLog>();
  const upsertNewer = (candidate: EmailOutboundLog) => {
    if (!candidate.id) return;
    const existing = byId.get(candidate.id);
    if (!existing) {
      byId.set(candidate.id, candidate);
      return;
    }
    // Nunca reemplazar un correo ya enviado por un borrador; entre borradores conservar el más reciente
    if (existing.status !== "draft" && candidate.status === "draft") return;
    if (existing.status === "draft" && candidate.status !== "draft") {
      byId.set(candidate.id, candidate);
      return;
    }
    if (parseTimestampMs(candidate.updated_at) > parseTimestampMs(existing.updated_at)) {
      byId.set(candidate.id, candidate);
    }
  };

  for (const log of remoteLogs) {
    upsertNewer(log);
  }
  for (const d of tableDraftsRes.drafts) {
    upsertNewer(d);
  }
  for (const d of legacySiteDrafts || []) {
    upsertNewer(d);
  }

  // Reintentar sincronizar borradores pendientes en localStorage cuando la tabla remota ya está disponible,
  // sin sobrescribir jamás borradores más recientes en ninguna dirección
  const localFallbackDrafts = readLocalFallbackEmailDrafts();
  for (const localDraft of localFallbackDrafts) {
    const existing = byId.get(localDraft.id);
    const localIsNewer =
      !existing ||
      parseTimestampMs(localDraft.updated_at) > parseTimestampMs(existing.updated_at);

    if (tableDraftsRes.ok && localIsNewer) {
      const meta = localDraft.metadata || localDraft.payload || {};
      const synced = await saveCommercialEmailDraft({
        draft_id: localDraft.id,
        to_email: localDraft.recipient_email || localDraft.to_email || "",
        from_email: localDraft.sender_email || localDraft.from_email || undefined,
        bcc: Array.isArray(meta.bcc) ? meta.bcc : [],
        bcc_backup_enabled: Boolean(meta.bcc_backup_enabled),
        subject: localDraft.subject === "(Borrador sin asunto)" ? "" : localDraft.subject || "",
        body: localDraft.body_text || meta.body || "",
        body_html: meta.body_html || undefined,
        folio: localDraft.folio,
        slug: localDraft.slug,
        include_signature: meta.signature_included ?? true,
        template_key: meta.template_key || "libre",
        template_name: localDraft.template_name || meta.template_name || "Redacción libre",
        recipient_role: meta.recipient_role || null,
      });
      upsertNewer(synced.draft);
    } else if (tableDraftsRes.ok && !localIsNewer) {
      // La versión remota es más reciente o igual: limpiar copia local obsoleta
      removeLocalFallbackEmailDraftById(localDraft.id);
    } else {
      // Sin red o tabla aún no disponible: conservar copia local visible con bandera local_only
      upsertNewer({ ...localDraft, local_only: true });
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    const ta = parseTimestampMs(a.updated_at || a.created_at);
    const tb = parseTimestampMs(b.updated_at || b.created_at);
    return tb - ta;
  });
}

export async function sendCommercialEmail(
  input: SendCommercialEmailInput
): Promise<SendCommercialEmailResult> {
  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData?.session?.access_token;

  if (!accessToken) {
    throw new Error("Tu sesión administrativa expiró. Vuelve a iniciar sesión para enviar correos.");
  }

  const rawFolio = (input.folio || "").trim();
  if (rawFolio && !isValidCommercialFolio(rawFolio)) {
    throw new Error(
      "El folio de referencia debe tener un formato válido tipo HDV-PR-2026-0006 (no ingreses correos electrónicos en este campo) o dejarse vacío."
    );
  }
  const safeFolio = rawFolio ? normalizeCommercialFolio(rawFolio) : null;

  const response = await fetch("/api/send-commercial-email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      to_email: input.to_email.trim(),
      from_email: input.from_email?.trim() || undefined,
      bcc: input.bcc ?? undefined,
      subject: input.subject.trim(),
      body: input.body.trim(),
      folio: safeFolio,
      include_signature: input.include_signature,
      template_key: input.template_key || null,
      template_name: input.template_name || null,
      recipient_role: input.recipient_role || null,
    }),
  });

  const rawText = await response.text();
  let parsed: SendCommercialEmailResult;
  try {
    parsed = JSON.parse(rawText) as SendCommercialEmailResult;
  } catch {
    throw new Error(
      response.ok
        ? "Respuesta inesperada del servidor de correo."
        : `Error HTTP ${response.status} al contactar el servicio de envío.`
    );
  }

  if (response.status === 401 || response.status === 403) {
    throw new Error(parsed.error || "No tienes permisos administrativos para enviar correos.");
  }

  // Persistencia atómica de respaldo con las 13 columnas canónicas reales si el servidor no pudo insertar en Supabase
  if (parsed.persisted !== true && (parsed.status === "sent" || parsed.status === "delivered" || parsed.status === "failed")) {
    try {
      const userId = sessionData?.session?.user?.id || null;
      const actorEmail = sessionData?.session?.user?.email || null;
      const nowIso = parsed.sent_at || new Date().toISOString();
      const senderAddr =
        parsed.sender_alias ||
        (parsed.from_email?.match(/<([^>]+)>/)?.[1] || parsed.from_email || input.from_email || "ventas@hotelesdevenezuela.com").trim();
      const normalizedBcc = Array.isArray(parsed.bcc)
        ? parsed.bcc
        : Array.isArray(input.bcc)
          ? input.bcc
          : [];
      const fallbackMeta = {
        body: input.body.trim(),
        sender_alias: senderAddr,
        sender_header: parsed.from_email || input.from_email || senderAddr,
        template_key: input.template_key || null,
        template_name: input.template_name || null,
        recipient_role: input.recipient_role || null,
        signature_included: input.include_signature,
        provider: "resend",
        provider_message_id: parsed.provider_message_id || null,
        reply_to: parsed.reply_to || senderAddr,
        bcc: normalizedBcc,
        bcc_backup_enabled: normalizedBcc.length > 0,
        error: parsed.error || null,
        sent_by_email: actorEmail,
        persisted_via: "client_atomic_fallback",
      };

      const canonicalRow = {
        id: parsed.id || crypto.randomUUID(),
        recipient_email: input.to_email.trim(),
        sender_email: senderAddr,
        subject: input.subject.trim(),
        folio: safeFolio,
        template_name: input.template_name || null,
        body_text: input.body.trim(),
        status: parsed.status === "delivered" ? "sent" : parsed.status,
        provider_message_id: parsed.provider_message_id || null,
        error_message: parsed.error || null,
        metadata: fallbackMeta,
        created_by: userId,
        created_at: nowIso,
      };

      const { data: insertedRow, error: fallbackErr } = await supabase
        .from("email_outbound_logs")
        .insert(canonicalRow)
        .select("*")
        .maybeSingle();

      if (!fallbackErr && insertedRow) {
        parsed.persisted = true;
        parsed.persist_error = null;
        parsed.persist_hint = null;
        parsed.record = normalizeEmailOutboundLog(insertedRow);
      } else if (fallbackErr) {
        parsed.persist_error =
          [parsed.persist_error, fallbackErr.message].filter(Boolean).join(" | ") ||
          fallbackErr.message;
      }
    } catch (fallbackEx: any) {
      parsed.persist_error =
        [parsed.persist_error, String(fallbackEx?.message || fallbackEx)]
          .filter(Boolean)
          .join(" | ");
    }
  } else if (parsed.record) {
    parsed.record = normalizeEmailOutboundLog(parsed.record);
  }

  return parsed;
}

export async function checkResendEmailStatus(
  providerId: string
): Promise<ResendEmailStatusResult> {
  const cleanId = providerId.trim();
  if (!cleanId) {
    throw new Error("No hay ID de proveedor para consultar.");
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData?.session?.access_token;
  if (!accessToken) {
    throw new Error("Tu sesión administrativa expiró. Vuelve a iniciar sesión.");
  }

  const response = await fetch(
    `/api/send-commercial-email?provider_id=${encodeURIComponent(cleanId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  const rawText = await response.text();
  let parsed: ResendEmailStatusResult;
  try {
    parsed = JSON.parse(rawText) as ResendEmailStatusResult;
  } catch {
    throw new Error(`Error HTTP ${response.status} al consultar estado en Resend.`);
  }

  if (response.status === 401 || response.status === 403) {
    throw new Error(parsed.error || "No tienes permisos administrativos para consultar Resend.");
  }

  return parsed;
}
