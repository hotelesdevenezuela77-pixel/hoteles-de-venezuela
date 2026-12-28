import { Link } from "wouter";
import { MapPin, Star, Wifi, Car, Waves, Utensils, TreePine, Dumbbell, Sparkles, Phone, BarChart3, Award, Calendar, Megaphone, Zap, Droplets, ShieldCheck, Heart, Eye } from "lucide-react";
import { TrackedWhatsAppButton } from "./TrackedWhatsAppButton";
import { parseServicesList, getAmenityLabel, getRealEstablishmentBadgesAndTags } from "@/lib/amenitiesList";
import {
  shouldRenderFeaturedCardStyle,
  useFeaturedCardExceptions,
} from "@/lib/featuredCardPolicy";
import {
  getExcellenceSealAward,
  useExcellenceSeals,
} from "@/lib/excellenceSealStore";
import { ExcellenceSealBadge } from "@/components/shared/ExcellenceSealBadge";
import { optimizeImageUrl } from "@/lib/utils";
import { OFFICIAL_WHATSAPP_NUMBER } from "@/config/whatsapp";
import {
  extractThemeParkZooMetadata,
  hasVerifiedDirectContact,
  isThemeParkOrZoo,
  THEME_PARK_ZOO_ESTADO_META,
  THEME_PARK_ZOO_SUBTIPO_LABELS,
} from "@/types/zooAquarium";

export interface Establishment {
  id: number;
  slug: string;
  name: string;
  description: string;
  address: string;
  phone: string;
  whatsapp: string;
  website: string;
  category_name?: string;
  category_slug?: string;
  destination_name?: string;
  destination_slug?: string;
  primary_image?: string;
  rating_avg: number;
  review_count: number;
  price_level: string;
  price_min?: number | string | null;
  base_price?: number | string | null;
  price?: number | string | null;
  is_featured: boolean;
  services: string;
  membership_tier: string;
  has_hdv_seal?: boolean;
  has_power_plant?: boolean;
  has_water_247?: boolean;
  has_starlink?: boolean;
  is_pet_friendly?: boolean;
  key_service_pills?: string[];
  badges?: {
    has_power_plant?: boolean;
    has_water_247?: boolean;
    has_starlink?: boolean;
    is_pet_friendly?: boolean;
    has_hdv_seal?: boolean;
  };
  features?: any;
  homepage_priority?: number | null;
  has_reservations_enabled?: boolean;
  is_ads_enabled?: boolean;
  category_metadata?: unknown;
}

const tierConfig: Record<string, { label: string; color: string; bgColor: string }> = {
  diamante: { label: "Diamante", color: "text-white", bgColor: "bg-gradient-to-r from-purple-500 to-pink-500" },
  oro: { label: "Oro", color: "text-white", bgColor: "bg-gradient-to-r from-yellow-500 to-amber-500" },
  plata: { label: "Plata", color: "text-white", bgColor: "bg-gradient-to-r from-slate-400 to-slate-500" },
  bronce: { label: "Bronce", color: "text-white", bgColor: "bg-gradient-to-r from-orange-600 to-orange-700" },
  basico: { label: "", color: "", bgColor: "" },
};

const serviceIcons: Record<string, React.ReactNode> = {
  wifi: <Wifi className="w-3.5 h-3.5" />,
  estacionamiento: <Car className="w-3.5 h-3.5" />,
  piscina: <Waves className="w-3.5 h-3.5" />,
  restaurante: <Utensils className="w-3.5 h-3.5" />,
  jardin: <TreePine className="w-3.5 h-3.5" />,
  gimnasio: <Dumbbell className="w-3.5 h-3.5" />,
  spa: <Sparkles className="w-3.5 h-3.5" />,
};

function parseServices(services: string | null): string[] {
  return parseServicesList(services);
}

/**
 * Verifica si el establecimiento tiene activada explícitamente la opción de mostrar tarifas oficiales verificadas.
 * Por defecto está desactivada (false) para que toda la plataforma arranque desde cero en modo "Tarifa directa a consultar".
 */
export function isOfficialPriceEnabled(est?: {
  id?: number | string | null;
  slug?: string | null;
  show_official_prices?: boolean | null;
  features?: any;
} | null): boolean {
  if (!est) return false;
  if (est.show_official_prices === true) return true;
  if (est.features?.commercial?.show_official_prices === true) return true;
  if (typeof window !== "undefined") {
    const keyBySlug = est.slug ? localStorage.getItem(`hdv_show_official_prices_${est.slug}`) : null;
    const keyById = est.id ? localStorage.getItem(`hdv_show_official_prices_${est.id}`) : null;
    if (keyBySlug === "true" || keyById === "true") return true;
  }
  return false;
}

/**
 * Devuelve únicamente el precio numérico real si el propietario activó explícitamente la visualización de tarifas oficiales.
 * Mientras no esté activado, devuelve null para mostrar el modo estándar "Tarifa directa a consultar".
 */
export function getRealEstablishmentPrice(est?: {
  id?: number | string | null;
  slug?: string | null;
  show_official_prices?: boolean | null;
  features?: any;
  price_min?: number | string | null;
  base_price?: number | string | null;
  price?: number | string | null;
  price_level?: string | null;
} | null): number | null {
  if (!est || !isOfficialPriceEnabled(est)) return null;
  const candidates = [est.price_min, est.base_price, est.price];
  for (const val of candidates) {
    if (typeof val === "number" && val > 0) return val;
    if (typeof val === "string" && /^\d+(\.\d+)?$/.test(val.trim())) {
      const parsed = parseFloat(val.trim());
      if (parsed > 0) return parsed;
    }
  }
  if (typeof est.price_level === "string") {
    const clean = est.price_level.trim();
    if (/^\d+(\.\d+)?$/.test(clean)) {
      const parsed = parseFloat(clean);
      if (parsed > 0) return parsed;
    }
  }
  return null;
}

export function getVirtualPrice(est: { id: number; price_level?: string; price_min?: number | string | null; base_price?: number | string | null; price?: number | string | null }) {
  return getRealEstablishmentPrice(est);
}

export function EstablishmentCard({
  establishment,
  isComparing = false,
  onCompareToggle,
  isPriority: isPriorityProp = false
}: {
  establishment: Establishment;
  isComparing?: boolean;
  onCompareToggle?: () => void;
  isPriority?: boolean;
}) {
  const placeholderImage = "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=600&auto=format&fit=crop";
  const tier = tierConfig[establishment.membership_tier?.toLowerCase()] || tierConfig.basico;
  const isThemeParkZoo = isThemeParkOrZoo(establishment);
  const themeParkMeta = isThemeParkZoo ? extractThemeParkZooMetadata(establishment) : null;
  const hasDirectContact = hasVerifiedDirectContact(establishment);
  const realTags = getRealEstablishmentBadgesAndTags(establishment);
  const services = isThemeParkZoo && themeParkMeta
    ? themeParkMeta.destacados_clave
    : realTags.displayPills;
  const hasAnyOperationalBadge = isThemeParkZoo
    ? Boolean(themeParkMeta && themeParkMeta.insignias_destacadas.length > 0)
    : realTags.hasPowerPlant || realTags.hasWater247 || realTags.hasStarlink || realTags.isPetFriendly;
  const realPrice = isThemeParkZoo ? null : getRealEstablishmentPrice(establishment);
  const featuredExceptions = useFeaturedCardExceptions();
  const excellenceSeals = useExcellenceSeals();
  const excellenceAward = getExcellenceSealAward(establishment, excellenceSeals);
  const isPriority = shouldRenderFeaturedCardStyle(establishment, {
    isPriority: isPriorityProp,
    exceptions: featuredExceptions,
  });

  const wrapperClass = isPriority
    ? "priority-glow-card group shadow-md hover:shadow-2xl hover:shadow-[#FF0096]/10 transition-all duration-300"
    : "group bg-white rounded-3xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 border border-gray-100 flex flex-col h-full justify-between";

  return (
    <div className={wrapperClass}>
      <div className={isPriority ? "priority-glow-card-inner bg-gradient-to-br from-[#0e011f] to-[#1a0533] text-white flex flex-col h-full justify-between" : "flex flex-col h-full justify-between w-full h-full"}>
        <div>
          {/* Image Section */}
          <div className="relative h-52 overflow-hidden bg-gray-100">
            <img
              src={optimizeImageUrl(establishment.primary_image || placeholderImage, 600)}
              alt={establishment.name}
              className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-500"
              loading="lazy"
              width="600"
              height="208"
              onError={(e) => {
                (e.target as HTMLImageElement).src = placeholderImage;
              }}
            />

            {/* Gradient Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

            {/* Price Tag / Estado Operativo (para Zoológicos, Acuarios y Parques Temáticos omite tarifa por noche) */}
            {isThemeParkZoo && themeParkMeta ? (
              <div className="absolute bottom-3 left-4 bg-[#0e011f]/85 backdrop-blur-md border border-[#00C8D4]/40 text-white px-3 py-1.5 rounded-xl text-[10px] font-black shadow-md flex items-center gap-1.5 z-10 select-none">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: THEME_PARK_ZOO_ESTADO_META[themeParkMeta.estado_operativo].dotColor }}
                />
                <span>
                  {THEME_PARK_ZOO_SUBTIPO_LABELS[themeParkMeta.subtipo]} ·{" "}
                  {THEME_PARK_ZOO_ESTADO_META[themeParkMeta.estado_operativo].shortLabel}
                </span>
              </div>
            ) : realPrice !== null ? (
              <div className="absolute bottom-3 left-4 bg-slate-900/80 backdrop-blur-md border border-white/10 text-white px-3 py-1.5 rounded-xl text-[11px] font-black shadow-md flex items-center gap-1 z-10 select-none">
                Desde <span className="text-[#00C8D4] text-xs font-black">${realPrice}</span> / noche
              </div>
            ) : (
              <div className="absolute bottom-3 left-4 bg-slate-900/85 backdrop-blur-md border border-[#00C8D4]/30 text-white px-3 py-1.5 rounded-xl text-[10px] font-black shadow-md flex items-center gap-1.5 z-10 select-none">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00C8D4]" />
                <span>Tarifa directa a consultar</span>
              </div>
            )}

            {/* Top Badges */}
            <div className="absolute top-4 left-4 flex flex-col gap-2">
              {tier.label && (
                <span className={`px-3 py-1 ${tier.bgColor} ${tier.color} text-[10px] font-black uppercase tracking-wider rounded-full shadow-md flex items-center gap-1`}>
                  <Sparkles className="w-3 h-3" />
                  {tier.label}
                </span>
              )}
              {establishment.category_name && (
                <span className="px-3.5 py-1.5 bg-white/20 backdrop-blur-md border border-white/20 text-white text-[10px] font-black uppercase tracking-wider rounded-full shadow-md flex items-center">
                  {establishment.category_name}
                </span>
              )}
            </div>

            {/* Sellos Oficiales HDV (Verificado y/o Certificado de Excelencia 2027) */}
            {(establishment.has_hdv_seal || excellenceAward) && (
              <div className="absolute bottom-2.5 right-2.5 flex items-end gap-1.5 z-10 pointer-events-none">
                {establishment.has_hdv_seal && (
                  <img
                    src="/images/sello-hdv.png"
                    alt="Sello de Calidad Hoteles de Venezuela"
                    className="w-12 h-12 object-contain drop-shadow-md"
                    loading="lazy"
                    width="48"
                    height="48"
                  />
                )}
                {excellenceAward && (
                  <ExcellenceSealBadge
                    award={excellenceAward}
                    variant="card-emblem"
                    className="w-14 h-14"
                  />
                )}
              </div>
            )}

            {/* Compare Checkbox */}
            {onCompareToggle && (
              <div className="absolute top-4 right-4 flex gap-2">
                <label className="flex items-center gap-1.5 bg-white/20 backdrop-blur-md border border-white/20 hover:bg-white/30 transition-all px-3 py-1.5 rounded-full text-white text-[10px] font-bold cursor-pointer shadow-md">
                  <input
                    type="checkbox"
                    checked={isComparing}
                    onChange={onCompareToggle}
                    className="hidden"
                  />
                  <BarChart3 className={`w-3.5 h-3.5 ${isComparing ? "text-white animate-pulse" : "text-white/60"}`} />
                  <span>Comparador</span>
                </label>
              </div>
            )}
          </div>

          {/* Content Section */}
          <div className="p-5 flex-1 flex flex-col">
            {/* Title & Location with Seal */}
            <div className="flex flex-col mb-2">
              <h3 className={`font-black text-lg transition-colors line-clamp-1 leading-tight ${isPriority ? "text-white group-hover:text-brand-turquesa" : "text-gray-800 group-hover:text-brand-magenta"}`}>
                {establishment.name}
              </h3>

              <div className="flex items-center gap-1 text-xs mt-1">
                <MapPin className="w-3.5 h-3.5 text-brand-turquesa shrink-0" />
                <span className={`truncate ${isPriority ? "text-gray-300" : "text-gray-400"}`}>{establishment.destination_name || establishment.address || "Venezuela"}</span>
              </div>

              {/* Insignias Operativas Reales (Target específico para Zoológicos/Parques o badges hoteleros) */}
              {hasAnyOperationalBadge && (
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {isThemeParkZoo && themeParkMeta ? (
                    themeParkMeta.insignias_destacadas.slice(0, 4).map((badgeLabel) => (
                      <span
                        key={badgeLabel}
                        className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider flex items-center gap-1 border ${isPriority
                          ? "bg-[#00C8D4]/20 border-[#00C8D4]/35 text-[#00C8D4]"
                          : "bg-cyan-50 border border-cyan-200 text-cyan-800"
                          }`}
                      >
                        <Sparkles className="w-2.5 h-2.5 shrink-0" />
                        {badgeLabel}
                      </span>
                    ))
                  ) : (
                    <>
                      {realTags.hasPowerPlant && (
                        <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider flex items-center gap-1 border ${isPriority
                          ? "bg-amber-500/20 border-amber-500/35 text-amber-300"
                          : "bg-amber-50 border border-amber-200 text-amber-800"
                          }`} title="Generador de energía continua respaldado 24/7">
                          <Zap className="w-3 h-3 text-amber-500 fill-amber-400 shrink-0" />
                          Planta Eléctrica
                        </span>
                      )}

                      {realTags.hasWater247 && (
                        <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider flex items-center gap-1 border ${isPriority
                          ? "bg-cyan-500/20 border-cyan-500/35 text-cyan-300"
                          : "bg-cyan-50 border border-cyan-200 text-cyan-800"
                          }`} title="Suministro de agua garantizado por tanque y sistema propio">
                          <Droplets className="w-3 h-3 text-cyan-500 fill-cyan-400 shrink-0" />
                          Agua 24/7
                        </span>
                      )}

                      {realTags.hasStarlink && (
                        <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider flex items-center gap-1 border ${isPriority
                          ? "bg-emerald-500/20 border-emerald-500/35 text-emerald-300"
                          : "bg-emerald-50 border border-emerald-200 text-emerald-800"
                          }`} title="Internet de alta velocidad vía satélite Starlink">
                          <Wifi className="w-3 h-3 text-emerald-500 shrink-0" />
                          Starlink
                        </span>
                      )}

                      {realTags.isPetFriendly && (
                        <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider flex items-center gap-1 border ${isPriority
                          ? "bg-pink-500/20 border-pink-500/35 text-pink-300"
                          : "bg-pink-50 border border-pink-200 text-pink-800"
                          }`} title="Admite mascotas">
                          <Heart className="w-3 h-3 text-pink-500 fill-pink-400 shrink-0" />
                          Pet Friendly
                        </span>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* Status Badges Row (Sello HDV, Reservas, Ads) */}
              {(establishment.has_hdv_seal || establishment.has_reservations_enabled || establishment.is_ads_enabled) && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {establishment.has_hdv_seal && (
                    <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border flex items-center gap-1 shrink-0 ${isPriority
                      ? "bg-[#FF0096]/20 border-[#FF0096]/30 text-white"
                      : "bg-[#FF0096]/10 border border-[#FF0096]/25 text-[#FF0096]"
                      }`}>
                      <Award className="w-3 h-3 shrink-0" />
                      SELLO HDV
                    </span>
                  )}
                  {establishment.has_reservations_enabled && (
                    <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border flex items-center gap-1 shrink-0 ${isPriority
                      ? "bg-[#00C8D4]/20 border-[#00C8D4]/35 text-[#00C8D4]"
                      : "bg-[#00C8D4]/10 border border-[#00C8D4]/25 text-[#00C8D4]"
                      }`}>
                      <Calendar className="w-3 h-3 shrink-0" />
                      Reservas
                    </span>
                  )}
                  {establishment.is_ads_enabled && (
                    <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border flex items-center gap-1 shrink-0 ${isPriority
                      ? "bg-[#9B00CC]/20 border-[#9B00CC]/30 text-purple-350"
                      : "bg-[#9B00CC]/10 border border-[#9B00CC]/25 text-[#9B00CC]"
                      }`}>
                      <Megaphone className="w-3 h-3 shrink-0" />
                      Ads
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Rating — Valoración de Google */}
            {typeof establishment.rating_avg === "number" &&
              Number.isFinite(establishment.rating_avg) &&
              establishment.rating_avg > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 mb-3">
                <div
                  className={`flex items-center gap-1 px-2 py-0.5 rounded-lg border ${isPriority ? "bg-amber-500/10 border-amber-500/20 text-amber-300" : "bg-amber-50 text-amber-700 border border-amber-100"}`}
                  title="Valoración de Google verificada por Hoteles de Venezuela"
                >
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                  <span className="font-extrabold text-xs tabular-nums">{establishment.rating_avg.toFixed(1)}</span>
                </div>
                <span className={`text-[10px] font-bold ${isPriority ? "text-slate-300" : "text-slate-500"}`}>
                  Valoración de Google
                </span>
                {establishment.review_count > 0 && (
                  <span className="text-[11px] font-bold text-gray-400">
                    ({establishment.review_count} reseña{establishment.review_count !== 1 ? "s" : ""})
                  </span>
                )}
              </div>
            )}

            {/* Services/Amenities Reales */}
            {services.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-3">
                {services.slice(0, 4).map((service, i) => (
                  <span
                    key={i}
                    className={`flex items-center gap-1 px-2.5 py-0.5 text-[10px] rounded-full font-medium max-w-[165px] ${isPriority ? "bg-white/10 text-white/85 border border-white/15" : "bg-gray-50 text-gray-600 border border-gray-200"}`}
                    title={getAmenityLabel(service)}
                  >
                    {serviceIcons[service.toLowerCase()] || <Sparkles className="w-3 h-3 text-brand-magenta shrink-0" />}
                    <span className="truncate">{getAmenityLabel(service)}</span>
                  </span>
                ))}
                {services.length > 4 && (
                  <span className={`px-2 py-0.5 text-[10px] rounded-full font-bold ${isPriority ? "bg-white/10 text-white/60 border border-white/15" : "bg-gray-50 text-gray-500 border border-gray-200"}`}>
                    +{services.length - 4}
                  </span>
                )}
              </div>
            )}

            {/* Description */}
            {establishment.description && (
              <p className={`text-xs leading-relaxed line-clamp-2 ${isPriority ? "text-gray-400" : "text-gray-400"}`}>
                {establishment.description}
              </p>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="px-5 pb-5">
          <div className={`flex flex-col gap-2.5 pt-4 border-t mt-4 ${isPriority ? "border-white/10" : "border-gray-50"}`}>
            {/* 1. Botón Principal WhatsApp (oculto en Zoológicos/Parques sin WhatsApp/teléfono verificado) */}
            {(!isThemeParkZoo || hasDirectContact) && (
              <TrackedWhatsAppButton
                whatsappNumber={establishment.whatsapp || establishment.phone || OFFICIAL_WHATSAPP_NUMBER}
                establishmentId={establishment.id}
                establishmentName={establishment.name}
                establishmentSlug={establishment.slug}
                buttonLocation="whatsapp_establecimiento_catalogo"
                customMessage={
                  isThemeParkZoo
                    ? `Hola! Vi a ${establishment.name} en Hoteles de Venezuela (hotelesdevenezuela.com) y me gustaría consultar horarios y detalles de visita.`
                    : `Hola! Vi a ${establishment.name} en Hoteles de Venezuela (hotelesdevenezuela.com) y me gustaría consultar precio y disponibilidad directa.`
                }
                isPriority={true}
                className="w-full !bg-[#25D366] hover:!bg-[#1ebe57] text-white font-black text-xs py-3 px-4 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-[#25D366]/30 transition-all hover:scale-[1.02] active:scale-98 cursor-pointer uppercase tracking-wider animate-whatsapp-priority"
              >
                <span>{isThemeParkZoo ? "Consultar horarios por WhatsApp" : "Consultar precio por WhatsApp"}</span>
                <span className="w-2 h-2 rounded-full bg-white animate-ping" />
              </TrackedWhatsAppButton>
            )}

            {/* 2. Segundo Botón Debajo: Ver Ficha */}
            <Link href={`/establecimiento/${establishment.slug}`} className="w-full">
              <button className="w-full bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white font-black text-xs py-3 px-4 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-[#FF0096]/20 transition-all hover:scale-[1.02] active:scale-98 cursor-pointer uppercase tracking-wider">
                <Eye className="w-3.5 h-3.5 text-[#00C8D4]" />
                <span>{isThemeParkZoo ? "Ver Ficha y Hospedaje Cercano" : "Ver Ficha y Reservar"}</span>
              </button>
            </Link>

            {/* CRO Guarantee Micro-Badge */}
            <div className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl border text-[10px] font-black ${isPriority
              ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
              : "bg-emerald-50 border-emerald-200 text-emerald-700"
              }`}>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>
                {isThemeParkZoo
                  ? "Guía Oficial HDV · Hospedajes Cercanos 0% Comisión"
                  : "0% Comisión · Trato Directo con Propietario"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
export function EstablishmentListItem({
  establishment,
  isComparing = false,
  onCompareToggle,
  isPriority: isPriorityProp = false
}: {
  establishment: Establishment;
  isComparing?: boolean;
  onCompareToggle?: () => void;
  isPriority?: boolean;
}) {
  const placeholderImage = "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=600&auto=format&fit=crop";
  const tier = tierConfig[establishment.membership_tier?.toLowerCase()] || tierConfig.basico;
  const isThemeParkZoo = isThemeParkOrZoo(establishment);
  const themeParkMeta = isThemeParkZoo ? extractThemeParkZooMetadata(establishment) : null;
  const hasDirectContact = hasVerifiedDirectContact(establishment);
  const realTags = getRealEstablishmentBadgesAndTags(establishment);
  const services = isThemeParkZoo && themeParkMeta
    ? themeParkMeta.destacados_clave
    : realTags.displayPills;
  const hasAnyOperationalBadge = isThemeParkZoo
    ? Boolean(themeParkMeta && themeParkMeta.insignias_destacadas.length > 0)
    : realTags.hasPowerPlant || realTags.hasWater247 || realTags.hasStarlink || realTags.isPetFriendly;
  const realPrice = isThemeParkZoo ? null : getRealEstablishmentPrice(establishment);
  const featuredExceptions = useFeaturedCardExceptions();
  const excellenceSeals = useExcellenceSeals();
  const excellenceAward = getExcellenceSealAward(establishment, excellenceSeals);
  const isPriority = shouldRenderFeaturedCardStyle(establishment, {
    isPriority: isPriorityProp,
    exceptions: featuredExceptions,
  });

  const wrapperClass = isPriority
    ? "priority-glow-card group shadow-md hover:shadow-2xl hover:shadow-[#FF0096]/10 transition-all duration-300 w-full"
    : "group flex flex-col md:flex-row bg-white rounded-3xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 border border-gray-100 p-2 md:p-3 gap-6 w-full";

  const containerClass = isPriority
    ? "priority-glow-card-inner bg-gradient-to-br from-[#0e011f] to-[#1a0533] text-white p-2 md:p-3 flex flex-col md:flex-row gap-4 md:gap-6 h-full w-full items-stretch"
    : "flex flex-col md:flex-row gap-4 md:gap-6 w-full h-full items-stretch";

  return (
    <div className={wrapperClass}>
      <div className={containerClass}>
        {/* Image Section */}
        <div className="relative w-full md:w-72 lg:w-80 h-56 md:h-auto min-h-[220px] shrink-0 rounded-2xl overflow-hidden bg-gray-900">
          <img
            src={optimizeImageUrl(establishment.primary_image || placeholderImage, 600)}
            alt={establishment.name}
            className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-500"
            loading="lazy"
            width="600"
            height="224"
            onError={(e) => {
              (e.target as HTMLImageElement).src = placeholderImage;
            }}
          />

          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />

          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-2 z-10">
            {tier.label && (
              <span className={`px-3 py-1 ${tier.bgColor} ${tier.color} text-[10px] font-black uppercase tracking-wider rounded-full shadow shadow-black/20 flex items-center gap-1`}>
                <Sparkles className="w-3 h-3" />
                {tier.label}
              </span>
            )}
          </div>

          {/* Sellos Oficiales HDV (Vista Lista) */}
          {(establishment.has_hdv_seal || excellenceAward) && (
            <div className="absolute bottom-2.5 right-2.5 flex items-end gap-1.5 z-10 pointer-events-none">
              {establishment.has_hdv_seal && (
                <img
                  src="/images/sello-hdv.png"
                  alt="Sello de Calidad Hoteles de Venezuela"
                  className="w-11 h-11 object-contain drop-shadow-md"
                  loading="lazy"
                  width="44"
                  height="44"
                />
              )}
              {excellenceAward && (
                <ExcellenceSealBadge
                  award={excellenceAward}
                  variant="card-emblem"
                  className="w-13 h-13"
                />
              )}
            </div>
          )}

          {/* Compare Checkbox */}
          {onCompareToggle && (
            <div className="absolute top-3 right-3 flex gap-2 z-10">
              <label className="flex items-center gap-1.5 bg-white/20 backdrop-blur-md border border-white/20 hover:bg-white/30 transition-all px-3 py-1.5 rounded-full text-white text-[10px] font-bold cursor-pointer shadow-md">
                <input
                  type="checkbox"
                  checked={isComparing}
                  onChange={onCompareToggle}
                  className="hidden"
                />
                <BarChart3 className={`w-3.5 h-3.5 ${isComparing ? "text-white animate-pulse" : "text-white/60"}`} />
                <span>Comparador</span>
              </label>
            </div>
          )}
        </div>

        {/* Content Section */}
        <div className="flex-1 flex flex-col justify-between py-1 md:py-2 text-left">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-2">
              <div>
                <div className="flex items-center gap-2">
                  {establishment.category_name && (
                    <span className={`text-[10px] font-extrabold uppercase tracking-wider ${isPriority ? "text-[#00C8D4]" : "text-[#00C8D4]"}`}>
                      {establishment.category_name}
                    </span>
                  )}
                </div>
                <h3 className={`font-black text-xl transition-colors mt-1 ${isPriority ? "text-white group-hover:text-[#00C8D4]" : "text-gray-800 group-hover:text-brand-magenta"}`}>
                  {establishment.name}
                </h3>
                <div className="flex items-center gap-1 text-xs mt-1">
                  <MapPin className="w-3.5 h-3.5 text-brand-turquesa shrink-0" />
                  <span className={isPriority ? "text-gray-300" : "text-gray-400"}>{establishment.destination_name || establishment.address || "Venezuela"}</span>
                </div>

                {/* Insignias Operativas Reales en Vista Lista */}
                {hasAnyOperationalBadge && (
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {realTags.hasPowerPlant && (
                      <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider flex items-center gap-1 border ${isPriority
                        ? "bg-amber-500/20 border-amber-500/35 text-amber-300"
                        : "bg-amber-50 border border-amber-200 text-amber-800"
                        }`}>
                        <Zap className="w-3 h-3 text-amber-500 fill-amber-400 shrink-0" />
                        Planta Eléctrica
                      </span>
                    )}
                    {realTags.hasWater247 && (
                      <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider flex items-center gap-1 border ${isPriority
                        ? "bg-cyan-500/20 border-cyan-500/35 text-cyan-300"
                        : "bg-cyan-50 border border-cyan-200 text-cyan-800"
                        }`}>
                        <Droplets className="w-3 h-3 text-cyan-500 fill-cyan-400 shrink-0" />
                        Agua 24/7
                      </span>
                    )}
                    {realTags.hasStarlink && (
                      <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider flex items-center gap-1 border ${isPriority
                        ? "bg-emerald-500/20 border-emerald-500/35 text-emerald-300"
                        : "bg-emerald-50 border border-emerald-200 text-emerald-800"
                        }`}>
                        <Wifi className="w-3 h-3 text-emerald-500 shrink-0" />
                        Starlink
                      </span>
                    )}
                    {realTags.isPetFriendly && (
                      <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider flex items-center gap-1 border ${isPriority
                        ? "bg-pink-500/20 border-pink-500/35 text-pink-300"
                        : "bg-pink-50 border border-pink-200 text-pink-800"
                        }`}>
                        <Heart className="w-3 h-3 text-pink-500 fill-pink-400 shrink-0" />
                        Pet Friendly
                      </span>
                    )}
                  </div>
                )}

                {/* Status Badges Row (Sello HDV, Reservas, Ads) */}
                {(establishment.has_hdv_seal || establishment.has_reservations_enabled || establishment.is_ads_enabled) && (
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {establishment.has_hdv_seal && (
                      <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border flex items-center gap-1 shrink-0 ${isPriority
                        ? "bg-[#FF0096]/20 border-[#FF0096]/40 text-white"
                        : "bg-[#FF0096]/10 border border-[#FF0096]/25 text-[#FF0096]"
                        }`}>
                        <Award className="w-3 h-3 shrink-0" />
                        SELLO HDV
                      </span>
                    )}
                    {establishment.has_reservations_enabled && (
                      <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border flex items-center gap-1 shrink-0 ${isPriority
                        ? "bg-[#00C8D4]/20 border-[#00C8D4]/40 text-[#00C8D4]"
                        : "bg-[#00C8D4]/10 border border-[#00C8D4]/25 text-[#00C8D4]"
                        }`}>
                        <Calendar className="w-3 h-3 shrink-0" />
                        Reservas
                      </span>
                    )}
                    {establishment.is_ads_enabled && (
                      <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border flex items-center gap-1 shrink-0 ${isPriority
                        ? "bg-[#9B00CC]/20 border-[#9B00CC]/40 text-purple-300"
                        : "bg-[#9B00CC]/10 border border-[#9B00CC]/25 text-[#9B00CC]"
                        }`}>
                        <Megaphone className="w-3 h-3 shrink-0" />
                        Ads
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Rating & Price */}
              <div className="flex flex-col items-end gap-1.5 shrink-0 self-start">
                {typeof establishment.rating_avg === "number" &&
                  Number.isFinite(establishment.rating_avg) &&
                  establishment.rating_avg > 0 && (
                  <div
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-xl border ${isPriority ? "bg-amber-500/10 border-amber-500/20 text-amber-300" : "bg-amber-50 text-amber-700 border border-amber-100"}`}
                    title="Valoración de Google verificada por Hoteles de Venezuela"
                  >
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400 shrink-0" />
                    <span className="font-black text-sm tabular-nums">{establishment.rating_avg.toFixed(1)}</span>
                    <span className={`text-[10px] font-bold ${isPriority ? "text-slate-200" : "text-slate-600"}`}>
                      Valoración de Google
                    </span>
                    {establishment.review_count > 0 && (
                      <span className={`text-[10px] font-bold ${isPriority ? "text-amber-400" : "text-amber-600"}`}>
                        ({establishment.review_count})
                      </span>
                    )}
                  </div>
                )}
                {realPrice !== null ? (
                  <div className={`text-[10px] font-bold ${isPriority ? "text-gray-300" : "text-gray-500"}`}>
                    Desde <span className={`text-xs font-black ${isPriority ? "text-[#00C8D4]" : "text-brand-magenta"}`}>${realPrice}</span> / noche
                  </div>
                ) : (
                  <div className={`text-[10px] font-black px-2.5 py-1 rounded-lg border ${isPriority ? "bg-white/10 border-[#00C8D4]/40 text-[#00C8D4]" : "bg-cyan-50 border-cyan-200 text-cyan-800"}`}>
                    Tarifa directa a consultar
                  </div>
                )}
              </div>
            </div>

            {/* Services/Amenities */}
            {services.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-3">
                {services.slice(0, 5).map((service, i) => (
                  <span
                    key={i}
                    className={`flex items-center gap-1 px-2.5 py-0.5 text-[10px] rounded-full font-medium ${isPriority ? "bg-white/10 text-white/90 border border-white/15" : "bg-gray-50 text-gray-500 border border-gray-100"}`}
                  >
                    {serviceIcons[service.toLowerCase()] || <Sparkles className="w-3 h-3 text-brand-magenta" />}
                    <span>{getAmenityLabel(service)}</span>
                  </span>
                ))}
                {services.length > 5 && (
                  <span className={`px-2 py-0.5 text-[10px] rounded-full font-bold ${isPriority ? "bg-white/10 text-white/70 border border-white/15" : "bg-gray-50 text-gray-400 border border-gray-100"}`}>
                    +{services.length - 5}
                  </span>
                )}
              </div>
            )}

            {/* Description */}
            {establishment.description && (
              <p className={`text-xs leading-relaxed line-clamp-2 ${isPriority ? "text-gray-300" : "text-gray-400"}`}>
                {establishment.description}
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className={`flex flex-col sm:flex-row gap-2.5 pt-4 border-t mt-4 w-full ${isPriority ? "border-white/10" : "border-gray-50"}`}>
            {(!isThemeParkOrZoo(establishment) || hasVerifiedDirectContact(establishment)) && (
              <div className="flex-1">
                <TrackedWhatsAppButton
                  whatsappNumber={establishment.whatsapp || establishment.phone || OFFICIAL_WHATSAPP_NUMBER}
                  establishmentId={establishment.id}
                  establishmentName={establishment.name}
                  establishmentSlug={establishment.slug}
                  buttonLocation="whatsapp_establecimiento_catalogo"
                  customMessage={
                    isThemeParkOrZoo(establishment)
                      ? `Hola! Vi a ${establishment.name} en Hoteles de Venezuela (hotelesdevenezuela.com) y me gustaría consultar horarios y detalles de visita.`
                      : `Hola! Vi a ${establishment.name} en Hoteles de Venezuela (hotelesdevenezuela.com) y me gustaría consultar precio y disponibilidad directa.`
                  }
                  isPriority={true}
                  className="w-full !bg-[#25D366] hover:!bg-[#1ebe57] text-white font-black text-xs py-3 px-4 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-[#25D366]/30 transition-all hover:scale-[1.02] active:scale-98 cursor-pointer uppercase tracking-wider animate-whatsapp-priority"
                >
                  <span>
                    {isThemeParkOrZoo(establishment)
                      ? "Consultar horarios por WhatsApp"
                      : "Consultar precio por WhatsApp"}
                  </span>
                  <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                </TrackedWhatsAppButton>
              </div>
            )}

            <Link href={`/establecimiento/${establishment.slug}`} className="flex-1">
              <button className="w-full bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white text-xs font-black py-3 px-4 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-[#FF0096]/20 hover:scale-[1.02] transition-all cursor-pointer uppercase tracking-wider">
                <Eye className="w-3.5 h-3.5 text-[#00C8D4]" />
                <span>
                  {isThemeParkOrZoo(establishment)
                    ? "Ver Ficha y Hospedaje Cercano"
                    : "Ver Ficha y Reservar"}
                </span>
              </button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
