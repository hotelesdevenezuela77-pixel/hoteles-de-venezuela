import { useEffect, useMemo, useState } from "react";
import { Link, useRoute } from "wouter";
import {
  AlertTriangle,
  Anchor,
  ArrowLeft,
  Building2,
  Calendar,
  Car,
  ChevronRight,
  Clock,
  Compass,
  CreditCard,
  Fuel,
  Home,
  Info,
  Loader2,
  MapPin,
  Navigation,
  RefreshCw,
  Route as RouteIcon,
  Signal,
  Tag,
  Utensils,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { SeoHead } from "@/components/seo/SeoHead";
import {
  fetchExpeditionGuideBySlug,
  fetchPublishedExpeditionGuides,
} from "@/lib/expeditionGuidesService";
import {
  DEFAULT_INTEGRITY_DISCLAIMER,
  formatExpeditionDateTime,
  formatExpeditionDuration,
  getEnvironmentLabel,
  getQuickPinCategoryMeta,
  getSurfaceLabel,
  getVehicleLabel,
  MARINA_DOCK_TYPE_OPTIONS,
  PAYMENT_METHOD_OPTIONS,
  type ExpeditionGuideRecord,
} from "@/types/expeditionGuide";
import { ExpeditionGuideCard } from "./ExpeditionGuideCard";
import { getQuickPinCategoryIcon } from "./quickPinIcons";

const ADMIN_EMAILS = new Set([
  "hotelesdevenezuela77@gmail.com",
  "webmasterpro177@gmail.com",
  "admin@hotelesdevenezuela.com",
]);

function formatPaymentLabel(key: string): string {
  return PAYMENT_METHOD_OPTIONS.find((p) => p.key === key)?.label || key;
}

function formatDockType(key?: string): string {
  return MARINA_DOCK_TYPE_OPTIONS.find((d) => d.key === key)?.label || "Muelle / Embarcadero";
}

export function ExpeditionGuideView() {
  const [, params] = useRoute("/guia/:slug");
  const slug = (params as any)?.slug ? String((params as any).slug) : "";
  const { user, profile } = useAuth();

  const isAdminViewer = useMemo(() => {
    const email = (user?.email || "").toLowerCase().trim();
    const role = (profile?.role || "").toLowerCase().trim();
    return (
      ADMIN_EMAILS.has(email) ||
      role === "admin" ||
      role === "superadmin" ||
      role === "administrator"
    );
  }, [user, profile]);

  const [guide, setGuide] = useState<ExpeditionGuideRecord | null>(null);
  const [relatedGuides, setRelatedGuides] = useState<ExpeditionGuideRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!slug) {
        setGuide(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      const [found, allPublished] = await Promise.all([
        fetchExpeditionGuideBySlug(slug, isAdminViewer),
        fetchPublishedExpeditionGuides(30),
      ]);
      if (!active) return;

      setGuide(found);

      if (found) {
        const explicitRelated = new Set(
          (found.guide_data?.internal_links?.related_guide_slugs || []).map((s) =>
            s.toLowerCase()
          )
        );
        const candidates = allPublished.filter((item) => item.slug !== found.slug);
        candidates.sort((a, b) => {
          const score = (item: ExpeditionGuideRecord) => {
            let s = 0;
            if (explicitRelated.has(item.slug.toLowerCase())) s += 100;
            if (found.destination_slug && item.destination_slug === found.destination_slug) s += 30;
            if (found.state_name && item.state_name === found.state_name) s += 20;
            if (found.environment_type && item.environment_type === found.environment_type) s += 10;
            return s;
          };
          return score(b) - score(a);
        });
        setRelatedGuides(candidates.slice(0, 3));
      } else {
        setRelatedGuides([]);
      }
      setLoading(false);
    }

    load();
    return () => {
      active = false;
    };
  }, [slug, isAdminViewer]);

  if (loading) {
    return (
      <div className="min-h-[65vh] bg-[#F8FAFC] flex flex-col items-center justify-center gap-3 px-4">
        <Loader2 className="w-8 h-8 text-[#00C8D4] animate-spin" />
        <p className="text-xs font-medium text-slate-500">Cargando ficha de ruta...</p>
      </div>
    );
  }

  if (!guide) {
    return (
      <div className="min-h-[65vh] bg-[#F8FAFC] flex flex-col items-center justify-center px-4 py-16 text-center">
        <SeoHead
          title="404 — Ficha de ruta no encontrada | Hoteles de Venezuela"
          description="La ficha de expedición solicitada no está publicada o no existe."
          noIndex
        />
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 shadow-2xs space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#00C8D4] flex items-center justify-center mx-auto">
            <Compass className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-xl font-bold text-slate-700">Ficha de ruta no disponible</h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            Esta URL no corresponde a una ficha publicada actualmente. Puedes consultar otras rutas de campo o regresar al directorio principal.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2 justify-center">
            <Link
              href="/guia"
              className="px-4 py-2.5 rounded-xl bg-[#00C8D4] hover:opacity-95 text-white text-xs font-semibold transition-opacity"
            >
              Ver Guía de Rutas
            </Link>
            <Link
              href="/"
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-600 text-xs font-semibold transition-colors"
            >
              Volver al Inicio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const gd = guide.guide_data || { stops_and_costs: [], tags: [] };
  const road = gd.road_access;
  const marina = gd.marina_access;
  const stops =
    Array.isArray(gd.stops_and_costs) && gd.stops_and_costs.length > 0
      ? gd.stops_and_costs
      : (guide.route_data?.quick_pins || []).map((pin) => ({
          pin_id: pin.id,
          category: pin.category,
          title: pin.label,
          detail: pin.field_note || undefined,
          cost_note: pin.cost_reference || undefined,
          route_km: pin.route_km,
          photo_url: pin.photo_url || null,
        }));
  const logistics = gd.logistics;
  const tags = Array.isArray(gd.tags) ? gd.tags : [];
  const hasLogisticsContent = Boolean(
    logistics &&
      (logistics.mobile_signal ||
        logistics.fuel_note ||
        logistics.best_time_hint ||
        (logistics.payment_methods && logistics.payment_methods.length > 0))
  );
  const locationLabel = [guide.destination_name, guide.state_name].filter(Boolean).join(", ");
  const destSlug = gd.internal_links?.destination_slug || guide.destination_slug;
  const directoryHref = destSlug
    ? `/establecimientos?destination=${encodeURIComponent(destSlug)}`
    : "/establecimientos";
  const isDraftPreview = guide.status !== "published";

  const canonicalUrl = `https://hotelesdevenezuela.com/guia/${guide.slug}`;
  const seoSchemas = isDraftPreview
    ? []
    : [
        {
          "@context": "https://schema.org",
          "@type": "Article",
          headline: guide.title,
          description:
            guide.one_line_summary ||
            `Ficha práctica de ruta de campo: ${guide.title}. Vialidad, paradas y datos útiles en Venezuela.`,
          datePublished: guide.expedition_recorded_at,
          dateModified: guide.field_updated_at || guide.updated_at || guide.expedition_recorded_at,
          mainEntityOfPage: canonicalUrl,
          publisher: {
            "@type": "Organization",
            name: "Hoteles de Venezuela",
            url: "https://hotelesdevenezuela.com/",
          },
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Inicio", item: "https://hotelesdevenezuela.com/" },
            { "@type": "ListItem", position: 2, name: "Guía de Rutas", item: "https://hotelesdevenezuela.com/guia" },
            { "@type": "ListItem", position: 3, name: guide.title, item: canonicalUrl },
          ],
        },
      ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-600 pb-20 font-sans">
      <SeoHead
        title={`${guide.title} | Guía Práctica de Rutas · Hoteles de Venezuela`}
        description={
          guide.one_line_summary ||
          `Datos prácticos de campo sobre ${guide.title}: vialidad, paradas, logística y recomendaciones de recorrido en Venezuela.`
        }
        canonicalUrl={canonicalUrl}
        ogType="article"
        schemas={seoSchemas}
        noIndex={isDraftPreview}
      />

      {/* Aviso discreto si es borrador/revisión visto por administrador */}
      {isDraftPreview && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5">
          <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800">
            <span className="font-semibold">
              Vista previa administrativa · Estado actual: <span className="uppercase">{guide.status}</span> (no indexada públicamente)
            </span>
            <Link
              href="/admin/expedicion-rutas"
              className="font-bold text-amber-900 underline hover:opacity-80"
            >
              Volver a Expedición de Rutas
            </Link>
          </div>
        </div>
      )}

      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-5">
        {/* 1. Migas de pan + acceso directo al Home */}
        <nav
          aria-label="Ruta de navegación"
          className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-[#00C8D4] transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Inicio</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
          <Link
            href="/guia"
            className="font-medium text-slate-500 hover:text-[#00C8D4] transition-colors"
          >
            Guía de Rutas
          </Link>
          {locationLabel && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <span className="text-slate-500 truncate max-w-[200px]">{locationLabel}</span>
            </>
          )}
        </nav>

        {/* 2. Cabecera compacta de la ficha (lectura rápida < 45s) */}
        <header className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-7 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
              <Compass className="w-3.5 h-3.5 text-[#00C8D4]" />
              {getEnvironmentLabel(guide.environment_type)}
            </span>
            {locationLabel && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-500 text-[11px] font-medium">
                <MapPin className="w-3 h-3 text-slate-400" />
                {locationLabel}
              </span>
            )}
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-700 tracking-tight leading-snug">
              {guide.title}
            </h1>
            {guide.one_line_summary && (
              <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                {guide.one_line_summary}
              </p>
            )}
          </div>

          {/* Trazabilidad temporal visible: fecha/hora de expedición y última actualización de campo */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#00C8D4] shrink-0" />
              <span>
                Expedición realizada:{" "}
                <strong className="font-semibold text-slate-600 tabular-nums">
                  {formatExpeditionDateTime(guide.expedition_recorded_at)}
                </strong>
              </span>
            </span>

            {guide.field_updated_at && (
              <span className="inline-flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 text-[#9B00CC] shrink-0" />
                <span>
                  Actualización de campo:{" "}
                  <strong className="font-semibold text-slate-600 tabular-nums">
                    {formatExpeditionDateTime(guide.field_updated_at)}
                  </strong>
                </span>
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
          </div>

          {/* Etiquetas persistentes */}
          {tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <Tag className="w-3.5 h-3.5 text-slate-400 mr-0.5" />
              {tags.map((tag) => (
                <span
                  key={tag.slug}
                  className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/90 text-[11px] font-medium text-slate-600"
                >
                  {tag.label}
                </span>
              ))}
            </div>
          )}
        </header>

        {/* 3. Bloque condicional: Vialidad y Acceso */}
        {road && (road.road_notes || road.surface_types.length > 0 || road.recommended_vehicle) && (
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#00C8D4] flex items-center justify-center shrink-0">
                <RouteIcon className="w-4 h-4 text-white" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-700">Vialidad y acceso</h2>
                <p className="text-[11px] text-slate-400">Superficie observada y vehículo recomendado</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {road.surface_types.length > 0 && (
                <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Tipo de vía
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {road.surface_types.map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-xs font-medium text-slate-600"
                      >
                        {getSurfaceLabel(s)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {road.recommended_vehicle && (
                <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Vehículo recomendado
                  </span>
                  <p className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5">
                    <Car className="w-4 h-4 text-[#00C8D4]" />
                    {getVehicleLabel(road.recommended_vehicle)}
                  </p>
                  {road.vehicle_note && (
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{road.vehicle_note}</p>
                  )}
                </div>
              )}
            </div>

            {road.road_notes && (
              <p className="text-sm text-slate-600 leading-relaxed">{road.road_notes}</p>
            )}
          </section>
        )}

        {/* 4. Bloque condicional: Marina / Embarcadero / Zarpe (solo cuando aplica) */}
        {marina && (
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#9B00CC] flex items-center justify-center shrink-0">
                <Anchor className="w-4 h-4 text-white" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-700">
                  Marina, embarcadero y zarpe
                </h2>
                <p className="text-[11px] text-slate-400">
                  {formatDockType(marina.dock_type)}
                  {marina.dock_label ? ` · ${marina.dock_label}` : ""}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {marina.parking_info && (
                <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Estacionamiento
                  </span>
                  <p className="text-slate-600 leading-relaxed">{marina.parking_info}</p>
                </div>
              )}
              {marina.departure_return_notes && (
                <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Pautas de salida y retorno
                  </span>
                  <p className="text-slate-600 leading-relaxed">{marina.departure_return_notes}</p>
                </div>
              )}
            </div>

            {marina.services && marina.services.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {marina.services.map((srv, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-600"
                  >
                    {srv}
                  </span>
                ))}
              </div>
            )}

            {marina.navigation_precautions && (
              <p className="text-xs text-slate-600 bg-slate-50 border-l-2 border-[#9B00CC] pl-3 py-2 rounded-r-lg leading-relaxed">
                <strong className="font-semibold text-slate-700">Precaución náutica:</strong>{" "}
                {marina.navigation_precautions}
              </p>
            )}
          </section>
        )}

        {/* 5. Bloque condicional: Paradas, actividades y costos referenciales */}
        {stops.length > 0 && (
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FF0096] flex items-center justify-center shrink-0">
                <Utensils className="w-4 h-4 text-white" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-700">
                  Paradas, actividades y costos referenciales
                </h2>
                <p className="text-[11px] text-slate-400">
                  Puntos relevados durante el trayecto ({stops.length})
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {stops.map((stop, idx) => {
                const catMeta = getQuickPinCategoryMeta(stop.category);
                const CatIcon = getQuickPinCategoryIcon(stop.category);
                return (
                  <div
                    key={stop.pin_id || `stop-${idx}`}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3.5"
                  >
                    {stop.photo_url ? (
                      <img
                        src={stop.photo_url}
                        alt={stop.title}
                        loading="lazy"
                        className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 text-white"
                        style={{ backgroundColor: catMeta.accentColor }}
                        aria-hidden="true"
                      >
                        <CatIcon className="w-4 h-4" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md text-white"
                          style={{ backgroundColor: catMeta.accentColor }}
                        >
                          <CatIcon className="w-3 h-3" />
                          {catMeta.label}
                        </span>
                        {typeof stop.route_km === "number" && stop.route_km > 0 && (
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            Km {stop.route_km.toFixed(1)}
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm font-semibold text-slate-700 leading-snug">
                        {stop.title}
                      </h3>

                      {stop.detail && (
                        <p className="text-xs text-slate-600 leading-relaxed">{stop.detail}</p>
                      )}

                      {stop.cost_note && (
                        <p className="text-[11px] text-slate-500">
                          <span className="font-semibold text-slate-600">Referencia de costo:</span>{" "}
                          {stop.cost_note}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 6. Bloque condicional: Dato que ayuda / Advertencia práctica */}
        {gd.practical_warning && (
          <section className="bg-amber-50/70 rounded-2xl border border-amber-200/80 p-5 flex items-start gap-3.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center shrink-0 mt-0.5">
              <AlertTriangle className="w-4 h-4 text-white" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-slate-700">
                Dato que ayuda · Advertencia práctica
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">{gd.practical_warning}</p>
            </div>
          </section>
        )}

        {/* 7. Bloque condicional: Comentario de campo + Logística */}
        {(gd.field_comment || hasLogisticsContent) && (
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-slate-600 flex items-center justify-center shrink-0">
                <Compass className="w-4 h-4 text-white" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-700">
                  Observaciones de campo y logística
                </h2>
                <p className="text-[11px] text-slate-400">
                  Señal, medios de pago, combustible y pautas del recorrido
                </p>
              </div>
            </div>

            {gd.field_comment && (
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {gd.field_comment}
              </p>
            )}

            {hasLogisticsContent && logistics && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                {logistics.mobile_signal && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 space-y-1">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      <Signal className="w-3.5 h-3.5 text-[#00C8D4]" />
                      Señal móvil
                    </span>
                    <p className="text-slate-600 leading-relaxed">{logistics.mobile_signal}</p>
                  </div>
                )}

                {logistics.payment_methods && logistics.payment_methods.length > 0 && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      <CreditCard className="w-3.5 h-3.5 text-[#9B00CC]" />
                      Pagos habituales en ruta
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {logistics.payment_methods.map((pm) => (
                        <span
                          key={pm}
                          className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-medium text-slate-600"
                        >
                          {formatPaymentLabel(pm)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {logistics.fuel_note && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 space-y-1">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      <Fuel className="w-3.5 h-3.5 text-[#FF0096]" />
                      Combustible
                    </span>
                    <p className="text-slate-600 leading-relaxed">{logistics.fuel_note}</p>
                  </div>
                )}

                {logistics.best_time_hint && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5 space-y-1">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      Horario práctico sugerido
                    </span>
                    <p className="text-slate-600 leading-relaxed">{logistics.best_time_hint}</p>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* 8. Nota de integridad referencial */}
        <div className="rounded-xl bg-slate-100/80 border border-slate-200/80 px-4 py-3 flex items-start gap-2.5 text-[11px] text-slate-500 leading-relaxed">
          <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <p>{gd.integrity_disclaimer || DEFAULT_INTEGRITY_DISCLAIMER}</p>
        </div>

        {/* 9. Bloque de enlazado interno: Home + Directorio de la zona */}
        <section className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Continúa planificando tu viaje sin intermediarios
          </h2>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/70 text-slate-700 text-xs font-semibold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Ir al Inicio (Home)
            </Link>

            <Link
              href={directoryHref}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00C8D4] hover:opacity-95 text-white text-xs font-semibold transition-opacity"
            >
              <Building2 className="w-3.5 h-3.5" />
              {guide.destination_name
                ? `Hoteles y posadas en ${guide.destination_name}`
                : "Explorar hoteles y posadas"}
            </Link>

            {destSlug && (
              <Link
                href={`/destinos/${destSlug}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#9B00CC]/50 text-slate-600 text-xs font-semibold transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 text-[#9B00CC]" />
                Ficha del destino
              </Link>
            )}

            <Link
              href="/hoteles-en-venezuela"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#FF0096]/50 text-slate-600 text-xs font-semibold transition-colors"
            >
              <Compass className="w-3.5 h-3.5 text-[#FF0096]" />
              Directorio Hoteles en Venezuela
            </Link>
          </div>
        </section>

        {/* 10. Fichas cercanas / relacionadas del mismo catálogo dinámico */}
        {relatedGuides.length > 0 && (
          <section className="space-y-3 pt-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-700">
                Otras fichas de ruta relacionadas
              </h2>
              <Link
                href="/guia"
                className="text-xs font-semibold text-[#00C8D4] hover:underline"
              >
                Ver todas las rutas
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {relatedGuides.map((rel) => (
                <ExpeditionGuideCard key={rel.id} guide={rel} compact />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
