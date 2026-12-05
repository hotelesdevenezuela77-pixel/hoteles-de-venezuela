// =============================================================================
// CLOUDFLARE PAGES FUNCTION: /api/send-commercial-email
// Envío puntual de correos comerciales con firma ejecutiva (HTML + Texto Plano),
// verificación administrativa por JWT de Supabase y registro en email_outbound_logs.
// Variables de entorno esperadas en Cloudflare Pages Secrets:
//   - EMAIL_API_KEY       (API key transaccional, compatible con Resend por defecto)
//   - DEFAULT_FROM_EMAIL  (ej. "Israel de Jesus <direccion@hotelesdevenezuela.com>")
//   - REPLY_TO_EMAIL      (opcional; buzón real para recibir respuestas)
//   - EMAIL_API_URL       (opcional; por defecto "https://api.resend.com/emails")
//   - SUPABASE_SERVICE_ROLE_KEY (opcional; si falta usa el JWT verificado del admin)
// =============================================================================

const DEFAULT_SUPABASE_URL = "https://ghgetcznlrilgocwigmj.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY = "sb_publishable_0ycztlhClHILzkaEml6gyw_rADY60GR";
const DEFAULT_EMAIL_API_URL = "https://api.resend.com/emails";
const FALLBACK_FROM_EMAIL = "Israel de Jesus <direccion@hotelesdevenezuela.com>";
const SIGNATURE_ID = "hdv_director_v1";
const OFFICIAL_WA_NUMBER = "584145069774";
const OFFICIAL_WA_DISPLAY = "+58 414-5069774";

const MASTER_ADMIN_EMAILS = new Set([
  "hotelesdevenezuela77@gmail.com",
  "webmasterpro177@gmail.com",
  "admin@hotelesdevenezuela.com",
]);

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

interface SendEmailBody {
  to_email?: string;
  from_email?: string;
  subject?: string;
  body?: string;
  folio?: string | null;
  include_signature?: boolean;
  template_key?: string | null;
  template_name?: string | null;
}

interface VerifiedAdmin {
  userId: string;
  email: string;
}

function jsonResponse(payload: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

function escapeHtml(raw: string): string {
  return String(raw || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const COMMERCIAL_FOLIO_REGEX = /^HDV-[A-Z0-9]{2,12}(?:-[A-Z0-9]{1,12})+$/;

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

function isValidCommercialFolio(raw: string): boolean {
  const cleaned = raw.trim().toUpperCase();
  if (!cleaned || cleaned.includes("@")) return false;
  return COMMERCIAL_FOLIO_REGEX.test(cleaned);
}

function extractAddressEmail(fromValue: string): string {
  const match = fromValue.match(/<([^>]+)>/);
  return (match ? match[1] : fromValue).trim();
}

/**
 * Sanea el Display Name del header From a ASCII limpio para máxima entregabilidad
 * en Gmail/Outlook sin alterar la dirección de correo entre <...>.
 */
function sanitizeFromHeader(rawFrom: string): string {
  const trimmed = String(rawFrom || "").trim();
  const match = trimmed.match(/^(.*?)<([^>]+)>$/);
  if (!match) {
    return trimmed.replace(/[\r\n]/g, "").trim();
  }
  const rawName = match[1].trim().replace(/^["']|["']$/g, "");
  const addr = match[2].trim().replace(/[\r\n]/g, "");
  const asciiName = rawName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/[<>"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return asciiName ? `${asciiName} <${addr}>` : addr;
}

function buildSignatureHtml(): string {
  const waHref = `https://wa.me/${OFFICIAL_WA_NUMBER}?text=${encodeURIComponent(
    "Hola Israel, respondo a su correo comercial de Hoteles de Venezuela."
  )}`;

  return [
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;margin-top:24px;border-collapse:collapse;font-family:Montserrat,Arial,Helvetica,sans-serif;color:#1e293b;">',
    '  <tr>',
    '    <td style="padding:0 0 12px 0;border-bottom:2px solid #00C8D4;">',
    '      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">',
    '        <tr>',
    '          <td style="vertical-align:middle;padding-right:14px;width:44px;">',
    '            <div style="width:40px;height:40px;border-radius:10px;background-color:#0e011f;color:#00C8D4;font-family:Georgia,serif;font-size:16px;font-weight:700;line-height:40px;text-align:center;letter-spacing:0.5px;">HDV</div>',
    '          </td>',
    '          <td style="vertical-align:middle;">',
    '            <div style="font-size:16px;font-weight:700;color:#0e011f;line-height:1.25;">Israel de Jes&uacute;s</div>',
    '            <div style="font-size:12px;font-weight:600;color:#9B00CC;line-height:1.35;margin-top:2px;">Director &mdash; Hoteles de Venezuela</div>',
    '          </td>',
    '        </tr>',
    '      </table>',
    '    </td>',
    '  </tr>',
    '  <tr>',
    '    <td style="padding:10px 0 12px 0;">',
    '      <div style="font-size:12px;font-weight:700;color:#0f172a;letter-spacing:0.2px;">Reservas directas sin intermediarios &middot; <span style="color:#FF0096;">0% comisiones</span></div>',
    '    </td>',
    '  </tr>',
    '  <tr>',
    '    <td style="padding:0;">',
    '      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">',
    '        <tr>',
    '          <td style="padding-right:10px;padding-bottom:6px;">',
    '            <a href="https://hotelesdevenezuela.com" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:7px 13px;background-color:#00C8D4;color:#ffffff;font-size:11px;font-weight:700;text-decoration:none;border-radius:6px;letter-spacing:0.3px;">hotelesdevenezuela.com</a>',
    '          </td>',
    '          <td style="padding-bottom:6px;">',
    `            <a href="${waHref}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:7px 13px;background-color:#FF0096;color:#ffffff;font-size:11px;font-weight:700;text-decoration:none;border-radius:6px;letter-spacing:0.3px;">WhatsApp Directo: ${OFFICIAL_WA_DISPLAY}</a>`,
    '          </td>',
    '        </tr>',
    '      </table>',
    '    </td>',
    '  </tr>',
    '</table>',
  ].join("\n");
}

function buildSignatureText(): string {
  return [
    "--------------------------------------------------",
    "Israel de Jesús | Director — Hoteles de Venezuela",
    "Reservas directas sin intermediarios · 0% comisiones",
    "Web: https://hotelesdevenezuela.com",
    `WhatsApp Directo: https://wa.me/${OFFICIAL_WA_NUMBER} (${OFFICIAL_WA_DISPLAY})`,
  ].join("\n");
}

function buildFinalEmailDocument(
  bodyText: string,
  includeSignature: boolean,
  folio: string | null
): { html: string; text: string } {
  const normalizedBody = bodyText.replace(/\r\n/g, "\n").trim();
  const paragraphs = normalizedBody
    .split(/\n{2,}/)
    .map((block) => `<p style="margin:0 0 14px 0;font-size:14px;line-height:1.65;color:#1e293b;">${escapeHtml(block).replace(/\n/g, "<br />")}</p>`)
    .join("\n");

  const folioRibbon = folio
    ? `<div style="margin:0 0 18px 0;padding:8px 12px;background-color:#f0fdfa;border-left:3px solid #00C8D4;border-radius:4px;font-size:12px;color:#0f172a;"><strong>Referencia:</strong> ${escapeHtml(folio)}</div>`
    : "";

  const html = [
    '<!doctype html>',
    '<html lang="es">',
    '<head><meta charset="UTF-8" /></head>',
    '<body style="margin:0;padding:24px 16px;background-color:#f8fafc;font-family:Montserrat,Arial,Helvetica,sans-serif;color:#1e293b;">',
    '  <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:620px;margin:0 auto;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:12px;border-collapse:separate;">',
    '    <tr>',
    '      <td style="padding:28px 28px 24px 28px;">',
    folioRibbon,
    paragraphs,
    includeSignature ? buildSignatureHtml() : "",
    '      </td>',
    '    </tr>',
    '  </table>',
    '</body>',
    '</html>',
  ]
    .filter(Boolean)
    .join("\n");

  const textParts: string[] = [];
  if (folio) {
    textParts.push(`Referencia: ${folio}`, "");
  }
  textParts.push(normalizedBody);
  if (includeSignature) {
    textParts.push("", buildSignatureText());
  }

  return {
    html,
    text: textParts.join("\n"),
  };
}

async function verifyAdminFromJwt(
  authHeader: string | null,
  supabaseUrl: string,
  anonKey: string,
  serviceRoleKey?: string
): Promise<{ admin?: VerifiedAdmin; status?: number; error?: string }> {
  if (!authHeader || !authHeader.toLowerCase().startsWith("bearer ")) {
    return { status: 401, error: "Token de sesión administrativa requerido." };
  }

  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    method: "GET",
    headers: {
      apikey: anonKey,
      Authorization: authHeader,
    },
  });

  if (!userRes.ok) {
    return { status: 401, error: "Sesión inválida o expirada." };
  }

  const user = (await userRes.json()) as { id?: string; email?: string };
  const userId = String(user?.id || "");
  const email = String(user?.email || "").toLowerCase().trim();

  if (!userId || !email) {
    return { status: 401, error: "No se pudo identificar al usuario autenticado." };
  }

  if (MASTER_ADMIN_EMAILS.has(email)) {
    return { admin: { userId, email } };
  }

  const profileAuthKey = serviceRoleKey || anonKey;
  const profileAuthHeader = serviceRoleKey ? `Bearer ${serviceRoleKey}` : authHeader;
  const profileRes = await fetch(
    `${supabaseUrl}/rest/v1/user_profiles?select=role&user_id=eq.${encodeURIComponent(userId)}&limit=1`,
    {
      headers: {
        apikey: profileAuthKey,
        Authorization: profileAuthHeader,
        Accept: "application/json",
      },
    }
  );

  if (profileRes.ok) {
    const rows = (await profileRes.json()) as Array<{ role?: string }>;
    const role = String(rows?.[0]?.role || "").toLowerCase().trim();
    if (role === "admin" || role === "superadmin" || role === "administrator") {
      return { admin: { userId, email } };
    }
  }

  return { status: 403, error: "Acceso denegado: se requieren privilegios de administrador." };
}

export async function onRequestOptions(): Promise<Response> {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet(context: any): Promise<Response> {
  const { request, env } = context;

  try {
    const supabaseUrl = env?.VITE_SUPABASE_URL || env?.SUPABASE_URL || DEFAULT_SUPABASE_URL;
    const anonKey = env?.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;
    const serviceRoleKey = env?.SUPABASE_SERVICE_ROLE_KEY as string | undefined;
    const authHeader = request.headers.get("Authorization");

    const authCheck = await verifyAdminFromJwt(authHeader, supabaseUrl, anonKey, serviceRoleKey);
    if (!authCheck.admin) {
      return jsonResponse(
        { ok: false, error: authCheck.error || "No autorizado." },
        authCheck.status || 401
      );
    }

    const url = new URL(request.url);
    const providerId = String(url.searchParams.get("provider_id") || "").trim();
    if (!providerId || !/^[a-zA-Z0-9_-]{6,120}$/.test(providerId)) {
      return jsonResponse(
        { ok: false, error: "Parámetro provider_id inválido o faltante." },
        400
      );
    }

    const emailApiKey = String(env?.EMAIL_API_KEY || "").trim();
    if (!emailApiKey) {
      return jsonResponse(
        { ok: false, error: "Falta configurar EMAIL_API_KEY en Cloudflare Pages para consultar Resend." },
        400
      );
    }

    const emailApiUrl = String(env?.EMAIL_API_URL || DEFAULT_EMAIL_API_URL)
      .trim()
      .replace(/\/+$/, "");

    const statusRes = await fetch(`${emailApiUrl}/${encodeURIComponent(providerId)}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${emailApiKey}`,
        Accept: "application/json",
      },
    });

    const rawText = await statusRes.text();
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      parsed = { raw: rawText.slice(0, 500) };
    }

    if (!statusRes.ok) {
      const errMsg =
        typeof parsed?.message === "string"
          ? parsed.message
          : `Error consultando estado en Resend (HTTP ${statusRes.status}).`;
      return jsonResponse({ ok: false, provider_id: providerId, error: errMsg, raw: parsed }, 200);
    }

    return jsonResponse(
      {
        ok: true,
        provider_id: providerId,
        last_event: typeof parsed?.last_event === "string" ? parsed.last_event : null,
        from: typeof parsed?.from === "string" ? parsed.from : null,
        to: Array.isArray(parsed?.to) ? parsed.to : [],
        subject: typeof parsed?.subject === "string" ? parsed.subject : null,
        created_at: typeof parsed?.created_at === "string" ? parsed.created_at : null,
        raw: parsed,
      },
      200
    );
  } catch (err: any) {
    return jsonResponse(
      { ok: false, error: String(err?.message || "Error consultando estado en Resend.") },
      500
    );
  }
}

export async function onRequestPost(context: any): Promise<Response> {
  const { request, env } = context;

  try {
    const supabaseUrl = env?.VITE_SUPABASE_URL || env?.SUPABASE_URL || DEFAULT_SUPABASE_URL;
    const anonKey = env?.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;
    const serviceRoleKey = env?.SUPABASE_SERVICE_ROLE_KEY as string | undefined;
    const authHeader = request.headers.get("Authorization");

    // 1. Verificar JWT y rol de administrador autorizado
    const authCheck = await verifyAdminFromJwt(authHeader, supabaseUrl, anonKey, serviceRoleKey);
    if (!authCheck.admin) {
      return jsonResponse(
        { ok: false, status: "failed", error: authCheck.error || "No autorizado." },
        authCheck.status || 401
      );
    }

    // 2. Parsear y validar entrada
    const input = (await request.json().catch(() => ({}))) as SendEmailBody;
    const toEmail = String(input.to_email || "").trim();
    const defaultFrom = String(env?.DEFAULT_FROM_EMAIL || FALLBACK_FROM_EMAIL).trim();
    const requestedFrom = String(input.from_email || "").trim();
    const fromEmail = sanitizeFromHeader(requestedFrom || defaultFrom);
    const configuredReplyTo = String(env?.REPLY_TO_EMAIL || "").trim();
    const replyToEmail =
      configuredReplyTo && isValidEmail(extractAddressEmail(configuredReplyTo))
        ? extractAddressEmail(configuredReplyTo)
        : extractAddressEmail(fromEmail);
    const subject = String(input.subject || "").trim();
    const bodyText = String(input.body || "").trim();
    const rawFolio = input.folio ? String(input.folio).trim().slice(0, 80) : "";
    if (rawFolio && !isValidCommercialFolio(rawFolio)) {
      return jsonResponse(
        {
          ok: false,
          status: "failed",
          error:
            "El campo folio solo acepta códigos válidos tipo HDV-PR-2026-0006 (no direcciones de correo) o debe quedar vacío.",
        },
        400
      );
    }
    const folio = rawFolio ? rawFolio.toUpperCase() : null;
    const includeSignature = input.include_signature !== false;
    const templateKey = input.template_key ? String(input.template_key).trim().slice(0, 80) : null;
    const templateName = input.template_name ? String(input.template_name).trim().slice(0, 120) : null;

    if (!isValidEmail(toEmail)) {
      return jsonResponse(
        { ok: false, status: "failed", error: "El correo destinatario (to_email) no tiene un formato válido." },
        400
      );
    }
    if (!isValidEmail(extractAddressEmail(fromEmail))) {
      return jsonResponse(
        { ok: false, status: "failed", error: "El correo remitente (from_email) no tiene un formato válido." },
        400
      );
    }
    if (!subject || subject.length > 240) {
      return jsonResponse(
        { ok: false, status: "failed", error: "El asunto es obligatorio (máximo 240 caracteres)." },
        400
      );
    }
    if (!bodyText || bodyText.length > 20000) {
      return jsonResponse(
        { ok: false, status: "failed", error: "El cuerpo del correo es obligatorio (máximo 20.000 caracteres)." },
        400
      );
    }

    // 3. Construir correo final (HTML + Texto Plano)
    const { html, text } = buildFinalEmailDocument(bodyText, includeSignature, folio);

    // 4. Capturar telemetría Edge para auditoría
    const ipAddress =
      request.headers.get("CF-Connecting-IP") ||
      request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
      null;
    const cf = (request as any).cf || {};
    const geoData = {
      country: request.headers.get("CF-IPCountry") || cf.country || null,
      city: cf.city || null,
      region: cf.region || null,
      timezone: cf.timezone || "America/Caracas",
      user_agent: request.headers.get("User-Agent") || null,
      edge_timestamp: new Date().toISOString(),
    };

    // 5. Despachar vía API transaccional (sin SMTP de hosting compartido)
    const emailApiKey = String(env?.EMAIL_API_KEY || "").trim();
    const emailApiUrl = String(env?.EMAIL_API_URL || DEFAULT_EMAIL_API_URL).trim();

    let sendStatus: "sent" | "failed" = "failed";
    let providerMessageId: string | null = null;
    let providerResponse: unknown = null;
    let errorMessage: string | null = null;
    const missingEnv: string[] = [];

    if (!emailApiKey) {
      missingEnv.push("EMAIL_API_KEY");
      if (!env?.DEFAULT_FROM_EMAIL) missingEnv.push("DEFAULT_FROM_EMAIL");
      errorMessage =
        "Falta configurar EMAIL_API_KEY (y DEFAULT_FROM_EMAIL con dominio autenticado SPF/DKIM/DMARC) en Cloudflare Pages → Environment variables.";
    } else {
      try {
        const providerRes = await fetch(emailApiUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${emailApiKey}`,
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [toEmail],
            subject,
            html,
            text,
            reply_to: replyToEmail,
          }),
        });

        const rawProviderBody = await providerRes.text();
        try {
          providerResponse = JSON.parse(rawProviderBody);
        } catch {
          providerResponse = { raw: rawProviderBody.slice(0, 500) };
        }

        if (providerRes.ok) {
          sendStatus = "sent";
          const respObj = providerResponse as Record<string, unknown>;
          providerMessageId =
            typeof respObj?.id === "string"
              ? respObj.id
              : typeof respObj?.messageId === "string"
                ? respObj.messageId
                : null;
        } else {
          sendStatus = "failed";
          const respObj = providerResponse as Record<string, unknown>;
          errorMessage =
            typeof respObj?.message === "string"
              ? respObj.message
              : typeof respObj?.error === "string"
                ? respObj.error
                : `Error del proveedor transaccional (HTTP ${providerRes.status}).`;
        }
      } catch (networkErr: any) {
        sendStatus = "failed";
        errorMessage = `Error de red al conectar con el proveedor de correo: ${String(networkErr?.message || networkErr)}`;
      }
    }

    // 6. Registrar resultado en public.email_outbound_logs (dispara trigger de auditoría en security_audit_logs)
    const sentAtIso = new Date().toISOString();
    const recordId = crypto.randomUUID();
    const payloadJson = {
      body: bodyText,
      template_key: templateKey,
      template_name: templateName,
      signature_included: includeSignature,
      signature_id: includeSignature ? SIGNATURE_ID : null,
      provider: emailApiUrl.includes("resend.com") ? "resend" : "transactional_api",
      provider_message_id: providerMessageId,
      reply_to: replyToEmail,
      provider_response: providerResponse,
      error: errorMessage,
      sent_by_email: authCheck.admin.email,
      ip_address: ipAddress,
      geo_data: geoData,
    };

    const rowToInsert = {
      id: recordId,
      folio,
      to_email: toEmail,
      from_email: fromEmail,
      subject,
      status: sendStatus,
      payload: payloadJson,
      sent_at: sentAtIso,
    };

    const dbApiKey = serviceRoleKey || anonKey;
    const dbAuthHeader = serviceRoleKey ? `Bearer ${serviceRoleKey}` : authHeader!;
    let persisted = false;
    let persistError: string | null = null;

    try {
      const insertRes = await fetch(`${supabaseUrl}/rest/v1/email_outbound_logs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: dbApiKey,
          Authorization: dbAuthHeader,
          Prefer: "return=representation",
        },
        body: JSON.stringify(rowToInsert),
      });
      persisted = insertRes.ok;
      if (!insertRes.ok) {
        persistError = (await insertRes.text()).slice(0, 300);
      }
    } catch (dbErr: any) {
      persistError = String(dbErr?.message || dbErr);
    }

    return jsonResponse(
      {
        ok: sendStatus === "sent",
        status: sendStatus,
        id: recordId,
        from_email: fromEmail,
        reply_to: replyToEmail,
        provider_message_id: providerMessageId,
        sent_at: sentAtIso,
        persisted,
        persist_error: persistError,
        record: rowToInsert,
        error: errorMessage || undefined,
        missing_env: missingEnv.length > 0 ? missingEnv : undefined,
      },
      200
    );
  } catch (err: any) {
    return jsonResponse(
      {
        ok: false,
        status: "failed",
        error: String(err?.message || "Error interno procesando el envío de correo."),
      },
      500
    );
  }
}
