import { supabase } from "./supabase";
import { isValidCommercialFolio, normalizeCommercialFolio } from "./commercialEmailTemplates";

export type EmailOutboundStatus = "sent" | "failed" | "queued";

export interface EmailOutboundPayload {
  body?: string;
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
  template_name: string | null;
  body_text: string | null;
  status: EmailOutboundStatus;
  provider_message_id: string | null;
  error_message: string | null;
  metadata: EmailOutboundPayload;
  created_by: string | null;
  created_at: string;
  // Alias retrocompatibles para consumidores existentes
  to_email: string;
  from_email: string;
  payload: EmailOutboundPayload;
  sent_at: string;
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
  const rawStatus = String(raw?.status || "sent").toLowerCase().trim();
  const status: EmailOutboundStatus =
    rawStatus === "failed" ? "failed" : rawStatus === "queued" ? "queued" : "sent";
  const templateName = raw?.template_name ?? meta.template_name ?? payloadObj.template_name ?? null;
  const bodyText = raw?.body_text ?? meta.body ?? payloadObj.body ?? null;
  const providerMessageId =
    raw?.provider_message_id ?? meta.provider_message_id ?? payloadObj.provider_message_id ?? null;
  const errorMessage = raw?.error_message ?? meta.error ?? payloadObj.error ?? null;

  const mergedPayload: EmailOutboundPayload = {
    ...meta,
    ...payloadObj,
    body: bodyText ?? payloadObj.body ?? meta.body,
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
    template_name: templateName,
    body_text: bodyText,
    status,
    provider_message_id: providerMessageId,
    error_message: errorMessage,
    metadata: mergedPayload,
    created_by: raw?.created_by ?? null,
    created_at: createdAt,
    to_email: recipientEmail,
    from_email: senderEmail,
    payload: mergedPayload,
    sent_at: createdAt,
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

  return (data || []).map(normalizeEmailOutboundLog);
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
