import { useMemo, useState } from "react";
import { Link } from "wouter";
import {
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  Calculator,
  Camera,
  Check,
  ChevronRight,
  CreditCard,
  Crown,
  Globe,
  HelpCircle,
  Layers,
  Loader2,
  MapPin,
  Megaphone,
  MessageCircle,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Tag,
  Ticket,
  TrendingUp,
  Users,
  X,
} from "lucide-react";

import { OFFICIAL_WHATSAPP_DISPLAY, OFFICIAL_WHATSAPP_NUMBER } from "@/config/whatsapp";
import {
  MEMBERSHIP_PLANS_CATALOG,
  getPlanPriceForCycle,
  type MembershipBillingCycle,
  type MembershipPlanCatalogItem,
} from "@/config/membershipPlans";
import {
  B2BWhatsAppLeadButton,
  trackB2BNavigationClick,
} from "@/components/layout/B2BWhatsAppLeadButton";
import { SeoHead } from "@/components/seo/SeoHead";
import { supabase } from "@/lib/supabase";

const PHONE = OFFICIAL_WHATSAPP_DISPLAY;
const PLAYFAIR_FONT = { fontFamily: "'Playfair Display', Georgia, serif" };
const LOBBY_BANNER_IMAGE = "/images/membresias-lobby-banner.jpg";

const PLAN_ICON_MAP = {
  globe: Globe,
  building: Building2,
  smartphone: Smartphone,
  crown: Crown,
} as const;

const AUTHORITY_METRICS = [
  {
    value: "+16,000",
    label: "Visitantes orgánicos",
    detail: "Tráfico real cualificado buscando hospedaje en Venezuela",
    icon: Users,
    iconBg: "#00C8D4",
  },
  {
    value: "0%",
    label: "Comisiones por reserva",
    detail: "Conservas el 100% de cada reserva directa por WhatsApp o web",
    icon: ShieldCheck,
    iconBg: "#10B981",
  },
  {
    value: "100/100",
    label: "Rendimiento técnico SEO",
    detail: "Infraestructura Edge optimizada para posicionar en Google",
    icon: TrendingUp,
    iconBg: "#9B00CC",
  },
  {
    value: "50 Cupos",
    label: "Programa Fundadores",
    detail: "Tarifa fundacional y prioridad estratégica garantizada",
    icon: Crown,
    iconBg: "#FF0096",
  },
];

const MEMBER_ADDONS = [
  {
    id: "addon-audiovisual",
    icon: Camera,
    iconBg: "#00C8D4",
    name: "Producción Audiovisual y Fotografía HD",
    price: "$240",
    billing: "sesión profesional de instalaciones",
    desc: "Fotografía arquitectónica, habitaciones, gastronomía y cápsulas verticales optimizadas para tu Aplicación Web HDV y ficha oficial.",
  },
  {
    id: "addon-meta-ads",
    icon: Megaphone,
    iconBg: "#FF0096",
    name: "Campaña Extra y Configuración Meta Ads",
    price: "$190",
    billing: "estrategia + configuración + difusión HDV",
    desc: "Diseño creativo, segmentación de viajeros y difusión en canales HDV. El presupuesto de pauta pagada en Meta Ads corre directamente por cuenta del establecimiento.",
  },
  {
    id: "addon-reportaje-seo",
    icon: BookOpen,
    iconBg: "#9B00CC",
    name: "Reportaje Editorial SEO Adicional",
    price: "$140",
    billing: "publicación permanente en blog HDV",
    desc: "Guía periodística de destino enfocada en búsquedas orgánicas de Google con enlaces directos hacia tu ficha y botón de WhatsApp.",
  },
  {
    id: "addon-destacado-home",
    icon: Star,
    iconBg: "#0e011f",
    name: "Destacado Extra en Portada (Home)",
    price: "$110",
    billing: "ciclo prioritario de 30 días",
    desc: "Presencia estelar en los primeros puestos del Home durante feriados, temporada alta, carnavales, Semana Santa o vacaciones.",
  },
];

const WEB_COMPARISON = {
  tradicional: [
    "Página estática costosa y lenta de actualizar",
    "Sin calendario ni motor de reservas directas",
    "Sin panel de inventario de habitaciones ni tarifas",
    "Dependencia de terceros y pagos por cada cambio",
    "Sin tráfico orgánico ni red turística nacional",
    "Sin CRM WhatsApp ni analíticas de intención de viaje",
  ],
  hdv: [
    "Actualización inmediata desde tu Dashboard Ejecutivo",
    "Reservas directas por WhatsApp con 0% comisiones",
    "Control integrado de unidades, agenda, tarifas y finanzas",
    "Infraestructura Cloudflare Edge con SSL y soporte incluido",
    "Respaldada por la autoridad SEO de Hoteles de Venezuela",
    "Radar de Rendimiento, CRM Leads WhatsApp y analíticas reales",
  ],
};

const EXECUTIVE_FAQS = [
  {
    question: "¿Realmente cobran 0% de comisiones por cada reserva?",
    answer:
      "Sí. Nunca cobramos porcentaje ni cargo por noche reservada. El viajero contacta directo con tu recepción por WhatsApp o desde tu Aplicación Web Propia y el 100% del pago ingresa directo a tu establecimiento.",
  },
  {
    question: "¿En qué consiste el plan HDV Hoteles 3 y 4★ ($1 diario)?",
    answer:
      "Es un espacio publicitario económico y de presencia directa pensado especialmente para hoteles 3 y 4 estrellas ($365/año, equivalente a $1 diario, o $35/mes). Incluye ficha verificada, mapa interactivo, galería HD, atributos clave, botón directo a WhatsApp con 0% comisiones, visibilidad en la categoría Hoteles 3 y 4★ y panel base de seguimiento de leads/CRM WhatsApp.",
  },
  {
    question: "¿Cómo funciona la campaña y configuración de Meta Ads en el Plan Elite o Potenciadores?",
    answer:
      "Nuestro equipo realiza la estrategia, el despliegue en canales oficiales de Hoteles de Venezuela y la configuración técnica de tu campaña en Meta Ads. El presupuesto de pauta pagada a Meta (Instagram/Facebook) lo invierte directamente el establecimiento desde su propia cuenta publicitaria, con total transparencia y sin sobreprecios ocultos.",
  },
  {
    question: "¿Puedo elegir Pago Mensual o Pago Anual y aplicar códigos de Club y Cupones?",
    answer:
      "Sí. Puedes activar cualquiera de los 4 planes en modalidad Mensual o Anual (ahorrando entre $48 y $158 al año en pago anual). Si cuentas con un código de Club y Cupones o invitación de Fundador, valídalo en esta página y se vinculará automáticamente a tu solicitud por WhatsApp.",
  },
  {
    question: "¿Qué métodos de pago aceptan y cuánto tarda la activación?",
    answer:
      "Aceptamos Zelle, tarjeta internacional (VISA/Mastercard), PayPal, Binance USDT, Bizum y Pago Móvil/Transferencia en bolívares a tasa oficial BCV. Una vez validado el pago, tu ficha y panel quedan operativos en menos de 24 a 48 horas hábiles.",
  },
];

const PAYMENT_METHODS = [
  { name: "Zelle (USA)", detail: "Acreditación inmediata en USD" },
  { name: "Tarjeta Internacional", detail: "VISA y Mastercard" },
  { name: "PayPal (USD)", detail: "Pagos corporativos internacionales" },
  { name: "Binance USDT", detail: "Transferencia sin fricción" },
  { name: "Bizum (España)", detail: "Propietarios y grupos en Europa" },
  { name: "Pago Móvil / Transferencia", detail: "Bolívares (VES) tasa oficial BCV" },
];

interface AppliedCouponState {
  code: string;
  discountPercent: number;
  discountAmountUsd?: number;
  label: string;
  source: "supabase" | "club_local" | "programa_fundadores";
}

function formatUsd(amount: number): string {
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

export function Membresias() {
  // Selector de modalidad: Pago Anual por defecto vs. Pago Mensual
  const [billingCycle, setBillingCycle] = useState<MembershipBillingCycle>("annual");

  // Calculadora interactiva de ROI (0% HDV vs 18% intermediarios OTA)
  const [avgStayUsd, setAvgStayUsd] = useState<number>(220);
  const [monthlyBookings, setMonthlyBookings] = useState<number>(6);
  const otaCommissionRate = 0.18;

  const roiMetrics = useMemo(() => {
    const annualGrossRevenue = avgStayUsd * monthlyBookings * 12;
    const annualOtaFeesLost = annualGrossRevenue * otaCommissionRate;
    const hdvProCost = 390;
    const annualNetSavingsVsPro = Math.max(0, annualOtaFeesLost - hdvProCost);
    const bookingsToPayPro = Math.max(1, Math.ceil(hdvProCost / Math.max(1, avgStayUsd)));
    const bookingsToPayDaily = Math.max(1, Math.ceil(365 / Math.max(1, avgStayUsd)));
    const bookingsToPayEsencial = Math.max(1, Math.ceil(180 / Math.max(1, avgStayUsd)));
    return {
      annualGrossRevenue,
      annualOtaFeesLost,
      annualNetSavingsVsPro,
      bookingsToPayPro,
      bookingsToPayDaily,
      bookingsToPayEsencial,
    };
  }, [avgStayUsd, monthlyBookings]);

  // Estado de integración con Club y Cupones
  const [couponInput, setCouponInput] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCouponState | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<string>("hdv-pro-fundador");

  const billingPeriodLabel = billingCycle === "annual" ? "/ año" : "/ mes";
  const billingCycleText = billingCycle === "annual" ? "Pago Anual" : "Pago Mensual";

  const getDiscountedPrice = (basePrice: number): number => {
    if (!appliedCoupon) return basePrice;
    if (appliedCoupon.discountAmountUsd && appliedCoupon.discountAmountUsd > 0) {
      return Math.max(0, basePrice - appliedCoupon.discountAmountUsd);
    }
    if (appliedCoupon.discountPercent > 0) {
      return Math.max(0, Math.round(basePrice * (1 - appliedCoupon.discountPercent / 100)));
    }
    return basePrice;
  };

  const buildPlanWhatsAppMessage = (plan: MembershipPlanCatalogItem): string => {
    const basePrice = getPlanPriceForCycle(plan, billingCycle);
    const finalPrice = getDiscountedPrice(basePrice);
    const cycleSuffix = billingCycle === "annual" ? "año" : "mes";
    const dailyTag =
      plan.dailyPlan && billingCycle === "annual" ? " ($1 diario)" : "";
    const couponSuffix = appliedCoupon
      ? ` Tengo el código de Club y Cupones "${appliedCoupon.code}" (${appliedCoupon.label}, estimado con beneficio: $${finalPrice}/${cycleSuffix}).`
      : "";
    const metaNote = plan.elite
      ? " Entiendo que la configuración de Meta Ads está incluida y el presupuesto de pauta pagada corre directo por cuenta del establecimiento."
      : "";
    return `Hola, quiero activar la membresía ${plan.name} en modalidad ${billingCycleText} ($${basePrice}/${cycleSuffix}${dailyTag} · 0% comisiones por reserva) en Hoteles de Venezuela.${couponSuffix}${metaNote}`;
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = couponInput.trim().toUpperCase().replace(/\s+/g, "");
    if (!normalized) {
      setCouponError("Ingresa un código de Club y Cupones para validarlo.");
      return;
    }

    setCouponLoading(true);
    setCouponError(null);

    try {
      const now = Date.now();

      // 1. Validar contra tabla `discount_codes` en Supabase
      const { data: dbDiscountCodes } = await supabase
        .from("discount_codes")
        .select("*")
        .ilike("code", normalized)
        .limit(5);

      const matchedDiscount = (dbDiscountCodes || []).find((row: any) => {
        const active = row.is_active !== false && row.active !== false;
        const notExpired = !row.expires_at || new Date(row.expires_at).getTime() > now;
        const withinUses =
          !row.max_uses || Number(row.current_uses || row.uses_count || 0) < Number(row.max_uses);
        return active && notExpired && withinUses;
      });

      if (matchedDiscount) {
        const pct = Number(matchedDiscount.discount_percent || matchedDiscount.percent || 0);
        const fixed = Number(matchedDiscount.discount_amount || matchedDiscount.amount || 0);
        setAppliedCoupon({
          code: normalized,
          discountPercent: pct > 0 ? Math.min(pct, 50) : 0,
          discountAmountUsd: pct > 0 ? undefined : fixed > 0 ? fixed : undefined,
          label:
            pct > 0
              ? `${pct}% de beneficio promocional`
              : fixed > 0
                ? `$${fixed} USD de beneficio promocional`
                : "Beneficio Club y Cupones verificado",
          source: "supabase",
        });
        setCouponInput(normalized);
        return;
      }

      // 2. Validar contra tabla `last_minute_coupons` (módulo Admin Club & Cupones)
      const { data: dbClubCoupons } = await supabase
        .from("last_minute_coupons")
        .select("*")
        .ilike("code", normalized)
        .eq("is_active", true)
        .limit(5);

      const matchedClub = (dbClubCoupons || []).find((row: any) => {
        const notExpired = !row.expires_at || new Date(row.expires_at).getTime() > now;
        const withinUses =
          !row.max_uses || Number(row.current_uses || 0) < Number(row.max_uses);
        return notExpired && withinUses;
      });

      if (matchedClub) {
        const pct = Math.min(Number(matchedClub.discount_percent || 10), 50);
        setAppliedCoupon({
          code: normalized,
          discountPercent: pct,
          label: `${pct}% de beneficio Club y Cupones`,
          source: "supabase",
        });
        setCouponInput(normalized);
        return;
      }

      // 3. Validar códigos creados en almacenamiento local de Admin (`hdv_mock_discount_codes`)
      try {
        const localRaw = localStorage.getItem("hdv_mock_discount_codes");
        const localList = JSON.parse(localRaw || "[]");
        if (Array.isArray(localList)) {
          const localMatch = localList.find(
            (c: any) =>
              String(c?.code || "").toUpperCase().trim() === normalized && c?.is_active !== false
          );
          if (localMatch) {
            const pct = Math.min(Number(localMatch.discount_percent || localMatch.percent || 10), 50);
            setAppliedCoupon({
              code: normalized,
              discountPercent: pct,
              label: `${pct}% de beneficio Club y Cupones`,
              source: "club_local",
            });
            setCouponInput(normalized);
            return;
          }
        }
      } catch {
        // Ignorar error de lectura localStorage
      }

      // 4. Códigos oficiales del Programa 50 Cupos Fundadores / Club HDV
      const officialClubCodes: Record<string, { discountPercent: number; label: string }> = {
        FUNDADOR50: {
          discountPercent: 10,
          label: "10% beneficio Alianza 50 Cupos Fundadores",
        },
        CLUBHDV: {
          discountPercent: 10,
          label: "10% beneficio Club y Cupones HDV",
        },
        ALIANZAHDV: {
          discountPercent: 15,
          label: "15% beneficio Alianza Comercial HDV",
        },
      };

      if (officialClubCodes[normalized]) {
        setAppliedCoupon({
          code: normalized,
          discountPercent: officialClubCodes[normalized].discountPercent,
          label: officialClubCodes[normalized].label,
          source: "programa_fundadores",
        });
        setCouponInput(normalized);
        return;
      }

      setAppliedCoupon(null);
      setCouponError(
        `El código "${normalized}" no está activo o venció. Verifica con tu asesor comercial de Hoteles de Venezuela.`
      );
    } catch {
      setAppliedCoupon(null);
      setCouponError(
        "No se pudo validar el código en este momento. Intenta de nuevo o compártelo por WhatsApp."
      );
    } finally {
      setCouponLoading(false);
    }
  };

  const activeSelectedPlan =
    MEMBERSHIP_PLANS_CATALOG.find((p) => p.id === selectedPlanId) || MEMBERSHIP_PLANS_CATALOG[2];
  const activeSelectedBasePrice = getPlanPriceForCycle(activeSelectedPlan, billingCycle);
  const activeSelectedFinalPrice = getDiscountedPrice(activeSelectedBasePrice);

  return (
    <div className="min-h-screen bg-white text-[#1e293b] font-sans pb-24 md:pb-12">
      <SeoHead
        title="Membresías para Hoteles y Posadas | 0% Comisiones | Hoteles de Venezuela"
        description="Captura reservas directas por WhatsApp con 0% comisiones, Plan $1 Diario para Hoteles 3 y 4 estrellas, Aplicación Web Propia y posicionamiento en Google. Planes Mensuales y Anuales."
        canonicalUrl="https://hotelesdevenezuela.com/membresias"
      />

      {/* ── 1. BANNER FULL-BLEED ESTILO /alianzas-para-agencias (LOBBY MODERNO DE HOTEL) ── */}
      <section className="w-full relative h-[440px] sm:h-[500px] lg:h-[540px] overflow-hidden">
        <img
          src={LOBBY_BANNER_IMAGE}
          alt="Lobby moderno de hotel asociado a Hoteles de Venezuela"
          className="w-full h-full object-cover scale-[1.08]"
          loading="eager"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1600&q=80";
          }}
        />

        {/* Scrim corporativo sutil para contraste tipográfico impecable (sin negro puro) */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(180deg, rgba(14,1,31,0.72) 0%, rgba(26,5,51,0.52) 55%, rgba(255,255,255,0.08) 100%)",
          }}
        />

        {/* Degradado blanco inferior continuo para fundirse con el cuerpo de la página */}
        <div className="absolute inset-x-0 bottom-0 h-36 sm:h-44 bg-gradient-to-t from-white via-white/70 to-transparent pointer-events-none" />

        {/* Contenido centrado vertical y horizontalmente */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 sm:px-6 pb-8">
          <p className="text-white/95 text-[10px] sm:text-xs font-extrabold tracking-[0.28em] uppercase mb-3 drop-shadow-md">
            PLATAFORMA HOTELERA · 0% COMISIONES POR RESERVA
          </p>

          <h1
            className="text-3xl sm:text-5xl lg:text-[54px] font-bold text-white leading-[1.12] tracking-tight max-w-4xl drop-shadow-xl"
            style={PLAYFAIR_FONT}
          >
            Membresías para Hoteles y Posadas con Trato Directo por WhatsApp
          </h1>

          <p className="text-white/95 text-sm sm:text-base lg:text-lg mt-4 max-w-2xl leading-relaxed font-medium drop-shadow-md">
            Planes <strong className="text-white">Mensuales o Anuales</strong> desde{" "}
            <strong className="text-white">$180/año</strong> · Nuevo espacio publicitario{" "}
            <strong className="text-[#7ef7ff]">$1 Diario Hoteles 3 y 4★</strong> ·{" "}
            <strong className="text-white">50 Cupos Fundadores</strong>
          </p>

          <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3 w-full max-w-xl">
            <a
              href="#planes"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl font-extrabold text-xs sm:text-sm text-white shadow-xl hover:opacity-95 transition-all"
              style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
            >
              <span>Ver Planes Mensuales y Anuales</span>
              <ChevronRight className="w-4 h-4 text-white" />
            </a>

            <B2BWhatsAppLeadButton
              originClick="Membresias · Hero Asesoria Comercial"
              whatsappNumber={OFFICIAL_WHATSAPP_NUMBER}
              message={`Hola, quiero conocer los planes de Membresía (${billingCycleText}: Esencial, Hoteles 3 y 4★ $1 Diario, Pro Cupo Fundador o Elite · 0% comisiones) de Hoteles de Venezuela para mi establecimiento.`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl font-extrabold text-xs sm:text-sm bg-white hover:bg-slate-50 text-[#0f172a] shadow-lg transition-all cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-[#FF0096]" />
              <span>Asesoría Comercial · {PHONE}</span>
            </B2BWhatsAppLeadButton>
          </div>
        </div>
      </section>

      {/* ── NAVEGACIÓN DE RETORNO + BARRA DE AUTORIDAD Y MÉTRICAS REALES ── */}
      <section className="relative z-20 -mt-10 sm:-mt-12 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xl shadow-slate-200/50 p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-5 mb-5 border-b border-slate-100">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-500 hover:text-[#FF0096] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>INICIO</span>
              </Link>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-600">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#00C8D4]/10 text-[#00868f] border border-[#00C8D4]/25">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00C8D4]" />
                  0% Comisiones por Reserva
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF0096]/10 text-[#c40072] border border-[#FF0096]/20">
                  <Crown className="w-3.5 h-3.5 text-[#FF0096]" />
                  50 Cupos Fundadores
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {AUTHORITY_METRICS.map((metric) => {
                const Icon = metric.icon;
                return (
                  <div
                    key={metric.label}
                    className="rounded-2xl p-4 bg-[#F8FAFC] border border-slate-200/80 flex items-start gap-3.5 text-left"
                  >
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-sm"
                      style={{ backgroundColor: metric.iconBg }}
                    >
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-2xl font-black text-[#0f172a] leading-none tabular-nums">
                        {metric.value}
                      </p>
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mt-1.5">
                        {metric.label}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                        {metric.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. SELECTOR MENSUAL / ANUAL + GRILLA EQUILIBRADA DE 4 PLANES ── */}
      <section id="planes" className="py-14 sm:py-20 px-4 sm:px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-[#00C8D4]/10 text-[#008b94] border border-[#00C8D4]/25 mb-3">
              <Layers className="w-3.5 h-3.5 text-[#00C8D4]" />
              <span>Planes Oficiales · Trato Directo Sin Intermediarios</span>
            </span>

            <h2
              className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#0f172a] tracking-tight leading-tight"
              style={PLAYFAIR_FONT}
            >
              Elige la Membresía Ideal para tu Hotel o Posada
            </h2>

            <p className="text-slate-600 text-sm sm:text-base mt-3 leading-relaxed">
              Conserva el <strong className="text-[#0f172a]">100% de cada reserva directa</strong>{" "}
              por WhatsApp. Activa en modalidad <strong className="text-[#0f172a]">Mensual</strong>{" "}
              o ahorra hasta <strong className="text-[#FF0096]">$158/año</strong> con{" "}
              <strong className="text-[#0f172a]">Pago Anual</strong>.
            </p>

            {/* Toggle claro Pago Mensual vs. Pago Anual (iniciando en Pago Anual) */}
            <div className="mt-7 inline-flex flex-col sm:flex-row items-center gap-3">
              <div
                role="tablist"
                aria-label="Modalidad de pago de membresías"
                className="inline-flex items-center p-1.5 rounded-2xl bg-slate-100 border border-slate-200 shadow-inner"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={billingCycle === "monthly"}
                  onClick={() => setBillingCycle("monthly")}
                  className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                    billingCycle === "monthly"
                      ? "bg-white text-[#0f172a] shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Pago Mensual
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={billingCycle === "annual"}
                  onClick={() => setBillingCycle("annual")}
                  className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer inline-flex items-center gap-2 ${
                    billingCycle === "annual"
                      ? "text-white shadow-md"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                  style={
                    billingCycle === "annual"
                      ? { background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }
                      : undefined
                  }
                >
                  <span>Pago Anual</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide ${
                      billingCycle === "annual"
                        ? "bg-white text-[#FF0096]"
                        : "bg-[#FF0096]/10 text-[#FF0096]"
                    }`}
                  >
                    Ahorra hasta $158
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Grilla de 4 planes ordenados y equilibrados en escritorio y móvil */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 items-stretch pt-3">
            {MEMBERSHIP_PLANS_CATALOG.map((plan) => {
              const Icon = PLAN_ICON_MAP[plan.iconKey];
              const isRec = Boolean(plan.recommended);
              const isDaily = Boolean(plan.dailyPlan);
              const isElite = Boolean(plan.elite);

              const basePrice = getPlanPriceForCycle(plan, billingCycle);
              const finalPrice = getDiscountedPrice(basePrice);
              const hasAppliedBenefit = Boolean(appliedCoupon && finalPrice < basePrice);

              return (
                <article
                  key={plan.id}
                  onMouseEnter={() => setSelectedPlanId(plan.id)}
                  onClick={() => setSelectedPlanId(plan.id)}
                  className={`relative rounded-3xl p-6 sm:p-7 flex flex-col text-left transition-all duration-300 ${
                    isRec
                      ? "text-white shadow-2xl shadow-[#0e011f]/25 xl:-translate-y-2 border-2 border-[#FF0096]"
                      : isDaily
                        ? "bg-white text-[#1e293b] border-2 border-[#00C8D4] shadow-lg shadow-[#00C8D4]/10 hover:shadow-xl"
                        : isElite
                          ? "bg-white text-[#1e293b] border border-[#9B00CC]/35 shadow-md hover:shadow-xl"
                          : "bg-white text-[#1e293b] border border-slate-200 shadow-sm hover:shadow-lg"
                  }`}
                  style={
                    isRec
                      ? { background: "linear-gradient(155deg, #0e011f 0%, #1a0533 100%)" }
                      : undefined
                  }
                >
                  {plan.badgeText && (
                    <div
                      className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider text-white whitespace-nowrap shadow-md"
                      style={{
                        background: isRec
                          ? "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)"
                          : isDaily
                            ? "#00C8D4"
                            : "#9B00CC",
                      }}
                    >
                      {plan.badgeText}
                    </div>
                  )}

                  {/* Cabecera del plan */}
                  <div className="flex items-start gap-3 mb-5 pt-1">
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-sm"
                      style={{
                        backgroundColor: isRec
                          ? "#FF0096"
                          : isDaily
                            ? "#00C8D4"
                            : isElite
                              ? "#9B00CC"
                              : "#00C8D4",
                      }}
                    >
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-[10px] font-extrabold uppercase tracking-wider ${
                          isRec
                            ? "text-[#00C8D4]"
                            : isDaily
                              ? "text-[#009aa4]"
                              : isElite
                                ? "text-[#9B00CC]"
                                : "text-slate-500"
                        }`}
                      >
                        {plan.tierLabel}
                      </p>
                      <h3
                        className={`text-lg sm:text-xl font-bold leading-tight mt-0.5 ${
                          isRec ? "text-white" : "text-[#0f172a]"
                        }`}
                        style={PLAYFAIR_FONT}
                      >
                        {plan.name}
                      </h3>
                    </div>
                  </div>

                  {/* Precio dinámico según Pago Mensual / Pago Anual */}
                  <div
                    className={`pb-5 mb-5 border-b ${
                      isRec ? "border-white/15" : "border-slate-100"
                    }`}
                  >
                    <div className="flex items-baseline gap-1.5">
                      <span
                        className={`text-4xl font-black tracking-tight tabular-nums ${
                          isRec ? "text-white" : "text-[#0f172a]"
                        }`}
                      >
                        ${basePrice}
                      </span>
                      <span
                        className={`text-xs font-bold ${
                          isRec ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        USD {billingPeriodLabel}
                      </span>
                    </div>

                    {billingCycle === "annual" ? (
                      <div className="mt-2 space-y-1">
                        <p
                          className={`text-xs font-bold tabular-nums ${
                            isRec ? "text-[#7ef7ff]" : "text-slate-600"
                          }`}
                        >
                          {plan.annualMonthlyEquivalent}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                            isRec
                              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                              : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          }`}
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                          Ahorras ${plan.annualSavingsUsd}/año vs. pago mensual
                        </span>
                      </div>
                    ) : (
                      <div className="mt-2 space-y-1">
                        <p
                          className={`text-xs font-semibold tabular-nums ${
                            isRec ? "text-slate-300" : "text-slate-500"
                          }`}
                        >
                          Facturación mensual flexible · Sin permanencia
                        </p>
                        <p
                          className={`text-[11px] font-bold ${
                            isRec ? "text-[#7ef7ff]" : "text-[#009aa4]"
                          }`}
                        >
                          En pago anual: ${plan.annualPriceUsd}/año (ahorras ${plan.annualSavingsUsd})
                        </p>
                      </div>
                    )}

                    {hasAppliedBenefit && appliedCoupon && (
                      <div
                        className={`mt-3 px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs ${
                          isRec
                            ? "bg-white/10 border border-white/20 text-white"
                            : "bg-pink-50 border border-[#FF0096]/25 text-[#0f172a]"
                        }`}
                      >
                        <span className="font-bold inline-flex items-center gap-1.5 truncate">
                          <Ticket
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isRec ? "text-[#FF0096]" : "text-[#FF0096]"
                            }`}
                          />
                          Cupón {appliedCoupon.code}:
                        </span>
                        <span className="font-black tabular-nums shrink-0">
                          ${finalPrice} {billingPeriodLabel}
                        </span>
                      </div>
                    )}

                    {/* Sello 0% comisiones */}
                    <div
                      className={`mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wide ${
                        isRec
                          ? "bg-white/10 text-white border border-white/15"
                          : "bg-slate-50 text-[#1e293b] border border-slate-200"
                      }`}
                    >
                      <ShieldCheck
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isRec ? "text-[#00C8D4]" : "text-emerald-600"
                        }`}
                      />
                      <span>0% Comisiones · Trato Directo</span>
                    </div>

                    <p
                      className={`mt-3 text-xs leading-relaxed font-medium ${
                        isRec ? "text-slate-200" : "text-slate-600"
                      }`}
                    >
                      {plan.roiNote}
                    </p>
                  </div>

                  {/* Resumen corto */}
                  <p
                    className={`text-xs leading-relaxed mb-5 ${
                      isRec ? "text-slate-200" : "text-slate-600"
                    }`}
                  >
                    {plan.summary}
                  </p>

                  {/* Lista de características */}
                  <ul className="space-y-2.5 mb-7 flex-1">
                    {plan.features.map((feat, idx) => (
                      <li
                        key={idx}
                        className={`flex items-start gap-2.5 text-xs leading-snug ${
                          isRec ? "text-white/95" : "text-slate-700"
                        }`}
                      >
                        <span
                          className="w-4.5 h-4.5 rounded-md flex items-center justify-center shrink-0 mt-0.5"
                          style={{
                            backgroundColor: isRec
                              ? "#00C8D4"
                              : isDaily
                                ? "#00C8D4"
                                : isElite
                                  ? "#9B00CC"
                                  : "#10B981",
                          }}
                        >
                          <Check className="w-3 h-3 text-white stroke-[3]" />
                        </span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Botón CTA WhatsApp con modalidad y precio seleccionados */}
                  <B2BWhatsAppLeadButton
                    originClick={`Membresias · ${plan.name} · ${billingCycleText}${
                      appliedCoupon ? ` · Cupón ${appliedCoupon.code}` : ""
                    }`}
                    subtitle={`${billingCycleText} · $${finalPrice} ${billingPeriodLabel} · 0% Comisiones`}
                    whatsappNumber={OFFICIAL_WHATSAPP_NUMBER}
                    message={buildPlanWhatsAppMessage(plan)}
                    className={`w-full py-3.5 px-4 rounded-2xl font-extrabold text-xs uppercase tracking-wider text-white flex items-center justify-center gap-2 shadow-md hover:opacity-95 transition-all cursor-pointer`}
                    style={{
                      background: isRec
                        ? "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)"
                        : isDaily
                          ? "#00C8D4"
                          : isElite
                            ? "#9B00CC"
                            : "#0e011f",
                    }}
                  >
                    <span>{plan.cta}</span>
                    <ChevronRight className="w-4 h-4 text-white shrink-0" />
                  </B2BWhatsAppLeadButton>
                </article>
              );
            })}
          </div>

          {/* ── CONEXIÓN LIMPIA CON CLUB Y CUPONES ── */}
          <div
            id="cupones"
            className="mt-10 rounded-3xl bg-[#F8FAFC] border border-slate-200 shadow-sm p-6 sm:p-8"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center text-left">
              <div className="lg:col-span-6 flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#FF0096] flex items-center justify-center shrink-0 shadow-md">
                  <Ticket className="w-6 h-6 text-white" />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#FF0096]">
                    <Tag className="w-3 h-3" />
                    Club y Cupones · Beneficio Promocional / Cupos Fundadores
                  </span>
                  <h3
                    className="text-lg sm:text-xl font-bold text-[#0f172a] mt-1"
                    style={PLAYFAIR_FONT}
                  >
                    ¿Cuentas con un Código de Cupón o Invitación de Fundador?
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    Valida aquí tu código del módulo{" "}
                    <strong className="text-[#0f172a]">Club y Cupones</strong> para calcular tu
                    beneficio en modalidad Mensual o Anual y adjuntarlo automáticamente al activar
                    tu plan.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-6">
                {appliedCoupon ? (
                  <div className="rounded-2xl p-4 bg-white border-2 border-[#00C8D4] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                    <div>
                      <p className="text-xs font-black uppercase tracking-wider text-[#008b94] flex items-center gap-1.5">
                        <Check className="w-4 h-4 stroke-[3] text-emerald-600" />
                        Cupón activo: {appliedCoupon.code}
                      </p>
                      <p className="text-xs text-slate-600 mt-1 font-semibold">
                        {appliedCoupon.label} — aplicado a cualquiera de los 4 planes en{" "}
                        {billingCycleText}.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput("");
                        setCouponError(null);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 transition-colors shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Quitar</span>
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        if (couponError) setCouponError(null);
                      }}
                      placeholder="Ej. FUNDADOR50 o código Club y Cupones"
                      aria-label="Código de cupón de Club y Cupones"
                      className="flex-1 px-4 py-3.5 rounded-2xl bg-white border border-slate-300 text-[#0f172a] placeholder:text-slate-400 text-xs sm:text-sm font-bold uppercase tracking-wider focus:outline-none focus:border-[#00C8D4]"
                    />
                    <button
                      type="submit"
                      disabled={couponLoading}
                      className="px-6 py-3.5 rounded-2xl font-extrabold text-xs uppercase tracking-wider text-white flex items-center justify-center gap-2 shadow-md hover:opacity-95 transition-all cursor-pointer disabled:opacity-60 shrink-0"
                      style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
                    >
                      {couponLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                      ) : (
                        <Ticket className="w-4 h-4 text-white" />
                      )}
                      <span>Validar Cupón</span>
                    </button>
                  </form>
                )}

                {couponError && (
                  <p className="text-xs text-[#c40072] font-semibold mt-2.5">{couponError}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. CALCULADORA / COMPARATIVA DE RENTABILIDAD (0% HDV VS. 18% OTAs) ── */}
      <section className="py-14 sm:py-18 px-4 sm:px-6 bg-[#F8FAFC] border-y border-slate-200/70">
        <div className="max-w-6xl mx-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-lg shadow-slate-200/50 p-6 sm:p-9 text-left">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-100">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#00C8D4] flex items-center justify-center shrink-0 shadow-sm">
                  <Calculator className="w-5 h-5 text-white" />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#009aa4]">
                    Comparativa de Rentabilidad · Retorno de Inversión Real
                  </span>
                  <h2
                    className="text-xl sm:text-2xl font-bold text-[#0f172a] mt-0.5"
                    style={PLAYFAIR_FONT}
                  >
                    0% Comisión HDV vs. Intermediarios (18% promedio)
                  </h2>
                </div>
              </div>
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold self-start lg:self-auto bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Conservas el 100% de cada reserva directa</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              {/* Controles interactivos */}
              <div className="lg:col-span-5 space-y-5">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold mb-2">
                    <span className="text-slate-600">Valor promedio de estadía (USD)</span>
                    <span className="font-black tabular-nums px-2.5 py-0.5 rounded-lg bg-slate-100 text-[#0f172a] border border-slate-200">
                      ${avgStayUsd} USD
                    </span>
                  </div>
                  <input
                    type="range"
                    min={80}
                    max={600}
                    step={20}
                    value={avgStayUsd}
                    onChange={(e) => setAvgStayUsd(Number(e.target.value))}
                    aria-label="Valor promedio de estadía en dólares"
                    className="w-full accent-[#FF0096] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 font-semibold mt-1 tabular-nums">
                    <span>$80</span>
                    <span>$220</span>
                    <span>$400</span>
                    <span>$600</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-bold mb-2">
                    <span className="text-slate-600">Reservas directas estimadas al mes</span>
                    <span className="font-black tabular-nums px-2.5 py-0.5 rounded-lg bg-slate-100 text-[#0f172a] border border-slate-200">
                      {monthlyBookings} reservas / mes
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={25}
                    step={1}
                    value={monthlyBookings}
                    onChange={(e) => setMonthlyBookings(Number(e.target.value))}
                    aria-label="Reservas directas estimadas al mes"
                    className="w-full accent-[#00C8D4] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 font-semibold mt-1 tabular-nums">
                    <span>2 / mes</span>
                    <span>6 / mes</span>
                    <span>15 / mes</span>
                    <span>25 / mes</span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed bg-[#F8FAFC] border border-slate-200 rounded-xl p-3.5">
                  Con estadías de <strong className="text-[#0f172a]">${avgStayUsd}</strong>,
                  recuperas <strong className="text-[#008b94]">HDV Esencial ($180/año)</strong> con{" "}
                  <strong className="text-[#0f172a]">
                    {roiMetrics.bookingsToPayEsencial}{" "}
                    {roiMetrics.bookingsToPayEsencial === 1 ? "reserva" : "reservas"}
                  </strong>
                  , <strong className="text-[#008b94]">Hoteles 3 y 4★ ($365/año · $1/día)</strong>{" "}
                  con{" "}
                  <strong className="text-[#0f172a]">
                    {roiMetrics.bookingsToPayDaily}{" "}
                    {roiMetrics.bookingsToPayDaily === 1 ? "reserva" : "reservas"}
                  </strong>{" "}
                  y <strong className="text-[#FF0096]">HDV Pro ($390/año)</strong> con solo{" "}
                  <strong className="text-[#0f172a]">
                    {roiMetrics.bookingsToPayPro}{" "}
                    {roiMetrics.bookingsToPayPro === 1 ? "reserva directa" : "reservas directas"}
                  </strong>{" "}
                  al año.
                </p>
              </div>

              {/* Tarjetas de contraste financiero */}
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl p-5 bg-[#F8FAFC] border border-slate-200 flex flex-col justify-between">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      <X className="w-3.5 h-3.5 text-rose-500" />
                      Intermediarios / OTAs (18%)
                    </span>
                    <p className="text-3xl font-black text-rose-600 mt-3 tabular-nums">
                      -{formatUsd(roiMetrics.annualOtaFeesLost)}
                      <span className="text-xs font-semibold text-slate-500"> / año</span>
                    </p>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                      En comisiones cedidas al año sobre{" "}
                      <strong className="text-[#0f172a] tabular-nums">
                        {formatUsd(roiMetrics.annualGrossRevenue)}
                      </strong>{" "}
                      de facturación anual.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-200 text-[11px] font-semibold text-slate-500">
                    Cuanto más vendes, más pagas en comisiones.
                  </div>
                </div>

                <div
                  className="rounded-2xl p-5 text-white flex flex-col justify-between shadow-lg"
                  style={{ background: "linear-gradient(145deg, #0e011f 0%, #1a0533 100%)" }}
                >
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#00C8D4]">
                      <Check className="w-3.5 h-3.5 stroke-[3] text-[#00C8D4]" />
                      HDV Pro · 0% Comisiones
                    </span>
                    <p className="text-3xl font-black text-white mt-3 tabular-nums">
                      +{formatUsd(roiMetrics.annualNetSavingsVsPro)}
                      <span className="text-xs font-semibold text-[#7ef7ff] block sm:inline sm:ml-1">
                        ahorro neto/año
                      </span>
                    </p>
                    <p className="text-xs text-slate-200 mt-2 leading-relaxed">
                      Pagas una cuota fija de{" "}
                      <strong className="text-white">$390/año</strong> (o $39/mes) y conservas el{" "}
                      <strong className="text-[#7ef7ff]">100%</strong> de tus reservas directas.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/15 text-[11px] font-extrabold text-[#7ef7ff]">
                    Inversión fija · 0% sobre tus ingresos
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. POTENCIADORES EXCLUSIVOS PARA MIEMBROS ── */}
      <section id="potenciadores" className="py-16 sm:py-20 px-4 sm:px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 text-left">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#9B00CC]/10 text-[#9B00CC] border border-[#9B00CC]/20 mb-3">
                <Sparkles className="w-3.5 h-3.5 text-[#9B00CC]" />
                Servicios Adicionales B2B
              </span>
              <h2
                className="text-2xl sm:text-4xl font-bold text-[#0f172a] tracking-tight"
                style={PLAYFAIR_FONT}
              >
                Potenciadores Exclusivos para Miembros
              </h2>
              <p className="text-slate-600 text-sm mt-2 leading-relaxed">
                Complementa tu membresía con producción visual profesional, campañas adicionales o
                exposición prioritaria en temporadas de alta demanda.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-emerald-700 shrink-0 self-start md:self-auto">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>0% comisiones sobre reservas generadas</span>
            </div>
          </div>

          {/* Aclaratoria transparente sobre pauta pagada en Meta Ads */}
          <div className="mb-8 rounded-2xl p-4 sm:p-5 bg-[#F8FAFC] border border-slate-200 flex items-start gap-3.5 text-left">
            <div className="w-9 h-9 rounded-xl bg-[#FF0096] flex items-center justify-center shrink-0 mt-0.5">
              <Megaphone className="w-4 h-4 text-white" />
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              <strong className="text-[#0f172a]">Transparencia en Meta Ads:</strong> Tanto en el
              plan <strong className="text-[#9B00CC]">HDV Elite ($79/mes · $790/año)</strong> como
              en los potenciadores de campañas extra, Hoteles de Venezuela incluye la estrategia,
              difusión en canales oficiales y configuración técnica;{" "}
              <strong className="text-[#0f172a]">
                el presupuesto de pauta pagada en Meta Ads corre directamente por cuenta del
                establecimiento
              </strong>
              .
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {MEMBER_ADDONS.map((addon) => {
              const Icon = addon.icon;
              return (
                <div
                  key={addon.id}
                  className="rounded-3xl p-6 bg-white border border-slate-200 hover:border-[#00C8D4] shadow-sm hover:shadow-lg flex flex-col justify-between text-left transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div
                        className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-sm"
                        style={{ backgroundColor: addon.iconBg }}
                      >
                        <Icon className="w-5 h-5 text-white" />
                      </div>
                      <div className="text-right">
                        <span className="text-2xl font-black text-[#0f172a] tabular-nums block leading-none">
                          {addon.price}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">USD</span>
                      </div>
                    </div>

                    <h3
                      className="text-base font-bold text-[#0f172a] leading-snug"
                      style={PLAYFAIR_FONT}
                    >
                      {addon.name}
                    </h3>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#009aa4] mt-1.5">
                      {addon.billing}
                    </p>
                    <p className="text-xs text-slate-600 mt-3 leading-relaxed">{addon.desc}</p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100">
                    <B2BWhatsAppLeadButton
                      originClick={`Potenciadores Miembros · ${addon.name}`}
                      subtitle={`${addon.price} USD`}
                      whatsappNumber={OFFICIAL_WHATSAPP_NUMBER}
                      message={`Hola, deseo información sobre el potenciador "${addon.name}" (${addon.price} USD) para miembros de Hoteles de Venezuela.${
                        addon.id === "addon-meta-ads"
                          ? " Entiendo que el presupuesto de pauta pagada en Meta Ads corre directamente por cuenta de mi establecimiento."
                          : ""
                      }`}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#F8FAFC] hover:bg-[#00C8D4] text-[#0f172a] hover:text-white border border-slate-200 hover:border-[#00C8D4] text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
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

      {/* ── 5. COMPARATIVO: PÁGINA WEB TRADICIONAL VS. APLICACIÓN WEB HDV ── */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 bg-[#F8FAFC] border-y border-slate-200/70">
        <div className="max-w-5xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#00C8D4]/10 text-[#008b94] border border-[#00C8D4]/25 mb-3">
              <BarChart3 className="w-3.5 h-3.5 text-[#00C8D4]" />
              Tecnología Hotelera Real
            </span>
            <h2
              className="text-2xl sm:text-4xl font-bold text-[#0f172a]"
              style={PLAYFAIR_FONT}
            >
              ¿Página Web tradicional vs. Aplicación Web HDV?
            </h2>
            <p className="text-slate-600 text-sm mt-2">
              Por qué los hoteles y posadas modernos están migrando de sitios estáticos a una
              plataforma conectada con reservas directas y 0% comisiones.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {/* Opción tradicional: fondo blanco y borde gris sutil */}
            <div className="rounded-3xl bg-white border border-slate-200 p-7 sm:p-8 flex flex-col justify-between text-left shadow-sm">
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-slate-200 flex items-center justify-center shrink-0">
                    <X className="w-5 h-5 text-slate-600" />
                  </div>
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Modelo Obsoleto
                    </p>
                    <h3 className="font-bold text-[#0f172a] text-xl" style={PLAYFAIR_FONT}>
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

            {/* Opción recomendada: Azul Turquesa #00C8D4 sólido con textos/checks en blanco y etiqueta rosa "Recomendado" */}
            <div className="relative rounded-3xl bg-[#00C8D4] p-7 sm:p-8 text-white flex flex-col justify-between text-left shadow-xl shadow-[#00C8D4]/25">
              <div className="absolute -top-3.5 right-6 px-3.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#FF0096] text-white shadow-md">
                Recomendado
              </div>

              <div>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    <Smartphone className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/90">
                      Ecosistema Oficial
                    </p>
                    <h3 className="font-bold text-white text-xl" style={PLAYFAIR_FONT}>
                      Aplicación Web HDV
                    </h3>
                  </div>
                </div>
                <ul className="space-y-3.5">
                  {WEB_COMPARISON.hdv.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-white font-medium">
                      <Check className="w-4 h-4 text-white shrink-0 mt-0.5 stroke-[3]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 pt-4 border-t border-white/25 flex items-center justify-between gap-2 flex-wrap">
                <p className="text-sm font-black text-white">
                  Incluida desde HDV Pro · $39/mes o $390/año
                </p>
                <span className="text-[11px] font-bold text-white/90">
                  0% Comisiones · Mantenimiento incluido
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 6. PREGUNTAS FRECUENTES + RECLAMO DE FICHAS + MÉTODOS DE PAGO ── */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 bg-white">
        <div className="max-w-5xl mx-auto space-y-12">
          {/* Bloque de Objeciones Resueltas / FAQ */}
          <div>
            <div className="text-center max-w-2xl mx-auto mb-8">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#FF0096]/10 text-[#FF0096] border border-[#FF0096]/20 mb-3">
                <HelpCircle className="w-3.5 h-3.5 text-[#FF0096]" />
                Decisiones Claras · Sin Letra Pequeña
              </span>
              <h2
                className="text-2xl sm:text-3xl font-bold text-[#0f172a]"
                style={PLAYFAIR_FONT}
              >
                Preguntas Frecuentes de Propietarios y Gerentes
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
              {EXECUTIVE_FAQS.map((faq) => (
                <div
                  key={faq.question}
                  className="rounded-2xl p-6 bg-[#F8FAFC] border border-slate-200/90"
                >
                  <h3
                    className="text-sm sm:text-base font-bold text-[#0f172a] leading-snug"
                    style={PLAYFAIR_FONT}
                  >
                    {faq.question}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-2.5 leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Bloque: ¿Tu hotel o posada ya está en la plataforma? */}
          <div className="rounded-3xl bg-[#F8FAFC] border border-slate-200 p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center text-left shadow-sm">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-[#9B00CC]">
                <Search className="w-3.5 h-3.5 text-[#9B00CC]" />
                <span>Reclamo de Fichas en el Directorio</span>
              </div>
              <h2
                className="text-2xl sm:text-3xl font-bold text-[#0f172a] leading-tight"
                style={PLAYFAIR_FONT}
              >
                ¿Tu hotel o posada ya está en la plataforma?
              </h2>
              <p className="text-slate-600 text-sm leading-relaxed">
                Si tu establecimiento ya cuenta con una ficha pre-registrada en{" "}
                <strong className="text-[#0f172a]">Hoteles de Venezuela</strong>, puedes validar tu
                titularidad en minutos para actualizar tarifas, fotografías, enlaces de WhatsApp
                directo y asegurar tu membresía con{" "}
                <strong className="text-[#FF0096]">0% comisiones</strong>.
              </p>
              <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-600 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#00C8D4]" /> Verificación de titularidad
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-[#FF0096]" /> Sello Verificado HDV
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#9B00CC]" /> Control total del Dashboard
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-3">
              <Link
                href="/pre-registro"
                onClick={() =>
                  trackB2BNavigationClick("Membresias · Reclamar o Pre-Registrar Ficha")
                }
                className="w-full py-3.5 px-6 rounded-2xl font-extrabold text-xs sm:text-sm uppercase tracking-wider text-white flex items-center justify-center gap-2 shadow-md hover:opacity-95 transition-all text-center"
                style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
              >
                <span>Reclamar o Pre-Registrar Ficha</span>
                <ChevronRight className="w-4 h-4 text-white" />
              </Link>

              <Link
                href="/mis-negocios"
                onClick={() => trackB2BNavigationClick("Membresias · Acceder Panel Propietario")}
                className="w-full py-3.5 px-6 rounded-2xl font-bold text-xs sm:text-sm bg-white hover:bg-slate-100 border border-slate-200 text-[#0f172a] flex items-center justify-center gap-2 transition-all text-center"
              >
                <span>Acceder a mi Panel de Propietario</span>
              </Link>
            </div>
          </div>

          {/* Métodos de Pago Internacionales y Nacionales */}
          <div className="rounded-3xl p-7 sm:p-9 bg-white border border-slate-200 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100 text-left">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#00C8D4] flex items-center justify-center shrink-0 shadow-sm">
                  <CreditCard className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-[#0f172a]" style={PLAYFAIR_FONT}>
                    Métodos de Pago Internacionales y Nacionales
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    Facilidades de pago corporativo en divisas o bolívares con verificación
                    inmediata.
                  </p>
                </div>
              </div>

              <Link
                href="/reportar-pago"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider text-white bg-[#00C8D4] hover:opacity-95 shadow-sm transition-all shrink-0"
              >
                <span>Reportar Pago Realizado</span>
                <ChevronRight className="w-4 h-4 text-white" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 text-left">
              {PAYMENT_METHODS.map((pm) => (
                <div
                  key={pm.name}
                  className="rounded-2xl p-3.5 bg-[#F8FAFC] border border-slate-200/80"
                >
                  <p className="text-xs font-extrabold text-[#0f172a]">{pm.name}</p>
                  <p className="text-[11px] text-slate-500 mt-1 leading-snug">{pm.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ── 7. BANNER DE CIERRE ESTILO /alianzas-para-agencias (GRADIENTE MAGENTA/PÚRPURA) ── */}
          <div
            className="rounded-3xl p-8 sm:p-12 text-white text-center space-y-6 shadow-2xl relative overflow-hidden"
            style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
          >
            <div className="max-w-3xl mx-auto space-y-3 relative z-10">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-black bg-white/20 text-white backdrop-blur-md uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-white" />
                <span>50 CUPOS FUNDADORES · 0% COMISIONES</span>
              </span>

              <h2
                className="text-2xl sm:text-4xl font-bold tracking-tight text-white drop-shadow-sm leading-tight"
                style={PLAYFAIR_FONT}
              >
                ¿Listo para Activar tu Membresía y Recibir Reservas Directas sin Intermediarios?
              </h2>

              <p className="text-white/95 text-sm sm:text-base leading-relaxed font-medium">
                Conversa directamente con nuestro equipo comercial para activar tu plan en{" "}
                <strong>{billingCycleText}</strong> (Esencial, Hoteles 3 y 4★ $1 Diario, Pro Cupo
                Fundador o Elite) y conservar el 100% de tus ingresos.
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4 relative z-10">
              <B2BWhatsAppLeadButton
                originClick={`Membresias · Cierre WhatsApp Comercial · ${billingCycleText}${
                  appliedCoupon ? ` · Cupón ${appliedCoupon.code}` : ""
                }`}
                whatsappNumber={OFFICIAL_WHATSAPP_NUMBER}
                message={`Hola, deseo hablar con el equipo comercial de Hoteles de Venezuela para activar una membresía en modalidad ${billingCycleText} (Esencial, Hoteles 3 y 4★ $1 Diario, Pro Cupo Fundador o Elite · 0% comisiones).${
                  appliedCoupon
                    ? ` Cuento con el cupón "${appliedCoupon.code}" (${appliedCoupon.label}).`
                    : ""
                }`}
                className="w-full sm:w-auto bg-white hover:bg-slate-50 text-[#FF0096] font-extrabold text-sm px-8 py-4 rounded-2xl shadow-xl transition-all hover:-translate-y-0.5 inline-flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <MessageCircle className="w-5 h-5 text-[#FF0096]" />
                <span>Contactar Asesoría por WhatsApp</span>
              </B2BWhatsAppLeadButton>

              <span className="text-xs font-extrabold text-white/95 tracking-wide">
                WhatsApp Comercial Directo · {PHONE}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── STICKY CTA MÓVIL LIMPIO (REFLEJA PLAN Y MODALIDAD SELECCIONADA) ── */}
      <div className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 text-left">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#9B00CC] truncate">
              {activeSelectedPlan.shortName} · {billingCycleText}
            </p>
            <p className="text-sm font-black text-[#0f172a] tabular-nums">
              ${activeSelectedFinalPrice} {billingPeriodLabel} · 0% comisiones
            </p>
          </div>
          <B2BWhatsAppLeadButton
            originClick={`Membresias · Sticky Mobile · ${activeSelectedPlan.name} · ${billingCycleText}`}
            whatsappNumber={OFFICIAL_WHATSAPP_NUMBER}
            message={buildPlanWhatsAppMessage(activeSelectedPlan)}
            className="px-4 py-2.5 rounded-xl font-extrabold text-xs text-white shadow-md shrink-0 cursor-pointer"
            style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
          >
            {activeSelectedPlan.cta}
          </B2BWhatsAppLeadButton>
        </div>
      </div>
    </div>
  );
}
