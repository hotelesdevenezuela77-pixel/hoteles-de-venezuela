import { useMemo, useState } from "react";
import { Link } from "wouter";
import {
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
  B2BWhatsAppLeadButton,
  trackB2BNavigationClick,
} from "@/components/layout/B2BWhatsAppLeadButton";
import { SeoHead } from "@/components/seo/SeoHead";
import { supabase } from "@/lib/supabase";
import {
  GoldHexArcBackdrop,
  GoldSilkWavesBackdrop,
} from "@/components/membresias/LuxuryGoldBackdrops";

const MAGENTA = "#FF0096";
const TURQUOISE = "#00C8D4";
const PURPLE = "#9B00CC";
const GOLD = "#D4AF37";
const GOLD_LIGHT = "#F7E3A1";
const PHONE = OFFICIAL_WHATSAPP_DISPLAY;
const CINZEL_FONT = { fontFamily: "'Cinzel', 'Playfair Display', serif" };
const PLAYFAIR_FONT = { fontFamily: "'Playfair Display', serif" };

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
    detail: "Conservas el 100% de cada reserva directa por WhatsApp o web",
    icon: ShieldCheck,
    accent: MAGENTA,
  },
  {
    value: "100/100",
    label: "Rendimiento técnico SEO",
    detail: "Infraestructura Edge optimizada para posicionar en Google",
    icon: TrendingUp,
    accent: GOLD,
  },
  {
    value: "50 Cupos",
    label: "Programa Fundadores",
    detail: "Tarifa anual fundacional y prioridad estratégica garantizada",
    icon: Crown,
    accent: PURPLE,
  },
];

interface MembershipPlan {
  id: string;
  tierLabel: string;
  name: string;
  annualPriceUsd: number;
  monthlyEquivalent: string;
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
}

const MEMBERSHIP_PLANS: MembershipPlan[] = [
  {
    id: "hdv-esencial",
    tierLabel: "Plan 1 · Presencia Verificada",
    name: "HDV Esencial",
    annualPriceUsd: 180,
    monthlyEquivalent: "Equivalente a $15/mes",
    period: "/ año",
    accent: TURQUOISE,
    icon: Globe,
    roiNote: "Recuperas toda la inversión anual con tu primera reserva directa sin comisiones OTA.",
    summary:
      "Presencia oficial en el directorio líder de Venezuela para recibir consultas directas de viajeros desde Google sin intermediarios.",
    features: [
      "Ficha verificada en el directorio oficial de Hoteles de Venezuela",
      "Geolocalización exacta en el mapa interactivo nacional",
      "Galería de fotos HD y atributos clave de tu establecimiento",
      "Contacto directo por WhatsApp (0% comisiones por reserva)",
      "Visibilidad orgánica por destino y categoría turística",
      "Panel base de seguimiento de leads y gestión de perfil",
    ],
    cta: "Activar Membresía",
  },
  {
    id: "hdv-pro-fundador",
    tierLabel: "Plan 2 · 50 Cupos Fundadores",
    name: "HDV Pro · Cupo Fundador",
    annualPriceUsd: 390,
    monthlyEquivalent: "Equivalente a $32.50/mes",
    period: "/ año",
    badgeText: "Recomendado · 50 Cupos Fundadores",
    recommended: true,
    accent: MAGENTA,
    icon: Smartphone,
    roiNote: "El plan más rentable: se paga solo con 2 reservas directas frente al 15%–20% de las OTAs.",
    summary:
      "Tu ecosistema hotelero completo con Aplicación Web Propia, Dashboard Ejecutivo integral y prioridad en tu destino bajo cupo fundador.",
    features: [
      "Todo lo incluido en HDV Esencial",
      "Aplicación Web Propia personalizada con tu identidad de marca",
      "Dashboard Ejecutivo completo (Inventario y Tarifas, Agenda y Reservas, CRM Leads WhatsApp, Radar de Rendimiento, Analíticas y Finanzas)",
      "Posicionamiento prioritario en tu destino y búsquedas clave",
      "Insignia Oficial Verificada HDV de máxima confianza al viajero",
      "Soporte técnico y acompañamiento comercial preferencial",
    ],
    cta: "Asegurar Cupo Fundador",
  },
  {
    id: "hdv-elite-corporativo",
    tierLabel: "Plan 3 · Posicionamiento Total",
    name: "HDV Elite · Corporativo",
    annualPriceUsd: 790,
    monthlyEquivalent: "Equivalente a $65.80/mes",
    period: "/ año",
    badgeText: "Hoteles Boutique & Resorts",
    elite: true,
    accent: GOLD,
    icon: Crown,
    roiNote: "Pensado para propiedades de alto ticket que buscan dominar portada nacional, Google y captación directa.",
    summary:
      "Infraestructura corporativa llave en mano con dominio .com propio, presencia estelar en portada y despliegue editorial y publicitario.",
    features: [
      "Todo lo incluido en HDV Pro · Cupo Fundador",
      "Dominio .com dedicado con configuración DNS y SSL Edge",
      "Destacado Estelar en Portada (Home principal de HDV)",
      "Reportaje editorial SEO dedicado en el blog oficial",
      "Acompañamiento ejecutivo trimestral de conversión y métricas",
      "1 Campaña de lanzamiento en canales oficiales HDV y configuración de Meta Ads (presupuesto de pauta pagada directo a cargo del establecimiento)",
    ],
    cta: "Solicitar Plan Elite",
  },
];

const MEMBER_ADDONS = [
  {
    id: "addon-audiovisual",
    icon: Camera,
    accent: TURQUOISE,
    name: "Producción Audiovisual y Fotografía HD",
    price: "$240",
    billing: "sesión profesional de instalaciones",
    desc: "Fotografía arquitectónica, habitaciones, gastronomía y cápsulas verticales optimizadas para tu Aplicación Web HDV y ficha oficial.",
  },
  {
    id: "addon-meta-ads",
    icon: Megaphone,
    accent: MAGENTA,
    name: "Campaña Extra y Configuración Meta Ads",
    price: "$190",
    billing: "estrategia + configuración + difusión HDV",
    desc: "Diseño creativo, segmentación de viajeros y difusión en canales HDV. El presupuesto de pauta pagada en Meta Ads corre directamente por cuenta del establecimiento.",
  },
  {
    id: "addon-reportaje-seo",
    icon: BookOpen,
    accent: PURPLE,
    name: "Reportaje Editorial SEO Adicional",
    price: "$140",
    billing: "publicación permanente en blog HDV",
    desc: "Guía periodística de destino enfocada en búsquedas orgánicas de Google con enlaces directos hacia tu ficha y botón de WhatsApp.",
  },
  {
    id: "addon-destacado-home",
    icon: Star,
    accent: GOLD,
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
    question: "¿Cómo funciona la campaña y configuración de Meta Ads en el Plan Elite o Potenciadores?",
    answer:
      "Nuestro equipo realiza la estrategia, el despliegue en canales oficiales de Hoteles de Venezuela y la configuración técnica de tu campaña en Meta Ads. El presupuesto de pauta pagada a Meta (Instagram/Facebook) lo invierte directamente el establecimiento desde su propia cuenta publicitaria, con total transparencia y sin sobreprecios ocultos.",
  },
  {
    question: "¿Cómo aplico un código de Club y Cupones o beneficio de Cupo Fundador?",
    answer:
      "Solo ingresa tu código en el validador de Club y Cupones antes de seleccionar tu membresía. Al validarse, el beneficio queda vinculado automáticamente a tu solicitud comercial por WhatsApp para el cierre inmediato.",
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
    const bookingsToPayEsencial = Math.max(1, Math.ceil(180 / Math.max(1, avgStayUsd)));
    return {
      annualGrossRevenue,
      annualOtaFeesLost,
      annualNetSavingsVsPro,
      bookingsToPayPro,
      bookingsToPayEsencial,
    };
  }, [avgStayUsd, monthlyBookings]);

  // Estado de integración con Club y Cupones
  const [couponInput, setCouponInput] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCouponState | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<string>("hdv-pro-fundador");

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

  const buildPlanWhatsAppMessage = (plan: MembershipPlan): string => {
    const finalPrice = getDiscountedPrice(plan.annualPriceUsd);
    const couponSuffix = appliedCoupon
      ? ` Tengo el código de Club y Cupones "${appliedCoupon.code}" (${appliedCoupon.label}, estimado con beneficio: $${finalPrice}/año).`
      : "";
    const metaNote = plan.elite
      ? " Entiendo que la configuración de Meta Ads está incluida y el presupuesto de pauta pagada corre directo por cuenta del establecimiento."
      : "";
    return `Hola, quiero activar la Membresía Anual ${plan.name} ($${plan.annualPriceUsd}/año · 0% comisiones por reserva) en Hoteles de Venezuela.${couponSuffix}${metaNote}`;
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
            (c: any) => String(c?.code || "").toUpperCase().trim() === normalized && c?.is_active !== false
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
      setCouponError("No se pudo validar el código en este momento. Intenta de nuevo o compártelo por WhatsApp.");
    } finally {
      setCouponLoading(false);
    }
  };

  const activeSelectedPlan =
    MEMBERSHIP_PLANS.find((p) => p.id === selectedPlanId) || MEMBERSHIP_PLANS[1];

  return (
    <div className="min-h-screen bg-[#0b0711] text-white font-sans selection:bg-[#D4AF37] selection:text-[#0b0711] pb-20 md:pb-0">
      <SeoHead
        title="Membresías Anuales para Hoteles y Posadas | 0% Comisiones | Hoteles de Venezuela"
        description="Captura reservas directas por WhatsApp con 0% comisiones, Aplicación Web Propia y posicionamiento en Google. Membresías Anuales desde $180/año · 50 Cupos Fundadores."
        canonicalUrl="https://hotelesdevenezuela.com/membresias"
      />

      {/* ── FRANJA SUPERIOR EJECUTIVA (HILO DORADO LUXURY) ────────────────── */}
      <div
        className="py-2.5 px-4 text-center text-xs font-semibold border-b border-[#D4AF37]/25"
        style={{
          background:
            "linear-gradient(90deg, #0b0711 0%, #160c22 50%, #0b0711 100%)",
        }}
      >
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span
            className="inline-flex items-center gap-1.5 text-[#F7E3A1] font-bold uppercase tracking-[0.2em] text-[10px]"
            style={CINZEL_FONT}
          >
            <Crown className="w-3.5 h-3.5 text-[#D4AF37]" />
            50 Cupos Fundadores
          </span>
          <span className="text-white/85">
            Membresías Anuales desde <strong className="text-[#F7E3A1]">$180/año</strong> ·{" "}
            <strong className="text-[#00C8D4]">0% Comisiones por Reserva</strong>
          </span>
          <a
            href="#planes"
            className="text-[#D4AF37] hover:text-[#F7E3A1] font-bold underline underline-offset-4 transition-colors"
          >
            Ver planes ($180 · $390 · $790) →
          </a>
        </div>
      </div>

      {/* ── 1. HERO DE ALTO IMPACTO (MATIZ 1: ONDAS E HILOS DORADOS FLUIDOS) ─ */}
      <section
        className="relative overflow-hidden pt-14 pb-20 sm:pt-20 sm:pb-24"
        style={{
          background:
            "radial-gradient(circle at 16% 18%, rgba(212, 175, 55, 0.14), transparent 46%), radial-gradient(circle at 86% 24%, rgba(255, 0, 150, 0.13), transparent 44%), radial-gradient(circle at 52% 90%, rgba(0, 200, 212, 0.11), transparent 48%), linear-gradient(160deg, #09060e 0%, #12091c 54%, #0b0711 100%)",
        }}
      >
        <GoldSilkWavesBackdrop idPrefix="membresias-hero" />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 text-center">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.22em] mb-6 bg-[#0e0916]/80 border border-[#D4AF37]/45 text-[#F7E3A1] backdrop-blur-md shadow-[0_0_24px_rgba(212,175,55,0.16)]"
            style={CINZEL_FONT}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Plataforma SaaS Hotelera · Trato Directo Sin Intermediarios</span>
          </div>

          <h1
            className="text-3xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.12] tracking-tight max-w-4xl mx-auto"
            style={PLAYFAIR_FONT}
          >
            Captura Reservas Directas por WhatsApp con{" "}
            <span
              style={{
                background: `linear-gradient(90deg, ${GOLD_LIGHT}, ${GOLD})`,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              0% Comisiones
            </span>
            , Web Propia y Posicionamiento en{" "}
            <span
              style={{
                background: `linear-gradient(90deg, ${TURQUOISE}, ${MAGENTA})`,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Google
            </span>
          </h1>

          <p className="text-slate-200 text-base sm:text-lg mt-6 max-w-3xl mx-auto leading-relaxed font-medium">
            Membresías Anuales desde <strong className="text-[#F7E3A1]">$180/año</strong> ·{" "}
            <strong className="text-[#00C8D4]">0% Comisiones por Reserva</strong> ·{" "}
            <strong className="text-white">50 Cupos Fundadores</strong>
          </p>

          <p className="text-slate-300 text-sm sm:text-base mt-3 max-w-2xl mx-auto leading-relaxed">
            Deja atrás las comisiones del <strong className="text-white">15% al 20%</strong> que
            cobran los intermediarios. Conserva el 100% de cada huésped con tu propia infraestructura
            digital y visibilidad orgánica en toda Venezuela.
          </p>

          {/* CTAs principales del Hero */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <a
              href="#planes"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl font-black text-white text-sm shadow-[0_14px_38px_-12px_rgba(255,0,150,0.55)] border border-[#D4AF37]/40 hover:opacity-95 transition-all"
              style={{ background: `linear-gradient(135deg, ${MAGENTA} 0%, ${PURPLE} 100%)` }}
            >
              <span>Asegurar Cupo Fundador ($390/año)</span>
              <ChevronRight className="w-4 h-4" />
            </a>

            <B2BWhatsAppLeadButton
              originClick="Membresias · Hero Asesoria Ejecutiva"
              whatsappNumber={OFFICIAL_WHATSAPP_NUMBER}
              message="Hola, quiero conocer las Membresías Anuales (Esencial $180, Pro Cupo Fundador $390 o Elite $790) con 0% comisiones de Hoteles de Venezuela para mi establecimiento."
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl font-bold text-[#F7E3A1] text-sm bg-[#120a1a]/85 hover:bg-[#1a0f26] border border-[#D4AF37]/40 backdrop-blur-md transition-all cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-[#00C8D4]" />
              <span>Asesoría Comercial · {PHONE}</span>
            </B2BWhatsAppLeadButton>
          </div>

          {/* ── CALCULADORA / COMPARATIVA VISUAL DE RENTABILIDAD (MATIZ 2: HEXAGONAL + CURVA DORADA) ─ */}
          <div className="relative overflow-hidden mt-12 rounded-3xl p-6 sm:p-8 bg-[#100a18]/92 border border-[#D4AF37]/30 backdrop-blur-xl shadow-[0_24px_70px_-24px_rgba(0,0,0,0.85)] text-left">
            <GoldHexArcBackdrop idPrefix="membresias-roi" variant="roi" />
            <div className="relative z-10">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#D4AF37]/20">
              <div className="flex items-start gap-3.5">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-md"
                  style={{ backgroundColor: GOLD }}
                >
                  <Calculator className="w-5 h-5 text-white" />
                </div>
                <div>
                  <span
                    className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#F7E3A1]"
                    style={CINZEL_FONT}
                  >
                    Comparativa de Rentabilidad · Retorno de Inversión Real
                  </span>
                  <h2
                    className="text-xl sm:text-2xl font-bold text-white mt-0.5"
                    style={PLAYFAIR_FONT}
                  >
                    0% Comisión HDV vs. Intermediarios (18% promedio)
                  </h2>
                </div>
              </div>
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#00C8D4]/15 border border-[#00C8D4]/35 text-[#00C8D4] text-xs font-extrabold self-start lg:self-auto">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Conservas el 100% de cada reserva directa</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 items-center">
              {/* Controles interactivos ligeros */}
              <div className="lg:col-span-5 space-y-5">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold mb-2">
                    <span className="text-slate-300">Valor promedio de estadía (USD)</span>
                    <span className="text-white font-black tabular-nums px-2.5 py-0.5 rounded-lg bg-white/10">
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
                    className="w-full accent-[#00C8D4] cursor-pointer"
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
                    <span className="text-slate-300">Reservas directas estimadas al mes</span>
                    <span className="text-white font-black tabular-nums px-2.5 py-0.5 rounded-lg bg-white/10">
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
                    className="w-full accent-[#FF0096] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 font-semibold mt-1 tabular-nums">
                    <span>2 / mes</span>
                    <span>6 / mes</span>
                    <span>15 / mes</span>
                    <span>25 / mes</span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-300 leading-relaxed bg-white/[0.04] border border-white/10 rounded-xl p-3">
                  Con estadías de <strong className="text-white">${avgStayUsd}</strong>, recuperas{" "}
                  <strong className="text-[#00C8D4]">HDV Esencial ($180/año)</strong> con{" "}
                  <strong className="text-white">
                    {roiMetrics.bookingsToPayEsencial}{" "}
                    {roiMetrics.bookingsToPayEsencial === 1 ? "reserva" : "reservas"}
                  </strong>{" "}
                  y <strong className="text-[#FF0096]">HDV Pro ($390/año)</strong> con solo{" "}
                  <strong className="text-white">
                    {roiMetrics.bookingsToPayPro}{" "}
                    {roiMetrics.bookingsToPayPro === 1 ? "reserva directa" : "reservas directas"}
                  </strong>{" "}
                  al año.
                </p>
              </div>

              {/* Tarjetas de contraste financiero */}
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl p-5 bg-white/[0.04] border border-rose-400/25 flex flex-col justify-between">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-rose-300">
                      <X className="w-3.5 h-3.5" />
                      Intermediarios / OTAs (18%)
                    </span>
                    <p className="text-3xl font-black text-rose-300 mt-3 tabular-nums">
                      -{formatUsd(roiMetrics.annualOtaFeesLost)}
                      <span className="text-xs font-semibold text-slate-400"> / año</span>
                    </p>
                    <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                      En comisiones cedidas al año sobre{" "}
                      <strong className="text-white tabular-nums">
                        {formatUsd(roiMetrics.annualGrossRevenue)}
                      </strong>{" "}
                      de facturación anual.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/10 text-[11px] font-semibold text-rose-200/80">
                    Cuanto más vendes, más pagas en comisiones.
                  </div>
                </div>

                <div
                  className="rounded-2xl p-5 border border-[#00C8D4]/50 shadow-lg flex flex-col justify-between"
                  style={{ background: "linear-gradient(145deg, rgba(0,200,212,0.16), rgba(155,0,204,0.18))" }}
                >
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#00C8D4]">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                      HDV Pro · 0% Comisiones
                    </span>
                    <p className="text-3xl font-black text-white mt-3 tabular-nums">
                      +{formatUsd(roiMetrics.annualNetSavingsVsPro)}
                      <span className="text-xs font-semibold text-[#00C8D4]"> ahorro neto/año</span>
                    </p>
                    <p className="text-xs text-white/90 mt-2 leading-relaxed">
                      Pagas una sola cuota fija de{" "}
                      <strong className="text-[#D4AF37]">$390/año</strong> y conservas el{" "}
                      <strong className="text-[#00C8D4]">100%</strong> de tus reservas directas.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/15 text-[11px] font-extrabold text-[#F7E3A1]">
                    Inversión fija anual · 0% sobre tus ingresos
                  </div>
                </div>
              </div>
            </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── BARRA DE AUTORIDAD Y MÉTRICAS REALES (JUSTO ANTES DE PRECIOS) ─── */}
      <section className="relative z-20 -mt-8 pb-14 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto rounded-3xl p-5 sm:p-7 bg-[#120b1b]/95 border border-[#D4AF37]/30 backdrop-blur-xl shadow-2xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {AUTHORITY_METRICS.map((metric) => {
              const Icon = metric.icon;
              return (
                <div
                  key={metric.label}
                  className="rounded-2xl p-4 bg-white/[0.03] border border-[#D4AF37]/15 flex items-start gap-3.5 text-left"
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
                    <p
                      className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F7E3A1] mt-1.5"
                      style={CINZEL_FONT}
                    >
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

      {/* ── 2. LAS 3 MEMBRESÍAS ANUALES + INTEGRACIÓN CLUB Y CUPONES ──────── */}
      <section
        id="planes"
        className="py-14 sm:py-20 px-4 sm:px-6 relative overflow-hidden"
        style={{ background: "linear-gradient(180deg, #0b0711 0%, #12091b 100%)" }}
      >
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-[0.22em] bg-[#D4AF37]/12 text-[#F7E3A1] border border-[#D4AF37]/35 mb-4"
              style={CINZEL_FONT}
            >
              <Layers className="w-3.5 h-3.5 text-[#D4AF37]" />
              Membresías Anuales B2B · 0% Comisiones
            </span>
            <h2
              className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight"
              style={PLAYFAIR_FONT}
            >
              3 Niveles Anuales para Multiplicar tus Reservas Directas
            </h2>
            <p className="text-slate-300 text-sm sm:text-base mt-3 leading-relaxed">
              Sin tarifas mensuales infladas ni porcentajes sobre tus habitaciones. Elige el plan
              que impulsa la operación digital de tu propiedad durante todo el año.
            </p>
          </div>

          {/* ── GRILLA DE 3 PLANES ANUALES ($180 / $390 / $790) ────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch">
            {MEMBERSHIP_PLANS.map((plan) => {
              const Icon = plan.icon;
              const isRec = Boolean(plan.recommended);
              const isElite = Boolean(plan.elite);
              const finalPrice = getDiscountedPrice(plan.annualPriceUsd);
              const hasAppliedBenefit = Boolean(appliedCoupon && finalPrice < plan.annualPriceUsd);

              return (
                <div
                  key={plan.id}
                  onMouseEnter={() => setSelectedPlanId(plan.id)}
                  className={`relative rounded-3xl p-7 sm:p-8 flex flex-col text-left transition-all duration-300 ${
                    isRec
                      ? "bg-[#150b21] border-2 border-[#D4AF37] shadow-[0_26px_70px_-20px_rgba(212,175,55,0.34),0_20px_50px_-24px_rgba(255,0,150,0.42)] lg:-translate-y-2"
                      : isElite
                        ? "bg-[#120b1c] border border-[#D4AF37]/55 backdrop-blur-xl hover:border-[#F7E3A1]/80 shadow-[0_20px_55px_-22px_rgba(212,175,55,0.28)]"
                        : "bg-[#100a18]/90 border border-white/15 backdrop-blur-xl hover:border-[#00C8D4]/50 shadow-xl"
                  }`}
                >
                  {/* Matiz 2 (Patrón hexagonal + curva dorada) en tarjetas de mayor jerarquía (Pro y Elite) */}
                  {(isRec || isElite) && (
                    <GoldHexArcBackdrop idPrefix={`plan-${plan.id}`} variant="card" />
                  )}

                  {plan.badgeText && (
                    <div
                      className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-20 px-4 py-1 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.18em] text-white whitespace-nowrap shadow-lg border border-[#F7E3A1]/40"
                      style={{
                        ...CINZEL_FONT,
                        background: isRec
                          ? `linear-gradient(90deg, ${MAGENTA}, ${PURPLE})`
                          : `linear-gradient(90deg, #9B7014, ${GOLD})`,
                      }}
                    >
                      {plan.badgeText}
                    </div>
                  )}

                  <div className="relative z-10 flex flex-col flex-1">
                  {/* Cabecera del plan */}
                  <div className="flex items-start justify-between gap-3 mb-5 pt-1">
                    <div className="flex items-center gap-3.5">
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-md border border-white/15"
                        style={{ backgroundColor: plan.accent }}
                      >
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <p
                          className="text-[10px] font-bold uppercase tracking-[0.18em]"
                          style={{
                            ...CINZEL_FONT,
                            color: isRec ? GOLD_LIGHT : isElite ? GOLD_LIGHT : TURQUOISE,
                          }}
                        >
                          {plan.tierLabel}
                        </p>
                        <h3
                          className="text-xl font-bold text-white leading-tight mt-0.5"
                          style={PLAYFAIR_FONT}
                        >
                          {plan.name}
                        </h3>
                      </div>
                    </div>
                  </div>

                  {/* Precio anual limpio + equivalente mensual (sin descuentos tachados masivos) */}
                  <div className="pb-5 mb-5 border-b border-white/10">
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl sm:text-5xl font-black text-white tracking-tight tabular-nums">
                        ${plan.annualPriceUsd}
                      </span>
                      <span className="text-sm font-bold text-slate-300">{plan.period}</span>
                    </div>
                    <p className="text-xs font-bold text-slate-300 mt-1 tabular-nums">
                      {plan.monthlyEquivalent}
                    </p>

                    {hasAppliedBenefit && appliedCoupon && (
                      <div className="mt-3 px-3 py-2 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#D4AF37] inline-flex items-center gap-1.5">
                          <Ticket className="w-3.5 h-3.5 shrink-0" />
                          Con cupón {appliedCoupon.code}:
                        </span>
                        <span className="font-black text-white tabular-nums">${finalPrice} / año</span>
                      </div>
                    )}

                    {/* Sello obligatorio 0% comisiones */}
                    <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#00C8D4]/15 border border-[#00C8D4]/35 text-[#00C8D4] text-[11px] font-extrabold">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>0% Comisiones · Trato Directo con el Huésped</span>
                    </div>

                    {/* Subtítulo de ROI */}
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
                      <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-[13px] text-white/92">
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
                    originClick={`Membresias Anuales · ${plan.name}${appliedCoupon ? ` · Cupón ${appliedCoupon.code}` : ""}`}
                    subtitle={`$${finalPrice} ${plan.period} · 0% Comisiones`}
                    whatsappNumber={OFFICIAL_WHATSAPP_NUMBER}
                    message={buildPlanWhatsAppMessage(plan)}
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
                </div>
              );
            })}
          </div>

          {/* ── CONEXIÓN LIMPIA CON CLUB Y CUPONES (MATIZ 2 HEXAGONAL SUTIL) ─ */}
          <div
            id="cupones"
            className="relative overflow-hidden mt-10 rounded-3xl p-6 sm:p-8 bg-[#120b1b]/95 border border-[#D4AF37]/35 backdrop-blur-xl shadow-xl"
          >
            <GoldHexArcBackdrop idPrefix="membresias-cupones" variant="card" />
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center text-left">
              <div className="lg:col-span-6 flex items-start gap-4">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-md"
                  style={{ backgroundColor: PURPLE }}
                >
                  <Ticket className="w-6 h-6 text-white" />
                </div>
                <div>
                  <span
                    className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#F7E3A1]"
                    style={CINZEL_FONT}
                  >
                    <Tag className="w-3 h-3 text-[#D4AF37]" />
                    Club y Cupones · Beneficio Promocional / Cupos Fundadores
                  </span>
                  <h3
                    className="text-lg sm:text-xl font-bold text-white mt-1"
                    style={PLAYFAIR_FONT}
                  >
                    ¿Cuentas con un Código de Cupón o Invitación de Fundador?
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
                    Valida aquí tu código del módulo <strong className="text-white">Club y Cupones</strong>{" "}
                    para calcular tu beneficio anual y adjuntarlo automáticamente al activar tu plan.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-6">
                {appliedCoupon ? (
                  <div className="rounded-2xl p-4 bg-[#00C8D4]/12 border border-[#00C8D4]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-black uppercase tracking-wider text-[#00C8D4] flex items-center gap-1.5">
                        <Check className="w-4 h-4 stroke-[3]" />
                        Cupón activo: {appliedCoupon.code}
                      </p>
                      <p className="text-xs text-white/90 mt-1 font-semibold">
                        {appliedCoupon.label} — aplicado al abrir cualquiera de los 3 planes anuales.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput("");
                        setCouponError(null);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-colors shrink-0 cursor-pointer"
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
                      className="flex-1 px-4 py-3.5 rounded-2xl bg-[#0e011f]/80 border border-white/20 text-white placeholder:text-slate-400 text-xs sm:text-sm font-bold uppercase tracking-wider focus:outline-none focus:border-[#00C8D4]"
                    />
                    <button
                      type="submit"
                      disabled={couponLoading}
                      className="px-6 py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider text-white flex items-center justify-center gap-2 shadow-lg hover:opacity-95 transition-all cursor-pointer disabled:opacity-60 shrink-0"
                      style={{ background: `linear-gradient(135deg, ${TURQUOISE} 0%, ${PURPLE} 100%)` }}
                    >
                      {couponLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Ticket className="w-4 h-4" />
                      )}
                      <span>Validar Cupón</span>
                    </button>
                  </form>
                )}

                {couponError && (
                  <p className="text-xs text-rose-300 font-semibold mt-2.5">{couponError}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. POTENCIADORES EXCLUSIVOS PARA MIEMBROS ─────────────────────── */}
      <section
        id="potenciadores"
        className="py-16 sm:py-20 px-4 sm:px-6 border-t border-[#D4AF37]/20"
        style={{ background: "linear-gradient(180deg, #12091b 0%, #0b0711 100%)" }}
      >
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 text-left">
            <div className="max-w-2xl">
              <span
                className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] bg-[#D4AF37]/15 text-[#F7E3A1] border border-[#D4AF37]/35 mb-3"
                style={CINZEL_FONT}
              >
                <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                Servicios Adicionales B2B
              </span>
              <h2
                className="text-2xl sm:text-4xl font-bold text-white tracking-tight"
                style={PLAYFAIR_FONT}
              >
                Potenciadores Exclusivos para Miembros
              </h2>
              <p className="text-slate-300 text-sm mt-2 leading-relaxed">
                Complementa tu membresía anual con producción visual profesional, campañas
                adicionales o exposición prioritaria en temporadas de alta demanda.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/[0.05] border border-white/12 text-xs font-bold text-[#00C8D4] shrink-0 self-start md:self-auto">
              <ShieldCheck className="w-4 h-4" />
              <span>0% comisiones sobre reservas generadas</span>
            </div>
          </div>

          {/* Aclaratoria transparente sobre pauta pagada en Meta Ads */}
          <div className="mb-8 rounded-2xl p-4 sm:p-5 bg-[#1a0533]/80 border border-[#D4AF37]/30 flex items-start gap-3.5 text-left">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
              style={{ backgroundColor: MAGENTA }}
            >
              <Megaphone className="w-4 h-4 text-white" />
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              <strong className="text-white">Transparencia en Meta Ads:</strong> Tanto en el plan{" "}
              <strong className="text-[#D4AF37]">HDV Elite ($790/año)</strong> como en los
              potenciadores de campañas extra, Hoteles de Venezuela incluye la estrategia, difusión
              en canales oficiales y configuración técnica;{" "}
              <strong className="text-[#00C8D4]">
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
                      message={`Hola, deseo información sobre el potenciador "${addon.name}" (${addon.price} USD) para miembros de Hoteles de Venezuela.${addon.id === "addon-meta-ads" ? " Entiendo que el presupuesto de pauta pagada en Meta Ads corre directamente por cuenta de mi establecimiento." : ""}`}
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
              plataforma conectada con reservas directas y 0% comisiones.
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

            {/* Opción destacada: fondo carbón-obsidiana + patrón hexagonal dorado + etiqueta Recomendado */}
            <div
              className="relative overflow-hidden rounded-3xl p-7 sm:p-8 text-white shadow-2xl border border-[#D4AF37]/45 flex flex-col justify-between text-left"
              style={{ background: "linear-gradient(145deg, #0b0711 0%, #170b24 100%)" }}
            >
              <GoldHexArcBackdrop idPrefix="membresias-webapp-cmp" variant="card" />
              <div
                className="absolute top-4 right-5 z-20 px-3.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-[0.18em] text-white shadow-md border border-[#F7E3A1]/30"
                style={{ ...CINZEL_FONT, backgroundColor: MAGENTA }}
              >
                Recomendado
              </div>

              <div className="relative z-10">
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

              <div className="relative z-10 mt-7 pt-4 border-t border-[#D4AF37]/25 flex items-center justify-between gap-2 flex-wrap">
                <p className="text-sm font-black text-[#00C8D4]">
                  Incluida desde HDV Pro · $390/año
                </p>
                <span className="text-[11px] font-bold text-[#F7E3A1]">
                  0% Comisiones · Mantenimiento incluido
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. OBJECIONES RESUELTAS + RECLAMO DE FICHAS + MÉTODOS DE PAGO ── */}
      <section
        className="py-16 sm:py-20 px-4 sm:px-6 border-t border-[#D4AF37]/20"
        style={{ background: "linear-gradient(135deg, #0b0711 0%, #150b21 100%)" }}
      >
        <div className="max-w-5xl mx-auto space-y-10">
          {/* Bloque de Objeciones Resueltas */}
          <div>
            <div className="text-center max-w-2xl mx-auto mb-8">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.18em] bg-[#00C8D4]/15 text-[#00C8D4] border border-[#00C8D4]/30 mb-3">
                <HelpCircle className="w-3.5 h-3.5" />
                Decisiones Claras · Sin Letra Pequeña
              </span>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white">
                Preguntas Frecuentes de Propietarios y Gerentes
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
              {EXECUTIVE_FAQS.map((faq) => (
                <div
                  key={faq.question}
                  className="rounded-2xl p-6 bg-white/[0.05] border border-white/12 backdrop-blur-md"
                >
                  <h3 className="text-sm sm:text-base font-serif font-bold text-white leading-snug">
                    {faq.question}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 mt-2.5 leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Bloque: ¿Tu hotel o posada ya está en la plataforma? */}
          <div className="relative overflow-hidden rounded-3xl p-7 sm:p-10 bg-[#120b1b]/95 border border-[#D4AF37]/30 backdrop-blur-xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center text-left">
            <GoldHexArcBackdrop idPrefix="membresias-claim" variant="card" />
            <div className="relative z-10 lg:col-span-7 space-y-4">
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/35 text-[#F7E3A1] text-[10px] font-bold uppercase tracking-[0.18em]"
                style={CINZEL_FONT}
              >
                <Search className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Reclamo de Fichas en el Directorio</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white leading-tight">
                ¿Tu hotel o posada ya está en la plataforma?
              </h2>
              <p className="text-slate-300 text-sm leading-relaxed">
                Si tu establecimiento ya cuenta con una ficha pre-registrada en{" "}
                <strong className="text-white">Hoteles de Venezuela</strong>, puedes validar tu
                titularidad en minutos para actualizar tarifas, fotografías, enlaces de WhatsApp
                directo y asegurar tu Cupo Fundador con{" "}
                <strong className="text-[#00C8D4]">0% comisiones</strong>.
              </p>
              <div className="flex flex-wrap gap-3 pt-1 text-xs text-slate-300 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#00C8D4]" /> Verificación de titularidad
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-[#D4AF37]" /> Sello Verificado HDV
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#FF0096]" /> Control total del Dashboard
                </span>
              </div>
            </div>

            <div className="relative z-10 lg:col-span-5 flex flex-col gap-3">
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

          {/* Métodos de Pago Internacionales y Nacionales */}
          <div className="rounded-3xl p-7 sm:p-9 bg-white/[0.04] border border-white/12 backdrop-blur-md">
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

      {/* ── CIERRE DE CONVERSIÓN B2B (BOTTOM CTA OFICIAL HDV + MATIZ HEXAGONAL DORADO) ─ */}
      <section className="py-16 px-4 sm:px-6 bg-[#0b0711]">
        <div className="max-w-5xl mx-auto">
          <div
            className="rounded-3xl p-8 sm:p-12 text-center shadow-2xl relative overflow-hidden border border-[#D4AF37]/40"
            style={{ background: `linear-gradient(135deg, ${MAGENTA} 0%, ${PURPLE} 100%)` }}
          >
            <GoldHexArcBackdrop idPrefix="membresias-bottom-cta" variant="banner" />
            <div className="relative z-10 max-w-2xl mx-auto">
              <div className="w-14 h-14 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center mx-auto mb-5">
                <Crown className="w-7 h-7 text-white" />
              </div>

              <h2 className="text-2xl sm:text-4xl font-serif font-bold text-white leading-tight">
                Asegura tu posición en la red hotelera líder de Venezuela
              </h2>
              <p className="text-white/92 text-sm sm:text-base mt-3 mb-8 leading-relaxed">
                Conversa directo con nuestro equipo comercial para activar tu membresía anual (
                <strong>Esencial $180</strong>, <strong>Pro Cupo Fundador $390</strong> o{" "}
                <strong>Elite $790</strong>) y recibir reservas directas con{" "}
                <strong>0% comisiones</strong>.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
                <B2BWhatsAppLeadButton
                  originClick={`Membresias · Cierre WhatsApp Comercial${appliedCoupon ? ` · Cupón ${appliedCoupon.code}` : ""}`}
                  whatsappNumber={OFFICIAL_WHATSAPP_NUMBER}
                  message={`Hola, deseo hablar con el equipo comercial de Hoteles de Venezuela para activar mi Membresía Anual (Esencial $180, Pro Cupo Fundador $390 o Elite $790 · 0% comisiones).${appliedCoupon ? ` Cuento con el cupón "${appliedCoupon.code}" (${appliedCoupon.label}).` : ""}`}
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

      {/* ── STICKY CTA MÓVIL (CONVERSIÓN MOBILE-FIRST SIN OBSTRUIR) ──────── */}
      <div className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-[#0b0711]/95 border-t border-[#D4AF37]/30 backdrop-blur-xl px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 text-left">
            <p className="text-[10px] font-black uppercase tracking-wider text-[#00C8D4] truncate">
              {activeSelectedPlan.name} · 0% Comisiones
            </p>
            <p className="text-sm font-black text-white tabular-nums">
              ${getDiscountedPrice(activeSelectedPlan.annualPriceUsd)} / año
            </p>
          </div>
          <B2BWhatsAppLeadButton
            originClick={`Membresias · Sticky Mobile · ${activeSelectedPlan.name}`}
            whatsappNumber={OFFICIAL_WHATSAPP_NUMBER}
            message={buildPlanWhatsAppMessage(activeSelectedPlan)}
            className="px-4 py-2.5 rounded-xl font-black text-xs text-white shrink-0 flex items-center gap-1.5 shadow-lg cursor-pointer"
            style={{ background: `linear-gradient(135deg, ${MAGENTA} 0%, ${PURPLE} 100%)` }}
          >
            <span>{activeSelectedPlan.cta}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </B2BWhatsAppLeadButton>
        </div>
      </div>
    </div>
  );
}
