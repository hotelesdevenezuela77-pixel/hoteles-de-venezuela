import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import {
  Map, Menu, X, ChevronDown, ArrowUpRight, Sparkles, Briefcase, LogOut, Heart, User, Globe, ShieldAlert, Receipt, Phone, Compass, BookOpen
} from "lucide-react";
import { useAuth } from "../../lib/auth";
import { isRestrictedSandboxOwnerEmail } from "../../lib/ownerAccessPolicy";
import { isStrictAdminUser, resolveUserPrimaryRole } from "../../config/adminAccess";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";

import { OFFICIAL_WHATSAPP_URL, OFFICIAL_WHATSAPP_DISPLAY } from "@/config/whatsapp";

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileGuidesOpen, setMobileGuidesOpen] = useState(false);
  const [guidesOpen, setGuidesOpen] = useState(false);
  const [guidesPinned, setGuidesPinned] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [location] = useLocation();
  const guidesMenuRef = useRef<HTMLDivElement>(null);
  const guidesCloseTimerRef = useRef<number | null>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const [compareCount, setCompareCount] = useState(0);

  const clearGuidesCloseTimer = () => {
    if (guidesCloseTimerRef.current !== null) {
      window.clearTimeout(guidesCloseTimerRef.current);
      guidesCloseTimerRef.current = null;
    }
  };

  const openGuidesOnHover = () => {
    clearGuidesCloseTimer();
    setGuidesOpen(true);
  };

  const scheduleGuidesCloseOnLeave = () => {
    clearGuidesCloseTimer();
    if (guidesPinned) return;
    guidesCloseTimerRef.current = window.setTimeout(() => {
      setGuidesOpen(false);
      guidesCloseTimerRef.current = null;
    }, 150);
  };

  const closeGuidesMenu = () => {
    clearGuidesCloseTimer();
    setGuidesPinned(false);
    setGuidesOpen(false);
  };

  const toggleGuidesOnClick = () => {
    clearGuidesCloseTimer();
    if (guidesOpen && guidesPinned) {
      setGuidesPinned(false);
      setGuidesOpen(false);
      return;
    }
    setGuidesOpen(true);
    setGuidesPinned(true);
  };

  const { user, profile, logout } = useAuth();

  const { data: settings = [] } = useQuery<any[]>({
    queryKey: ["site-settings"],
    queryFn: async () => {
      try {
        const { data, error } = await supabase.from("site_settings").select("*");
        if (error) throw error;
        return data || [];
      } catch (e) {
        console.warn("Error cargando settings en Navbar:", e);
        return [];
      }
    }
  });

  useEffect(() => {
    const updateCompareCount = () => {
      const stored = localStorage.getItem("hdv_compare_list");
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          setCompareCount(Array.isArray(parsed) ? parsed.length : 0);
        } catch {
          setCompareCount(0);
        }
      } else {
        setCompareCount(0);
      }
    };

    updateCompareCount();
    window.addEventListener("hdv_compare_updated", updateCompareCount);
    return () => window.removeEventListener("hdv_compare_updated", updateCompareCount);
  }, []);

  const NAV_LINKS = [
    { href: "/establecimientos", label: "Explorar", settingKey: "MENU_SHOW_ESTABLECIMIENTOS" },
    { href: "/destinos", label: "Destinos", settingKey: "MENU_SHOW_DESTINOS" },
    { href: "/mapa", label: "Mapa", icon: <Map className="w-3.5 h-3.5 inline-block mr-1 -mt-0.5" />, settingKey: "MENU_SHOW_MAPA" },
    { href: "/parques", label: "Parques", settingKey: "MENU_SHOW_PARQUES" },
    { href: "/membresias", label: "Membresías", settingKey: "MENU_SHOW_MEMBRESIAS" },
    { href: "/quienes-somos", label: "Quiénes Somos", settingKey: "MENU_SHOW_QUIENES_SOMOS" },
    { href: "/viaje-ia", label: "Planear con IA ✨", settingKey: "MENU_SHOW_VIAJE_IA" },
    { href: "/servicios-b2b", label: "Marketplace B2B", settingKey: "MENU_SHOW_SERVICIOS_B2B" },
    { href: "/paquetes", label: "Paquetes", settingKey: "MENU_SHOW_PAQUETES" },
    { href: "/comparar", label: compareCount > 0 ? `Comparar (${compareCount})` : "Comparar", settingKey: "MENU_SHOW_COMPARAR" }
  ];

  const GUIDE_DROPDOWN_ITEMS = [
    {
      href: "/guia/guia-nacional-destinos-y-rutas-venezuela",
      label: "Guía Nacional de Destinos y Rutas",
      subtitle: "Hub editorial por regiones de Venezuela",
    },
    {
      href: "/guia/tucacas-morrocoy-guia-viajero",
      label: "Tucacas y Morrocoy",
      subtitle: "Cayos, playas y acceso en Falcón",
    },
    {
      href: "/guia/isla-de-margarita-nueva-esparta-guia",
      label: "Isla de Margarita",
      subtitle: "Playas, zonas y tips en Nueva Esparta",
    },
    {
      href: "/guia/merida-sierra-nevada-guia-de-viaje",
      label: "Mérida y Sierra Nevada",
      subtitle: "Montaña, páramo y rutas andinas",
    },
    {
      href: "/guia/canaima-parque-nacional-bolivar-guia",
      label: "Parque Nacional Canaima",
      subtitle: "Salto Ángel, logística y acceso",
    },
    {
      href: "/guia/reservar-directo-sin-intermediarios-hoteles-de-venezuela",
      label: "Reservar sin intermediarios",
      subtitle: "Guía práctica de trato directo · 0% comisiones",
    },
  ];

  const isGuidesActive = location === "/guia" || location.startsWith("/guia/");

  const visibleLinks = NAV_LINKS.filter(link => {
    if (!link.settingKey) return true;
    const config = settings.find(s => {
      const key = s?.setting_key || s?.settingKey || s?.key;
      return key && key.toUpperCase() === link.settingKey.toUpperCase();
    });
    if (!config) return true;
    const val = config.setting_value ?? config.settingValue ?? config.value;
    return val !== "false" && val !== false && val !== "0" && String(val).toLowerCase() !== "false";
  });


  useEffect(() => {
    setMobileOpen(false);
    setMobileGuidesOpen(false);
    closeGuidesMenu();
    setUserMenuOpen(false);
    setLangOpen(false);
  }, [location]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (guidesMenuRef.current && !guidesMenuRef.current.contains(e.target as Node)) {
        closeGuidesMenu();
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        closeGuidesMenu();
        setUserMenuOpen(false);
        setLangOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearGuidesCloseTimer();
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const userInitials = profile?.name
    ? profile.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
    : user?.email?.slice(0, 2).toUpperCase() || "U";

  return (
    <header className="sticky top-0 w-full bg-white border-b border-gray-100 shadow-sm print:hidden hdv-print-hide" style={{ zIndex: 99990 }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[60px] flex items-center justify-between gap-4">
        
        {/* Logotipo Oficial */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <img
            src="/images/logo-hdv-transparent.png"
            alt="Hoteles de Venezuela"
            className="h-10 w-[133px] object-contain"
            width="133"
            height="40"
          />
        </Link>

        {/* Navegación para Escritorio */}
        <nav className="hidden xl:flex items-center gap-0.5 2xl:gap-1 text-xs font-semibold text-gray-600">
          {visibleLinks.filter(l => l.href !== "/comparar").map((l) => (
            <div key={l.href} className="contents">
              <Link
                href={l.href}
                className={`px-1.5 2xl:px-2 py-1.5 rounded-md transition-colors whitespace-nowrap hover:text-brand-magenta hover:bg-magenta-50/10 ${
                  location === l.href ? "text-brand-magenta font-bold" : ""
                }`}
              >
                {l.icon}
                {l.label}
              </Link>

              {l.href === "/destinos" && (
                <div
                  ref={guidesMenuRef}
                  className="relative"
                  onMouseEnter={openGuidesOnHover}
                  onMouseLeave={scheduleGuidesCloseOnLeave}
                >
                  <button
                    type="button"
                    aria-expanded={guidesOpen}
                    aria-haspopup="true"
                    onClick={toggleGuidesOnClick}
                    className={`inline-flex items-center gap-1 px-1.5 2xl:px-2 py-1.5 rounded-md transition-colors whitespace-nowrap hover:text-brand-magenta hover:bg-magenta-50/10 cursor-pointer ${
                      isGuidesActive || guidesOpen ? "text-brand-magenta font-bold" : ""
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    <span>Guías</span>
                    <ChevronDown
                      className={`w-3 h-3 text-gray-400 transition-transform duration-150 ${
                        guidesOpen ? "rotate-180 text-brand-magenta" : ""
                      }`}
                    />
                  </button>

                  {/* Desplegable siempre en DOM para rastreo SEO, sin margen vacío (puente interno pt-1) */}
                  <div
                    onMouseEnter={openGuidesOnHover}
                    onMouseLeave={scheduleGuidesCloseOnLeave}
                    className={`absolute left-0 top-full pt-1 w-80 transition-opacity duration-150 ${
                      guidesOpen
                        ? "opacity-100 visible pointer-events-auto"
                        : "opacity-0 invisible pointer-events-none"
                    }`}
                    style={{ zIndex: 99999 }}
                  >
                    <div className="bg-white rounded-2xl shadow-2xl border border-slate-200/90 overflow-hidden pointer-events-auto">
                      <div className="p-2 border-b border-slate-100 bg-[#F8FAFC]">
                        <Link
                          href="/guia"
                          onClick={closeGuidesMenu}
                          className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#00C8D4] hover:opacity-95 text-white transition-opacity cursor-pointer pointer-events-auto"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Compass className="w-4 h-4 text-white shrink-0" />
                            <div className="min-w-0">
                              <span className="block text-xs font-extrabold leading-tight">
                                Ver todas las guías
                              </span>
                              <span className="block text-[10px] text-white/90 font-medium truncate">
                                Guías de destinos, playas, montañas y rutas
                              </span>
                            </div>
                          </div>
                          <ArrowUpRight className="w-4 h-4 text-white shrink-0" />
                        </Link>
                      </div>

                      <div className="p-2 space-y-0.5">
                        {GUIDE_DROPDOWN_ITEMS.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={closeGuidesMenu}
                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl transition-colors cursor-pointer pointer-events-auto ${
                              location === item.href
                                ? "bg-pink-50/70 text-brand-magenta"
                                : "text-slate-700 hover:bg-slate-50 hover:text-brand-magenta"
                            }`}
                          >
                            <div className="min-w-0">
                              <span className="block text-xs font-bold leading-snug truncate">
                                {item.label}
                              </span>
                              <span className="block text-[10px] text-slate-400 font-medium truncate">
                                {item.subtitle}
                              </span>
                            </div>
                            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </nav>

        {/* Sección Derecha */}
        <div className="flex items-center gap-2 shrink-0">
          
          {/* Teléfono de contacto oficial para verificación */}
          <a
            href={OFFICIAL_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs text-slate-800 font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors"
            title="Contacto oficial WhatsApp"
          >
            <Phone className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden 2xl:inline">{OFFICIAL_WHATSAPP_DISPLAY}</span>
          </a>

          {/* Selector de Idioma */}
          <div className="relative hidden md:block" ref={langRef}>
            <button
              onClick={() => setLangOpen((v) => !v)}
              className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-gray-900 px-3 py-1.5 rounded-lg border border-gray-100 bg-gray-50/50 hover:bg-gray-50 transition-colors"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>ES</span>
              <ChevronDown className="w-3 h-3 text-gray-400" />
            </button>
            {langOpen && (
              <div className="absolute right-0 top-full pt-1.5 w-36 pointer-events-auto" style={{ zIndex: 99999 }}>
                <div className="bg-white rounded-xl shadow-xl py-1 border border-gray-100 pointer-events-auto">
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-700 bg-pink-50 text-brand-magenta font-bold cursor-pointer"
                    onClick={() => setLangOpen(false)}
                  >
                    🇻🇪 Español <span className="ml-auto">✓</span>
                  </button>
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50 cursor-pointer"
                    onClick={() => setLangOpen(false)}
                  >
                    🇺🇸 English
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Botón de Enlaces Bio */}
          <Link
            href="/links"
            className="hidden sm:flex xl:hidden 2xl:flex w-8 h-8 rounded-full items-center justify-center shrink-0 transition-all duration-300 hover:scale-105"
            style={{ background: "linear-gradient(135deg, #00C8D4, #0099AA)" }}
            title="Enlaces de Redes"
          >
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </Link>

          {/* Autenticación */}
          {user ? (
            <div className="relative" ref={userMenuRef}>
              <button
                className="flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full hover:bg-gray-50 transition-colors border border-gray-100"
                onClick={() => setUserMenuOpen((v) => !v)}
              >
                <div 
                  className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-black shadow-sm"
                  style={{ background: "linear-gradient(135deg, #FF0096, #9B00CC)" }}
                >
                  {userInitials}
                </div>
                <span className="hidden md:block text-xs font-semibold text-gray-600 max-w-[80px] truncate">
                  {profile?.name?.split(" ")[0] ?? user.email?.split("@")[0]}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-full pt-1.5 w-52 pointer-events-auto" style={{ zIndex: 99999 }}>
                  <div className="max-h-[calc(100vh-76px)] max-h-[calc(100dvh-76px)] overflow-y-auto overscroll-contain bg-white border border-gray-100 rounded-2xl shadow-xl py-2 pointer-events-auto">
                  <div className="px-4 py-2 border-b border-gray-50">
                    <p className="text-xs text-gray-800 truncate font-mono font-bold">{user.email}</p>
                    <p className="text-[10px] text-brand-magenta font-black uppercase tracking-wider mt-0.5">
                      {!isRestrictedSandboxOwnerEmail(user?.email || profile?.email) &&
                      isStrictAdminUser(user, profile)
                        ? "Administrador"
                        : (profile?.role === "owner" || profile?.role === "business_owner" || user?.email?.toLowerCase().includes("ramiropf"))
                          ? "Propietario"
                          : "Turista"}
                    </p>
                  </div>
                  <div className="py-1">
                    {!isRestrictedSandboxOwnerEmail(user?.email || profile?.email) &&
                    isStrictAdminUser(user, profile) && (
                      <>
                        <Link href="/admin" className="flex items-center gap-2 px-4 py-2 text-xs text-gray-700 hover:bg-pink-50 hover:text-brand-magenta transition-colors font-bold text-brand-turquesa">
                          <ShieldAlert className="w-3.5 h-3.5 text-brand-turquesa animate-pulse" /> Panel de Administración
                        </Link>
                        <Link href="/andromeda" className="flex items-center gap-2 px-4 py-2 text-xs text-gray-700 hover:bg-pink-50 hover:text-brand-magenta transition-colors">
                          <Sparkles className="w-3.5 h-3.5 text-brand-purple" /> Panel Andromeda
                        </Link>
                      </>
                    )}

                    {(profile?.role === "owner" || profile?.role === "business_owner" || isStrictAdminUser(user, profile) || user?.email?.toLowerCase().includes("ramiropf")) && (
                      <Link href="/mis-negocios" className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-brand-magenta hover:bg-pink-50 transition-colors">
                        <Briefcase className="w-3.5 h-3.5 text-brand-magenta" /> Mis Establecimientos / Panel
                      </Link>
                    )}

                    {/* Opciones del Turista (siempre accesibles) */}
                    <Link href="/panel-turista" className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-brand-turquesa hover:bg-pink-50 transition-colors">
                      <User className="w-3.5 h-3.5 text-brand-turquesa" /> Mi Panel de Turista
                    </Link>

                    <Link href="/perfil?tab=favoritos" className="flex items-center gap-2 px-4 py-2 text-xs text-gray-700 hover:bg-pink-50 hover:text-brand-magenta transition-colors">
                      <Heart className="w-3.5 h-3.5 text-brand-magenta" /> Hoteles Preferidos
                    </Link>

                    <Link href="/perfil?tab=perfil" className="flex items-center gap-2 px-4 py-2 text-xs text-gray-700 hover:bg-pink-50 hover:text-brand-magenta transition-colors">
                      <User className="w-3.5 h-3.5 text-gray-400" /> Datos de Perfil & Seguridad
                    </Link>

                    <Link href="/reportar-pago" className="flex items-center gap-2 px-4 py-2 text-xs text-gray-700 hover:bg-pink-50 hover:text-brand-magenta transition-colors">
                      <Receipt className="w-3.5 h-3.5 text-brand-magenta" /> Reportar Pago local
                    </Link>
                  </div>
                  <div className="border-t border-gray-50 pt-1">
                    <button
                      onClick={logout}
                      className="w-full flex items-center gap-2 px-4 py-2 text-xs text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Cerrar Sesión
                    </button>
                  </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1 2xl:gap-1.5">
              <Link
                href="/login"
                className="hidden sm:block text-xs font-bold text-gray-600 hover:text-gray-900 px-2.5 xl:px-1.5 2xl:px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-all"
              >
                Iniciar Sesión
              </Link>
              <Link
                href="/registro"
                className="hidden sm:block btn-magenta-gradient text-xs font-bold px-3.5 xl:px-2.5 2xl:px-4 py-1.5 rounded-full shadow-sm hover:scale-103 active:scale-97 transition-all"
              >
                Registrarse
              </Link>
            </div>
          )}

          {/* Menú Móvil Hamburger */}
          <button
            className="xl:hidden p-2 rounded-lg hover:bg-gray-50 text-gray-600 hover:text-gray-900 transition-colors"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Menú Móvil / Cajón de Navegación */}
      {mobileOpen && (
        <div className="xl:hidden bg-white border-t border-gray-100 px-4 py-3 pb-6 flex flex-col gap-1 shadow-lg max-h-[calc(100vh-60px)] max-h-[calc(100dvh-60px)] overflow-y-auto overscroll-contain hdv-owner-sidebar-scroll animate-in fade-in slide-in-from-top-2 duration-150">
          {visibleLinks.map((l) => (
            <div key={l.href} className="contents">
              <Link
                href={l.href}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  location === l.href 
                    ? "text-brand-magenta bg-pink-50/30" 
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                }`}
              >
                {l.icon}
                {l.label}
              </Link>

              {l.href === "/destinos" && (
                <div className="rounded-xl border border-slate-100 bg-slate-50/50">
                  <button
                    type="button"
                    aria-expanded={mobileGuidesOpen}
                    onClick={() => setMobileGuidesOpen((v) => !v)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                      isGuidesActive
                        ? "text-brand-magenta bg-pink-50/30"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-[#00C8D4]" />
                      <span>Guías</span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-gray-400 transition-transform duration-150 ${
                        mobileGuidesOpen ? "rotate-180 text-brand-magenta" : ""
                      }`}
                    />
                  </button>

                  {mobileGuidesOpen && (
                    <div className="px-2 pb-2 pt-1 flex flex-col gap-1 border-t border-slate-100">
                      <Link
                        href="/guia"
                        onClick={() => {
                          setMobileGuidesOpen(false);
                          setMobileOpen(false);
                        }}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#00C8D4] text-white text-xs font-bold"
                      >
                        <span className="flex items-center gap-2">
                          <Compass className="w-3.5 h-3.5 text-white shrink-0" />
                          <span>Ver todas las guías</span>
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-white shrink-0" />
                      </Link>

                      {GUIDE_DROPDOWN_ITEMS.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => {
                            setMobileGuidesOpen(false);
                            setMobileOpen(false);
                          }}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                            location === item.href
                              ? "text-brand-magenta bg-pink-50/50 font-bold"
                              : "text-slate-600 hover:bg-white hover:text-brand-magenta"
                          }`}
                        >
                          <span className="truncate">{item.label}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
          
          <Link
            href="/links"
            className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-brand-turquesa hover:bg-gray-50 transition-all"
          >
            <Sparkles className="w-4 h-4 text-brand-turquesa" />
            <span>Enlaces de Redes</span>
          </Link>
          
          {!user ? (
            <div className="flex gap-2 pt-3 mt-2 border-t border-gray-100">
              <Link
                href="/login"
                className="flex-1 text-center py-2 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-50 transition-all"
              >
                Iniciar Sesión
              </Link>
              <Link
                href="/registro"
                className="flex-1 text-center py-2 rounded-xl text-xs font-bold btn-magenta-gradient transition-all"
              >
                Registrarse
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-2 pt-3 mt-2 border-t border-gray-100">
              {!isRestrictedSandboxOwnerEmail(user?.email || profile?.email) && isStrictAdminUser(user, profile) && (
                <Link
                  href="/admin"
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-brand-turquesa hover:bg-gray-50"
                >
                  <ShieldAlert className="w-4 h-4 text-brand-turquesa" /> Panel de Administración
                </Link>
              )}
              {(resolveUserPrimaryRole(user, profile) === "owner" || isStrictAdminUser(user, profile)) && (
                <Link
                  href="/mis-negocios"
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-brand-magenta hover:bg-gray-50"
                >
                  <Briefcase className="w-4 h-4 text-brand-magenta" /> Panel de Propietario
                </Link>
              )}
              <Link
                href="/panel-turista"
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-50"
              >
                <User className="w-4 h-4" /> Mi Panel de Turista
              </Link>
              <button
                onClick={logout}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-red-500 hover:bg-red-50"
              >
                <LogOut className="w-4 h-4" /> Cerrar Sesión
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
