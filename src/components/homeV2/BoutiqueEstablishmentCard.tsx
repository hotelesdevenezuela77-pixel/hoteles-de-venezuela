import React, { useState } from "react";
import { Link } from "wouter";
import {
  MapPin, Star, ShieldCheck, Zap, Droplets, Wifi, Dog, ChevronLeft, ChevronRight, Eye
} from "lucide-react";
import type { Establishment } from "../layout/EstablishmentCard";
import { getRealEstablishmentPrice } from "../layout/EstablishmentCard";
import { getRealEstablishmentBadgesAndTags } from "@/lib/amenitiesList";
import {
  shouldRenderFeaturedCardStyle,
  useFeaturedCardExceptions,
} from "@/lib/featuredCardPolicy";
import {
  getExcellenceSealAward,
  useExcellenceSeals,
} from "@/lib/excellenceSealStore";
import { ExcellenceSealBadge } from "@/components/shared/ExcellenceSealBadge";
import { TrackedWhatsAppButton } from "../layout/TrackedWhatsAppButton";
import { OFFICIAL_WHATSAPP_NUMBER } from "@/config/whatsapp";

interface BoutiqueEstablishmentCardProps {
  establishment: Establishment;
}

export function BoutiqueEstablishmentCard({ establishment }: BoutiqueEstablishmentCardProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Extraer o generar array de fotos para el carrusel
  const images = React.useMemo(() => {
    const list: string[] = [];
    if (establishment.primary_image) list.push(establishment.primary_image);

    // Si viene de mock o backend con imágenes adicionales
    if ((establishment as any).establishment_images && Array.isArray((establishment as any).establishment_images)) {
      (establishment as any).establishment_images.forEach((img: any) => {
        const url = typeof img === "string" ? img : img.image_url;
        if (url && !list.includes(url)) list.push(url);
      });
    }

    // Fallbacks fotográficos elegantes si solo hay una foto
    if (list.length === 1) {
      if (establishment.category_slug === "posadas") {
        list.push("https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop");
        list.push("https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800&auto=format&fit=crop");
      } else {
        list.push("https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&auto=format&fit=crop");
        list.push("https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&auto=format&fit=crop");
      }
    }
    return list.slice(0, 4);
  }, [establishment]);

  const realPrice = getRealEstablishmentPrice(establishment);

  const nextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex(prev => (prev + 1) % images.length);
  };

  const prevImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex(prev => (prev - 1 + images.length) % images.length);
  };

  // Detección estricta de badges y etiquetas reales del establecimiento (sin rellenos por defecto ni id % 2)
  const realTags = getRealEstablishmentBadgesAndTags(establishment);
  const hasPlanta = realTags.hasPowerPlant;
  const hasAgua = realTags.hasWater247;
  const hasStarlink = realTags.hasStarlink;
  const isPetFriendly = realTags.isPetFriendly;
  const displayPills = realTags.displayPills;

  // Política oficial de ficha destacada vs. normal (blanca):
  // - rating <= 4.4: ficha normal/blanca por defecto (salvo excepción explícita)
  // - rating >= 4.5: habilitada para estilo destacado según lógica del catálogo/destacados
  const featuredExceptions = useFeaturedCardExceptions();
  const excellenceSeals = useExcellenceSeals();
  const excellenceAward = getExcellenceSealAward(establishment, excellenceSeals);
  const isFeaturedCard = shouldRenderFeaturedCardStyle(establishment, {
    exceptions: featuredExceptions,
  });

  return (
    <div className={`group rounded-3xl overflow-hidden transition-all duration-300 flex flex-col h-full relative ${isFeaturedCard
      ? "bg-gradient-to-br from-[#0e011f] via-[#15062c] to-[#1a0533] text-white border border-[#9B00CC]/50 shadow-xl shadow-purple-950/30 hover:shadow-2xl hover:shadow-cyan-950/40"
      : "bg-white border border-slate-200/80 text-slate-800 shadow-sm hover:shadow-2xl hover:shadow-cyan-950/10"
      }`}>

      {/* Contenedor Superior: Carrusel Integrado en Foto */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-900 select-none">

        {/* Imagen Actual */}
        <img
          src={images[currentImageIndex] || "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800"}
          alt={establishment.name}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />

        {/* Capa de Gradiente sutil para legibilidad de badges */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/40 pointer-events-none" />

        {/* Flechas del Carrusel (Visibles en Hover en Desktop) */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevImage}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-950/60 hover:bg-slate-950/90 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer z-20 backdrop-blur-xs"
              title="Anterior foto"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={nextImage}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-950/60 hover:bg-slate-950/90 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer z-20 backdrop-blur-xs"
              title="Siguiente foto"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Puntos (Dots) del carrusel */}
            <div className="absolute bottom-2.5 left-0 right-0 flex items-center justify-center gap-1 z-20">
              {images.map((_, idx) => (
                <span
                  key={idx}
                  className={`w-1.5 h-1.5 rounded-full transition-all ${idx === currentImageIndex ? "w-4 bg-white shadow-sm" : "bg-white/50"
                    }`}
                />
              ))}
            </div>
          </>
        )}

        {/* Top Badges (Esquina Superior Izquierda: Sello HDV y/o Certificado de Excelencia 2027) */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-20 max-w-[65%]">
          {establishment.has_hdv_seal && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-[#FF0096] text-white shadow-md">
              <div className="w-3.5 h-3.5 rounded-full bg-white/20 flex items-center justify-center">
                <ShieldCheck className="w-2.5 h-2.5 text-white stroke-[2.5]" />
              </div>
              <span>RECOMENDADO HDV</span>
            </span>
          )}
          {excellenceAward && (
            <ExcellenceSealBadge award={excellenceAward} variant="card-pill" />
          )}
        </div>

        {/* Emblema Oficial Certificado de Excelencia 2027 (Esquina Inferior Derecha) */}
        {excellenceAward && (
          <ExcellenceSealBadge
            award={excellenceAward}
            variant="card-emblem"
            className="absolute bottom-2.5 right-2.5 w-14 h-14 z-20"
          />
        )}

        {/* Rating Badge — Valoración de Google (Esquina Superior Derecha) */}
        {Number(establishment.rating_avg) > 0 && (
          <div className="absolute top-3 right-3 z-20">
            <div
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0e011f]/85 backdrop-blur-md border border-white/20 text-white text-[10px] font-black shadow-md"
              title="Valoración de Google verificada por Hoteles de Venezuela"
            >
              <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
              <span className="tabular-nums">{Number(establishment.rating_avg).toFixed(1)}</span>
              <span className="text-[9px] font-bold text-white/85">Valoración de Google</span>
            </div>
          </div>
        )}
      </div>

      {/* Contenido Inferior de la Tarjeta */}
      <div className="p-4 flex flex-col justify-between flex-1 space-y-3 text-left">
        <div className="space-y-2">

          {/* Categoría & Destino */}
          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider">
            <span className="text-[#00C8D4] font-extrabold">{establishment.category_name || "Hospedaje"}</span>
            <div className={`flex items-center gap-1 ${isFeaturedCard ? "text-slate-300" : "text-slate-500"}`}>
              <MapPin className="w-3 h-3 text-[#FF0096]" />
              <span className="truncate max-w-[130px]">{establishment.destination_name || "Venezuela"}</span>
            </div>
          </div>

          {/* Nombre del Establecimiento */}
          <Link href={`/establecimiento/${establishment.slug}`}>
            <h3 className={`text-base font-black transition-colors line-clamp-1 cursor-pointer ${isFeaturedCard ? "text-white group-hover:text-[#00C8D4]" : "text-slate-900 group-hover:text-[#00C8D4]"
              }`}>
              {establishment.name}
            </h3>
          </Link>

          {/* Micro-Chips Operativos y Etiquetas Reales (Solo los que realmente tiene asignados el establecimiento) */}
          {(hasPlanta || hasAgua || hasStarlink || isPetFriendly || displayPills.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {hasPlanta && (
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9px] font-bold ${isFeaturedCard ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" : "bg-amber-50 text-amber-700 border border-amber-200"
                  }`}>
                  <Zap className="w-2.5 h-2.5 fill-current" />
                  <span>Planta Eléctrica</span>
                </span>
              )}

              {hasAgua && (
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9px] font-bold ${isFeaturedCard ? "bg-cyan-500/20 text-[#00C8D4] border border-cyan-500/30" : "bg-cyan-50 text-cyan-700 border border-cyan-200"
                  }`}>
                  <Droplets className="w-2.5 h-2.5 fill-current" />
                  <span>Agua 24/7</span>
                </span>
              )}

              {hasStarlink && (
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9px] font-bold ${isFeaturedCard ? "bg-purple-500/20 text-purple-300 border border-purple-500/30" : "bg-purple-50 text-purple-700 border border-purple-200"
                  }`}>
                  <Wifi className="w-2.5 h-2.5" />
                  <span>Starlink</span>
                </span>
              )}

              {isPetFriendly && (
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9px] font-bold ${isFeaturedCard ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  }`}>
                  <Dog className="w-2.5 h-2.5" />
                  <span>Pet Friendly</span>
                </span>
              )}

              {displayPills.slice(0, 6).map((pill) => (
                <span
                  key={pill}
                  title={pill}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9px] font-bold max-w-[140px] ${isFeaturedCard
                    ? "bg-white/10 text-slate-200 border border-white/15"
                    : "bg-slate-100 text-slate-700 border border-slate-200"
                    }`}
                >
                  <span className="truncate">{pill}</span>
                </span>
              ))}
              {displayPills.slice(0, 9).length > 6 && (
                <span
                  title={displayPills.slice(6, 9).join(" · ")}
                  className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[9px] font-extrabold ${isFeaturedCard
                    ? "bg-[#00C8D4]/20 text-[#00C8D4] border border-[#00C8D4]/30"
                    : "bg-slate-200/80 text-slate-700 border border-slate-300"
                    }`}
                >
                  +{displayPills.slice(0, 9).length - 6}
                </span>
              )}
            </div>
          )}

          {/* Descripción corta */}
          <p className={`text-xs font-medium line-clamp-2 leading-relaxed pt-0.5 ${isFeaturedCard ? "text-slate-300" : "text-slate-500"
            }`}>
            {establishment.description || "Posada boutique exclusiva con atención personalizada y reservación directa."}
          </p>
        </div>

        {/* Sección de Tarifa Directa & Botones de Conversión */}
        <div className={`pt-2.5 border-t space-y-2.5 ${isFeaturedCard ? "border-slate-800" : "border-slate-100"}`}>

          {/* Tarifa Directa con Sello 0% Comisiones (Modo por defecto "Tarifa directa a consultar") */}
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-400 uppercase font-black tracking-wider">Modalidad Oficial</span>
              <span className="text-[9px] text-[#00C8D4] font-black">0% Comisiones OTA</span>
            </div>
            {realPrice !== null ? (
              <div className="text-right">
                <span className="text-xs text-slate-400 font-bold">Desde </span>
                <span className="text-xl font-black text-[#FF0096]">${realPrice}</span>
                <span className={`text-[10px] font-normal ${isFeaturedCard ? "text-slate-400" : "text-slate-500"}`}> / noche</span>
              </div>
            ) : (
              <div className="text-right">
                <span className={`text-xs font-black block ${isFeaturedCard ? "text-white" : "text-slate-900"}`}>Tarifa directa a consultar</span>
                <span className="text-[9px] font-bold text-[#25D366]">Trato directo con el anfitrión</span>
              </div>
            )}
          </div>

          {/* 1. Botón Principal Parpadeante de WhatsApp Directo con el Propietario */}
          <TrackedWhatsAppButton
            whatsappNumber={establishment.whatsapp || establishment.phone || OFFICIAL_WHATSAPP_NUMBER}
            establishmentId={establishment.id}
            establishmentName={establishment.name}
            establishmentSlug={establishment.slug}
            buttonLocation="whatsapp_establecimiento_catalogo"
            customMessage={`Hola! Vi a ${establishment.name} en Hoteles de Venezuela (hotelesdevenezuela.com) y me gustaría consultar precio y disponibilidad directa.`}
            isPriority={true}
            className="w-full !bg-[#25D366] hover:!bg-[#1ebe57] text-white font-black text-xs py-3 px-3 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-[#25D366]/30 transition-all hover:scale-[1.02] active:scale-98 cursor-pointer uppercase tracking-wider animate-whatsapp-priority"
          >
            <span>Consultar precio por WhatsApp</span>
            <span className="w-2 h-2 rounded-full bg-white animate-ping" />
          </TrackedWhatsAppButton>

          {/* 2. Segundo Botón Debajo: Ver Ficha y Reservar */}
          <Link
            href={`/establecimiento/${establishment.slug}`}
            className="w-full bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white font-black text-xs py-3 px-3 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-[#FF0096]/20 transition-all hover:scale-[1.02] active:scale-98 cursor-pointer uppercase tracking-wider"
          >
            <Eye className="w-3.5 h-3.5 text-[#00C8D4]" />
            <span>Ver Ficha y Reservar</span>
          </Link>

        </div>

      </div>

    </div>
  );
}
