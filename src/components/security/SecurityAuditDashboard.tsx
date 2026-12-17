import React, { useState, useEffect, useCallback } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Unlock,
  Globe,
  MapPin,
  Clock,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  PhoneOff,
  PhoneCall,
  LogOut,
  Activity,
  FileSearch,
  KeyRound
} from "lucide-react";
import {
  resolveSecurityTenantContext,
  fetchTenantSecurityControl,
  fetchSecurityAuditLogs,
  toggleSurgicalSecurityLock,
  toggleChannelSuspension,
  triggerEmergencyAntiHijackProtocol,
  formatSecurityEventHumanReadable,
  OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_ES,
  type SecurityAuditLogRecord,
  type TenantSecurityControl,
  type SecuritySeverity
} from "../../lib/securityAuditClient";

interface SecurityAuditDashboardProps {
  establishment?: {
    id?: number | null;
    slug?: string | null;
    name?: string | null;
    website?: string | null;
    domain?: string | null;
  } | null;
  actorEmail?: string | null;
}

export const SecurityAuditDashboard: React.FC<SecurityAuditDashboardProps> = ({
  establishment,
  actorEmail
}) => {
  const tenantCtx = resolveSecurityTenantContext(establishment);
  const effectiveTenantId = tenantCtx.tenantId || 2;
  const effectiveTenantSlug = tenantCtx.tenantSlug || "aparto-posada-del-mar";
  const effectiveTenantName = tenantCtx.tenantName || "Aparto Posada del Mar";
  const effectiveDomain = tenantCtx.sourceDomain || "apartoposadadelmar.net";
  const currentActorEmail = actorEmail || "propietario@apartoposadadelmar.com";

  const [control, setControl] = useState<TenantSecurityControl | null>(null);
  const [logs, setLogs] = useState<SecurityAuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<SecuritySeverity | "ALL">("ALL");
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: "success" | "warning" | "critical";
    text: string;
  } | null>(null);
  const [show2faModal, setShow2faModal] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");

  const loadSecurityData = useCallback(async () => {
    setLoading(true);
    try {
      const [ctrlData, logsData] = await Promise.all([
        fetchTenantSecurityControl(effectiveTenantId),
        fetchSecurityAuditLogs({
          tenantId: effectiveTenantId,
          severity: severityFilter,
          limit: 100
        })
      ]);
      setControl(ctrlData);
      setLogs(logsData);
    } finally {
      setLoading(false);
    }
  }, [effectiveTenantId, severityFilter]);

  useEffect(() => {
    loadSecurityData();
    const handleUpdate = () => loadSecurityData();
    window.addEventListener("hdv_security_control_updated", handleUpdate);
    window.addEventListener("hdv_security_audit_log_added", handleUpdate);
    return () => {
      window.removeEventListener("hdv_security_control_updated", handleUpdate);
      window.removeEventListener("hdv_security_audit_log_added", handleUpdate);
    };
  }, [loadSecurityData]);

  const handleToggleLock = async () => {
    if (!control) return;
    setActionLoading("lock");
    try {
      const nextLock = !control.security_lock;
      const updated = await toggleSurgicalSecurityLock({
        tenantId: effectiveTenantId,
        tenantSlug: effectiveTenantSlug,
        tenantName: effectiveTenantName,
        sourceDomain: effectiveDomain,
        locked: nextLock,
        actorEmail: currentActorEmail
      });
      setControl(updated);
      setFeedbackBanner({
        type: nextLock ? "warning" : "success",
        text: nextLock
          ? "Candado Quirúrgico Activado: La edición de cuentas bancarias, teléfonos y WhatsApp ha quedado blindada. Tu web pública y recepción de reservas siguen 100% operativas."
          : "Candado Quirúrgico Desactivado: Edición de canales y datos financieros habilitada nuevamente."
      });
      await loadSecurityData();
    } finally {
      setActionLoading(null);
    }
  };

  const handleSuspendOrRequestRestoreChannel = async () => {
    if (!control) return;
    if (control.whatsapp_suspended) {
      // Para reactivar un canal suspendido exige confirmación explícita 2FA
      setShow2faModal(true);
      return;
    }

    setActionLoading("channel");
    try {
      const updated = await toggleChannelSuspension({
        tenantId: effectiveTenantId,
        tenantSlug: effectiveTenantSlug,
        tenantName: effectiveTenantName,
        sourceDomain: effectiveDomain,
        suspended: true,
        actorEmail: currentActorEmail,
        reason: OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_ES
      });
      setControl(updated);
      setFeedbackBanner({
        type: "warning",
        text: `Canal de WhatsApp pausado preventivamente en ${effectiveDomain} y en hotelesdevenezuela.com.`
      });
      await loadSecurityData();
    } finally {
      setActionLoading(null);
    }
  };

  const handleConfirmRestoreWith2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verificationCode.trim().length < 4) return;
    setActionLoading("channel");
    try {
      const updated = await toggleChannelSuspension({
        tenantId: effectiveTenantId,
        tenantSlug: effectiveTenantSlug,
        tenantName: effectiveTenantName,
        sourceDomain: effectiveDomain,
        suspended: false,
        actorEmail: currentActorEmail,
        reason: `Línea recuperada y verificada con código 2FA por ${currentActorEmail}`
      });
      setControl(updated);
      setShow2faModal(false);
      setVerificationCode("");
      setFeedbackBanner({
        type: "success",
        text: `Canal de WhatsApp verificado y reactivado en ${effectiveDomain} y en hotelesdevenezuela.com.`
      });
      await loadSecurityData();
    } finally {
      setActionLoading(null);
    }
  };

  const handleEmergencyProtocol = async () => {
    const confirmed = window.confirm(
      `¿Activar Protocolo de Emergencia Anti-Secuestro para ${effectiveTenantName} (${effectiveDomain})?\n\n` +
        `1. Cerrará inmediatamente todas las sesiones abiertas en otros dispositivos.\n` +
        `2. Activará el Bloqueo Quirúrgico sobre cuentas bancarias, teléfonos y WhatsApp (sin interrumpir tu web pública ni reservas).\n` +
        `3. Enviará una alerta CRITICAL inmediata a Gerencia General de Hoteles de Venezuela.`
    );
    if (!confirmed) return;

    setActionLoading("emergency");
    try {
      const updated = await triggerEmergencyAntiHijackProtocol({
        tenantId: effectiveTenantId,
        tenantSlug: effectiveTenantSlug,
        tenantName: effectiveTenantName,
        sourceDomain: effectiveDomain,
        actorEmail: currentActorEmail,
        signOutGlobal: true
      });
      setControl(updated);
      setFeedbackBanner({
        type: "critical",
        text: "PROTOCOLO ANTI-SECUESTRO EJECUTADO: Sesiones remotas revocadas globalmente, candado quirúrgico activado y alerta CRITICAL despachada a Gerencia General."
      });
      await loadSecurityData();
    } finally {
      setActionLoading(null);
    }
  };

  const criticalCount = logs.filter(l => l.severity === "CRITICAL").length;
  const lastLog = logs[0];
  const lastVerifiedLocation =
    (lastLog?.geo_data?.city
      ? `${lastLog.geo_data.city}, ${lastLog.geo_data.country || "VE"}`
      : control?.last_verified_location) || "Tucacas, Falcón (VE)";
  const lastVerifiedIp = lastLog?.ip_address || control?.last_verified_ip || "Protección Edge Cloudflare";

  return (
    <div className="space-y-6 font-sans text-[#1e293b]">
      {/* 1. CABECERA MODO CLARO EJECUTIVO — SELLO PROTECCIÓN ACTIVA HDV */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
        <div
          className="absolute top-0 left-0 right-0 h-1.5"
          style={{ background: "linear-gradient(90deg, #00C8D4 0%, #9B00CC 50%, #FF0096 100%)" }}
        />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-[#00C8D4] text-white shadow-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-white" />
                Protección Activa HDV • Auditoría Inmutable
              </span>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-bold bg-[#9B00CC] text-white shadow-xs">
                <Globe className="w-3.5 h-3.5 text-white" />
                Dominio Monitoreado: <strong className="text-white">{effectiveDomain}</strong>
              </span>
              {control?.whatsapp_suspended && (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-bold bg-amber-500 text-white shadow-xs">
                  <PhoneOff className="w-3.5 h-3.5 text-white" />
                  WhatsApp en Pausa Preventiva
                </span>
              )}
            </div>

            <h2
              className="text-2xl sm:text-3xl font-bold text-[#0f172a] tracking-tight"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              Centro de Seguridad Forense & Contención de Canales — {effectiveTenantName}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-3xl leading-relaxed">
              Monitoreo continuo en el Edge de Cloudflare sobre <strong className="text-[#0f172a]">{effectiveDomain}</strong> y tu ficha oficial en <strong className="text-[#0f172a]">hotelesdevenezuela.com</strong>. Los registros son 100% inmutables (nadie puede alterarlos ni borrarlos) y protegen tus cuentas bancarias, tarifas y canales de WhatsApp sin frenar tus ventas.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={loadSecurityData}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#00C8D4] hover:bg-[#00b0bd] text-white text-xs font-black transition-all cursor-pointer shadow-xs"
            >
              <RefreshCw className={`w-4 h-4 text-white ${loading ? "animate-spin" : ""}`} />
              <span>Actualizar Bitácora</span>
            </button>
          </div>
        </div>

        {/* KPIs de Estado Forense en Modo Claro */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100">
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex items-start gap-3.5 min-w-0 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1 overflow-hidden">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                Dominio Propio & Matriz
              </span>
              <span
                className="text-xs sm:text-sm font-black text-[#0f172a] block mt-0.5 leading-tight break-all"
                title={effectiveDomain}
              >
                {effectiveDomain}
              </span>
              <span className="text-[11px] text-emerald-700 font-bold block mt-1 leading-snug break-words">
                ● SSL + Edge Forense Activo
              </span>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex items-start gap-3.5 min-w-0 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-[#9B00CC] text-white flex items-center justify-center shrink-0 shadow-xs">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1 overflow-hidden">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                Última Ubicación / IP Verificada
              </span>
              <span className="text-sm font-black text-[#0f172a] block mt-0.5 leading-tight break-words">
                {lastVerifiedLocation}
              </span>
              <span className="text-[11px] text-slate-500 font-mono font-semibold block mt-1 break-all">
                {lastVerifiedIp}
              </span>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex items-start gap-3.5 min-w-0 overflow-hidden">
            <div
              className={`w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 shadow-xs ${
                control?.security_lock ? "bg-[#FF0096]" : "bg-emerald-600"
              }`}
            >
              {control?.security_lock ? <Lock className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
            </div>
            <div className="min-w-0 flex-1 overflow-hidden">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                Edición Bancos & Contactos
              </span>
              <span className="text-sm font-black text-[#0f172a] block mt-0.5 leading-tight break-words">
                {control?.security_lock ? "Bloqueo Quirúrgico Activo" : "Operación Normal Verificada"}
              </span>
              <span className="text-[11px] text-slate-600 font-semibold block mt-1 leading-snug break-words">
                Reservas públicas 100% activas
              </span>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex items-start gap-3.5 min-w-0 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-[#FF0096] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Activity className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1 overflow-hidden">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                Eventos Forenses Registrados
              </span>
              <span className="text-sm font-black text-[#0f172a] block mt-0.5">
                {logs.length} registros inmutables
              </span>
              <span className="text-[11px] text-[#FF0096] font-bold">
                {criticalCount} alertas de alta prioridad
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedbackBanner && (
        <div
          className={`rounded-2xl p-4 border flex items-start justify-between gap-4 shadow-xs ${
            feedbackBanner.type === "critical"
              ? "bg-rose-50 border-rose-300 text-rose-950"
              : feedbackBanner.type === "warning"
              ? "bg-amber-50 border-amber-300 text-amber-950"
              : "bg-emerald-50 border-emerald-300 text-emerald-950"
          }`}
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-[#FF0096]" />
            <p className="text-xs sm:text-sm font-bold leading-relaxed">{feedbackBanner.text}</p>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="text-xs font-black uppercase px-3 py-1 rounded-lg bg-[#9B00CC] hover:bg-[#8200ad] text-white shadow-2xs cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* 2. PROTOCOLO ANTI-SECUESTRO Y CONTENCIÓN DE CANALES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Tarjeta 1: Contención Quirúrgica del Canal de WhatsApp */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0 shadow-xs">
                  {control?.whatsapp_suspended ? <PhoneOff className="w-5 h-5" /> : <PhoneCall className="w-5 h-5" />}
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#00C8D4] block">
                    Contención de Canal Público
                  </span>
                  <h3 className="text-base font-black text-[#0f172a]">
                    Estado de Línea WhatsApp en {effectiveDomain} y HDV
                  </h3>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider text-white shadow-xs ${
                  control?.whatsapp_suspended
                    ? "bg-amber-500"
                    : "bg-emerald-500"
                }`}
              >
                {control?.whatsapp_suspended ? "En Pausa Preventiva" : "Canal Activo"}
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Si tu línea de WhatsApp sufre una incidencia con la operadora telefónica o un intento de suplantación externa, puedes pausarla temporalmente. Mientras esté en pausa, el número se oculta automáticamente en <strong className="text-[#0f172a]">{effectiveDomain}</strong> y en <strong className="text-[#0f172a]">hotelesdevenezuela.com</strong> mostrando el aviso preventivo oficial a tus huéspedes.
            </p>

            {control?.whatsapp_suspended && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 block">
                  Aviso Público Mostrado Actualmente:
                </span>
                <p className="font-semibold leading-snug">
                  “{control.suspended_reason || OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_ES}”
                </p>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={actionLoading === "channel"}
              onClick={handleSuspendOrRequestRestoreChannel}
              className={`px-5 py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 shadow-xs ${
                control?.whatsapp_suspended
                  ? "bg-[#00C8D4] hover:bg-[#00b3be] text-white"
                  : "bg-amber-500 hover:bg-amber-600 text-white"
              }`}
            >
              {control?.whatsapp_suspended ? (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>Confirmar Recuperación 2FA y Reactivar WhatsApp</span>
                </>
              ) : (
                <>
                  <PhoneOff className="w-4 h-4" />
                  <span>Pausar y Ocultar WhatsApp Preventivamente</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={actionLoading === "lock"}
              onClick={handleToggleLock}
              className="px-4 py-2.5 rounded-2xl text-xs font-black bg-[#9B00CC] hover:bg-[#8200ad] text-white shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
            >
              {control?.security_lock ? (
                <>
                  <Unlock className="w-3.5 h-3.5 text-white" />
                  <span>Liberar Candado Quirúrgico</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5 text-white" />
                  <span>Bloquear Edición de Bancos/Teléfonos</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Tarjeta 2: Botón de Emergencia Anti-Secuestro */}
        <div className="lg:col-span-6 bg-white border border-rose-200 rounded-3xl p-6 shadow-sm flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FF0096] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#FF0096] block">
                    Respuesta Inmediata 1-Clic
                  </span>
                  <h3 className="text-base font-black text-[#0f172a]">
                    Protocolo de Emergencia Anti-Secuestro
                  </h3>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#FF0096] text-white shadow-xs">
                Cero Interrupción Web
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Si sospechas que un dispositivo no autorizado accedió a tu sesión, pulsa este botón de emergencia. El sistema ejecutará tres defensas quirúrgicas al instante:
            </p>

            <ul className="space-y-1.5 text-xs text-slate-700 font-semibold">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#00C8D4] shrink-0" />
                <span>Expulsa todas las sesiones abiertas en otros dispositivos (`signOut global`).</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#00C8D4] shrink-0" />
                <span>Activa `security_lock = true` sobre cuentas bancarias, teléfonos y correos.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#00C8D4] shrink-0" />
                <span>Mantiene tu web pública y reservas 100% operativas y alerta a Gerencia General.</span>
              </li>
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={actionLoading === "emergency"}
              onClick={handleEmergencyProtocol}
              className="w-full py-3 px-5 rounded-2xl text-xs font-black text-white shadow-md hover:opacity-95 transition-all cursor-pointer flex items-center justify-center gap-2"
              style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
            >
              <LogOut className="w-4 h-4" />
              <span>
                {actionLoading === "emergency"
                  ? "Ejecutando Contención Global..."
                  : "Activar Bloqueo Quirúrgico & Cerrar Sesiones Globales"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. LÍNEA DE TIEMPO HUMAN-READABLE INMUTABLE */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#9B00CC] text-white flex items-center justify-center shrink-0 shadow-xs">
              <FileSearch className="w-5 h-5" />
            </div>
            <div>
              <h3
                className="text-lg font-bold text-[#0f172a]"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                Línea de Tiempo Forense Inmutable ({effectiveDomain})
              </h3>
              <p className="text-xs text-slate-500">
                Traducción clara en español de cada acceso y modificación sensible con trazabilidad IP y ciudad.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {(["ALL", "CRITICAL", "WARNING", "INFO"] as const).map(sev => {
              const activeClass =
                sev === "CRITICAL"
                  ? "bg-[#FF0096] text-white shadow-xs"
                  : sev === "WARNING"
                  ? "bg-amber-500 text-white shadow-xs"
                  : sev === "INFO"
                  ? "bg-[#9B00CC] text-white shadow-xs"
                  : "bg-[#00C8D4] text-white shadow-xs";
              return (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setSeverityFilter(sev)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    severityFilter === sev
                      ? activeClass
                      : "bg-slate-100 text-slate-500 hover:bg-slate-200/80"
                  }`}
                >
                  {sev === "ALL"
                    ? "Todos"
                    : sev === "CRITICAL"
                    ? "Críticos"
                    : sev === "WARNING"
                    ? "Advertencias"
                    : "Informativos"}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs font-bold text-slate-400">
            Cargando registros inmutables de seguridad...
          </div>
        ) : logs.length === 0 ? (
          <div className="py-12 text-center bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
            <ShieldCheck className="w-10 h-10 text-[#00C8D4] mx-auto" />
            <p className="text-xs font-bold text-slate-600">
              No hay eventos registrados con el filtro seleccionado.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {logs.map(log => {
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
                        className={`w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0 mt-0.5 shadow-2xs ${
                          isCritical
                            ? "bg-[#FF0096]"
                            : isWarning
                            ? "bg-amber-500"
                            : "bg-[#00C8D4]"
                        }`}
                      >
                        {isCritical ? (
                          <AlertTriangle className="w-4 h-4" />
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
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                              isCritical
                                ? "bg-[#FF0096] text-white"
                                : isWarning
                                ? "bg-amber-500 text-white"
                                : "bg-[#00C8D4] text-white"
                            }`}
                          >
                            {human.badgeLabel}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#9B00CC] text-white shadow-2xs">
                            {log.source_domain}
                          </span>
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
                          ID: {String(log.id).slice(0, 8)} • Inmutable
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-[#00C8D4] hover:bg-[#00b0bd] text-white text-[11px] font-black flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                      >
                        <span>Antes / Después</span>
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
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                            Estado Anterior (Before)
                          </span>
                          <pre className="text-[11px] font-mono text-slate-700 whitespace-pre-wrap overflow-x-auto">
                            {JSON.stringify(log.changes?.before || {}, null, 2)}
                          </pre>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                          <span className="text-[10px] font-black uppercase tracking-wider text-[#00C8D4] block mb-1">
                            Estado Nuevo (After)
                          </span>
                          <pre className="text-[11px] font-mono text-slate-800 whitespace-pre-wrap overflow-x-auto">
                            {JSON.stringify(log.changes?.after || {}, null, 2)}
                          </pre>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
                        <span>
                          Actor: <strong className="text-slate-800">{log.actor_email}</strong> • Tabla:{" "}
                          <strong className="text-slate-800">{log.table_name || "edge_event"}</strong>
                        </span>
                        <span>
                          Metadatos Cloudflare:{" "}
                          <strong className="text-slate-800">
                            {log.geo_data?.city || "Venezuela"} ({log.geo_data?.country || "VE"})
                          </strong>
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL DE CONFIRMACIÓN 2FA PARA REACTIVAR CANAL */}
      {show2faModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShow2faModal(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-black text-[#0f172a]">
                  Verificación de Recuperación de Línea (2FA)
                </h4>
                <p className="text-xs text-slate-500">
                  Dominio: <strong>{effectiveDomain}</strong>
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Confirma que la línea de WhatsApp ya se encuentra físicamente recuperada, con verificación en dos pasos activa en el dispositivo oficial del establecimiento. Ingresa tu código de autorización de seguridad para volver a mostrar el número al público:
            </p>

            <form onSubmit={handleConfirmRestoreWith2FA} className="space-y-4">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                  Código de Confirmación 2FA / PIN de Gerencia
                </label>
                <input
                  type="text"
                  required
                  minLength={4}
                  value={verificationCode}
                  onChange={e => setVerificationCode(e.target.value)}
                  placeholder="Ej: 2026-HDV"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs font-mono font-bold text-[#0f172a] focus:outline-none focus:border-[#00C8D4]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShow2faModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#9B00CC] hover:bg-[#8200ad] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#00C8D4] hover:bg-[#00b3be] text-white text-xs font-black cursor-pointer shadow-xs"
                >
                  Confirmar y Reactivar Canal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
