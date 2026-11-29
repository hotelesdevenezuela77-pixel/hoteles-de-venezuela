import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useAuth } from "../../lib/auth";
import { useLocation } from "wouter";
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Unlock,
  Globe,
  Search,
  RefreshCw,
  PhoneOff,
  PhoneCall,
  AlertTriangle,
  Clock,
  ChevronDown,
  ChevronUp,
  Building2,
  Activity,
  FileSearch,
  MapPin
} from "lucide-react";
import {
  fetchSecurityAuditLogs,
  fetchAllTenantSecurityControls,
  toggleSurgicalSecurityLock,
  toggleChannelSuspension,
  formatSecurityEventHumanReadable,
  OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_ES,
  type SecurityAuditLogRecord,
  type TenantSecurityControl,
  type SecuritySeverity,
  type SecurityEventCategory
} from "../../lib/securityAuditClient";

export function AdminSecurityForensics() {
  const { user, profile, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();

  const [logs, setLogs] = useState<SecurityAuditLogRecord[]>([]);
  const [controls, setControls] = useState<TenantSecurityControl[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Filtros en tiempo real
  const [domainFilter, setDomainFilter] = useState<string>("ALL");
  const [tenantFilter, setTenantFilter] = useState<string>("ALL");
  const [severityFilter, setSeverityFilter] = useState<SecuritySeverity | "ALL">("ALL");
  const [categoryFilter, setCategoryFilter] = useState<SecurityEventCategory | "ALL">("ALL");
  const [dateRangeFilter, setDateRangeFilter] = useState<"ALL" | "24H" | "7D" | "30D">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  useEffect(() => {
    if (
      !authLoading &&
      (!user ||
        (profile?.role !== "admin" &&
          user?.email?.toLowerCase() !== "hotelesdevenezuela77@gmail.com" &&
          user?.email?.toLowerCase() !== "webmasterpro177@gmail.com"))
    ) {
      const isLocal =
        typeof window !== "undefined" &&
        (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");
      if (!isLocal || !localStorage.getItem("hdv_admin_bypass")) {
        setLocation("/hdv-acceso-llc2027");
      }
    }
  }, [user, profile, authLoading, setLocation]);

  const loadForensicsData = useCallback(async () => {
    setLoading(true);
    try {
      const [allLogs, allControls] = await Promise.all([
        fetchSecurityAuditLogs({ limit: 500 }),
        fetchAllTenantSecurityControls()
      ]);
      setLogs(allLogs);
      setControls(allControls);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadForensicsData();
    const onUpdated = () => loadForensicsData();
    window.addEventListener("hdv_security_control_updated", onUpdated);
    window.addEventListener("hdv_security_audit_log_added", onUpdated);
    return () => {
      window.removeEventListener("hdv_security_control_updated", onUpdated);
      window.removeEventListener("hdv_security_audit_log_added", onUpdated);
    };
  }, [loadForensicsData]);

  const handleToggleTenantLock = async (ctrl: TenantSecurityControl) => {
    setActionLoadingId(`lock-${ctrl.tenant_id}`);
    try {
      await toggleSurgicalSecurityLock({
        tenantId: ctrl.tenant_id,
        tenantSlug: ctrl.tenant_slug,
        tenantName: ctrl.tenant_name,
        sourceDomain: ctrl.source_domain,
        locked: !ctrl.security_lock,
        actorEmail: user?.email || "gerencia@hotelesdevenezuela.com"
      });
      await loadForensicsData();
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleToggleTenantWhatsApp = async (ctrl: TenantSecurityControl) => {
    setActionLoadingId(`wa-${ctrl.tenant_id}`);
    try {
      await toggleChannelSuspension({
        tenantId: ctrl.tenant_id,
        tenantSlug: ctrl.tenant_slug,
        tenantName: ctrl.tenant_name,
        sourceDomain: ctrl.source_domain,
        suspended: !ctrl.whatsapp_suspended,
        actorEmail: user?.email || "gerencia@hotelesdevenezuela.com",
        reason: !ctrl.whatsapp_suspended
          ? OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_ES
          : "Canal verificado y reactivado por Gerencia General HDV"
      });
      await loadForensicsData();
    } finally {
      setActionLoadingId(null);
    }
  };

  const uniqueDomains = useMemo(() => {
    const set = new Set<string>(["apartoposadadelmar.net", "hotelesdevenezuela.com"]);
    logs.forEach(l => {
      if (l.source_domain) set.add(l.source_domain);
    });
    controls.forEach(c => {
      if (c.source_domain) set.add(c.source_domain);
    });
    return Array.from(set);
  }, [logs, controls]);

  const filteredLogs = useMemo(() => {
    const now = Date.now();
    return logs.filter(log => {
      if (domainFilter !== "ALL" && log.source_domain !== domainFilter) return false;
      if (tenantFilter !== "ALL" && String(log.tenant_id || "") !== tenantFilter) return false;
      if (severityFilter !== "ALL" && log.severity !== severityFilter) return false;
      if (categoryFilter !== "ALL" && log.event_category !== categoryFilter) return false;

      if (dateRangeFilter !== "ALL") {
        const logTs = new Date(log.created_at).getTime();
        const maxAgeMs =
          dateRangeFilter === "24H"
            ? 24 * 3600000
            : dateRangeFilter === "7D"
            ? 7 * 24 * 3600000
            : 30 * 24 * 3600000;
        if (now - logTs > maxAgeMs) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const human = formatSecurityEventHumanReadable(log);
        const match =
          human.title.toLowerCase().includes(q) ||
          human.subtitle.toLowerCase().includes(q) ||
          (log.actor_email || "").toLowerCase().includes(q) ||
          (log.source_domain || "").toLowerCase().includes(q) ||
          (log.action || "").toLowerCase().includes(q) ||
          (log.ip_address || "").toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [logs, domainFilter, tenantFilter, severityFilter, categoryFilter, dateRangeFilter, searchQuery]);

  const stats = useMemo(() => {
    return {
      totalEvents: logs.length,
      criticalEvents: logs.filter(l => l.severity === "CRITICAL").length,
      lockedTenants: controls.filter(c => c.security_lock).length,
      suspendedChannels: controls.filter(c => c.whatsapp_suspended).length
    };
  }, [logs, controls]);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#1e293b] pb-20 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* 1. CABECERA EJECUTIVA MODO CLARO — SEGURIDAD FORENSE MULTI-DOMINIO */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
          <div
            className="absolute top-0 left-0 right-0 h-1.5"
            style={{ background: "linear-gradient(90deg, #00C8D4 0%, #9B00CC 50%, #FF0096 100%)" }}
          />
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-[#00C8D4] text-white shadow-xs">
                  <ShieldCheck className="w-3.5 h-3.5 text-white" />
                  Gerencia General HDV • Módulo Exclusivo de Seguridad Forense
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-[#0f172a] border border-slate-200">
                  <Lock className="w-3.5 h-3.5 text-[#FF0096]" />
                  Inmutabilidad SQL Activa (Cero UPDATE / Cero DELETE)
                </span>
              </div>

              <h1
                className="text-2xl sm:text-3xl font-bold text-[#0f172a] tracking-tight"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                Consola Forense Multi-Dominio & Contención Quirúrgica SaaS
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 max-w-3xl leading-relaxed">
                Supervisión centralizada en tiempo real de <strong className="text-[#0f172a]">hotelesdevenezuela.com</strong> y los dominios propios al aire de clientes SaaS (iniciando con <strong className="text-[#0f172a]">apartoposadadelmar.net</strong>). Gestiona bloqueos quirúrgicos (`security_lock`) y suspensiones preventivas de líneas de WhatsApp sin alterar políticas RLS operativas.
              </p>
            </div>

            <button
              type="button"
              onClick={loadForensicsData}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-[#0f172a] text-xs font-bold transition-all cursor-pointer border border-slate-200 shrink-0 self-start lg:self-center"
            >
              <RefreshCw className={`w-4 h-4 text-[#00C8D4] ${loading ? "animate-spin" : ""}`} />
              <span>Sincronizar Bitácora Forense</span>
            </button>
          </div>

          {/* Tarjetas KPI */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100">
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                  Total Logs Inmutables
                </span>
                <span className="text-xl font-black text-[#0f172a]">{stats.totalEvents}</span>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#FF0096] text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                  Alertas CRITICAL
                </span>
                <span className="text-xl font-black text-[#FF0096]">{stats.criticalEvents}</span>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                <PhoneOff className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                  Canales en Pausa Preventiva
                </span>
                <span className="text-xl font-black text-amber-700">{stats.suspendedChannels}</span>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#9B00CC] text-white flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                  Candados Quirúrgicos Activos
                </span>
                <span className="text-xl font-black text-[#9B00CC]">{stats.lockedTenants}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. ESTADO DE CONTENCIÓN POR CLIENTE SAAS / DOMINIO AL AIRE */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0">
                <Building2 className="w-4.5 h-4.5" />
              </div>
              <div>
                <h2 className="text-base font-black text-[#0f172a]">
                  Estado de Seguridad & Canales por Establecimiento / Dominio SaaS
                </h2>
                <p className="text-xs text-slate-500">
                  Control directo de `security_lock` y pausa preventiva de líneas de WhatsApp sin afectar la navegación pública.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {controls.map(ctrl => (
              <div
                key={ctrl.tenant_id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-black text-[#0f172a]">
                      {ctrl.tenant_name} (ID #{ctrl.tenant_id})
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-white border border-slate-200 text-[#9B00CC]">
                      <Globe className="w-3 h-3 text-[#00C8D4]" />
                      {ctrl.source_domain}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        ctrl.whatsapp_suspended
                          ? "bg-amber-100 text-amber-900 border border-amber-300"
                          : "bg-emerald-100 text-emerald-800 border border-emerald-300"
                      }`}
                    >
                      {ctrl.whatsapp_suspended
                        ? "WhatsApp Oculto / En Pausa Preventiva"
                        : "WhatsApp Público Activo"}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        ctrl.security_lock
                          ? "bg-rose-100 text-[#FF0096] border border-rose-300"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {ctrl.security_lock
                        ? "Candado Quirúrgico: Bloqueado"
                        : "Candado Quirúrgico: Libre"}
                    </span>
                  </div>

                  {ctrl.whatsapp_suspended && (
                    <p className="text-xs text-amber-900 font-semibold">
                      Aviso activo en web y ficha HDV: “{ctrl.suspended_reason || OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_ES}”
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 font-medium">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#00C8D4]" />
                      País de confianza: <strong>{ctrl.trusted_country_code}</strong> (
                      {ctrl.last_verified_location || "Venezuela"})
                    </span>
                    <span>•</span>
                    <span>
                      Última actualización:{" "}
                      <strong>
                        {new Date(ctrl.updated_at).toLocaleString("es-VE", {
                          dateStyle: "short",
                          timeStyle: "short"
                        })}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={actionLoadingId === `wa-${ctrl.tenant_id}`}
                    onClick={() => handleToggleTenantWhatsApp(ctrl)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                      ctrl.whatsapp_suspended
                        ? "bg-[#00C8D4] hover:bg-[#00b3be] text-white"
                        : "bg-amber-500 hover:bg-amber-600 text-white"
                    }`}
                  >
                    {ctrl.whatsapp_suspended ? (
                      <>
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>Reactivar WhatsApp</span>
                      </>
                    ) : (
                      <>
                        <PhoneOff className="w-3.5 h-3.5" />
                        <span>Suspender WhatsApp</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={actionLoadingId === `lock-${ctrl.tenant_id}`}
                    onClick={() => handleToggleTenantLock(ctrl)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border ${
                      ctrl.security_lock
                        ? "bg-white hover:bg-slate-100 text-[#0f172a] border-slate-300"
                        : "bg-[#FF0096] hover:opacity-95 text-white border-[#FF0096]"
                    }`}
                  >
                    {ctrl.security_lock ? (
                      <>
                        <Unlock className="w-3.5 h-3.5 text-[#00C8D4]" />
                        <span>Liberar Candado</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Activar Candado Quirúrgico</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. FILTROS Y TABLA FORENSE CONSOLIDADA */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#9B00CC] text-white flex items-center justify-center shrink-0">
                <FileSearch className="w-4.5 h-4.5" />
              </div>
              <div>
                <h2 className="text-base font-black text-[#0f172a]">
                  Bitácora Forense Multi-Dominio (`public.security_audit_logs`)
                </h2>
                <p className="text-xs text-slate-500">
                  Filtra por dominio al aire (`source_domain`), establecimiento, severidad, categoría y ventana de tiempo.
                </p>
              </div>
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Buscar por IP, dominio, correo o acción..."
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#0f172a] focus:outline-none focus:border-[#00C8D4]"
              />
            </div>
          </div>

          {/* Barra de Selectores de Filtro */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                Dominio al Aire (`source_domain`)
              </label>
              <select
                value={domainFilter}
                onChange={e => setDomainFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-[#0f172a] cursor-pointer"
              >
                <option value="ALL">Todos los Dominios</option>
                {uniqueDomains.map(dom => (
                  <option key={dom} value={dom}>
                    {dom}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                Establecimiento / Tenant
              </label>
              <select
                value={tenantFilter}
                onChange={e => setTenantFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-[#0f172a] cursor-pointer"
              >
                <option value="ALL">Todos los Establecimientos</option>
                <option value="2">Aparto Posada del Mar (ID #2)</option>
                {controls
                  .filter(c => c.tenant_id !== 2)
                  .map(c => (
                    <option key={c.tenant_id} value={String(c.tenant_id)}>
                      {c.tenant_name} (ID #{c.tenant_id})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                Severidad Forense
              </label>
              <select
                value={severityFilter}
                onChange={e => setSeverityFilter(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-[#0f172a] cursor-pointer"
              >
                <option value="ALL">Todas las Severidades</option>
                <option value="CRITICAL">CRITICAL (Crítico)</option>
                <option value="WARNING">WARNING (Advertencia)</option>
                <option value="INFO">INFO (Informativo)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                Categoría / Rango
              </label>
              <div className="flex gap-2">
                <select
                  value={categoryFilter}
                  onChange={e => setCategoryFilter(e.target.value as any)}
                  className="w-1/2 px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-[#0f172a] cursor-pointer"
                >
                  <option value="ALL">Categoría: Todas</option>
                  <option value="SECURITY_ALERT">SECURITY_ALERT</option>
                  <option value="CONTACT_CHANGE">CONTACT_CHANGE</option>
                  <option value="FINANCE_CHANGE">FINANCE_CHANGE</option>
                  <option value="RATE_UPDATE">RATE_UPDATE</option>
                  <option value="AUTH">AUTH</option>
                  <option value="SYSTEM">SYSTEM</option>
                </select>

                <select
                  value={dateRangeFilter}
                  onChange={e => setDateRangeFilter(e.target.value as any)}
                  className="w-1/2 px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-[#0f172a] cursor-pointer"
                >
                  <option value="ALL">Todo el historial</option>
                  <option value="24H">Últimas 24h</option>
                  <option value="7D">Últimos 7 días</option>
                  <option value="30D">Últimos 30 días</option>
                </select>
              </div>
            </div>
          </div>

          {/* Lista de Eventos */}
          {loading ? (
            <div className="py-16 text-center text-xs font-bold text-slate-400">
              Consultando registros forenses inmutables...
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="py-14 text-center bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
              <ShieldCheck className="w-10 h-10 text-[#00C8D4] mx-auto" />
              <p className="text-xs font-bold text-slate-600">
                No se encontraron eventos con los criterios seleccionados.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredLogs.map(log => {
                const human = formatSecurityEventHumanReadable(log);
                const isExpanded = expandedLogId === log.id;
                const isCritical = log.severity === "CRITICAL";
                const isWarning = log.severity === "WARNING";

                return (
                  <div
                    key={log.id}
                    className={`rounded-2xl border transition-all overflow-hidden ${
                      isCritical
                        ? "bg-rose-50/40 border-rose-200"
                        : isWarning
                        ? "bg-amber-50/40 border-amber-200"
                        : "bg-slate-50/70 border-slate-200"
                    }`}
                  >
                    <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div
                          className={`w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0 mt-0.5 ${
                            isCritical
                              ? "bg-[#FF0096]"
                              : isWarning
                              ? "bg-amber-500"
                              : "bg-[#00C8D4]"
                          }`}
                        >
                          {isCritical ? (
                            <ShieldAlert className="w-4 h-4" />
                          ) : (
                            <ShieldCheck className="w-4 h-4" />
                          )}
                        </div>

                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-black text-[#0f172a]">
                              {human.title}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                isCritical
                                  ? "bg-[#FF0096] text-white"
                                  : isWarning
                                  ? "bg-amber-500 text-white"
                                  : "bg-[#00C8D4] text-white"
                              }`}
                            >
                              {log.severity} • {human.badgeLabel}
                            </span>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-white border border-slate-200 text-[#9B00CC]">
                              {log.source_domain}
                            </span>
                            {log.tenant_id && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700">
                                Tenant #{log.tenant_id}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 font-medium">{human.subtitle}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <div className="text-right">
                          <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {new Date(log.created_at).toLocaleString("es-VE", {
                              dateStyle: "short",
                              timeStyle: "short"
                            })}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400 block">
                            {log.action}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                          className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <span>JSON Forense</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="px-4 pb-4 pt-2 border-t border-slate-200/70 bg-white space-y-3 text-xs">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                              Antes (Before)
                            </span>
                            <pre className="text-[11px] font-mono text-slate-700 whitespace-pre-wrap overflow-x-auto">
                              {JSON.stringify(log.changes?.before || {}, null, 2)}
                            </pre>
                          </div>
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                            <span className="text-[10px] font-black uppercase tracking-wider text-[#00C8D4] block mb-1">
                              Después (After)
                            </span>
                            <pre className="text-[11px] font-mono text-slate-800 whitespace-pre-wrap overflow-x-auto">
                              {JSON.stringify(log.changes?.after || {}, null, 2)}
                            </pre>
                          </div>
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                            <span className="text-[10px] font-black uppercase tracking-wider text-[#9B00CC] block mb-1">
                              Geo-Data Cloudflare Edge
                            </span>
                            <pre className="text-[11px] font-mono text-slate-700 whitespace-pre-wrap overflow-x-auto">
                              {JSON.stringify(log.geo_data || {}, null, 2)}
                            </pre>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminSecurityForensics;
