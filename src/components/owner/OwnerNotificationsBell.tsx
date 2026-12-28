import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import {
  Award,
  Bell,
  Building2,
  Calendar,
  Check,
  CheckCheck,
  CreditCard,
  ExternalLink,
  MessageCircle,
  Radio,
  RefreshCw,
  Star,
} from "lucide-react";
import {
  useOwnerNotifications,
  type OwnerNotificationCategory,
  type OwnerNotificationEstablishmentRef,
  type OwnerNotificationItem,
} from "@/lib/ownerNotifications";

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

function getCategoryVisual(category: OwnerNotificationCategory): {
  bg: string;
  badgeText: string;
  Icon: React.ComponentType<{ className?: string }>;
} {
  switch (category) {
    case "reserva":
      return { bg: "bg-[#00C8D4]", badgeText: "text-[#0099a3]", Icon: Calendar };
    case "lead":
      return { bg: "bg-[#FF0096]", badgeText: "text-[#FF0096]", Icon: MessageCircle };
    case "pago":
      return { bg: "bg-[#9B00CC]", badgeText: "text-[#9B00CC]", Icon: CreditCard };
    case "sello":
      return { bg: "bg-amber-600", badgeText: "text-amber-700", Icon: Award };
    case "resena":
      return { bg: "bg-emerald-600", badgeText: "text-emerald-700", Icon: Star };
    default:
      return { bg: "bg-[#1a0533]", badgeText: "text-slate-700", Icon: Bell };
  }
}

export interface OwnerNotificationsBellProps {
  ownerUserId?: string | null;
  establishments: OwnerNotificationEstablishmentRef[];
  activeEstablishmentId?: number | string | null;
  activeEstablishmentName?: string;
  /**
   * Activa el alcance estricto a una sola propiedad (ej. Modo Asistencia del admin).
   */
  restrictToActiveOnly?: boolean;
  /**
   * Callback directo para cambiar de módulo/pestaña dentro de OwnerDashboard o AgencyDashboard sin recargar.
   */
  onNavigateTab?: (tabKey: string) => void;
}

type CategoryFilter = "all" | "reserva" | "lead" | "pago" | "sello";

export function OwnerNotificationsBell({
  ownerUserId,
  establishments,
  activeEstablishmentId,
  activeEstablishmentName,
  restrictToActiveOnly = false,
  onNavigateTab,
}: OwnerNotificationsBellProps) {
  const {
    notifications,
    unreadCount,
    loading,
    realtimeStatus,
    hasLinkedProperties,
    scopedEstablishmentsCount,
    markAsRead,
    markAllAsRead,
    refresh,
  } = useOwnerNotifications({
    ownerUserId,
    establishments,
    activeEstablishmentId,
    restrictToActiveOnly,
  });

  const [, setLocation] = useLocation();
  const [open, setOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>("all");
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const filteredItems = useMemo(() => {
    if (activeFilter === "all") return notifications;
    if (activeFilter === "sello") {
      return notifications.filter(
        (n) => n.category === "sello" || n.category === "resena" || n.category === "aviso"
      );
    }
    return notifications.filter((n) => n.category === activeFilter);
  }, [notifications, activeFilter]);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  const handleOpenModule = (item: OwnerNotificationItem, overrideTab?: string) => {
    if (!item.isRead) {
      void markAsRead(item.id);
    }
    const targetTab = overrideTab || item.actionTab || "resumen";
    setOpen(false);
    if (onNavigateTab) {
      onNavigateTab(targetTab);
    } else {
      setLocation(`/mis-negocios?tab=${encodeURIComponent(targetTab)}`);
    }
  };

  const handleOpenPublicCard = (item: OwnerNotificationItem) => {
    if (!item.isRead) {
      void markAsRead(item.id);
    }
    setOpen(false);
    if (item.establishmentSlug) {
      setLocation(`/establecimiento/${item.establishmentSlug}`);
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Notificaciones de tus establecimientos"
        aria-expanded={open}
        title={
          realtimeStatus === "live"
            ? "Notificaciones de tu Cuenta (En Vivo · Aislado por Propiedad)"
            : "Notificaciones de tu Cuenta"
        }
        className="relative inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50 hover:bg-slate-100 text-[#0f172a] border border-slate-200/90 transition-all cursor-pointer shadow-2xs"
      >
        <Bell className="w-4 h-4 text-[#FF0096] shrink-0" />
        <span className="hidden sm:inline text-[11px] font-extrabold text-slate-700">
          Notificaciones
        </span>

        {unreadCount > 0 ? (
          <span
            className="min-w-[19px] h-[19px] px-1.5 rounded-full text-[10px] font-black text-white flex items-center justify-center tabular-nums shadow-xs"
            style={{
              background: "linear-gradient(135deg, #FF0096 0%, #00C8D4 100%)",
            }}
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : realtimeStatus === "live" ? (
          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
        ) : null}
      </button>

      {open && (
        <div className="absolute right-0 mt-2.5 w-[340px] sm:w-[404px] max-w-[calc(100vw-24px)] rounded-2xl shadow-2xl overflow-hidden z-[120] border border-slate-200 bg-white text-[#1e293b]">
          {/* Barra superior gradiente oficial */}
          <div
            className="h-1 w-full"
            style={{
              background: "linear-gradient(90deg, #FF0096 0%, #00C8D4 100%)",
            }}
          />

          {/* Cabecera */}
          <div className="px-3.5 py-3 flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/90">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
                style={{
                  background: "linear-gradient(135deg, #FF0096 0%, #00C8D4 100%)",
                }}
              >
                <Bell className="w-4 h-4 text-white" />
              </span>
              <div className="min-w-0 text-left">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black tracking-tight text-[#0f172a] truncate">
                    Notificaciones de tu Cuenta
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase ${
                      realtimeStatus === "live"
                        ? "bg-emerald-500/15 text-emerald-600"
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
                <p className="text-[10px] font-semibold text-slate-500 truncate">
                  {restrictToActiveOnly && activeEstablishmentName
                    ? `Solo ${activeEstablishmentName}`
                    : scopedEstablishmentsCount > 1
                      ? `${scopedEstablishmentsCount} propiedades vinculadas · 0% comisiones`
                      : activeEstablishmentName || "Propiedad aislada · 0% comisiones"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={refreshing || loading}
                title="Actualizar notificaciones"
                className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-500 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${refreshing || loading ? "animate-spin text-[#00C8D4]" : ""}`}
                />
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markAllAsRead()}
                  title="Marcar todas como leídas"
                  className="px-2 py-1 rounded-lg text-[10px] font-extrabold text-[#00C8D4] hover:bg-[#00C8D4]/10 flex items-center gap-1 cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Leídas</span>
                </button>
              )}
            </div>
          </div>

          {/* Filtros de categoría */}
          <div className="px-3 py-2 border-b border-slate-100 bg-white flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(
              [
                { id: "all", label: `Todas (${notifications.length})` },
                { id: "reserva", label: "Reservas" },
                { id: "lead", label: "Leads" },
                { id: "pago", label: "Pagos" },
                { id: "sello", label: "Sellos y Reseñas" },
              ] as { id: CategoryFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold whitespace-nowrap transition-colors cursor-pointer ${
                  activeFilter === tab.id
                    ? "bg-[#0e011f] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Lista de notificaciones */}
          <div className="max-h-80 overflow-y-auto p-2.5 space-y-2">
            {!hasLinkedProperties ? (
              <div className="py-8 px-4 text-center">
                <p className="text-xs font-bold text-slate-700">
                  Sin propiedades vinculadas todavía
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Cuando vincules tu establecimiento verás aquí tus reservas, leads directos y avisos exclusivos.
                </p>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="py-8 px-4 text-center">
                <p className="text-xs font-bold text-slate-700">
                  Todo al día en tus propiedades
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  No hay notificaciones en esta categoría todavía. Las nuevas reservas y leads directos aparecerán aquí al instante.
                </p>
              </div>
            ) : (
              filteredItems.slice(0, 15).map((item) => {
                const visual = getCategoryVisual(item.category);
                const CatIcon = visual.Icon;

                return (
                  <div
                    key={item.id}
                    className={`p-2.5 rounded-xl border transition-all text-left ${
                      !item.isRead
                        ? "bg-[#00C8D4]/5 border-[#00C8D4]/35 shadow-2xs"
                        : "bg-slate-50/70 border-slate-200/80"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-lg ${visual.bg} flex items-center justify-center shrink-0 mt-0.5`}
                        >
                          <CatIcon className="w-3.5 h-3.5 text-white" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`text-[9px] font-black uppercase tracking-wider ${visual.badgeText}`}
                            >
                              {item.sourceLabel}
                            </span>
                            {!item.isRead && (
                              <span className="w-1.5 h-1.5 rounded-full bg-[#FF0096] shrink-0" />
                            )}
                          </div>
                          <p className="text-xs font-black text-[#0f172a] truncate mt-0.5">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-600 line-clamp-2 leading-snug mt-0.5">
                            {item.subtitle}
                          </p>
                          <p className="text-[10px] font-bold text-slate-500 mt-1 flex items-center gap-1 truncate">
                            <Building2 className="w-3 h-3 text-[#00C8D4] shrink-0" />
                            <span className="truncate">{item.establishmentName}</span>
                            {item.actorPhone && (
                              <span className="text-slate-400 tabular-nums">
                                · {item.actorPhone}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className="text-[10px] font-semibold text-slate-400 whitespace-nowrap">
                          {formatRelativeTime(item.timestampMs)}
                        </span>
                        {!item.isRead && (
                          <button
                            type="button"
                            onClick={() => void markAsRead(item.id)}
                            title="Marcar como leída"
                            className="p-1 rounded-md hover:bg-slate-200/80 text-slate-400 hover:text-[#00C8D4] cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Acciones rápidas */}
                    <div className="mt-2 pl-8 flex items-center flex-wrap gap-1.5">
                      {item.category === "lead" && (
                        <button
                          type="button"
                          onClick={() => handleOpenModule(item, "crm_whatsapp")}
                          className="px-2 py-1 rounded-lg bg-[#00C8D4] hover:opacity-90 text-white text-[10px] font-extrabold cursor-pointer transition-opacity"
                        >
                          Abrir CRM
                        </button>
                      )}
                      {item.category === "reserva" && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenModule(item, "operaciones")}
                            className="px-2 py-1 rounded-lg bg-[#00C8D4] hover:opacity-90 text-white text-[10px] font-extrabold cursor-pointer transition-opacity"
                          >
                            Ver Reservas
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenModule(item, "agenda")}
                            className="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 text-[10px] font-bold cursor-pointer"
                          >
                            Calendario
                          </button>
                        </>
                      )}
                      {item.category === "pago" && (
                        <button
                          type="button"
                          onClick={() => handleOpenModule(item, "finanzas")}
                          className="px-2 py-1 rounded-lg bg-[#9B00CC] hover:opacity-90 text-white text-[10px] font-extrabold cursor-pointer transition-opacity"
                        >
                          Ver Membresía
                        </button>
                      )}
                      {item.category === "resena" && (
                        <button
                          type="button"
                          onClick={() => handleOpenModule(item, "marketing")}
                          className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-extrabold cursor-pointer transition-colors"
                        >
                          Ver Reseñas
                        </button>
                      )}
                      {item.establishmentSlug && (
                        <button
                          type="button"
                          onClick={() => handleOpenPublicCard(item)}
                          className="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <ExternalLink className="w-2.5 h-2.5" />
                          <span>Ficha</span>
                        </button>
                      )}
                      {item.whatsappUrl && (
                        <a
                          href={item.whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => {
                            if (!item.isRead) void markAsRead(item.id);
                          }}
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
          <div className="px-3.5 py-2 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold text-slate-500">
              {unreadCount} sin leer · {notifications.length} en historial
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  if (onNavigateTab) onNavigateTab("agenda");
                  else setLocation("/mis-negocios?tab=agenda");
                }}
                className="text-[11px] font-bold text-[#00C8D4] hover:underline cursor-pointer"
              >
                Calendario
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  if (onNavigateTab) onNavigateTab("crm_whatsapp");
                  else setLocation("/mis-negocios?tab=crm_whatsapp");
                }}
                className="text-[11px] font-extrabold text-[#FF0096] hover:underline cursor-pointer"
              >
                Ir a tu CRM →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
