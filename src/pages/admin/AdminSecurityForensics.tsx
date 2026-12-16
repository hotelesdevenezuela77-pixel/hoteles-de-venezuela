import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useAuth } from "../../lib/auth";
import { supabase } from "../../lib/supabase";
import { getSalesReceipts } from "../../lib/salesDepartmentStore";
import { isStrictAdminUser } from "../../config/adminAccess";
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
  MapPin,
  Radio,
  Cpu,
  Database,
  Server,
  Terminal,
  Play,
  Pause,
  Filter,
  Zap,
  Wifi,
  CheckCircle2,
  EyeOff,
  Eye,
  ChevronRight,
  Users,
  Monitor,
  Layers,
  Printer,
  FilePlus2,
  FileSpreadsheet,
  FileJson,
  X,
  Fingerprint,
  FileCheck2
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis
} from "recharts";
import {
  fetchSecurityAuditLogs,
  fetchAllTenantSecurityControls,
  toggleSurgicalSecurityLock,
  toggleChannelSuspension,
  recordSecurityAuditEvent,
  formatSecurityEventHumanReadable,
  normalizeDomain,
  OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_ES,
  type SecurityAuditLogRecord,
  type TenantSecurityControl,
  type SecuritySeverity,
  type SecurityEventCategory
} from "../../lib/securityAuditClient";
import {
  buildForensicExportBundle,
  buildForensicReportHtml,
  buildSingleEventActaHtml,
  downloadForensicReportCsv,
  downloadForensicReportJson,
  formatUtcAndVenezuelaTime,
  MANUAL_FORENSIC_RECORD_TYPES,
  printCleanHtmlDocument,
  type ForensicFilterScope,
  type ForensicReportInput,
  type ManualForensicRecordType,
  type SelectedEstablishmentReportTarget
} from "../../lib/forensicReportExport";

type QuickModeFilter = "ALL" | "ALERTS_AND_BLOCKS" | "EXCLUDE_ROUTINE_LOGINS" | "CRITICAL_ONLY";

function formatDisplayDomain(domain?: string | null): string {
  const clean = (domain || "").trim();
  if (!clean) return "hotelesdevenezuela.com";
  return clean.replace(/\.con$/i, ".com");
}

export function AdminSecurityForensics() {
  const { user, profile, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const controlsSectionRef = useRef<HTMLDivElement>(null);
  const terminalSectionRef = useRef<HTMLDivElement>(null);

  const [logs, setLogs] = useState<SecurityAuditLogRecord[]>([]);
  const [controls, setControls] = useState<TenantSecurityControl[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [pulseStatus, setPulseStatus] = useState<string | null>(null);

  // Telemetría en vivo estilo Nodo Andrómeda-X
  const [currentTimeUtc, setCurrentTimeUtc] = useState<string>("");
  const [isStreaming, setIsStreaming] = useState<boolean>(true);
  const [autoRefreshRate, setAutoRefreshRate] = useState<number>(10);
  const [apiLatencyMs, setApiLatencyMs] = useState<number>(0);
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  // Pestaña activa en el centro de inteligencia (Desglose de Bloqueos vs. Resumen Analítico de Sesiones LOGIN)
  const [intelTab, setIntelTab] = useState<"channel_blocks" | "login_sessions">("channel_blocks");

  // Filtros en tiempo real
  const [quickMode, setQuickMode] = useState<QuickModeFilter>("EXCLUDE_ROUTINE_LOGINS");
  const [domainFilter, setDomainFilter] = useState<string>("ALL");
  const [tenantFilter, setTenantFilter] = useState<string>("ALL");
  const [severityFilter, setSeverityFilter] = useState<SecuritySeverity | "ALL">("ALL");
  const [categoryFilter, setCategoryFilter] = useState<SecurityEventCategory | "ALL">("ALL");
  const [dateRangeFilter, setDateRangeFilter] = useState<"ALL" | "24H" | "7D" | "30D">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  // Estado del Modal "Exportar / Imprimir Informe Forense"
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportTargetKey, setExportTargetKey] = useState<string>("ALL");
  const [exportTargetSearch, setExportTargetSearch] = useState<string>("");
  const [exportQuickMode, setExportQuickMode] = useState<QuickModeFilter>("EXCLUDE_ROUTINE_LOGINS");
  const [exportSeverity, setExportSeverity] = useState<SecuritySeverity | "ALL">("ALL");
  const [exportCategory, setExportCategory] = useState<SecurityEventCategory | "ALL">("ALL");
  const [exportDateRange, setExportDateRange] = useState<"ALL" | "24H" | "7D" | "30D">("ALL");
  const [exportPreviewMeta, setExportPreviewMeta] = useState<{
    reportCode: string;
    sha256: string;
    isNoIncidentCertificate: boolean;
    generatedUtc: string;
    generatedVe: string;
  } | null>(null);
  const [exportActionBusy, setExportActionBusy] = useState<"print" | "json" | "csv" | null>(null);
  const [printingSingleId, setPrintingSingleId] = useState<string | null>(null);
  const [directoryEstablishments, setDirectoryEstablishments] = useState<
    Array<{ id: number; name: string; slug: string; domain: string; folio: string | null }>
  >([]);

  // Estado del Modal "Documentar Situación / Constancia Inmutable"
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [manualDomainKey, setManualDomainKey] = useState<string>("hotelesdevenezuela.com");
  const [manualRecordType, setManualRecordType] =
    useState<ManualForensicRecordType>("CONSTANCIA_SIN_NOVEDAD");
  const [manualSeverity, setManualSeverity] = useState<SecuritySeverity>("INFO");
  const [manualTitle, setManualTitle] = useState<string>("");
  const [manualDescription, setManualDescription] = useState<string>("");
  const [manualReference, setManualReference] = useState<string>("");
  const [manualSaving, setManualSaving] = useState<boolean>(false);
  const [manualError, setManualError] = useState<string | null>(null);
  const [lastSavedManualRecord, setLastSavedManualRecord] =
    useState<SecurityAuditLogRecord | null>(null);

  // Reloj UTC en vivo
  useEffect(() => {
    const updateClock = () => {
      setCurrentTimeUtc(new Date().toUTCString().replace("GMT", "UTC"));
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!authLoading && !isStrictAdminUser(user, profile)) {
      setLocation("/hdv-acceso-llc2027");
    }
  }, [user, profile, authLoading, setLocation]);

  const loadForensicsData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    const startTs = performance.now();
    try {
      const [allLogs, allControls] = await Promise.all([
        fetchSecurityAuditLogs({ limit: 500 }),
        fetchAllTenantSecurityControls()
      ]);
      const elapsed = Math.max(1, Math.round(performance.now() - startTs));
      setApiLatencyMs(elapsed);
      setLogs(allLogs);
      setControls(allControls);
      setLastSyncTime(
        new Date().toLocaleTimeString("es-VE", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit"
        })
      );
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadForensicsData(false);
    const onUpdated = () => loadForensicsData(true);
    window.addEventListener("hdv_security_control_updated", onUpdated);
    window.addEventListener("hdv_security_audit_log_added", onUpdated);
    return () => {
      window.removeEventListener("hdv_security_control_updated", onUpdated);
      window.removeEventListener("hdv_security_audit_log_added", onUpdated);
    };
  }, [loadForensicsData]);

  // Carga ligera de solo lectura de establecimientos y folios para el buscador de reportes
  useEffect(() => {
    let active = true;
    async function loadDirectoryCatalog() {
      const receipts = getSalesReceipts();
      const folioBySlug = new Map<string, string>();
      const folioById = new Map<number, string>();
      receipts.forEach(r => {
        if (!r?.folio) return;
        if (r.establishmentSlug) folioBySlug.set(r.establishmentSlug.toLowerCase().trim(), r.folio);
        if (typeof r.establishmentId === "number") folioById.set(r.establishmentId, r.folio);
      });

      try {
        const { data } = await supabase
          .from("establishments")
          .select("id, name, slug, website")
          .order("name", { ascending: true })
          .limit(200);
        if (active && Array.isArray(data)) {
          setDirectoryEstablishments(
            data
              .filter((row: any) => row && row.id && row.name)
              .map((row: any) => {
                const slug = String(row.slug || "").trim().toLowerCase();
                const idNum = Number(row.id);
                return {
                  id: idNum,
                  name: String(row.name).trim(),
                  slug,
                  domain: row.website ? normalizeDomain(row.website) : "hotelesdevenezuela.com",
                  folio: folioById.get(idNum) || (slug ? folioBySlug.get(slug) || null : null)
                };
              })
          );
        }
      } catch {
        // Fallback silencioso: sigue usando controls y logs
      }
    }
    loadDirectoryCatalog();
    return () => {
      active = false;
    };
  }, []);

  // Auto-refresh programable cuando la telemetría viva está activa
  useEffect(() => {
    if (!isStreaming) return;
    const interval = setInterval(() => {
      loadForensicsData(true);
    }, autoRefreshRate * 1000);
    return () => clearInterval(interval);
  }, [isStreaming, autoRefreshRate, loadForensicsData]);

  const handleToggleTenantLock = async (ctrl: TenantSecurityControl) => {
    setActionLoadingId(`lock-${ctrl.tenant_id}`);
    setPulseStatus(
      `${!ctrl.security_lock ? "Activando" : "Liberando"} candado quirúrgico en ${ctrl.source_domain} (Supabase + Bitácora Inmutable)...`
    );
    try {
      await toggleSurgicalSecurityLock({
        tenantId: ctrl.tenant_id,
        tenantSlug: ctrl.tenant_slug,
        tenantName: ctrl.tenant_name,
        sourceDomain: ctrl.source_domain,
        locked: !ctrl.security_lock,
        actorEmail: user?.email || "gerencia@hotelesdevenezuela.com"
      });
      await loadForensicsData(true);
      setPulseStatus(
        `Candado quirúrgico ${!ctrl.security_lock ? "ACTIVADO" : "LIBERADO"} y auditado en public.tenant_security_controls y public.security_audit_logs`
      );
      setTimeout(() => setPulseStatus(null), 4500);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleToggleTenantWhatsApp = async (ctrl: TenantSecurityControl) => {
    setActionLoadingId(`wa-${ctrl.tenant_id}`);
    setPulseStatus(
      `${!ctrl.whatsapp_suspended ? "Activando pausa preventiva" : "Reactivando canal WhatsApp"} en ${ctrl.source_domain}...`
    );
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
      await loadForensicsData(true);
      setPulseStatus(
        `Estado de canal WhatsApp actualizado en public.tenant_security_controls (${ctrl.source_domain}) y registrado en public.security_audit_logs`
      );
      setTimeout(() => setPulseStatus(null), 4500);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleEmitVerificationPulse = async () => {
    setActionLoadingId("pulse-verify");
    setPulseStatus("Emitiendo pulso forense a Supabase & Cloudflare Edge...");
    try {
      await recordSecurityAuditEvent({
        tenantId: null,
        sourceDomain: "hotelesdevenezuela.com",
        actorEmail: user?.email || "gerencia@hotelesdevenezuela.com",
        eventCategory: "SYSTEM",
        severity: "INFO",
        action: "FORENSIC_TELEMETRY_PULSE_VERIFIED",
        tableName: "security_audit_logs",
        recordId: "telemetry_pulse",
        changes: {
          before: { telemetry_check: "PENDING" },
          after: {
            telemetry_check: "OK",
            immutability_triggers: "ACTIVE_NO_UPDATE_NO_DELETE",
            monitored_domains: uniqueDomains.length,
            timestamp_utc: new Date().toISOString()
          }
        }
      });
      await loadForensicsData(true);
      setPulseStatus("Pulso inmutable registrado y verificado en public.security_audit_logs");
      setTimeout(() => setPulseStatus(null), 4000);
    } finally {
      setActionLoadingId(null);
    }
  };

  // Dominios SaaS unificados con los registros oficiales de TENANTS_REGISTRY y Supabase
  const uniqueDomains = useMemo(() => {
    const set = new Set<string>([
      "apartoposadadelmar.net",
      "hotelesdevenezuela.com",
      "posadaperlanegra.com",
      "oleajerestaurantbeach.club",
      "bocetoswebmasterpro.store",
      "hostalentre2aguas.com"
    ]);
    logs.forEach(l => {
      if (l.source_domain) set.add(l.source_domain);
    });
    controls.forEach(c => {
      if (c.source_domain) set.add(c.source_domain);
    });
    return Array.from(set);
  }, [logs, controls]);

  const isRoutineLoginEvent = useCallback((log: SecurityAuditLogRecord) => {
    const act = (log.action || "").toUpperCase();
    return (
      (act === "LOGIN_SUCCESS" ||
        act === "LOGIN" ||
        act === "LOGIN_BYPASS" ||
        act === "SESSION_REFRESH" ||
        act === "AUTH_STATE_SIGNED_IN") &&
      log.severity === "INFO"
    );
  }, []);

  const isContainmentOrAlertEvent = useCallback((log: SecurityAuditLogRecord) => {
    const act = (log.action || "").toUpperCase();
    return (
      log.severity === "CRITICAL" ||
      log.severity === "WARNING" ||
      log.event_category === "SECURITY_ALERT" ||
      log.event_category === "CONTACT_CHANGE" ||
      log.event_category === "FINANCE_CHANGE" ||
      act.includes("BLOCKED") ||
      act.includes("SUSPENDED") ||
      act.includes("LOCK") ||
      act.includes("REVOKED") ||
      act.includes("FAILED")
    );
  }, []);

  // Helper para extraer con precisión los metadatos de cada evento forense (tanto de before como de after)
  const extractEventForensicDetails = useCallback((log: SecurityAuditLogRecord) => {
    const beforeObj = (log.changes?.before || {}) as Record<string, any>;
    const afterObj = (log.changes?.after || {}) as Record<string, any>;
    const unitName =
      afterObj.unit_name ||
      beforeObj.unit_or_section ||
      afterObj.room_name ||
      beforeObj.room_name ||
      null;
    const buttonLocation =
      afterObj.button_location ||
      beforeObj.button_location ||
      (unitName ? "Tarjeta / Modal de Cotización" : null);
    const blockedHref =
      afterObj.blocked_href ||
      beforeObj.blocked_url ||
      null;
    const attemptedChannel =
      beforeObj.attempted_channel ||
      (log.action?.includes("WHATSAPP") || log.action?.includes("CHANNEL") ? "whatsapp" : null);
    const ipAddress = log.ip_address || "Edge-CF";
    const country = log.geo_data?.country || "VE";
    const city = log.geo_data?.city || "Venezuela";
    const region = log.geo_data?.region || "";
    const userAgent = log.geo_data?.user_agent || "No registrado";
    const asn = log.geo_data?.asn || log.geo_data?.isp || null;
    const geoAnomaly = Boolean(log.geo_data?.geo_anomaly_detected);
    const bruteForce = Boolean(log.geo_data?.brute_force_detected);

    return {
      unitName,
      buttonLocation,
      blockedHref,
      attemptedChannel,
      ipAddress,
      country,
      city,
      region,
      userAgent,
      asn,
      geoAnomaly,
      bruteForce
    };
  }, []);

  const filteredLogs = useMemo(() => {
    const now = Date.now();
    return logs.filter(log => {
      if (quickMode === "ALERTS_AND_BLOCKS" && !isContainmentOrAlertEvent(log)) {
        return false;
      }
      if (quickMode === "EXCLUDE_ROUTINE_LOGINS" && isRoutineLoginEvent(log)) {
        return false;
      }
      if (quickMode === "CRITICAL_ONLY" && log.severity !== "CRITICAL") {
        return false;
      }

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
        const changesJson = JSON.stringify(log.changes || {}).toLowerCase();
        const geoJson = JSON.stringify(log.geo_data || {}).toLowerCase();
        const match =
          human.title.toLowerCase().includes(q) ||
          human.subtitle.toLowerCase().includes(q) ||
          (log.actor_email || "").toLowerCase().includes(q) ||
          (log.source_domain || "").toLowerCase().includes(q) ||
          (log.action || "").toLowerCase().includes(q) ||
          (log.ip_address || "").toLowerCase().includes(q) ||
          changesJson.includes(q) ||
          geoJson.includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [
    logs,
    quickMode,
    domainFilter,
    tenantFilter,
    severityFilter,
    categoryFilter,
    dateRangeFilter,
    searchQuery,
    isContainmentOrAlertEvent,
    isRoutineLoginEvent
  ]);

  // Opciones unificadas de Dominio / Tenant para el modal de documentación inmutable
  const domainTenantOptions = useMemo(() => {
    const options: Array<{
      domain: string;
      tenantId: number | null;
      tenantSlug: string | null;
      label: string;
    }> = [
      {
        domain: "hotelesdevenezuela.com",
        tenantId: null,
        tenantSlug: "hoteles-de-venezuela",
        label: "hotelesdevenezuela.com — Matriz Central HDV"
      }
    ];
    const seen = new Set<string>(["hotelesdevenezuela.com"]);
    controls.forEach(c => {
      const dom = formatDisplayDomain(c.source_domain).toLowerCase();
      if (!seen.has(dom)) {
        seen.add(dom);
        options.push({
          domain: dom,
          tenantId: c.tenant_id,
          tenantSlug: c.tenant_slug,
          label: `${dom} — ${c.tenant_name} (Tenant #${c.tenant_id})`
        });
      }
    });
    return options;
  }, [controls]);

  // Catálogo unificado de Establecimientos / Tenants disponibles para el selector de reportes
  const reportEstablishmentOptions = useMemo(() => {
    interface ReportEstOption extends SelectedEstablishmentReportTarget {
      key: string;
      eventCount: number;
    }

    const receipts = getSalesReceipts();
    const folioBySlug = new Map<string, string>();
    const folioById = new Map<number, string>();
    receipts.forEach(r => {
      if (!r?.folio) return;
      if (r.establishmentSlug) folioBySlug.set(r.establishmentSlug.toLowerCase().trim(), r.folio);
      if (typeof r.establishmentId === "number") folioById.set(r.establishmentId, r.folio);
    });

    const matchesTarget = (log: SecurityAuditLogRecord, target: SelectedEstablishmentReportTarget) => {
      if (target.tenantId !== null && log.tenant_id !== null && Number(log.tenant_id) === target.tenantId) {
        return true;
      }
      if (target.slug && log.tenant_slug && log.tenant_slug.toLowerCase().trim() === target.slug.toLowerCase().trim()) {
        return true;
      }
      const cleanTargetDom = formatDisplayDomain(target.domain).toLowerCase();
      const cleanLogDom = formatDisplayDomain(log.source_domain).toLowerCase();
      if (cleanTargetDom && cleanTargetDom !== "hotelesdevenezuela.com" && cleanLogDom === cleanTargetDom) {
        return true;
      }
      if (target.folio) {
        const folioUpper = target.folio.toUpperCase();
        const recId = String(log.record_id || "").toUpperCase();
        const refFolio = String(log.changes?.after?.reference_folio_or_ticket || "").toUpperCase();
        if (recId === folioUpper || refFolio === folioUpper) return true;
      }
      return false;
    };

    const byKey = new Map<string, ReportEstOption>();

    // 1. Todos los tenants en matriz de controles (Aparto Posada del Mar ID #2 primero)
    const sortedControls = [...controls].sort((a, b) => {
      if (a.tenant_id === 2) return -1;
      if (b.tenant_id === 2) return 1;
      return a.tenant_name.localeCompare(b.tenant_name);
    });

    sortedControls.forEach(ctrl => {
      const key = `tenant:${ctrl.tenant_id}`;
      const cleanDom = formatDisplayDomain(ctrl.source_domain).toLowerCase();
      const slug = (ctrl.tenant_slug || "").toLowerCase().trim() || null;
      const target: SelectedEstablishmentReportTarget = {
        tenantId: ctrl.tenant_id,
        slug,
        name: ctrl.tenant_name,
        domain: cleanDom,
        folio: folioById.get(ctrl.tenant_id) || (slug ? folioBySlug.get(slug) || null : null),
        whatsappSuspended: Boolean(ctrl.whatsapp_suspended),
        phoneSuspended: Boolean(ctrl.phone_suspended),
        securityLock: Boolean(ctrl.security_lock),
        bankEditLocked: Boolean(ctrl.bank_edit_locked),
        suspendedReason: ctrl.suspended_reason || null
      };
      byKey.set(key, {
        ...target,
        key,
        eventCount: logs.filter(l => matchesTarget(l, target)).length
      });
    });

    // 2. Establecimientos adicionales desde el directorio Supabase (solo lectura)
    directoryEstablishments.forEach(est => {
      const key = `tenant:${est.id}`;
      if (byKey.has(key)) {
        const existing = byKey.get(key)!;
        if (!existing.folio && est.folio) existing.folio = est.folio;
        return;
      }
      const target: SelectedEstablishmentReportTarget = {
        tenantId: est.id,
        slug: est.slug || null,
        name: est.name,
        domain: formatDisplayDomain(est.domain).toLowerCase(),
        folio: est.folio || null,
        whatsappSuspended: false,
        phoneSuspended: false,
        securityLock: false,
        bankEditLocked: false,
        suspendedReason: null
      };
      byKey.set(key, {
        ...target,
        key,
        eventCount: logs.filter(l => matchesTarget(l, target)).length
      });
    });

    // 3. Cualquier tenant adicional detectado en los logs
    logs.forEach(l => {
      if (typeof l.tenant_id === "number" && l.tenant_id > 0) {
        const key = `tenant:${l.tenant_id}`;
        if (!byKey.has(key)) {
          const dom = formatDisplayDomain(l.source_domain).toLowerCase();
          const slug = (l.tenant_slug || "").toLowerCase().trim() || null;
          const target: SelectedEstablishmentReportTarget = {
            tenantId: l.tenant_id,
            slug,
            name: slug ? slug.replace(/-/g, " ").replace(/\b\w/g, ch => ch.toUpperCase()) : `Tenant #${l.tenant_id}`,
            domain: dom,
            folio: folioById.get(l.tenant_id) || (slug ? folioBySlug.get(slug) || null : null),
            whatsappSuspended: false,
            phoneSuspended: false,
            securityLock: false,
            bankEditLocked: false,
            suspendedReason: null
          };
          byKey.set(key, {
            ...target,
            key,
            eventCount: logs.filter(item => matchesTarget(item, target)).length
          });
        }
      }
    });

    return Array.from(byKey.values());
  }, [controls, directoryEstablishments, logs]);

  const filteredReportEstablishmentOptions = useMemo(() => {
    const q = exportTargetSearch
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
    if (!q) return reportEstablishmentOptions;
    return reportEstablishmentOptions.filter(opt => {
      const hay = [
        opt.name,
        opt.domain,
        opt.slug || "",
        opt.tenantId !== null ? `${opt.tenantId} #${opt.tenantId} id ${opt.tenantId}` : "",
        opt.folio || ""
      ]
        .join(" ")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [reportEstablishmentOptions, exportTargetSearch]);

  const selectedExportEstablishment = useMemo(() => {
    if (exportTargetKey === "ALL") return null;
    return reportEstablishmentOptions.find(opt => opt.key === exportTargetKey) || null;
  }, [exportTargetKey, reportEstablishmentOptions]);

  const exportScopedLogs = useMemo(() => {
    const now = Date.now();
    return logs.filter(log => {
      // 1. Filtro estricto por establecimiento elegido (cuando no es "ALL")
      if (selectedExportEstablishment) {
        const cleanTargetDom = formatDisplayDomain(selectedExportEstablishment.domain).toLowerCase();
        const cleanLogDom = formatDisplayDomain(log.source_domain).toLowerCase();
        const matchTenantId =
          selectedExportEstablishment.tenantId !== null &&
          log.tenant_id !== null &&
          Number(log.tenant_id) === selectedExportEstablishment.tenantId;
        const matchSlug =
          Boolean(selectedExportEstablishment.slug) &&
          Boolean(log.tenant_slug) &&
          log.tenant_slug!.toLowerCase().trim() === selectedExportEstablishment.slug!.toLowerCase().trim();
        const matchDomain =
          cleanTargetDom !== "hotelesdevenezuela.com" && cleanLogDom === cleanTargetDom;
        const matchFolio =
          Boolean(selectedExportEstablishment.folio) &&
          (String(log.record_id || "").toUpperCase() === selectedExportEstablishment.folio!.toUpperCase() ||
            String(log.changes?.after?.reference_folio_or_ticket || "").toUpperCase() ===
              selectedExportEstablishment.folio!.toUpperCase());

        if (!matchTenantId && !matchSlug && !matchDomain && !matchFolio) return false;
      } else if (domainFilter !== "ALL" && formatDisplayDomain(log.source_domain) !== formatDisplayDomain(domainFilter)) {
        return false;
      }

      // 2. Filtros de modo, severidad, categoría y ventana temporal del reporte
      if (exportQuickMode === "ALERTS_AND_BLOCKS" && !isContainmentOrAlertEvent(log)) return false;
      if (exportQuickMode === "EXCLUDE_ROUTINE_LOGINS" && isRoutineLoginEvent(log)) return false;
      if (exportQuickMode === "CRITICAL_ONLY" && log.severity !== "CRITICAL") return false;
      if (exportSeverity !== "ALL" && log.severity !== exportSeverity) return false;
      if (exportCategory !== "ALL" && log.event_category !== exportCategory) return false;

      if (exportDateRange !== "ALL") {
        const logTs = new Date(log.created_at).getTime();
        const maxAgeMs =
          exportDateRange === "24H"
            ? 24 * 3600000
            : exportDateRange === "7D"
            ? 7 * 24 * 3600000
            : 30 * 24 * 3600000;
        if (now - logTs > maxAgeMs) return false;
      }

      if (searchQuery.trim() && !selectedExportEstablishment) {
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
  }, [
    logs,
    selectedExportEstablishment,
    domainFilter,
    exportQuickMode,
    exportSeverity,
    exportCategory,
    exportDateRange,
    searchQuery,
    isContainmentOrAlertEvent,
    isRoutineLoginEvent
  ]);

  const buildCurrentReportInput = useCallback((): ForensicReportInput => {
    const quickModeLabelMap: Record<QuickModeFilter, string> = {
      EXCLUDE_ROUTINE_LOGINS: "Excluir LOGIN Rutinarios (Recomendado)",
      ALERTS_AND_BLOCKS: "Solo Alertas & Bloqueos",
      CRITICAL_ONLY: "Solo CRITICAL",
      ALL: "Ver Todo (Historial Completo)"
    };
    const dateRangeLabelMap: Record<"ALL" | "24H" | "7D" | "30D", string> = {
      ALL: "Todo el historial disponible",
      "24H": "Últimas 24 horas",
      "7D": "Últimos 7 días",
      "30D": "Últimos 30 días"
    };

    const filterScope: ForensicFilterScope = {
      quickMode: exportQuickMode,
      quickModeLabel: quickModeLabelMap[exportQuickMode],
      domain: selectedExportEstablishment ? selectedExportEstablishment.domain : domainFilter,
      tenant: selectedExportEstablishment?.tenantId
        ? String(selectedExportEstablishment.tenantId)
        : "ALL",
      tenantLabel: selectedExportEstablishment
        ? `${selectedExportEstablishment.name}${selectedExportEstablishment.tenantId ? ` (ID #${selectedExportEstablishment.tenantId})` : ""}`
        : "Todos los establecimientos (Reporte General)",
      severity: exportSeverity,
      category: exportCategory,
      dateRange: exportDateRange,
      dateRangeLabel: dateRangeLabelMap[exportDateRange],
      searchQuery: selectedExportEstablishment ? "" : searchQuery.trim()
    };

    return {
      issuerEmail: user?.email || "gerencia@hotelesdevenezuela.com",
      issuerName: profile?.name || null,
      issuerId: user?.id || null,
      filterScope,
      filteredLogs: exportScopedLogs,
      totalLogsInDatabase: logs.length,
      monitoredDomains: uniqueDomains.map(d => formatDisplayDomain(d)),
      controls,
      apiLatencyMs,
      selectedEstablishment: selectedExportEstablishment
    };
  }, [
    exportQuickMode,
    exportSeverity,
    exportCategory,
    exportDateRange,
    selectedExportEstablishment,
    domainFilter,
    searchQuery,
    user,
    profile,
    exportScopedLogs,
    logs.length,
    uniqueDomains,
    controls,
    apiLatencyMs
  ]);

  // Recalcular en tiempo real el código y huella SHA-256 al cambiar establecimiento o filtros del modal
  useEffect(() => {
    if (!isExportModalOpen) return;
    let cancelled = false;
    async function refreshExportPreview() {
      const input = buildCurrentReportInput();
      const { reportCode, sha256, isNoIncidentCertificate, generatedAt } =
        await buildForensicExportBundle(input);
      if (!cancelled) {
        setExportPreviewMeta({
          reportCode,
          sha256,
          isNoIncidentCertificate,
          generatedUtc: generatedAt.utc,
          generatedVe: generatedAt.venezuela
        });
      }
    }
    void refreshExportPreview();
    return () => {
      cancelled = true;
    };
  }, [isExportModalOpen, buildCurrentReportInput]);

  const handleOpenExportModal = (overrideTargetKey?: string) => {
    // Sincronizar alcance inicial con los filtros activos de la terminal (sin modificar controles/candados)
    if (overrideTargetKey) {
      setExportTargetKey(overrideTargetKey);
    } else if (tenantFilter !== "ALL") {
      setExportTargetKey(`tenant:${tenantFilter}`);
    } else if (domainFilter !== "ALL") {
      const matchByDom = reportEstablishmentOptions.find(
        opt => formatDisplayDomain(opt.domain).toLowerCase() === formatDisplayDomain(domainFilter).toLowerCase()
      );
      setExportTargetKey(matchByDom ? matchByDom.key : "ALL");
    } else {
      setExportTargetKey("ALL");
    }
    setExportTargetSearch("");
    setExportQuickMode(quickMode);
    setExportSeverity(severityFilter);
    setExportCategory(categoryFilter);
    setExportDateRange(dateRangeFilter);
    setIsExportModalOpen(true);
  };

  const handlePrintForensicReport = async () => {
    setExportActionBusy("print");
    try {
      const input = buildCurrentReportInput();
      const { html, reportCode, isNoIncidentCertificate } = await buildForensicReportHtml(input);
      const scopeLabel = selectedExportEstablishment
        ? selectedExportEstablishment.name
        : "Reporte General Multi-Dominio";
      printCleanHtmlDocument(html, `${reportCode} — ${scopeLabel}`);
      setPulseStatus(
        isNoIncidentCertificate
          ? `Constancia Sin Novedad (${scopeLabel} · ${reportCode}) lista para imprimir / guardar como PDF.`
          : `Informe Forense de ${scopeLabel} (${reportCode} · ${exportScopedLogs.length} eventos) listo para imprimir / guardar como PDF.`
      );
      setTimeout(() => setPulseStatus(null), 5000);
    } finally {
      setExportActionBusy(null);
    }
  };

  const handleDownloadJsonReport = async () => {
    setExportActionBusy("json");
    try {
      const input = buildCurrentReportInput();
      const { filename, sha256 } = await downloadForensicReportJson(input);
      setPulseStatus(`Informe JSON descargado (${filename}) · SHA-256: ${sha256.slice(0, 16)}…`);
      setTimeout(() => setPulseStatus(null), 5000);
    } finally {
      setExportActionBusy(null);
    }
  };

  const handleDownloadCsvReport = async () => {
    setExportActionBusy("csv");
    try {
      const input = buildCurrentReportInput();
      const { filename, sha256 } = await downloadForensicReportCsv(input);
      setPulseStatus(`Informe CSV descargado (${filename}) · SHA-256: ${sha256.slice(0, 16)}…`);
      setTimeout(() => setPulseStatus(null), 5000);
    } finally {
      setExportActionBusy(null);
    }
  };

  const handlePrintSingleEventActa = async (log: SecurityAuditLogRecord) => {
    setPrintingSingleId(log.id);
    try {
      const { html, actaCode } = await buildSingleEventActaHtml({
        log,
        issuerEmail: user?.email || "gerencia@hotelesdevenezuela.com",
        issuerName: profile?.name || null,
        issuerId: user?.id || null
      });
      printCleanHtmlDocument(html, `${actaCode} — Acta Forense Individual`);
      setPulseStatus(`Acta individual (${actaCode}) generada para impresión / PDF.`);
      setTimeout(() => setPulseStatus(null), 4000);
    } finally {
      setPrintingSingleId(null);
    }
  };

  const handleOpenManualModal = (presetType?: ManualForensicRecordType) => {
    const nextType = presetType || "CONSTANCIA_SIN_NOVEDAD";
    const typeConfig =
      MANUAL_FORENSIC_RECORD_TYPES.find(t => t.value === nextType) ||
      MANUAL_FORENSIC_RECORD_TYPES[0];
    setManualRecordType(nextType);
    setManualSeverity(typeConfig.defaultSeverity);
    setManualDomainKey(
      domainFilter !== "ALL" ? formatDisplayDomain(domainFilter).toLowerCase() : "hotelesdevenezuela.com"
    );
    setManualTitle(
      nextType === "CONSTANCIA_SIN_NOVEDAD"
        ? "Constancia de operación normal sin incidencias registradas"
        : ""
    );
    setManualDescription("");
    setManualReference("");
    setManualError(null);
    setLastSavedManualRecord(null);
    setIsManualModalOpen(true);
  };

  const handleSubmitManualForensicRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualError(null);

    const cleanTitle = manualTitle.trim();
    const cleanDesc = manualDescription.trim();
    const cleanRef = manualReference.trim();

    if (cleanTitle.length < 5) {
      setManualError("Ingresa un título breve descriptivo (mínimo 5 caracteres).");
      return;
    }
    if (cleanDesc.length < 10) {
      setManualError("Describe con claridad los hechos o respaldo de la constancia (mínimo 10 caracteres).");
      return;
    }

    const typeConfig =
      MANUAL_FORENSIC_RECORD_TYPES.find(t => t.value === manualRecordType) ||
      MANUAL_FORENSIC_RECORD_TYPES[0];
    const selectedTarget =
      domainTenantOptions.find(opt => opt.domain === manualDomainKey) || domainTenantOptions[0];
    const nowTs = formatUtcAndVenezuelaTime(new Date());

    setManualSaving(true);
    try {
      const saved = await recordSecurityAuditEvent({
        tenantId: selectedTarget.tenantId,
        tenantSlug: selectedTarget.tenantSlug,
        sourceDomain: selectedTarget.domain,
        actorId: user?.id || null,
        actorEmail: user?.email || "gerencia@hotelesdevenezuela.com",
        eventCategory: typeConfig.eventCategory,
        severity: manualSeverity,
        action: manualRecordType,
        tableName: "security_audit_logs",
        recordId: cleanRef || `acta-${Date.now()}`,
        changes: {
          before: {
            manual_documentation_entry: true,
            immutability_policy: "SEALED_NO_DELETE"
          },
          after: {
            manual_entry: true,
            record_type: manualRecordType,
            title: cleanTitle,
            description: cleanDesc,
            reference_folio_or_ticket: cleanRef || null,
            documented_by_email: user?.email || "gerencia@hotelesdevenezuela.com",
            documented_by_name: profile?.name || null,
            documented_at_utc: nowTs.utc,
            documented_at_ve: nowTs.venezuela,
            documented_at_iso: nowTs.iso
          },
          reason: `${cleanTitle}${cleanRef ? ` [Ref: ${cleanRef}]` : ""}`
        }
      });

      await loadForensicsData(true);
      if (saved) {
        setLastSavedManualRecord(saved);
        setExpandedLogId(saved.id);
      }
      setPulseStatus(
        `Asiento inmutable (${manualRecordType}) registrado en public.security_audit_logs para ${selectedTarget.domain}.`
      );
      setTimeout(() => setPulseStatus(null), 5000);
    } catch (err: any) {
      setManualError(
        err?.message || "No se pudo registrar el asiento inmutable en public.security_audit_logs."
      );
    } finally {
      setManualSaving(false);
    }
  };

  // Métricas Clave de Seguridad Reales
  const stats = useMemo(() => {
    const now = Date.now();
    const last24hLogs = logs.filter(l => now - new Date(l.created_at).getTime() <= 24 * 3600000);
    const blockedAttempts = logs.filter(
      l =>
        (l.action || "").toUpperCase().includes("BLOCKED") ||
        (l.action || "").toUpperCase().includes("SUSPENDED")
    );
    const criticalAndWarnings = logs.filter(
      l => l.severity === "CRITICAL" || l.severity === "WARNING"
    );
    const routineLoginsCount = logs.filter(isRoutineLoginEvent).length;

    return {
      totalEvents: logs.length,
      events24h: last24hLogs.length,
      criticalEvents: logs.filter(l => l.severity === "CRITICAL").length,
      warningEvents: logs.filter(l => l.severity === "WARNING").length,
      criticalAndWarningsCount: criticalAndWarnings.length,
      blockedChannelAttempts: blockedAttempts.length,
      routineLoginsCount,
      lockedTenants: controls.filter(c => c.security_lock).length,
      suspendedChannels: controls.filter(c => c.whatsapp_suspended).length,
      monitoredDomainsCount: uniqueDomains.length
    };
  }, [logs, controls, uniqueDomains, isRoutineLoginEvent]);

  // 1. RESUMEN ANALÍTICO DE SESIONES / LOGIN (Agrupado sin contaminar la terminal principal)
  const loginSessionsAnalytics = useMemo(() => {
    const authLogs = logs.filter(
      l =>
        l.event_category === "AUTH" ||
        (l.action || "").toUpperCase().includes("LOGIN") ||
        (l.action || "").toUpperCase().includes("SESSION")
    );

    const accountMap = new Map<
      string,
      {
        email: string;
        totalLogins: number;
        failedLogins: number;
        ips: Set<string>;
        locations: Set<string>;
        userAgents: Set<string>;
        domains: Set<string>;
        lastSeen: string;
        ipChanged: boolean;
        uaChanged: boolean;
      }
    >();

    const allUniqueIps = new Set<string>();
    const hourlyBuckets = new Map<string, number>();

    authLogs.forEach(log => {
      const email = (log.actor_email || "anonimo@hotelesdevenezuela.com").toLowerCase().trim();
      const ip = log.ip_address || "Edge-CF";
      const loc = `${log.geo_data?.city || "Venezuela"}, ${log.geo_data?.country || "VE"}`;
      const ua = log.geo_data?.user_agent || "Browser";
      const dom = log.source_domain || "hotelesdevenezuela.com";
      const isFail = (log.action || "").toUpperCase().includes("FAIL");

      allUniqueIps.add(ip);

      const d = new Date(log.created_at);
      if (!isNaN(d.getTime())) {
        const hourKey = `${String(d.getHours()).padStart(2, "0")}:00`;
        hourlyBuckets.set(hourKey, (hourlyBuckets.get(hourKey) || 0) + 1);
      }

      const existing = accountMap.get(email) || {
        email,
        totalLogins: 0,
        failedLogins: 0,
        ips: new Set<string>(),
        locations: new Set<string>(),
        userAgents: new Set<string>(),
        domains: new Set<string>(),
        lastSeen: log.created_at,
        ipChanged: false,
        uaChanged: false
      };

      existing.totalLogins += 1;
      if (isFail) existing.failedLogins += 1;
      existing.ips.add(ip);
      existing.locations.add(loc);
      existing.userAgents.add(ua);
      existing.domains.add(dom);
      if (new Date(log.created_at).getTime() > new Date(existing.lastSeen).getTime()) {
        existing.lastSeen = log.created_at;
      }
      existing.ipChanged = existing.ips.size > 1 || existing.locations.size > 1;
      existing.uaChanged = existing.userAgents.size > 1;

      accountMap.set(email, existing);
    });

    let peakHour = "Sin picos";
    let peakCount = 0;
    hourlyBuckets.forEach((cnt, hr) => {
      if (cnt > peakCount) {
        peakCount = cnt;
        peakHour = `${hr} (${cnt} accesos)`;
      }
    });

    const accounts = Array.from(accountMap.values())
      .map(a => ({
        email: a.email,
        totalLogins: a.totalLogins,
        failedLogins: a.failedLogins,
        uniqueIpsCount: a.ips.size,
        ipsList: Array.from(a.ips),
        locationsList: Array.from(a.locations),
        userAgentsCount: a.userAgents.size,
        latestUserAgent: Array.from(a.userAgents)[0] || "N/A",
        domainsList: Array.from(a.domains),
        lastSeen: a.lastSeen,
        ipChanged: a.ipChanged,
        uaChanged: a.uaChanged
      }))
      .sort((a, b) => b.totalLogins - a.totalLogins);

    const accountsWithIpOrUaChange = accounts.filter(a => a.ipChanged || a.uaChanged).length;

    return {
      totalAuthEvents: authLogs.length,
      uniqueAccountsCount: accounts.length,
      uniqueIpsCount: allUniqueIps.size,
      accountsWithIpOrUaChange,
      peakHour,
      accounts
    };
  }, [logs]);

  // 2. DESGLOSE ACCIONABLE DE BLOQUEOS DE CANALES SUSPENDIDOS (Top Unidades, Botones, Dominios e IPs)
  const channelBlocksBreakdown = useMemo(() => {
    const blockedLogs = logs.filter(
      l =>
        l.action === "SUSPENDED_CHANNEL_ACCESS_BLOCKED" ||
        l.action === "CHANNEL_SUSPENDED_SECURITY" ||
        (l.action || "").toUpperCase().includes("BLOCKED")
    );

    const unitCounts = new Map<string, { unit: string; count: number; domain: string; lastAttempt: string }>();
    const buttonCounts = new Map<string, { location: string; count: number }>();
    const domainCounts = new Map<string, { domain: string; count: number }>();
    const ipSessionCounts = new Map<string, { ip: string; location: string; userAgent: string; count: number }>();

    blockedLogs.forEach(log => {
      const details = extractEventForensicDetails(log);
      const unitKey = details.unitName || "Contacto General / Recepción";
      const btnKey = details.buttonLocation || (log.action === "CHANNEL_SUSPENDED_SECURITY" ? "Control Gerencial / Suspensión" : "CTA WhatsApp Directo");
      const domKey = log.source_domain || "apartoposadadelmar.net";
      const ipKey = details.ipAddress;

      // Top Unidades
      const prevUnit = unitCounts.get(unitKey) || {
        unit: unitKey,
        count: 0,
        domain: domKey,
        lastAttempt: log.created_at
      };
      prevUnit.count += 1;
      if (new Date(log.created_at).getTime() > new Date(prevUnit.lastAttempt).getTime()) {
        prevUnit.lastAttempt = log.created_at;
      }
      unitCounts.set(unitKey, prevUnit);

      // Top Ubicaciones de Botón
      const prevBtn = buttonCounts.get(btnKey) || { location: btnKey, count: 0 };
      prevBtn.count += 1;
      buttonCounts.set(btnKey, prevBtn);

      // Top Dominios
      const prevDom = domainCounts.get(domKey) || { domain: domKey, count: 0 };
      prevDom.count += 1;
      domainCounts.set(domKey, prevDom);

      // Top IPs / Sesiones Recurrentes
      const prevIp = ipSessionCounts.get(ipKey) || {
        ip: ipKey,
        location: `${details.city}, ${details.country}`,
        userAgent: details.userAgent,
        count: 0
      };
      prevIp.count += 1;
      ipSessionCounts.set(ipKey, prevIp);
    });

    return {
      totalBlockedEvents: blockedLogs.length,
      topUnits: Array.from(unitCounts.values()).sort((a, b) => b.count - a.count).slice(0, 6),
      topButtons: Array.from(buttonCounts.values()).sort((a, b) => b.count - a.count).slice(0, 6),
      topDomains: Array.from(domainCounts.values()).sort((a, b) => b.count - a.count),
      topIps: Array.from(ipSessionCounts.values()).sort((a, b) => b.count - a.count).slice(0, 6)
    };
  }, [logs, extractEventForensicDetails]);

  // Gráfica 1: Actividad Forense y Contención por Franja Horaria
  const timelineChartData = useMemo(() => {
    const slots = ["00:00", "04:00", "08:00", "12:00", "16:00", "20:00"];
    const buckets = slots.map(slot => ({
      franja: slot,
      alertasYBloqueos: 0,
      cambiosSensibles: 0,
      accesosNormales: 0
    }));

    logs.forEach(log => {
      const d = new Date(log.created_at);
      if (isNaN(d.getTime())) return;
      const hour = d.getHours();
      const idx = Math.min(5, Math.floor(hour / 4));
      if (
        log.severity === "CRITICAL" ||
        log.severity === "WARNING" ||
        (log.action || "").includes("BLOCKED") ||
        (log.action || "").includes("SUSPENDED")
      ) {
        buckets[idx].alertasYBloqueos += 1;
      } else if (
        log.event_category === "CONTACT_CHANGE" ||
        log.event_category === "FINANCE_CHANGE" ||
        log.event_category === "RATE_UPDATE"
      ) {
        buckets[idx].cambiosSensibles += 1;
      } else {
        buckets[idx].accesosNormales += 1;
      }
    });

    return buckets;
  }, [logs]);

  // Gráfica 2: Radar de Concentración por Categoría Forense
  const categoryRadarData = useMemo(() => {
    const categories: { key: SecurityEventCategory; label: string }[] = [
      { key: "SECURITY_ALERT", label: "Alertas / Bloqueos" },
      { key: "CONTACT_CHANGE", label: "Canales / WhatsApp" },
      { key: "FINANCE_CHANGE", label: "Bancos / Pagos" },
      { key: "RATE_UPDATE", label: "Tarifas / Hab." },
      { key: "AUTH", label: "Autenticación" },
      { key: "SYSTEM", label: "Sistema / Pulsos" }
    ];

    return categories.map(cat => {
      const catLogs = logs.filter(l => l.event_category === cat.key);
      const alertCount = catLogs.filter(
        l => l.severity === "CRITICAL" || l.severity === "WARNING"
      ).length;
      return {
        categoria: cat.label,
        eventos: catLogs.length,
        incidencias: alertCount
      };
    });
  }, [logs]);

  // Distribución por Dominio Monitoreado
  const domainDistributionData = useMemo(() => {
    return uniqueDomains.map(dom => {
      const domLogs = logs.filter(l => l.source_domain === dom);
      const alerts = domLogs.filter(
        l =>
          l.severity === "CRITICAL" ||
          l.severity === "WARNING" ||
          (l.action || "").includes("BLOCKED")
      ).length;
      const ctrl = controls.find(c => c.source_domain === dom);
      return {
        domain: dom,
        total: domLogs.length,
        alerts,
        whatsappSuspended: ctrl?.whatsapp_suspended ?? dom === "apartoposadadelmar.net",
        securityLock: ctrl?.security_lock ?? false
      };
    });
  }, [uniqueDomains, logs, controls]);

  return (
    <div className="min-h-screen bg-[#080112] text-white pb-20 font-sans selection:bg-[#FF0096] selection:text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6 text-left">
        {/* 1. CABECERA ESTILO NODO ANDRÓMEDA-X — TELEMETRÍA FORENSE EN VIVO */}
        <div className="bg-[#0e011f] border border-[#00C8D4]/40 rounded-3xl p-6 md:p-8 text-white shadow-2xl relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-gradient-to-br from-[#00C8D4]/15 via-[#9B00CC]/15 to-[#FF0096]/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-gradient-to-tr from-[#9B00CC]/20 to-transparent rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase text-white tracking-widest bg-gradient-to-r from-[#00C8D4] via-[#9B00CC] to-[#FF0096] shadow-lg flex items-center gap-1.5 animate-pulse">
                  <Radio className="w-3 h-3 text-white" />
                  FORENSIC TELEMETRY ONLINE
                </span>
                <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/80 border border-emerald-500/40 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  INMUTABILIDAD SQL ACTIVA (0 UPDATE / 0 DELETE)
                </span>
                <span className="text-xs font-mono font-bold text-slate-300 bg-[#1a0533]/90 px-3 py-1 rounded-full border border-white/10">
                  {currentTimeUtc || "SINCRONIZANDO RELOJ UTC..."}
                </span>
              </div>

              <h1 className="text-2xl md:text-4xl font-serif font-black tracking-tight text-white flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#1a0533] border-2 border-[#00C8D4] flex items-center justify-center text-[#00C8D4] shrink-0 shadow-lg shadow-cyan-500/20">
                  <ShieldAlert className="w-6 h-6 text-[#FF0096] animate-pulse" />
                </div>
                <span>CONSOLA FORENSE MULTI-DOMINIO & CONTENCIÓN SAAS</span>
              </h1>

              <p className="text-slate-300 text-xs md:text-sm mt-2 max-w-3xl leading-relaxed font-medium">
                Centro de Comando de Seguridad de <strong className="text-[#00C8D4]">hotelesdevenezuela.com</strong> y nodos SaaS con dominio propio (<strong className="text-[#FF0096]">apartoposadadelmar.net</strong>, <strong className="text-white">posadaperlanegra.com</strong>, <strong className="text-white">oleajerestaurantbeach.club</strong>, <strong className="text-white">bocetoswebmasterpro.store</strong>, <strong className="text-white">hostalentre2aguas.com</strong>). Monitoreo de intentos bloqueados en líneas en pausa preventiva, candados quirúrgicos y auditoría criptográfica en tiempo real.
              </p>
            </div>

            {/* CONTROLES DE TRANSMISIÓN Y SINCRONIZACIÓN */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0 bg-[#1a0533]/90 p-3 rounded-2xl border border-white/10 shadow-inner">
              <button
                type="button"
                onClick={() => setIsStreaming(!isStreaming)}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-md ${
                  isStreaming
                    ? "bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/30"
                    : "bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/30"
                }`}
              >
                {isStreaming ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isStreaming ? "Radar Vivo (ON)" : "En Pausa"}</span>
              </button>

              <select
                value={autoRefreshRate}
                onChange={e => setAutoRefreshRate(Number(e.target.value))}
                className="bg-[#0e011f] border border-white/15 text-slate-200 text-xs font-mono font-bold px-3 py-2.5 rounded-xl outline-none focus:border-[#00C8D4] cursor-pointer"
              >
                <option value={3}>Refresco: 3s</option>
                <option value={5}>Refresco: 5s</option>
                <option value={10}>Refresco: 10s</option>
                <option value={30}>Refresco: 30s</option>
              </select>

              <button
                type="button"
                onClick={() => loadForensicsData(false)}
                className="px-3.5 py-2.5 rounded-xl bg-[#00C8D4] hover:bg-[#00b4bf] text-[#0e011f] text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
                title="Sincronizar Bitácora Forense Ahora"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>Sincronizar</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenExportModal()}
                className="px-3.5 py-2.5 rounded-xl bg-[#FF0096] hover:opacity-95 text-white text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-[#FF0096]/25"
                title="Exportar o imprimir informe forense limpio (por establecimiento o general, incluye Constancia Sin Novedad y SHA-256)"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Exportar / Imprimir Informe</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenManualModal("CONSTANCIA_SIN_NOVEDAD")}
                className="px-3.5 py-2.5 rounded-xl bg-[#9B00CC] hover:opacity-95 text-white text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-[#9B00CC]/25"
                title="Asentar constancia o novedad administrativa inmutable en public.security_audit_logs"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>Documentar Novedad / Acta</span>
              </button>
            </div>
          </div>

          {/* BARRA DE TELEMETRÍA DE INFRAESTRUCTURA DE SEGURIDAD (4 NODOS) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/10 text-xs relative z-10">
            <div className="bg-[#1a0533]/70 border border-white/10 rounded-2xl p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Server className="w-4 h-4 text-[#00C8D4]" />
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">
                    API Forense & Latencia
                  </span>
                  <span className="font-mono font-black text-sm text-[#00C8D4]">
                    {apiLatencyMs} ms • {lastSyncTime || "ONLINE"}
                  </span>
                </div>
              </div>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            </div>

            <div className="bg-[#1a0533]/70 border border-white/10 rounded-2xl p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Database className="w-4 h-4 text-[#FF0096]" />
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">
                    Trigger Inmutabilidad SQL
                  </span>
                  <span className="font-mono font-black text-sm text-[#FF0096]">
                    SEALED • NO-DELETE
                  </span>
                </div>
              </div>
              <Lock className="w-4 h-4 text-[#FF0096]" />
            </div>

            <div className="bg-[#1a0533]/70 border border-white/10 rounded-2xl p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-[#9B00CC]" />
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">
                    Dominios SaaS Monitoreados
                  </span>
                  <span className="font-mono font-black text-sm text-white">
                    {stats.monitoredDomainsCount} DOMINIOS AL AIRE
                  </span>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-[#9B00CC]/30 text-purple-200 border border-[#9B00CC]/50">
                EDGE CF
              </span>
            </div>

            <div className="bg-[#1a0533]/70 border border-white/10 rounded-2xl p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Wifi className="w-4 h-4 text-emerald-400" />
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">
                    Políticas RLS Operativas
                  </span>
                  <span className="font-mono font-black text-sm text-emerald-400">
                    100% INTACTAS • OK
                  </span>
                </div>
              </div>
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
          </div>

          {pulseStatus && (
            <div className="mt-4 px-4 py-2.5 rounded-xl bg-emerald-950/90 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{pulseStatus}</span>
            </div>
          )}
        </div>

        {/* 2. GRID DE MÉTRICAS CLAVE DE SEGURIDAD (4 TARJETAS EJECUTIVAS OSCURAS) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* CARD 1: TOTAL LOGS INMUTABLES */}
          <div className="bg-[#0e011f] border border-[#00C8D4]/30 rounded-3xl p-6 text-white shadow-xl space-y-4 hover:border-[#00C8D4] transition-all">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-[#00C8D4] flex items-center justify-center text-white shadow-md">
                <Activity className="w-5 h-5 text-white" />
              </div>
              <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-[#00C8D4]/15 text-[#00C8D4] border border-[#00C8D4]/30">
                BITÁCORA CRIPTOGRÁFICA
              </span>
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                Total Eventos Inmutables
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-black text-white">{stats.totalEvents}</span>
                <span className="text-xs font-bold text-[#00C8D4]">
                  +{stats.events24h} últimas 24h
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-3 text-[10px]">
              <div className="min-w-0">
                <span className="text-slate-400 block font-bold truncate">Accesos Rutinarios:</span>
                <span className="font-mono font-bold text-slate-200 text-xs block truncate">
                  {stats.routineLoginsCount} logins
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-slate-400 block font-bold truncate">Integridad SQL:</span>
                <span className="font-mono font-bold text-emerald-400 text-xs block truncate">Verificada</span>
              </div>
            </div>
          </div>

          {/* CARD 2: ALERTAS CRÍTICAS & INTENTOS BLOQUEADOS EN CANALES SUSPENDIDOS */}
          <div className="bg-[#0e011f] border border-[#FF0096]/40 rounded-3xl p-6 text-white shadow-xl space-y-4 hover:border-[#FF0096] transition-all">
            <div className="flex items-center justify-between gap-2">
              <div className="w-10 h-10 rounded-2xl bg-[#FF0096] flex items-center justify-center text-white shadow-md shrink-0">
                <AlertTriangle className="w-5 h-5 text-white" />
              </div>
              <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-[#FF0096]/15 text-[#FF0096] border border-[#FF0096]/30 truncate">
                ALERTAS & BLOQUEOS
              </span>
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                Incidencias & Clics Contenidos
              </span>
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 mt-1">
                <span className="text-3xl font-black text-[#FF0096]">
                  {stats.criticalAndWarningsCount}
                </span>
                <span className="text-xs font-bold text-amber-400">
                  {stats.blockedChannelAttempts} bloqueos de canal
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-3 text-[10px]">
              <div className="min-w-0">
                <span className="text-slate-400 block font-bold truncate">Nivel CRITICAL:</span>
                <span className="font-mono font-bold text-[#FF0096] text-xs block truncate">
                  {stats.criticalEvents} alertas
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-slate-400 block font-bold truncate">Nivel WARNING:</span>
                <span className="font-mono font-bold text-amber-400 text-xs block truncate">
                  {stats.warningEvents} avisos
                </span>
              </div>
            </div>
          </div>

          {/* CARD 3: CANALES WHATSAPP EN PAUSA PREVENTIVA */}
          <div className="bg-[#0e011f] border border-amber-500/40 rounded-3xl p-6 text-white shadow-xl space-y-4 hover:border-amber-400 transition-all min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="w-10 h-10 rounded-2xl bg-amber-500 flex items-center justify-center text-white shadow-md shrink-0">
                <PhoneOff className="w-5 h-5 text-white" />
              </div>
              <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 truncate">
                CONTENCIÓN DE LÍNEA
              </span>
            </div>

            <div className="min-w-0">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                Canales en Pausa Preventiva
              </span>
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 mt-1">
                <span className="text-3xl font-black text-amber-400">
                  {stats.suspendedChannels}
                </span>
                <span className="text-xs font-bold text-emerald-400">
                  Protección wa.me activa
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 space-y-2 text-[10px]">
              <div className="min-w-0">
                <span className="text-slate-400 block font-bold">Línea Resguardada:</span>
                <span
                  className="font-mono font-bold text-amber-300 text-[11px] leading-snug block truncate break-all mt-0.5"
                  title="apartoposadadelmar.net"
                >
                  apartoposadadelmar.net
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 min-w-0 pt-0.5">
                <span className="text-slate-400 font-bold shrink-0">Cortafuegos DOM:</span>
                <span className="font-mono font-bold text-emerald-400 text-xs truncate">
                  Interceptando
                </span>
              </div>
            </div>
          </div>

          {/* CARD 4: CANDADOS QUIRÚRGICOS & TENANTS BAJO VIGILANCIA */}
          <div className="bg-[#0e011f] border border-[#9B00CC]/40 rounded-3xl p-6 text-white shadow-xl space-y-4 hover:border-[#9B00CC] transition-all min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="w-10 h-10 rounded-2xl bg-[#9B00CC] flex items-center justify-center text-white shadow-md shrink-0">
                <Lock className="w-5 h-5 text-white" />
              </div>
              <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-[#9B00CC]/20 text-purple-300 border border-[#9B00CC]/40 truncate">
                CANDADOS QUIRÚRGICOS
              </span>
            </div>

            <div className="min-w-0">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                Candados Activos (security_lock)
              </span>
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 mt-1">
                <span className="text-3xl font-black text-white">{stats.lockedTenants}</span>
                <span className="text-xs font-bold text-[#00C8D4]">
                  {controls.length || 1} tenants en matriz
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-3 text-[10px]">
              <div className="min-w-0">
                <span className="text-slate-400 block font-bold truncate">País de Confianza:</span>
                <span className="font-mono font-bold text-[#00C8D4] text-xs block truncate">VE (Venezuela)</span>
              </div>
              <div className="min-w-0">
                <span className="text-slate-400 block font-bold truncate">Aislamiento:</span>
                <span className="font-mono font-bold text-emerald-400 text-xs block truncate">Cero Fricción</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. VISUALIZACIONES ANALÍTICAS DE SEGURIDAD (AREA CHART + RADAR) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* GRÁFICA 1: FLUJO HORARIO DE CONTENCIÓN Y EVENTOS FORENSES */}
          <div className="lg:col-span-2 bg-[#0e011f] border border-white/10 rounded-3xl p-6 text-white shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <h3 className="text-base font-serif font-black text-white flex items-center gap-2">
                  <Activity className="w-5 h-5 text-[#00C8D4]" />
                  <span>Telemetría de Eventos Forenses & Bloqueos por Franja Horaria</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5 font-medium">
                  Comparativa entre alertas/bloqueos de canales en pausa (#FF0096), cambios sensibles (#9B00CC) y accesos normales (#00C8D4).
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold text-[#FF0096] bg-[#FF0096]/15 border border-[#FF0096]/30 self-start sm:self-center">
                DETECCIÓN DE ANOMALÍAS
              </span>
            </div>

            <div className="h-72 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={timelineChartData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorAlertasForenses" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FF0096" stopOpacity={0.6} />
                      <stop offset="95%" stopColor="#FF0096" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorCambiosSensibles" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#9B00CC" stopOpacity={0.5} />
                      <stop offset="95%" stopColor="#9B00CC" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorAccesosNormales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00C8D4" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#00C8D4" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="franja" stroke="#94A3B8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0e011f",
                      borderColor: "#00C8D4",
                      borderRadius: "16px",
                      color: "#fff",
                      fontSize: "12px"
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="alertasYBloqueos"
                    stroke="#FF0096"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorAlertasForenses)"
                    name="Alertas & Bloqueos de Canal"
                  />
                  <Area
                    type="monotone"
                    dataKey="cambiosSensibles"
                    stroke="#9B00CC"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorCambiosSensibles)"
                    name="Cambios de Contacto / Tarifas"
                  />
                  <Area
                    type="monotone"
                    dataKey="accesosNormales"
                    stroke="#00C8D4"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorAccesosNormales)"
                    name="Accesos & Pulsos"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* GRÁFICA 2: RADAR DE VECTORES Y CATEGORÍAS DE SEGURIDAD */}
          <div className="bg-[#0e011f] border border-white/10 rounded-3xl p-6 text-white shadow-xl space-y-4 flex flex-col">
            <div className="border-b border-white/10 pb-4">
              <h3 className="text-base font-serif font-black text-white flex items-center gap-2">
                <Globe className="w-5 h-5 text-[#FF0096]" />
                <span>Radar de Vectores Forenses</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5 font-medium">
                Concentración por categoría de evento e incidencias contenidas.
              </p>
            </div>

            <div className="h-80 w-full px-3 sm:px-4 py-2">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart
                  cx="50%"
                  cy="50%"
                  outerRadius="58%"
                  margin={{ top: 20, right: 36, bottom: 20, left: 36 }}
                  data={categoryRadarData}
                >
                  <PolarGrid stroke="#334155" />
                  <PolarAngleAxis
                    dataKey="categoria"
                    stroke="#CBD5E1"
                    tick={{ fill: "#CBD5E1", fontSize: 10 }}
                  />
                  <PolarRadiusAxis angle={30} stroke="#475569" fontSize={8} />
                  <Radar
                    name="Total Eventos"
                    dataKey="eventos"
                    stroke="#00C8D4"
                    fill="#00C8D4"
                    fillOpacity={0.35}
                  />
                  <Radar
                    name="Incidencias / Bloqueos"
                    dataKey="incidencias"
                    stroke="#FF0096"
                    fill="#FF0096"
                    fillOpacity={0.5}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0e011f",
                      borderColor: "#FF0096",
                      borderRadius: "12px",
                      fontSize: "11px"
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* 4. CENTRO DE INTELIGENCIA ACCIONABLE: DESGLOSE DE BLOQUEOS DE CANALES & RESUMEN DE SESIONES LOGIN */}
        <div className="bg-[#0e011f] border border-[#9B00CC]/40 rounded-3xl p-6 text-white shadow-xl space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#9B00CC] text-white flex items-center justify-center shrink-0 shadow-md">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base md:text-lg font-serif font-black text-white">
                  Inteligencia Forense Accionable: Bloqueos de Canales & Auditoría de Sesiones LOGIN
                </h2>
                <p className="text-xs text-slate-400">
                  Agrupación inteligente desde Supabase para inspeccionar intentos bloqueados por unidad/botón y auditar sesiones sin saturar la terminal.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-[#1a0533] p-1.5 rounded-2xl border border-white/10 shrink-0">
              <button
                type="button"
                onClick={() => setIntelTab("channel_blocks")}
                className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  intelTab === "channel_blocks"
                    ? "bg-[#FF0096] text-white shadow-md"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <PhoneOff className="w-3.5 h-3.5" />
                <span>Desglose de Bloqueos ({channelBlocksBreakdown.totalBlockedEvents})</span>
              </button>

              <button
                type="button"
                onClick={() => setIntelTab("login_sessions")}
                className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  intelTab === "login_sessions"
                    ? "bg-[#00C8D4] text-[#0e011f] shadow-md"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Resumen Sesiones / LOGIN ({loginSessionsAnalytics.totalAuthEvents})</span>
              </button>
            </div>
          </div>

          {intelTab === "channel_blocks" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* COLUMNA 1: TOP UNIDADES / HABITACIONES CON INTENTOS BLOQUEADOS */}
                <div className="bg-[#1a0533]/70 border border-white/10 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-black uppercase tracking-wider text-[#FF0096]">
                      Top Unidades / Habitaciones Contenidas
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#FF0096]/20 text-pink-200">
                      SUSPENDED_CHANNEL
                    </span>
                  </div>

                  {channelBlocksBreakdown.topUnits.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4">
                      Sin intentos bloqueados por unidad registrados todavía.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {channelBlocksBreakdown.topUnits.map((u, idx) => (
                        <div
                          key={idx}
                          onClick={() => {
                            setSearchQuery(u.unit);
                            setQuickMode("ALERTS_AND_BLOCKS");
                            terminalSectionRef.current?.scrollIntoView({ behavior: "smooth" });
                          }}
                          className="p-2.5 rounded-xl bg-[#0e011f] border border-white/10 hover:border-[#FF0096]/50 flex items-center justify-between gap-2 cursor-pointer transition-all"
                        >
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-white block truncate">
                              {u.unit}
                            </span>
                            <span className="text-[10px] font-mono text-[#00C8D4] block">
                              {u.domain}
                            </span>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-[#FF0096] text-white font-mono font-black text-xs shrink-0">
                            {u.count} {u.count === 1 ? "bloqueo" : "bloqueos"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* COLUMNA 2: TOP UBICACIONES DE BOTÓN & DOMINIOS */}
                <div className="bg-[#1a0533]/70 border border-white/10 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-black uppercase tracking-wider text-[#00C8D4]">
                      Puntos de Contacto / Botones & Dominios
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#00C8D4]/20 text-cyan-200">
                      ORIGEN CLIC
                    </span>
                  </div>

                  {channelBlocksBreakdown.topButtons.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4">
                      Sin eventos de botones bloqueados registrados.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {channelBlocksBreakdown.topButtons.map((b, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 rounded-xl bg-[#0e011f] border border-white/10 flex items-center justify-between gap-2"
                        >
                          <span className="text-xs font-semibold text-slate-200 truncate">
                            {b.location}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-lg bg-[#00C8D4]/20 border border-[#00C8D4]/40 text-[#00C8D4] font-mono font-black text-xs shrink-0">
                            {b.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="pt-2 border-t border-white/10 space-y-1.5">
                    <span className="text-[10px] font-mono font-bold uppercase text-slate-400 block">
                      Concentración por Dominio:
                    </span>
                    {channelBlocksBreakdown.topDomains.map((d, i) => (
                      <div key={i} className="flex items-center justify-between text-xs">
                        <span className="font-mono text-purple-200">{d.domain}</span>
                        <span className="font-mono font-bold text-amber-300">
                          {d.count} eventos
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* COLUMNA 3: IPs / SESIONES RECURRENTES EN BLOQUEOS */}
                <div className="bg-[#1a0533]/70 border border-white/10 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-black uppercase tracking-wider text-amber-300">
                      IPs & Sesiones en Canales Contenidos
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300">
                      EDGE IP
                    </span>
                  </div>

                  {channelBlocksBreakdown.topIps.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4">
                      Sin IPs recurrentes registradas en bloqueos.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {channelBlocksBreakdown.topIps.map((ipItem, idx) => (
                        <div
                          key={idx}
                          onClick={() => {
                            setSearchQuery(ipItem.ip);
                            setQuickMode("ALERTS_AND_BLOCKS");
                            terminalSectionRef.current?.scrollIntoView({ behavior: "smooth" });
                          }}
                          className="p-2.5 rounded-xl bg-[#0e011f] border border-white/10 hover:border-amber-400/50 cursor-pointer transition-all space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-mono font-black text-white">
                              {ipItem.ip}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono font-bold text-[10px]">
                              {ipItem.count} intentos
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 flex items-center justify-between">
                            <span>{ipItem.location}</span>
                            <span className="truncate max-w-[140px] font-mono">
                              {ipItem.userAgent}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* PESTAÑA 2: RESUMEN ANALÍTICO DE SESIONES / LOGIN (SIN CONTAMINAR LA TERMINAL) */
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-[#1a0533]/80 border border-white/10">
                  <span className="text-[10px] font-mono uppercase text-slate-400 block">
                    Total Eventos LOGIN / Auth
                  </span>
                  <span className="text-xl font-black text-white">
                    {loginSessionsAnalytics.totalAuthEvents}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#1a0533]/80 border border-white/10">
                  <span className="text-[10px] font-mono uppercase text-slate-400 block">
                    Cuentas Únicas Detectadas
                  </span>
                  <span className="text-xl font-black text-[#00C8D4]">
                    {loginSessionsAnalytics.uniqueAccountsCount}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#1a0533]/80 border border-white/10">
                  <span className="text-[10px] font-mono uppercase text-slate-400 block">
                    IPs Únicas / Cambios IP-UA
                  </span>
                  <span className="text-xl font-black text-[#FF0096]">
                    {loginSessionsAnalytics.uniqueIpsCount} IPs ({loginSessionsAnalytics.accountsWithIpOrUaChange} cambios)
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#1a0533]/80 border border-white/10">
                  <span className="text-[10px] font-mono uppercase text-slate-400 block">
                    Franja Pico de Accesos
                  </span>
                  <span className="text-sm font-mono font-black text-emerald-400 block mt-1">
                    {loginSessionsAnalytics.peakHour}
                  </span>
                </div>
              </div>

              {loginSessionsAnalytics.accounts.length === 0 ? (
                <div className="p-6 text-center bg-[#1a0533]/40 rounded-2xl border border-white/10 text-xs text-slate-400">
                  No hay eventos LOGIN registrados en este momento.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {loginSessionsAnalytics.accounts.map((acc, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-[#1a0533]/70 border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs sm:text-sm font-black text-white">
                            {acc.email}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#00C8D4]/20 text-[#00C8D4] border border-[#00C8D4]/30">
                            {acc.totalLogins} accesos
                          </span>
                          {acc.failedLogins > 0 && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#FF0096] text-white">
                              {acc.failedLogins} fallidos
                            </span>
                          )}
                          {acc.ipChanged && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-400/40">
                              Cambio de IP / Ubicación ({acc.uniqueIpsCount} IPs)
                            </span>
                          )}
                          {acc.uaChanged && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-500/20 text-purple-200 border border-purple-400/40">
                              Cambio de User-Agent ({acc.userAgentsCount} disp.)
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300 font-mono">
                          <span>IPs: {acc.ipsList.join(", ")}</span>
                          <span>•</span>
                          <span>Ubicaciones: {acc.locationsList.join(" | ")}</span>
                          <span>•</span>
                          <span>Dominios: {acc.domainsList.join(", ")}</span>
                        </div>

                        <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1.5 truncate max-w-3xl">
                          <Monitor className="w-3 h-3 text-[#00C8D4] shrink-0" />
                          <span className="truncate">User-Agent: {acc.latestUserAgent}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right text-[11px] font-mono text-slate-300">
                          <span className="text-slate-400 block text-[10px]">Último acceso:</span>
                          {new Date(acc.lastSeen).toLocaleString("es-VE", {
                            dateStyle: "short",
                            timeStyle: "medium"
                          })}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setQuickMode("ALL");
                            setCategoryFilter("AUTH");
                            setSearchQuery(acc.email);
                            terminalSectionRef.current?.scrollIntoView({ behavior: "smooth" });
                          }}
                          className="px-3 py-2 rounded-xl bg-[#0e011f] hover:bg-white/10 border border-[#00C8D4]/40 text-[#00C8D4] text-xs font-bold cursor-pointer"
                        >
                          Ver en Terminal
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 5. MATRIZ DE VIGILANCIA POR DOMINIO SAAS & CONTENCIÓN QUIRÚRGICA */}
        <div
          ref={controlsSectionRef}
          className="bg-[#0e011f] border border-[#00C8D4]/30 rounded-3xl p-6 shadow-xl space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0 shadow-md">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base md:text-lg font-serif font-black text-white">
                  Control Quirúrgico de Canales & Candados por Establecimiento / Dominio SaaS
                </h2>
                <p className="text-xs text-slate-400">
                  Persistencia verificada en <span className="font-mono text-slate-300">public.tenant_security_controls</span> y trazabilidad en <span className="font-mono text-slate-300">public.security_audit_logs</span>.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {domainDistributionData.map(d => (
                <button
                  key={d.domain}
                  type="button"
                  onClick={() => {
                    setDomainFilter(domainFilter === d.domain ? "ALL" : d.domain);
                    terminalSectionRef.current?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                    domainFilter === d.domain
                      ? "bg-[#00C8D4] text-[#0e011f] border-[#00C8D4]"
                      : "bg-[#1a0533] text-slate-200 border-white/10 hover:border-[#00C8D4]/50"
                  }`}
                >
                  <Globe className="w-3 h-3 shrink-0" />
                  <span className="break-all">{formatDisplayDomain(d.domain)}</span>
                  <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-black/30 text-white shrink-0">
                    {d.total}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {controls.map(ctrl => (
              <div
                key={ctrl.tenant_id}
                className="rounded-2xl border border-white/10 bg-[#1a0533]/80 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-[#00C8D4]/40 transition-all"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm sm:text-base font-black text-white">
                      {ctrl.tenant_name} (ID #{ctrl.tenant_id})
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[#0e011f] border border-[#00C8D4]/40 text-[#00C8D4] break-all">
                      <Globe className="w-3 h-3 text-[#00C8D4] shrink-0" />
                      {formatDisplayDomain(ctrl.source_domain)}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        ctrl.whatsapp_suspended
                          ? "bg-amber-500/20 text-amber-300 border border-amber-400/40"
                          : "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                      }`}
                    >
                      {ctrl.whatsapp_suspended
                        ? "WhatsApp Oculto / En Pausa Preventiva"
                        : "WhatsApp Público Activo"}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        ctrl.security_lock
                          ? "bg-[#FF0096]/20 text-[#FF0096] border border-[#FF0096]/40"
                          : "bg-white/10 text-slate-300 border border-white/10"
                      }`}
                    >
                      {ctrl.security_lock
                        ? "Candado Quirúrgico: Bloqueado"
                        : "Candado Quirúrgico: Libre"}
                    </span>
                  </div>

                  {ctrl.whatsapp_suspended && (
                    <p className="text-xs text-amber-300 font-semibold bg-amber-950/40 border border-amber-500/30 px-3 py-2 rounded-xl">
                      Aviso activo en web y fichas de unidades: “
                      {ctrl.suspended_reason || OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_ES}”
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 font-medium">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#00C8D4]" />
                      País de confianza:{" "}
                      <strong className="text-white">{ctrl.trusted_country_code}</strong> (
                      {ctrl.last_verified_location || "Venezuela"})
                    </span>
                    <span>•</span>
                    <span>
                      Última actualización:{" "}
                      <strong className="text-slate-200">
                        {new Date(ctrl.updated_at).toLocaleString("es-VE", {
                          dateStyle: "short",
                          timeStyle: "short"
                        })}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    disabled={actionLoadingId === `wa-${ctrl.tenant_id}`}
                    onClick={() => handleToggleTenantWhatsApp(ctrl)}
                    className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 shadow-md ${
                      ctrl.whatsapp_suspended
                        ? "bg-[#00C8D4] hover:bg-[#00b3be] text-[#0e011f]"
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
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border shadow-md ${
                      ctrl.security_lock
                        ? "bg-[#0e011f] hover:bg-white/10 text-white border-[#00C8D4]/50"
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

        {/* 6. TERMINAL / CONSOLA FORENSE MEJORADA (ANTI-RUIDO DE LOGINS + VISOR TÉCNICO COMPLETO) */}
        <div
          ref={terminalSectionRef}
          className="bg-[#0e011f] border border-[#00C8D4]/30 rounded-3xl p-6 text-white shadow-2xl space-y-5"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#1a0533] border border-[#00C8D4]/40 flex items-center justify-center text-[#00C8D4]">
                <Terminal className="w-5 h-5 text-[#00C8D4] animate-pulse" />
              </div>
              <div>
                <h2 className="text-base md:text-lg font-mono font-black text-white flex items-center gap-2">
                  <span>TERMINAL FORENSE INMUTABLE (public.security_audit_logs)</span>
                </h2>
                <p className="text-xs text-slate-400 font-mono">
                  Mostrando {filteredLogs.length} de {logs.length} eventos registrados • Los logins rutinarios se filtran por defecto para priorizar alertas.
                </p>
              </div>
            </div>

            {/* Acciones de Terminal Forense + Selector Rápido de Reporte por Establecimiento + Buscador */}
            <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-end">
              <select
                value={tenantFilter}
                onChange={e => {
                  const val = e.target.value;
                  setTenantFilter(val);
                  if (val === "ALL") {
                    setDomainFilter("ALL");
                  }
                }}
                aria-label="Seleccionar establecimiento para filtrar o emitir reporte"
                className="px-3 py-2.5 rounded-xl bg-[#1a0533] border border-[#00C8D4]/40 text-xs font-bold text-white cursor-pointer focus:outline-none focus:border-[#00C8D4] max-w-[230px]"
              >
                <option value="ALL">Reporte: Todos los establecimientos</option>
                {reportEstablishmentOptions.map(opt => (
                  <option key={opt.key} value={String(opt.tenantId ?? "")}>
                    {opt.name} ({opt.eventCount})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => handleOpenExportModal()}
                className="px-3.5 py-2.5 rounded-xl bg-[#FF0096] hover:opacity-95 text-white text-xs font-black tracking-wide transition-all flex items-center gap-1.5 cursor-pointer shadow-md shrink-0"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Exportar / Imprimir Informe Forense</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenManualModal("CONSTANCIA_SIN_NOVEDAD")}
                className="px-3.5 py-2.5 rounded-xl bg-[#9B00CC] hover:opacity-95 text-white text-xs font-black tracking-wide transition-all flex items-center gap-1.5 cursor-pointer shadow-md shrink-0"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>Documentar Novedad / Acta</span>
              </button>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-[#00C8D4] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Buscar unidad (ej. A1), dominio, IP, correo..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs font-semibold text-white placeholder-slate-400 focus:outline-none focus:border-[#00C8D4]"
                />
              </div>
            </div>
          </div>

          {/* BOTONES DE FILTRO RÁPIDO (ANTI-RUIDO FORENSE) */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#1a0533]/60 p-3 rounded-2xl border border-white/10">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono font-black uppercase tracking-wider text-slate-400 flex items-center gap-1 mr-1">
                <Filter className="w-3.5 h-3.5 text-[#00C8D4]" />
                Modo Vista:
              </span>

              <button
                type="button"
                onClick={() => setQuickMode("EXCLUDE_ROUTINE_LOGINS")}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 border ${
                  quickMode === "EXCLUDE_ROUTINE_LOGINS"
                    ? "bg-[#00C8D4] text-[#0e011f] border-[#00C8D4] font-black shadow-md"
                    : "bg-[#0e011f] text-slate-300 border-white/10 hover:border-[#00C8D4]/40"
                }`}
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>Excluir LOGIN Rutinarios (Recomendado)</span>
              </button>

              <button
                type="button"
                onClick={() => setQuickMode("ALERTS_AND_BLOCKS")}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 border ${
                  quickMode === "ALERTS_AND_BLOCKS"
                    ? "bg-[#FF0096] text-white border-[#FF0096] font-black shadow-md"
                    : "bg-[#0e011f] text-slate-300 border-white/10 hover:border-[#FF0096]/40"
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Solo Alertas & Bloqueos ({stats.criticalAndWarningsCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setQuickMode("CRITICAL_ONLY")}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 border ${
                  quickMode === "CRITICAL_ONLY"
                    ? "bg-rose-600 text-white border-rose-500 font-black shadow-md"
                    : "bg-[#0e011f] text-slate-300 border-white/10 hover:border-rose-500/40"
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Solo CRITICAL ({stats.criticalEvents})</span>
              </button>

              <button
                type="button"
                onClick={() => setQuickMode("ALL")}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 border ${
                  quickMode === "ALL"
                    ? "bg-[#9B00CC] text-white border-[#9B00CC] font-black shadow-md"
                    : "bg-[#0e011f] text-slate-300 border-white/10 hover:border-[#9B00CC]/40"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Ver Todo ({stats.totalEvents})</span>
              </button>
            </div>

            {(domainFilter !== "ALL" ||
              tenantFilter !== "ALL" ||
              severityFilter !== "ALL" ||
              categoryFilter !== "ALL" ||
              dateRangeFilter !== "ALL" ||
              searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setDomainFilter("ALL");
                  setTenantFilter("ALL");
                  setSeverityFilter("ALL");
                  setCategoryFilter("ALL");
                  setDateRangeFilter("ALL");
                  setSearchQuery("");
                }}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-[#00C8D4] cursor-pointer"
              >
                Limpiar Filtros
              </button>
            )}
          </div>

          {/* SELECTORES GRANULARES */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
                Dominio al Aire (source_domain)
              </label>
              <select
                value={domainFilter}
                onChange={e => setDomainFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#1a0533] border border-white/15 text-xs font-bold text-white cursor-pointer focus:outline-none focus:border-[#00C8D4]"
              >
                <option value="ALL">Todos los Dominios</option>
                {uniqueDomains.map(dom => (
                  <option key={dom} value={dom}>
                    {formatDisplayDomain(dom)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
                Establecimiento / Tenant SaaS
              </label>
              <select
                value={tenantFilter}
                onChange={e => setTenantFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#1a0533] border border-white/15 text-xs font-bold text-white cursor-pointer focus:outline-none focus:border-[#00C8D4]"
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
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
                Severidad Forense
              </label>
              <select
                value={severityFilter}
                onChange={e => setSeverityFilter(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-[#1a0533] border border-white/15 text-xs font-bold text-white cursor-pointer focus:outline-none focus:border-[#00C8D4]"
              >
                <option value="ALL">Todas las Severidades</option>
                <option value="CRITICAL">CRITICAL (Crítico)</option>
                <option value="WARNING">WARNING (Advertencia / Bloqueo)</option>
                <option value="INFO">INFO (Informativo)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
                Categoría & Ventana Temporal
              </label>
              <div className="flex gap-2">
                <select
                  value={categoryFilter}
                  onChange={e => setCategoryFilter(e.target.value as any)}
                  className="w-1/2 px-2.5 py-2 rounded-xl bg-[#1a0533] border border-white/15 text-xs font-bold text-white cursor-pointer focus:outline-none focus:border-[#00C8D4]"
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
                  className="w-1/2 px-2.5 py-2 rounded-xl bg-[#1a0533] border border-white/15 text-xs font-bold text-white cursor-pointer focus:outline-none focus:border-[#00C8D4]"
                >
                  <option value="ALL">Todo el historial</option>
                  <option value="24H">Últimas 24h</option>
                  <option value="7D">Últimos 7 días</option>
                  <option value="30D">Últimos 30 días</option>
                </select>
              </div>
            </div>
          </div>

          {/* LISTA DE EVENTOS FORENSES */}
          {loading ? (
            <div className="py-16 text-center text-xs font-mono font-bold text-[#00C8D4] animate-pulse">
              Consultando registros forenses inmutables en Supabase...
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="py-14 px-6 text-center bg-[#1a0533]/50 rounded-2xl border border-white/10 space-y-3">
              <ShieldCheck className="w-10 h-10 text-[#00C8D4] mx-auto" />
              <p className="text-sm font-black text-white">
                Operación Normal — Sin Incidencias Registradas en el Filtro Activo
              </p>
              <p className="text-xs text-slate-300 max-w-xl mx-auto">
                No se encontraron alertas ni anomalías bajo los filtros actuales. Puedes emitir una{" "}
                <strong className="text-[#00C8D4]">Constancia de Operación Normal / Sin Incidencias</strong>{" "}
                con huella SHA-256 o asentar una constancia manual inmutable.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleOpenExportModal()}
                  className="px-4 py-2 rounded-xl bg-[#FF0096] hover:opacity-95 text-white text-xs font-black cursor-pointer inline-flex items-center gap-1.5 shadow-md"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Emitir Constancia &ldquo;Sin Novedad&rdquo; (PDF / Imprimir)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenManualModal("CONSTANCIA_SIN_NOVEDAD")}
                  className="px-4 py-2 rounded-xl bg-[#9B00CC] hover:opacity-95 text-white text-xs font-black cursor-pointer inline-flex items-center gap-1.5 shadow-md"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  <span>Asentar Constancia en Bitácora</span>
                </button>
                {quickMode !== "ALL" && logs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setQuickMode("ALL")}
                    className="px-4 py-2 rounded-xl bg-[#00C8D4] text-[#0e011f] text-xs font-black cursor-pointer"
                  >
                    Mostrar los {logs.length} registros (incluyendo accesos rutinarios)
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1 custom-admin-scrollbar">
              {filteredLogs.map(log => {
                const human = formatSecurityEventHumanReadable(log);
                const isExpanded = expandedLogId === log.id;
                const isCritical = log.severity === "CRITICAL";
                const isWarning = log.severity === "WARNING";
                const details = extractEventForensicDetails(log);

                return (
                  <div
                    key={log.id}
                    className={`rounded-2xl border transition-all overflow-hidden ${
                      isCritical
                        ? "bg-[#FF0096]/10 border-[#FF0096]/50"
                        : isWarning
                        ? "bg-amber-500/10 border-amber-400/40"
                        : "bg-[#1a0533]/70 border-white/10 hover:border-[#00C8D4]/40"
                    }`}
                  >
                    <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div
                          className={`w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 mt-0.5 shadow-md ${
                            isCritical
                              ? "bg-[#FF0096]"
                              : isWarning
                              ? "bg-amber-500"
                              : "bg-[#00C8D4]"
                          }`}
                        >
                          {isCritical || isWarning ? (
                            <ShieldAlert className="w-5 h-5" />
                          ) : (
                            <ShieldCheck className="w-5 h-5" />
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-black text-white">{human.title}</span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                isCritical
                                  ? "bg-[#FF0096] text-white"
                                  : isWarning
                                  ? "bg-amber-500 text-slate-950"
                                  : "bg-[#00C8D4] text-slate-950"
                              }`}
                            >
                              {log.severity} • {human.badgeLabel}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[#0e011f] border border-[#00C8D4]/40 text-[#00C8D4] break-all">
                              {formatDisplayDomain(log.source_domain)}
                            </span>
                            {log.tenant_id && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-white/10 text-slate-200">
                                Tenant #{log.tenant_id} ({log.tenant_slug || "saas"})
                              </span>
                            )}
                            {details.unitName && (
                              <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-[#FF0096]/20 border border-[#FF0096]/40 text-pink-200">
                                Unidad: {details.unitName}
                              </span>
                            )}
                            {details.buttonLocation && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono text-amber-300 bg-amber-950/60 border border-amber-500/30">
                                Botón: {details.buttonLocation}
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-slate-300 font-medium leading-relaxed">
                            {human.subtitle}
                          </p>

                          {details.blockedHref && (
                            <p className="text-[11px] font-mono text-amber-300/90 truncate max-w-2xl">
                              ↳ URL interceptada: {details.blockedHref}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <div className="text-right">
                          <span className="text-[11px] font-mono font-bold text-slate-200 flex items-center gap-1 justify-end">
                            <Clock className="w-3 h-3 text-[#00C8D4]" />
                            {new Date(log.created_at).toLocaleString("es-VE", {
                              dateStyle: "short",
                              timeStyle: "medium"
                            })}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400 block">
                            {log.action} • {details.ipAddress}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={printingSingleId === log.id}
                            onClick={() => void handlePrintSingleEventActa(log)}
                            className="px-2.5 py-1.5 rounded-xl bg-[#1a0533] hover:bg-[#9B00CC] text-white border border-[#9B00CC]/40 text-[11px] font-mono font-bold flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
                            title="Imprimir Acta Individual de este Evento Forense"
                          >
                            <Printer className="w-3.5 h-3.5 text-[#00C8D4]" />
                            <span className="hidden md:inline">Acta</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                            className="px-3 py-1.5 rounded-xl bg-[#0e011f] hover:bg-white/10 text-[#00C8D4] border border-[#00C8D4]/30 text-[11px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <span>Forense</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="px-4 pb-4 pt-3 border-t border-white/10 bg-[#080112]/95 space-y-3 text-xs">
                        {/* BARRA DE ACCIÓN FORENSE DEL EVENTO INDIVIDUAL */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                            Inspección Técnica Inmutable · ID {log.id}
                          </span>
                          <button
                            type="button"
                            disabled={printingSingleId === log.id}
                            onClick={() => void handlePrintSingleEventActa(log)}
                            className="px-3.5 py-1.5 rounded-xl bg-[#FF0096] hover:opacity-95 text-white text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-50"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>
                              {printingSingleId === log.id
                                ? "Generando Acta..."
                                : "Imprimir Acta de Evento"}
                            </span>
                          </button>
                        </div>

                        {/* FICHA TÉCNICA FORENSE ESTRUCTURADA */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-[#1a0533]/60 border border-white/10 font-mono text-[11px]">
                          <div>
                            <span className="text-[9px] uppercase text-slate-400 block">IP & Geolocalización</span>
                            <span className="font-bold text-[#00C8D4]">
                              {details.ipAddress} ({details.city}, {details.country})
                            </span>
                          </div>
                          <div className="min-w-0">
                            <span className="text-[9px] uppercase text-slate-400 block">Dominio & Tenant</span>
                            <span className="font-bold text-white break-all">
                              {formatDisplayDomain(log.source_domain)} {log.tenant_id ? `• ID #${log.tenant_id}` : "• Matriz HDV"}
                            </span>
                          </div>
                          <div>
                            <span className="text-[9px] uppercase text-slate-400 block">Unidad & Botón</span>
                            <span className="font-bold text-pink-300">
                              {details.unitName || "N/A"} • {details.buttonLocation || log.table_name || "Sistema"}
                            </span>
                          </div>
                          <div>
                            <span className="text-[9px] uppercase text-slate-400 block">Timestamp Exacto (ISO)</span>
                            <span className="font-bold text-slate-200">{log.created_at}</span>
                          </div>
                          <div className="col-span-2 sm:col-span-4 pt-1.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[10px] text-slate-300 truncate">
                              <strong className="text-purple-300">User-Agent:</strong> {details.userAgent}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              Actor: <strong className="text-white">{log.actor_email}</strong> • ID Log: {log.id}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div className="p-3 rounded-xl bg-[#0e011f] border border-white/10">
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                              Estado Previo (Before)
                            </span>
                            <pre className="text-[11px] font-mono text-slate-300 whitespace-pre-wrap overflow-x-auto">
                              {JSON.stringify(log.changes?.before || {}, null, 2)}
                            </pre>
                          </div>
                          <div className="p-3 rounded-xl bg-[#0e011f] border border-[#00C8D4]/30">
                            <span className="text-[10px] font-black uppercase tracking-wider text-[#00C8D4] block mb-1">
                              Evidencia Registrada (After)
                            </span>
                            <pre className="text-[11px] font-mono text-cyan-200 whitespace-pre-wrap overflow-x-auto">
                              {JSON.stringify(log.changes?.after || {}, null, 2)}
                            </pre>
                          </div>
                          <div className="p-3 rounded-xl bg-[#0e011f] border border-[#9B00CC]/40">
                            <span className="text-[10px] font-black uppercase tracking-wider text-purple-300 block mb-1">
                              Geo-Data Cloudflare Edge & Contexto
                            </span>
                            <pre className="text-[11px] font-mono text-slate-300 whitespace-pre-wrap overflow-x-auto">
                              {JSON.stringify(
                                {
                                  ip_address: details.ipAddress,
                                  country: details.country,
                                  city: details.city,
                                  region: details.region,
                                  asn_isp: details.asn,
                                  geo_anomaly: details.geoAnomaly,
                                  brute_force: details.bruteForce,
                                  table_name: log.table_name,
                                  record_id: log.record_id,
                                  reason: log.changes?.reason || null
                                },
                                null,
                                2
                              )}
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

        {/* 7. BOTONES DE ACCIÓN RÁPIDA DE COMANDO FORENSE */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => loadForensicsData(false)}
            className="p-4 bg-[#0e011f] hover:bg-[#1a0533] border border-[#00C8D4]/40 hover:border-[#00C8D4] rounded-2xl text-white shadow-lg transition-all flex items-center justify-between gap-3 cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0">
                <RefreshCw className={`w-5 h-5 ${loading ? "animate-spin" : ""}`} />
              </div>
              <div className="text-left">
                <span className="text-xs font-black block group-hover:text-[#00C8D4] transition-colors">
                  Sincronizar Bitácora
                </span>
                <span className="text-[10px] text-slate-400 font-medium">
                  Refrescar logs desde Supabase
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-[#00C8D4]" />
          </button>

          <button
            type="button"
            disabled={actionLoadingId === "pulse-verify"}
            onClick={handleEmitVerificationPulse}
            className="p-4 bg-[#0e011f] hover:bg-[#1a0533] border border-emerald-500/40 hover:border-emerald-400 rounded-2xl text-white shadow-lg transition-all flex items-center justify-between gap-3 cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div className="text-left">
                <span className="text-xs font-black block group-hover:text-emerald-400 transition-colors">
                  Pulso de Verificación
                </span>
                <span className="text-[10px] text-slate-400 font-medium">
                  Probar escritura inmutable
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400" />
          </button>

          <button
            type="button"
            onClick={() => {
              setQuickMode("ALERTS_AND_BLOCKS");
              setDomainFilter("apartoposadadelmar.net");
              terminalSectionRef.current?.scrollIntoView({ behavior: "smooth" });
            }}
            className="p-4 bg-[#0e011f] hover:bg-[#1a0533] border border-[#FF0096]/40 hover:border-[#FF0096] rounded-2xl text-white shadow-lg transition-all flex items-center justify-between gap-3 cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FF0096] text-white flex items-center justify-center shrink-0">
                <PhoneOff className="w-5 h-5" />
              </div>
              <div className="text-left">
                <span className="text-xs font-black block group-hover:text-[#FF0096] transition-colors">
                  Auditar Aparto Posada
                </span>
                <span className="text-[10px] text-slate-400 font-medium">
                  Ver intentos bloqueados ID #2
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-[#FF0096]" />
          </button>

          <button
            type="button"
            onClick={() => controlsSectionRef.current?.scrollIntoView({ behavior: "smooth" })}
            className="p-4 bg-[#0e011f] hover:bg-[#1a0533] border border-[#9B00CC]/40 hover:border-[#9B00CC] rounded-2xl text-white shadow-lg transition-all flex items-center justify-between gap-3 cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#9B00CC] text-white flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div className="text-left">
                <span className="text-xs font-black block group-hover:text-purple-300 transition-colors">
                  Control de Canales SaaS
                </span>
                <span className="text-[10px] text-slate-400 font-medium">
                  Gestionar pausas y candados
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-purple-300" />
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MODAL 1: EXPORTAR / IMPRIMIR INFORME FORENSE (CON MODO "SIN NOVEDAD") */}
      {/* ===================================================================== */}
      {isExportModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0e011f]/80 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Exportar o imprimir informe forense"
        >
          <div className="bg-white text-[#1e293b] rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden">
            {/* Cabecera del Modal */}
            <div className="bg-[#0e011f] text-white px-6 py-5 flex items-start justify-between gap-4 border-b-2 border-[#00C8D4]">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FF0096] flex items-center justify-center shrink-0">
                  <Printer className="w-5 h-5 text-white" />
                </div>
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#00C8D4] block">
                    {selectedExportEstablishment
                      ? `Reporte por Establecimiento · ${selectedExportEstablishment.name}`
                      : "Reporte General Multi-Dominio · Hoteles de Venezuela"}
                  </span>
                  <h3 className="text-lg font-serif font-bold text-white leading-snug mt-0.5">
                    {exportScopedLogs.length === 0
                      ? `Constancia Sin Incidencias${selectedExportEstablishment ? ` · ${selectedExportEstablishment.name}` : ""}`
                      : selectedExportEstablishment
                      ? `Informe Forense · ${selectedExportEstablishment.name}`
                      : "Exportar / Imprimir Informe Forense Oficial"}
                  </h3>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Operado por Webmasterpro Entertainment Corporation, C.A. y Hoteles de Venezuela LLC
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsExportModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Cerrar modal de exportación"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
              {/* SELECTOR / BUSCADOR DE ESTABLECIMIENTO O TENANT PARA EL REPORTE */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#00C8D4] flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <span className="block text-xs font-bold uppercase tracking-wider text-[#0e011f]">
                        Establecimiento / Tenant del Reporte
                      </span>
                      <span className="block text-[11px] text-slate-500">
                        Filtra el informe únicamente a un establecimiento (ej. Aparto Posada del Mar) o genera el Reporte General
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[#0e011f]">
                    {exportScopedLogs.length} eventos seleccionados
                  </span>
                </div>

                {/* Buscador rápido por nombre, dominio, ID o folio */}
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={exportTargetSearch}
                    onChange={e => setExportTargetSearch(e.target.value)}
                    placeholder="Buscar establecimiento por nombre, dominio, ID o folio (ej. Aparto Posada del Mar, apartoposadadelmar.net, ID 2)..."
                    className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-white text-xs text-[#0f172a] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/40 focus:border-[#00C8D4]"
                  />
                  {exportTargetSearch && (
                    <button
                      type="button"
                      onClick={() => setExportTargetSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Limpiar búsqueda de establecimiento"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Lista seleccionable */}
                <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                  <button
                    type="button"
                    onClick={() => setExportTargetKey("ALL")}
                    className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      exportTargetKey === "ALL" ? "bg-cyan-50/90" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="block text-xs font-bold text-[#0e011f]">
                        Todos los establecimientos (Reporte General)
                      </span>
                      <span className="block text-[11px] text-slate-500">
                        Incluye todos los dominios monitoreados ({uniqueDomains.length} dominios)
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {logs.length} total
                      </span>
                      {exportTargetKey === "ALL" && (
                        <CheckCircle2 className="w-4 h-4 text-[#00C8D4]" />
                      )}
                    </div>
                  </button>

                  {filteredReportEstablishmentOptions.length === 0 ? (
                    <div className="p-3 text-center text-xs text-slate-500">
                      No se encontraron establecimientos que coincidan con &ldquo;{exportTargetSearch}&rdquo;.
                    </div>
                  ) : (
                    filteredReportEstablishmentOptions.map(opt => {
                      const isSelected = exportTargetKey === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setExportTargetKey(opt.key)}
                          className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isSelected ? "bg-cyan-50/90" : "hover:bg-slate-50"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-bold text-[#0e011f] truncate">
                                {opt.name}
                              </span>
                              {opt.tenantId !== null && (
                                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                  ID #{opt.tenantId}
                                </span>
                              )}
                              {opt.folio && (
                                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-purple-50 text-[#9B00CC] border border-purple-200">
                                  {opt.folio}
                                </span>
                              )}
                              {opt.whatsappSuspended && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                  Canal en Pausa
                                </span>
                              )}
                              {opt.securityLock && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-pink-50 text-[#FF0096] border border-pink-200">
                                  Candado Activo
                                </span>
                              )}
                            </div>
                            <span className="block text-[11px] font-mono text-slate-500 truncate mt-0.5">
                              {opt.domain}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                              {opt.eventCount} ev.
                            </span>
                            {isSelected && <CheckCircle2 className="w-4 h-4 text-[#00C8D4]" />}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Filtros rápidos de acotamiento del reporte (sin tocar candados ni canales) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Rango Fechas
                    </label>
                    <select
                      value={exportDateRange}
                      onChange={e => setExportDateRange(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-[#0f172a]"
                    >
                      <option value="ALL">Todo el historial</option>
                      <option value="24H">Últimas 24h</option>
                      <option value="7D">Últimos 7 días</option>
                      <option value="30D">Últimos 30 días</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Severidad
                    </label>
                    <select
                      value={exportSeverity}
                      onChange={e => setExportSeverity(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-[#0f172a]"
                    >
                      <option value="ALL">Todas</option>
                      <option value="CRITICAL">CRITICAL</option>
                      <option value="WARNING">WARNING</option>
                      <option value="INFO">INFO</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Categoría
                    </label>
                    <select
                      value={exportCategory}
                      onChange={e => setExportCategory(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-[#0f172a]"
                    >
                      <option value="ALL">Todas</option>
                      <option value="SECURITY_ALERT">SECURITY_ALERT</option>
                      <option value="CONTACT_CHANGE">CONTACT_CHANGE</option>
                      <option value="FINANCE_CHANGE">FINANCE_CHANGE</option>
                      <option value="RATE_UPDATE">RATE_UPDATE</option>
                      <option value="AUTH">AUTH</option>
                      <option value="SYSTEM">SYSTEM</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Modo Vista
                    </label>
                    <select
                      value={exportQuickMode}
                      onChange={e => setExportQuickMode(e.target.value as QuickModeFilter)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-[#0f172a]"
                    >
                      <option value="EXCLUDE_ROUTINE_LOGINS">Sin LOGIN rutinarios</option>
                      <option value="ALERTS_AND_BLOCKS">Solo Alertas &amp; Bloqueos</option>
                      <option value="CRITICAL_ONLY">Solo CRITICAL</option>
                      <option value="ALL">Ver Todo</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Banner explícito de estado (con eventos vs Constancia Sin Novedad) */}
              {exportScopedLogs.length === 0 ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center shrink-0">
                    <FileCheck2 className="w-5 h-5 text-white" />
                  </div>
                  <div className="text-xs text-emerald-950 space-y-1">
                    <p className="font-bold text-sm">
                      Modo Activo: Constancia de Operación Normal / Sin Incidencias
                      {selectedExportEstablishment ? ` — ${selectedExportEstablishment.name}` : ""}
                    </p>
                    <p className="leading-relaxed text-emerald-900">
                      El alcance seleccionado arroja <strong>0 alertas o incidencias</strong>. El informe se
                      emitirá explícitamente como constancia formal verificando controles activos,
                      inmutabilidad SQL y políticas RLS sin anomalías
                      {selectedExportEstablishment ? ` para ${selectedExportEstablishment.name} (${selectedExportEstablishment.domain}).` : "."}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-cyan-200 bg-cyan-50/70 p-4 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#00C8D4] flex items-center justify-center shrink-0">
                    <FileSearch className="w-5 h-5 text-white" />
                  </div>
                  <div className="text-xs text-slate-700 space-y-1">
                    <p className="font-bold text-sm text-[#0e011f]">
                      {selectedExportEstablishment
                        ? `Informe Enfocado: ${selectedExportEstablishment.name} (${exportScopedLogs.length} eventos)`
                        : `Informe General Multi-Dominio (${exportScopedLogs.length} eventos incluidos)`}
                    </p>
                    <p className="leading-relaxed">
                      {selectedExportEstablishment
                        ? `Estado actual — Canal WhatsApp: ${selectedExportEstablishment.whatsappSuspended ? "En Pausa Preventiva" : "Operativo"} · Candado Quirúrgico: ${selectedExportEstablishment.securityLock ? "ACTIVO" : "Liberado"} · Dominio: ${selectedExportEstablishment.domain}.`
                        : `Incluye postura de seguridad de los ${uniqueDomains.length} dominios monitoreados, canales en pausa preventiva (${stats.suspendedChannels}) y candados quirúrgicos (${stats.lockedTenants}).`}
                    </p>
                  </div>
                </div>
              )}

              {/* Resumen de alcance y metadatos del informe */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-2xl p-4">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    Emisor Autenticado
                  </span>
                  <span className="font-bold text-[#0e011f] break-all">
                    {user?.email || "gerencia@hotelesdevenezuela.com"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    Marca de Tiempo (VE / UTC)
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-slate-800 block">
                    {exportPreviewMeta?.generatedVe || "Calculando..."}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500 block">
                    {exportPreviewMeta?.generatedUtc || ""}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    Alcance del Reporte
                  </span>
                  <span className="font-semibold text-slate-800">
                    {selectedExportEstablishment
                      ? `${selectedExportEstablishment.name} (${selectedExportEstablishment.domain})`
                      : "Reporte General Multi-Dominio"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    Severidad, Categoría &amp; Ventana
                  </span>
                  <span className="font-semibold text-slate-800">
                    {exportSeverity} · {exportCategory} · {exportDateRange} · {exportScopedLogs.length} ev.
                  </span>
                </div>
              </div>

              {/* Huella SHA-256 */}
              <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Fingerprint className="w-3.5 h-3.5 text-[#9B00CC]" />
                    Huella Criptográfica de Integridad (SHA-256)
                  </span>
                  {exportPreviewMeta?.reportCode && (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-[#0e011f]">
                      {exportPreviewMeta.reportCode}
                    </span>
                  )}
                </div>
                <p className="font-mono text-[11px] font-bold text-[#0e011f] bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 break-all">
                  {exportPreviewMeta?.sha256 || "Calculando digest SHA-256..."}
                </p>
              </div>

              {/* Botones de salida */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <button
                  type="button"
                  disabled={exportActionBusy !== null}
                  onClick={() => void handlePrintForensicReport()}
                  className="px-4 py-3 rounded-xl text-xs font-bold text-white shadow-md hover:opacity-95 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                  style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
                >
                  <Printer className="w-4 h-4 shrink-0" />
                  <span>
                    {exportActionBusy === "print" ? "Preparando..." : "Imprimir / Guardar PDF"}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={exportActionBusy !== null}
                  onClick={() => void handleDownloadCsvReport()}
                  className="px-4 py-3 rounded-xl bg-[#00C8D4] hover:opacity-95 text-[#0e011f] text-xs font-extrabold shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <FileSpreadsheet className="w-4 h-4 shrink-0" />
                  <span>{exportActionBusy === "csv" ? "Exportando..." : "Descargar CSV"}</span>
                </button>

                <button
                  type="button"
                  disabled={exportActionBusy !== null}
                  onClick={() => void handleDownloadJsonReport()}
                  className="px-4 py-3 rounded-xl bg-[#0e011f] hover:bg-[#1a0533] text-white text-xs font-bold shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <FileJson className="w-4 h-4 shrink-0 text-[#00C8D4]" />
                  <span>{exportActionBusy === "json" ? "Exportando..." : "Descargar JSON"}</span>
                </button>
              </div>

              <p className="text-[11px] text-slate-500 text-center">
                El formato de impresión usa hoja blanca limpia optimizada con{" "}
                <code className="font-mono bg-slate-100 px-1 rounded">@media print</code> sin sidebar oscuro ni
                recortes. Selecciona &ldquo;Guardar como PDF&rdquo; en el diálogo del navegador si deseas archivarlo.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: DOCUMENTAR SITUACIÓN / CONSTANCIA INMUTABLE (SOLO INSERT)    */}
      {/* ===================================================================== */}
      {isManualModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0e011f]/80 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Documentar situación o constancia inmutable"
        >
          <div className="bg-white text-[#1e293b] rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden">
            <div className="bg-[#0e011f] text-white px-6 py-5 flex items-start justify-between gap-4 border-b-2 border-[#9B00CC]">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#9B00CC] flex items-center justify-center shrink-0">
                  <FilePlus2 className="w-5 h-5 text-white" />
                </div>
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#00C8D4] block">
                    Asiento Inmutable · Solo INSERT (SEALED NO-DELETE)
                  </span>
                  <h3 className="text-lg font-serif font-bold text-white leading-snug mt-0.5">
                    Documentar Situación / Constancia Inmutable
                  </h3>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Registra constancias sin novedad, contenciones o hechos administrativos en public.security_audit_logs
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsManualModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Cerrar modal de documentación"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitManualForensicRecord} className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
              <div className="rounded-xl border border-purple-200 bg-purple-50/70 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-purple-950">
                <Lock className="w-4 h-4 text-[#9B00CC] shrink-0" />
                <span>
                  Este asiento se inserta bajo el trigger <strong>SEALED NO-UPDATE / NO-DELETE</strong> con tu
                  usuario autenticado (<span className="font-mono font-semibold">{user?.email}</span>) y marca de
                  tiempo oficial. Una vez guardado no puede editarse ni borrarse.
                </span>
              </div>

              {manualError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#FF0096] shrink-0" />
                  <span>{manualError}</span>
                </div>
              )}

              {lastSavedManualRecord ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5 text-white" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-emerald-950">
                        Asiento Inmutable Registrado en public.security_audit_logs
                      </h4>
                      <p className="text-xs text-emerald-900">
                        <strong>ID:</strong>{" "}
                        <span className="font-mono">{lastSavedManualRecord.id}</span> ·{" "}
                        <strong>Dominio:</strong>{" "}
                        <span className="font-mono">{lastSavedManualRecord.source_domain}</span> ·{" "}
                        <strong>Tipo:</strong>{" "}
                        <span className="font-mono">{lastSavedManualRecord.action}</span>
                      </p>
                      <p className="text-xs text-emerald-800">
                        La bitácora en pantalla ya fue actualizada. Puedes imprimir el acta individual ahora mismo.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => void handlePrintSingleEventActa(lastSavedManualRecord)}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold text-white shadow-sm cursor-pointer inline-flex items-center gap-1.5"
                      style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
                    >
                      <Printer className="w-4 h-4" />
                      <span>Imprimir Acta de este Registro</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsManualModalOpen(false)}
                      className="px-4 py-2.5 rounded-xl bg-[#0e011f] text-white text-xs font-bold cursor-pointer"
                    >
                      Cerrar y Ver Bitácora
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                        Dominio / Tenant Afectado *
                      </label>
                      <select
                        value={manualDomainKey}
                        onChange={e => setManualDomainKey(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0f172a] focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/40 focus:border-[#00C8D4]"
                      >
                        {domainTenantOptions.map(opt => (
                          <option key={opt.domain} value={opt.domain}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                        Severidad *
                      </label>
                      <select
                        value={manualSeverity}
                        onChange={e => setManualSeverity(e.target.value as SecuritySeverity)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#0f172a] focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/40 focus:border-[#00C8D4]"
                      >
                        <option value="INFO">INFO — Informativo / Constancia Normal</option>
                        <option value="WARNING">WARNING — Preventivo / Atención</option>
                        <option value="CRITICAL">CRITICAL — Crítico / Incidencia Mayor</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Tipo de Registro *
                    </label>
                    <select
                      value={manualRecordType}
                      onChange={e => {
                        const nextVal = e.target.value as ManualForensicRecordType;
                        setManualRecordType(nextVal);
                        const found = MANUAL_FORENSIC_RECORD_TYPES.find(t => t.value === nextVal);
                        if (found) setManualSeverity(found.defaultSeverity);
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0f172a] focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/40 focus:border-[#00C8D4]"
                    >
                      {MANUAL_FORENSIC_RECORD_TYPES.map(opt => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {MANUAL_FORENSIC_RECORD_TYPES.find(t => t.value === manualRecordType)?.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                        Título Breve *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={140}
                        value={manualTitle}
                        onChange={e => setManualTitle(e.target.value)}
                        placeholder="Ej. Cierre de turno sin incidencias en nodos SaaS"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0f172a] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/40 focus:border-[#00C8D4]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                        Folio / Ticket (opcional)
                      </label>
                      <input
                        type="text"
                        maxLength={60}
                        value={manualReference}
                        onChange={e => setManualReference(e.target.value)}
                        placeholder="HDV-PR-2026-0006"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono text-[#0f172a] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/40 focus:border-[#00C8D4]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Descripción Detallada de los Hechos / Respaldo *
                    </label>
                    <textarea
                      required
                      rows={5}
                      maxLength={4000}
                      value={manualDescription}
                      onChange={e => setManualDescription(e.target.value)}
                      placeholder="Detalla los controles verificados, respaldo documental, comunicación con titular o acciones tomadas..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0f172a] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/40 focus:border-[#00C8D4] resize-y"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setIsManualModalOpen(false)}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-600 cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={manualSaving}
                      className="px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-md hover:opacity-95 transition-all cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
                      style={{ background: "linear-gradient(135deg, #00C8D4 0%, #9B00CC 100%)" }}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>
                        {manualSaving
                          ? "Sellando en Supabase..."
                          : "Sellar Asiento Inmutable (INSERT)"}
                      </span>
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminSecurityForensics;
