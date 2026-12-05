import React, { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { Building2, Phone, X, MessageCircle, ShieldCheck } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { OFFICIAL_WHATSAPP_NUMBER } from "@/config/whatsapp";
import {
  resolveFastClientIp,
  getSavedWhatsAppVisitorSession,
  saveWhatsAppVisitorSession
} from "./TrackedWhatsAppButton";

const B2B_OWNER_SESSION_KEY = "hdv_b2b_owner_session";

export function getSavedB2BOwnerSession(): { name: string; phone: string } {
  if (typeof window === "undefined") return { name: "", phone: "" };
  try {
    const raw = sessionStorage.getItem(B2B_OWNER_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const name = typeof parsed?.name === "string" ? parsed.name : "";
      const phone = typeof parsed?.phone === "string" ? parsed.phone : "";
      if (name || phone) return { name, phone };
    }
  } catch {
    // ignore
  }
  return getSavedWhatsAppVisitorSession();
}

export function saveB2BOwnerSession(name: string, phone: string): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(
      B2B_OWNER_SESSION_KEY,
      JSON.stringify({ name: name.trim(), phone: phone.trim() })
    );
  } catch {
    // ignore
  }
  saveWhatsAppVisitorSession(name, phone);
}

function getDeviceInfo(): { deviceType: "mobile" | "desktop"; browser: string } {
  if (typeof navigator === "undefined") {
    return { deviceType: "desktop", browser: "unknown" };
  }
  const deviceType = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    ? "mobile"
    : "desktop";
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

export interface B2BCommercialLeadInput {
  contactName: string;
  contactPhone: string;
  originClick: string;
  whatsappNumber?: string;
  message?: string;
  pageUrl?: string;
}

/**
 * Registra en segundo plano un lead comercial B2B (`tipo_visitante: "propietario"`)
 * con fecha/hora, IP, dispositivo, URL exacta y `origen_clic` en `whatsapp_leads`,
 * `analytics_events` y `lead_events` (alimentando `/admin/leads-capturados`,
 * `/admin/analiticas` y exportación CSV).
 */
export async function recordB2BCommercialLead(input: B2BCommercialLeadInput): Promise<void> {
  const cleanName = input.contactName.trim();
  const cleanPhone = input.contactPhone.trim();
  const cleanOrigin = (input.originClick || "Planes B2B · Asesoría Comercial").trim();
  const capturedAt = new Date().toISOString();
  const { deviceType, browser } = getDeviceInfo();
  const pageUrl =
    input.pageUrl || (typeof window !== "undefined" ? window.location.href : "");
  const referrerUrl = typeof document !== "undefined" ? document.referrer || null : null;

  const clientIp = await resolveFastClientIp(1500);

  const extraDataObj = {
    name: cleanName,
    visitor_name: cleanName,
    phone: cleanPhone,
    visitor_phone: cleanPhone,
    tipo: "propietario",
    tipo_visitante: "propietario",
    leadType: "propietario",
    lead_type: "propietario",
    origen_clic: cleanOrigin,
    origin_click: cleanOrigin,
    button_location: cleanOrigin,
    source: cleanOrigin,
    channel_type: "b2b_comercial",
    whatsapp_number: (input.whatsappNumber || OFFICIAL_WHATSAPP_NUMBER).replace(/[^\d+]/g, ""),
    ip_address: clientIp,
    device_type: deviceType,
    page_url: pageUrl,
    capturedAt
  };
  const extraDataStr = JSON.stringify(extraDataObj);

  const notesLabel = [
    `Tipo: propietario`,
    `Origen: ${cleanOrigin}`,
    `IP: ${clientIp}`,
    `Dispositivo: ${deviceType}`,
    `URL: ${pageUrl}`
  ].join(" | ");

  await Promise.allSettled([
    // 1. Tabla `whatsapp_leads`
    (async () => {
      const leadRow = {
        name: cleanName,
        phone: cleanPhone,
        source: cleanOrigin,
        status: "nuevo",
        lead_type: "propietario",
        interest: cleanOrigin,
        channel: "whatsapp",
        notes: notesLabel
      };

      const { error } = await supabase.from("whatsapp_leads").insert([leadRow]);
      if (error) {
        console.warn("Supabase insert failed for B2B whatsapp_leads, saving local fallback:", error);
        appendLocalStorageFallback("hdv_mock_whatsapp_leads", {
          id: Date.now(),
          ...leadRow,
          ip_address: clientIp,
          device_type: deviceType,
          page_url: pageUrl,
          created_at: capturedAt
        });
      }
    })(),

    // 2. Tabla `analytics_events`
    (async () => {
      const analyticsRow = {
        event_type: "whatsapp_lead",
        page_url: pageUrl,
        referrer_url: referrerUrl,
        device_type: deviceType,
        browser,
        ip_address: clientIp,
        ip_hash: clientIp,
        extra_data: extraDataStr
      };

      const { error } = await supabase.from("analytics_events").insert([analyticsRow]);
      if (error) {
        console.warn("Supabase insert failed for B2B analytics_events, saving local fallback:", error);
        appendLocalStorageFallback("hdv_mock_lead_events", {
          id: Date.now(),
          ...analyticsRow,
          created_at: capturedAt
        });
      }
    })(),

    // 3. Tabla `lead_events`
    (async () => {
      await supabase.from("lead_events").insert([
        {
          event_type: "whatsapp_lead",
          page_url: pageUrl,
          device_type: deviceType,
          browser,
          ip_hash: clientIp,
          extra_data: extraDataStr
        }
      ]);
    })()
  ]);
}

/**
 * Registra en segundo plano un clic comercial B2B sobre botones internos de navegación
 * (ej. "Registrar mi Negocio", "Publica tu Propiedad / Ver Planes") sin interrumpir la ruta.
 */
export function trackB2BNavigationClick(originClick: string): void {
  const saved = getSavedB2BOwnerSession();
  const capturedAt = new Date().toISOString();
  const { deviceType, browser } = getDeviceInfo();
  const pageUrl = typeof window !== "undefined" ? window.location.href : "";
  const referrerUrl = typeof document !== "undefined" ? document.referrer || null : null;

  void (async () => {
    const clientIp = await resolveFastClientIp(1500);
    const extraDataObj = {
      name: saved.name || "",
      visitor_name: saved.name || "",
      phone: saved.phone || "",
      visitor_phone: saved.phone || "",
      tipo: "propietario",
      tipo_visitante: "propietario",
      leadType: "propietario",
      lead_type: "propietario",
      origen_clic: originClick,
      origin_click: originClick,
      button_location: originClick,
      source: originClick,
      channel_type: "b2b_comercial",
      ip_address: clientIp,
      device_type: deviceType,
      page_url: pageUrl,
      capturedAt
    };

    const extraDataStr = JSON.stringify(extraDataObj);

    await Promise.allSettled([
      supabase.from("analytics_events").insert([
        {
          event_type: saved.name || saved.phone ? "whatsapp_lead" : "b2b_cta_click",
          page_url: pageUrl,
          referrer_url: referrerUrl,
          device_type: deviceType,
          browser,
          ip_address: clientIp,
          ip_hash: clientIp,
          extra_data: extraDataStr
        }
      ]),
      ...(saved.name || saved.phone
        ? [
            supabase.from("whatsapp_leads").insert([
              {
                name: saved.name || "Interesado B2B",
                phone: saved.phone || "",
                source: originClick,
                status: "nuevo",
                lead_type: "propietario",
                interest: originClick,
                channel: "web_b2b",
                notes: `Tipo: propietario | Origen: ${originClick} | IP: ${clientIp} | Dispositivo: ${deviceType} | URL: ${pageUrl}`
              }
            ])
          ]
        : [])
    ]);
  })();
}

export function buildB2BWhatsAppUrl(params: {
  whatsappNumber?: string;
  baseMessage: string;
  contactName?: string;
  contactPhone?: string;
}): string {
  const digits = (params.whatsappNumber || OFFICIAL_WHATSAPP_NUMBER).replace(/\D/g, "");
  const cleanName = (params.contactName || "").trim();
  const cleanPhone = (params.contactPhone || "").trim();

  const finalMessage =
    cleanName && cleanPhone
      ? `¡Hola! Soy ${cleanName} (Tel: ${cleanPhone}). ${params.baseMessage}`
      : params.baseMessage;

  return `https://wa.me/${digits}?text=${encodeURIComponent(finalMessage)}`;
}

export interface B2BLeadCaptureModalProps {
  open: boolean;
  onClose: () => void;
  originClick: string;
  subtitle?: string;
  onConfirm: (data: { name: string; phone: string }) => void;
}

export function B2BLeadCaptureModal({
  open,
  onClose,
  originClick,
  subtitle,
  onConfirm
}: B2BLeadCaptureModalProps) {
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});

  useEffect(() => {
    if (!open) return;

    const saved = getSavedB2BOwnerSession();
    setContactName(saved.name || "");
    setContactPhone(saved.phone || "");
    setErrors({});

    // Pre-resolver la IP pública en segundo plano mientras el propietario completa el formulario
    void resolveFastClientIp(1500);

    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const validateForm = () => {
    const nextErrors: { name?: string; phone?: string } = {};
    if (!contactName.trim()) {
      nextErrors.name = "Por favor, ingresa tu nombre o el nombre de tu negocio.";
    }
    if (!contactPhone.trim()) {
      nextErrors.phone = "Por favor, ingresa tu número de WhatsApp.";
    } else if (!/^[\d\s\-+()]{7,}$/.test(contactPhone.trim())) {
      nextErrors.phone = "Ingresa un número de WhatsApp válido.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!validateForm()) return;

    const cleanName = contactName.trim();
    const cleanPhone = contactPhone.trim();
    saveB2BOwnerSession(cleanName, cleanPhone);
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
        {/* Cabecera Corporativa B2B */}
        <div
          className="px-6 py-5 flex items-center justify-between text-white"
          style={{ background: "linear-gradient(135deg, #0e011f 0%, #1a0533 100%)" }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 bg-[#FF0096] rounded-xl flex items-center justify-center shrink-0 shadow-md">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div className="text-left min-w-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#00C8D4] block">
                Atención Comercial B2B • Propietarios
              </span>
              <h3 className="font-extrabold text-sm tracking-wide text-white truncate max-w-[260px]">
                {originClick}
              </h3>
              {subtitle && (
                <p className="text-white/70 text-[11px] truncate max-w-[260px] mt-0.5">
                  {subtitle}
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

        {/* Formulario Rápido Propietarios / Empresas */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-left">
          <p className="text-xs text-slate-600 leading-relaxed">
            Indícanos el nombre de tu negocio o contacto y tu WhatsApp para conectarte de inmediato con un ejecutivo comercial de Hoteles de Venezuela.
          </p>

          <div>
            <label
              htmlFor="hdv-b2b-contact-name"
              className="block text-[11px] uppercase font-extrabold text-slate-600 tracking-wider mb-1.5"
            >
              Nombre comercial / Contacto *
            </label>
            <div className="relative">
              <Building2 className="absolute left-3.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                id="hdv-b2b-contact-name"
                type="text"
                value={contactName}
                onChange={(e) => {
                  setContactName(e.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="Ej: Posada Sol Caribe / Carlos Pérez"
                className={`w-full pl-10 pr-4 py-2.5 bg-slate-50 border rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30 focus:border-[#00C8D4] transition-all ${
                  errors.name ? "border-red-500" : "border-slate-200"
                }`}
                autoComplete="organization"
                required
              />
            </div>
            {errors.name && (
              <p className="text-red-500 text-[11px] font-semibold mt-1">{errors.name}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="hdv-b2b-contact-phone"
              className="block text-[11px] uppercase font-extrabold text-slate-600 tracking-wider mb-1.5"
            >
              Teléfono WhatsApp *
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                id="hdv-b2b-contact-phone"
                type="tel"
                value={contactPhone}
                onChange={(e) => {
                  setContactPhone(e.target.value);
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
            className="w-full py-3.5 rounded-xl font-black text-xs text-white uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-[#FF0096]/25 hover:opacity-95 active:scale-98"
            style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
          >
            <MessageCircle className="w-4 h-4 text-white" />
            <span>Abrir WhatsApp Comercial</span>
          </button>

          <div className="flex items-center justify-center gap-1.5 text-[10px] font-semibold text-slate-500 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#00C8D4] shrink-0" />
            <span>Asesoría directa para hoteles y posadas • 0% comisiones por reserva</span>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

export interface B2BWhatsAppLeadButtonProps {
  originClick: string;
  message: string;
  whatsappNumber?: string;
  subtitle?: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

export function B2BWhatsAppLeadButton({
  originClick,
  message,
  whatsappNumber = OFFICIAL_WHATSAPP_NUMBER,
  subtitle,
  className = "",
  style,
  children
}: B2BWhatsAppLeadButtonProps) {
  const [showModal, setShowModal] = useState(false);

  const handleConfirm = useCallback(
    ({ name, phone }: { name: string; phone: string }) => {
      // 1. Redirección inmediata a WhatsApp con el mensaje comercial prellenado
      const url = buildB2BWhatsAppUrl({
        whatsappNumber,
        baseMessage: message,
        contactName: name,
        contactPhone: phone
      });
      window.open(url, "_blank", "noopener,noreferrer");
      setShowModal(false);

      // 2. Registro en segundo plano con tipo_visitante='propietario', origen_clic, IP, dispositivo y URL exacta
      void recordB2BCommercialLead({
        contactName: name,
        contactPhone: phone,
        originClick,
        whatsappNumber,
        message
      });
    },
    [whatsappNumber, message, originClick]
  );

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setShowModal(true);
        }}
        className={`cursor-pointer ${className}`}
        style={style}
      >
        {children}
      </button>

      <B2BLeadCaptureModal
        open={showModal}
        onClose={() => setShowModal(false)}
        originClick={originClick}
        subtitle={subtitle}
        onConfirm={handleConfirm}
      />
    </>
  );
}

export default B2BWhatsAppLeadButton;
