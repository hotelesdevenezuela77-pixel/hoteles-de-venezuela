import { supabase } from "./supabase";
import { isValidCommercialFolio, normalizeCommercialFolio } from "./commercialEmailTemplates";

export type EmailOutboundStatus = "sent" | "failed" | "queued" | "draft";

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

const LOCAL_EMAIL_DRAFTS_STORAGE_KEY = "hdv_commercial_email_drafts_v1";

function readLocalEmailDrafts(): EmailOutboundLog[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_EMAIL_DRAFTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(normalizeEmailOutboundLog) : [];
  } catch {
    return [];
  }
}

function writeLocalEmailDrafts(drafts: EmailOutboundLog[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_EMAIL_DRAFTS_STORAGE_KEY, JSON.stringify(drafts));
  } catch {
    // ignore storage quota errors
  }
}

export interface SaveCommercialEmailDraftInput {
  draft_id?: string | null;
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

  const metadata: EmailOutboundPayload = {
    body: input.body,
    body_html: input.body_html || null,
    slug: cleanSlug,
    template_key: input.template_key || "libre",
    template_name: input.template_name || "Redacción libre",
    recipient_role: input.recipient_role || null,
    signature_included: input.include_signature,
    bcc: input.bcc || [],
    bcc_backup_enabled: Boolean(input.bcc_backup_enabled),
  };

  const rowPayload: Record<string, unknown> = {
    recipient_email: cleanRecipient,
    sender_email: cleanSender,
    to_email: cleanRecipient,
    from_email: cleanSender,
    subject: cleanSubject,
    folio: cleanFolio,
    slug: cleanSlug,
    template_name: input.template_name || "Redacción libre",
    body_text: input.body,
    status: "draft",
    metadata,
    payload: metadata,
    updated_at: nowIso,
  };

  const isLocalId = Boolean(input.draft_id && input.draft_id.startsWith("local-draft-"));

  try {
    const query =
      input.draft_id && !isLocalId
        ? supabase
            .from("email_outbound_logs")
            .update(rowPayload)
            .eq("id", input.draft_id)
            .eq("status", "draft")
            .select("*")
            .maybeSingle()
        : supabase
            .from("email_outbound_logs")
            .insert(rowPayload)
            .select("*")
            .maybeSingle();

    const { data, error } = await query;
    if (!error && data) {
      const normalized = normalizeEmailOutboundLog({ ...data, local_only: false });
      // Limpiar si antes existía como borrador local
      if (input.draft_id && isLocalId) {
        writeLocalEmailDrafts(
          readLocalEmailDrafts().filter((d) => d.id !== input.draft_id)
        );
      }
      return { draft: normalized, persistedToSupabase: true };
    }

    // Fallback local transparente si la migración SQL aún no se ejecutó en Supabase
    const localDraft = normalizeEmailOutboundLog({
      id: input.draft_id || `local-draft-${Date.now()}`,
      ...rowPayload,
      created_at: nowIso,
      sent_at: nowIso,
      local_only: true,
    });
    const prev = readLocalEmailDrafts().filter((d) => d.id !== localDraft.id);
    writeLocalEmailDrafts([localDraft, ...prev]);
    return {
      draft: localDraft,
      persistedToSupabase: false,
      error: error?.message,
    };
  } catch (err: any) {
    const localDraft = normalizeEmailOutboundLog({
      id: input.draft_id || `local-draft-${Date.now()}`,
      ...rowPayload,
      created_at: nowIso,
      sent_at: nowIso,
      local_only: true,
    });
    const prev = readLocalEmailDrafts().filter((d) => d.id !== localDraft.id);
    writeLocalEmailDrafts([localDraft, ...prev]);
    return {
      draft: localDraft,
      persistedToSupabase: false,
      error: err?.message,
    };
  }
}

export async function deleteCommercialEmailDraft(
  draftId: string
): Promise<{ deletedFromSupabase: boolean }> {
  const isLocalId = draftId.startsWith("local-draft-");
  writeLocalEmailDrafts(readLocalEmailDrafts().filter((d) => d.id !== draftId));

  if (isLocalId) {
    return { deletedFromSupabase: false };
  }

  try {
    const { error } = await supabase
      .from("email_outbound_logs")
      .delete()
      .eq("id", draftId)
      .eq("status", "draft");
    return { deletedFromSupabase: !error };
  } catch {
    return { deletedFromSupabase: false };
  }
}

export async function fetchEmailOutboundLogs(limit = 150): Promise<EmailOutboundLog[]> {
  let { data, error } = await supabase
    .from("email_outbound_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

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

  if (error) {
    throw new Error(error.message || "No se pudo consultar el historial de correos enviados.");
  }

  const remoteLogs = (data || []).map(normalizeEmailOutboundLog);
  const remoteIds = new Set(remoteLogs.map((l) => l.id));
  const localDrafts = readLocalEmailDrafts().filter((d) => !remoteIds.has(d.id));

  return [...localDrafts, ...remoteLogs].sort((a, b) => {
    const ta = new Date(a.updated_at || a.created_at).getTime();
    const tb = new Date(b.updated_at || b.created_at).getTime();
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
