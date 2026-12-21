import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, ChevronRight, Compass, Loader2, MapPin, Search } from "lucide-react";
import { SeoHead } from "@/components/seo/SeoHead";
import { fetchPublishedExpeditionGuides } from "@/lib/expeditionGuidesService";
import { getAllSeedGuiaEntities } from "@/lib/guiaEntitiesService";
import {
  ENVIRONMENT_OPTIONS,
  type ExpeditionEnvironmentType,
  type ExpeditionGuideRecord,
} from "@/types/expeditionGuide";
import { ExpeditionGuideCard } from "@/components/guides/ExpeditionGuideCard";
import { TopEditorialReportsBlock } from "@/components/editorial/TopEditorialReportsBlock";

export function GuiaRutasIndex() {
  const [guides, setGuides] = useState<ExpeditionGuideRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [envFilter, setEnvFilter] = useState<"all" | ExpeditionEnvironmentType>("all");
  const [stateFilter, setStateFilter] = useState<string>("all");

  const seedGuides = useMemo(() => getAllSeedGuiaEntities(), []);

  useEffect(() => {
    let active = true;
    fetchPublishedExpeditionGuides(200).then((list) => {
      if (!active) return;
      setGuides(list);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const availableStates = useMemo(() => {
    const counts = new Map<string, number>();
    for (const g of seedGuides) {
      const st = (g.estado || "").trim();
      if (!st) continue;
      counts.set(st, (counts.get(st) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));
  }, [seedGuides]);

  const filteredExpeditions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return guides.filter((g) => {
      if (envFilter !== "all" && g.environment_type !== envFilter) return false;
      if (stateFilter !== "all" && (g.state_name || "").toLowerCase() !== stateFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        g.title,
        g.one_line_summary,
        g.destination_name || "",
        g.state_name || "",
        ...(g.guide_data?.tags || []).map((t) => t.label),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [guides, query, envFilter, stateFilter]);

  const filteredSeedGuides = useMemo(() => {
    const q = query.trim().toLowerCase();
    const expSlugs = new Set(guides.map((g) => g.slug.toLowerCase()));
    return seedGuides.filter((g) => {
      if (expSlugs.has(g.slug.toLowerCase())) return false;
      if (stateFilter !== "all" && (g.estado || "").toLowerCase() !== stateFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        g.titulo,
        g.categoria || "",
        g.destino || "",
        g.ciudad || "",
        g.estado || "",
        g.sector || "",
        g.datos_guia?.extracto_corto || "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [seedGuides, guides, query, stateFilter]);

  const totalPublishedCount = guides.length + seedGuides.length;
  const totalFilteredCount = filteredExpeditions.length + filteredSeedGuides.length;

  const collectionSchemas = useMemo(
    () => [
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Guía Práctica de Rutas y Destinos de Campo | Hoteles de Venezuela",
        description:
          "Fichas prácticas de rutas, destinos, parques y alojamientos en Venezuela: vialidad, logística, recomendaciones y reservas directas 0% comisiones.",
        url: "https://hotelesdevenezuela.com/guia",
        numberOfItems: totalPublishedCount,
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: "https://hotelesdevenezuela.com/" },
          { "@type": "ListItem", position: 2, name: "Guía Práctica de Rutas", item: "https://hotelesdevenezuela.com/guia" },
        ],
      },
    ],
    [totalPublishedCount]
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1e293b] pb-20 font-sans">
      <SeoHead
        title="Guía Práctica de Rutas y Destinos de Campo | Hoteles de Venezuela"
        description="Fichas prácticas de rutas, destinos, parques y alojamientos en Venezuela: vialidad, vehículo recomendado, paradas, logística y contacto directo 0% comisiones."
        canonicalUrl="https://hotelesdevenezuela.com/guia"
        schemas={collectionSchemas}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#00C8D4] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver al Inicio
          </Link>
          <span className="text-xs font-bold text-slate-500 tabular-nums">
            {totalPublishedCount} {totalPublishedCount === 1 ? "guía publicada" : "guías publicadas"}
          </span>
        </div>

        {/* Cabecera */}
        <header className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs p-6 sm:p-8 space-y-3 text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-50 border border-[#00C8D4]/30 text-[#008f99] text-[11px] font-extrabold uppercase tracking-wider">
            <Compass className="w-3.5 h-3.5 text-[#00C8D4]" />
            <span>Guías de Destinos, Rutas y Alojamientos en Venezuela</span>
          </div>
          <h1
            className="text-2xl sm:text-3xl font-bold text-[#0f172a] tracking-tight"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            Guía Práctica de Rutas y Accesos en Venezuela
          </h1>
          <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
            Explora nuestras {totalPublishedCount} fichas editoriales y de campo sobre destinos,
            parques nacionales, pueblos andinos, costas caribeñas y hospedajes en Venezuela: acceso,
            logística práctica y contacto directo 0% comisiones.
          </p>

          {/* Buscador y filtros */}
          <div className="pt-3 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por ciudad, estado, destino, hotel o ruta (ej. Mérida, Morrocoy, Cubiro, Canaima)..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm text-[#0f172a] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30 focus:border-[#00C8D4]"
              />
            </div>

            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              aria-label="Filtrar por estado"
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-[#0f172a] focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30 focus:border-[#00C8D4]"
            >
              <option value="all">Todos los estados ({availableStates.length})</option>
              {availableStates.map((st) => (
                <option key={st.name} value={st.name}>
                  {st.name} ({st.count})
                </option>
              ))}
            </select>

            {guides.length > 0 && (
              <select
                value={envFilter}
                onChange={(e) => setEnvFilter(e.target.value as "all" | ExpeditionEnvironmentType)}
                aria-label="Filtrar por entorno"
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-[#0f172a] focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30 focus:border-[#00C8D4]"
              >
                <option value="all">Todos los entornos</option>
                {ENVIRONMENT_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        </header>

        {/* Fichas de Expedición GPS en Supabase (si existen) */}
        {loading && seedGuides.length === 0 ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin text-[#00C8D4]" />
            <span className="text-xs font-medium">Cargando guías publicadas...</span>
          </div>
        ) : totalFilteredCount === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-3">
            <div className="w-11 h-11 rounded-xl bg-[#00C8D4] flex items-center justify-center mx-auto">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-base font-bold text-[#0f172a]">
              Sin coincidencias para tu búsqueda
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Prueba limpiando el filtro de estado o buscando otra ciudad o destino de Venezuela.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setEnvFilter("all");
                  setStateFilter("all");
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/70 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Limpiar filtros
              </button>
              <Link
                href="/hoteles-en-venezuela"
                className="px-4 py-2 rounded-xl bg-[#00C8D4] text-white text-xs font-semibold hover:opacity-95"
              >
                Explorar Hoteles en Venezuela
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {filteredExpeditions.length > 0 && (
              <section aria-label="Fichas de expedición GPS" className="space-y-3 text-left">
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-500">
                  Expediciones GPS en Campo ({filteredExpeditions.length})
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredExpeditions.map((guide) => (
                    <ExpeditionGuideCard key={guide.id} guide={guide} />
                  ))}
                </div>
              </section>
            )}

            {filteredSeedGuides.length > 0 && (
              <section aria-label="Directorio de guías de viaje por destino" className="space-y-4 text-left">
                <div className="flex items-center justify-between gap-2">
                  <h2
                    className="text-lg sm:text-xl font-bold text-[#0f172a]"
                    style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                  >
                    Guías de Destinos, Rutas y Alojamientos ({filteredSeedGuides.length})
                  </h2>
                  {(query || stateFilter !== "all") && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setStateFilter("all");
                      }}
                      className="text-xs font-bold text-[#FF0096] hover:underline cursor-pointer"
                    >
                      Ver todas ({seedGuides.length})
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredSeedGuides.map((item) => {
                    const locationLabel = [item.ciudad, item.estado].filter(Boolean).join(", ");
                    return (
                      <article
                        key={item.slug}
                        className="group bg-white rounded-2xl border border-slate-200/90 hover:border-[#00C8D4]/70 hover:shadow-md transition-all p-5 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-cyan-50 border border-cyan-200/80 text-[#008f99] text-[10px] font-extrabold uppercase tracking-wider truncate max-w-[70%]">
                              {item.categoria || "Guía de Viaje"}
                            </span>
                            {locationLabel && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 truncate">
                                <MapPin className="w-3 h-3 text-[#FF0096] shrink-0" />
                                <span className="truncate">{locationLabel}</span>
                              </span>
                            )}
                          </div>

                          <Link href={`/guia/${item.slug}`} className="block">
                            <h3
                              className="text-base font-bold text-[#0f172a] group-hover:text-[#FF0096] transition-colors leading-snug line-clamp-2"
                              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                            >
                              {item.titulo}
                            </h3>
                          </Link>

                          {item.datos_guia?.extracto_corto && (
                            <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                              {item.datos_guia.extracto_corto}
                            </p>
                          )}
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                          <Link
                            href={`/guia/${item.slug}`}
                            className="inline-flex items-center gap-1 text-xs font-extrabold text-[#008f99] group-hover:text-[#FF0096] transition-colors"
                          >
                            <span>Leer guía completa</span>
                            <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}

        {/* Bloque de Reportajes Top-10 publicados */}
        <div className="pt-4">
          <TopEditorialReportsBlock variant="compact" limit={3} />
        </div>
      </div>
    </div>
  );
}
