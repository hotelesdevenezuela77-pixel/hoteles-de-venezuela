import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "wouter";
import {
  Bell,
  Building2,
  CheckCheck,
  ExternalLink,
  MessageCircle,
  Radio,
  RefreshCw,
  X,
} from "lucide-react";
import {
  buildDirectWhatsAppUrl,
  useLiveLeads,
  type LiveLeadAlertItem,
} from "@/lib/liveLeadsContext";

function formatRelativeTime(timestampMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 45) return "Ahora mismo";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Hace ${diffHr} h`;
  const diffDays = Math.floor(diffHr / 24);
  return `Hace ${diffDays} d`;
}

export interface LiveLeadsBellProps {
  /**
   * "dark" para el header oscuro de AdminLayout (#0e011f / #1a0533),
   * "light" para Navbar y vistas claras de propietario.
   */
  variant?: "dark" | "light";
  /**
   * Callback opcional ejecutado al abrir el panel (ej. para cerrar otros menús).
   */
  onOpenChange?: (open: boolean) => void;
}

export function LiveLeadsBell({
  variant = "light",
  onOpenChange,
}: LiveLeadsBellProps) {
  const {
    isEligible,
    role,
    leads,
    unreadCount,
    lastSeenMs,
    realtimeStatus,
    markAllAsRead,
    refreshLeads,
  } = useLiveLeads();
  const [location, setLocation] = useLocation();
  const [open, setOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        onOpenChange?.(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        onOpenChange?.(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open, onOpenChange]);

  // Campana global de Leads en Vivo EXCLUSIVA para administradores estrictos en /admin/*
  const isAdminPath = location === "/admin" || location.startsWith("/admin/");
  if (!isEligible || role !== "admin" || !isAdminPath) {
    return null;
  }

  const crmTargetRoute = "/admin/leads-capturados";

  const toggleOpen = () => {
    const next = !open;
    setOpen(next);
    onOpenChange?.(next);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshLeads();
    } finally {
      setRefreshing(false);
    }
  };

  const navigateAndClose = (path: string) => {
    setOpen(false);
    onOpenChange?.(false);
    setLocation(path);
  };

  const isDark = variant === "dark";

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={toggleOpen}
        aria-label="Campana de Leads en Vivo"
        aria-expanded={open}
        title={
          realtimeStatus === "live"
            ? "Leads en Vivo (Conectado · 0% Comisiones)"
            : "Leads Recientes (0% Comisiones)"
        }
        className={`relative p-2 rounded-xl transition-all cursor-pointer flex items-center justify-center ${
          isDark
            ? "bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10"
            : "bg-slate-50 hover:bg-slate-100 text-[#1e293b] border border-slate-200"
        }`}
      >
        <Bell className="w-4 h-4 text-[#FF0096]" />

        {unreadCount > 0 ? (
          <span
            className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-black text-white flex items-center justify-center tabular-nums shadow-sm"
            style={{
              background: "linear-gradient(135deg, #FF0096 0%, #00C8D4 100%)",
            }}
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : realtimeStatus === "live" ? (
          <span
            className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border ${
              isDark ? "border-[#0e011f]" : "border-white"
            }`}
          />
        ) : null}
      </button>

      {open && (
        <div
          className={`absolute right-0 mt-2.5 w-[336px] sm:w-[372px] max-w-[calc(100vw-24px)] rounded-2xl shadow-2xl overflow-hidden z-[90] border ${
            isDark
              ? "bg-[#1a0533] border-white/15 text-white"
              : "bg-white border-slate-200 text-[#1e293b]"
          }`}
        >
          {/* Barra superior gradiente oficial */}
          <div
            className="h-1 w-full"
            style={{
              background: "linear-gradient(90deg, #FF0096 0%, #00C8D4 100%)",
            }}
          />

          {/* Cabecera */}
          <div
            className={`px-3.5 py-2.5 flex items-center justify-between gap-2 border-b ${
              isDark ? "border-white/10 bg-[#0e011f]/60" : "border-slate-100 bg-slate-50/80"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                style={{
                  background: "linear-gradient(135deg, #FF0096 0%, #00C8D4 100%)",
                }}
              >
                <Bell className="w-3.5 h-3.5 text-white" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-xs font-black tracking-tight truncate ${
                      isDark ? "text-white" : "text-[#0f172a]"
                    }`}
                  >
                    Leads en Vivo
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase ${
                      realtimeStatus === "live"
                        ? "bg-emerald-500/15 text-emerald-500"
                        : isDark
                          ? "bg-white/10 text-slate-300"
                          : "bg-slate-200/70 text-slate-600"
                    }`}
                  >
                    <Radio
                      className={`w-2.5 h-2.5 ${
                        realtimeStatus === "live" ? "animate-pulse" : ""
                      }`}
                    />
                    {realtimeStatus === "live" ? "Live" : "Sync"}
                  </span>
                </div>
                <p
                  className={`text-[10px] font-semibold truncate ${
                    isDark ? "text-slate-400" : "text-slate-500"
                  }`}
                >
                  Trato Directo · 0% Comisiones
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                title="Actualizar leads"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  isDark
                    ? "hover:bg-white/10 text-slate-300"
                    : "hover:bg-slate-200/70 text-slate-500"
                }`}
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
                />
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  title="Marcar todos como leídos"
                  className="px-2 py-1 rounded-lg text-[10px] font-extrabold text-[#00C8D4] hover:bg-[#00C8D4]/10 flex items-center gap-1 cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Leídos</span>
                </button>
              )}
            </div>
          </div>

          {/* Lista de leads */}
          <div className="max-h-72 overflow-y-auto p-2.5 space-y-2">
            {leads.length === 0 ? (
              <div className="py-8 px-4 text-center">
                <p
                  className={`text-xs font-bold ${
                    isDark ? "text-slate-300" : "text-slate-600"
                  }`}
                >
                  Sin leads recientes todavía
                </p>
                <p
                  className={`text-[11px] mt-1 ${
                    isDark ? "text-slate-400" : "text-slate-400"
                  }`}
                >
                  Cuando un viajero solicite contacto directo aparecerá aquí al instante.
                </p>
              </div>
            ) : (
              leads.slice(0, 12).map((lead) => {
                const isUnread = lead.timestampMs > lastSeenMs;
                const waUrl = buildDirectWhatsAppUrl(
                  lead.phone,
                  lead.name,
                  lead.establishmentName
                );
                return (
                  <div
                    key={lead.id}
                    className={`p-2.5 rounded-xl border transition-all ${
                      isDark
                        ? isUnread
                          ? "bg-[#FF0096]/10 border-[#FF0096]/35"
                          : "bg-white/5 border-white/10"
                        : isUnread
                          ? "bg-[#00C8D4]/5 border-[#00C8D4]/35"
                          : "bg-slate-50/70 border-slate-200/80"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-[#00C8D4]/15 text-[#00C8D4] shrink-0">
                            {lead.originLabel}
                          </span>
                          <span
                            className={`text-xs font-black truncate ${
                              isDark ? "text-white" : "text-[#0f172a]"
                            }`}
                          >
                            {lead.name}
                          </span>
                        </div>
                        <p
                          className={`text-[11px] font-bold mt-1 flex items-center gap-1 truncate ${
                            isDark ? "text-slate-200" : "text-slate-700"
                          }`}
                        >
                          <Building2 className="w-3 h-3 text-[#FF0096] shrink-0" />
                          <span className="truncate">{lead.establishmentName}</span>
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-semibold shrink-0 ${
                          isDark ? "text-slate-400" : "text-slate-400"
                        }`}
                      >
                        {formatRelativeTime(lead.timestampMs)}
                      </span>
                    </div>

                    {lead.phone && (
                      <p
                        className={`text-[11px] font-semibold mt-1 tabular-nums ${
                          isDark ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        {lead.phone}
                      </p>
                    )}

                    <div className="mt-2 flex items-center flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => navigateAndClose(crmTargetRoute)}
                        className="px-2 py-1 rounded-lg bg-[#00C8D4] hover:opacity-90 text-white text-[10px] font-extrabold cursor-pointer transition-opacity"
                      >
                        Abrir CRM
                      </button>
                      {lead.establishmentSlug && (
                        <button
                          type="button"
                          onClick={() =>
                            navigateAndClose(`/establecimiento/${lead.establishmentSlug}`)
                          }
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer border ${
                            isDark
                              ? "border-white/15 text-slate-200 hover:bg-white/10"
                              : "border-slate-200 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          <ExternalLink className="w-2.5 h-2.5" />
                          <span>Ficha</span>
                        </button>
                      )}
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-extrabold flex items-center gap-1 transition-colors"
                        >
                          <MessageCircle className="w-2.5 h-2.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Pie */}
          <div
            className={`px-3.5 py-2 border-t flex items-center justify-between ${
              isDark ? "border-white/10 bg-[#0e011f]/50" : "border-slate-100 bg-slate-50/70"
            }`}
          >
            <span
              className={`text-[10px] font-semibold ${
                isDark ? "text-slate-400" : "text-slate-500"
              }`}
            >
              {leads.length} lead{leads.length === 1 ? "" : "s"} en historial
            </span>
            <button
              type="button"
              onClick={() => navigateAndClose(crmTargetRoute)}
              className="text-[11px] font-extrabold text-[#FF0096] hover:underline cursor-pointer"
            >
              Ver todos en CRM →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Toast discreto en vivo cuando llega un nuevo INSERT por Supabase Realtime.
 * Solo se renderiza para roles `admin` y `owner`.
 */
export function LiveLeadsToastPortal() {
  const { isEligible, role, activeToast, dismissToast } = useLiveLeads();
  const [location, setLocation] = useLocation();
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!activeToast || paused) return;
    const timer = setTimeout(() => {
      dismissToast();
    }, 9000);
    return () => clearTimeout(timer);
  }, [activeToast, paused, dismissToast]);

  const isAdminPath = location === "/admin" || location.startsWith("/admin/");
  if (!isEligible || role !== "admin" || !isAdminPath || !activeToast || typeof document === "undefined") {
    return null;
  }

  const lead: LiveLeadAlertItem = activeToast;
  const crmTargetRoute = "/admin/leads-capturados";
  const waUrl = buildDirectWhatsAppUrl(lead.phone, lead.name, lead.establishmentName);

  const toastNode = (
    <div
      style={{
        position: "fixed",
        top: "76px",
        right: "16px",
        zIndex: 9985,
      }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      role="status"
      aria-live="polite"
      className="print:hidden hdv-print-hide w-[320px] sm:w-[356px] max-w-[calc(100vw-32px)] bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl shadow-[0_18px_40px_-12px_rgba(14,1,31,0.3)] overflow-hidden text-[#1e293b]"
    >
      <div
        className="h-1 w-full"
        style={{
          background: "linear-gradient(90deg, #FF0096 0%, #00C8D4 100%)",
        }}
      />
      <div className="p-3.5">
        <div className="flex items-start gap-2.5">
          <span
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
            style={{
              background: "linear-gradient(135deg, #FF0096 0%, #00C8D4 100%)",
            }}
          >
            <Bell className="w-4 h-4 text-white" />
          </span>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#FF0096]">
                Nuevo Lead en Vivo · {lead.originLabel}
              </span>
              <button
                type="button"
                onClick={dismissToast}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Cerrar alerta de lead"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="text-xs font-black text-[#0f172a] truncate mt-0.5">
              {lead.name} {lead.phone ? `· ${lead.phone}` : ""}
            </p>
            <p className="text-[11px] font-semibold text-slate-600 truncate flex items-center gap-1 mt-0.5">
              <Building2 className="w-3 h-3 text-[#00C8D4] shrink-0" />
              <span className="truncate">{lead.establishmentName}</span>
            </p>

            <div className="mt-2.5 flex items-center flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  dismissToast();
                  setLocation(crmTargetRoute);
                }}
                className="px-2.5 py-1 rounded-lg text-white text-[10px] font-extrabold cursor-pointer shadow-xs"
                style={{
                  background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)",
                }}
              >
                Abrir CRM
              </button>

              {lead.establishmentSlug && (
                <button
                  type="button"
                  onClick={() => {
                    dismissToast();
                    setLocation(`/establecimiento/${lead.establishmentSlug}`);
                  }}
                  className="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Ficha</span>
                </button>
              )}

              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={dismissToast}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-extrabold flex items-center gap-1 transition-colors"
                >
                  <MessageCircle className="w-3 h-3" />
                  <span>WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(toastNode, document.body);
}
