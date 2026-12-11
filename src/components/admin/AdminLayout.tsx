import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { isRestrictedSandboxOwnerEmail } from "@/lib/ownerAccessPolicy";
import {
  Building2, MapPin, Users, FileText, Package, BarChart3, Tag,
  Newspaper, Settings, Globe, ShieldCheck, DollarSign, ClipboardList,
  Sparkles, Bot, Network, Shield, Car, Compass, AlertTriangle, Ticket, LayoutDashboard,
  Search, Bell, ChevronLeft, ChevronRight, X, ShieldAlert, Menu,
  ArrowUpDown, Receipt, MessageSquare, Star, Mail, Link2, LogOut, ChevronDown,
  Calendar, TrendingUp, Activity, Edit3, Briefcase, HelpCircle, BookOpen, Cpu, LifeBuoy, Scale, Layers,
  ArrowRight, Pin, PinOff
} from "lucide-react";
import { useBcvExchangeRate } from "@/hooks/useBcvExchangeRate";
import {
  fetchRemotePinnedHrefs,
  getPinnedStorageKey,
  normalizePinnedUserKey,
  readLocalPinnedHrefs,
  sanitizePinnedHrefs,
  saveRemotePinnedHrefs,
  writeLocalPinnedHrefs,
} from "@/lib/adminPinnedModules";

// Colores Oficiales (Sistemas de Contraste)
const FUCSIA = "#FF0096"; // Botones premium y llamados de atención
const CIAN = "#00C8D4";   // Acentos primarios, B2B e ítems recomendados
const PURPURA = "#9B00CC"; // Gradiente secundario

interface MenuItem {
  label: string;
  href: string;
  icon: React.ComponentType<any>;
}

interface CategoryGroup {
  name: string;
  items: MenuItem[];
}

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, profile, loading, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [currentPath] = useLocation();
  const [fullPath, setFullPath] = useState(() => typeof window !== "undefined" ? window.location.pathname + window.location.search : currentPath);

  const currentUserEmail = (user?.email || profile?.email || "").toLowerCase().trim();
  const isRestrictedSandboxOwner = isRestrictedSandboxOwnerEmail(currentUserEmail);

  // Verificación Estricta de Administrador Master (Seguridad de la Matriz Central HDV)
  const isMasterAdmin = React.useMemo(() => {
    if (loading) return null; // pendiente de cargar auth
    if (!user) return false;

    const email = (user.email || profile?.email || "").toLowerCase().trim();
    // Bloqueo absoluto para propietarios en modo pruebas / pre-inducción (ej. ramiropf26@gmail.com)
    if (isRestrictedSandboxOwnerEmail(email)) return false;

    const role = (profile?.role || "").toLowerCase().trim();

    // 1. Verificar si el rol de usuario es admin o superadmin
    if (role === "admin" || role === "superadmin" || role === "administrator") return true;

    // 2. Verificar emails oficiales de la Administración General
    if (
      email === "hotelesdevenezuela77@gmail.com" ||
      email === "webmasterpro177@gmail.com" ||
      email === "admin@hotelesdevenezuela.com"
    ) {
      return true;
    }

    // 3. Bypass solo para entorno de pruebas local (localhost / 127.0.0.1)
    const isLocal = typeof window !== "undefined" && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");
    if (isLocal && localStorage.getItem("hdv_admin_bypass") === "true") {
      return true;
    }

    return false;
  }, [user, profile, loading]);

  // Rutas de administración accesibles para propietarios autenticados (bloqueadas para cuentas sandbox pre-inducción)
  const isOwnerAccessibleAdminRoute =
    !isRestrictedSandboxOwner &&
    (currentPath.startsWith("/admin/establecimientos/nuevo") ||
      (currentPath.startsWith("/admin/establecimientos/") && currentPath.includes("/editar")));

  // Redirección automática si el usuario no tiene rango de Administrador Master y no está en una ruta permitida para propietarios
  useEffect(() => {
    if (isMasterAdmin === false) {
      if (user && isOwnerAccessibleAdminRoute) {
        return;
      }
      if (isRestrictedSandboxOwner || profile?.role === "owner" || profile?.role === "business_owner") {
        setLocation("/mis-negocios");
      } else {
        setLocation("/hdv-acceso-llc2027");
      }
    }
  }, [isMasterAdmin, isRestrictedSandboxOwner, profile, setLocation, user, isOwnerAccessibleAdminRoute]);

  useEffect(() => {
    const updateFullPath = () => {
      const current = window.location.pathname + window.location.search;
      setFullPath(current);
    };
    updateFullPath();
    window.addEventListener("popstate", updateFullPath);
    const interval = setInterval(updateFullPath, 150);
    return () => {
      window.removeEventListener("popstate", updateFullPath);
      clearInterval(interval);
    };
  }, [currentPath]);

  // Estados de control de la UI
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    const saved = localStorage.getItem("hdv_admin_sidebar_open");
    return saved !== null ? saved === "true" : true;
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [operatorMenuOpen, setOperatorMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Control de Tasa de Cambio BCV en Tiempo Real
  const { bcvRate, bcvSource, updateRate, syncFromBcvOfficial, syncingBcv } = useBcvExchangeRate();
  const [isBcvModalOpen, setIsBcvModalOpen] = useState(false);
  const [tempBcvRate, setTempBcvRate] = useState(String(bcvRate));
  const [tempBcvSource, setTempBcvSource] = useState(bcvSource);

  const notificationRef = useRef<HTMLDivElement>(null);
  const operatorMenuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mainContentRef = useRef<HTMLElement>(null);

  // Al navegar dentro del panel administrativo principal, reiniciar scroll del contenido derecho al tope
  // manteniendo la posición del menú izquierdo intacta e independiente
  useEffect(() => {
    if (mainContentRef.current) {
      mainContentRef.current.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [currentPath]);

  // Alertas Simuladas en Tiempo Real
  const [notifications, setNotifications] = useState([
    { id: 1, type: "channel", text: "Nueva reserva vía Booking.com en Hesperia Isla Margarita", time: "Hace 2 min", read: false },
    { id: 2, type: "payment", text: "Comisión mensual de $450 por verificar de Posada La Gotera", time: "Hace 15 min", read: false },
    { id: 3, type: "kyc", text: "Socio 'Turismo Canaima C.A.' cargó documentos de registro mercantil", time: "Hace 1 hora", read: true },
  ]);

  // Cerrar menús al hacer click afuera
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
      if (operatorMenuRef.current && !operatorMenuRef.current.contains(event.target as Node)) {
        setOperatorMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Guardar estado del sidebar en localStorage
  const toggleSidebar = () => {
    setSidebarOpen(prev => {
      const next = !prev;
      localStorage.setItem("hdv_admin_sidebar_open", String(next));
      return next;
    });
  };

  // Atajo de teclado global Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(prev => !prev);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setOperatorMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Enfocar buscador al abrir
  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
      setSelectedIndex(0);
    }
  }, [searchOpen]);

  // Lista de Categorías y Submódulos (Estructura de Información Reorganizada)
  const menuCategories: CategoryGroup[] = [
    {
      name: "Seguridad y Forense",
      items: [
        { label: "Seguridad Forense Multi-Dominio", href: "/admin/seguridad-forense", icon: ShieldAlert },
      ]
    },
    {
      name: "Operaciones",
      items: [
        { label: "Resumen", href: "/admin", icon: LayoutDashboard },
        { label: "Dashboards Alfa HDV", href: "/admin/dashboards-alfa", icon: Layers },
        { label: "Establecimientos", href: "/admin/establecimientos", icon: Building2 },
        { label: "Auditoría de Pre-Registros", href: "/admin/pre-registros", icon: ClipboardList },
        { label: "Formulario /pre-registro (V13)", href: "/pre-registro", icon: Sparkles },
        { label: "Asistencia Propietario", href: "/admin/asistencia", icon: HelpCircle },
        { label: "Aprobaciones", href: "/admin/aprobaciones", icon: ShieldCheck },
        { label: "Reservas de Hoteles", href: "/admin/reservas", icon: Calendar },
        { label: "Reservas de Paquetes", href: "/admin/reservas-paquetes", icon: Receipt },
        { label: "Solicitudes", href: "/admin/solicitudes", icon: ClipboardList },
        { label: "Channel Manager", href: "/admin/channel-manager", icon: Network },
        { label: "Verificación KYC", href: "/admin/kyc", icon: ShieldAlert },
        { label: "Traslados y Flota", href: "/admin/transfers", icon: Car },
        { label: "Experiencias", href: "/admin/experiences", icon: Compass },
        { label: "Soporte Técnico (Tickets D&D)", href: "/admin/soporte", icon: LifeBuoy },
        { label: "Nodo Andrómeda-X (NASA)", href: "/admin?tab=andromeda_ops", icon: Cpu },
        { label: "Auditoría Legal (Resoluciones PDF)", href: "/admin?tab=auditoria_legal", icon: Scale },
        { label: "Agenda y Calendario", href: "/admin/agenda", icon: Calendar },
        { label: "Expedición de Rutas", href: "/admin/expedicion-rutas", icon: MapPin },
        { label: "Gestión de Influencers ($20/Viaje)", href: "/admin/influencers", icon: Sparkles },
      ]
    },
    {
      name: "Marketing y Ventas",
      items: [
        { label: "Leads Capturados", href: "/admin/leads-capturados", icon: MessageSquare },
        { label: "Correo Comercial", href: "/admin/correo-comercial", icon: Mail },
        { label: "Departamento de Ventas", href: "/admin/departamento-ventas", icon: Briefcase },
        { label: "Gestión Comercial", href: "/admin/comercial", icon: Briefcase },
        { label: "Influencers & Creadores", href: "/admin/influencers", icon: Sparkles },
        { label: "Turistas y Usuarios", href: "/admin/usuarios?filter=tourist", icon: Users },
        { label: "Paquetes Turísticos", href: "/admin/paquetes", icon: Package },
        { label: "WhatsApp CRM", href: "/crm", icon: MessageSquare },
        { label: "Base de Clientes", href: "/admin/clientes", icon: Users },
        { label: "Club y Cupones", href: "/admin/loyalty-coupons", icon: Ticket },
        { label: "Reseñas y Opiniones", href: "/admin/reseñas", icon: Star },
        { label: "Tips de Turismo", href: "/admin/tips", icon: Compass },
        { label: "Sitios Turísticos", href: "/admin/sitios", icon: MapPin },
        { label: "Parques Nacionales", href: "/admin/parques", icon: Globe },
        { label: "Link Hub", href: "/admin/linkhub", icon: Link2 },
        { label: "Blog Corporativo", href: "/admin/blog", icon: Newspaper },
      ]
    },
    {
      name: "Finanzas",
      items: [
        { label: "Libro de Finanzas", href: "/admin/finanzas", icon: DollarSign },
        { label: "Libro Contable", href: "/admin/contabilidad", icon: BookOpen },
        { label: "Verificar Pagos", href: "/admin/pagos", icon: Receipt },
        { label: "Cotizaciones", href: "/admin/cotizaciones", icon: FileText },
        { label: "Tasas de Cambio", href: "/admin/tasas", icon: TrendingUp },
        { label: "Transacciones B2B", href: "/admin/b2b", icon: ArrowUpDown },
        { label: "Precios BI Dinámicos", href: "/admin/dynamic-pricing", icon: TrendingUp },
        { label: "Gestión de Planes SaaS", href: "/admin/saas", icon: Building2 },
      ]
    },
    {
      name: "IA y Analítica",
      items: [
        { label: "Centaurus IA", href: "/centaurus", icon: Star },
        { label: "Andromeda Analytics", href: "/andromeda", icon: Sparkles },
        { label: "Telemetría NASA Andrómeda-X", href: "/admin?tab=andromeda_ops", icon: Cpu },
        { label: "Agente IA Chat", href: "/admin/ia-conversacional", icon: Bot },
        { label: "Asistente Guiones", href: "/admin/asistente-guiones", icon: Sparkles },
        { label: "Reportes Analíticos", href: "/admin/analiticas", icon: BarChart3 },
        { label: "Auditoría de Logs", href: "/admin/logs", icon: Shield },
        { label: "Monitoreo IA Viajes", href: "/admin/ia-viajes", icon: Activity },
      ]
    },
    {
      name: "Configuración",
      items: [
        { label: "Configuración General", href: "/admin/config", icon: Settings },
        { label: "Editar Home y Portada", href: "/admin/contenido", icon: Edit3 },
        { label: "Páginas SEO", href: "/admin/seo", icon: Globe },
        { label: "SEO Home Editor", href: "/admin/seo-home", icon: Search },
        { label: "Gestión de Usuarios", href: "/admin/usuarios", icon: Users },
        { label: "Categorías de Negocios", href: "/admin/categorias", icon: Tag },
        { label: "Destinos y Regiones", href: "/admin/destinos", icon: MapPin },
        { label: "Plantillas de Correos", href: "/admin/correos", icon: Mail },
        { label: "Alertas del Sistema", href: "/admin/alerts", icon: AlertTriangle },
        { label: "Prioridades de Carga", href: "/admin/prioridades", icon: ArrowUpDown },
      ]
    }
  ];

  // Aplanar todos los subenlaces para el buscador global Ctrl+K y resolución de módulos anclados
  const flatMenuItems = menuCategories.flatMap(cat =>
    cat.items.map(item => ({ ...item, category: cat.name }))
  );

  // Mapa único por href (evita duplicados si un módulo aparece en 2 categorías)
  const allowedHrefKey = flatMenuItems.map((i) => i.href).join("|");
  const uniqueMenuItemsMap = React.useMemo(() => {
    const map = new Map<string, MenuItem & { category: string }>();
    for (const item of flatMenuItems) {
      if (!map.has(item.href)) {
        map.set(item.href, item);
      }
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowedHrefKey]);

  const allowedMenuHrefs = React.useMemo(
    () => new Set(uniqueMenuItemsMap.keys()),
    [uniqueMenuItemsMap]
  );

  // Persistencia de módulos anclados: caché instantánea en localStorage por usuario + respaldo asíncrono en site_settings
  const pinnedUserKey = React.useMemo(
    () => normalizePinnedUserKey(user?.id, user?.email || profile?.email),
    [user?.id, user?.email, profile?.email]
  );

  const [pinnedHrefs, setPinnedHrefs] = useState<string[]>(() =>
    readLocalPinnedHrefs(pinnedUserKey)
  );

  useEffect(() => {
    let cancelled = false;
    const localPins = readLocalPinnedHrefs(pinnedUserKey, allowedMenuHrefs);
    setPinnedHrefs(localPins);

    // Sincronizar cambios entre pestañas del mismo navegador
    const storageKey = getPinnedStorageKey(pinnedUserKey);
    const handleStorageSync = (e: StorageEvent) => {
      if (e.key !== storageKey) return;
      setPinnedHrefs(readLocalPinnedHrefs(pinnedUserKey, allowedMenuHrefs));
    };
    window.addEventListener("storage", handleStorageSync);

    // Respaldo y sincronización entre dispositivos vía Supabase site_settings (solo si hay sesión)
    if (user?.id || user?.email) {
      fetchRemotePinnedHrefs(pinnedUserKey, allowedMenuHrefs).then((remotePins) => {
        if (cancelled || remotePins === null) return;
        setPinnedHrefs(remotePins);
        writeLocalPinnedHrefs(pinnedUserKey, remotePins);
      });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("storage", handleStorageSync);
    };
  }, [pinnedUserKey, allowedMenuHrefs, user?.id, user?.email]);

  const pinnedHrefSet = React.useMemo(() => new Set(pinnedHrefs), [pinnedHrefs]);

  const pinnedMenuItems = React.useMemo(
    () =>
      pinnedHrefs
        .map((href) => uniqueMenuItemsMap.get(href))
        .filter((item): item is MenuItem & { category: string } => Boolean(item)),
    [pinnedHrefs, uniqueMenuItemsMap]
  );

  const togglePinModule = (href: string) => {
    setPinnedHrefs((prev) => {
      const exists = prev.includes(href);
      const next = exists
        ? prev.filter((itemHref) => itemHref !== href)
        : sanitizePinnedHrefs([...prev, href], allowedMenuHrefs);
      writeLocalPinnedHrefs(pinnedUserKey, next);
      void saveRemotePinnedHrefs(pinnedUserKey, next);
      return next;
    });
  };

  const clearPinnedModules = () => {
    setPinnedHrefs([]);
    writeLocalPinnedHrefs(pinnedUserKey, []);
    void saveRemotePinnedHrefs(pinnedUserKey, []);
  };

  const isMenuItemActive = (href: string): boolean => {
    if (href.includes("?")) {
      return fullPath === href;
    }
    if (href === "/admin") {
      return currentPath === "/admin" && !fullPath.includes("tab=");
    }
    return currentPath === href || (href !== "/admin" && currentPath.startsWith(href));
  };

  // Mantener document.title sincronizado con el módulo administrativo activo (nunca heredar un 404 previo)
  useEffect(() => {
    const activeItem =
      flatMenuItems.find(i => i.href === fullPath) ||
      flatMenuItems.find(i => i.href === currentPath) ||
      flatMenuItems.find(i => i.href !== "/admin" && currentPath.startsWith(i.href.split("?")[0]));
    const moduleLabel =
      activeItem?.label ||
      (currentPath === "/andromeda"
        ? "Andromeda Analytics"
        : currentPath === "/crm"
        ? "WhatsApp CRM"
        : currentPath === "/centaurus"
        ? "Centaurus IA"
        : "Consola General");
    document.title = `${moduleLabel} — Panel Administrativo | Hoteles de Venezuela`;
  }, [currentPath, fullPath]);

  // Filtrado reactivo en el buscador
  const filteredMenuItems = flatMenuItems.filter(item =>
    item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Controlar navegación con teclado en Ctrl+K
  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % filteredMenuItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + filteredMenuItems.length) % filteredMenuItems.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filteredMenuItems[selectedIndex]) {
        handleNavigate(filteredMenuItems[selectedIndex].href);
      }
    }
  };

  const handleNavigate = (href: string) => {
    setLocation(href);
    setSearchOpen(false);
    setSearchQuery("");
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    setLocation("/login");
  };

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  if (loading || isMasterAdmin === null) {
    return (
      <div className="h-screen h-[100dvh] bg-[#0e011f] flex flex-col items-center justify-center text-white space-y-4 font-sans">
        <div className="w-12 h-12 border-4 border-[#00C8D4] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-mono font-bold tracking-widest text-slate-300 uppercase">
          Verificando Credenciales de Seguridad Matrix...
        </p>
      </div>
    );
  }

  // Si el usuario no es Super-Admin pero es un Propietario / Usuario autenticado en la ruta de registro/edición de propiedad
  if (isMasterAdmin === false && user && isOwnerAccessibleAdminRoute) {
    return (
      <div className="h-screen h-[100dvh] max-h-screen w-full bg-[#0e011f] text-white font-sans selection:bg-[#FF0096] selection:text-white flex flex-col overflow-hidden">
        {/* Cabecera corporativa para Propietarios */}
        <header className="h-16 bg-[#1a0533]/90 backdrop-blur-md border-b border-[#00C8D4]/30 px-4 sm:px-6 flex items-center justify-between shrink-0 z-40 shadow-md">
          <div className="flex items-center gap-3">
            <Link
              href="/mis-negocios"
              className="flex items-center gap-2 text-xs font-bold text-white hover:text-[#00C8D4] transition-colors cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-[#00C8D4] border border-[#00C8D4]/30">
                <ChevronLeft className="w-4 h-4" />
              </div>
              <span className="hidden sm:inline">Volver a Mi Panel de Propietario</span>
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-semibold text-slate-300 hidden sm:inline">
              {user.email}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest text-[#00C8D4] bg-[#00C8D4]/15 border border-[#00C8D4]/30">
              Panel Propietario
            </span>
          </div>
        </header>
        <main className="flex-1 h-full overflow-y-auto overflow-x-hidden p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full custom-admin-scrollbar overscroll-contain">
          {children}
        </main>
      </div>
    );
  }

  if (isMasterAdmin === false) {
    return (
      <div className="h-screen h-[100dvh] bg-[#0e011f] flex flex-col items-center justify-center p-6 text-center text-white font-sans">
        <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-500 mb-6 shadow-xl">
          <ShieldAlert className="w-8 h-8 text-rose-500" />
        </div>
        <h2 className="text-2xl font-black font-display tracking-tight text-white mb-2">
          Acceso Restringido · Matriz Central HDV
        </h2>
        <p className="text-slate-300 text-xs max-w-md leading-relaxed font-semibold mb-6">
          Esta área contiene datos estratégicos y configuraciones globales exclusivas de la Administración General. Te hemos redirigido a tu panel correspondiente.
        </p>
        <button
          onClick={() => {
            if (isRestrictedSandboxOwner || profile?.role === "owner" || profile?.role === "business_owner") {
              setLocation("/mis-negocios");
            } else {
              setLocation("/admin/login");
            }
          }}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] text-white font-black text-xs uppercase tracking-wider shadow-lg hover:scale-105 transition-all cursor-pointer"
        >
          Ir a Mi Consola Privada
        </button>
      </div>
    );
  }

  return (
    <div
      className="h-screen h-[100dvh] max-h-screen w-full text-slate-100 flex font-sans overflow-hidden relative"
      style={{ background: "linear-gradient(135deg, #0e011f 0%, #17032d 50%, #081124 100%)" }}
    >

      {/* ── OVERLAY BACKDROP PARA MENÚ MÓVIL ── */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/80 backdrop-blur-xs z-40 md:hidden animate-fade-in"
        />
      )}

      {/* ── SIDEBAR LATERAL RETRÁCTIL & MOBILE DRAWER (ZONA DE SCROLL INDEPENDIENTE IZQUIERDA) ── */}
      <aside
        className={`transition-all duration-300 ease-in-out shrink-0 flex flex-col h-full max-h-screen border-r border-white/5 shadow-2xl z-30 ${
          mobileMenuOpen
            ? "fixed inset-y-0 left-0 z-50 w-[270px] translate-x-0"
            : "fixed inset-y-0 left-0 z-50 -translate-x-full md:static md:translate-x-0"
        }`}
        style={{
          width: mobileMenuOpen ? "270px" : (sidebarOpen ? "270px" : "78px"),
          backgroundColor: "#1a0533"
        }}
      >
        {/* Cabecera del Sidebar (Fija arriba en el menú izquierdo) */}
        <div className="p-4 flex items-center justify-between border-b border-white/5 shrink-0">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-lg"
              style={{ background: `linear-gradient(135deg, ${FUCSIA}, ${PURPURA})` }}>
              <Building2 className="w-4.5 h-4.5" />
            </div>
            {(sidebarOpen || mobileMenuOpen) && (
              <div className="flex flex-col">
                <span className="font-serif text-[11px] font-black tracking-widest text-white leading-none">HOTELES DE VENEZUELA</span>
                <span className="text-[8px] font-bold tracking-widest uppercase mt-1" style={{ color: CIAN }}>CONSOLA ADMIN</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="md:hidden p-1 rounded-lg bg-white/5 border border-white/10 text-slate-400 hover:text-white cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              onClick={toggleSidebar}
              className="hidden md:block p-1 rounded-lg bg-white/5 border border-white/10 text-slate-400 hover:text-white cursor-pointer transition-colors"
              title={sidebarOpen ? "Colapsar menú" : "Expandir menú"}
            >
              {sidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Atajo de Buscador Lateral (Fijo arriba en el menú izquierdo) */}
        <div className="p-3 shrink-0">
          <button
            onClick={() => { setSearchOpen(true); setMobileMenuOpen(false); }}
            className="w-full py-2 px-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/10 text-left text-slate-400 flex items-center justify-between text-xs transition-all cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5" style={{ color: CIAN }} />
              {(sidebarOpen || mobileMenuOpen) && <span className="font-semibold text-slate-400">Buscar módulo...</span>}
            </span>
            {(sidebarOpen || mobileMenuOpen) && <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] font-mono text-slate-500 font-bold">Ctrl+K</span>}
          </button>
        </div>

        {/* Elementos de Navegación (ÁREA DE SCROLL INDEPENDIENTE DEL MENÚ LATERAL) */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-4 custom-admin-scrollbar overscroll-contain">
          {/* Sección destacada de Módulos Anclados (solo visible cuando hay al menos 1 anclado) */}
          {pinnedMenuItems.length > 0 && (
            <div className="space-y-1">
              {(sidebarOpen || mobileMenuOpen) && (
                <div className="flex items-center justify-between px-2 mb-1.5">
                  <h4
                    className="text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5"
                    style={{ color: CIAN }}
                  >
                    <Pin className="w-3 h-3" />
                    <span>Anclados</span>
                    <span className="px-1.5 py-0.2 rounded-full text-[8px] font-black bg-[#00C8D4]/15 text-[#00C8D4] border border-[#00C8D4]/30">
                      {pinnedMenuItems.length}
                    </span>
                  </h4>
                  <button
                    type="button"
                    onClick={clearPinnedModules}
                    className="text-[9px] font-bold text-slate-400 hover:text-white transition-colors cursor-pointer"
                    title="Quitar todos los módulos anclados"
                  >
                    Limpiar
                  </button>
                </div>
              )}
              {pinnedMenuItems.map((item) => {
                const active = isMenuItemActive(item.href);
                const isExpanded = sidebarOpen || mobileMenuOpen;
                return (
                  <div
                    key={`pinned-${item.href}`}
                    className={`w-full flex items-center rounded-xl transition-all group relative ${
                      active
                        ? "text-white"
                        : "text-slate-200 hover:text-white hover:bg-white/5"
                    }`}
                    style={{
                      background: active
                        ? `linear-gradient(90deg, rgba(255,0,150,0.18), rgba(155,0,204,0.18))`
                        : "rgba(0, 200, 212, 0.06)",
                      border: active
                        ? `1px solid rgba(255,0,150,0.28)`
                        : "1px solid rgba(0, 200, 212, 0.16)",
                    }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      title={!isExpanded ? `${item.label} (Anclado)` : undefined}
                      className={`flex-1 min-w-0 flex items-center gap-3 py-2 text-xs font-bold text-left cursor-pointer ${
                        isExpanded ? "pl-3 pr-1.5" : "justify-center px-2"
                      }`}
                    >
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all border relative"
                        style={{
                          backgroundColor: active ? FUCSIA : "rgba(0, 200, 212, 0.16)",
                          borderColor: active ? FUCSIA : "rgba(0, 200, 212, 0.35)",
                          color: "white",
                        }}
                      >
                        <item.icon className="w-3.5 h-3.5" />
                        {!isExpanded && (
                          <span
                            className="absolute -top-1 -right-1 w-2 h-2 rounded-full border border-[#1a0533]"
                            style={{ backgroundColor: CIAN }}
                          />
                        )}
                      </div>
                      {isExpanded && <span className="truncate">{item.label}</span>}
                    </Link>

                    {isExpanded && (
                      <div className="flex items-center gap-1 pr-2 shrink-0">
                        {active && (
                          <div
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: FUCSIA }}
                          />
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            togglePinModule(item.href);
                          }}
                          className="p-1 rounded-md text-[#00C8D4] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                          title="Desanclar módulo"
                          aria-label={`Desanclar ${item.label}`}
                        >
                          <PinOff className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
              <div
                className="h-px my-3 mx-2"
                style={{ backgroundColor: "rgba(0, 200, 212, 0.22)" }}
              />
            </div>
          )}

          {menuCategories.map((category, idx) => (
            <div key={idx} className="space-y-1">
              {(sidebarOpen || mobileMenuOpen) && (
                <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-2 mb-1.5 opacity-60">
                  {category.name}
                </h4>
              )}
              {category.items.map((item, itemIdx) => {
                const active = isMenuItemActive(item.href);
                const isPinned = pinnedHrefSet.has(item.href);
                const isExpanded = sidebarOpen || mobileMenuOpen;
                return (
                  <div
                    key={itemIdx}
                    className={`w-full flex items-center rounded-xl transition-all group relative ${
                      active
                        ? "text-white"
                        : "text-slate-400 hover:text-slate-100 hover:bg-white/5"
                    }`}
                    style={{
                      background: active
                        ? `linear-gradient(90deg, rgba(255,0,150,0.15), rgba(155,0,204,0.15))`
                        : "transparent",
                      border: active
                        ? `1px solid rgba(255,0,150,0.2)`
                        : "1px solid transparent",
                    }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      title={!isExpanded ? item.label : undefined}
                      className={`flex-1 min-w-0 flex items-center gap-3 py-2 text-xs font-bold text-left cursor-pointer ${
                        isExpanded ? "pl-3 pr-1.5" : "justify-center px-2"
                      }`}
                    >
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all border"
                        style={{
                          backgroundColor: active ? FUCSIA : "rgba(255, 255, 255, 0.05)",
                          borderColor: active ? FUCSIA : "rgba(255, 255, 255, 0.08)",
                          color: "white",
                        }}
                      >
                        <item.icon className="w-3.5 h-3.5" />
                      </div>
                      {isExpanded && <span className="truncate">{item.label}</span>}
                    </Link>

                    {isExpanded && (
                      <div className="flex items-center gap-1 pr-2 shrink-0">
                        {active && (
                          <div
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: FUCSIA }}
                          />
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            togglePinModule(item.href);
                          }}
                          className={`p-1 rounded-md transition-all cursor-pointer ${
                            isPinned
                              ? "text-[#00C8D4] opacity-100 hover:bg-white/10"
                              : "text-slate-500 opacity-70 md:opacity-0 md:group-hover:opacity-100 hover:text-[#00C8D4] hover:bg-white/10"
                          }`}
                          title={isPinned ? "Desanclar módulo" : "Anclar módulo arriba"}
                          aria-label={
                            isPinned ? `Desanclar ${item.label}` : `Anclar ${item.label}`
                          }
                        >
                          <Pin className={`w-3.5 h-3.5 ${isPinned ? "fill-current" : ""}`} />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
              {(sidebarOpen || mobileMenuOpen) && idx < menuCategories.length - 1 && <div className="h-px bg-white/5 my-3 mx-2" />}
            </div>
          ))}
        </div>

        {/* Footer del Sidebar con el Operador (Fijo abajo en el menú izquierdo) */}
        <div className="p-4 border-t border-white/5 flex items-center justify-between gap-2 bg-[#14022a]/40 shrink-0">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0 text-white text-xs font-black"
              style={{ borderLeft: `3px solid ${CIAN}` }}>
              {profile?.name ? profile.name.substring(0, 2).toUpperCase() : "AD"}
            </div>
            {(sidebarOpen || mobileMenuOpen) && (
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-white truncate leading-none mb-0.5">{profile?.name || "Administrador"}</span>
                <span className="text-[8px] font-bold uppercase tracking-wider text-slate-500">{profile?.role || "admin"}</span>
              </div>
            )}
          </div>
          {(sidebarOpen || mobileMenuOpen) && (
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-white/5 cursor-pointer transition-colors"
              title="Cerrar Sesión"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </aside>

      {/* ── CONTENIDO PRINCIPAL ENVOLVENTE (ZONA DE SCROLL INDEPENDIENTE DERECHA) ── */}
      <div className="flex-1 flex flex-col h-full max-h-screen overflow-hidden relative w-full min-w-0">

        {/* Cabecera Superior (Top Header - Fija arriba en el panel derecho) */}
        <header className="h-16 border-b border-white/5 flex items-center justify-between px-4 sm:px-6 shrink-0 bg-[#0e011f]/90 backdrop-blur-md relative z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(prev => !prev)}
              className="md:hidden p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/10 cursor-pointer transition-colors"
              title="Abrir Menú"
            >
              <Menu className="w-5 h-5 text-[#00C8D4]" />
            </button>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black tracking-widest text-slate-500 uppercase hidden sm:inline">Panel General</span>
              <span className="text-slate-600 hidden sm:inline">/</span>
              <span className="text-xs font-black uppercase text-white tracking-widest truncate max-w-[140px] sm:max-w-none">
                {flatMenuItems.find(i => i.href === currentPath)?.label || "Inicio"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {/* Widget Tasa BCV Rápida en Header */}
            <button
              onClick={() => {
                setTempBcvRate(String(bcvRate));
                setTempBcvSource(bcvSource || "BCV Oficial");
                setIsBcvModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-[#00C8D4]/30 text-xs font-mono text-white transition-all cursor-pointer shadow-xs group"
              title="Editar Tasa Oficial BCV del Día"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <span className="text-[10px] font-sans font-black text-slate-400 uppercase group-hover:text-[#00C8D4] transition-colors hidden sm:inline">BCV:</span>
              <span className="font-bold text-[#00C8D4] tracking-tight">Bs. {bcvRate.toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}</span>
              <Edit3 className="w-3 h-3 text-slate-400 group-hover:text-white transition-colors ml-0.5 shrink-0" />
            </button>

            {/* Buscador de Cabecera */}
            <button
              onClick={() => setSearchOpen(true)}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/5 transition-all cursor-pointer flex items-center justify-center"
              title="Buscar Módulo (Ctrl+K)"
            >
              <Search className="w-4 h-4" style={{ color: CIAN }} />
            </button>

            {/* Centro de Notificaciones Flotante */}
            <div className="relative" ref={notificationRef}>
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/5 transition-all relative cursor-pointer flex items-center justify-center"
              >
                <Bell className="w-4 h-4" style={{ color: FUCSIA }} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full animate-pulse border border-[#0e011f]"
                    style={{ backgroundColor: CIAN }} />
                )}
              </button>

              {/* Panel Desplegable de Notificaciones */}
              {notificationsOpen && (
                <div className="absolute right-0 mt-3 w-80 rounded-2xl border border-white/10 shadow-2xl p-4 z-40 bg-[#1a0533]">
                  <div className="flex items-center justify-between mb-3 border-b border-white/5 pb-2">
                    <span className="text-[10px] font-black uppercase text-white tracking-wider flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5" style={{ color: FUCSIA }} /> Alertas en Vivo
                    </span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllRead}
                        className="text-[10px] font-bold hover:underline cursor-pointer"
                        style={{ color: CIAN }}
                      >
                        Marcar leído
                      </button>
                    )}
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1 custom-admin-scrollbar">
                    {notifications.map(n => (
                      <div key={n.id} className={`p-2.5 rounded-xl border text-[11px] leading-relaxed transition-all ${n.read ? "bg-black/10 border-white/5 text-slate-400" : "bg-gradient-to-r from-pink-500/5 to-purple-500/5 border-pink-500/20 text-white"
                        }`}>
                        <div className="flex justify-between items-start gap-2">
                          <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider shrink-0"
                            style={{
                              backgroundColor: n.type === "channel" ? `${CIAN}15` : `${FUCSIA}15`,
                              color: n.type === "channel" ? CIAN : FUCSIA,
                              border: `1px solid ${n.type === "channel" ? CIAN : FUCSIA}25`
                            }}>
                            {n.type === "channel" ? "Channel" : "Pago"}
                          </span>
                          <span className="text-[9px] text-slate-500 font-bold shrink-0">{n.time}</span>
                        </div>
                        <p className="mt-1 font-semibold text-slate-200">{n.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Datos del Operador con Menú Desplegable y Cerrar Sesión */}
            <div className="relative pl-3 border-l border-white/5" ref={operatorMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setOperatorMenuOpen((prev) => !prev);
                  setNotificationsOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-xl px-1.5 py-1 hover:bg-white/5 transition-colors cursor-pointer"
                aria-haspopup="menu"
                aria-expanded={operatorMenuOpen}
                title="Opciones de cuenta y Cerrar Sesión"
              >
                <div className="text-right hidden sm:block">
                  <span className="block text-[8px] uppercase font-bold text-slate-500 tracking-wider">Conectado</span>
                  <span className="text-xs font-bold text-white block leading-none mt-0.5">{profile?.name || user?.email}</span>
                </div>
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs text-white shadow-md"
                  style={{ background: `linear-gradient(135deg, ${FUCSIA}, ${PURPURA})` }}
                >
                  {profile?.name ? profile.name.substring(0, 1).toUpperCase() : "A"}
                </div>
              </button>

              {operatorMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2.5 w-60 rounded-2xl border border-white/10 shadow-2xl p-2 z-50 bg-[#1a0533] text-white"
                >
                  <div className="px-3 py-2.5 border-b border-white/10 mb-1.5">
                    <p className="text-xs font-bold text-white truncate">
                      {profile?.name || "Administrador HDV"}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      {user?.email || ""}
                    </p>
                    <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-[#00C8D4]/15 text-[#00C8D4] border border-[#00C8D4]/30">
                      {profile?.role || "admin"}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setOperatorMenuOpen(false);
                      setLocation("/");
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer text-left"
                  >
                    <Globe className="w-4 h-4 text-[#00C8D4]" />
                    <span>Ir al Sitio Público</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOperatorMenuOpen(false);
                      setLocation("/mis-negocios");
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer text-left"
                  >
                    <Building2 className="w-4 h-4 text-[#9B00CC]" />
                    <span>Panel de Propietarios</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOperatorMenuOpen(false);
                      setLocation("/perfil");
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer text-left"
                  >
                    <Users className="w-4 h-4 text-slate-300" />
                    <span>Mi Perfil</span>
                  </button>

                  <div className="h-px bg-white/10 my-1.5" />

                  <button
                    type="button"
                    onClick={async () => {
                      setOperatorMenuOpen(false);
                      await handleLogout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-300 hover:bg-rose-500/20 hover:text-rose-200 transition-colors cursor-pointer text-left"
                  >
                    <LogOut className="w-4 h-4 text-[#FF0096]" />
                    <span>Cerrar Sesión</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Zona del Cuerpo / Ruta Activa (ÁREA DE SCROLL INDEPENDIENTE DEL CONTENIDO DERECHO) */}
        <main
          ref={mainContentRef}
          className="flex-1 h-full overflow-y-auto overflow-x-hidden relative custom-admin-scrollbar overscroll-contain"
        >
          {children}
        </main>
      </div>

      {/* ── MODAL DEL BUSCADOR GLOBAL (CTRL+K) ── */}
      {searchOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 shadow-2xl overflow-hidden p-4 space-y-4 bg-[#1a0533]">

            {/* Header del buscador */}
            <div className="flex items-center gap-3 border-b border-white/5 pb-2.5">
              <Search className="w-4.5 h-4.5" style={{ color: CIAN }} />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Escribe para buscar un módulo administrativo (ej: reservas, kyc)..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                onKeyDown={handleSearchKeyDown}
                className="flex-1 bg-transparent text-white placeholder-slate-500 text-xs focus:outline-none border-none ring-0 focus:ring-0 focus:border-none"
              />
              <button
                onClick={() => setSearchOpen(false)}
                className="p-1 rounded bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Resultados filtrados */}
            <div className="max-h-60 overflow-y-auto space-y-1 pr-1 no-scrollbar">
              {filteredMenuItems.length === 0 ? (
                <p className="text-center text-xs text-slate-500 font-bold py-6">
                  No se encontraron módulos relacionados con tu búsqueda.
                </p>
              ) : (
                filteredMenuItems.map((item, idx) => {
                  const selected = idx === selectedIndex;
                  const isPinned = pinnedHrefSet.has(item.href);
                  return (
                    <div
                      key={`${item.href}-${idx}`}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-all text-xs ${selected
                          ? "bg-white/10 border-white/20 text-white"
                          : "bg-transparent border-transparent text-slate-400 hover:bg-white/5"
                        }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleNavigate(item.href)}
                        className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
                      >
                        <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border border-white/10"
                          style={{
                            backgroundColor: selected ? FUCSIA : "rgba(255,255,255,0.05)",
                            color: "white"
                          }}>
                          <item.icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <span className={`font-bold block truncate ${selected ? "text-white" : "text-slate-300"}`}>{item.label}</span>
                          <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider">{item.category}</span>
                        </div>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            togglePinModule(item.href);
                          }}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            isPinned
                              ? "text-[#00C8D4] bg-[#00C8D4]/15 hover:bg-[#00C8D4]/25"
                              : "text-slate-400 hover:text-[#00C8D4] hover:bg-white/10"
                          }`}
                          title={isPinned ? "Desanclar módulo" : "Anclar módulo arriba"}
                          aria-label={
                            isPinned ? `Desanclar ${item.label}` : `Anclar ${item.label}`
                          }
                        >
                          {isPinned ? (
                            <PinOff className="w-3.5 h-3.5" />
                          ) : (
                            <Pin className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Pie de página con atajos del buscador */}
            <div className="flex items-center justify-between text-[9px] text-slate-500 font-semibold border-t border-white/5 pt-2.5">
              <span>Usa <kbd className="px-1 py-0.5 rounded bg-white/5 font-mono">↑↓</kbd> para navegar y <kbd className="px-1 py-0.5 rounded bg-white/5 font-mono">Enter</kbd> para seleccionar</span>
              <span>Cierra con <kbd className="px-1 py-0.5 rounded bg-white/5 font-mono">ESC</kbd></span>
            </div>

          </div>
        </div>
      )}
      {isBcvModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-sm bg-[#1a0533] border border-[#00C8D4]/40 rounded-3xl p-6 text-white shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#00C8D4]/20 border border-[#00C8D4]/30 flex items-center justify-center text-[#00C8D4]">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold font-serif text-white">Tasa Oficial Dólar BCV</h3>
                  <p className="text-[10px] text-slate-400">Actualización en tiempo real para toda la plataforma</p>
                </div>
              </div>
              <button
                onClick={() => setIsBcvModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Tasa en Bolívares (VES / USD)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono font-bold text-xs">Bs.</span>
                  <input
                    type="number"
                    step="0.0001"
                    value={tempBcvRate}
                    onChange={(e) => setTempBcvRate(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 bg-black/40 border border-white/20 rounded-xl text-white font-mono font-bold text-sm focus:outline-none focus:border-[#00C8D4]"
                    placeholder="Ej: 939.3233"
                    autoFocus
                  />
                </div>
                <button
                  type="button"
                  disabled={syncingBcv}
                  onClick={async () => {
                    const live = await syncFromBcvOfficial(true);
                    if (live) {
                      setTempBcvRate(String(live));
                      setTempBcvSource("BCV Oficial (bcv.org.ve)");
                    }
                  }}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00C8D4]/15 hover:bg-[#00C8D4]/25 border border-[#00C8D4]/30 text-[11px] font-bold text-[#00C8D4] disabled:opacity-50 cursor-pointer transition-colors"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  {syncingBcv ? "Consultando bcv.org.ve..." : "Sincronizar automáticamente con bcv.org.ve"}
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Fuente de Referencia
                </label>
                <input
                  type="text"
                  value={tempBcvSource}
                  onChange={(e) => setTempBcvSource(e.target.value)}
                  className="w-full px-3 py-2 bg-black/40 border border-white/20 rounded-xl text-white text-xs focus:outline-none focus:border-[#00C8D4]"
                  placeholder="BCV Oficial"
                />
              </div>

              <div className="p-3 bg-white/5 rounded-xl border border-white/10 text-[11px] text-slate-300 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">Ej. $20 USD (Honorarios Viaje):</span>
                  <span className="font-mono font-bold text-[#00C8D4]">
                    Bs. {((parseFloat(tempBcvRate) || 0) * 20).toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Ej. $165 USD (Cotización / Expedición):</span>
                  <span className="font-mono font-bold text-pink-400">
                    Bs. {((parseFloat(tempBcvRate) || 0) * 165).toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <Link
                href="/admin/tasas"
                onClick={() => setIsBcvModalOpen(false)}
                className="text-[11px] text-[#00C8D4] hover:underline flex items-center gap-1 font-bold cursor-pointer"
              >
                <span>Panel de Tasas</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsBcvModalOpen(false)}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-white/5 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const num = parseFloat(tempBcvRate);
                    if (!isNaN(num) && num > 0) {
                      await updateRate(num, tempBcvSource || "BCV Oficial");
                      setIsBcvModalOpen(false);
                    }
                  }}
                  className="px-4 py-1.5 rounded-xl text-xs font-black text-white shadow-lg cursor-pointer hover:scale-103 active:scale-97 transition-all"
                  style={{ background: `linear-gradient(135deg, ${FUCSIA} 0%, ${PURPURA} 100%)` }}
                >
                  Guardar Tasa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
