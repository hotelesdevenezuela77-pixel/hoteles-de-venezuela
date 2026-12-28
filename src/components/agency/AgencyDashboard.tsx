import React, { useMemo, useState } from "react";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Building2,
  Calendar,
  Compass,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  ShieldCheck,
  Ticket,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useAgencyTourOperatorRealtime } from "../../hooks/useAgencyTourOperatorRealtime";
import { useBcvExchangeRate } from "../../hooks/useBcvExchangeRate";
import { AgencyKpiHeader } from "./AgencyKpiHeader";
import { AgencyPackagingEngine } from "./AgencyPackagingEngine";
import { AgencyItineraryBuilder } from "./AgencyItineraryBuilder";
import { AgencySupplierSettlement } from "./AgencySupplierSettlement";
import { AgencyPassengerManifest } from "./AgencyPassengerManifest";
import { AgencyNewQuoteModal } from "./AgencyNewQuoteModal";
import { AgencyQuickActions } from "./AgencyQuickActions";
import { AgencyReferralsMembershipPanel } from "./AgencyReferralsMembershipPanel";
import { DashboardAgendaCalendar } from "../agenda/DashboardAgendaCalendar";
import { OwnerNotificationsBell } from "../owner/OwnerNotificationsBell";
import { useAuth } from "../../lib/auth";

interface AgencyDashboardProps {
  establishment?: {
    id: number;
    name: string;
    slug?: string;
    category_name?: string;
    destination_name?: string;
  } | null;
  onSwitchToTraditionalDashboard?: () => void;
}

type AgencySectionId =
  | "resumen"
  | "paquetes"
  | "itinerarios"
  | "liquidaciones"
  | "manifiesto"
  | "agenda"
  | "referidos";

interface AgencyNavItem {
  id: AgencySectionId;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  accentHex: string;
}

export const AgencyDashboard: React.FC<AgencyDashboardProps> = ({
  establishment,
  onSwitchToTraditionalDashboard,
}) => {
  const { user } = useAuth();
  const estId = establishment?.id || 1;
  const estName = establishment?.name || "Agencia de Viajes & Operador Turístico";
  const estSlug = establishment?.slug;

  const agencyNotifEstablishments = useMemo(
    () =>
      establishment
        ? [
            {
              id: establishment.id,
              slug: establishment.slug || "",
              name: establishment.name,
            },
          ]
        : [],
    [establishment]
  );

  const {
    packages,
    quotes,
    passengers,
    itineraries,
    supplierPayments,
    expeditionExpenses,
    kpis,
    loading,
    createQuote,
    createPackage,
    addPassenger,
    addItineraryDay,
    paySupplier,
    addExpeditionExpense,
    refresh,
  } = useAgencyTourOperatorRealtime(estId);

  const { bcvRate, syncingBcv, syncFromBcvOfficial } = useBcvExchangeRate();

  const [activeSection, setActiveSection] = useState<AgencySectionId>("resumen");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);

  const pendingPayablesCount = useMemo(
    () => (supplierPayments || []).filter((sp) => sp.status === "pending").length,
    [supplierPayments]
  );

  const navItems: AgencyNavItem[] = useMemo(
    () => [
      {
        id: "resumen",
        label: "Resumen / KPIs",
        shortDesc: "Ventas, margen neto, embudo y alertas",
        icon: BarChart3,
        accentHex: "#00C8D4",
      },
      {
        id: "paquetes",
        label: "Creador de Paquetes & Markup",
        shortDesc: "Ensamblador, calculadora BCV y catálogo",
        icon: Package,
        badge: `${(packages || []).length}`,
        accentHex: "#00C8D4",
      },
      {
        id: "itinerarios",
        label: "Itinerarios & Voucher Digital",
        shortDesc: "Cronograma día por día y QR de servicio",
        icon: Compass,
        badge: (itineraries || []).length > 0 ? `${itineraries.length}` : undefined,
        accentHex: "#9B00CC",
      },
      {
        id: "liquidaciones",
        label: "Liquidaciones B2B & Gastos",
        shortDesc: "Proveedores, vencimientos y egresos",
        icon: Wallet,
        badge: pendingPayablesCount > 0 ? `${pendingPayablesCount}` : undefined,
        accentHex: "#f59e0b",
      },
      {
        id: "manifiesto",
        label: "Manifiesto de Pasajeros",
        shortDesc: "Rooming list, fichas médicas y PDF",
        icon: Users,
        badge: (passengers || []).length > 0 ? `${passengers.length}` : undefined,
        accentHex: "#FF0096",
      },
      {
        id: "agenda",
        label: "Agenda & Salidas",
        shortDesc: "Calendario operativo Drag & Drop",
        icon: Calendar,
        accentHex: "#9B00CC",
      },
      {
        id: "referidos",
        label: "Referidos 0% / Membresía",
        shortDesc: "Exoneración, alianza y leads sin comisión",
        icon: Award,
        badge: "0%",
        accentHex: "#10b981",
      },
    ],
    [packages, itineraries, pendingPayablesCount, passengers]
  );

  const activeNavMeta =
    navItems.find((item) => item.id === activeSection) || navItems[0];

  const handleSelectSection = (section: AgencySectionId) => {
    setActiveSection(section);
    setMobileDrawerOpen(false);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const renderSidebarNavigation = (compact: boolean, isDrawer = false) => (
    <div className={isDrawer ? "flex flex-col min-h-full" : "min-w-0"}>
      {/* Cabecera corporativa degradada alineada al OwnerDashboard de Hoteles */}
      <div
        className={`${compact ? "p-3.5" : "p-5"} text-white text-left relative overflow-hidden shrink-0`}
        style={{
          background:
            "linear-gradient(150deg, #00C8D4 0%, #6A35D8 58%, #9B00CC 100%)",
        }}
      >
        <div className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-white/15 blur-xl" />

        {compact ? (
          <div className="relative z-10 flex flex-col items-center gap-2">
            <div
              className="w-10 h-10 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center shadow-sm"
              title={estName}
            >
              <Compass className="w-5 h-5 text-white" />
            </div>
            <span className="text-[9px] font-black uppercase tracking-wider bg-white/20 px-1.5 py-0.5 rounded-md">
              DMC
            </span>
          </div>
        ) : (
          <div className="relative z-10 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-sm text-[10px] font-extrabold uppercase tracking-wider text-white border border-white/25">
                <Compass className="w-3 h-3" />
                <span>Suite Agencia / DMC</span>
              </span>

              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="lg:hidden p-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white cursor-pointer"
                aria-label="Cerrar menú lateral"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <p className="text-[11px] font-semibold text-white/80">
                {establishment?.category_name || "Agencia de Viajes & Tour Operador"}
              </p>
              <h2
                className="text-lg font-bold text-white leading-snug mt-0.5"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                {estName}
              </h2>
            </div>

            {/* Indicador dual USD / VES (BCV) + 0% Comisiones */}
            <div className="pt-1 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/20 border border-white/25 text-[10px] font-extrabold text-white tabular-nums">
                BCV Bs.{" "}
                {bcvRate.toLocaleString("es-VE", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/90 text-[10px] font-black text-white">
                0% Comisiones
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Lista de módulos — sin recortes y con resguardo inferior para widgets flotantes */}
      <nav
        aria-label="Módulos del Panel de Agencia / DMC"
        className={`${compact ? "p-2 space-y-1.5" : "p-3 space-y-1"} ${
          onSwitchToTraditionalDashboard ? "pb-3" : "pb-20"
        }`}
      >
        {!compact && (
          <p className="px-3 pt-1 pb-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400 text-left">
            Módulos Operativos
          </p>
        )}

        {navItems.map((item) => {
          const isActive = activeSection === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectSection(item.id)}
              title={compact ? `${item.label}${item.badge ? ` (${item.badge})` : ""}` : undefined}
              className={`w-full flex items-center ${
                compact ? "justify-center px-2 py-2.5" : "gap-3 px-3 py-2.5"
              } rounded-2xl text-left transition-all cursor-pointer ${
                isActive
                  ? "bg-gradient-to-r from-[#00C8D4] to-[#00A8C8] text-white shadow-[0_10px_24px_-12px_rgba(0,200,212,0.85)]"
                  : "text-slate-600 hover:bg-slate-100/90 hover:text-[#0f172a]"
              }`}
            >
              <span
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  isActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
                }`}
              >
                <Icon className="w-4 h-4" />
              </span>

              {!compact && (
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold leading-tight">
                      {item.label}
                    </span>
                    {item.badge && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 tabular-nums ${
                          isActive
                            ? "bg-white/25 text-white"
                            : "bg-slate-100 text-slate-600 border border-slate-200"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </nav>

      {/* Pie del sidebar: acceso rápido a Dashboard Matriz + resguardo inferior para widgets flotantes */}
      {onSwitchToTraditionalDashboard && (
        <div className={`${compact ? "p-2 pb-20" : "p-3 pb-20"} border-t border-slate-100 shrink-0`}>
          <button
            type="button"
            onClick={onSwitchToTraditionalDashboard}
            title="Volver al Dashboard Matriz"
            className={`w-full flex items-center justify-center ${
              compact ? "p-2.5" : "gap-2 px-3.5 py-2.5"
            } rounded-xl bg-slate-100 hover:bg-slate-200/80 text-[#0f172a] font-extrabold text-xs transition-colors cursor-pointer`}
          >
            <Building2 className="w-4 h-4 text-[#9B00CC] shrink-0" />
            {!compact && <span>Dashboard Matriz</span>}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1e293b] font-sans pb-20">
      {/* Mobile Drawer Overlay (< lg) */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-[9990] lg:hidden bg-[#0e011f]/60 backdrop-blur-xs flex"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <aside
            className="w-[292px] max-w-[85vw] h-full bg-white shadow-2xl overflow-y-auto overflow-x-hidden overscroll-contain hdv-owner-sidebar-scroll"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarNavigation(false, true)}
          </aside>
        </div>
      )}

      {/* Contenedor Principal — Separado del Navbar superior y del Footer global */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-5">
        <div className="flex flex-col lg:flex-row items-start gap-6">
          {/* Desktop Left Sidebar Independiente & Colapsable — idéntico comportamiento scroll a OwnerDashboard */}
          <aside
            className={`hidden lg:block shrink-0 z-30 rounded-[28px] bg-white border border-slate-200/85 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.14)] overflow-y-auto overflow-x-hidden transition-[width] duration-200 hdv-owner-sidebar-frame hdv-owner-sidebar-scroll ${
              sidebarCollapsed ? "w-[80px]" : "w-[276px] xl:w-[292px]"
            }`}
          >
            {renderSidebarNavigation(sidebarCollapsed)}
          </aside>

          {/* Área de Trabajo Principal */}
          <main className="flex-1 min-w-0 w-full space-y-6">
            {/* Barra Superior de Contexto (Limpia, sin saturar) */}
            <header className="rounded-2xl bg-white border border-slate-200/85 px-4 sm:px-5 py-3.5 shadow-2xs">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  {/* Botón Drawer Móvil */}
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(true)}
                    className="lg:hidden p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0f172a] shrink-0 cursor-pointer transition-colors"
                    aria-label="Abrir menú de módulos"
                  >
                    <Menu className="w-5 h-5" />
                  </button>

                  {/* Botón Colapsar / Expandir Sidebar en Desktop */}
                  <button
                    type="button"
                    onClick={() => setSidebarCollapsed((prev) => !prev)}
                    className="hidden lg:inline-flex p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-[#0f172a] shrink-0 cursor-pointer transition-colors"
                    title={sidebarCollapsed ? "Expandir menú lateral" : "Colapsar menú lateral"}
                    aria-label={sidebarCollapsed ? "Expandir menú lateral" : "Colapsar menú lateral"}
                  >
                    {sidebarCollapsed ? (
                      <PanelLeftOpen className="w-4 h-4" />
                    ) : (
                      <PanelLeftClose className="w-4 h-4" />
                    )}
                  </button>

                  <div className="min-w-0 text-left">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        Hoteles de Venezuela LLC · {estName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        <Activity className="w-3 h-3 text-emerald-600" />
                        <span>Realtime Sync</span>
                      </span>
                    </div>

                    <h1
                      className="text-xl sm:text-2xl font-bold text-[#0f172a] leading-tight truncate mt-0.5"
                      style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                    >
                      {activeNavMeta.label}
                    </h1>
                  </div>
                </div>

                {/* Acciones rápidas y estado de tasa BCV */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void syncFromBcvOfficial(true)}
                    disabled={syncingBcv}
                    className="px-3 py-2 rounded-xl bg-slate-50 hover:bg-cyan-50 border border-slate-200 hover:border-[#00C8D4] text-[11px] font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer transition-colors tabular-nums"
                    title="Actualizar tasa oficial USD / VES (BCV)"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#00C8D4]" />
                    <span>
                      USD/VES: Bs.{" "}
                      {bcvRate.toLocaleString("es-VE", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </button>

                  <OwnerNotificationsBell
                    ownerUserId={user?.id || null}
                    establishments={agencyNotifEstablishments}
                    activeEstablishmentId={establishment?.id ?? null}
                    activeEstablishmentName={estName}
                    restrictToActiveOnly={true}
                    onNavigateTab={(tab) => {
                      if (tab === "agenda") setActiveSection("agenda");
                      else if (tab === "finanzas") setActiveSection("referidos");
                      else if (tab === "operaciones") setActiveSection("itinerarios");
                      else setActiveSection("resumen");
                    }}
                  />

                  <button
                    type="button"
                    onClick={refresh}
                    disabled={loading}
                    className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 cursor-pointer transition-colors"
                    title="Sincronizar datos de Supabase"
                  >
                    <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-[#00C8D4]" : ""}`} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsQuoteModalOpen(true)}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white font-extrabold text-xs shadow-sm inline-flex items-center gap-1.5 cursor-pointer transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Nueva Cotización</span>
                  </button>

                  {onSwitchToTraditionalDashboard && (
                    <button
                      type="button"
                      onClick={onSwitchToTraditionalDashboard}
                      className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 text-[#9B00CC]" />
                      <span className="hidden sm:inline">Matriz</span>
                    </button>
                  )}
                </div>
              </div>
            </header>

            {/* CONTENIDO DEL MÓDULO ACTIVO */}
            {activeSection === "resumen" && (
              <div className="space-y-6">
                {/* KPIs Reales USD / VES (BCV) */}
                <AgencyKpiHeader kpis={kpis} />

                {/* Panel de Estado Operativo Real + Accesos Directos */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 bg-white border border-slate-200/85 rounded-3xl p-5 sm:p-6 shadow-xs text-left space-y-4">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <div>
                        <h3
                          className="text-base sm:text-lg font-bold text-[#0f172a]"
                          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                        >
                          Estado de Módulos Operativos
                        </h3>
                        <p className="text-xs text-slate-500">
                          Conteos reales sincronizados desde Supabase para {estName}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-black uppercase">
                        0% Comisiones
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => handleSelectSection("paquetes")}
                        className="p-4 rounded-2xl bg-slate-50 hover:bg-cyan-50/70 border border-slate-200/90 hover:border-[#00C8D4] transition-all text-left flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-9 h-9 rounded-xl bg-[#00C8D4] flex items-center justify-center shrink-0">
                            <Package className="w-4 h-4 text-white" />
                          </span>
                          <div className="min-w-0">
                            <span className="text-xs font-black text-[#0f172a] block truncate">
                              Paquetes Activos
                            </span>
                            <span className="text-[11px] text-slate-500 font-semibold">
                              {packages.length === 0
                                ? "Catálogo vacío (0) · Crear primero"
                                : `${packages.length} producto(s) publicado(s)`}
                            </span>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectSection("itinerarios")}
                        className="p-4 rounded-2xl bg-slate-50 hover:bg-purple-50/70 border border-slate-200/90 hover:border-[#9B00CC] transition-all text-left flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-9 h-9 rounded-xl bg-[#9B00CC] flex items-center justify-center shrink-0">
                            <Compass className="w-4 h-4 text-white" />
                          </span>
                          <div className="min-w-0">
                            <span className="text-xs font-black text-[#0f172a] block truncate">
                              Itinerarios & Vouchers
                            </span>
                            <span className="text-[11px] text-slate-500 font-semibold">
                              {quotes.length} cotización(es) · {itineraries.length} hito(s)
                            </span>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectSection("liquidaciones")}
                        className="p-4 rounded-2xl bg-slate-50 hover:bg-amber-50/70 border border-slate-200/90 hover:border-amber-400 transition-all text-left flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-9 h-9 rounded-xl bg-amber-500 flex items-center justify-center shrink-0">
                            <Wallet className="w-4 h-4 text-white" />
                          </span>
                          <div className="min-w-0">
                            <span className="text-xs font-black text-[#0f172a] block truncate">
                              Liquidaciones B2B & Gastos
                            </span>
                            <span className="text-[11px] text-slate-500 font-semibold">
                              {pendingPayablesCount} pend. · {expeditionExpenses.length} gasto(s)
                            </span>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectSection("manifiesto")}
                        className="p-4 rounded-2xl bg-slate-50 hover:bg-pink-50/70 border border-slate-200/90 hover:border-[#FF0096] transition-all text-left flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-9 h-9 rounded-xl bg-[#FF0096] flex items-center justify-center shrink-0">
                            <Users className="w-4 h-4 text-white" />
                          </span>
                          <div className="min-w-0">
                            <span className="text-xs font-black text-[#0f172a] block truncate">
                              Manifiesto de Pasajeros
                            </span>
                            <span className="text-[11px] text-slate-500 font-semibold">
                              {passengers.length} viajero(s) en rooming list
                            </span>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    </div>
                  </div>

                  {/* Tarjeta lateral: Cotizaciones Recientes (datos reales o estado vacío limpio) */}
                  <div className="lg:col-span-5 bg-white border border-slate-200/85 rounded-3xl p-5 sm:p-6 shadow-xs text-left flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                        <h3
                          className="text-base font-bold text-[#0f172a]"
                          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                        >
                          Cotizaciones & Reservas Recientes
                        </h3>
                        <span className="text-[11px] font-black text-[#9B00CC] tabular-nums">
                          {quotes.length}
                        </span>
                      </div>

                      {quotes.length === 0 ? (
                        <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-200 p-6 text-center space-y-2">
                          <div className="w-9 h-9 rounded-xl bg-[#FF0096] flex items-center justify-center mx-auto">
                            <Ticket className="w-4 h-4 text-white" />
                          </div>
                          <p className="text-xs font-extrabold text-[#0f172a]">
                            Sin cotizaciones registradas aún
                          </p>
                          <p className="text-[11px] text-slate-500 leading-relaxed">
                            Crea tu primera cotización o expediente de viaje para activar el embudo
                            comercial y los vouchers QR.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                          {quotes.slice(0, 5).map((q) => (
                            <div
                              key={q.id}
                              className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <span className="font-bold text-[#0f172a] block truncate">
                                  {q.client_name}
                                </span>
                                <span className="text-[10px] text-slate-500 block truncate">
                                  {q.quote_number} · {q.package_title}
                                </span>
                              </div>
                              <span className="font-black text-emerald-700 shrink-0 tabular-nums">
                                ${(q.total_sale_usd || 0).toLocaleString()} USD
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectSection("referidos")}
                      className="w-full px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-extrabold text-xs flex items-center justify-between cursor-pointer transition-colors"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Award className="w-4 h-4 text-emerald-600" />
                        <span>Ver Referidos 0% Comisiones & Membresía</span>
                      </span>
                      <ArrowRight className="w-4 h-4 text-emerald-600" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeSection === "paquetes" && (
              <AgencyPackagingEngine
                packages={packages || []}
                onCreatePackage={createPackage}
              />
            )}

            {activeSection === "itinerarios" && (
              <AgencyItineraryBuilder
                quotes={quotes || []}
                itineraries={itineraries || []}
                onAddItineraryDay={addItineraryDay}
              />
            )}

            {activeSection === "liquidaciones" && (
              <AgencySupplierSettlement
                supplierPayments={supplierPayments || []}
                expeditionExpenses={expeditionExpenses || []}
                onPaySupplier={paySupplier}
                onAddExpeditionExpense={addExpeditionExpense}
                onAddExpense={addExpeditionExpense}
              />
            )}

            {activeSection === "manifiesto" && (
              <AgencyPassengerManifest
                quotes={quotes || []}
                passengers={passengers || []}
                onAddPassenger={addPassenger}
              />
            )}

            {activeSection === "agenda" && (
              <div className="rounded-3xl bg-white border border-slate-200/85 p-4 sm:p-6 shadow-xs">
                <DashboardAgendaCalendar
                  establishmentId={estId}
                  portalTitle="Agenda de Salidas, Itinerarios & Operaciones DMC"
                  themeColor="#9B00CC"
                />
              </div>
            )}

            {activeSection === "referidos" && (
              <AgencyReferralsMembershipPanel
                establishmentId={estId}
                establishmentName={estName}
                establishmentSlug={estSlug}
              />
            )}

            {/* Barra de Acciones Rápidas integrada al flujo principal (sin cubrir sidebar ni footer) */}
            <AgencyQuickActions
              onOpenNewQuoteModal={() => setIsQuoteModalOpen(true)}
              onNavigateItinerary={() => handleSelectSection("itinerarios")}
              onEmitVoucher={() => handleSelectSection("itinerarios")}
              onOpenPaySupplierModal={() => handleSelectSection("liquidaciones")}
            />
          </main>
        </div>
      </div>

      {/* Modal Nueva Cotización */}
      <AgencyNewQuoteModal
        isOpen={isQuoteModalOpen}
        onClose={() => setIsQuoteModalOpen(false)}
        packages={packages}
        onCreateQuote={createQuote}
      />
    </div>
  );
};
