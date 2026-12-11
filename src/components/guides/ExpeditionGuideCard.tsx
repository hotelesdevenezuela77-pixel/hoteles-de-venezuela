import { Link } from "wouter";
import {
  Calendar,
  Car,
  ChevronRight,
  Clock,
  Compass,
  MapPin,
  Navigation,
  Anchor,
} from "lucide-react";
import {
  formatExpeditionDateTime,
  formatExpeditionDuration,
  getEnvironmentLabel,
  getVehicleLabel,
  type ExpeditionGuideRecord,
} from "@/types/expeditionGuide";

interface ExpeditionGuideCardProps {
  guide: ExpeditionGuideRecord;
  compact?: boolean;
}

export function ExpeditionGuideCard({ guide, compact = false }: ExpeditionGuideCardProps) {
  const locationLabel = [guide.destination_name, guide.state_name].filter(Boolean).join(", ");
  const hasMarina = Boolean(guide.guide_data?.marina_access);
  const vehicle = guide.guide_data?.road_access?.recommended_vehicle;
  const visibleTags = (guide.guide_data?.tags || []).slice(0, compact ? 2 : 4);

  return (
    <Link href={`/guia/${guide.slug}`} className="block group">
      <article className="h-full bg-white rounded-2xl border border-slate-200/90 hover:border-[#00C8D4]/60 shadow-2xs hover:shadow-md transition-all p-5 flex flex-col justify-between text-left">
        <div className="space-y-3">
          {/* Encabezado discreto: entorno y ubicación */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
              <Compass className="w-3 h-3 text-[#00C8D4]" />
              {getEnvironmentLabel(guide.environment_type)}
            </span>
            {hasMarina && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700 border border-cyan-200/70 text-[10px] font-semibold">
                <Anchor className="w-3 h-3" />
                Muelle / Zarpe
              </span>
            )}
          </div>

          {/* Título y resumen de 1 línea */}
          <div>
            <h3 className="text-base font-bold text-slate-700 group-hover:text-[#00C8D4] transition-colors leading-snug">
              {guide.title}
            </h3>
            {guide.one_line_summary && (
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed line-clamp-2">
                {guide.one_line_summary}
              </p>
            )}
          </div>

          {/* Metadatos prácticos de lectura rápida */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-500">
            {locationLabel && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {locationLabel}
              </span>
            )}
            {guide.distance_km > 0 && (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Navigation className="w-3.5 h-3.5 text-slate-400" />
                {guide.distance_km.toFixed(1)} km
              </span>
            )}
            {guide.duration_sec > 0 && (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {formatExpeditionDuration(guide.duration_sec)}
              </span>
            )}
            {vehicle && (
              <span className="inline-flex items-center gap-1">
                <Car className="w-3.5 h-3.5 text-slate-400" />
                {getVehicleLabel(vehicle)}
              </span>
            )}
          </div>

          {/* Etiquetas */}
          {visibleTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {visibleTags.map((tag) => (
                <span
                  key={tag.slug}
                  className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-[10px] font-medium text-slate-500"
                >
                  {tag.label}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Pie con fecha/hora real de expedición */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5 truncate">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">
              Expedición: {formatExpeditionDateTime(guide.expedition_recorded_at)}
            </span>
          </span>
          <span className="inline-flex items-center gap-0.5 font-semibold text-slate-600 group-hover:text-[#00C8D4] shrink-0">
            Ver ficha
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </article>
    </Link>
  );
}
