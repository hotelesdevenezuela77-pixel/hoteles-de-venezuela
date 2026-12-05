import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/auth";
import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  fetchConsolidatedCapturedLeads,
  exportCapturedLeadsToCsv,
  type CapturedLeadRecord,
  type LeadOriginCategory
} from "@/lib/capturedLeadsStore";
import {
  MessageCircle,
  Search,
  Download,
  RefreshCw,
  Building2,
  Smartphone,
  Monitor,
  Globe,
  Phone,
  Clock,
  Filter,
  ExternalLink,
  Copy,
  Check,
  ShieldCheck,
  Users,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X
} from "lucide-react";

const PAGE_SIZE = 25;

function formatExactDateTime(iso: string): { date: string; time: string } {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) {
    return { date: "—", time: "" };
  }
  return {
    date: dt.toLocaleDateString("es-VE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    }),
    time: dt.toLocaleTimeString("es-VE", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    })
  };
}

function OriginBadge({ category, label }: { category: LeadOriginCategory; label: string }) {
  if (category === "b2b_comercial") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#FF0096]/12 text-[#c40072] border border-[#FF0096]/30 whitespace-nowrap">
        {label}
      </span>
    );
  }
  if (category === "catalogo") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#00C8D4]/12 text-[#007d85] border border-[#00C8D4]/30 whitespace-nowrap">
        {label}
      </span>
    );
  }
  if (category === "detalle_ficha") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#9B00CC]/10 text-[#7a00a1] border border-[#9B00CC]/25 whitespace-nowrap">
      {label}
    </span>
  );
}

export function AdminLeadsCapturados() {
  const { user, profile, loading: authLoading } = useAuth();
  const [, nav] = useLocation();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedOrigin, setSelectedOrigin] = useState<"todos" | LeadOriginCategory>("todos");
  const [selectedEstablishment, setSelectedEstablishment] = useState<string>("todos");
  const [currentPage, setCurrentPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (
      !authLoading &&
      (!user ||
        (profile?.role !== "admin" &&
          user?.email?.toLowerCase() !== "hotelesdevenezuela77@gmail.com"))
    ) {
      nav("/hdv-acceso-llc2027");
    }
  }, [user, profile, authLoading, nav]);

  const {
    data: leads = [],
    isLoading,
    isFetching,
    refetch
  } = useQuery<CapturedLeadRecord[]>({
    queryKey: ["admin-leads-capturados-consolidated"],
    queryFn: fetchConsolidatedCapturedLeads,
    staleTime: 30_000
  });

  // Opciones únicas de establecimientos / canal para el filtro desplegable
  const establishmentOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const l of leads) {
      const key = l.isGeneralChat ? "__chat_general__" : l.establishmentSlug || l.establishmentName;
      const label = l.isGeneralChat ? "Chat General" : l.establishmentName;
      if (key && !map.has(key)) {
        map.set(key, label);
      }
    }
    return Array.from(map.entries()).sort((a, b) => {
      if (a[0] === "__chat_general__") return -1;
      if (b[0] === "__chat_general__") return 1;
      return a[1].localeCompare(b[1], "es");
    });
  }, [leads]);

  // Filtrado en tiempo real por buscador (Nombre / Teléfono / IP / Establecimiento), origen y establecimiento
  const filteredLeads = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, "");

    return leads.filter((lead) => {
      if (selectedOrigin !== "todos" && lead.originCategory !== selectedOrigin) {
        return false;
      }

      if (selectedEstablishment !== "todos") {
        const estKey = lead.isGeneralChat
          ? "__chat_general__"
          : lead.establishmentSlug || lead.establishmentName;
        if (estKey !== selectedEstablishment) {
          return false;
        }
      }

      if (q) {
        const matchesText =
          lead.name.toLowerCase().includes(q) ||
          lead.phone.toLowerCase().includes(q) ||
          lead.ipAddress.toLowerCase().includes(q) ||
          lead.establishmentName.toLowerCase().includes(q) ||
          lead.establishmentSlug.toLowerCase().includes(q) ||
          lead.originLabel.toLowerCase().includes(q);
        const matchesDigits =
          qDigits.length >= 3 && lead.phone.replace(/\D/g, "").includes(qDigits);
        if (!matchesText && !matchesDigits) {
          return false;
        }
      }

      return true;
    });
  }, [leads, searchTerm, selectedOrigin, selectedEstablishment]);

  // Resetear página cuando cambian filtros
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedOrigin, selectedEstablishment]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE));
  const paginatedLeads = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredLeads.slice(start, start + PAGE_SIZE);
  }, [filteredLeads, currentPage]);

  // KPIs consolidados
  const stats = useMemo(() => {
    const total = leads.length;
    const estCatalogo = leads.filter((l) => l.originCategory === "catalogo").length;
    const estDetalle = leads.filter((l) => l.originCategory === "detalle_ficha").length;
    const chatGeneral = leads.filter((l) => l.originCategory === "chat_general").length;
    const b2bComercial = leads.filter((l) => l.originCategory === "b2b_comercial").length;
    const withIp = leads.filter(
      (l) => l.ipAddress && l.ipAddress !== "No registrada" && l.ipAddress !== "—"
    ).length;
    return {
      total,
      establecimientos: estCatalogo + estDetalle,
      estCatalogo,
      estDetalle,
      chatGeneral,
      b2bComercial,
      withIp
    };
  }, [leads]);

  const hasActiveFilters =
    Boolean(searchTerm.trim()) || selectedOrigin !== "todos" || selectedEstablishment !== "todos";

  const handleCopyPhone = (lead: CapturedLeadRecord) => {
    if (!lead.phone || lead.phone === "—") return;
    navigator.clipboard?.writeText(lead.phone).then(() => {
      setCopiedId(lead.id);
      setTimeout(() => setCopiedId((prev) => (prev === lead.id ? null : prev)), 1500);
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-10 h-10 text-[#FF0096] animate-spin" />
        <p className="text-slate-600 text-xs font-bold">Verificando credenciales de acceso...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 pb-20 font-sans">
      {/* Cabecera Corporativa (Sin negro puro: gradiente #0e011f a #1a0533) */}
      <div
        className="relative overflow-hidden py-8"
        style={{ background: "linear-gradient(135deg, #0e011f 0%, #1a0533 100%)" }}
      >
        <div
          className="absolute -top-10 right-0 w-72 h-72 rounded-full blur-3xl opacity-15 pointer-events-none"
          style={{ background: "#00C8D4" }}
        />
        <div
          className="absolute bottom-0 left-1/3 w-64 h-64 rounded-full blur-3xl opacity-10 pointer-events-none"
          style={{ background: "#FF0096" }}
        />

        <div className="max-w-7xl mx-auto px-6 relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#00C8D4] flex items-center justify-center shadow-lg shrink-0">
              <MessageCircle className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-[0.22em] text-[#00C8D4] block">
                Módulo Dedicado de Consulta Rápida
              </span>
              <h1
                className="text-2xl md:text-3xl font-bold text-white tracking-tight"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                Leads Capturados
              </h1>
              <p className="text-white/70 text-xs font-medium mt-0.5">
                Consolidado sin duplicados de contactos directos de establecimientos por WhatsApp y del chat general.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold transition-all cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#00C8D4] ${isFetching ? "animate-spin" : ""}`} />
              <span>{isFetching ? "Actualizando..." : "Actualizar"}</span>
            </button>

            <button
              type="button"
              onClick={() => exportCapturedLeadsToCsv(filteredLeads)}
              disabled={filteredLeads.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF0096] hover:bg-[#e00083] text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-[#FF0096]/25 transition-all cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-white" />
              <span>Exportar CSV ({filteredLeads.length})</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-7 space-y-6">
        {/* Tarjetas KPI con Iconos SVG Calados en Blanco dentro de Cajas Sólidas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Total Leads Limpios
              </p>
              <p className="text-2xl font-black text-slate-900 mt-1">{stats.total}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">
                Consolidados sin duplicados
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#00C8D4] flex items-center justify-center shrink-0 shadow-xs">
              <Users className="w-5 h-5 text-white" />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                WhatsApp Establecimientos
              </p>
              <p className="text-2xl font-black text-slate-900 mt-1">{stats.establecimientos}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">
                {stats.estCatalogo} catálogo · {stats.estDetalle} detalle
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center shrink-0 shadow-xs">
              <Building2 className="w-5 h-5 text-white" />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Chat General HDV
              </p>
              <p className="text-2xl font-black text-slate-900 mt-1">{stats.chatGeneral}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">
                Widget WhatsApp y Web Chat IA
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#9B00CC] flex items-center justify-center shrink-0 shadow-xs">
              <MessageCircle className="w-5 h-5 text-white" />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Con IP Trazable
              </p>
              <p className="text-2xl font-black text-slate-900 mt-1">{stats.withIp}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">
                {stats.total > 0 ? `${Math.round((stats.withIp / stats.total) * 100)}% del total` : "Sin registros"}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#FF0096] flex items-center justify-center shrink-0 shadow-xs">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
          </div>
        </div>

        {/* Barra de Búsqueda y Filtros */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 md:p-5 shadow-2xs space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            {/* Buscador por Nombre / Teléfono / IP / Establecimiento */}
            <div className="lg:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nombre, teléfono, IP o establecimiento..."
                className="w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30 focus:border-[#00C8D4]"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="absolute right-2.5 top-2.5 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filtro por Establecimiento / Canal */}
            <div className="lg:col-span-4 relative">
              <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
              <select
                value={selectedEstablishment}
                onChange={(e) => setSelectedEstablishment(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30 focus:border-[#00C8D4] cursor-pointer"
              >
                <option value="todos">Todos los establecimientos y canales</option>
                {establishmentOptions.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {/* Filtro rápido por Origen del clic */}
            <div className="lg:col-span-3 relative">
              <Filter className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
              <select
                value={selectedOrigin}
                onChange={(e) => setSelectedOrigin(e.target.value as "todos" | LeadOriginCategory)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30 focus:border-[#00C8D4] cursor-pointer"
              >
                <option value="todos">Todos los orígenes</option>
                <option value="catalogo">Catálogo</option>
                <option value="detalle_ficha">Detalle de Ficha</option>
                <option value="chat_general">Chat General</option>
                <option value="b2b_comercial">Planes B2B / Empresas</option>
              </select>
            </div>
          </div>

          {/* Pills rápidas de Origen + Limpiar Filtros */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "todos", label: "Todos", count: stats.total },
                  { id: "catalogo", label: "Catálogo", count: stats.estCatalogo },
                  { id: "detalle_ficha", label: "Detalle de Ficha", count: stats.estDetalle },
                  { id: "chat_general", label: "Chat General", count: stats.chatGeneral },
                  { id: "b2b_comercial", label: "Planes B2B", count: stats.b2bComercial }
                ] as const
              ).map((pill) => {
                const active = selectedOrigin === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setSelectedOrigin(pill.id)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      active
                        ? "bg-[#0e011f] text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <span>{pill.label}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                        active ? "bg-[#00C8D4] text-[#0e011f]" : "bg-white text-slate-500"
                      }`}
                    >
                      {pill.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setSelectedOrigin("todos");
                  setSelectedEstablishment("todos");
                }}
                className="text-[11px] font-extrabold text-[#FF0096] hover:underline cursor-pointer flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                <span>Limpiar filtros</span>
              </button>
            )}
          </div>
        </div>

        {/* Tabla Limpia de Leads Consolidados */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-black text-slate-900">
                Historial Consolidado de Leads
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#00C8D4]/15 text-[#007d85]">
                {filteredLeads.length} {filteredLeads.length === 1 ? "registro" : "registros"}
              </span>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">
              Ordenado del más reciente al más antiguo
            </span>
          </div>

          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
              <Loader2 className="w-8 h-8 text-[#00C8D4] animate-spin" />
              <p className="text-xs font-bold">Consolidando leads desde base de datos y analíticas...</p>
            </div>
          ) : paginatedLeads.length === 0 ? (
            <div className="py-16 px-6 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto">
                <MessageCircle className="w-6 h-6 text-slate-400" />
              </div>
              <p className="text-sm font-bold text-slate-700">
                No se encontraron leads con los criterios seleccionados
              </p>
              <p className="text-xs text-slate-400">
                Prueba ajustando el buscador o limpia los filtros para ver todos los leads capturados.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-xs min-w-[1020px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500 text-left">
                      <th className="px-4 py-3">Nombre</th>
                      <th className="px-4 py-3">Teléfono</th>
                      <th className="px-4 py-3">Establecimiento / Canal</th>
                      <th className="px-4 py-3">Origen del Clic</th>
                      <th className="px-4 py-3">IP</th>
                      <th className="px-4 py-3">Dispositivo</th>
                      <th className="px-4 py-3 text-right">Fecha / Hora Exacta</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedLeads.map((lead) => {
                      const dt = formatExactDateTime(lead.createdAt);
                      const digits = lead.phone.replace(/\D/g, "");
                      return (
                        <tr
                          key={lead.id}
                          className="hover:bg-slate-50/80 transition-colors text-slate-700"
                        >
                          {/* Nombre */}
                          <td className="px-4 py-3.5">
                            <div className="font-extrabold text-slate-900">{lead.name}</div>
                            {lead.visitorType && (
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                {lead.visitorType}
                              </span>
                            )}
                          </td>

                          {/* Teléfono */}
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                                <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
                                {lead.phone}
                              </span>
                              {lead.phone && lead.phone !== "—" && (
                                <button
                                  type="button"
                                  onClick={() => handleCopyPhone(lead)}
                                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 transition-colors cursor-pointer"
                                  title="Copiar teléfono"
                                >
                                  {copiedId === lead.id ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              )}
                              {digits.length >= 7 && (
                                <a
                                  href={`https://wa.me/${digits}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1.5 rounded-lg bg-[#25D366]/15 hover:bg-[#25D366]/25 text-emerald-700 transition-colors"
                                  title="Abrir chat con este contacto"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                          </td>

                          {/* Establecimiento / Canal */}
                          <td className="px-4 py-3.5">
                            {lead.isGeneralChat ? (
                              <div className="flex items-center gap-2">
                                <span className="w-6 h-6 rounded-lg bg-[#9B00CC] flex items-center justify-center shrink-0">
                                  <MessageCircle className="w-3.5 h-3.5 text-white" />
                                </span>
                                <div>
                                  <span className="font-extrabold text-[#7a00a1] block">
                                    Chat General
                                  </span>
                                  <span className="text-[10px] font-semibold text-slate-400">
                                    {lead.channelLabel}
                                  </span>
                                </div>
                              </div>
                            ) : lead.originCategory === "b2b_comercial" ? (
                              <div className="flex items-center gap-2">
                                <span className="w-6 h-6 rounded-lg bg-[#FF0096] flex items-center justify-center shrink-0">
                                  <Building2 className="w-3.5 h-3.5 text-white" />
                                </span>
                                <div>
                                  <span className="font-extrabold text-[#c40072] block">
                                    Planes B2B / Empresas
                                  </span>
                                  <span className="text-[10px] font-semibold text-slate-400">
                                    Atención Comercial Propietarios
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span className="w-6 h-6 rounded-lg bg-[#00C8D4] flex items-center justify-center shrink-0">
                                  <Building2 className="w-3.5 h-3.5 text-white" />
                                </span>
                                <div className="min-w-0">
                                  {lead.establishmentSlug ? (
                                    <Link
                                      href={`/establecimiento/${lead.establishmentSlug}`}
                                      className="font-extrabold text-slate-900 hover:text-[#FF0096] transition-colors inline-flex items-center gap-1 max-w-[230px]"
                                    >
                                      <span className="truncate">{lead.establishmentName}</span>
                                      <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                                    </Link>
                                  ) : (
                                    <span className="font-extrabold text-slate-900 block truncate max-w-[230px]">
                                      {lead.establishmentName}
                                    </span>
                                  )}
                                  {lead.establishmentSlug && (
                                    <span className="text-[10px] font-mono text-slate-400 block truncate max-w-[230px]">
                                      /{lead.establishmentSlug}
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          </td>

                          {/* Origen del Clic */}
                          <td className="px-4 py-3.5">
                            <OriginBadge category={lead.originCategory} label={lead.originLabel} />
                          </td>

                          {/* IP */}
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md">
                              <Globe className="w-3 h-3 text-[#00C8D4] shrink-0" />
                              {lead.ipAddress}
                            </span>
                          </td>

                          {/* Dispositivo */}
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600">
                              {lead.deviceType === "mobile" ? (
                                <>
                                  <Smartphone className="w-3.5 h-3.5 text-[#FF0096]" />
                                  <span>Móvil</span>
                                </>
                              ) : lead.deviceType === "desktop" ? (
                                <>
                                  <Monitor className="w-3.5 h-3.5 text-[#00C8D4]" />
                                  <span>Escritorio</span>
                                </>
                              ) : (
                                <span className="text-slate-400 font-medium">No detectado</span>
                              )}
                            </span>
                          </td>

                          {/* Fecha / Hora exacta */}
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex flex-col items-end">
                              <span className="font-extrabold text-slate-800">{dt.date}</span>
                              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-slate-400">
                                <Clock className="w-2.5 h-2.5" />
                                {dt.time}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Paginación */}
              {totalPages > 1 && (
                <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between gap-4 bg-slate-50/50">
                  <span className="text-[11px] font-bold text-slate-500">
                    Página {currentPage} de {totalPages} · Mostrando {paginatedLeads.length} de{" "}
                    {filteredLeads.length} leads
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Anterior</span>
                    </button>
                    <button
                      type="button"
                      disabled={currentPage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    >
                      <span>Siguiente</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminLeadsCapturados;
