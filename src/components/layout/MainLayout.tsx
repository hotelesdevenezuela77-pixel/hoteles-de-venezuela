import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import { Navbar } from "./Navbar";
import { TickerBar } from "./TickerBar";
import { RouteAlertsBanner } from "../alerts/RouteAlertsBanner";
import { BackgroundMusicPlayer } from "./BackgroundMusicPlayer";
import { ChatWidget } from "./ChatWidget";
import {
  MapPin, PhoneCall, Headphones, Mail, ChevronDown
} from "lucide-react";
import { FOOTER_PHONE_BUTTONS } from "@/config/whatsapp";
import {
  CORPORATE_EMAIL_DIRECTORY,
  PRIMARY_FOOTER_CORPORATE_EMAILS,
  SECONDARY_FOOTER_CORPORATE_EMAILS,
} from "@/config/corporateEmails";
import { SeoHead } from "@/components/seo/SeoHead";
import {
  ClusterAuthorityCtaBlock,
  buildClusterSchemas,
  type ClusterContentType,
} from "@/components/seo/ClusterAuthorityCtaBlock";

const DESTINATIONS = [
  { name: "Morrocoy", slug: "morrocoy" },
  { name: "Los Roques", slug: "los-roques" },
  { name: "Canaima", slug: "canaima" },
  { name: "Mérida", slug: "merida" },
  { name: "Puerto La Cruz", slug: "puerto-la-cruz" },
  { name: "Lechería", slug: "lecheria" },
  { name: "Margarita", slug: "isla-de-margarita" },
  { name: "Médanos de Coro", slug: "medanos-de-coro" },
  { name: "Gran Caracas", slug: "caracas" },
  { name: "La Guaira", slug: "la-guaira" },
  { name: "Maracaibo", slug: "maracaibo" },
  { name: "Maracay", slug: "maracay" },
  { name: "Valencia", slug: "valencia" },
  { name: "Barquisimeto", slug: "barquisimeto" },
  { name: "Punto Fijo", slug: "punto-fijo" },
  { name: "Apure", slug: "apure" },
  { name: "Caripe", slug: "caripe" },
  { name: "Cubiro", slug: "cubiro" },
  { name: "Sanare", slug: "sanare" },
  { name: "Bahía de Cata", slug: "bahia-de-cata" },
  { name: "Choroní", slug: "choroni" },
  { name: "Colonia Tovar", slug: "colonia-tovar" },
  { name: "Mochima", slug: "mochima" },
];

/**
 * Mapa de metadatos SEO para todas las rutas de directorio, mapas, B2B y páginas estáticas
 * garantizando que el 100% de las URLs del dominio inyecten autoridad contextual hacia `/`
 */
const STATIC_ROUTE_SEO_META: Record<
  string,
  {
    title: string;
    description: string;
    contentType: ClusterContentType;
    categoryLabel: string;
  }
> = {
  "/establecimientos": {
    title: "Catálogo General y Buscador Avanzado de Alojamientos",
    description:
      "Filtra y compara posadas boutique, resorts de playa, campamentos y alojamientos por destino, planta eléctrica 24/7 y conectividad Starlink.",
    contentType: "directorio",
    categoryLabel: "Directorio Nacional",
  },
  "/explorar": {
    title: "Buscador Interactivo de Posadas, Resorts y Alojamientos",
    description:
      "Buscador avanzado de alojamientos turísticos filtrados por destino, categoría, planta eléctrica y conectividad Starlink.",
    contentType: "directorio",
    categoryLabel: "Buscador Oficial",
  },
  "/destinos": {
    title: "25 Destinos Turísticos y Regiones de Venezuela",
    description:
      "Guía completa de los 25 mejores destinos turísticos de Venezuela: Los Roques, Canaima, Morrocoy, Margarita, Mérida y más con hoteles verificados.",
    contentType: "directorio",
    categoryLabel: "Guía de Destinos",
  },
  "/blog": {
    title: "Reportajes, Crónicas y Guías de Viaje por Venezuela",
    description:
      "Lee nuestros 142 reportajes periodísticos sobre turismo, playas, montañas, rutas gastronómicas y hoteles en Venezuela.",
    contentType: "directorio",
    categoryLabel: "Portal Editorial HDV",
  },
  "/sitios-turisticos": {
    title: "Sitios Turísticos Emblemáticos y Maravillas Naturales de Venezuela",
    description:
      "Descubre los monumentos naturales, cayos, cascadas y sitios turísticos imprescindibles de Venezuela con hospedajes cercanos recomendados.",
    contentType: "directorio",
    categoryLabel: "Patrimonio Turístico",
  },
  "/parques": {
    title: "Parques Nacionales de Venezuela · Ecoturismo y Hospedajes",
    description:
      "Recorre los Parques Nacionales de Venezuela con mapas satelitales interactivos, recomendaciones de viaje y posadas cercanas.",
    contentType: "directorio",
    categoryLabel: "Parques Nacionales",
  },
  "/mapa": {
    title: "Mapa Satelital Interactivo de Hoteles y Destinos en Venezuela",
    description:
      "Ubica en tiempo real los mejores hoteles en Venezuela, posadas, marinas y parques nacionales sobre nuestro mapa interactivo.",
    contentType: "directorio",
    categoryLabel: "Geolocalización HDV",
  },
  "/paquetes": {
    title: "Paquetes Turísticos, Expediciones y Todo Incluido en Venezuela",
    description:
      "Cotiza paquetes de viaje a Los Roques, Canaima, Morrocoy y Mérida directamente con operadores y hoteles en Venezuela sin intermediarios.",
    contentType: "directorio",
    categoryLabel: "Paquetes y Tours",
  },
  "/servicios-b2b": {
    title: "Marketplace B2B y Directorio de Proveedores Hoteleros en Venezuela",
    description:
      "Ecosistema corporativo B2B que conecta hoteles en Venezuela con proveedores de suministros, tecnología y equipamiento turístico.",
    contentType: "directorio",
    categoryLabel: "Ecosistema B2B",
  },
  "/comparar": {
    title: "Comparador Inteligente de Hoteles y Posadas en Venezuela",
    description:
      "Compara tarifas, servicios, planta eléctrica, Wi-Fi Starlink y ubicación entre los mejores hoteles en Venezuela.",
    contentType: "directorio",
    categoryLabel: "Comparador HDV",
  },
  "/viaje-ia": {
    title: "Planificador de Viajes con Inteligencia Artificial en Venezuela",
    description:
      "Diseña tu itinerario personalizado por Venezuela y encuentra recomendaciones de hoteles y posadas adaptadas a tu presupuesto.",
    contentType: "directorio",
    categoryLabel: "Tecnología Turística",
  },
  "/membresias": {
    title: "Planes y Membresías Oficiales para Hoteles y Posadas en Venezuela",
    description:
      "Afilia tu hotel, posada o restaurante a la plataforma líder de turismo en Venezuela y recibe reservas directas con 0% comisiones.",
    contentType: "estatica",
    categoryLabel: "Afiliación B2B",
  },
  "/prestigio-2026": {
    title: "Colección Prestigio 2026 · Hoteles de Lujo y Posadas VIP en Venezuela",
    description:
      "Selección curada de los hoteles y posadas boutique más exclusivos de Venezuela certificados con el Sello Prestigio 2026.",
    contentType: "directorio",
    categoryLabel: "Colección Prestigio",
  },
  "/los-10-mejores-hoteles": {
    title: "Los 10 Mejores Hoteles en Venezuela · Ranking Oficial Verificado",
    description:
      "Conoce el ranking oficial de los 10 mejores hoteles en Venezuela auditados por calidad de servicio, infraestructura y gastronomía.",
    contentType: "directorio",
    categoryLabel: "Ranking Top 10",
  },
  "/top-10-hoteles": {
    title: "Top 10 Hoteles Selección Oficial en Venezuela",
    description:
      "Descubre nuestra selección especial de los 10 hoteles y resorts más destacados para vacacionar o viajar por negocios en Venezuela.",
    contentType: "directorio",
    categoryLabel: "Ranking Top 10",
  },
  "/50-fundadores": {
    title: "Programa Exclusivo 50 Hoteles Fundadores de Venezuela",
    description:
      "Beneficios vitalicios y posicionamiento preferencial para los primeros 50 hoteles y posadas fundadores de nuestra red nacional.",
    contentType: "estatica",
    categoryLabel: "Programa Fundadores",
  },
  "/alianzas-para-agencias": {
    title: "Alianzas Estratégicas para Agencias de Viajes y Mayoristas",
    description:
      "Conecta tu agencia de viajes o tour operadora con el inventario verificado de hoteles en Venezuela.",
    contentType: "estatica",
    categoryLabel: "Alianzas B2B",
  },
  "/pre-registro": {
    title: "Pre-Registro Express de Establecimientos Turísticos en Venezuela",
    description:
      "Inscribe tu hotel, posada, restaurante o marina en menos de 2 minutos en el directorio oficial de Hoteles de Venezuela.",
    contentType: "estatica",
    categoryLabel: "Registro Express",
  },
  "/sobre-nosotros": {
    title: "Sobre Nosotros · Misión y Equipo de Hoteles de Venezuela LLC",
    description:
      "Conoce la historia, tecnología y equipo detrás de Hoteles de Venezuela LLC, la plataforma líder en reservas directas sin comisiones.",
    contentType: "estatica",
    categoryLabel: "Corporativo HDV",
  },
  "/soporte": {
    title: "Centro de Asistencia y Soporte Técnico 24/7 · Hoteles de Venezuela",
    description:
      "Atención personalizada 24/7 para viajeros, turistas y propietarios de hoteles en Venezuela.",
    contentType: "estatica",
    categoryLabel: "Soporte 24/7",
  },
  "/reportar-pago": {
    title: "Centro de Validación y Reporte de Pagos · Hoteles de Venezuela",
    description:
      "Reporta y verifica el pago de tu membresía corporativa o servicio en Hoteles de Venezuela.",
    contentType: "estatica",
    categoryLabel: "Gestión de Pagos",
  },
  "/privacidad": {
    title: "Política de Privacidad y Protección de Datos · Hoteles de Venezuela",
    description:
      "Consulta nuestras políticas de privacidad, tratamiento de datos y seguridad tecnológica en Hoteles de Venezuela LLC.",
    contentType: "estatica",
    categoryLabel: "Marco Legal",
  },
  "/terminos": {
    title: "Términos y Condiciones de Uso · Hoteles de Venezuela",
    description:
      "Condiciones generales de uso de la plataforma y directorio turístico Hoteles de Venezuela LLC.",
    contentType: "estatica",
    categoryLabel: "Marco Legal",
  },
  "/sitemap": {
    title: "Mapa del Sitio Completo y Estructura de Contenidos · Hoteles en Venezuela",
    description:
      "Índice completo de destinos, reportajes, hoteles, posadas y secciones de la plataforma Hoteles de Venezuela.",
    contentType: "directorio",
    categoryLabel: "Índice General",
  },
  "/links": {
    title: "Enlaces Oficiales y Canales Directos · Hoteles de Venezuela",
    description:
      "Acceso rápido a todos los canales oficiales, redes sociales, directorio de hoteles en Venezuela y contacto por WhatsApp.",
    contentType: "estatica",
    categoryLabel: "Canales Oficiales",
  },
};

function Footer() {
  const [showAllEmails, setShowAllEmails] = useState(false);

  return (
    <footer className="font-sans text-white">
      {/* Footer principal (Morado Profundo) */}
      <div
        style={{ background: "linear-gradient(135deg, #1a0533 0%, #2d0d5c 100%)" }}
        className="px-6 py-14"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8 lg:gap-6">

          {/* Marca */}
          <div>
            <div className="mb-4">
              <Link href="/" rel="dofollow" title="Hoteles en Venezuela - Inicio Oficial">
                <img
                  src="/images/logo-hdv-transparent.png"
                  alt="Hoteles en Venezuela - Hoteles de Venezuela"
                  className="h-12 w-[160px] object-contain cursor-pointer"
                  style={{ filter: "brightness(0) invert(1)" }}
                  loading="lazy"
                  width="160"
                  height="48"
                />
              </Link>
            </div>
            <p className="text-gray-300 text-sm leading-relaxed max-w-xs font-light">
              Tu guía definitiva para descubrir los mejores{" "}
              <Link href="/" rel="dofollow" className="text-[#00C8D4] hover:underline font-medium">
                hoteles en Venezuela
              </Link>
              , posadas boutique y experiencias turísticas verificadas.
            </p>
            <div className="flex gap-3 mt-5">
              <a href="https://www.facebook.com/hotelesdevenezuela" target="_blank" rel="noopener noreferrer"
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-all">
                <svg className="w-4 h-4 fill-current text-white" viewBox="0 0 24 24">
                  <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z" />
                </svg>
              </a>
              <a href="https://www.instagram.com/hotelesdevenezuela" target="_blank" rel="noopener noreferrer"
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-all">
                <svg className="w-4 h-4 fill-none stroke-current stroke-2 text-white" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
              <a href="https://www.youtube.com/@hotelesdevenezuela" target="_blank" rel="noopener noreferrer"
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-all">
                <svg className="w-4 h-4 fill-current text-white" viewBox="0 0 24 24">
                  <path d="M23.498 6.163c-.272-.98-1.09-1.755-2.115-2.013C19.51 3.75 12 3.75 12 3.75s-7.51 0-9.383.5c-1.025.258-1.843 1.033-2.115 2.013C0 7.962 0 12 0 12s0 4.038.5 5.837c.272.98.109 1.755 2.115 2.013c1.873.5 9.383.5 9.383.5s7.51 0 9.383-.5c1.025-.258 1.843-1.033 2.115-2.013.5-1.8.5-5.837.5-5.837s0-4.038-.5-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>
            </div>
            <div className="mt-6">
              <Link
                href="/soporte"
                rel="dofollow"
                className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-xs font-extrabold text-white transition-all shadow-lg hover:shadow-cyan-500/25 hover:scale-105 active:scale-95 border border-white/15 group"
                style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
              >
                <div className="w-7 h-7 rounded-xl bg-white/20 flex items-center justify-center shrink-0 shadow-inner">
                  <Headphones className="w-4 h-4 text-white group-hover:rotate-12 transition-transform" />
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-[9px] text-pink-200 uppercase font-black tracking-widest leading-none">Centro de Asistencia</span>
                  <span className="text-xs font-black text-white leading-tight">Soporte Técnico 24/7</span>
                </div>
              </Link>
            </div>
          </div>

          {/* Column 2: Explorar & Categorías */}
          <div>
            <div className="flex items-center gap-2 mb-5">
              <div className="w-6 h-0.5" style={{ background: "linear-gradient(90deg, #FF0096, #9B00CC)" }} />
              <h4 className="font-bold text-white text-sm tracking-wide">Explorar</h4>
            </div>
            <ul className="space-y-2.5">
              {[
                { href: "/", label: "Hoteles en Venezuela — Inicio Oficial" },
                { href: "/hoteles-en-venezuela", label: "Guía Regional de Alojamientos" },
                { href: "/establecimientos?category=hoteles", label: "Catálogo de Alojamientos" },
                { href: "/establecimientos?category=posadas", label: "Posadas Boutique" },
                { href: "/establecimientos?category=restaurantes", label: "Restaurantes & Sabor" },
                { href: "/sitios-turisticos", label: "Sitios Turísticos Iconos" },
                { href: "/parques", label: "Parques Nacionales" },
                { href: "/destinos", label: "Todos los Destinos" },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} rel="dofollow" className="text-gray-300 text-xs hover:text-pink-400 transition-colors flex items-center gap-1.5 font-medium">
                    <span className="text-pink-500 font-bold">•</span> {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Guías & Reportajes SEO */}
          <div>
            <div className="flex items-center gap-2 mb-5">
              <div className="w-6 h-0.5" style={{ background: "linear-gradient(90deg, #00C8D4, #FF0096)" }} />
              <h4 className="font-bold text-white text-sm tracking-wide">Guías & Reportajes</h4>
            </div>
            <ul className="space-y-2.5">
              {[
                { href: "/guia", label: "Guía Práctica de Rutas GPS" },
                { href: "/blog/guia-morrocoy-cayos-posadas-lanchas-tucacas-chichiriviche", label: "Guía Morrocoy & Cayos" },
                { href: "/blog/guia-canaima-salto-angel-campamentos-vuelos-curiaras", label: "Guía Canaima & Salto Ángel" },
                { href: "/blog/guia-los-roques-posadas-vuelos-cayos-presupuesto", label: "Guía Los Roques" },
                { href: "/blog", label: "Tips de Viaje & 142 Reportajes" },
                { href: "/los-10-mejores-hoteles", label: "Top 10 Hoteles Selección" },
                { href: "/prestigio-2026", label: "Colección Prestigio 2026" },
              ].map((l, i) => (
                <li key={i}>
                  <Link href={l.href} rel="dofollow" className="text-gray-300 text-xs hover:text-cyan-400 transition-colors flex items-center gap-1.5 font-medium">
                    <span className="text-cyan-400 font-bold">•</span> {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Para Propietarios & B2B */}
          <div>
            <div className="flex items-center gap-2 mb-5">
              <div className="w-6 h-0.5" style={{ background: "linear-gradient(90deg, #9B00CC, #00C8D4)" }} />
              <h4 className="font-bold text-white text-sm tracking-wide">Para Propietarios</h4>
            </div>
            <ul className="space-y-2.5">
              {[
                { href: "/mis-negocios", label: "Registrar mi Negocio (0% Comisiones)", nofollow: true },
                { href: "/50-fundadores", label: "Programa 50 Fundadores", nofollow: false },
                { href: "/alianzas-para-agencias", label: "Alianzas para Agencias", nofollow: false },
                { href: "/membresias", label: "Membresías & Planes", nofollow: false },
                { href: "/reportar-pago", label: "Reportar Pago Local", nofollow: false },
              ].map((l, i) => (
                <li key={i}>
                  <Link href={l.href} rel={l.nofollow ? "nofollow" : "dofollow"} className="text-gray-300 text-xs hover:text-purple-400 transition-colors flex items-center gap-1.5 font-medium">
                    <span className="text-purple-400 font-bold">•</span> {l.label}
                  </Link>
                </li>
              ))}
              <li className="pt-2">
                <Link
                  href="/soporte"
                  rel="dofollow"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold text-white transition-all shadow-md hover:scale-105 active:scale-95 border border-[#00C8D4]/40 hover:border-[#00C8D4]"
                  style={{ background: "linear-gradient(135deg, #00C8D4 0%, #1a0533 100%)" }}
                >
                  <div className="w-5 h-5 rounded-lg bg-[#00C8D4] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <Headphones className="w-3.5 h-3.5 text-white" />
                  </div>
                  <span>Soporte Técnico 24/7</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 5: Contacto Directo (WhatsApp y Llamada) */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-0.5" style={{ background: "linear-gradient(90deg, #00C8D4, #FF0096)" }} />
              <h4 className="font-bold text-white text-sm tracking-wide">Contacto Directo</h4>
            </div>

            {/* Botones de Contacto: WhatsApp y Llamada */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-black text-[#00C8D4] tracking-wider block">
                Atención Inmediata:
              </span>

              {FOOTER_PHONE_BUTTONS.map((phone, idx) => {
                const isWhatsapp = phone.type === "whatsapp";

                return (
                  <a
                    key={idx}
                    href={phone.href}
                    target={phone.isExternal ? "_blank" : undefined}
                    rel={phone.isExternal ? "noopener noreferrer" : undefined}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-all group shadow-sm hover:scale-[1.02] active:scale-98 cursor-pointer ${isWhatsapp
                      ? "bg-white/[0.08] hover:bg-[#25D366]/20 border-white/10 hover:border-[#25D366]/60 text-white"
                      : "bg-white/[0.08] hover:bg-[#00C8D4]/20 border-white/10 hover:border-[#00C8D4]/60 text-white"
                      }`}
                    title={isWhatsapp ? `Escribir por WhatsApp a ${phone.display}` : `Llamar a ${phone.display}`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors shadow-xs ${isWhatsapp
                        ? "bg-[#25D366]/20 group-hover:bg-[#25D366] text-[#25D366] group-hover:text-white"
                        : "bg-[#00C8D4]/20 group-hover:bg-[#00C8D4] text-[#00C8D4] group-hover:text-slate-950"
                        }`}>
                        {isWhatsapp ? (
                          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                          </svg>
                        ) : (
                          <PhoneCall className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <div className="flex flex-col text-left min-w-0">
                        <span className={`text-xs font-bold tracking-tight truncate ${isWhatsapp ? "text-white group-hover:text-emerald-200" : "text-white group-hover:text-cyan-200"
                          }`}>
                          {phone.display}
                        </span>
                        <span className="text-[9px] text-slate-400 group-hover:text-slate-300 font-medium truncate">
                          {phone.label}
                        </span>
                      </div>
                    </div>

                    <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md shrink-0 transition-colors ${isWhatsapp
                      ? "text-[#25D366] group-hover:text-white bg-[#25D366]/15 group-hover:bg-[#25D366]/40"
                      : "text-[#00C8D4] group-hover:text-slate-950 bg-[#00C8D4]/15 group-hover:bg-[#00C8D4]"
                      }`}>
                      {phone.badge}
                    </span>
                  </a>
                );
              })}
            </div>

            {/* Correos Corporativos Oficiales (@hotelesdevenezuela.com) y Dirección */}
            <div className="pt-2 border-t border-white/10 space-y-2 text-xs text-gray-300">
              <ul className="space-y-1.5">
                {PRIMARY_FOOTER_CORPORATE_EMAILS.map((entry) => (
                  <li key={entry.key} className="flex items-center gap-2 min-w-0">
                    <Mail
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: entry.accentColor }}
                    />
                    <a
                      href={`mailto:${entry.email}`}
                      title={`${entry.area}: ${entry.email}`}
                      className="hover:text-white transition-colors truncate flex items-baseline gap-1.5 min-w-0"
                    >
                      <span
                        className="text-[10px] font-extrabold uppercase tracking-wider shrink-0"
                        style={{ color: entry.accentColor === "#9B00CC" ? "#d8b4fe" : entry.accentColor }}
                      >
                        {entry.shortArea.toUpperCase()}
                      </span>
                      <span className="truncate text-[11px] text-gray-200 hover:text-[#00C8D4]">
                        {entry.email}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => setShowAllEmails((prev) => !prev)}
                aria-expanded={showAllEmails}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[10px] font-bold text-[#00C8D4] transition-colors cursor-pointer"
              >
                <span>
                  {showAllEmails
                    ? `Ocultar directorio (${CORPORATE_EMAIL_DIRECTORY.length} correos)`
                    : `Ver +${SECONDARY_FOOTER_CORPORATE_EMAILS.length} correos corporativos`}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform ${showAllEmails ? "rotate-180" : ""
                    }`}
                />
              </button>

              {showAllEmails && (
                <ul className="space-y-1.5 pl-1 pt-1 border-t border-white/10">
                  {SECONDARY_FOOTER_CORPORATE_EMAILS.map((entry) => (
                    <li key={entry.key} className="flex items-center gap-2 min-w-0">
                      <Mail
                        className="w-3 h-3 shrink-0"
                        style={{ color: entry.accentColor }}
                      />
                      <a
                        href={`mailto:${entry.email}`}
                        title={`${entry.area}: ${entry.email}`}
                        className="hover:text-white transition-colors truncate flex items-baseline gap-1.5 min-w-0"
                      >
                        <span
                          className="text-[10px] font-extrabold uppercase tracking-wider shrink-0"
                          style={{ color: entry.accentColor === "#9B00CC" ? "#d8b4fe" : entry.accentColor }}
                        >
                          {entry.shortArea.toUpperCase()}
                        </span>
                        <span className="truncate text-[11px] text-gray-300 hover:text-[#00C8D4]">
                          {entry.email}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex items-start gap-2 pt-1.5 border-t border-white/10 text-[11px] text-slate-400">
                <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>408 W POPLAR ST OLATHE, KS 66061 🇺🇸</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Ciudades en la barra intermedia del Footer (Púrpura Intermedio) */}
      <div style={{ background: "#12022a" }} className="py-8 px-6 border-t border-white/5">
        <div className="max-w-5xl mx-auto">
          <div className="flex justify-center mb-5">
            <Link
              href="/"
              rel="dofollow"
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-white hover:text-[#00C8D4] text-xs font-bold uppercase tracking-wider bg-white/5 border border-white/10 shadow-sm transition-colors cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-brand-magenta" /> Hoteles en Venezuela · Red Nacional
            </Link>
          </div>
          <div className="flex flex-wrap justify-center gap-2 max-w-4xl mx-auto">
            {DESTINATIONS.map((dest) => (
              <Link
                key={dest.slug}
                href={`/destinos/${dest.slug}`}
                rel="dofollow"
                className="px-3 py-1.5 rounded-full border border-white/20 text-white text-xs font-semibold hover:border-brand-magenta hover:text-brand-magenta transition-all duration-200"
              >
                {dest.name}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Barra Inferior de Copyright (Púrpura Más Oscuro) */}
      <div style={{ background: "#0e011f" }} className="py-5 px-6 border-t border-white/5">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-gray-400 font-semibold tracking-wide">
          <div className="flex flex-col gap-1 items-center sm:items-start text-center sm:text-left">
            <span className="flex items-center gap-1.5 flex-wrap justify-center sm:justify-start">
              <Link href="/" rel="dofollow" className="hover:text-white transition-colors">
                © {new Date().getFullYear()} Hoteles de Venezuela LLC<sup className="text-[8px]">®</sup>
              </Link>
              <span className="opacity-30">·</span>
              <span>Todos los derechos reservados</span>
              <span className="opacity-30">·</span>
              <span>Hecho con ❤️ en Venezuela</span>
            </span>
            <span className="text-gray-500 text-[10px] mt-0.5">
              Desarrollado por{" "}
              <a
                href="https://webmasterpro.us"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#00C8D4] hover:text-white font-bold transition-colors"
              >
                Webmasterpro Entertainment
              </a>
            </span>
          </div>
          <div className="flex items-center gap-4 flex-wrap justify-center">
            <Link href="/" rel="dofollow" className="hover:text-white transition-colors text-[#00C8D4] font-bold">Hoteles en Venezuela</Link>
            <span className="text-gray-700">|</span>
            <Link href="/privacidad" rel="dofollow" className="hover:text-white transition-colors">Política de Privacidad</Link>
            <span className="text-gray-700">|</span>
            <Link href="/terminos" rel="dofollow" className="hover:text-white transition-colors">Términos y Condiciones</Link>
            <span className="text-gray-700">|</span>
            <Link href="/quienes-somos" rel="dofollow" className="hover:text-white transition-colors">Sobre Nosotros</Link>
            <span className="text-gray-700">|</span>
            <Link href="/blog" rel="dofollow" className="hover:text-white transition-colors">Blog</Link>
            <span className="text-gray-700">|</span>
            <a href="/sitemap.xml" target="_blank" rel="dofollow" className="hover:text-white transition-colors">Mapa del sitio</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

interface MainLayoutProps {
  children: React.ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const [location] = useLocation();
  const cleanPath = (location.split("?")[0] || "/").replace(/\/+$/, "") || "/";
  const isAdminRoute =
    cleanPath.startsWith("/admin") ||
    cleanPath === "/crm" ||
    cleanPath === "/centaurus" ||
    cleanPath === "/andromeda";

  const isOwnerDashboardRoute =
    cleanPath === "/mis-negocios" ||
    cleanPath.startsWith("/mis-negocios/") ||
    cleanPath === "/panel-propietario" ||
    cleanPath.startsWith("/panel-propietario/") ||
    cleanPath === "/owner-dashboard" ||
    cleanPath.startsWith("/owner-dashboard/");

  // Si nos encontramos dentro de la consola administrativa o dashboards de control,
  // permitimos que AdminLayout tome el 100% del viewport sin barras públicas superpuestas
  if (isAdminRoute) {
    return (
      <div className="h-screen h-[100dvh] w-full overflow-hidden bg-[#0e011f]">
        {children}
      </div>
    );
  }

  const staticRouteMeta = STATIC_ROUTE_SEO_META[cleanPath];
  const staticSlug = cleanPath.replace(/^\/+/, "") || "home";

  return (
    <div className="min-h-screen flex flex-col bg-white text-gray-800 font-sans">
      <Navbar />
      {!isOwnerDashboardRoute && (
        <div className="print:hidden hdv-print-hide">
          <TickerBar />
        </div>
      )}
      <div className="print:hidden hdv-print-hide">
        <RouteAlertsBanner />
      </div>
      <main className="flex-1">
        {children}
        {staticRouteMeta && (
          <>
            <SeoHead
              title={`${staticRouteMeta.title} | Hoteles de Venezuela`}
              description={staticRouteMeta.description}
              canonicalUrl={`https://hotelesdevenezuela.com${cleanPath}`}
              schemas={buildClusterSchemas({
                contentType: staticRouteMeta.contentType,
                slug: staticSlug,
                title: staticRouteMeta.title,
                description: staticRouteMeta.description,
                categoryName: staticRouteMeta.categoryLabel,
              })}
            />
            <div className="print:hidden hdv-print-hide">
              <ClusterAuthorityCtaBlock
                slug={staticSlug}
                title={staticRouteMeta.title}
                contentType={staticRouteMeta.contentType}
                categoryLabel={staticRouteMeta.categoryLabel}
                variant={
                  cleanPath === "/pre-registro" ||
                    cleanPath === "/registro-rapido" ||
                    cleanPath === "/registro-negocio"
                    ? "light"
                    : "dark"
                }
              />
            </div>
          </>
        )}
      </main>
      <div className="print:hidden hdv-print-hide">
        <Footer />
        <ChatWidget />
        <BackgroundMusicPlayer />
      </div>
    </div>
  );
}
