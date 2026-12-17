export type MembershipBillingCycle = "annual" | "monthly";

export interface MembershipPlanCatalogItem {
  id: string;
  tierLabel: string;
  name: string;
  shortName: string;
  monthlyPriceUsd: number;
  annualPriceUsd: number;
  annualMonthlyEquivalent: string;
  annualSavingsUsd: number;
  dailyHighlight?: string;
  badgeText?: string;
  recommended?: boolean;
  dailyPlan?: boolean;
  elite?: boolean;
  accentColor: string;
  iconKey: "globe" | "building" | "smartphone" | "crown";
  roiNote: string;
  summary: string;
  features: string[];
  cta: string;
}

export const MEMBERSHIP_PLANS_CATALOG: MembershipPlanCatalogItem[] = [
  {
    id: "hdv-esencial",
    tierLabel: "Plan 1 · Presencia Verificada",
    name: "HDV Esencial",
    shortName: "HDV Esencial",
    monthlyPriceUsd: 19,
    annualPriceUsd: 180,
    annualMonthlyEquivalent: "Equivale a $15/mes",
    annualSavingsUsd: 48,
    accentColor: "#00C8D4",
    iconKey: "globe",
    roiNote:
      "Recuperas toda la inversión anual con tu primera reserva directa sin comisiones OTA.",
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
    cta: "Activar Esencial",
  },
  {
    id: "hdv-hoteles-3y4",
    tierLabel: "Plan 2 · Espacio Publicitario Directo",
    name: "HDV Hoteles 3 y 4★ · $1 Diario",
    shortName: "HDV Hoteles 3 y 4★",
    monthlyPriceUsd: 35,
    annualPriceUsd: 365,
    annualMonthlyEquivalent: "Equivale a ~$30.42/mes · $1 diario",
    annualSavingsUsd: 55,
    dailyHighlight: "$1 diario",
    badgeText: "$1 Diario · Hoteles 3 y 4★",
    dailyPlan: true,
    accentColor: "#00C8D4",
    iconKey: "building",
    roiNote:
      "Espacio publicitario económico de presencia directa pensado para hoteles 3 y 4 estrellas que buscan consultas directas por WhatsApp.",
    summary:
      "Presencia comercial directa y económica por $1 diario en modalidad anual: visibilidad en categoría Hoteles 3 y 4★ y captación directa sin comisiones.",
    features: [
      "Ficha verificada con identidad completa del hotel",
      "Mapa interactivo con geolocalización y referencia de llegada",
      "Galería de fotos HD y atributos clave del establecimiento",
      "Botón directo a WhatsApp (0% comisiones por reserva)",
      "Visibilidad en la categoría Hoteles 3 y 4★ en búsquedas clave",
      "Panel base de seguimiento de leads y CRM WhatsApp",
    ],
    cta: "Activar Plan $1 Diario",
  },
  {
    id: "hdv-pro-fundador",
    tierLabel: "Plan 3 · 50 Cupos Fundadores",
    name: "HDV Pro · Cupo Fundador",
    shortName: "HDV Pro Fundador",
    monthlyPriceUsd: 39,
    annualPriceUsd: 390,
    annualMonthlyEquivalent: "Equivale a $32.50/mes",
    annualSavingsUsd: 78,
    badgeText: "Recomendado · Cupo Fundador",
    recommended: true,
    accentColor: "#FF0096",
    iconKey: "smartphone",
    roiNote:
      "El plan más rentable: se paga solo con 2 reservas directas frente al 15%–20% de las OTAs.",
    summary:
      "Tu ecosistema hotelero completo con Aplicación Web Propia, Dashboard Ejecutivo integral y prioridad en tu destino bajo cupo fundador.",
    features: [
      "Todo lo incluido en HDV Esencial y Hoteles 3 y 4★",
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
    tierLabel: "Plan 4 · Posicionamiento Total",
    name: "HDV Elite · Corporativo",
    shortName: "HDV Elite",
    monthlyPriceUsd: 79,
    annualPriceUsd: 790,
    annualMonthlyEquivalent: "Equivale a $65.83/mes",
    annualSavingsUsd: 158,
    badgeText: "ELITE · Boutique & Resorts",
    elite: true,
    accentColor: "#9B00CC",
    iconKey: "crown",
    roiNote:
      "Pensado para propiedades de alto ticket que buscan dominar portada nacional, Google y captación directa.",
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

export function getPlanPriceForCycle(
  plan: MembershipPlanCatalogItem,
  cycle: MembershipBillingCycle
): number {
  return cycle === "annual" ? plan.annualPriceUsd : plan.monthlyPriceUsd;
}
