import { Link } from "wouter";
import {
  Award,
  BarChart3,
  BookOpen,
  Building2,
  Check,
  ChevronRight,
  CreditCard,
  Crown,
  Globe,
  Layers,
  MapPin,
  Megaphone,
  MessageCircle,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  X,
} from "lucide-react";

import { OFFICIAL_WHATSAPP_DISPLAY, OFFICIAL_WHATSAPP_NUMBER } from "@/config/whatsapp";
import {
  B2BWhatsAppLeadButton,
  trackB2BNavigationClick,
} from "@/components/layout/B2BWhatsAppLeadButton";
import { SeoHead } from "@/components/seo/SeoHead";

const MAGENTA = "#FF0096";
const TURQUOISE = "#00C8D4";
const PURPLE = "#9B00CC";
const GOLD = "#D4AF37";
const PHONE = OFFICIAL_WHATSAPP_DISPLAY;

const AUTHORITY_METRICS = [
  {
    value: "+16,000",
    label: "Visitantes orgánicos",
    detail: "Tráfico real cualificado buscando hospedaje en Venezuela",
    icon: Users,
    accent: TURQUOISE,
  },
  {
    value: "0%",
    label: "Comisiones por reserva",
    detail: "El 100% del monto de cada huésped va directo a tu negocio",
    icon: ShieldCheck,
    accent: MAGENTA,
  },
  {
    value: "100/100",
    label: "Rendimiento técnico SEO",
    detail: "Arquitectura Edge optimizada para liderar búsquedas en Google",
    icon: TrendingUp,
    accent: GOLD,
  },
  {
    value: "50 Cupos",
    label: "Programa Fundadores",
    detail: "Tarifa anual preferencial y prioridad estratégica garantizada",
    icon: Crown,
    accent: PURPLE,
  },
];

interface MembershipPlan {
  id: string;
  tierLabel: string;
  name: string;
  price: string;
  period: string;
  badgeText?: string;
  recommended?: boolean;
  elite?: boolean;
  accent: string;
  icon: typeof Globe;
  roiNote: string;
  summary: string;
  features: string[];
  cta: string;
  whatsappMessage: string;
}

const MEMBERSHIP_PLANS: MembershipPlan[] = [
  {
    id: "hdv-esencial",
    tierLabel: "Plan 1 · Presencia Oficial",
    name: "HDV Esencial",
    price: "$150",
    period: "/ año",
    accent: TURQUOISE,
    icon: Globe,
    roiNote: "Se paga solo con 1 o 2 reservas directas frente al 15%–20% que cobran las OTAs.",
    summary:
      "Presencia verificada en el directorio líder de Venezuela para captar huéspedes de Google sin pagar comisiones por reserva.",
    features: [
      "Presencia directa en el directorio verificado HDV",
      "Geolocalización exacta en el mapa interactivo nacional",
      "Galería de fotos HD y presentación de servicios clave",
      "Enlace directo a tu WhatsApp oficial (0% comisiones)",
      "Visibilidad en búsquedas orgánicas por destino y categoría",
      "Acceso al panel base de perfil y verificación comercial",
    ],
    cta: "Activar Membresía",
    whatsappMessage:
      "Hola, deseo activar la Membresía Anual HDV Esencial ($150/año · 0% comisiones) para mi establecimiento en Hoteles de Venezuela.",
  },
  {
    id: "hdv-pro-fundador",
    tierLabel: "Plan 2 · Limitado a 50 Cupos Fundadores",
    name: "HDV Pro · Cupo Fundador",
    price: "$320",
    period: "/ año",
    badgeText: "Recomendado · 50 Cupos Fundadores",
    recommended: true,
    accent: MAGENTA,
    icon: Smartphone,
    roiNote: "Se paga solo con 1 o 2 reservas directas frente al 15%–20% que cobran las OTAs.",
    summary:
      "Tu propia infraestructura hotelera digital: aplicación web independiente, motor de reservas directas y posicionamiento prioritario.",
    features: [
      "Todo lo incluido en HDV Esencial",
      "Aplicación Web Propia personalizada con identidad de marca",
      "Motor de reservas directas sin intermediarios ni comisiones",
      "Posicionamiento prioritario en tu destino y búsquedas",
      "Insignia Oficial Verificada HDV de confianza al viajero",
      "Panel de gestión integral (tarifas, calendario, CRM WhatsApp)",
      "Soporte técnico y comercial preferencial",
    ],
    cta: "Asegurar Cupo Fundador",
    whatsappMessage:
      "Hola, quiero asegurar uno de los 50 Cupos Fundadores con la Membresía Anual HDV Pro ($320/año · App Web Propia + 0% comisiones) para mi establecimiento.",
  },
  {
    id: "hdv-elite-corporativo",
    tierLabel: "Plan 3 · Posicionamiento Total",
    name: "HDV Elite · Corporativo",
    price: "$650",
    period: "/ año",
    badgeText: "Hoteles Boutique & Resorts",
    elite: true,
    accent: GOLD,
    icon: Crown,
    roiNote: "Se paga solo con 1 o 2 reservas directas frente al 15%–20% que cobran las OTAs.",
    summary:
      "Solución corporativa llave en mano para hoteles, resorts y complejos turísticos que buscan liderar la portada nacional y Google.",
    features: [
      "Todo lo incluido en HDV Pro · Cupo Fundador",
      "Dominio .com dedicado con configuración DNS y SSL Edge",
      "Destacado Estelar en Portada (Home principal de HDV)",
      "Reportaje editorial SEO dedicado en el blog corporativo",
      "Campaña segmentada en redes sociales hacia viajeros activos",
      "Acompañamiento ejecutivo de onboarding y métricas trimestrales",
    ],
    cta: "Solicitar Plan Elite",
    whatsappMessage:
      "Hola, deseo solicitar la Membresía Anual HDV Elite Corporativo ($650/año · Dominio .com + Destacado en Home + Reportaje SEO) para mi propiedad.",
  },
];

const MEMBER_ADDONS = [
  {
    id: "addon-dominio",
    icon: Globe,
    accent: TURQUOISE,
    name: "Configuración de Dominio a Medida",
    price: "$75",
    billing: "implementación y enlace anual",
    desc: "Vinculación de tu dominio .com en infraestructura Cloudflare Edge, certificado SSL y conexión directa a tu Aplicación Web HDV.",
  },
  {
    id: "addon-destacado-home",
    icon: Star,
    accent: GOLD,
    name: "Destacado Extra en Portada (Home)",
    price: "$95",
    billing: "ciclo de 30 días en posición prioritaria",
    desc: "Presencia estelar en los primeros puestos del mapa de prioridades del Home para temporadas altas, feriados y lanzamientos.",
  },
  {
    id: "addon-reportaje-seo",
    icon: BookOpen,
    accent: PURPLE,
    name: "Reportaje Editorial Patrocinado SEO",
    price: "$120",
    billing: "publicación permanente en el blog HDV",
    desc: "Artículo periodístico y guía de destino redactada para posicionar tu hotel en Google con enlaces directos a tu ficha y WhatsApp.",
  },
  {
    id: "addon-campana-rrss",
    icon: Megaphone,
    accent: MAGENTA,
    name: "Campaña de Redes Sociales Segmentada",
    price: "$180",
    billing: "campaña dirigida de alto alcance",
    desc: "Producción creativa y difusión segmentada en Instagram y Facebook orientada a viajeros nacionales e internacionales con 0% comisiones.",
  },
];

const WEB_COMPARISON = {
  tradicional: [
    "Página estática difícil y costosa de actualizar",
    "Sin motor ni calendario de reservas directas",
    "Sin panel de control de habitaciones ni tarifas",
    "Dependencia de terceros y mantenimiento por hora",
    "Sin posicionamiento orgánico en red turística nacional",
    "Sin analíticas de intención de viaje ni CRM WhatsApp",
  ],
  hdv: [
    "Actualización en tiempo real desde tu panel propietario",
    "Motor de reservas directas por WhatsApp con 0% comisiones",
    "Gestión integrada de unidades, disponibilidad y tarifas",
    "Infraestructura Cloudflare Edge con soporte técnico incluido",
    "Respaldada por la autoridad SEO de Hoteles de Venezuela",
    "Analíticas reales de visitas, clics y leads WhatsApp",
  ],
};

const PAYMENT_METHODS = [
  { name: "Zelle (USA)", detail: "Acreditación inmediata en USD" },
  { name: "Tarjeta Internacional", detail: "VISA y Mastercard" },
  { name: "PayPal (USD)", detail: "Pagos corporativos internacionales" },
  { name: "Binance USDT", detail: "Transferencia sin fricción" },
  { name: "Bizum (España)", detail: "Propietarios y grupos en Europa" },
  { name: "Pago Móvil / Transferencia", detail: "Bolívares (VES) tasa oficial BCV" },
];

export function Membresias() {
  return (
    <div className="min-h-screen bg-[#0e011f] text-white font-sans selection:bg-[#FF0096] selection:text-white">
      <SeoHead
        title="Membresías Anuales para Hoteles y Posadas | 0% Comisiones | Hoteles de Venezuela"
        description="Eleva la rentabilidad de tu hotel o posada en Venezuela: presencia verificada en Google, Aplicación Web Propia y reservas directas por WhatsApp con 0% comisiones. Membresías anuales desde $150/año."
        canonicalUrl="https://hotelesdevenezuela.com/membresias"
      />

      {/* ── FRANJA SUPERIOR EJECUTIVA ─────────────────────────────────────── */}
      <div
        className="py-2.5 px-4 text-center text-xs font-semibold border-b border-white/10"
        style={{ background: "linear-gradient(90deg, #1a0533 0%, #2a0a4e 50%, #1a0533 100%)" }}
      >
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5 text-[#D4AF37] font-black uppercase tracking-widest text-[10px]">
            <Crown className="w-3.5 h-3.5" />
            Alianza 50 Cupos Fundadores
          </span>
          <span className="text-white/80">
            Membresías anuales desde <strong className="text-white">$150/año</strong> ·{" "}
            <strong className="text-[#00C8D4]">0% comisiones por reserva</strong>
          </span>
          <a
            href="#planes"
            className="text-[#FF0096] hover:text-white font-bold underline underline-offset-4 transition-colors"
          >
            Ver los 3 planes anuales →
          </a>
        </div>
      </div>

      {/* ── 1. HERO SUPERIOR EJECUTIVO ────────────────────────────────────── */}
      <section
        className="relative overflow-hidden pt-16 pb-20 sm:pt-20 sm:pb-24"
        style={{
          background:
            "radial-gradient(circle at 18% 20%, rgba(255, 0, 150, 0.18), transparent 44%), radial-gradient(circle at 82% 28%, rgba(0, 200, 212, 0.16), transparent 46%), linear-gradient(155deg, #0e011f 0%, #1a0533 58%, #0e011f 100%)",
        }}
      >
        <div
          className="pointer-events-none absolute -top-24 right-1/3 w-96 h-96 rounded-full blur-3xl opacity-15"
          style={{ background: GOLD }}
        />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-black uppercase tracking-[0.18em] mb-6 bg-white/8 border border-[#D4AF37]/35 text-[#D4AF37] backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Plataforma Tecnológica Hotelera · Sin Intermediarios</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.12] font-serif tracking-tight max-w-4xl mx-auto">
            Destaca tu Hotel en{" "}
            <span
              style={{
                background: `linear-gradient(90deg, ${MAGENTA}, ${TURQUOISE})`,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Google
            </span>
            , lanza tu Aplicación Web Propia y recibe reservas con{" "}
            <span className="text-[#00C8D4]">0% Comisiones</span>
          </h1>

          <p className="text-slate-300 text-base sm:text-lg mt-6 max-w-3xl mx-auto leading-relaxed font-normal">
            Recupera la autonomía comercial de tu hotel, posada boutique o resort. Conecta directo con
            viajeros nacionales e internacionales por WhatsApp y motor propio, sin ceder el{" "}
            <strong className="text-white">15% a 20% por reserva</strong> a agencias intermediarias.
          </p>

          {/* Pill de coherencia exacta de precios */}
          <div className="mt-7 inline-flex flex-wrap items-center justify-center gap-2.5 px-5 py-2.5 rounded-2xl bg-white/[0.06] border border-white/15 backdrop-blur-md text-xs sm:text-sm font-bold text-white">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[#00C8D4] text-white shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
            </span>
            <span>
              Membresías Anuales desde <strong className="text-[#D4AF37]">$150/año</strong> ·{" "}
              <strong className="text-[#00C8D4]">0% Comisiones por Reserva</strong> · Trato Directo
            </span>
          </div>

          {/* Dos pilares ejecutivos coherentes con los planes anuales */}
          <div className="grid sm:grid-cols-2 gap-4 max-w-3xl mx-auto mt-9">
            <div className="rounded-3xl p-6 text-left bg-white/[0.05] border border-white/12 backdrop-blur-md hover:border-[#00C8D4]/40 transition-colors">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-md"
                  style={{ backgroundColor: TURQUOISE }}
                >
                  <Globe className="w-5 h-5 text-white" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-white/10 text-[#00C8D4] border border-[#00C8D4]/30">
                  HDV Esencial
                </span>
              </div>
              <h2 className="text-white font-serif font-bold text-lg">
                Presencia Verificada en Google
              </h2>
              <p className="text-slate-300 text-xs sm:text-sm mt-1.5 leading-relaxed">
                Ficha oficial en el directorio, mapa interactivo, galería HD y contacto directo por
                WhatsApp sin comisiones.
              </p>
              <p className="text-2xl font-extrabold text-white mt-4 tabular-nums">
                $150 <span className="text-xs font-semibold text-slate-400">/ año · 0% comisiones</span>
              </p>
            </div>

            <div className="rounded-3xl p-6 text-left bg-white/[0.07] border border-[#FF0096]/40 backdrop-blur-md shadow-[0_20px_50px_-24px_rgba(255,0,150,0.45)]">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-md"
                  style={{ backgroundColor: MAGENTA }}
                >
                  <Smartphone className="w-5 h-5 text-white" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40">
                  Cupo Fundador
                </span>
              </div>
              <h2 className="text-white font-serif font-bold text-lg">
                Aplicación Web Propia + Motor Directo
              </h2>
              <p className="text-slate-300 text-xs sm:text-sm mt-1.5 leading-relaxed">
                Tu app web independiente, panel de gestión, insignia verificada y prioridad en tu
                destino (limitado a 50 Cupos Fundadores).
              </p>
              <p className="text-2xl font-extrabold text-white mt-4 tabular-nums">
                $320 <span className="text-xs font-semibold text-slate-400">/ año · 0% comisiones</span>
              </p>
            </div>
          </div>

          {/* CTAs principales del Hero */}
          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <a
              href="#planes"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl font-black text-white text-sm shadow-xl hover:opacity-95 transition-all"
              style={{ background: `linear-gradient(135deg, ${MAGENTA} 0%, ${PURPLE} 100%)` }}
            >
              <span>Comparar Membresías Anuales</span>
              <ChevronRight className="w-4 h-4" />
            </a>

            <B2BWhatsAppLeadButton
              originClick="Membresias · Hero Asesoria Ejecutiva"
              whatsappNumber={OFFICIAL_WHATSAPP_NUMBER}
              message="Hola, quiero conocer las Membresías Anuales (Esencial $150, Pro Cupo Fundador $320 o Elite $650) con 0% comisiones de Hoteles de Venezuela para mi establecimiento."
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl font-bold text-white text-sm bg-white/[0.07] hover:bg-white/[0.12] border border-white/20 backdrop-blur-md transition-all cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-[#00C8D4]" />
              <span>Asesoría Ejecutiva · {PHONE}</span>
            </B2BWhatsAppLeadButton>
          </div>
        </div>
      </section>

      {/* ── BARRA DE AUTORIDAD Y PRUEBA SOCIAL (ANTES DE LOS PRECIOS) ────── */}
      <section className="relative z-20 -mt-8 pb-16 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto rounded-3xl p-5 sm:p-7 bg-[#1a0533]/90 border border-white/15 backdrop-blur-xl shadow-2xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {AUTHORITY_METRICS.map((metric) => {
              const Icon = metric.icon;
              return (
                <div
                  key={metric.label}
                  className="rounded-2xl p-4 bg-white/[0.04] border border-white/10 flex items-start gap-3.5 text-left"
                >
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-md"
                    style={{ backgroundColor: metric.accent }}
                  >
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-2xl font-black text-white leading-none tabular-nums">
                      {metric.value}
                    </p>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#00C8D4] mt-1.5">
                      {metric.label}
                    </p>
                    <p className="text-[11px] text-slate-300 mt-1 leading-snug">{metric.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 2. LAS 3 MEMBRESÍAS ANUALES DE ALTA GAMA ──────────────────────── */}
      <section
        id="planes"
        className="py-16 sm:py-20 px-4 sm:px-6 relative overflow-hidden"
        style={{ background: "linear-gradient(180deg, #0e011f 0%, #150429 100%)" }}
      >
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-[0.18em] bg-[#00C8D4]/15 text-[#00C8D4] border border-[#00C8D4]/30 mb-4">
              <Layers className="w-3.5 h-3.5" />
              Membresías Anuales B2B
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-white tracking-tight">
              3 Niveles Diseñados para Escalar tus Reservas Directas
            </h2>
            <p className="text-slate-300 text-sm sm:text-base mt-3 leading-relaxed">
              Inversión anual transparente, sin costos ocultos ni comisiones por noche reservada.
              Elige el nivel que acompaña la operación y ambición de tu propiedad.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch">
            {MEMBERSHIP_PLANS.map((plan) => {
              const Icon = plan.icon;
              const isRec = Boolean(plan.recommended);
              const isElite = Boolean(plan.elite);

              return (
                <div
                  key={plan.id}
                  className={`relative rounded-3xl p-7 sm:p-8 flex flex-col text-left transition-all duration-300 ${
                    isRec
                      ? "bg-[#1a0533] border-2 border-[#FF0096] shadow-[0_24px_65px_-20px_rgba(255,0,150,0.45)] lg:-translate-y-2"
                      : isElite
                        ? "bg-white/[0.06] border border-[#D4AF37]/45 backdrop-blur-xl hover:border-[#D4AF37]/75 shadow-xl"
                        : "bg-white/[0.05] border border-white/15 backdrop-blur-xl hover:border-[#00C8D4]/50 shadow-xl"
                  }`}
                >
                  {plan.badgeText && (
                    <div
                      className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest text-white whitespace-nowrap shadow-lg"
                      style={{
                        background: isRec
                          ? `linear-gradient(90deg, ${MAGENTA}, ${PURPLE})`
                          : `linear-gradient(90deg, #B8860B, ${GOLD})`,
                      }}
                    >
                      {plan.badgeText}
                    </div>
                  )}

                  {/* Cabecera del plan */}
                  <div className="flex items-start justify-between gap-3 mb-5 pt-1">
                    <div className="flex items-center gap-3.5">
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-md"
                        style={{ backgroundColor: plan.accent }}
                      >
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <p
                          className="text-[10px] font-black uppercase tracking-widest"
                          style={{ color: isRec ? TURQUOISE : isElite ? GOLD : TURQUOISE }}
                        >
                          {plan.tierLabel}
                        </p>
                        <h3 className="text-xl font-serif font-bold text-white leading-tight mt-0.5">
                          {plan.name}
                        </h3>
                      </div>
                    </div>
                  </div>

                  {/* Precio anual limpio (sin precios tachados) */}
                  <div className="pb-5 mb-5 border-b border-white/10">
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl sm:text-5xl font-black text-white tracking-tight tabular-nums">
                        {plan.price}
                      </span>
                      <span className="text-sm font-bold text-slate-300">{plan.period}</span>
                    </div>

                    {/* Sello obligatorio 0% comisiones */}
                    <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#00C8D4]/15 border border-[#00C8D4]/35 text-[#00C8D4] text-[11px] font-extrabold">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>0% Comisiones · Trato Directo con el Huésped</span>
                    </div>

                    {/* Subtítulo de Retorno de Inversión */}
                    <p className="mt-3 text-xs font-semibold text-[#D4AF37] leading-relaxed">
                      {plan.roiNote}
                    </p>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-6">
                    {plan.summary}
                  </p>

                  {/* Lista de beneficios */}
                  <ul className="space-y-3 mb-8 flex-1">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-[13px] text-white/90">
                        <span
                          className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5"
                          style={{ backgroundColor: plan.accent }}
                        >
                          <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
                        </span>
                        <span className="leading-snug">{feat}</span>
                      </li>
                    ))}
                  </ul>

                  {/* CTA */}
                  <B2BWhatsAppLeadButton
                    originClick={`Membresias Anuales · ${plan.name}`}
                    subtitle={`${plan.price} ${plan.period} · 0% Comisiones`}
                    whatsappNumber={OFFICIAL_WHATSAPP_NUMBER}
                    message={plan.whatsappMessage}
                    className="w-full py-4 px-5 rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wider text-white flex items-center justify-center gap-2 shadow-lg hover:opacity-95 transition-all cursor-pointer"
                    style={{
                      background: isRec
                        ? `linear-gradient(135deg, ${MAGENTA} 0%, ${PURPLE} 100%)`
                        : isElite
                          ? `linear-gradient(135deg, #B8860B 0%, ${GOLD} 100%)`
                          : `linear-gradient(135deg, ${TURQUOISE} 0%, ${PURPLE} 100%)`,
                    }}
                  >
                    <span>{plan.cta}</span>
                    <ChevronRight className="w-4 h-4" />
                  </B2BWhatsAppLeadButton>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 3. POTENCIADORES EXCLUSIVOS PARA MIEMBROS ACTIVOS (ADD-ONS) ──── */}
      <section
        id="potenciadores"
        className="py-16 sm:py-20 px-4 sm:px-6 border-t border-white/10"
        style={{ background: "linear-gradient(180deg, #150429 0%, #0e011f 100%)" }}
      >
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12 text-left">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.18em] bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/30 mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                Servicios Complementarios B2B
              </span>
              <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white tracking-tight">
                Potenciadores Exclusivos para Miembros Activos
              </h2>
              <p className="text-slate-300 text-sm mt-2 leading-relaxed">
                Acelera la ocupación en temporadas clave o refuerza tu autoridad digital con servicios
                de agencia y tecnología diseñados exclusivamente para propiedades afiliadas.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/[0.05] border border-white/12 text-xs font-bold text-[#00C8D4] shrink-0 self-start md:self-auto">
              <ShieldCheck className="w-4 h-4" />
              <span>Sin comisiones sobre reservas generadas</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {MEMBER_ADDONS.map((addon) => {
              const Icon = addon.icon;
              return (
                <div
                  key={addon.id}
                  className="rounded-3xl p-6 bg-white/[0.05] border border-white/12 backdrop-blur-md flex flex-col justify-between text-left hover:border-white/25 transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div
                        className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-md"
                        style={{ backgroundColor: addon.accent }}
                      >
                        <Icon className="w-5 h-5 text-white" />
                      </div>
                      <div className="text-right">
                        <span className="text-2xl font-black text-white tabular-nums block leading-none">
                          {addon.price}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-400">USD</span>
                      </div>
                    </div>

                    <h3 className="text-base font-serif font-bold text-white leading-snug">
                      {addon.name}
                    </h3>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#00C8D4] mt-1">
                      {addon.billing}
                    </p>
                    <p className="text-xs text-slate-300 mt-3 leading-relaxed">{addon.desc}</p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-white/10">
                    <B2BWhatsAppLeadButton
                      originClick={`Potenciadores Miembros · ${addon.name}`}
                      subtitle={`${addon.price} USD`}
                      whatsappNumber={OFFICIAL_WHATSAPP_NUMBER}
                      message={`Hola, soy miembro (o quiero afiliarme) en Hoteles de Venezuela y deseo solicitar el potenciador "${addon.name}" (${addon.price} USD).`}
                      className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <span>Solicitar Potenciador</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </B2BWhatsAppLeadButton>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 4. COMPARATIVO: PÁGINA WEB TRADICIONAL VS. APLICACIÓN WEB HDV ── */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 bg-slate-50 text-[#1e293b]">
        <div className="max-w-5xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.18em] bg-[#0e011f]/8 text-[#0e011f] border border-slate-200 mb-3">
              <BarChart3 className="w-3.5 h-3.5 text-[#00C8D4]" />
              Tecnología Hotelera Real
            </span>
            <h2 className="text-2xl sm:text-4xl font-serif font-bold text-[#0f172a]">
              ¿Página Web tradicional vs. Aplicación Web HDV?
            </h2>
            <p className="text-slate-600 text-sm mt-2">
              Por qué los hoteles y posadas modernos están migrando de sitios estáticos a una
              plataforma conectada con reservas directas.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {/* Opción por defecto: fondo blanco y borde gris sutil */}
            <div className="rounded-3xl bg-white border border-slate-200 p-7 sm:p-8 shadow-xs flex flex-col justify-between text-left">
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-slate-200 flex items-center justify-center shrink-0">
                    <X className="w-5 h-5 text-slate-600" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      Modelo Obsoleto
                    </p>
                    <h3 className="font-serif font-bold text-[#0f172a] text-xl">
                      Página Web Tradicional
                    </h3>
                  </div>
                </div>
                <ul className="space-y-3.5">
                  {WEB_COMPARISON.tradicional.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-slate-600">
                      <X className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-7 pt-4 border-t border-slate-100 text-xs font-semibold text-slate-500">
                Requiere pagos recurrentes de diseño, hosting externo y comisiones aparte en OTAs.
              </div>
            </div>

            {/* Opción destacada: gradiente oscuro #0e011f -> #1a0533 + etiqueta Recomendado */}
            <div
              className="relative rounded-3xl p-7 sm:p-8 text-white shadow-2xl border border-[#FF0096]/40 flex flex-col justify-between text-left"
              style={{ background: "linear-gradient(145deg, #0e011f 0%, #1a0533 100%)" }}
            >
              <div
                className="absolute -top-3.5 right-6 px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest text-white shadow-md"
                style={{ backgroundColor: MAGENTA }}
              >
                Recomendado
              </div>

              <div>
                <div className="flex items-center gap-3 mb-6">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-md"
                    style={{ backgroundColor: TURQUOISE }}
                  >
                    <Smartphone className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-[#00C8D4]">
                      Ecosistema Oficial
                    </p>
                    <h3 className="font-serif font-bold text-white text-xl">
                      Aplicación Web HDV
                    </h3>
                  </div>
                </div>
                <ul className="space-y-3.5">
                  {WEB_COMPARISON.hdv.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-white/95">
                      <Check className="w-4 h-4 text-white shrink-0 mt-0.5 stroke-[3]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 pt-4 border-t border-white/15 flex items-center justify-between gap-2 flex-wrap">
                <p className="text-sm font-black text-[#00C8D4]">
                  Incluida desde HDV Pro · $320/año
                </p>
                <span className="text-[11px] font-bold text-[#D4AF37]">
                  0% Comisiones · Mantenimiento incluido
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECCIÓN: ¿TU HOTEL O POSADA YA ESTÁ EN LA PLATAFORMA? ─────────── */}
      <section
        className="py-16 sm:py-20 px-4 sm:px-6 border-t border-white/10"
        style={{ background: "linear-gradient(135deg, #0e011f 0%, #1a0533 100%)" }}
      >
        <div className="max-w-5xl mx-auto">
          <div className="rounded-3xl p-7 sm:p-10 bg-white/[0.06] border border-white/15 backdrop-blur-xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center text-left">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00C8D4]/15 border border-[#00C8D4]/30 text-[#00C8D4] text-[10px] font-black uppercase tracking-widest">
                <Search className="w-3.5 h-3.5" />
                <span>Reclamo de Fichas Pre-Registradas</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white leading-tight">
                ¿Tu hotel o posada ya está en la plataforma?
              </h2>
              <p className="text-slate-300 text-sm leading-relaxed">
                Si tu establecimiento ya cuenta con una ficha pre-registrada en{" "}
                <strong className="text-white">Hoteles de Venezuela</strong>, puedes validar tu
                titularidad en minutos para actualizar tarifas, fotografías, enlaces de WhatsApp
                directo y activar tu Cupo Fundador con <strong className="text-[#00C8D4]">0% comisiones</strong>.
              </p>
              <div className="flex flex-wrap gap-3 pt-1 text-xs text-slate-300 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#00C8D4]" /> Verificación de titularidad
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-[#D4AF37]" /> Sello Verificado HDV
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#FF0096]" /> Control total del panel
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-3">
              <Link
                href="/pre-registro"
                onClick={() => trackB2BNavigationClick("Membresias · Reclamar o Pre-Registrar Ficha")}
                className="w-full py-3.5 px-6 rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wider text-white flex items-center justify-center gap-2 shadow-lg hover:opacity-95 transition-all text-center"
                style={{ background: `linear-gradient(135deg, ${TURQUOISE} 0%, ${PURPLE} 100%)` }}
              >
                <span>Reclamar o Pre-Registrar Ficha</span>
                <ChevronRight className="w-4 h-4" />
              </Link>

              <Link
                href="/mis-negocios"
                onClick={() => trackB2BNavigationClick("Membresias · Acceder Panel Propietario")}
                className="w-full py-3.5 px-6 rounded-2xl font-bold text-xs sm:text-sm text-white bg-white/10 hover:bg-white/15 border border-white/15 flex items-center justify-center gap-2 transition-all text-center"
              >
                <span>Acceder a mi Panel de Propietario</span>
              </Link>
            </div>
          </div>

          {/* ── MÉTODOS DE PAGO INTERNACIONALES Y NACIONALES ────────────── */}
          <div className="mt-10 rounded-3xl p-7 sm:p-9 bg-white/[0.04] border border-white/12 backdrop-blur-md">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/10 text-left">
              <div className="flex items-center gap-3.5">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-md"
                  style={{ backgroundColor: TURQUOISE }}
                >
                  <CreditCard className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-serif font-bold text-white">
                    Métodos de Pago Internacionales y Nacionales
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                    Facilidades de pago corporativo en divisas o bolívares con verificación inmediata.
                  </p>
                </div>
              </div>

              <Link
                href="/reportar-pago"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider text-white shadow-md hover:opacity-95 transition-all shrink-0"
                style={{ background: `linear-gradient(135deg, ${TURQUOISE} 0%, ${PURPLE} 100%)` }}
              >
                <span>Reportar Pago Realizado</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 text-left">
              {PAYMENT_METHODS.map((pm) => (
                <div
                  key={pm.name}
                  className="rounded-2xl p-3.5 bg-white/[0.05] border border-white/10"
                >
                  <p className="text-xs font-extrabold text-white">{pm.name}</p>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">{pm.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── CIERRE DE CONVERSIÓN B2B (BOTTOM CTA OFICIAL HDV) ─────────────── */}
      <section className="py-16 px-4 sm:px-6 bg-[#0e011f]">
        <div className="max-w-5xl mx-auto">
          <div
            className="rounded-3xl p-8 sm:p-12 text-center shadow-2xl relative overflow-hidden"
            style={{ background: `linear-gradient(135deg, ${MAGENTA} 0%, ${PURPLE} 100%)` }}
          >
            <div className="relative z-10 max-w-2xl mx-auto">
              <div className="w-14 h-14 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center mx-auto mb-5">
                <Crown className="w-7 h-7 text-white" />
              </div>

              <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white leading-tight">
                Asegura tu posición en la red hotelera líder de Venezuela
              </h2>
              <p className="text-white/90 text-sm sm:text-base mt-3 mb-8 leading-relaxed">
                Conversa directamente con nuestro equipo comercial para activar tu membresía anual
                (Esencial $150, Pro Cupo Fundador $320 o Elite $650) y empezar a recibir reservas
                directas con <strong>0% comisiones</strong>.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
                <B2BWhatsAppLeadButton
                  originClick="Membresias · Cierre WhatsApp Comercial"
                  whatsappNumber={OFFICIAL_WHATSAPP_NUMBER}
                  message="Hola, deseo hablar con el equipo comercial de Hoteles de Venezuela para activar mi Membresía Anual (0% comisiones) y asegurar mi cupo."
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-9 py-4 bg-white rounded-2xl font-black text-sm shadow-xl hover:bg-slate-50 transition-all cursor-pointer"
                  style={{ color: MAGENTA }}
                >
                  <MessageCircle className="w-5 h-5" style={{ color: MAGENTA }} />
                  <span>Hablar por WhatsApp Comercial</span>
                </B2BWhatsAppLeadButton>

                <span className="text-xs font-bold text-white/90">
                  Atención directa B2B · {PHONE}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
