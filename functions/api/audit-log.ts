// =============================================================================
// CLOUDFLARE PAGES FUNCTION: /api/audit-log
// Endpoint Forense en el Edge para captura de IP, Geo-Data Cloudflare y
// vinculación automática de Dominios Propios SaaS (apartoposadadelmar.net, etc.)
// =============================================================================

import {
  isAuthorizedAdminEmail,
  verifyAuthenticatedUserFromJwt,
  verifyStrictAdminRequest,
} from "../_lib/adminAccess";

const DEFAULT_SUPABASE_URL = "https://ghgetcznlrilgocwigmj.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY = "sb_publishable_0ycztlhClHILzkaEml6gyw_rADY60GR";

// Acciones administrativas exclusivas que exigen verificación estricta de admin/service_role
const PRIVILEGED_AUDIT_ACTION_PREFIXES = [
  "ADMIN_",
  "KILL_SWITCH",
  "LOCK_",
  "UNLOCK_",
  "SUSPEND_",
  "REVOKE_",
  "ROLE_CHANGE",
];

function isPrivilegedAuditAction(action: string): boolean {
  const upper = String(action || "").toUpperCase();
  return PRIVILEGED_AUDIT_ACTION_PREFIXES.some((prefix) => upper.startsWith(prefix));
}

// Mapa determinista de dominios propios al aire -> tenant_id en public.establishments
const DOMAIN_TO_TENANT_MAP: Record<string, { tenantId: number; tenantSlug: string; trustedCountry: string }> = {
  "apartoposadadelmar.net": {
    tenantId: 2,
    tenantSlug: "aparto-posada-del-mar",
    trustedCountry: "VE"
  },
  "www.apartoposadadelmar.net": {
    tenantId: 2,
    tenantSlug: "aparto-posada-del-mar",
    trustedCountry: "VE"
  },
  "posadaperlanegra.com": {
    tenantId: 66,
    tenantSlug: "posada-perla-negra",
    trustedCountry: "VE"
  },
  "www.posadaperlanegra.com": {
    tenantId: 66,
    tenantSlug: "posada-perla-negra",
    trustedCountry: "VE"
  },
  "oleajerestaurantbeach.club": {
    tenantId: 65,
    tenantSlug: "oleaje-tucacas",
    trustedCountry: "VE"
  },
  "www.oleajerestaurantbeach.club": {
    tenantId: 65,
    tenantSlug: "oleaje-tucacas",
    trustedCountry: "VE"
  },
  "oleajebeachclub.com": {
    tenantId: 65,
    tenantSlug: "oleaje-tucacas",
    trustedCountry: "VE"
  },
  "bocetoswebmasterpro.store": {
    tenantId: 28,
    tenantSlug: "my-campers",
    trustedCountry: "VE"
  },
  "www.bocetoswebmasterpro.store": {
    tenantId: 28,
    tenantSlug: "my-campers",
    trustedCountry: "VE"
  },
  "mycampers.com.ve": {
    tenantId: 28,
    tenantSlug: "my-campers",
    trustedCountry: "VE"
  },
  "hostalentre2aguas.com": {
    tenantId: 81,
    tenantSlug: "hostal-entre-2-aguas",
    trustedCountry: "VE"
  },
  "www.hostalentre2aguas.com": {
    tenantId: 81,
    tenantSlug: "hostal-entre-2-aguas",
    trustedCountry: "VE"
  }
};

function normalizeHostname(rawUrlOrHost: string | null | undefined): string {
  if (!rawUrlOrHost) return "hotelesdevenezuela.com";
  const cleaned = String(rawUrlOrHost)
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]
    .split(":")[0];
  return cleaned || "hotelesdevenezuela.com";
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-HDV-Tenant-Id, X-HDV-Source-Domain"
};

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet() {
  return new Response(
    JSON.stringify({ ok: false, error: "Método no permitido. Consulta de auditoría restringida a administradores." }),
    {
      status: 405,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    }
  );
}

export async function onRequestPost(context: any) {
  const { request, env } = context;

  try {
    const body = await request.json().catch(() => ({}));
    const supabaseUrl = env?.VITE_SUPABASE_URL || env?.SUPABASE_URL || DEFAULT_SUPABASE_URL;
    const serviceRoleKey = env?.SUPABASE_SERVICE_ROLE_KEY as string | undefined;
    const anonKey = env?.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;
    const authHeaderFromClient = request.headers.get("Authorization");

    const requestedAction = String(body.action || "SYSTEM_EVENT").toUpperCase();
    const claimedEmail = String(body.actor_email || "").trim().toLowerCase();

    // Validación de identidad estricta:
    // - Si se invoca una acción administrativa o se declara un correo admin autorizado, exigir JWT admin o service_role.
    // - Si viene un Authorization Bearer, verificarlo siempre para impedir suplantación de actor_id / actor_email.
    let verifiedActorId: string | null = null;
    let verifiedActorEmail: string | null = null;

    if (isPrivilegedAuditAction(requestedAction) || isAuthorizedAdminEmail(claimedEmail)) {
      const adminCheck = await verifyStrictAdminRequest(
        authHeaderFromClient,
        supabaseUrl,
        anonKey,
        serviceRoleKey
      );
      if (!adminCheck.admin) {
        return new Response(
          JSON.stringify({
            ok: false,
            error: adminCheck.error || "Acceso denegado: acción administrativa no autorizada.",
          }),
          {
            status: adminCheck.status || 403,
            headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
          }
        );
      }
      verifiedActorId = adminCheck.admin.viaServiceRole ? body.actor_id || null : adminCheck.admin.userId;
      verifiedActorEmail = adminCheck.admin.email;
    } else if (authHeaderFromClient && authHeaderFromClient.toLowerCase().startsWith("bearer ")) {
      const jwtCheck = await verifyAuthenticatedUserFromJwt(
        authHeaderFromClient,
        supabaseUrl,
        anonKey
      );
      if (!jwtCheck.user) {
        return new Response(
          JSON.stringify({ ok: false, error: jwtCheck.error || "Sesión inválida." }),
          {
            status: jwtCheck.status || 401,
            headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
          }
        );
      }
      verifiedActorId = jwtCheck.user.userId;
      verifiedActorEmail = jwtCheck.user.email;
    } else if (requestedAction !== "LOGIN_FAILED") {
      // Bloquear escrituras anónimas arbitrarias fuera del evento pre-auth LOGIN_FAILED
      return new Response(
        JSON.stringify({ ok: false, error: "Autenticación requerida para registrar eventos de auditoría." }),
        {
          status: 401,
          headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
        }
      );
    }

    // 1. Captura de cabeceras nativas de Cloudflare en el Edge
    const ipAddress =
      request.headers.get("CF-Connecting-IP") ||
      request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
      "127.0.0.1";

    const cf = (request as any).cf || {};
    const country = request.headers.get("CF-IPCountry") || cf.country || "VE";
    const city = cf.city || "Desconocida";
    const region = cf.region || "Desconocida";
    const asn = cf.asn || null;
    const asOrganization = cf.asOrganization || null;
    const timezone = cf.timezone || "America/Caracas";
    const userAgent = request.headers.get("User-Agent") || "Unknown";

    // 2. Resolución determinista del dominio de origen y tenant_id
    const headerOrigin = request.headers.get("Origin") || request.headers.get("Referer") || request.headers.get("Host");
    const explicitDomain = body.source_domain || request.headers.get("X-HDV-Source-Domain");
    const resolvedDomain = normalizeHostname(explicitDomain || headerOrigin);

    const mappedTenant = DOMAIN_TO_TENANT_MAP[resolvedDomain];
    const tenantId: number | null =
      typeof body.tenant_id === "number"
        ? body.tenant_id
        : mappedTenant
        ? mappedTenant.tenantId
        : null;

    const tenantSlug: string | null =
      body.tenant_slug || (mappedTenant ? mappedTenant.tenantSlug : null);

    const trustedCountry = mappedTenant?.trustedCountry || "VE";

    // 3. Clasificación y Detección Automática de Anomalías Forenses
    const validCategories = new Set([
      "AUTH",
      "FINANCE_CHANGE",
      "RATE_UPDATE",
      "CONTACT_CHANGE",
      "SECURITY_ALERT",
      "SYSTEM"
    ]);
    const eventCategory = validCategories.has(body.event_category)
      ? body.event_category
      : "SYSTEM";

    let severity: "INFO" | "WARNING" | "CRITICAL" =
      body.severity === "CRITICAL" || body.severity === "WARNING"
        ? body.severity
        : "INFO";

    const action = String(body.action || "SYSTEM_EVENT").toUpperCase();
    const isSensitiveAction =
      eventCategory === "FINANCE_CHANGE" ||
      eventCategory === "CONTACT_CHANGE" ||
      eventCategory === "SECURITY_ALERT" ||
      action.includes("WHATSAPP") ||
      action.includes("BANK") ||
      action.includes("LOCK") ||
      action.includes("SUSPENDED") ||
      action.includes("REVOKED");

    const isForeignCountryAnomaly =
      Boolean(country) &&
      country !== "XX" &&
      country !== "T1" &&
      country.toUpperCase() !== trustedCountry.toUpperCase() &&
      (isSensitiveAction || action === "LOGIN_FAILED");

    const failedAttemptsCount = Number(body.failed_attempts_count || 0);
    const isBruteForceAnomaly = action === "LOGIN_FAILED" && failedAttemptsCount >= 3;

    if (isSensitiveAction || isForeignCountryAnomaly || isBruteForceAnomaly) {
      severity = "CRITICAL";
    }

    const geoData = {
      country,
      city,
      region,
      asn,
      isp: asOrganization,
      timezone,
      user_agent: userAgent,
      origin_header: headerOrigin || null,
      geo_anomaly_detected: isForeignCountryAnomaly,
      brute_force_detected: isBruteForceAnomaly,
      trusted_country: trustedCountry,
      edge_timestamp: new Date().toISOString()
    };

    const payload = {
      tenant_id: tenantId,
      tenant_slug: tenantSlug,
      source_domain: resolvedDomain,
      actor_id: verifiedActorId,
      actor_email: verifiedActorEmail || (requestedAction === "LOGIN_FAILED" ? claimedEmail || "anonimo@hotelesdevenezuela.com" : "anonimo@hotelesdevenezuela.com"),
      event_category: eventCategory,
      severity,
      action,
      table_name: body.table_name || null,
      record_id: body.record_id ? String(body.record_id) : null,
      ip_address: ipAddress,
      geo_data: geoData,
      changes: body.changes || {}
    };

    // 4. Persistencia en Supabase usando SUPABASE_SERVICE_ROLE_KEY en el servidor
    //    (o fallback al RPC SECURITY DEFINER log_security_event_rpc si Service Role no está configurada)
    let persistedInDb = false;

    if (serviceRoleKey) {
      const dbRes = await fetch(`${supabaseUrl}/rest/v1/security_audit_logs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          Prefer: "return=minimal"
        },
        body: JSON.stringify(payload)
      });
      persistedInDb = dbRes.ok;
    }

    if (!persistedInDb) {
      // Fallback seguro vía RPC SECURITY DEFINER
      const rpcRes = await fetch(`${supabaseUrl}/rest/v1/rpc/log_security_event_rpc`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: anonKey,
          Authorization: authHeaderFromClient || `Bearer ${anonKey}`
        },
        body: JSON.stringify({
          p_tenant_id: payload.tenant_id,
          p_tenant_slug: payload.tenant_slug,
          p_source_domain: payload.source_domain,
          p_actor_id: payload.actor_id,
          p_actor_email: payload.actor_email,
          p_event_category: payload.event_category,
          p_severity: payload.severity,
          p_action: payload.action,
          p_table_name: payload.table_name,
          p_record_id: payload.record_id,
          p_ip_address: payload.ip_address,
          p_geo_data: payload.geo_data,
          p_changes: payload.changes
        })
      });
      persistedInDb = rpcRes.ok;
    }

    return new Response(
      JSON.stringify({
        ok: true,
        persisted: persistedInDb,
        event: {
          ...payload,
          id: crypto.randomUUID(),
          created_at: new Date().toISOString()
        }
      }),
      {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": "application/json"
        }
      }
    );
  } catch (err: any) {
    // Aislamiento no bloqueante: nunca devolver 500 que rompa flujos de cliente
    return new Response(
      JSON.stringify({
        ok: false,
        non_blocking: true,
        error: String(err?.message || "Audit Edge warning")
      }),
      {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": "application/json"
        }
      }
    );
  }
}
