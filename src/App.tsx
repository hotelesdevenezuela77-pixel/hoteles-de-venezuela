import React, { Component, useEffect, lazy, Suspense, type ErrorInfo, type ReactNode } from "react";
import { Switch, Route, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "./lib/auth";
import { supabase } from "./lib/supabase";
import { Mantenimiento } from "./pages/Mantenimiento";
import { MainLayout } from "./components/layout/MainLayout";
import { Home } from "./pages/Home";
import { TENANTS_REGISTRY } from "./tenants/tenantContext";
import { AdminLayout } from "./components/admin/AdminLayout";
import { isStrictAdminUser, resolveUserPrimaryRole } from "./config/adminAccess";
import { isRestrictedSandboxOwnerEmail } from "./lib/ownerAccessPolicy";
import { LiveLeadsProvider } from "./lib/liveLeadsContext";
import { LiveLeadsToastPortal } from "./components/shared/LiveLeadsBell";
import { QuickNotesFloat } from "./components/shared/QuickNotesFloat";
import {
  enqueueQuickNoteForAgenda,
  type QuickNoteItem,
} from "./lib/quickNotesAgendaBridge";
import { syncQuickNotesToSupabase } from "./lib/quickNotesSync";
import {
  attemptChunkRecoveryOnce,
  forceCleanReload,
  isDynamicModuleError,
} from "./lib/chunkRecovery";

// Error Boundary para capturar fallos de carga de chunks y JS desactualizado en cliente
interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorInfo?: ErrorInfo;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("AppErrorBoundary capturó un error:", error, errorInfo);
    this.setState({ errorInfo });
    // Si el error proviene de chunks desactualizados tras despliegue, intentar recuperación única con enfriamiento (anti-bucle)
    if (isDynamicModuleError(error)) {
      void attemptChunkRecoveryOnce("error-boundary");
    }
  }

  handleReload = () => {
    void forceCleanReload();
  };

  handleExitImpersonation = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("hdv_impersonate_owner_user_id");
      localStorage.removeItem("hdv_impersonate_owner_user_name");
      localStorage.removeItem("hdv_impersonate_establishment_id");
    }
    void forceCleanReload("/admin/asistencia");
  };

  handleResetAll = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("hdv_impersonate_owner_user_id");
      localStorage.removeItem("hdv_impersonate_owner_user_name");
      localStorage.removeItem("hdv_impersonate_establishment_id");
    }
    void forceCleanReload("/");
  };

  render() {
    if (this.state.hasError) {
      const isImpersonating = typeof window !== "undefined" && (
        localStorage.getItem("hdv_impersonate_owner_user_id") ||
        localStorage.getItem("hdv_impersonate_establishment_id")
      );
      const isChunkError = isDynamicModuleError(this.state.error);

      return (
        <div style={{ minHeight: "80vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "2.5rem 1.5rem", textAlign: "center", fontFamily: "Montserrat, system-ui, -apple-system, sans-serif", backgroundColor: "#f8fafc" }}>
          <div style={{ width: "68px", height: "68px", backgroundColor: "#e6f9fa", border: "2px solid #00C8D4", borderRadius: "20px", display: "flex", alignItems: "center", justifyContent: "center", color: "#00C8D4", marginBottom: "1.25rem", boxShadow: "0 10px 25px -5px rgba(0, 200, 212, 0.25)" }}>
            <svg style={{ width: "34px", height: "34px" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </div>

          <span style={{ fontSize: "11px", fontWeight: "900", color: "#FF0096", textTransform: "uppercase", letterSpacing: "0.15em", marginBottom: "0.5rem" }}>
            {isChunkError ? "Actualización de Plataforma" : "Aviso de Seguridad y Carga"}
          </span>

          <h2 style={{ fontSize: "1.5rem", fontWeight: "900", color: "#0f172a", marginBottom: "0.75rem", fontFamily: "Playfair Display, serif" }}>
            {isChunkError ? "Sincronizando Nueva Versión de Software" : "Recuperación de Estado del Panel"}
          </h2>

          <p style={{ fontSize: "0.875rem", color: "#64748b", maxWidth: "520px", marginBottom: "1.5rem", lineHeight: "1.6" }}>
            {isChunkError
              ? "Se han desplegado módulos optimizados en la infraestructura. Haz clic en actualizar para cargar los componentes más recientes de manera limpia."
              : (this.state.error?.message || "Se detectó un cambio de estado en la sesión. Puedes reintentar la carga o reiniciar los parámetros de forma segura.")}
          </p>

          <div style={{ display: "flex", flexDirection: "row", flexWrap: "wrap", gap: "10px", justifyContent: "center", maxWidth: "600px" }}>
            <button
              onClick={this.handleReload}
              style={{ padding: "12px 24px", borderRadius: "14px", background: "linear-gradient(135deg, #00C8D4 0%, #0284c7 100%)", color: "#ffffff", fontWeight: "800", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", border: "none", cursor: "pointer", boxShadow: "0 10px 20px -5px rgba(0, 200, 212, 0.4)" }}
            >
              Reintentar y Cargar
            </button>

            {isImpersonating && (
              <button
                onClick={this.handleExitImpersonation}
                style={{ padding: "12px 24px", borderRadius: "14px", background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)", color: "#ffffff", fontWeight: "800", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", border: "none", cursor: "pointer", boxShadow: "0 10px 20px -5px rgba(255, 0, 150, 0.35)" }}
              >
                Salir de Asistencia y Volver al Panel Admin
              </button>
            )}

            <button
              onClick={this.handleResetAll}
              style={{ padding: "12px 20px", borderRadius: "14px", backgroundColor: "#ffffff", border: "1px solid #cbd5e1", color: "#475569", fontWeight: "700", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", cursor: "pointer" }}
            >
              Limpiar Caché y Volver al Inicio
            </button>
          </div>

          {/* Detalles técnicos colapsables para diagnóstico */}
          {this.state.error && (
            <details style={{ marginTop: "2rem", maxWidth: "650px", width: "100%", textAlign: "left", backgroundColor: "#0f172a", borderRadius: "12px", padding: "12px 16px", color: "#94a3b8", fontSize: "11px" }}>
              <summary style={{ cursor: "pointer", fontWeight: "bold", color: "#00C8D4" }}>
                Ver Diagnóstico Técnico
              </summary>
              <pre style={{ marginTop: "8px", overflowX: "auto", whiteSpace: "pre-wrap", color: "#f1f5f9" }}>
                {this.state.error.toString()}
                {"\n"}
                {this.state.error.stack}
              </pre>
            </details>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}

// Helper robusto para importaciones dinámicas nombradas con reintento breve y recuperación única anti-bucle
function lazyNamed<T extends Record<string, any>>(
  importFn: () => Promise<T>,
  exportName: keyof T
) {
  return lazy(async () => {
    const loadModule = async () => {
      const module = await importFn();
      if (!module || !module[exportName]) {
        throw new Error(`Modulo ${String(exportName)} no encontrado`);
      }
      return { default: module[exportName] };
    };

    try {
      return await loadModule();
    } catch (firstError) {
      // Reintento único rápido en memoria ante microcorte de red antes de recargar página
      await new Promise((resolve) => setTimeout(resolve, 250));
      try {
        return await loadModule();
      } catch (error) {
        console.error(`Error al cargar módulo dinámico ${String(exportName)}:`, error || firstError);
        if (isDynamicModuleError(error)) {
          const recovering = await attemptChunkRecoveryOnce(`lazyNamed:${String(exportName)}`);
          if (recovering) {
            return new Promise<never>(() => { });
          }
        }
        throw error;
      }
    }
  });
}

// Wrapper para lazy import con autorecuperación unificada en caso de nuevo despliegue
function lazyWithRetry(importFn: () => Promise<any>) {
  return lazy(async () => {
    try {
      return await importFn();
    } catch (firstError) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      try {
        return await importFn();
      } catch (error) {
        console.error("Error al cargar chunk dinámico:", error || firstError);
        if (isDynamicModuleError(error)) {
          const recovering = await attemptChunkRecoveryOnce("lazyWithRetry");
          if (recovering) {
            return new Promise<never>(() => { });
          }
        }
        throw error;
      }
    }
  });
}

// Importaciones dinámicas (React.lazy) para optimización masiva de rendimiento
const NotFound = lazyNamed(() => import("./pages/NotFound"), "NotFound");
const MainHomeWrapper = lazyNamed(() => import("./components/home/MainHomeWrapper"), "MainHomeWrapper");
const HomeV2 = lazyNamed(() => import("./pages/HomeV2"), "HomeV2");
const Login = lazyNamed(() => import("./pages/Login"), "Login");
const Registro = lazyNamed(() => import("./pages/Registro"), "Registro");
const PreRegistro = lazyNamed(() => import("./pages/PreRegistro"), "PreRegistro");
const Perfil = lazyNamed(() => import("./pages/Perfil"), "Perfil");
const AdminLogin = lazyNamed(() => import("./pages/AdminLogin"), "AdminLogin");
const Destinos = lazyNamed(() => import("./pages/Destinos"), "Destinos");
const DestinoDetalle = lazyNamed(() => import("./pages/DestinoDetalle"), "DestinoDetalle");
const Establecimientos = lazyNamed(() => import("./pages/Establecimientos"), "Establecimientos");
const EstablecimientoDetalle = lazyNamed(() => import("./pages/EstablecimientoDetalle"), "EstablecimientoDetalle");
const HotelesEnVenezuela = lazyNamed(() => import("./pages/HotelesEnVenezuela"), "HotelesEnVenezuela");
const OwnerDashboard = lazyNamed(() => import("./pages/OwnerDashboard"), "OwnerDashboard");
const AndromedaPanel = lazyNamed(() => import("./pages/AndromedaPanel"), "AndromedaPanel");
const InteractiveMap = lazyNamed(() => import("./pages/InteractiveMap"), "InteractiveMap");
const NationalParks = lazyNamed(() => import("./pages/NationalParks"), "NationalParks");
const NationalParkDetail = lazyNamed(() => import("./pages/NationalParkDetail"), "NationalParkDetail");
const B2BMarketplace = lazyNamed(() => import("./pages/B2BMarketplace"), "B2BMarketplace");
const Comparar = lazyNamed(() => import("./pages/Comparar"), "Comparar");
const Membresias = lazyNamed(() => import("./pages/Membresias"), "Membresias");
const ReportarPago = lazyNamed(() => import("./pages/ReportarPago"), "ReportarPago");
const Privacidad = lazyNamed(() => import("./pages/Privacidad"), "Privacidad");
const Terminos = lazyNamed(() => import("./pages/Terminos"), "Terminos");
const Contrato = lazyNamed(() => import("./pages/Contrato"), "Contrato");
const ContratoAlianzas = lazyNamed(() => import("./pages/ContratoAlianzas"), "ContratoAlianzas");
const AdminPagos = lazyNamed(() => import("./pages/admin/AdminPagos"), "AdminPagos");

// Admin Sub-routed Panels
const AdminDashboard = lazyNamed(() => import("./pages/admin/AdminDashboard"), "AdminDashboard");
const AdminAprobaciones = lazyNamed(() => import("./pages/admin/AdminAprobaciones"), "AdminAprobaciones");
const AdminEstablecimientos = lazyNamed(() => import("./pages/admin/AdminEstablecimientos"), "AdminEstablecimientos");
const AdminEstablecimientoNuevo = lazyNamed(() => import("./pages/admin/AdminEstablecimientoNuevo"), "AdminEstablecimientoNuevo");
const AdminPrioridades = lazyNamed(() => import("./pages/admin/AdminPrioridades"), "AdminPrioridades");
const AdminUsuarios = lazyNamed(() => import("./pages/admin/AdminUsuarios"), "AdminUsuarios");
const AdminCategorias = lazyNamed(() => import("./pages/admin/AdminCategorias"), "AdminCategorias");
const AdminDestinos = lazyNamed(() => import("./pages/admin/AdminDestinos"), "AdminDestinos");
const AdminReservas = lazyNamed(() => import("./pages/admin/AdminReservas"), "AdminReservas");
const AdminBlog = lazyNamed(() => import("./pages/admin/AdminBlog"), "AdminBlog");
const AdminPaquetes = lazyNamed(() => import("./pages/admin/AdminPaquetes"), "AdminPaquetes");
const AdminParques = lazyNamed(() => import("./pages/admin/AdminParques"), "AdminParques");
const AdminSitios = lazyNamed(() => import("./pages/admin/AdminSitios"), "AdminSitios");
const AdminTips = lazyNamed(() => import("./pages/admin/AdminTips"), "AdminTips");
const AdminCotizaciones = lazyNamed(() => import("./pages/admin/AdminCotizaciones"), "AdminCotizaciones");
const AdminContratos = lazyNamed(() => import("./pages/admin/AdminContratos"), "AdminContratos");
const AdminTasas = lazyNamed(() => import("./pages/admin/AdminTasas"), "AdminTasas");
const AdminContenido = lazyNamed(() => import("./pages/admin/AdminContenido"), "AdminContenido");
const AdminSeoHome = lazyNamed(() => import("./pages/admin/AdminSeoHome"), "AdminSeoHome");
const AdminB2B = lazyNamed(() => import("./pages/admin/AdminB2B"), "AdminB2B");
const AdminComercial = lazyNamed(() => import("./pages/admin/AdminComercial"), "AdminComercial");
const AdminAnaliticas = lazyNamed(() => import("./pages/admin/AdminAnaliticas"), "AdminAnaliticas");
const AdminLeadsCapturados = lazyNamed(() => import("./pages/admin/AdminLeadsCapturados"), "AdminLeadsCapturados");
const AdminLinkHub = lazyNamed(() => import("./pages/admin/AdminLinkHub"), "AdminLinkHub");
const AdminConfig = lazyNamed(() => import("./pages/admin/AdminConfig"), "AdminConfig");
const AdminCorreos = lazyNamed(() => import("./pages/admin/AdminCorreos"), "AdminCorreos");
const AdminFinanzas = lazyNamed(() => import("./pages/admin/AdminFinanzas"), "AdminFinanzas");
const AdminSolicitudes = lazyNamed(() => import("./pages/admin/AdminSolicitudes"), "AdminSolicitudes");
const AdminReservasPaquetes = lazyNamed(() => import("./pages/admin/AdminReservasPaquetes"), "AdminReservasPaquetes");
const AdminReseñas = lazyNamed(() => import("./pages/admin/AdminReseñas"), "AdminReseñas");
const AdminClientes = lazyNamed(() => import("./pages/admin/AdminClientes"), "AdminClientes");
const AdminSaaS = lazyNamed(() => import("./pages/admin/AdminSaaS"), "AdminSaaS");
const AdminLogs = lazyNamed(() => import("./pages/admin/AdminLogs"), "AdminLogs");
const AdminSecurityForensics = lazyNamed(() => import("./pages/admin/AdminSecurityForensics"), "AdminSecurityForensics");
const AdminGuiones = lazyNamed(() => import("./pages/admin/AdminGuiones"), "AdminGuiones");
const AdminChannelManager = lazyNamed(() => import("./pages/admin/AdminChannelManager"), "AdminChannelManager");
const AdminDashboardsAlfa = lazyNamed(() => import("./pages/admin/AdminDashboardsAlfa"), "AdminDashboardsAlfa");
const AdminKYC = lazyNamed(() => import("./pages/admin/AdminKYC"), "AdminKYC");
const AdminTransfers = lazyNamed(() => import("./pages/admin/AdminTransfers"), "AdminTransfers");
const AdminExperiences = lazyNamed(() => import("./pages/admin/AdminExperiences"), "AdminExperiences");
const AdminSoporte = lazyNamed(() => import("./pages/admin/AdminSoporte"), "AdminSoporte");
const AdminAlerts = lazyNamed(() => import("./pages/admin/AdminAlerts"), "AdminAlerts");
const AdminLoyaltyCoupons = lazyNamed(() => import("./pages/admin/AdminLoyaltyCoupons"), "AdminLoyaltyCoupons");
const AdminDynamicPricing = lazyNamed(() => import("./pages/admin/AdminDynamicPricing"), "AdminDynamicPricing");
const AdminAgenda = lazyNamed(() => import("./pages/admin/AdminAgenda"), "AdminAgenda");
const Centauros = lazyNamed(() => import("./pages/Centauros"), "Centauros");
const CustomPageViewer = lazyNamed(() => import("./pages/CustomPageViewer"), "CustomPageViewer");
const Paquetes = lazyNamed(() => import("./pages/Paquetes"), "Paquetes");
const LinkHub = lazyNamed(() => import("./pages/LinkHub"), "LinkHub");
const BlogDetalle = lazyNamed(() => import("./pages/BlogDetalle"), "BlogDetalle");
const SitioDetalle = lazyNamed(() => import("./pages/SitioDetalle"), "SitioDetalle");
const GuiaRutasIndex = lazyNamed(() => import("./pages/GuiaRutasIndex"), "GuiaRutasIndex");
const GuiaDetallePage = lazyNamed(() => import("./pages/GuiaDetallePage"), "GuiaDetallePage");
const AvesDeVenezuelaPorZona = lazyNamed(() => import("./pages/AvesDeVenezuelaPorZona"), "AvesDeVenezuelaPorZona");
const EditorialReportPage = lazyNamed(() => import("./pages/EditorialReportPage"), "EditorialReportPage");
const AdminEditorialReports = lazyNamed(() => import("./pages/admin/AdminEditorialReports"), "AdminEditorialReports");
const AdminCertificadoExcelencia = lazyNamed(() => import("./pages/admin/AdminCertificadoExcelencia"), "AdminCertificadoExcelencia");
const ZoologicosYAcuarios = lazyNamed(() => import("./pages/ZoologicosYAcuarios"), "ZoologicosYAcuarios");
const ExcelenciaLanding = lazyNamed(() => import("./pages/ExcelenciaLanding"), "ExcelenciaLanding");
const Top10Hoteles = lazyNamed(() => import("./pages/Top10Hoteles"), "Top10Hoteles");
const LegalUploadResolution = lazyNamed(() => import("./pages/legal/LegalUploadResolution"), "LegalUploadResolution");
const Blog = lazyNamed(() => import("./pages/Blog"), "Blog");
const SitiosTuristicos = lazyNamed(() => import("./pages/SitiosTuristicos"), "SitiosTuristicos");
const PerfilKYC = lazyNamed(() => import("./pages/PerfilKYC"), "PerfilKYC");
const AsistenteViajesIA = lazyNamed(() => import("./pages/AsistenteViajesIA"), "AsistenteViajesIA");
const PublicSupportPage = lazyNamed(() => import("./pages/PublicSupportPage"), "PublicSupportPage");
const AdminIaViajes = lazyNamed(() => import("./pages/admin/AdminIaViajes"), "AdminIaViajes");
const AdminExpedicionRutas = lazyNamed(() => import("./pages/admin/AdminExpedicionRutas"), "AdminExpedicionRutas");
const AdminDepartamentoVentas = lazyNamed(() => import("./pages/admin/AdminDepartamentoVentas"), "AdminDepartamentoVentas");
const VerificarRegistro = lazyNamed(() => import("./pages/VerificarRegistro"), "VerificarRegistro");
const AdminAsistencia = lazyWithRetry(() => import("./pages/admin/AdminAsistencia"));
const AdminContabilidad = lazyWithRetry(() => import("./pages/admin/AdminContabilidad"));
const AdminInfluencers = lazyWithRetry(() => import("./pages/admin/AdminInfluencers"));

// Importación del Agente IA sin llaves apuntando a la carpeta admin
const AdminConversacionalIA = lazyWithRetry(() => import("./pages/admin/AdminConversacionalIA"));

// Importación de la arquitectura multi-tenant de los Nodos Cliente
const TenantApp = lazyWithRetry(() => import("./tenants/TenantApp"));

function RedirectToAvesCanonical() {
  const [, setLocation] = useLocation();
  useEffect(() => {
    setLocation("/ecoturismo/aves-de-venezuela-por-zona", { replace: true });
  }, [setLocation]);
  return null;
}

function AdminShell() {
  return (
    <AdminLayout>
      <Switch>
        <Route path="/admin" component={AdminDashboard} />
        <Route path="/admin/" component={AdminDashboard} />
        <Route path="/admin/aprobaciones" component={AdminAprobaciones} />
        <Route path="/admin/establecimientos" component={AdminEstablecimientos} />
        <Route path="/admin/certificado-excelencia" component={AdminCertificadoExcelencia} />
        <Route path="/admin/establecimientos/nuevo" component={AdminEstablecimientoNuevo} />
        <Route path="/admin/establecimientos/:id/editar" component={AdminEstablecimientoNuevo} />
        <Route path="/admin/prioridades" component={AdminPrioridades} />
        <Route path="/admin/usuarios" component={AdminUsuarios} />
        <Route path="/admin/categorias" component={AdminCategorias} />
        <Route path="/admin/destinos" component={AdminDestinos} />
        <Route path="/admin/reservas" component={AdminReservas} />
        <Route path="/admin/blog" component={AdminBlog} />
        <Route path="/admin/marketing/reportajes" component={AdminEditorialReports} />
        <Route path="/admin/paquetes" component={AdminPaquetes} />
        <Route path="/admin/parques" component={AdminParques} />
        <Route path="/admin/sitios" component={AdminSitios} />
        <Route path="/admin/tips" component={AdminTips} />
        <Route path="/admin/cotizaciones" component={AdminCotizaciones} />
        <Route path="/admin/tasas" component={AdminTasas} />
        <Route path="/admin/contenido" component={AdminContenido} />
        <Route path="/admin/seo" component={AdminSeoHome} />
        <Route path="/admin/seo-home" component={AdminSeoHome} />
        <Route path="/admin/b2b" component={AdminB2B} />
        <Route path="/admin/pre-registros" component={AdminDepartamentoVentas} />
        <Route path="/admin/pre-registro" component={AdminDepartamentoVentas} />
        <Route path="/admin/departamento-ventas" component={AdminDepartamentoVentas} />
        <Route path="/admin/ventas" component={AdminDepartamentoVentas} />
        <Route path="/admin/comercial" component={AdminComercial} />
        <Route path="/admin/analiticas" component={AdminAnaliticas} />
        <Route path="/admin/leads-capturados" component={AdminLeadsCapturados} />
        <Route path="/admin/leads" component={AdminLeadsCapturados} />
        <Route path="/admin/linkhub" component={AdminLinkHub} />
        <Route path="/admin/config" component={AdminConfig} />
        <Route path="/admin/correos" component={AdminCorreos} />
        <Route path="/admin/correo-comercial" component={AdminCorreos} />
        <Route path="/admin/contratos" component={AdminContratos} />
        <Route path="/admin/finanzas" component={AdminFinanzas} />
        <Route path="/admin/pagos" component={AdminPagos} />
        <Route path="/admin/solicitudes" component={AdminSolicitudes} />
        <Route path="/admin/reservas-paquetes" component={AdminReservasPaquetes} />
        <Route path="/admin/reseñas" component={AdminReseñas} />
        <Route path="/admin/ia-conversacional" component={AdminConversacionalIA} />
        <Route path="/admin/asistente-guiones" component={AdminGuiones} />
        <Route path="/admin/clientes" component={AdminClientes} />
        <Route path="/admin/saas" component={AdminSaaS} />
        <Route path="/admin/logs" component={AdminLogs} />
        <Route path="/admin/seguridad-forense" component={AdminSecurityForensics} />
        <Route path="/admin/channel-manager" component={AdminChannelManager} />
        <Route path="/admin/kyc" component={AdminKYC} />
        <Route path="/admin/transfers" component={AdminTransfers} />
        <Route path="/admin/experiences" component={AdminExperiences} />
        <Route path="/admin/experiencias" component={AdminExperiences} />
        <Route path="/admin/soporte" component={AdminSoporte} />
        <Route path="/admin/alerts" component={AdminAlerts} />
        <Route path="/admin/loyalty-coupons" component={AdminLoyaltyCoupons} />
        <Route path="/admin/dynamic-pricing" component={AdminDynamicPricing} />
        <Route path="/admin/ia-viajes" component={AdminIaViajes} />
        <Route path="/admin/agenda" component={AdminAgenda} />
        <Route path="/admin/expedicion-rutas" component={AdminExpedicionRutas} />
        <Route path="/admin/influencers" component={AdminInfluencers} />
        <Route path="/admin/creadores" component={AdminInfluencers} />
        <Route path="/admin/asistencia" component={AdminAsistencia} />
        <Route path="/admin/contabilidad" component={AdminContabilidad} />
        <Route path="/admin/dashboards-alfa" component={AdminDashboardsAlfa} />
      </Switch>
    </AdminLayout>
  );
}

function App() {
  const [location, setLocation] = useLocation();
  const { user, profile, trackLocation } = useAuth();

  // 1. Detección y Enrutamiento Multi-tenant (SaaS Tenant Redirect)
  const params = new URLSearchParams(window.location.search);
  const currentPathLower = window.location.pathname.toLowerCase();
  const hasTenantParam =
    params.has("tenant") ||
    params.has("tenant_id") ||
    params.has("establishment") ||
    (params.has("folio") && (currentPathLower === "/portal" || currentPathLower === "/saas"));
  const hostname = window.location.hostname;
  const cleanHost = hostname.toLowerCase().replace(/^www\./, "").trim();
  const isLocal = cleanHost === "localhost" || cleanHost === "127.0.0.1";
  const isMainPlatformDomain = cleanHost === "hotelesdevenezuela.com" || cleanHost === "hoteles-de-venezuela.pages.dev";

  // Si no es el dominio de la plataforma principal ni localhost, o coincide con un tenant registrado
  const isCustomDomain = (!isLocal && !isMainPlatformDomain) || Object.values(TENANTS_REGISTRY).some(
    (t) => {
      if (!t.domain) return false;
      const cleanDomain = t.domain.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].trim();
      return cleanDomain === cleanHost || cleanHost.includes(t.slug.toLowerCase().replace(/-/g, ""));
    }
  );
  const isEnvTenant = !!import.meta.env.VITE_TENANT_SLUG;

  // Manejador estático inmediato para verificación de Meta/Facebook
  if (typeof window !== "undefined" && window.location.pathname.includes("ra4gpl4v796c05gwjx9ort6peoysiz")) {
    return (
      <div style={{ padding: "20px", fontFamily: "sans-serif" }}>
        ra4gpl4v796c05gwjx9ort6peoysiz
      </div>
    );
  }

  // Desviar a la vista del nodo inquilino si aplica
  if (isEnvTenant || hasTenantParam || (isCustomDomain && !isLocal)) {
    return <TenantApp />;
  }


  // Scroll to top on route change and sanitize any residual 404 document.title on valid routes
  useEffect(() => {
    window.scrollTo(0, 0);
    if (typeof document !== "undefined" && document.title.startsWith("404")) {
      document.title = "Hoteles de Venezuela | Reservas sin intermediarios | Hoteles en Venezuela";
    }
  }, [location]);

  // Track location changes
  useEffect(() => {
    trackLocation(location);
  }, [location, trackLocation]);

  useEffect(() => {
    async function autoSyncLocalRoomPhotos() {
      try {
        const rawPhotos = localStorage.getItem("hdv_room_photos");
        if (!rawPhotos) return;
        const parsed = JSON.parse(rawPhotos);
        for (const [roomId, photosList] of Object.entries(parsed)) {
          if (Array.isArray(photosList) && photosList.length > 0) {
            const primary = photosList[0];
            await supabase
              .from("rooms")
              .update({
                photos: photosList,
                primary_image: primary,
                cover_image: primary
              })
              .eq("id", roomId);
          }
        }
      } catch (err) {
        console.warn("AutoSync room photos warning:", err);
      }
    }
    autoSyncLocalRoomPhotos();
    if (typeof window !== "undefined") {
      window.addEventListener("hdv_room_photos_updated", autoSyncLocalRoomPhotos);
      return () => window.removeEventListener("hdv_room_photos_updated", autoSyncLocalRoomPhotos);
    }
  }, []);

  const { data: settings = [] } = useQuery<any[]>({
    queryKey: ["site-settings"],
    queryFn: async () => {
      try {
        const { data, error } = await supabase.from("site_settings").select("*");
        if (error) throw error;
        return data || [];
      } catch (e) {
        console.warn("Error cargando configuración pública:", e);
        return [];
      }
    }
  });

  const maintenanceConfig = settings.find(s => {
    const k = s?.setting_key || s?.settingKey || s?.key;
    return k === "maintenance_mode";
  });
  const isMaintenanceMode = (maintenanceConfig?.setting_value ?? maintenanceConfig?.settingValue ?? maintenanceConfig?.value) === "true";
  const isBypassed = isStrictAdminUser(user, profile);
  const isAdminRoute = location.startsWith("/admin") || location === "/hdv-acceso-llc2027" || location === "/login";

  if (isMaintenanceMode && !isBypassed && !isAdminRoute) {
    return <Mantenimiento />;
  }

  const handleSendQuickNoteToAgenda = (note: QuickNoteItem) => {
    enqueueQuickNoteForAgenda(note);
    const emailLower = String(user?.email || profile?.email || "").toLowerCase().trim();
    const isSandboxOwner = isRestrictedSandboxOwnerEmail(emailLower);
    const isAdminUser = !isSandboxOwner && isStrictAdminUser(user, profile);
    const primaryRole = isAdminUser
      ? "admin"
      : isSandboxOwner
        ? "owner"
        : resolveUserPrimaryRole(user, profile);

    const targetRoute =
      primaryRole === "admin"
        ? "/admin/agenda"
        : primaryRole === "owner"
          ? "/mis-negocios?tab=agenda"
          : "/panel-turista?tab=calendario";

    const currentFull =
      typeof window !== "undefined"
        ? window.location.pathname + window.location.search
        : location;

    if (currentFull !== targetRoute) {
      setLocation(targetRoute);
    }
  };

  return (
    <AppErrorBoundary>
      <LiveLeadsProvider>
        <MainLayout>
        <Suspense fallback={
          <div className="min-h-[60vh] flex flex-col items-center justify-center bg-transparent">
            {/* Subtle loading spinner using official colors */}
            <div className="relative w-12 h-12">
              <div className="absolute inset-0 rounded-full border-4 border-[#1a0533] opacity-30" />
              <div className="absolute inset-0 rounded-full border-4 border-t-[#00C8D4] border-r-[#FF0096] animate-spin" />
            </div>
            <p className="text-[10px] uppercase font-black text-gray-400 tracking-[0.2em] mt-4 animate-pulse">
              Cargando Experiencia...
            </p>
          </div>
        }>
          <Switch>
            {/* Rutas Públicas */}
            <Route path="/" component={MainHomeWrapper} />
            <Route path="/home-v2">{() => <HomeV2 />}</Route>
            <Route path="/home-v1">{() => <Home />}</Route>
            <Route path="/login" component={Login} />
            <Route path="/registro" component={Registro} />
            <Route path="/pre-registro" component={PreRegistro} />
            <Route path="/registro-rapido" component={PreRegistro} />
            <Route path="/registro-negocio" component={PreRegistro} />
            <Route path="/verificar-registro/:folio" component={VerificarRegistro} />
            <Route path="/perfil" component={Perfil} />
            <Route path="/panel-turista" component={Perfil} />
            <Route path="/perfil/kyc" component={PerfilKYC} />
            <Route path="/hdv-acceso-llc2027" component={AdminLogin} />
            <Route path="/admin/login" component={AdminLogin} />
            <Route path="/hoteles-en-venezuela" component={HotelesEnVenezuela} />
            <Route path="/establecimientos" component={Establecimientos} />
            <Route path="/explorar" component={Establecimientos} />
            <Route path="/buscar" component={Establecimientos} />
            <Route path="/establecimiento/:slug" component={EstablecimientoDetalle} />
            <Route path="/app/:slug" component={EstablecimientoDetalle} />
            <Route path="/hotel/:slug" component={EstablecimientoDetalle} />
            <Route path="/posada/:slug" component={EstablecimientoDetalle} />
            <Route path="/restaurante/:slug" component={EstablecimientoDetalle} />
            <Route path="/destinos" component={Destinos} />
            <Route path="/destinos/:slug" component={DestinoDetalle} />
            <Route path="/destino/:slug" component={DestinoDetalle} />
            <Route path="/mapa" component={InteractiveMap} />
            <Route path="/parques" component={NationalParks} />
            <Route path="/parques-nacionales" component={NationalParks} />
            <Route path="/parque/:slug" component={NationalParkDetail} />
            <Route path="/servicios-b2b" component={B2BMarketplace} />
            <Route path="/comparar" component={Comparar} />
            <Route path="/paquetes" component={Paquetes} />
            <Route path="/links" component={LinkHub} />
            <Route path="/blog" component={Blog} />
            <Route path="/sitios-turisticos" component={SitiosTuristicos} />

            <Route path="/membresias" component={Membresias} />
            <Route path="/reportar-pago" component={ReportarPago} />
            <Route path="/privacidad" component={Privacidad} />
            <Route path="/terminos" component={Terminos} />
            <Route path="/terminos-y-condiciones" component={Terminos} />
            <Route path="/condiciones" component={Terminos} />
            <Route path="/contrato" component={Contrato} />
            <Route path="/contrato-alianzas" component={ContratoAlianzas} />
            <Route path="/alianza-prestigio-2027" component={ContratoAlianzas} />
            <Route path="/prestigio-2026" component={ExcelenciaLanding} />
            <Route path="/top-10-hoteles" component={Top10Hoteles} />
            <Route path="/los-10-mejores-hoteles" component={Top10Hoteles} />
            <Route path="/mejores-hoteles-venezuela" component={Top10Hoteles} />
            <Route path="/sitemap">
              {() => {
                if (typeof window !== "undefined") {
                  window.location.replace("/sitemap.xml");
                }
                return null;
              }}
            </Route>
            <Route path="/viaje-ia" component={AsistenteViajesIA} />
            <Route path="/asistente-ia" component={AsistenteViajesIA} />
            <Route path="/soporte" component={PublicSupportPage} />
            <Route path="/soporte-tecnico" component={PublicSupportPage} />
            <Route path="/contacto" component={PublicSupportPage} />
            <Route path="/legal/upload-resolution" component={LegalUploadResolution} />
            <Route path="/upload-resolution" component={LegalUploadResolution} />

            {/* Dashboards Propietarios */}
            <Route path="/mis-negocios" component={OwnerDashboard} />
            <Route path="/panel-propietario" component={OwnerDashboard} />
            <Route path="/owner-dashboard" component={OwnerDashboard} />
            <Route path="/andromeda">
              {() => <AdminLayout><AndromedaPanel /></AdminLayout>}
            </Route>

            {/* Rutas del Panel Administrativo Envolvente */}
            <Route path="/admin" component={AdminShell} />
            <Route path="/admin/*" component={AdminShell} />

            {/* Guías prácticas y fichas informativas (/guia y /guia/:slug) */}
            <Route path="/guia" component={GuiaRutasIndex} />
            <Route path="/guia/:slug" component={GuiaDetallePage} />

            {/* Guía editorial SEO de Ecoturismo: Aves de Venezuela por Zona + Reportajes Top-10 dinámicos */}
            <Route path="/ecoturismo/aves-de-venezuela-por-zona" component={AvesDeVenezuelaPorZona} />
            <Route path="/aves-de-venezuela" component={RedirectToAvesCanonical} />
            <Route path="/reportajes/:slug" component={EditorialReportPage} />

            {/* Categoría nativa: Zoológicos, Acuarios y Parques Temáticos */}
            <Route path="/zoologicos-acuarios-parques-tematicos" component={ZoologicosYAcuarios} />
            <Route path="/zoologicos-y-acuarios" component={ZoologicosYAcuarios} />

            {/* Atajos y Catch-all */}
            <Route path="/blog/:slug" component={BlogDetalle} />
            <Route path="/sitio/:slug" component={SitioDetalle} />
            <Route path="/crm">
              {() => <AdminLayout><AdminComercial /></AdminLayout>}
            </Route>
            <Route path="/centaurus">
              {() => <AdminLayout><Centauros /></AdminLayout>}
            </Route>
            <Route path="/:slug" component={CustomPageViewer} />
            <Route component={NotFound} />
          </Switch>
        </Suspense>
        </MainLayout>
        <QuickNotesFloat
          onSendToAgenda={handleSendQuickNoteToAgenda}
          onSyncNote={syncQuickNotesToSupabase}
        />
        <LiveLeadsToastPortal />
      </LiveLeadsProvider>
    </AppErrorBoundary>
  );
}

export default App;