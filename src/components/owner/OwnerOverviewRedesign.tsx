import React, { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Award,
  Building2,
  Calendar,
  CalendarRange,
  CheckCircle2,
  Clock,
  DollarSign,
  Edit3,
  ExternalLink,
  FileText,
  Globe,
  ListFilter,
  MessageSquare,
  Plus,
  ShieldCheck,
  TrendingUp,
  Upload,
  Wrench,
} from "lucide-react";
import type { TenantConfig } from "@/tenants/tenantContext";
import {
  OwnerPerformanceRadar,
  type OwnerRadarAxisMetric,
} from "./OwnerPerformanceRadar";

interface OverviewEstablishment {
  id: number;
  name: string;
  slug: string;
  status: string;
  category_name?: string;
  destination_name?: string;
  rating_avg?: number;
  address?: string;
  phone?: string;
  whatsapp?: string;
  website?: string;
  description?: string;
  has_hdv_seal?: boolean;
  is_circuito_excelencia?: boolean;
}

interface OverviewReservation {
  id: number;
  status: string;
  total_price: number;
  check_in_date: string;
  check_out_date: string;
}

interface OverviewLead {
  id: number;
  created_at?: string;
}

interface OwnerOverviewRedesignProps {
  activeEstablishment: OverviewEstablishment;
  establishmentsCount: number;
  rooms: any[];
  reservations: OverviewReservation[];
  activeReservationsCount: number;
  leads: OverviewLead[];
  occupancyRate: number;
  monthlyRevenue: number;
  adr: number;
  monthlyRevenueData: Array<{ name: string; ingresos: number }>;
  currentTenantConfig: TenantConfig | null;
  onNavigateTab: (tabId: string) => void;
  onNavigateOperationsSubTab: (subTab: "reservas" | "disponibilidad" | "timeline") => void;
}

export function OwnerOverviewRedesign({
  activeEstablishment,
  establishmentsCount,
  rooms,
  reservations,
  activeReservationsCount,
  leads,
  occupancyRate,
  monthlyRevenue,
  adr,
  monthlyRevenueData,
  currentTenantConfig,
  onNavigateTab,
  onNavigateOperationsSubTab,
}: OwnerOverviewRedesignProps) {
  const isSuspendedForDelinquency = activeEstablishment?.status === "suspended_morosidad";
  const isPublished = !isSuspendedForDelinquency && activeEstablishment?.status === "approved";
  const isVerifiedHdvSeal = Boolean(
    activeEstablishment?.has_hdv_seal || activeEstablishment?.is_circuito_excelencia
  );

  // Serie combinada real para gráfico de áreas suaves (Ingresos Directos + Consultas WhatsApp)
  const combinedTrendData = useMemo(() => {
    const now = Date.now();
    const weekBuckets = [0, 0, 0, 0];
    for (const lead of leads || []) {
      if (!lead?.created_at) {
        weekBuckets[3] += 1;
        continue;
      }
      const ts = new Date(lead.created_at).getTime();
      if (isNaN(ts)) {
        weekBuckets[3] += 1;
        continue;
      }
      const daysAgo = Math.max(0, Math.floor((now - ts) / (1000 * 60 * 60 * 24)));
      if (daysAgo <= 7) weekBuckets[3] += 1;
      else if (daysAgo <= 14) weekBuckets[2] += 1;
      else if (daysAgo <= 21) weekBuckets[1] += 1;
      else weekBuckets[0] += 1;
    }

    return monthlyRevenueData.map((item, idx) => ({
      name: item.name,
      ingresos: item.ingresos,
      leads: weekBuckets[idx] || 0,
    }));
  }, [monthlyRevenueData, leads]);

  const hasChartActivity = monthlyRevenue > 0 || (leads?.length || 0) > 0;

  // Cálculo estricto con datos reales de los 6 ejes del Radar del Propietario
  const radarMetrics: OwnerRadarAxisMetric[] = useMemo(() => {
    const roomsCount = Array.isArray(rooms) ? rooms.length : 0;
    const roomsWithPrice = Array.isArray(rooms)
      ? rooms.filter((r) => Number(r?.price_per_night || r?.price || 0) > 0).length
      : 0;
    const totalReservations = Array.isArray(reservations) ? reservations.length : 0;
    const leadsCount = Array.isArray(leads) ? leads.length : 0;
    const hasWhatsapp = Boolean(
      (activeEstablishment?.whatsapp || activeEstablishment?.phone || "").trim()
    );
    const hasDesc = Boolean((activeEstablishment?.description || "").trim().length >= 20);
    const hasAddress = Boolean(
      (activeEstablishment?.address || activeEstablishment?.destination_name || "").trim()
    );
    const hasWebsiteOrDomain = Boolean(
      (activeEstablishment?.website || currentTenantConfig?.domain || "").trim()
    );
    const hasCmsEnabled = Boolean(currentTenantConfig && currentTenantConfig.modules?.cms !== false);

    // 1. Visibilidad HDV
    let visibilidad = 0;
    if (isPublished) visibilidad += 55;
    if (activeEstablishment?.destination_name) visibilidad += 15;
    if (activeEstablishment?.category_name) visibilidad += 15;
    if ((activeEstablishment?.rating_avg || 0) >= 4.5) visibilidad += 15;
    else if ((activeEstablishment?.rating_avg || 0) > 0) visibilidad += 8;

    // 2. Leads / WhatsApp
    let leadsScore = 0;
    if (hasWhatsapp) leadsScore += 45;
    leadsScore += Math.min(55, leadsCount * 11);

    // 3. Inventario & Tarifas
    let inventarioScore = 0;
    if (roomsCount > 0) {
      inventarioScore = Math.min(65, roomsCount * 20) + Math.min(35, roomsWithPrice * 12);
    }

    // 4. Agenda / Reservas
    let agendaScore = 0;
    if (currentTenantConfig?.modules?.reservas !== false) agendaScore += 30;
    agendaScore += Math.min(40, totalReservations * 10);
    agendaScore += Math.min(30, activeReservationsCount * 15);

    // 5. Web Standalone / CMS
    let webCmsScore = 0;
    if (hasCmsEnabled) webCmsScore += 50;
    if (hasWebsiteOrDomain) webCmsScore += 30;
    if (currentTenantConfig?.branding?.banner_url || currentTenantConfig?.branding?.logo_url) {
      webCmsScore += 20;
    }

    // 6. Ficha & Contenido
    let contenidoScore = 0;
    if (hasDesc) contenidoScore += 30;
    if (hasAddress) contenidoScore += 20;
    if (hasWhatsapp) contenidoScore += 20;
    if (isVerifiedHdvSeal) contenidoScore += 30;

    return [
      {
        id: "visibilidad",
        label: "Visibilidad HDV",
        shortLabel: "Visibilidad",
        score: Math.min(100, visibilidad),
        detail: isPublished
          ? `Ficha publicada en catálogo (${activeEstablishment?.destination_name || "Venezuela"})`
          : "Pendiente de publicación pública en el portal",
        targetTab: "portafolio",
        actionLabel: "Revisar Portafolio",
        accentColor: "#00C8D4",
      },
      {
        id: "leads",
        label: "Leads / WhatsApp",
        shortLabel: "Leads WA",
        score: Math.min(100, leadsScore),
        detail:
          leadsCount > 0
            ? `${leadsCount} consulta${leadsCount === 1 ? "" : "s"} directa${leadsCount === 1 ? "" : "s"} (0% comisiones)`
            : hasWhatsapp
              ? "WhatsApp directo activo · 0 consultas aún"
              : "Falta configurar WhatsApp directo",
        targetTab: "crm_whatsapp",
        actionLabel: "Abrir CRM WhatsApp",
        accentColor: "#FF0096",
      },
      {
        id: "inventario",
        label: "Inventario & Tarifas",
        shortLabel: "Inventario",
        score: Math.min(100, inventarioScore),
        detail:
          roomsCount > 0
            ? `${roomsCount} unidad${roomsCount === 1 ? "" : "es"} registrada${roomsCount === 1 ? "" : "s"} (${roomsWithPrice} con tarifa)`
            : "0 habitaciones o unidades cargadas todavía",
        targetTab: "inventario",
        actionLabel: "Gestionar Inventario",
        accentColor: "#9B00CC",
      },
      {
        id: "agenda",
        label: "Agenda / Reservas",
        shortLabel: "Reservas",
        score: Math.min(100, agendaScore),
        detail:
          activeReservationsCount > 0
            ? `${activeReservationsCount} confirmada${activeReservationsCount === 1 ? "" : "s"} · ${totalReservations} totales`
            : `${totalReservations} solicitud${totalReservations === 1 ? "" : "es"} registrada${totalReservations === 1 ? "" : "s"}`,
        targetTab: "agenda",
        actionLabel: "Abrir Agenda",
        accentColor: "#00C8D4",
      },
      {
        id: "web_cms",
        label: "Web Standalone / CMS",
        shortLabel: "Web / CMS",
        score: Math.min(100, webCmsScore),
        detail: currentTenantConfig?.domain
          ? `Dominio conectado: ${currentTenantConfig.domain}`
          : hasCmsEnabled
            ? "Creador Web CMS disponible para personalizar"
            : "Sin web standalone configurada",
        targetTab: "webapp_cms",
        actionLabel: "Ir al Creador Web",
        accentColor: "#9B00CC",
      },
      {
        id: "contenido",
        label: "Ficha & Contenido",
        shortLabel: "Contenido",
        score: Math.min(100, contenidoScore),
        detail: isVerifiedHdvSeal
          ? "Sello HDV verificado y datos esenciales completos"
          : "Ficha operativa · Sello HDV en proceso o pendiente",
        targetTab: "portafolio",
        actionLabel: "Completar Ficha",
        accentColor: "#FF0096",
      },
    ];
  }, [
    activeEstablishment,
    rooms,
    reservations,
    activeReservationsCount,
    leads,
    currentTenantConfig,
    isPublished,
    isVerifiedHdvSeal,
  ]);

  // Porcentaje real para la tarjeta de anillo (estilo "50%" de dashboard-copia.png)
  const readinessPercent = useMemo(() => {
    if (radarMetrics.length === 0) return 0;
    return Math.round(
      radarMetrics.reduce((acc, item) => acc + item.score, 0) / radarMetrics.length
    );
  }, [radarMetrics]);

  const ringRadius = 54;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset =
    ringCircumference - (Math.min(100, Math.max(0, readinessPercent)) / 100) * ringCircumference;

  const pendingReservationsCount = useMemo(
    () => (reservations || []).filter((r) => r.status !== "confirmed" && r.status !== "cancelled").length,
    [reservations]
  );

  return (
    <div className="space-y-6 text-left">
      {/* Título de sección estilo limpio Light Mode */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="text-[11px] font-black uppercase tracking-widest text-[#00C8D4] block">
            Resumen General · Modelo 0% Comisiones
          </span>
          <h2
            className="text-2xl sm:text-3xl font-black text-[#5b697d] tracking-tight mt-0.5"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            {activeEstablishment?.name || "Mi Establecimiento"}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-[11px] font-bold text-slate-600 shadow-2xs">
            <Building2 className="w-3.5 h-3.5 text-[#9B00CC]" />
            <span>
              {establishmentsCount} negocio{establishmentsCount === 1 ? "" : "s"} en portafolio
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cyan-50 border border-[#00C8D4]/30 text-[11px] font-black text-[#008f99]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#00C8D4]" />
            <span>Trato Directo · 0% Comisiones</span>
          </span>
        </div>
      </div>

      {/* FILA 1: 4 TARJETAS DE MÉTRICAS CON DEGRADADOS VIBRANTES (estilo dashboard-copia.png en paleta HDV) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: Ocupación Actual */}
        <div
          className="rounded-3xl p-5 text-white shadow-[0_16px_34px_-14px_rgba(155,0,204,0.45)] relative overflow-hidden transition-transform hover:-translate-y-0.5"
          style={{ background: "linear-gradient(135deg, #9B00CC 0%, #6D28D9 100%)" }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-3xl font-black tracking-tight tabular-nums leading-none">
                {occupancyRate}%
              </p>
              <p className="text-[11px] font-bold uppercase tracking-wider text-white/85 mt-1.5">
                Ocupación Actual
              </p>
            </div>
          </div>
          <div className="mt-3.5 pt-2.5 border-t border-white/15 flex items-center justify-between text-[11px] font-semibold text-white/85">
            <span>Unidades activas: {rooms.length}</span>
            <span className="tabular-nums font-black">Hoy</span>
          </div>
        </div>

        {/* KPI 2: Ingresos Directos */}
        <div
          className="rounded-3xl p-5 text-white shadow-[0_16px_34px_-14px_rgba(0,200,212,0.45)] relative overflow-hidden transition-transform hover:-translate-y-0.5"
          style={{ background: "linear-gradient(135deg, #00C8D4 0%, #0EA5E9 100%)" }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <DollarSign className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-3xl font-black tracking-tight tabular-nums leading-none">
                ${monthlyRevenue.toLocaleString("es-VE")}
              </p>
              <p className="text-[11px] font-bold uppercase tracking-wider text-white/90 mt-1.5">
                Ingresos Directos
              </p>
            </div>
          </div>
          <div className="mt-3.5 pt-2.5 border-t border-white/15 flex items-center justify-between text-[11px] font-semibold text-white/90">
            <span>Comisión HDV: $0</span>
            <span className="font-black">100% para ti</span>
          </div>
        </div>

        {/* KPI 3: Reservas Confirmadas */}
        <div
          className="rounded-3xl p-5 text-white shadow-[0_16px_34px_-14px_rgba(255,0,150,0.45)] relative overflow-hidden transition-transform hover:-translate-y-0.5"
          style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Calendar className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-3xl font-black tracking-tight tabular-nums leading-none">
                {activeReservationsCount}
              </p>
              <p className="text-[11px] font-bold uppercase tracking-wider text-white/90 mt-1.5">
                Reservas Confirmadas
              </p>
            </div>
          </div>
          <div className="mt-3.5 pt-2.5 border-t border-white/15 flex items-center justify-between text-[11px] font-semibold text-white/90">
            <span>Pendientes por aprobar</span>
            <span className="tabular-nums font-black">{pendingReservationsCount}</span>
          </div>
        </div>

        {/* KPI 4: Tarifa Promedio (ADR) */}
        <div
          className="rounded-3xl p-5 text-white shadow-[0_16px_34px_-14px_rgba(99,102,241,0.45)] relative overflow-hidden transition-transform hover:-translate-y-0.5"
          style={{ background: "linear-gradient(135deg, #00C8D4 0%, #6366F1 55%, #9B00CC 100%)" }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Award className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-3xl font-black tracking-tight tabular-nums leading-none">
                ${adr.toLocaleString("es-VE")}
              </p>
              <p className="text-[11px] font-bold uppercase tracking-wider text-white/90 mt-1.5">
                Tarifa Promedio (ADR)
              </p>
            </div>
          </div>
          <div className="mt-3.5 pt-2.5 border-t border-white/15 flex items-center justify-between text-[11px] font-semibold text-white/90">
            <span>Leads WhatsApp</span>
            <span className="tabular-nums font-black">{leads.length}</span>
          </div>
        </div>
      </div>

      {/* FILA 2: ANILLO DE RENDIMIENTO + ESTADO PUBLICADO/VERIFICADO (IZQ) & SPLINE AREA CHART (DER) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Tarjeta de Anillo + Estado Separado: Publicado vs. Verificado / Sello HDV */}
        <div className="lg:col-span-4 bg-white border border-slate-200/80 rounded-3xl p-6 shadow-[0_14px_38px_-16px_rgba(15,23,42,0.08)] flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
                Ficha & Rendimiento
              </span>
              <h3 className="text-base font-black text-[#5b697d] mt-0.5">
                Salud del Establecimiento
              </h3>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[10px] font-black uppercase">
              {activeEstablishment?.category_name || "Establecimiento"}
            </span>
          </div>

          {/* Anillo de porcentaje estilo dashboard-copia.png */}
          <div className="flex flex-col items-center justify-center py-2">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="w-36 h-36 -rotate-90" viewBox="0 0 132 132">
                <defs>
                  <linearGradient id="hdvRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#00C8D4" />
                    <stop offset="55%" stopColor="#9B00CC" />
                    <stop offset="100%" stopColor="#FF0096" />
                  </linearGradient>
                </defs>
                <circle
                  cx="66"
                  cy="66"
                  r={ringRadius}
                  fill="#F8FAFC"
                  stroke="#E2E8F0"
                  strokeWidth="12"
                />
                <circle
                  cx="66"
                  cy="66"
                  r={ringRadius}
                  fill="none"
                  stroke="url(#hdvRingGrad)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringDashOffset}
                  style={{ transition: "stroke-dashoffset 0.9s cubic-bezier(0.22, 1, 0.36, 1)" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-3xl font-black text-[#5b697d] tabular-nums leading-none">
                  {readinessPercent}%
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-1">
                  Nivel Operativo
                </span>
              </div>
            </div>
          </div>

          {/* Estados CLARAMENTE SEPARADOS: Publicado vs Verificado / Sello HDV */}
          <div className="space-y-2">
            <div
              className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                isSuspendedForDelinquency
                  ? "bg-rose-50/80 border-rose-200"
                  : isPublished
                    ? "bg-emerald-50/70 border-emerald-200"
                    : "bg-amber-50/70 border-amber-200"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: isSuspendedForDelinquency
                      ? "#E11D48"
                      : isPublished
                        ? "#10B981"
                        : "#F59E0B",
                  }}
                >
                  {isPublished ? (
                    <CheckCircle2 className="w-4 h-4 text-white" />
                  ) : (
                    <Clock className="w-4 h-4 text-white" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    Estado de Publicación
                  </p>
                  <p className="text-xs font-black text-[#5b697d]">
                    {isSuspendedForDelinquency
                      ? "Fuera del Aire · Morosidad"
                      : isPublished
                        ? "Publicado · Visible al Cliente"
                        : "Pendiente de Publicación"}
                  </p>
                </div>
              </div>
            </div>

            <div
              className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                isVerifiedHdvSeal
                  ? "bg-pink-50/70 border-[#FF0096]/30"
                  : "bg-slate-50 border-slate-200"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: isVerifiedHdvSeal ? "#FF0096" : "#94A3B8" }}
                >
                  <ShieldCheck className="w-4 h-4 text-white" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    Verificación / Sello HDV
                  </p>
                  <p className="text-xs font-black text-[#5b697d]">
                    {isVerifiedHdvSeal ? "Verificado con Sello HDV" : "Sin Sello HDV Activo"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Enlaces directos a Ficha Pública, Web Standalone y CMS */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
            <a
              href={`/establecimiento/${currentTenantConfig?.slug || activeEstablishment?.slug || ""}`}
              target="_blank"
              rel="noreferrer"
              className="flex-1 min-w-[125px] px-3 py-2.5 rounded-xl bg-[#00C8D4] hover:bg-[#00b2bd] text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm transition-all"
            >
              <ExternalLink className="w-3.5 h-3.5 text-white" />
              <span>Ver Ficha / Web</span>
            </a>
            {currentTenantConfig?.modules?.cms !== false && (
              <button
                type="button"
                onClick={() => onNavigateTab("webapp_cms")}
                className="flex-1 min-w-[125px] px-3 py-2.5 rounded-xl text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm hover:opacity-95 transition-all cursor-pointer"
                style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
              >
                <Edit3 className="w-3.5 h-3.5 text-white" />
                <span>Editar CMS</span>
              </button>
            )}
          </div>
        </div>

        {/* Gráfico de Áreas Suaves (Spline Area Chart estilo dashboard-copia.png) */}
        <div className="lg:col-span-8 bg-white border border-slate-200/80 rounded-3xl p-6 shadow-[0_14px_38px_-16px_rgba(15,23,42,0.08)] flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#9B00CC] block">
                Reportes de Actividad Real
              </span>
              <h3 className="text-base sm:text-lg font-black text-[#5b697d] mt-0.5">
                Tendencia de Ingresos Directos y Consultas WhatsApp
              </h3>
            </div>

            <div className="flex items-center gap-4 text-[11px] font-bold text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#00C8D4]" />
                <span>Ingresos Directos ($)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#9B00CC]" />
                <span>Leads WhatsApp</span>
              </span>
            </div>
          </div>

          {!hasChartActivity ? (
            <div className="flex-1 min-h-[260px] rounded-2xl bg-slate-50/80 border border-dashed border-slate-200 p-6 flex flex-col items-center justify-center text-center gap-3">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm"
                style={{ background: "linear-gradient(135deg, #00C8D4 0%, #9B00CC 100%)" }}
              >
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div className="space-y-1 max-w-md">
                <p className="text-sm font-black text-[#5b697d]">
                  Aún no se registran ingresos ni consultas en este período
                </p>
                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  Las gráficas reflejan únicamente movimientos reales de tu negocio ($0 y 0 leads). Completa tus habitaciones y tarifas o revisa tu canal de WhatsApp para empezar a recibir reservas directas sin comisiones.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigateTab("inventario")}
                  className="px-4 py-2 rounded-xl bg-[#00C8D4] hover:bg-[#00b2bd] text-white text-xs font-black cursor-pointer transition-all shadow-xs"
                >
                  Cargar Habitaciones y Tarifas
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab("crm_whatsapp")}
                  className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold cursor-pointer transition-all"
                >
                  Abrir CRM WhatsApp
                </button>
              </div>
            </div>
          ) : (
            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={combinedTrendData}
                  margin={{ top: 14, right: 12, left: -12, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="hdvSplineCyan" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00C8D4" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#00C8D4" stopOpacity={0.03} />
                    </linearGradient>
                    <linearGradient id="hdvSplinePurple" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#9B00CC" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#FF0096" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="name"
                    stroke="#94A3B8"
                    fontSize={11}
                    fontWeight={700}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#94A3B8"
                    fontSize={11}
                    fontWeight={700}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#E2E8F0",
                      borderRadius: "14px",
                      color: "#5b697d",
                      fontSize: "12px",
                      fontWeight: 700,
                      boxShadow: "0 12px 30px rgba(15,23,42,0.12)",
                    }}
                    labelStyle={{ color: "#008f99", marginBottom: "4px" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="ingresos"
                    name="Ingresos Directos ($)"
                    stroke="#00C8D4"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#hdvSplineCyan)"
                    activeDot={{ r: 6, fill: "#00C8D4", stroke: "#FFFFFF", strokeWidth: 2 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="leads"
                    name="Consultas WhatsApp"
                    stroke="#9B00CC"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#hdvSplinePurple)"
                    activeDot={{ r: 6, fill: "#FF0096", stroke: "#FFFFFF", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Barra inferior compacta con enlaces Web Standalone si el nodo SaaS está activo */}
          {currentTenantConfig && (
            <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-xl bg-[#00C8D4] flex items-center justify-center shrink-0 shadow-xs">
                  <Globe className="w-3.5 h-3.5 text-white" />
                </span>
                <div className="min-w-0">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                    Web Standalone Activa
                  </span>
                  <a
                    href={`https://${currentTenantConfig.domain}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono font-bold text-[#9B00CC] hover:text-[#FF0096] hover:underline truncate block"
                  >
                    https://{currentTenantConfig.domain}
                  </a>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-cyan-50 text-[#008f99] border border-[#00C8D4]/30 text-[10px] font-black uppercase">
                Nodo #{currentTenantConfig.establishment_id}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* FILA 3: RADAR ANIMADO ORIENTADO AL PROPIETARIO + ACCESOS RÁPIDOS OPERATIVOS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8">
          <OwnerPerformanceRadar
            establishmentKey={activeEstablishment?.id || activeEstablishment?.slug || "default"}
            establishmentName={activeEstablishment?.name || "Mi Establecimiento"}
            metrics={radarMetrics}
            onNavigateTab={onNavigateTab}
          />
        </div>

        {/* Columna derecha: Accesos Rápidos + Resumen Operativo Real */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-[0_14px_38px_-16px_rgba(15,23,42,0.08)] flex-1 flex flex-col justify-between gap-5">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#FF0096] block">
                Atajos del Propietario
              </span>
              <h3 className="text-base font-black text-[#5b697d] mt-0.5">
                Acciones Rápidas
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  label: "Nueva Reserva",
                  onClick: () => {
                    onNavigateTab("operaciones");
                    onNavigateOperationsSubTab("reservas");
                  },
                  icon: Plus,
                  bg: "#FF0096",
                },
                {
                  label: "Calendario y Bloqueos",
                  onClick: () => {
                    onNavigateTab("operaciones");
                    onNavigateOperationsSubTab("disponibilidad");
                  },
                  icon: CalendarRange,
                  bg: "#00C8D4",
                },
                {
                  label: "Habitaciones y Tarifas",
                  onClick: () => onNavigateTab("inventario"),
                  icon: Upload,
                  bg: "#9B00CC",
                },
                {
                  label: "CRM WhatsApp",
                  onClick: () => onNavigateTab("crm_whatsapp"),
                  icon: MessageSquare,
                  bg: "#10B981",
                },
                {
                  label: "Finanzas y Pagos",
                  onClick: () => onNavigateTab("finanzas"),
                  icon: FileText,
                  bg: "#9B00CC",
                },
                {
                  label: "Soporte 24/7",
                  onClick: () => onNavigateTab("soporte"),
                  icon: Wrench,
                  bg: "#00C8D4",
                },
              ].map((act) => (
                <button
                  key={act.label}
                  type="button"
                  onClick={act.onClick}
                  className="p-3.5 bg-slate-50/80 hover:bg-white border border-slate-200/80 hover:border-[#00C8D4] rounded-2xl shadow-2xs hover:shadow-sm transition-all flex flex-col items-start gap-2.5 cursor-pointer text-left"
                >
                  <div
                    className="w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0 shadow-xs"
                    style={{ backgroundColor: act.bg }}
                  >
                    <act.icon className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-xs font-extrabold text-[#5b697d] leading-snug">
                    {act.label}
                  </span>
                </button>
              ))}
            </div>

            {/* Tarjeta informativa real sin alertas fabricadas — Superficie Clara HDV */}
            <div className="rounded-2xl p-4 bg-[#F8FAFC] border border-slate-200/90 text-[#5b697d] space-y-1.5 shadow-2xs">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-[#00C8D4] flex items-center justify-center shrink-0 shadow-2xs">
                  <ListFilter className="w-3.5 h-3.5 text-white" />
                </span>
                <span className="text-xs font-black tracking-wide text-[#5b697d]">
                  Resumen Real de Operación
                </span>
              </div>
              <p className="text-[11px] text-[#5b697d] leading-relaxed font-medium">
                Unidades activas: <strong className="text-[#5b697d] font-black tabular-nums">{rooms.length}</strong> · Reservas totales:{" "}
                <strong className="text-[#5b697d] font-black tabular-nums">{reservations.length}</strong> · Leads WhatsApp:{" "}
                <strong className="text-[#5b697d] font-black tabular-nums">{leads.length}</strong>. Toda gestión es directa sin comisiones por intermediación.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
