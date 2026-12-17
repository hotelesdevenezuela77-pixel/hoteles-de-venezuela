import { useState, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import { MessageCircle, X, User, Phone, ShieldAlert, ShieldCheck } from "lucide-react";
import { supabase } from "../../lib/supabase";
import {
  isEstablishmentWhatsAppSuspended,
  OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_ES
} from "../../lib/securityAuditClient";

export interface TrackedWhatsAppButtonProps {
  whatsappNumber: string;
  establishmentId: number;
  establishmentName?: string;
  establishmentSlug?: string;
  buttonLocation?: string;
  message?: string;
  customMessage?: string;
  className?: string;
  children?: React.ReactNode;
  iconOnly?: boolean;
  isPriority?: boolean;
  /** @deprecated Todos los botones directos de establecimientos pasan por el modal unificado de captura rápida */
  directOpen?: boolean;
  onBeforeOpen?: () => void;
}

const VISITOR_SESSION_STORAGE_KEY = "hdv_whatsapp_visitor_session";
const CLIENT_IP_SESSION_STORAGE_KEY = "hdv_client_public_ip";

let cachedIp = "";
let pendingIpPromise: Promise<string> | null = null;

function isValidResolvedIp(ip: string): boolean {
  const clean = ip.trim();
  return Boolean(clean && clean !== "127.0.0.1" && clean !== "No disponible");
}

/**
 * Resuelve la IP pública del visitante usando los mismos servicios que auditoría/logs
 * (ipify -> ipapi.co) con timeout corto para nunca bloquear la apertura de WhatsApp.
 */
export async function resolveFastClientIp(timeoutMs = 1500): Promise<string> {
  if (isValidResolvedIp(cachedIp)) return cachedIp;

  if (typeof window !== "undefined") {
    try {
      const stored = sessionStorage.getItem(CLIENT_IP_SESSION_STORAGE_KEY);
      if (stored && isValidResolvedIp(stored)) {
        cachedIp = stored.trim();
        return cachedIp;
      }
    } catch {
      // sessionStorage no disponible
    }
  }

  if (pendingIpPromise) return pendingIpPromise;

  pendingIpPromise = (async () => {
    const fetchWithTimeout = async (url: string): Promise<string> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (res.ok) {
          const json = await res.json();
          if (json?.ip && typeof json.ip === "string") {
            return json.ip.trim();
          }
        }
      } catch {
        // Fallback silencioso
      } finally {
        clearTimeout(timer);
      }
      return "";
    };

    const primaryIp = await fetchWithTimeout("https://api.ipify.org?format=json");
    if (primaryIp) {
      cachedIp = primaryIp;
      try {
        sessionStorage.setItem(CLIENT_IP_SESSION_STORAGE_KEY, primaryIp);
      } catch {
        // ignore
      }
      return primaryIp;
    }

    const fallbackIp = await fetchWithTimeout("https://ipapi.co/json/");
    if (fallbackIp) {
      cachedIp = fallbackIp;
      try {
        sessionStorage.setItem(CLIENT_IP_SESSION_STORAGE_KEY, fallbackIp);
      } catch {
        // ignore
      }
      return fallbackIp;
    }

    return "No disponible";
  })();

  try {
    return await pendingIpPromise;
  } finally {
    pendingIpPromise = null;
  }
}

export function getSavedWhatsAppVisitorSession(): { name: string; phone: string } {
  if (typeof window === "undefined") return { name: "", phone: "" };
  try {
    const raw = sessionStorage.getItem(VISITOR_SESSION_STORAGE_KEY);
    if (!raw) return { name: "", phone: "" };
    const parsed = JSON.parse(raw);
    return {
      name: typeof parsed?.name === "string" ? parsed.name : "",
      phone: typeof parsed?.phone === "string" ? parsed.phone : ""
    };
  } catch {
    return { name: "", phone: "" };
  }
}

export function saveWhatsAppVisitorSession(name: string, phone: string): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(
      VISITOR_SESSION_STORAGE_KEY,
      JSON.stringify({ name: name.trim(), phone: phone.trim() })
    );
  } catch {
    // ignore
  }
}

function deriveSlugFallback(name?: string): string {
  if (typeof window !== "undefined") {
    const match = window.location.pathname.match(/^\/establecimiento\/([^/?#]+)/i);
    if (match?.[1]) return decodeURIComponent(match[1]);
  }
  if (!name) return "";
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function resolveDefaultButtonLocation(): string {
  if (typeof window !== "undefined" && window.location.pathname.startsWith("/establecimiento/")) {
    return "whatsapp_establecimiento_detalle";
  }
  return "whatsapp_establecimiento_catalogo";
}

function getDeviceInfo(): { deviceType: "mobile" | "desktop"; browser: string } {
  if (typeof navigator === "undefined") {
    return { deviceType: "desktop", browser: "unknown" };
  }
  const deviceType = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? "mobile" : "desktop";
  const browser = navigator.userAgent.slice(0, 80);
  return { deviceType, browser };
}

function appendLocalStorageFallback(key: string, record: Record<string, any>): void {
  if (typeof window === "undefined") return;
  try {
    const existing = JSON.parse(localStorage.getItem(key) || "[]");
    const list = Array.isArray(existing) ? existing : [];
    localStorage.setItem(key, JSON.stringify([record, ...list].slice(0, 500)));
  } catch {
    // ignore
  }
}

// Track analytics event directly in Supabase
export const trackEvent = async (
  eventType: string,
  establishmentId: number,
  extraData?: Record<string, any>
) => {
  try {
    const clientIp = await resolveFastClientIp(1500);
    const { deviceType, browser } = getDeviceInfo();
    const capturedAt = new Date().toISOString();
    const pageUrl = typeof window !== "undefined" ? window.location.href : "";
    const referrerUrl = typeof document !== "undefined" ? document.referrer || null : null;

    const payloadBase: Record<string, any> = {
      event_type: eventType,
      page_url: pageUrl,
      referrer_url: referrerUrl,
      device_type: deviceType,
      browser,
      ip_address: clientIp,
      ip_hash: clientIp,
      extra_data: extraData ? JSON.stringify({ ...extraData, capturedAt }) : JSON.stringify({ capturedAt })
    };

    const validNumericEstId =
      typeof establishmentId === "number" && Number.isFinite(establishmentId) && establishmentId > 0
        ? establishmentId
        : null;

    const { error } = await supabase.from("analytics_events").insert([
      {
        ...payloadBase,
        ...(validNumericEstId !== null ? { establishment_id: validNumericEstId } : {})
      }
    ]);

    if (error && validNumericEstId !== null) {
      // Si el establishment_id es sintético (pre-registro) y falla FK, reintentar sin establishment_id
      const retry = await supabase.from("analytics_events").insert([payloadBase]);
      if (retry.error) {
        appendLocalStorageFallback("hdv_mock_lead_events", {
          id: Date.now(),
          ...payloadBase,
          establishment_id: validNumericEstId,
          created_at: capturedAt
        });
      }
    } else if (error) {
      appendLocalStorageFallback("hdv_mock_lead_events", {
        id: Date.now(),
        ...payloadBase,
        establishment_id: validNumericEstId,
        created_at: capturedAt
      });
    }
  } catch (e) {
    console.error("Analytics tracking error:", e);
  }
};

const REAL_ESTABLISHMENT_CACHE = new Map<
  string,
  { id: number | null; name: string; slug: string }
>();

/**
 * Resuelve el ID real en `public.establishments` cuando el catálogo o ficha usa
 * un ID sintético de Pre-Registro (>= 900000) o solo dispone del slug/nombre.
 * Garantiza que `establishment_whatsapp_leads` y `analytics_events` guarden el FK real.
 */
export async function resolveRealEstablishmentForLead(params: {
  establishmentId?: number | null;
  establishmentSlug?: string | null;
  establishmentName?: string | null;
}): Promise<{ id: number | null; name: string; slug: string }> {
  const rawId =
    typeof params.establishmentId === "number" &&
    Number.isFinite(params.establishmentId) &&
    params.establishmentId > 0
      ? params.establishmentId
      : null;
  const cleanSlug = (params.establishmentSlug || "").trim().replace(/^\/+|\/+$/g, "");
  const cleanName = (params.establishmentName || "").trim();

  // Si ya es un ID real de base de datos (< 900000), devolver directo sin consulta extra
  if (rawId !== null && rawId < 900000) {
    return { id: rawId, name: cleanName, slug: cleanSlug };
  }

  const cacheKey = (cleanSlug || cleanName).toLowerCase();
  if (cacheKey && REAL_ESTABLISHMENT_CACHE.has(cacheKey)) {
    const cached = REAL_ESTABLISHMENT_CACHE.get(cacheKey)!;
    return {
      id: cached.id ?? rawId,
      name: cleanName || cached.name,
      slug: cleanSlug || cached.slug
    };
  }

  let resolved: { id: number | null; name: string; slug: string } = {
    id: rawId,
    name: cleanName,
    slug: cleanSlug
  };

  try {
    if (cleanSlug) {
      const { data } = await supabase
        .from("establishments")
        .select("id, name, slug")
        .eq("slug", cleanSlug)
        .maybeSingle();
      if (data?.id) {
        resolved = {
          id: Number(data.id),
          name: cleanName || String(data.name || ""),
          slug: cleanSlug || String(data.slug || "")
        };
      }
    }

    if ((!resolved.id || resolved.id >= 900000) && cleanName.length >= 3) {
      const { data } = await supabase
        .from("establishments")
        .select("id, name, slug")
        .ilike("name", cleanName)
        .limit(1)
        .maybeSingle();
      if (data?.id) {
        resolved = {
          id: Number(data.id),
          name: cleanName || String(data.name || ""),
          slug: cleanSlug || String(data.slug || "")
        };
      }
    }
  } catch {
    // Mantener el fallback seguro si Supabase no responde
  }

  if (cacheKey) {
    REAL_ESTABLISHMENT_CACHE.set(cacheKey, resolved);
  }
  return resolved;
}

export interface EstablishmentWhatsAppLeadInput {
  visitorName: string;
  visitorPhone: string;
  establishmentId: number;
  establishmentName?: string;
  establishmentSlug?: string;
  whatsappNumber: string;
  buttonLocation?: string;
  message?: string;
}

/**
 * Registra en segundo plano el lead completo (Nombre, Teléfono, IP, Dispositivo, Establecimiento y Ubicación)
 * en todas las tablas/stores que alimentan /admin/analiticas (Reporte de WhatsApp Leads + Log de Eventos de Captura)
 * y el panel de propietarios.
 */
export async function recordEstablishmentWhatsAppLead(
  input: EstablishmentWhatsAppLeadInput
): Promise<void> {
  const cleanName = input.visitorName.trim();
  const cleanPhone = input.visitorPhone.trim();
  const resolvedSlug = input.establishmentSlug || deriveSlugFallback(input.establishmentName);
  const resolvedLocation = input.buttonLocation || resolveDefaultButtonLocation();
  const capturedAt = new Date().toISOString();
  const { deviceType, browser } = getDeviceInfo();
  const pageUrl = typeof window !== "undefined" ? window.location.href : "";
  const referrerUrl = typeof document !== "undefined" ? document.referrer || null : null;

  const clientIp = await resolveFastClientIp(1500);
  const resolvedEst = await resolveRealEstablishmentForLead({
    establishmentId: input.establishmentId,
    establishmentSlug: resolvedSlug,
    establishmentName: input.establishmentName
  });
  const finalSlug = resolvedSlug || resolvedEst.slug;
  const finalEstName = (input.establishmentName || resolvedEst.name || "").trim();
  const realDbEstId =
    resolvedEst.id !== null && Number.isFinite(resolvedEst.id) && resolvedEst.id > 0 && resolvedEst.id < 900000
      ? resolvedEst.id
      : null;

  const extraDataObj = {
    name: cleanName,
    visitor_name: cleanName,
    phone: cleanPhone,
    visitor_phone: cleanPhone,
    tipo: "turista",
    leadType: "turista",
    establishment_id: realDbEstId || input.establishmentId || null,
    original_establishment_id: input.establishmentId || null,
    establishment_name: finalEstName,
    establishment_slug: finalSlug,
    whatsapp_number: input.whatsappNumber,
    button_location: resolvedLocation,
    source: resolvedLocation,
    ip_address: clientIp,
    device_type: deviceType,
    capturedAt
  };
  const extraDataStr = JSON.stringify(extraDataObj);

  const interestLabel = finalEstName
    ? `Establecimiento: ${finalEstName}${finalSlug ? ` (${finalSlug})` : ""}`
    : `Establecimiento${finalSlug ? `: ${finalSlug}` : ""}`;

  const notesLabel = `IP: ${clientIp} | Dispositivo: ${deviceType} | Ubicación: ${resolvedLocation}${
    finalSlug ? ` | Slug: ${finalSlug}` : ""
  }${realDbEstId ? ` | EstID: ${realDbEstId}` : ""}`;

  const validNumericEstId =
    realDbEstId ??
    (typeof input.establishmentId === "number" &&
    Number.isFinite(input.establishmentId) &&
    input.establishmentId > 0
      ? input.establishmentId
      : null);

  await Promise.allSettled([
    // 1. Tabla principal `whatsapp_leads` (alimenta /admin/leads-capturados, /admin/analiticas y CRM Propietarios)
    (async () => {
      const leadRow = {
        name: cleanName,
        phone: cleanPhone,
        source: resolvedLocation,
        status: "nuevo",
        lead_type: "turista",
        interest: interestLabel,
        channel: "whatsapp",
        notes: notesLabel
      };

      const { error } = await supabase.from("whatsapp_leads").insert([leadRow]);
      if (error) {
        console.warn("Supabase insert failed for whatsapp_leads, saving local fallback:", error);
        appendLocalStorageFallback("hdv_mock_whatsapp_leads", {
          id: Date.now(),
          ...leadRow,
          ip_address: clientIp,
          created_at: capturedAt
        });
      }
    })(),

    // 2. Tabla `analytics_events` (alimenta métricas de /admin/analiticas y respaldo de CRM Propietarios)
    (async () => {
      const analyticsBase = {
        event_type: "whatsapp_lead",
        page_url: pageUrl,
        referrer_url: referrerUrl,
        device_type: deviceType,
        browser,
        ip_address: clientIp,
        ip_hash: clientIp,
        extra_data: extraDataStr
      };

      const { error } = await supabase.from("analytics_events").insert([
        {
          ...analyticsBase,
          ...(validNumericEstId !== null ? { establishment_id: validNumericEstId } : {})
        }
      ]);

      if (error && validNumericEstId !== null) {
        const retry = await supabase.from("analytics_events").insert([analyticsBase]);
        if (retry.error) {
          console.warn("Supabase insert failed for analytics_events, saving local fallback:", retry.error);
          appendLocalStorageFallback("hdv_mock_lead_events", {
            id: Date.now(),
            ...analyticsBase,
            establishment_id: validNumericEstId,
            created_at: capturedAt
          });
        }
      } else if (error) {
        console.warn("Supabase insert failed for analytics_events, saving local fallback:", error);
        appendLocalStorageFallback("hdv_mock_lead_events", {
          id: Date.now(),
          ...analyticsBase,
          establishment_id: validNumericEstId,
          created_at: capturedAt
        });
      }
    })(),

    // 3. Tabla `establishment_whatsapp_leads` (CRM de Propietarios en /mis-negocios)
    (async () => {
      const targetIdForInsert = realDbEstId ?? validNumericEstId;
      if (targetIdForInsert === null) return;

      const leadPayload = {
        establishment_id: targetIdForInsert,
        establishment_name: finalEstName,
        visitor_name: cleanName,
        visitor_phone: cleanPhone,
        message: input.message || "",
        source_page: pageUrl
      };

      const { error } = await supabase
        .from("establishment_whatsapp_leads")
        .insert([leadPayload]);

      if (error) {
        console.warn(
          "Supabase insert failed for establishment_whatsapp_leads (respaldado en whatsapp_leads/analytics_events):",
          error.message || error
        );
        // Respaldo local por establecimiento (ID original y ID resuelto) para visibilidad inmediata
        const fallbackItem = {
          id: `local-ewl-${Date.now()}`,
          ...leadPayload,
          establishment_slug: finalSlug,
          origin_source: resolvedLocation,
          status: "nuevo",
          created_at: capturedAt
        };
        if (input.establishmentId) {
          appendLocalStorageFallback(`hdv_owner_wa_leads_${input.establishmentId}`, fallbackItem);
        }
        if (targetIdForInsert !== input.establishmentId) {
          appendLocalStorageFallback(`hdv_owner_wa_leads_${targetIdForInsert}`, fallbackItem);
        }
      }
    })()
  ]);
}

export function buildEstablishmentWhatsAppUrl(params: {
  whatsappNumber: string;
  establishmentName?: string;
  baseMessage?: string;
  visitorName?: string;
  visitorPhone?: string;
}): string {
  let formattedNumber = params.whatsappNumber.replace(/[^\d+]/g, "");
  if (!formattedNumber.startsWith("+")) {
    formattedNumber = `+${formattedNumber}`;
  }

  const defaultMessage =
    params.baseMessage ||
    `Hola, vi a ${
      params.establishmentName || "su establecimiento"
    } en la plataforma HOTELES DE VENEZUELA (hotelesdevenezuela.com) y me gustaría consultar precio y disponibilidad directa.`;

  const cleanName = (params.visitorName || "").trim();
  const cleanPhone = (params.visitorPhone || "").trim();

  const finalMessage =
    cleanName && cleanPhone
      ? `¡Hola! Mi nombre es ${cleanName} y mi teléfono es ${cleanPhone}. ${defaultMessage}`
      : defaultMessage;

  return `https://wa.me/${formattedNumber.replace("+", "")}?text=${encodeURIComponent(finalMessage)}`;
}

export interface EstablishmentWhatsAppCaptureModalProps {
  open: boolean;
  onClose: () => void;
  establishmentName?: string;
  initialName?: string;
  initialPhone?: string;
  onConfirm: (data: { name: string; phone: string }) => void;
}

export function EstablishmentWhatsAppCaptureModal({
  open,
  onClose,
  establishmentName,
  initialName,
  initialPhone,
  onConfirm
}: EstablishmentWhatsAppCaptureModalProps) {
  const [visitorName, setVisitorName] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});

  useEffect(() => {
    if (!open) return;

    // Prellenar automáticamente desde sessionStorage o valores iniciales
    const saved = getSavedWhatsAppVisitorSession();
    setVisitorName((initialName || "").trim() || saved.name || "");
    setVisitorPhone((initialPhone || "").trim() || saved.phone || "");
    setErrors({});

    // Pre-resolver la IP pública en segundo plano mientras el usuario completa el modal
    void resolveFastClientIp(1500);

    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, initialName, initialPhone, onClose]);

  if (!open || typeof document === "undefined") return null;

  const validateForm = () => {
    const nextErrors: { name?: string; phone?: string } = {};
    if (!visitorName.trim()) {
      nextErrors.name = "Por favor, ingresa tu nombre.";
    }
    if (!visitorPhone.trim()) {
      nextErrors.phone = "Por favor, ingresa tu teléfono.";
    } else if (!/^[\d\s\-+()]{7,}$/.test(visitorPhone.trim())) {
      nextErrors.phone = "Ingresa un número de teléfono válido.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!validateForm()) return;

    const cleanName = visitorName.trim();
    const cleanPhone = visitorPhone.trim();
    saveWhatsAppVisitorSession(cleanName, cleanPhone);
    onConfirm({ name: cleanName, phone: cleanPhone });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-[#0e011f]/75 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200/80 animate-in zoom-in-95 duration-200 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Corporativo */}
        <div
          className="px-6 py-5 flex items-center justify-between text-white"
          style={{ background: "linear-gradient(135deg, #0e011f 0%, #1a0533 100%)" }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 bg-[#25D366] rounded-xl flex items-center justify-center shrink-0 shadow-md">
              <MessageCircle className="w-5 h-5 text-white" />
            </div>
            <div className="text-left min-w-0">
              <h3 className="font-extrabold text-sm tracking-wide text-white">
                WhatsApp Directo con el Establecimiento
              </h3>
              {establishmentName && (
                <p className="text-[#00C8D4] text-xs font-bold truncate max-w-[240px] mt-0.5">
                  {establishmentName}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="w-8 h-8 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
            aria-label="Cerrar ventana"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Rápido: Solo Nombre * y Teléfono * */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-left">
          <p className="text-xs text-slate-600 leading-relaxed">
            Indícanos tu nombre y teléfono para conectarte de inmediato con la recepción oficial sin comisiones ni intermediarios.
          </p>

          <div>
            <label
              htmlFor="hdv-est-wa-name"
              className="block text-[11px] uppercase font-extrabold text-slate-600 tracking-wider mb-1.5"
            >
              Nombre *
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                id="hdv-est-wa-name"
                type="text"
                value={visitorName}
                onChange={(e) => {
                  setVisitorName(e.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="Ej: María García"
                className={`w-full pl-10 pr-4 py-2.5 bg-slate-50 border rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30 focus:border-[#00C8D4] transition-all ${
                  errors.name ? "border-red-500" : "border-slate-200"
                }`}
                autoComplete="name"
                required
              />
            </div>
            {errors.name && (
              <p className="text-red-500 text-[11px] font-semibold mt-1">{errors.name}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="hdv-est-wa-phone"
              className="block text-[11px] uppercase font-extrabold text-slate-600 tracking-wider mb-1.5"
            >
              Teléfono *
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                id="hdv-est-wa-phone"
                type="tel"
                value={visitorPhone}
                onChange={(e) => {
                  setVisitorPhone(e.target.value);
                  if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                }}
                placeholder="Ej: +58 414 1234567"
                className={`w-full pl-10 pr-4 py-2.5 bg-slate-50 border rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30 focus:border-[#00C8D4] transition-all ${
                  errors.phone ? "border-red-500" : "border-slate-200"
                }`}
                autoComplete="tel"
                required
              />
            </div>
            {errors.phone && (
              <p className="text-red-500 text-[11px] font-semibold mt-1">{errors.phone}</p>
            )}
          </div>

          <button
            type="submit"
            className="w-full bg-[#25D366] hover:bg-[#1ebe57] text-white py-3.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-[#25D366]/25 active:scale-98"
          >
            <MessageCircle className="w-4 h-4 text-white" />
            <span>Abrir WhatsApp</span>
          </button>

          <div className="flex items-center justify-center gap-1.5 text-[10px] font-semibold text-slate-500 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#00C8D4] shrink-0" />
            <span>Trato directo con el establecimiento • 0% comisiones</span>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

export function TrackedWhatsAppButton({
  whatsappNumber,
  establishmentId,
  establishmentName,
  establishmentSlug,
  buttonLocation,
  message,
  customMessage,
  className = "",
  children,
  iconOnly = false,
  isPriority = false,
  onBeforeOpen
}: TrackedWhatsAppButtonProps) {
  const activeMsg = customMessage || message;
  const [showModal, setShowModal] = useState(false);
  const [isChannelSuspended, setIsChannelSuspended] = useState(() =>
    isEstablishmentWhatsAppSuspended({
      id: establishmentId,
      slug: establishmentSlug,
      name: establishmentName,
      whatsapp: whatsappNumber,
      phone: whatsappNumber
    })
  );

  useEffect(() => {
    const syncSuspension = () => {
      setIsChannelSuspended(
        isEstablishmentWhatsAppSuspended({
          id: establishmentId,
          slug: establishmentSlug,
          name: establishmentName,
          whatsapp: whatsappNumber,
          phone: whatsappNumber
        })
      );
    };
    syncSuspension();
    window.addEventListener("hdv_security_control_updated", syncSuspension);
    window.addEventListener("storage", syncSuspension);
    return () => {
      window.removeEventListener("hdv_security_control_updated", syncSuspension);
      window.removeEventListener("storage", syncSuspension);
    };
  }, [establishmentId, establishmentSlug, establishmentName, whatsappNumber]);

  const handleConfirmCapture = useCallback(
    ({ name, phone }: { name: string; phone: string }) => {
      if (onBeforeOpen) onBeforeOpen();

      // 1. Redirección inmediata a WhatsApp sin bloquear al usuario esperando red/IP
      const whatsappUrl = buildEstablishmentWhatsAppUrl({
        whatsappNumber,
        establishmentName,
        baseMessage: activeMsg,
        visitorName: name,
        visitorPhone: phone
      });
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
      setShowModal(false);

      // 2. Registro en segundo plano (IP + Dispositivo + Lead + Analítica)
      void recordEstablishmentWhatsAppLead({
        visitorName: name,
        visitorPhone: phone,
        establishmentId,
        establishmentName,
        establishmentSlug,
        whatsappNumber,
        buttonLocation,
        message: activeMsg
      });
    },
    [
      whatsappNumber,
      establishmentId,
      establishmentName,
      establishmentSlug,
      buttonLocation,
      activeMsg,
      onBeforeOpen
    ]
  );

  const handleButtonClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowModal(true);
  };

  if (isChannelSuspended) {
    if (iconOnly) {
      return (
        <span
          className="inline-flex items-center justify-center text-amber-600 cursor-not-allowed"
          title={OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_ES}
        >
          <ShieldAlert className="w-5 h-5" />
        </span>
      );
    }

    return (
      <div className="w-full rounded-2xl bg-amber-50 border border-amber-300 p-3.5 text-left shadow-xs">
        <div className="flex items-start gap-2.5">
          <div className="w-7 h-7 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 mt-0.5">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-900 block">
              Protección Activa HDV • Canal en Verificación
            </span>
            <p className="text-[11px] font-semibold text-amber-950 leading-snug">
              {OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_ES}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const modalNode = (
    <EstablishmentWhatsAppCaptureModal
      open={showModal}
      onClose={() => setShowModal(false)}
      establishmentName={establishmentName}
      onConfirm={handleConfirmCapture}
    />
  );

  if (iconOnly) {
    return (
      <>
        <button
          type="button"
          onClick={handleButtonClick}
          className={`inline-flex items-center justify-center text-emerald-500 hover:text-emerald-600 transition-colors cursor-pointer ${className}`}
          title="Contactar vía WhatsApp"
        >
          <MessageCircle className="w-5 h-5" />
        </button>
        {modalNode}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleButtonClick}
        className={`w-full bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer ${
          isPriority ? "animate-whatsapp-priority" : ""
        } ${className}`}
      >
        <MessageCircle className="w-4 h-4" />
        {children || "WhatsApp"}
      </button>
      {modalNode}
    </>
  );
}

export default TrackedWhatsAppButton;
