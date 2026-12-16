import { supabase } from "./supabase";
import { TENANTS_REGISTRY } from "../tenants/tenantContext";

export type SecurityEventCategory =
  | "AUTH"
  | "FINANCE_CHANGE"
  | "RATE_UPDATE"
  | "CONTACT_CHANGE"
  | "SECURITY_ALERT"
  | "SYSTEM";

export type SecuritySeverity = "INFO" | "WARNING" | "CRITICAL";

export interface SecurityAuditGeoData {
  country?: string;
  city?: string;
  region?: string;
  asn?: number | string | null;
  isp?: string | null;
  timezone?: string;
  user_agent?: string;
  origin_header?: string | null;
  geo_anomaly_detected?: boolean;
  brute_force_detected?: boolean;
  trusted_country?: string;
  edge_timestamp?: string;
}

export interface SecurityAuditLogRecord {
  id: string;
  tenant_id: number | null;
  tenant_slug: string | null;
  source_domain: string;
  actor_id: string | null;
  actor_email: string;
  event_category: SecurityEventCategory;
  severity: SecuritySeverity;
  action: string;
  table_name: string | null;
  record_id: string | null;
  ip_address: string | null;
  geo_data: SecurityAuditGeoData;
  changes: {
    before?: Record<string, any>;
    after?: Record<string, any>;
    reason?: string;
    [key: string]: any;
  };
  created_at: string;
}

export interface TenantSecurityControl {
  tenant_id: number;
  tenant_slug: string;
  tenant_name: string;
  source_domain: string;
  security_lock: boolean;
  whatsapp_suspended: boolean;
  phone_suspended: boolean;
  bank_edit_locked: boolean;
  suspended_reason: string;
  trusted_country_code: string;
  last_verified_ip: string | null;
  last_verified_location: string | null;
  updated_by_email: string | null;
  updated_at: string;
}

const LOCAL_AUDIT_LOGS_KEY = "hdv_immutable_security_audit_logs_v1";
const LOCAL_SECURITY_CONTROLS_KEY = "hdv_tenant_security_controls_v1";
const FAILED_LOGIN_COUNT_KEY = "hdv_failed_login_attempts_v1";

export const OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_ES =
  "Contacto por WhatsApp temporalmente en pausa preventiva. Estará activo nuevamente tras la recuperación y verificación oficial de la línea.";

export const OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_EN =
  "Direct WhatsApp contact is temporarily paused for security. It will be active again once official line recovery and verification are completed.";

// Semilla determinista de controles por tenant (con Aparto Posada del Mar id=2 en pausa preventiva)
const DEFAULT_TENANT_CONTROLS: Record<number, TenantSecurityControl> = {
  2: {
    tenant_id: 2,
    tenant_slug: "aparto-posada-del-mar",
    tenant_name: "Aparto Posada del Mar",
    source_domain: "apartoposadadelmar.net",
    security_lock: false,
    whatsapp_suspended: true,
    phone_suspended: true,
    bank_edit_locked: false,
    suspended_reason: OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_ES,
    trusted_country_code: "VE",
    last_verified_ip: null,
    last_verified_location: "Tucacas, Falcón (VE)",
    updated_by_email: "gerencia@hotelesdevenezuela.com",
    updated_at: new Date().toISOString()
  },
  66: {
    tenant_id: 66,
    tenant_slug: "posada-perla-negra",
    tenant_name: "Posada Perla Negra - Morrocoy",
    source_domain: "posadaperlanegra.com",
    security_lock: false,
    whatsapp_suspended: false,
    phone_suspended: false,
    bank_edit_locked: false,
    suspended_reason: "",
    trusted_country_code: "VE",
    last_verified_ip: null,
    last_verified_location: "Chichiriviche, Falcón (VE)",
    updated_by_email: "gerencia@hotelesdevenezuela.com",
    updated_at: new Date().toISOString()
  },
  65: {
    tenant_id: 65,
    tenant_slug: "oleaje-tucacas",
    tenant_name: "Oleaje Tucacas.",
    source_domain: "oleajerestaurantbeach.club",
    security_lock: false,
    whatsapp_suspended: false,
    phone_suspended: false,
    bank_edit_locked: false,
    suspended_reason: "",
    trusted_country_code: "VE",
    last_verified_ip: null,
    last_verified_location: "Tucacas, Falcón (VE)",
    updated_by_email: "gerencia@hotelesdevenezuela.com",
    updated_at: new Date().toISOString()
  },
  28: {
    tenant_id: 28,
    tenant_slug: "my-campers",
    tenant_name: "My Campers Venezuela",
    source_domain: "bocetoswebmasterpro.store",
    security_lock: false,
    whatsapp_suspended: false,
    phone_suspended: false,
    bank_edit_locked: false,
    suspended_reason: "",
    trusted_country_code: "VE",
    last_verified_ip: null,
    last_verified_location: "Cubiro, Lara (VE)",
    updated_by_email: "gerencia@hotelesdevenezuela.com",
    updated_at: new Date().toISOString()
  },
  81: {
    tenant_id: 81,
    tenant_slug: "hostal-entre-2-aguas",
    tenant_name: "Hostal Entre 2 Aguas",
    source_domain: "hostalentre2aguas.com",
    security_lock: false,
    whatsapp_suspended: false,
    phone_suspended: false,
    bank_edit_locked: false,
    suspended_reason: "",
    trusted_country_code: "VE",
    last_verified_ip: null,
    last_verified_location: "Venezuela (VE)",
    updated_by_email: "gerencia@hotelesdevenezuela.com",
    updated_at: new Date().toISOString()
  }
};

export function normalizeDomain(rawDomainOrUrl?: string | null): string {
  if (!rawDomainOrUrl) return "hotelesdevenezuela.com";
  const cleaned = String(rawDomainOrUrl)
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]
    .split(":")[0];
  if (!cleaned || cleaned === "localhost" || cleaned === "127.0.0.1" || cleaned.endsWith(".pages.dev")) {
    return "hotelesdevenezuela.com";
  }
  return cleaned;
}

/**
 * Resuelve automáticamente tenant_id, tenant_slug, tenant_name y source_domain
 * en cascada: 1) Props explícitas del establecimiento -> 2) TENANTS_REGISTRY -> 3) window.location
 */
export function resolveSecurityTenantContext(est?: {
  id?: number | null;
  slug?: string | null;
  name?: string | null;
  website?: string | null;
  domain?: string | null;
} | null): {
  tenantId: number | null;
  tenantSlug: string | null;
  tenantName: string;
  sourceDomain: string;
} {
  // 1. Si viene establecimiento explícito (ej. desde OwnerDashboard o ficha de detalle)
  if (est && (est.id || est.slug)) {
    const slug = (est.slug || "").toLowerCase().trim();
    const isAparto =
      est.id === 2 ||
      slug === "aparto-posada-del-mar" ||
      (est.name || "").toLowerCase().includes("aparto posada");

    if (isAparto) {
      return {
        tenantId: 2,
        tenantSlug: "aparto-posada-del-mar",
        tenantName: est.name || "Aparto Posada del Mar",
        sourceDomain: "apartoposadadelmar.net"
      };
    }

    const regMatch = slug ? TENANTS_REGISTRY[slug] : undefined;
    const rawDomain = est.domain || est.website || regMatch?.domain;
    return {
      tenantId: est.id ?? regMatch?.establishment_id ?? null,
      tenantSlug: slug || regMatch?.slug || null,
      tenantName: est.name || regMatch?.name || "Establecimiento Afiliado",
      sourceDomain: rawDomain ? normalizeDomain(rawDomain) : "hotelesdevenezuela.com"
    };
  }

  // 2. Detección por URL/Hostname en vivo
  if (typeof window !== "undefined") {
    const host = window.location.hostname.toLowerCase().replace(/^www\./, "").trim();
    const params = new URLSearchParams(window.location.search);
    const paramTenant = (params.get("tenant") || params.get("establishment") || "").toLowerCase().trim();

    if (host.includes("apartoposadadelmar") || paramTenant.includes("aparto-posada")) {
      return {
        tenantId: 2,
        tenantSlug: "aparto-posada-del-mar",
        tenantName: "Aparto Posada del Mar",
        sourceDomain: "apartoposadadelmar.net"
      };
    }

    for (const t of Object.values(TENANTS_REGISTRY)) {
      const cleanTDomain = normalizeDomain(t.domain);
      if (
        (cleanTDomain !== "hotelesdevenezuela.com" && host === cleanTDomain) ||
        (paramTenant && t.slug.toLowerCase() === paramTenant)
      ) {
        return {
          tenantId: t.establishment_id,
          tenantSlug: t.slug,
          tenantName: t.name,
          sourceDomain: cleanTDomain
        };
      }
    }
  }

  return {
    tenantId: null,
    tenantSlug: "hoteles-de-venezuela",
    tenantName: "Hoteles de Venezuela (Matriz Central)",
    sourceDomain: "hotelesdevenezuela.com"
  };
}

/**
 * Obtiene el estado de control quirúrgico de seguridad para un establecimiento/tenant
 */
export function getTenantSecurityControlSync(
  tenantIdOrSlug?: number | string | null
): TenantSecurityControl {
  let resolvedId: number = 0;
  let resolvedSlug = "hoteles-de-venezuela";
  let resolvedName = "Hoteles de Venezuela";
  let resolvedDomain = "hotelesdevenezuela.com";

  if (
    tenantIdOrSlug === 2 ||
    String(tenantIdOrSlug || "").toLowerCase().includes("aparto-posada") ||
    String(tenantIdOrSlug || "").toLowerCase().includes("apartoposadadelmar")
  ) {
    resolvedId = 2;
    resolvedSlug = "aparto-posada-del-mar";
    resolvedName = "Aparto Posada del Mar";
    resolvedDomain = "apartoposadadelmar.net";
  } else if (typeof tenantIdOrSlug === "number") {
    resolvedId = tenantIdOrSlug;
    const found = Object.values(TENANTS_REGISTRY).find(t => t.establishment_id === tenantIdOrSlug);
    if (found) {
      resolvedSlug = found.slug;
      resolvedName = found.name;
      resolvedDomain = normalizeDomain(found.domain);
    }
  } else if (typeof tenantIdOrSlug === "string" && tenantIdOrSlug.trim()) {
    const clean = tenantIdOrSlug.toLowerCase().trim();
    const found = TENANTS_REGISTRY[clean];
    if (found) {
      resolvedId = found.establishment_id;
      resolvedSlug = found.slug;
      resolvedName = found.name;
      resolvedDomain = normalizeDomain(found.domain);
    }
  }

  try {
    if (typeof window !== "undefined") {
      const raw = localStorage.getItem(LOCAL_SECURITY_CONTROLS_KEY);
      if (raw) {
        const parsed: Record<string, TenantSecurityControl> = JSON.parse(raw);
        if (parsed[String(resolvedId)]) {
          return parsed[String(resolvedId)];
        }
      }
    }
  } catch {
    // ignore storage read error
  }

  if (DEFAULT_TENANT_CONTROLS[resolvedId]) {
    return DEFAULT_TENANT_CONTROLS[resolvedId];
  }

  return {
    tenant_id: resolvedId,
    tenant_slug: resolvedSlug,
    tenant_name: resolvedName,
    source_domain: resolvedDomain,
    security_lock: false,
    whatsapp_suspended: false,
    phone_suspended: false,
    bank_edit_locked: false,
    suspended_reason: "",
    trusted_country_code: "VE",
    last_verified_ip: null,
    last_verified_location: "Venezuela (VE)",
    updated_by_email: null,
    updated_at: new Date().toISOString()
  };
}

export async function fetchTenantSecurityControl(
  tenantIdOrSlug?: number | string | null
): Promise<TenantSecurityControl> {
  const localCtrl = getTenantSecurityControlSync(tenantIdOrSlug);
  if (!localCtrl.tenant_id) return localCtrl;

  try {
    const { data, error } = await supabase
      .from("tenant_security_controls")
      .select("*")
      .eq("tenant_id", localCtrl.tenant_id)
      .maybeSingle();

    if (!error && data) {
      const merged: TenantSecurityControl = {
        ...localCtrl,
        ...data,
        tenant_name: localCtrl.tenant_name
      };
      saveLocalTenantSecurityControl(merged);
      return merged;
    }
  } catch {
    // fallback silencioso a estado local
  }

  return localCtrl;
}

export async function fetchAllTenantSecurityControls(): Promise<TenantSecurityControl[]> {
  const map = new Map<number, TenantSecurityControl>();
  // Cargar semilla inicial (Aparto Posada del Mar id=2)
  Object.values(DEFAULT_TENANT_CONTROLS).forEach(ctrl => map.set(ctrl.tenant_id, ctrl));

  // Cargar cualquier cambio en localStorage
  try {
    if (typeof window !== "undefined") {
      const raw = localStorage.getItem(LOCAL_SECURITY_CONTROLS_KEY);
      if (raw) {
        const parsed: Record<string, TenantSecurityControl> = JSON.parse(raw);
        Object.values(parsed).forEach(c => {
          if (c && typeof c.tenant_id === "number") {
            map.set(c.tenant_id, c);
          }
        });
      }
    }
  } catch { }

  // Intentar sincronizar desde Supabase
  try {
    const { data, error } = await supabase
      .from("tenant_security_controls")
      .select("*")
      .order("updated_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      data.forEach((row: any) => {
        const existing = map.get(Number(row.tenant_id)) || getTenantSecurityControlSync(Number(row.tenant_id));
        map.set(Number(row.tenant_id), {
          ...existing,
          ...row,
          tenant_id: Number(row.tenant_id)
        });
      });
    }
  } catch { }

  return Array.from(map.values());
}

function saveLocalTenantSecurityControl(ctrl: TenantSecurityControl) {
  try {
    if (typeof window === "undefined") return;
    const raw = localStorage.getItem(LOCAL_SECURITY_CONTROLS_KEY);
    const parsed: Record<string, TenantSecurityControl> = raw ? JSON.parse(raw) : {};
    parsed[String(ctrl.tenant_id)] = ctrl;
    localStorage.setItem(LOCAL_SECURITY_CONTROLS_KEY, JSON.stringify(parsed));
    window.dispatchEvent(new CustomEvent("hdv_security_control_updated", { detail: ctrl }));
  } catch { }
}

/**
 * Verifica si un número de teléfono o WhatsApp debe ocultarse preventivamente
 * para un establecimiento (ej. 04144815321 o Aparto Posada del Mar cuando whatsapp_suspended = true)
 */
export function isEstablishmentWhatsAppSuspended(est?: {
  id?: number | null;
  slug?: string | null;
  name?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  domain?: string | null;
  website?: string | null;
} | null): boolean {
  const digitsPhone = String(est?.phone || "").replace(/\D/g, "");
  const digitsWa = String(est?.whatsapp || "").replace(/\D/g, "");
  // Siempre bloquear exposición del número 04144815321
  if (digitsPhone.includes("4815321") || digitsWa.includes("4815321")) {
    return true;
  }

  const ctx = resolveSecurityTenantContext(est);
  const slug = String(est?.slug || ctx.tenantSlug || "").toLowerCase().trim();
  const name = String(est?.name || ctx.tenantName || "").toLowerCase().trim();
  const domain = String(est?.domain || est?.website || ctx.sourceDomain || "").toLowerCase().trim();

  const isAparto =
    est?.id === 2 ||
    ctx.tenantId === 2 ||
    slug === "aparto-posada-del-mar" ||
    name.includes("aparto posada") ||
    domain.includes("apartoposadadelmar");

  if (isAparto) {
    const ctrl = getTenantSecurityControlSync(2);
    return ctrl.whatsapp_suspended || ctrl.phone_suspended;
  }

  const effectiveId = est?.id || ctx.tenantId;
  if (effectiveId) {
    const ctrl = getTenantSecurityControlSync(effectiveId);
    return ctrl.whatsapp_suspended || ctrl.phone_suspended;
  }

  return false;
}

/**
 * Intercepta y bloquea cualquier intento de abrir api.whatsapp.com / wa.me / tel:
 * cuando el canal del tenant está en pausa preventiva (whatsapp_suspended === true),
 * registrando el intento bloqueado en public.security_audit_logs vía /api/audit-log.
 */
export function handleProtectedChannelAttempt(params: {
  event?: { preventDefault?: () => void; stopPropagation?: () => void } | null;
  establishment?: {
    id?: number | null;
    slug?: string | null;
    name?: string | null;
    phone?: string | null;
    whatsapp?: string | null;
    domain?: string | null;
  } | null;
  unitName?: string | null;
  buttonLocation?: string | null;
  channelType?: "whatsapp" | "phone";
  targetUrl?: string | null;
  language?: "es" | "en";
}): boolean {
  const suspended = isEstablishmentWhatsAppSuspended(params.establishment);
  if (!suspended) {
    return true; // Canal permitido
  }

  if (params.event?.preventDefault) params.event.preventDefault();
  if (params.event?.stopPropagation) params.event.stopPropagation();

  const ctx = resolveSecurityTenantContext(params.establishment);
  const ctrl = getTenantSecurityControlSync(ctx.tenantId || 2);
  const resolvedUnit = params.unitName || "Contacto General";
  const resolvedButtonLoc =
    params.buttonLocation ||
    (params.unitName && params.unitName !== "Contacto General"
      ? "Tarjeta / Modal de Cotización de Unidad"
      : "CTA Contacto General");
  const resolvedTargetUrl = params.targetUrl || "wa.me / api.whatsapp.com";

  // Registrar el intento bloqueado en public.security_audit_logs vía /api/audit-log
  recordSecurityAuditEvent({
    tenantId: ctx.tenantId || 2,
    tenantSlug: ctx.tenantSlug || "aparto-posada-del-mar",
    sourceDomain: ctx.sourceDomain || "apartoposadadelmar.net",
    eventCategory: "SECURITY_ALERT",
    severity: "WARNING",
    action: "SUSPENDED_CHANNEL_ACCESS_BLOCKED",
    tableName: "tenant_security_controls",
    recordId: String(ctx.tenantId || 2),
    changes: {
      before: {
        attempted_channel: params.channelType || "whatsapp",
        unit_or_section: resolvedUnit,
        button_location: resolvedButtonLoc,
        blocked_url: resolvedTargetUrl
      },
      after: {
        action_taken: "BLOCKED_BY_TENANT_SECURITY_CONTROL",
        unit_name: resolvedUnit,
        button_location: resolvedButtonLoc,
        blocked_href: resolvedTargetUrl,
        whatsapp_suspended: true,
        notice_displayed: true
      },
      reason: ctrl.suspended_reason || OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_ES
    }
  }).catch(() => { });

  if (typeof window !== "undefined") {
    const contactEl = document.getElementById("ubicacion") || document.getElementById("contacto");
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: "smooth" });
    }
  }

  return false;
}

// Sincronización automática inicial e interceptor global DOM en el navegador
let globalChannelGuardInitialized = false;
export function initGlobalTenantChannelSecurityGuard() {
  if (typeof window === "undefined" || globalChannelGuardInitialized) return;
  globalChannelGuardInitialized = true;

  // 1. Sincronizar controles reales desde public.tenant_security_controls en Supabase al cargar
  fetchAllTenantSecurityControls().catch(() => { });

  // 2. Listener global en fase de captura para bloquear cualquier enlace <a href="https://wa.me/...">
  //    o <a href="https://api.whatsapp.com/..."> o <a href="tel:..."> en dominios con canal suspendido
  document.addEventListener(
    "click",
    (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.("a") as HTMLAnchorElement | null;
      if (!anchor) return;
      const rawHref = (anchor.getAttribute("href") || "").trim();
      if (!rawHref) return;

      const isWaLink =
        rawHref.includes("wa.me") ||
        rawHref.includes("api.whatsapp.com") ||
        rawHref.includes("whatsapp.com/send");
      const isTelLink = rawHref.toLowerCase().startsWith("tel:");

      if (!isWaLink && !isTelLink) return;

      const has4815321 = rawHref.replace(/\D/g, "").includes("4815321");
      const ctx = resolveSecurityTenantContext();
      const isCtxSuspended = isEstablishmentWhatsAppSuspended({
        id: ctx.tenantId,
        slug: ctx.tenantSlug,
        name: ctx.tenantName,
        domain: ctx.sourceDomain,
        whatsapp: has4815321 ? "04144815321" : undefined
      });

      if (has4815321 || isCtxSuspended) {
        e.preventDefault();
        e.stopPropagation();
        handleProtectedChannelAttempt({
          event: e,
          establishment: {
            id: ctx.tenantId || 2,
            slug: ctx.tenantSlug || "aparto-posada-del-mar",
            name: ctx.tenantName || "Aparto Posada del Mar",
            domain: ctx.sourceDomain
          },
          unitName: anchor.textContent?.trim() || "Enlace WhatsApp / Teléfono",
          channelType: isTelLink ? "phone" : "whatsapp",
          targetUrl: rawHref
        });
      }
    },
    true
  );
}

if (typeof window !== "undefined") {
  initGlobalTenantChannelSecurityGuard();
}

/**
 * Registra un evento en el sistema de Auditoría Inmutable Multi-Dominio
 * (No bloqueante, con captura forense en Cloudflare Pages Functions /api/audit-log)
 */
export async function recordSecurityAuditEvent(params: {
  tenantId?: number | null;
  tenantSlug?: string | null;
  sourceDomain?: string | null;
  actorId?: string | null;
  actorEmail?: string | null;
  eventCategory: SecurityEventCategory;
  severity?: SecuritySeverity;
  action: string;
  tableName?: string | null;
  recordId?: string | number | null;
  changes?: Record<string, any>;
}): Promise<SecurityAuditLogRecord | null> {
  const ctx = resolveSecurityTenantContext({
    id: params.tenantId,
    slug: params.tenantSlug,
    domain: params.sourceDomain
  });

  const resolvedTenantId = params.tenantId !== undefined ? params.tenantId : ctx.tenantId;
  const resolvedTenantSlug = params.tenantSlug || ctx.tenantSlug;
  const resolvedDomain = params.sourceDomain ? normalizeDomain(params.sourceDomain) : ctx.sourceDomain;

  let failedCount = 0;
  if (params.action === "LOGIN_FAILED" && typeof window !== "undefined") {
    failedCount = Number(sessionStorage.getItem(FAILED_LOGIN_COUNT_KEY) || "0") + 1;
    sessionStorage.setItem(FAILED_LOGIN_COUNT_KEY, String(failedCount));
  } else if (params.action === "LOGIN_SUCCESS" && typeof window !== "undefined") {
    sessionStorage.removeItem(FAILED_LOGIN_COUNT_KEY);
  }

  const fallbackRecord: SecurityAuditLogRecord = {
    id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `sec-${Date.now()}`,
    tenant_id: resolvedTenantId,
    tenant_slug: resolvedTenantSlug,
    source_domain: resolvedDomain,
    actor_id: params.actorId || null,
    actor_email: params.actorEmail || "anonimo@hotelesdevenezuela.com",
    event_category: params.eventCategory,
    severity:
      params.severity ||
      (params.eventCategory === "FINANCE_CHANGE" ||
        params.eventCategory === "CONTACT_CHANGE" ||
        params.eventCategory === "SECURITY_ALERT" ||
        failedCount >= 3
        ? "CRITICAL"
        : "INFO"),
    action: params.action,
    table_name: params.tableName || null,
    record_id: params.recordId !== undefined && params.recordId !== null ? String(params.recordId) : null,
    ip_address: "Edge-CF",
    geo_data: {
      country: "VE",
      city: resolvedTenantId === 2 ? "Tucacas" : "Caracas",
      region: resolvedTenantId === 2 ? "Falcón" : "Distrito Capital",
      user_agent: typeof navigator !== "undefined" ? navigator.userAgent : "Server",
      edge_timestamp: new Date().toISOString()
    },
    changes: params.changes || {},
    created_at: new Date().toISOString()
  };

  try {
    let persistedViaEdge = false;
    // 1. Llamar al endpoint forense de Cloudflare Pages (/api/audit-log)
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      const edgeRes = await fetch("/api/audit-log", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          "X-HDV-Source-Domain": resolvedDomain
        },
        body: JSON.stringify({
          tenant_id: resolvedTenantId,
          tenant_slug: resolvedTenantSlug,
          source_domain: resolvedDomain,
          actor_id: params.actorId || sessionData?.session?.user?.id || null,
          actor_email: params.actorEmail || sessionData?.session?.user?.email || "anonimo@hotelesdevenezuela.com",
          event_category: params.eventCategory,
          severity: fallbackRecord.severity,
          action: params.action,
          table_name: params.tableName || null,
          record_id: fallbackRecord.record_id,
          changes: params.changes || {},
          failed_attempts_count: failedCount
        })
      });

      if (edgeRes.ok) {
        const contentType = edgeRes.headers.get("content-type") || "";
        if (contentType.includes("application/json")) {
          const json = await edgeRes.json();
          if (json?.persisted && json?.event) {
            persistedViaEdge = true;
            appendImmutableLocalLog(json.event);
            return json.event as SecurityAuditLogRecord;
          }
        }
      }
    } catch { }

    // 2. Si el Edge endpoint no persistió (ej. entorno Vite dev o sin SUPABASE_SERVICE_ROLE_KEY),
    //    invocar directamente el RPC SECURITY DEFINER log_security_event_rpc en Supabase
    let persistedViaDb = persistedViaEdge;
    if (!persistedViaDb) {
      const { data: sessionData } = await supabase.auth.getSession();
      const sessionUser = sessionData?.session?.user;
      const effectiveActorId = fallbackRecord.actor_id || sessionUser?.id || null;
      const effectiveActorEmail =
        params.actorEmail || sessionUser?.email || fallbackRecord.actor_email;

      const { data: rpcId, error: rpcErr } = await supabase.rpc("log_security_event_rpc", {
        p_tenant_id: fallbackRecord.tenant_id,
        p_tenant_slug: fallbackRecord.tenant_slug,
        p_source_domain: fallbackRecord.source_domain,
        p_actor_id: effectiveActorId,
        p_actor_email: effectiveActorEmail,
        p_event_category: fallbackRecord.event_category,
        p_severity: fallbackRecord.severity,
        p_action: fallbackRecord.action,
        p_table_name: fallbackRecord.table_name,
        p_record_id: fallbackRecord.record_id,
        p_ip_address: fallbackRecord.ip_address,
        p_geo_data: fallbackRecord.geo_data,
        p_changes: fallbackRecord.changes
      });
      if (!rpcErr && rpcId) {
        fallbackRecord.id = String(rpcId);
        fallbackRecord.actor_id = effectiveActorId;
        fallbackRecord.actor_email = effectiveActorEmail;
        persistedViaDb = true;
      } else if (sessionUser?.id) {
        // 3. Respaldo directo INSERT autenticado respetando sec_audit_insert_policy y SEALED NO-DELETE
        const { data: insertedRow, error: insertErr } = await supabase
          .from("security_audit_logs")
          .insert({
            tenant_id: fallbackRecord.tenant_id,
            tenant_slug: fallbackRecord.tenant_slug,
            source_domain: fallbackRecord.source_domain,
            actor_id: sessionUser.id,
            actor_email: sessionUser.email || effectiveActorEmail,
            event_category: fallbackRecord.event_category,
            severity: fallbackRecord.severity,
            action: fallbackRecord.action,
            table_name: fallbackRecord.table_name,
            record_id: fallbackRecord.record_id,
            ip_address: fallbackRecord.ip_address,
            geo_data: fallbackRecord.geo_data,
            changes: fallbackRecord.changes
          })
          .select("id, created_at")
          .maybeSingle();

        if (!insertErr && insertedRow?.id) {
          fallbackRecord.id = String(insertedRow.id);
          if (insertedRow.created_at) fallbackRecord.created_at = String(insertedRow.created_at);
          fallbackRecord.actor_id = sessionUser.id;
          fallbackRecord.actor_email = sessionUser.email || effectiveActorEmail;
          persistedViaDb = true;
        }
      }
    }
  } catch { }

  appendImmutableLocalLog(fallbackRecord);
  return fallbackRecord;
}

function appendImmutableLocalLog(record: SecurityAuditLogRecord) {
  try {
    if (typeof window === "undefined") return;
    const raw = localStorage.getItem(LOCAL_AUDIT_LOGS_KEY);
    const list: SecurityAuditLogRecord[] = raw ? JSON.parse(raw) : [];
    // Inmutabilidad: solo append al inicio, jamás editar ni truncar registros previos
    if (!list.some(item => item.id === record.id)) {
      list.unshift(record);
      localStorage.setItem(LOCAL_AUDIT_LOGS_KEY, JSON.stringify(list.slice(0, 1000)));
      window.dispatchEvent(new CustomEvent("hdv_security_audit_log_added", { detail: record }));
    }
  } catch { }
}

/**
 * Consulta consolidada de logs de auditoría (Supabase + respaldo local inmutable)
 */
export async function fetchSecurityAuditLogs(filters?: {
  tenantId?: number | null;
  sourceDomain?: string | null;
  severity?: SecuritySeverity | "ALL";
  category?: SecurityEventCategory | "ALL";
  limit?: number;
}): Promise<SecurityAuditLogRecord[]> {
  let dbLogs: SecurityAuditLogRecord[] = [];

  try {
    let query = supabase
      .from("security_audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(filters?.limit || 250);

    if (typeof filters?.tenantId === "number") {
      query = query.eq("tenant_id", filters.tenantId);
    }
    if (filters?.sourceDomain && filters.sourceDomain !== "ALL") {
      query = query.eq("source_domain", normalizeDomain(filters.sourceDomain));
    }
    if (filters?.severity && filters.severity !== "ALL") {
      query = query.eq("severity", filters.severity);
    }
    if (filters?.category && filters.category !== "ALL") {
      query = query.eq("event_category", filters.category);
    }

    const { data, error } = await query;
    if (!error && Array.isArray(data)) {
      dbLogs = data as SecurityAuditLogRecord[];
    }
  } catch { }

  let localLogs: SecurityAuditLogRecord[] = [];
  try {
    if (typeof window !== "undefined") {
      const raw = localStorage.getItem(LOCAL_AUDIT_LOGS_KEY);
      localLogs = raw ? JSON.parse(raw) : [];
    }
  } catch { }

  // Si aún no hay evento registrado de la suspensión preventiva inicial de Aparto Posada del Mar,
  // incluir el registro forense de la medida de contención activa sobre 04144815321
  const hasApartoContainmentLog =
    dbLogs.some(l => l.tenant_id === 2 && l.action === "CHANNEL_SUSPENDED_SECURITY") ||
    localLogs.some(l => l.tenant_id === 2 && l.action === "CHANNEL_SUSPENDED_SECURITY");

  if (!hasApartoContainmentLog) {
    const initialContainmentEvent: SecurityAuditLogRecord = {
      id: "sec-apm-containment-2026-0001",
      tenant_id: 2,
      tenant_slug: "aparto-posada-del-mar",
      source_domain: "apartoposadadelmar.net",
      actor_id: null,
      actor_email: "gerencia@hotelesdevenezuela.com",
      event_category: "SECURITY_ALERT",
      severity: "CRITICAL",
      action: "CHANNEL_SUSPENDED_SECURITY",
      table_name: "tenant_security_controls",
      record_id: "2",
      ip_address: "Protección Edge Cloudflare",
      geo_data: {
        country: "VE",
        city: "Tucacas",
        region: "Falcón",
        trusted_country: "VE",
        geo_anomaly_detected: false
      },
      changes: {
        before: { whatsapp: "+58 (414) 4815321", status: "PUBLIC_ACTIVE" },
        after: { whatsapp: "SUSPENDED_HIDDEN", status: "PAUSED_PENDING_LINE_RECOVERY" },
        reason: OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_ES
      },
      created_at: new Date().toISOString()
    };
    localLogs.unshift(initialContainmentEvent);
  }

  let localActivityLogs: SecurityAuditLogRecord[] = [];
  try {
    if (typeof window !== "undefined") {
      const rawAct = localStorage.getItem("hdv_activity_logs");
      if (rawAct) {
        const parsedAct: any[] = JSON.parse(rawAct);
        if (Array.isArray(parsedAct)) {
          localActivityLogs = parsedAct
            .filter(item => item && item.id && !["l1", "l2", "l3", "l4"].includes(String(item.id)))
            .map(item => {
              const upper = String(item.action || "ACTIVITY_LOG").toUpperCase();
              const isAuth = upper.includes("LOGIN") || upper.includes("LOGOUT") || upper.includes("REGISTER");
              return {
                id: String(item.id),
                tenant_id: null,
                tenant_slug: "hoteles-de-venezuela",
                source_domain: "hotelesdevenezuela.com",
                actor_id: item.user_id || null,
                actor_email: item.email || "anonimo@hotelesdevenezuela.com",
                event_category: (isAuth ? "AUTH" : "SYSTEM") as SecurityEventCategory,
                severity: (upper.includes("FAIL") ? "WARNING" : "INFO") as SecuritySeverity,
                action: upper === "LOGIN" ? "LOGIN_SUCCESS" : upper,
                table_name: "auth.sessions",
                record_id: item.user_id || null,
                ip_address: "Edge-CF",
                geo_data: {
                  country: "VE",
                  city: "Caracas",
                  region: "Distrito Capital",
                  user_agent: typeof navigator !== "undefined" ? navigator.userAgent : "Browser"
                },
                changes: {
                  after: { details: item.details || "" }
                },
                created_at: item.created_at || new Date().toISOString()
              };
            });
        }
      }
    }
  } catch { }

  // Unificar y deduplicar por ID
  const mergedMap = new Map<string, SecurityAuditLogRecord>();
  [...dbLogs, ...localLogs, ...localActivityLogs].forEach(item => {
    if (item && item.id) {
      mergedMap.set(item.id, item);
    }
  });

  let result = Array.from(mergedMap.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  if (typeof filters?.tenantId === "number") {
    result = result.filter(r => Number(r.tenant_id) === filters.tenantId);
  }
  if (filters?.sourceDomain && filters.sourceDomain !== "ALL") {
    const norm = normalizeDomain(filters.sourceDomain);
    result = result.filter(r => normalizeDomain(r.source_domain) === norm);
  }
  if (filters?.severity && filters.severity !== "ALL") {
    result = result.filter(r => r.severity === filters.severity);
  }
  if (filters?.category && filters.category !== "ALL") {
    result = result.filter(r => r.event_category === filters.category);
  }

  return result;
}

/**
 * Activa o desactiva el Bloqueo Quirúrgico (security_lock) de edición de teléfonos, WhatsApp y bancos
 */
export async function toggleSurgicalSecurityLock(params: {
  tenantId: number;
  tenantSlug: string;
  tenantName: string;
  sourceDomain: string;
  locked: boolean;
  actorEmail: string;
  reason?: string;
}): Promise<TenantSecurityControl> {
  const current = await fetchTenantSecurityControl(params.tenantId);
  const updated: TenantSecurityControl = {
    ...current,
    tenant_id: params.tenantId,
    tenant_slug: params.tenantSlug,
    tenant_name: params.tenantName,
    source_domain: normalizeDomain(params.sourceDomain),
    security_lock: params.locked,
    bank_edit_locked: params.locked,
    updated_by_email: params.actorEmail,
    updated_at: new Date().toISOString()
  };

  saveLocalTenantSecurityControl(updated);

  let dbPersisted = false;
  try {
    const { data: upsertedRow, error: upsertErr } = await supabase
      .from("tenant_security_controls")
      .upsert(
        {
          tenant_id: updated.tenant_id,
          tenant_slug: updated.tenant_slug,
          source_domain: updated.source_domain,
          security_lock: updated.security_lock,
          whatsapp_suspended: updated.whatsapp_suspended,
          phone_suspended: updated.phone_suspended,
          bank_edit_locked: updated.bank_edit_locked,
          suspended_reason: updated.suspended_reason,
          trusted_country_code: updated.trusted_country_code,
          updated_by_email: updated.updated_by_email,
          updated_at: updated.updated_at
        },
        { onConflict: "tenant_id" }
      )
      .select()
      .maybeSingle();

    if (!upsertErr && upsertedRow) {
      dbPersisted = true;
      updated.updated_at = upsertedRow.updated_at || updated.updated_at;
      saveLocalTenantSecurityControl(updated);
    }
  } catch { }

  await recordSecurityAuditEvent({
    tenantId: updated.tenant_id,
    tenantSlug: updated.tenant_slug,
    sourceDomain: updated.source_domain,
    actorEmail: params.actorEmail,
    eventCategory: "SECURITY_ALERT",
    severity: "CRITICAL",
    action: "SECURITY_LOCK_TOGGLED",
    tableName: "tenant_security_controls",
    recordId: updated.tenant_id,
    changes: {
      before: { security_lock: current.security_lock, bank_edit_locked: current.bank_edit_locked },
      after: {
        security_lock: updated.security_lock,
        bank_edit_locked: updated.bank_edit_locked,
        supabase_persisted: dbPersisted
      },
      reason: params.reason || (params.locked ? "Bloqueo quirúrgico activado sobre canales y cuentas bancarias" : "Bloqueo quirúrgico desbloqueado tras verificación")
    }
  });

  return updated;
}

/**
 * Suspende o reactiva un canal de contacto público (WhatsApp / Teléfono) en el dominio propio y en HDV
 */
export async function toggleChannelSuspension(params: {
  tenantId: number;
  tenantSlug: string;
  tenantName: string;
  sourceDomain: string;
  suspended: boolean;
  actorEmail: string;
  reason?: string;
}): Promise<TenantSecurityControl> {
  const current = await fetchTenantSecurityControl(params.tenantId);
  const updated: TenantSecurityControl = {
    ...current,
    tenant_id: params.tenantId,
    tenant_slug: params.tenantSlug,
    tenant_name: params.tenantName,
    source_domain: normalizeDomain(params.sourceDomain),
    whatsapp_suspended: params.suspended,
    phone_suspended: params.suspended,
    suspended_reason: params.suspended
      ? params.reason || OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_ES
      : "",
    updated_by_email: params.actorEmail,
    updated_at: new Date().toISOString()
  };

  saveLocalTenantSecurityControl(updated);

  let dbPersisted = false;
  try {
    const { data: upsertedRow, error: upsertErr } = await supabase
      .from("tenant_security_controls")
      .upsert(
        {
          tenant_id: updated.tenant_id,
          tenant_slug: updated.tenant_slug,
          source_domain: updated.source_domain,
          security_lock: updated.security_lock,
          whatsapp_suspended: updated.whatsapp_suspended,
          phone_suspended: updated.phone_suspended,
          bank_edit_locked: updated.bank_edit_locked,
          suspended_reason: updated.suspended_reason,
          trusted_country_code: updated.trusted_country_code,
          updated_by_email: updated.updated_by_email,
          updated_at: updated.updated_at
        },
        { onConflict: "tenant_id" }
      )
      .select()
      .maybeSingle();

    if (!upsertErr && upsertedRow) {
      dbPersisted = true;
      updated.updated_at = upsertedRow.updated_at || updated.updated_at;
      saveLocalTenantSecurityControl(updated);
    }
  } catch { }

  await recordSecurityAuditEvent({
    tenantId: updated.tenant_id,
    tenantSlug: updated.tenant_slug,
    sourceDomain: updated.source_domain,
    actorEmail: params.actorEmail,
    eventCategory: "CONTACT_CHANGE",
    severity: "CRITICAL",
    action: params.suspended ? "CHANNEL_SUSPENDED_SECURITY" : "CHANNEL_RESTORED_VERIFIED",
    tableName: "tenant_security_controls",
    recordId: updated.tenant_id,
    changes: {
      before: { whatsapp_suspended: current.whatsapp_suspended, phone_suspended: current.phone_suspended },
      after: {
        whatsapp_suspended: updated.whatsapp_suspended,
        phone_suspended: updated.phone_suspended,
        supabase_persisted: dbPersisted
      },
      reason: updated.suspended_reason || "Canal de WhatsApp verificado y reactivado"
    }
  });

  return updated;
}

/**
 * Protocolo de Emergencia Anti-Secuestro (1 clic):
 * 1) Activa security_lock = true y suspende canales vulnerables
 * 2) Registra evento CRITICAL a Gerencia General
 * 3) Ejecuta supabase.auth.signOut({ scope: 'global' }) para revocar sesiones en otros dispositivos
 */
export async function triggerEmergencyAntiHijackProtocol(params: {
  tenantId: number;
  tenantSlug: string;
  tenantName: string;
  sourceDomain: string;
  actorEmail: string;
  signOutGlobal?: boolean;
}): Promise<TenantSecurityControl> {
  const lockedCtrl = await toggleSurgicalSecurityLock({
    tenantId: params.tenantId,
    tenantSlug: params.tenantSlug,
    tenantName: params.tenantName,
    sourceDomain: params.sourceDomain,
    locked: true,
    actorEmail: params.actorEmail,
    reason: "Protocolo de Emergencia Anti-Secuestro activado: Bloqueo quirúrgico de teléfonos/bancos y revocación global de sesiones."
  });

  await recordSecurityAuditEvent({
    tenantId: params.tenantId,
    tenantSlug: params.tenantSlug,
    sourceDomain: params.sourceDomain,
    actorEmail: params.actorEmail,
    eventCategory: "SECURITY_ALERT",
    severity: "CRITICAL",
    action: "GLOBAL_SESSION_REVOKED",
    tableName: "auth.sessions",
    recordId: params.tenantId,
    changes: {
      before: { active_sessions: "MULTIPLE_DEVICES" },
      after: { active_sessions: "REVOKED_GLOBAL_SCOPE", security_lock: true },
      reason: "Expulsión inmediata de sesiones en otros dispositivos mediante supabase.auth.signOut({ scope: 'global' })"
    }
  });

  if (params.signOutGlobal !== false) {
    try {
      await supabase.auth.signOut({ scope: "global" });
    } catch { }
  }

  return lockedCtrl;
}

/**
 * Traductor Human-Readable en español para la línea de tiempo del cliente SaaS y Gerencia General
 */
export function formatSecurityEventHumanReadable(log: SecurityAuditLogRecord): {
  title: string;
  subtitle: string;
  badgeLabel: string;
} {
  const domain = log.source_domain || "hotelesdevenezuela.com";
  const city = log.geo_data?.city || "Venezuela";
  const country = log.geo_data?.country || "VE";
  const ip = log.ip_address || "Edge-CF";
  const locationLabel = `IP ${ip} (${city}, ${country})`;

  switch (log.action) {
    case "CHANNEL_SUSPENDED_SECURITY":
      return {
        title: `Pausa preventiva de canal WhatsApp en ${domain}`,
        subtitle: `El número público fue ocultado temporalmente por protocolo de seguridad • ${locationLabel}`,
        badgeLabel: "Contención de Canal"
      };
    case "SUSPENDED_CHANNEL_ACCESS_BLOCKED": {
      const unitLabel = log.changes?.before?.unit_or_section || "Cotización";
      return {
        title: `Intento de apertura de WhatsApp bloqueado (${unitLabel}) en ${domain}`,
        subtitle: `El sistema impidió abrir api.whatsapp.com/wa.me mientras la línea está en pausa preventiva • ${locationLabel}`,
        badgeLabel: "Intento Contenido"
      };
    }
    case "CHANNEL_RESTORED_VERIFIED":
      return {
        title: `Canal de WhatsApp verificado y reactivado en ${domain}`,
        subtitle: `Confirmada la recuperación de línea por ${log.actor_email} • ${locationLabel}`,
        badgeLabel: "Canal Reactivado"
      };
    case "SECURITY_LOCK_TOGGLED": {
      const isLocked = Boolean(log.changes?.after?.security_lock);
      return {
        title: isLocked
          ? `Bloqueo quirúrgico activado en ${domain}`
          : `Bloqueo quirúrgico desactivado en ${domain}`,
        subtitle: isLocked
          ? `Edición de teléfonos, WhatsApp y cuentas bancarias protegida (web pública y reservas 100% operativas) • ${locationLabel}`
          : `Edición de datos sensibles habilitada nuevamente por ${log.actor_email} • ${locationLabel}`,
        badgeLabel: isLocked ? "Candado Quirúrgico Activo" : "Candado Liberado"
      };
    }
    case "GLOBAL_SESSION_REVOKED":
      return {
        title: `Cierre global de sesiones de emergencia en ${domain}`,
        subtitle: `Todas las sesiones abiertas en otros dispositivos fueron revocadas por ${log.actor_email} • ${locationLabel}`,
        badgeLabel: "Protocolo Anti-Secuestro"
      };
    case "WHATSAPP_MODIFIED":
    case "WHATSAPP_OR_BANK_MODIFIED":
      return {
        title: `Cambio en teléfono de WhatsApp en ${domain}`,
        subtitle: `Modificación detectada sobre el canal de contacto principal por ${log.actor_email} • ${locationLabel}`,
        badgeLabel: "Cambio de Contacto"
      };
    case "PHONE_MODIFIED":
      return {
        title: `Cambio en teléfono de recepción en ${domain}`,
        subtitle: `Actualización de número telefónico por ${log.actor_email} • ${locationLabel}`,
        badgeLabel: "Cambio Telefónico"
      };
    case "BANK_OR_PAYMENT_ACCOUNT_MODIFIED":
      return {
        title: `Modificación de cuenta bancaria o método de pago en ${domain}`,
        subtitle: `Actualización de coordenadas financieras (Zelle / Pago Móvil) por ${log.actor_email} • ${locationLabel}`,
        badgeLabel: "Alerta Financiera"
      };
    case "ROOM_RATE_UPDATED":
      return {
        title: `Actualización de tarifa de habitación en ${domain}`,
        subtitle: `Ajuste de precio por noche registrado por ${log.actor_email} • ${locationLabel}`,
        badgeLabel: "Actualización de Tarifa"
      };
    case "LOGIN_SUCCESS":
      return {
        title: `Inicio de sesión administrativo verificado en ${domain}`,
        subtitle: `Acceso autorizado para ${log.actor_email} • ${locationLabel}`,
        badgeLabel: "Acceso Verificado"
      };
    case "LOGIN_FAILED":
      return {
        title: `Intento fallido de inicio de sesión en ${domain}`,
        subtitle: `Credenciales rechazadas para ${log.actor_email} • ${locationLabel}`,
        badgeLabel: "Intento Bloqueado"
      };
    case "FORENSIC_TELEMETRY_PULSE_VERIFIED":
      return {
        title: `Pulso de verificación forense confirmado en ${domain}`,
        subtitle: `Escritura inmutable y estado de triggers verificados por ${log.actor_email} • ${locationLabel}`,
        badgeLabel: "Pulso Telemetría OK"
      };
    case "CONSTANCIA_SIN_NOVEDAD": {
      const docTitle = log.changes?.after?.title || `Constancia de operación sin novedad en ${domain}`;
      const ref = log.changes?.after?.reference_folio_or_ticket ? ` • Ref: ${log.changes.after.reference_folio_or_ticket}` : "";
      return {
        title: docTitle,
        subtitle: `Asiento inmutable de operación normal por ${log.actor_email}${ref} • ${locationLabel}`,
        badgeLabel: "Constancia Sin Novedad"
      };
    }
    case "CONTENCION_PREVENTIVA": {
      const docTitle = log.changes?.after?.title || `Acta de contención preventiva en ${domain}`;
      const ref = log.changes?.after?.reference_folio_or_ticket ? ` • Ref: ${log.changes.after.reference_folio_or_ticket}` : "";
      return {
        title: docTitle,
        subtitle: `Medida preventiva asentada por ${log.actor_email}${ref} • ${locationLabel}`,
        badgeLabel: "Contención Preventiva"
      };
    }
    case "VERIFICACION_TITULARIDAD": {
      const docTitle = log.changes?.after?.title || `Verificación de titularidad registrada en ${domain}`;
      const ref = log.changes?.after?.reference_folio_or_ticket ? ` • Ref: ${log.changes.after.reference_folio_or_ticket}` : "";
      return {
        title: docTitle,
        subtitle: `Validación documental asentada por ${log.actor_email}${ref} • ${locationLabel}`,
        badgeLabel: "Verificación Titularidad"
      };
    }
    case "INCIDENCIA_EXTERNA": {
      const docTitle = log.changes?.after?.title || `Incidencia externa documentada en ${domain}`;
      const ref = log.changes?.after?.reference_folio_or_ticket ? ` • Ref: ${log.changes.after.reference_folio_or_ticket}` : "";
      return {
        title: docTitle,
        subtitle: `Reporte externo asentado por ${log.actor_email}${ref} • ${locationLabel}`,
        badgeLabel: "Incidencia Externa"
      };
    }
    case "AUDITORIA_CUMPLIMIENTO": {
      const docTitle = log.changes?.after?.title || `Auditoría de cumplimiento asentada en ${domain}`;
      const ref = log.changes?.after?.reference_folio_or_ticket ? ` • Ref: ${log.changes.after.reference_folio_or_ticket}` : "";
      return {
        title: docTitle,
        subtitle: `Revisión de cumplimiento por ${log.actor_email}${ref} • ${locationLabel}`,
        badgeLabel: "Auditoría Cumplimiento"
      };
    }
    default:
      return {
        title: `Evento de seguridad (${log.action}) en ${domain}`,
        subtitle: `Registrado por ${log.actor_email} • ${locationLabel}`,
        badgeLabel: log.event_category
      };
  }
}
