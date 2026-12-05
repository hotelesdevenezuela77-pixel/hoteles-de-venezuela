import { supabase } from "./supabase";
import { isValidCommercialFolio, normalizeCommercialFolio } from "./commercialEmailTemplates";

export type EmailOutboundStatus = "sent" | "failed";

export interface EmailOutboundPayload {
  body?: string;
  template_key?: string | null;
  template_name?: string | null;
  signature_included?: boolean;
  signature_id?: string | null;
  provider?: string;
  provider_message_id?: string | null;
  reply_to?: string | null;
  provider_response?: unknown;
  error?: string | null;
  sent_by_email?: string | null;
  ip_address?: string | null;
  geo_data?: Record<string, unknown> | null;
}

export interface EmailOutboundLog {
  id: string;
  folio: string | null;
  to_email: string;
  from_email: string;
  subject: string;
  status: EmailOutboundStatus;
  payload: EmailOutboundPayload;
  sent_at: string;
}

export interface SendCommercialEmailInput {
  to_email: string;
  from_email?: string;
  subject: string;
  body: string;
  folio?: string | null;
  include_signature: boolean;
  template_key?: string | null;
  template_name?: string | null;
}

export interface SendCommercialEmailResult {
  ok: boolean;
  status: EmailOutboundStatus;
  id?: string;
  from_email?: string;
  reply_to?: string;
  provider_message_id?: string | null;
  sent_at?: string;
  persisted?: boolean;
  persist_error?: string | null;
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

export async function fetchEmailOutboundLogs(limit = 100): Promise<EmailOutboundLog[]> {
  const { data, error } = await supabase
    .from("email_outbound_logs")
    .select("id, folio, to_email, from_email, subject, status, payload, sent_at")
    .order("sent_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(error.message || "No se pudo consultar el historial de correos enviados.");
  }

  return (data || []) as EmailOutboundLog[];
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
      subject: input.subject.trim(),
      body: input.body.trim(),
      folio: safeFolio,
      include_signature: input.include_signature,
      template_key: input.template_key || null,
      template_name: input.template_name || null,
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
