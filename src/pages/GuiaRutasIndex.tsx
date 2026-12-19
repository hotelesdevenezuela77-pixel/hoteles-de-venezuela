import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, Compass, Loader2, Search } from "lucide-react";
import { SeoHead } from "@/components/seo/SeoHead";
import { fetchPublishedExpeditionGuides } from "@/lib/expeditionGuidesService";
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return guides.filter((g) => {
      if (envFilter !== "all" && g.environment_type !== envFilter) return false;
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
  }, [guides, query, envFilter]);

  const collectionSchemas = useMemo(
    () => [
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Guía Práctica de Rutas y Destinos de Campo | Hoteles de Venezuela",
        description:
          "Fichas cortas y prácticas levantadas en expediciones GPS reales por Venezuela: vialidad, vehículo recomendado, paradas, muelles y logística.",
        url: "https://hotelesdevenezuela.com/guia",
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
    []
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-600 pb-20 font-sans">
      <SeoHead
        title="Guía Práctica de Rutas y Destinos de Campo | Hoteles de Venezuela"
        description="Fichas cortas y prácticas levantadas en expediciones GPS reales por Venezuela: vialidad, vehículo recomendado, paradas, muelles y logística."
        canonicalUrl="https://hotelesdevenezuela.com/guia"
        schemas={collectionSchemas}
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#00C8D4] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver al Inicio
          </Link>
          <span className="text-xs font-medium text-slate-400 tabular-nums">
            {guides.length} {guides.length === 1 ? "ficha publicada" : "fichas publicadas"}
          </span>
        </div>

        {/* Cabecera sobria y ligera */}
        <header className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 sm:p-8 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
            <Compass className="w-3.5 h-3.5 text-[#00C8D4]" />
            <span>Datos prácticos levantados en campo</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-700 tracking-tight">
            Guía Práctica de Rutas y Accesos en Venezuela
          </h1>
          <p className="text-sm text-slate-500 max-w-2xl leading-relaxed">
            Fichas de lectura rápida nacidas de recorridos GPS reales: tipo de vía, vehículo sugerido, paradas de comida o combustible, embarcaderos y observaciones prácticas con fecha y hora de expedición.
          </p>

          {/* Buscador y filtro por entorno */}
          <div className="pt-3 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por ruta, destino, estado o etiqueta (ej. Cubiro, 4x4, muelle)..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30 focus:border-[#00C8D4]"
              />
            </div>
            <select
              value={envFilter}
              onChange={(e) => setEnvFilter(e.target.value as any)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30 focus:border-[#00C8D4]"
            >
              <option value="all">Todos los entornos</option>
              {ENVIRONMENT_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </header>

        {/* Resultados */}
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-400">
            <Loader2 className="w-7 h-7 text-[#00C8D4] animate-spin" />
            <span className="text-xs">Cargando fichas publicadas...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-3">
            <div className="w-11 h-11 rounded-xl bg-[#00C8D4] flex items-center justify-center mx-auto">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-base font-bold text-slate-700">
              {guides.length === 0
                ? "Próximamente nuevas fichas de expedición"
                : "Sin coincidencias para tu búsqueda"}
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              {guides.length === 0
                ? "Nuestro equipo de campo está levantando recorridos reales con GPS. Mientras tanto puedes explorar los destinos y alojamientos verificados."
                : "Prueba limpiando el filtro o buscando otro destino o etiqueta."}
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-2.5">
              {guides.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setEnvFilter("all");
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/70 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Limpiar filtros
                </button>
              )}
              <Link
                href="/hoteles-en-venezuela"
                className="px-4 py-2 rounded-xl bg-[#00C8D4] text-white text-xs font-semibold hover:opacity-95"
              >
                Explorar Hoteles en Venezuela
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((guide) => (
              <ExpeditionGuideCard key={guide.id} guide={guide} />
            ))}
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
