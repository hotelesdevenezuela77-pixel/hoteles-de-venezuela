import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import {
  Bed,
  ChevronRight,
  Compass,
  Filter,
  Loader2,
  MapPin,
  PawPrint,
  Search,
  ShieldCheck,
  Sparkles,
  Waves,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { SeoHead } from "@/components/seo/SeoHead";
import { optimizeImageUrl } from "@/lib/utils";
import {
  extractThemeParkZooMetadata,
  isThemeParkOrZoo,
  THEME_PARK_ZOO_CATEGORY_NAME,
  THEME_PARK_ZOO_CATEGORY_SLUG,
  THEME_PARK_ZOO_ESTADO_META,
  THEME_PARK_ZOO_SUBTIPO_LABELS,
  type ThemeParkZooEstadoOperativo,
  type ThemeParkZooMetadata,
  type ThemeParkZooSubtipo,
} from "@/types/zooAquarium";

interface ThemeParkZooListing {
  id: number;
  slug: string;
  name: string;
  description: string;
  destination_name: string;
  city: string;
  state: string;
  primary_image: string;
  hours?: string;
  metadata: ThemeParkZooMetadata;
}

export function ZoologicosYAcuarios() {
  const [listings, setListings] = useState<ThemeParkZooListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedSubtipo, setSelectedSubtipo] = useState<string>("all");
  const [selectedEstado, setSelectedEstado] = useState<string>("all");

  useEffect(() => {
    let active = true;

    async function fetchListings() {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("establishments")
          .select(
            "id, slug, name, description, city, state, hours, status, category_metadata, categories(name, slug), destinations(name, slug, state), establishment_images(image_url, is_primary)"
          )
          .eq("status", "approved")
          .order("name", { ascending: true });

        const rows = !error && Array.isArray(data) ? data : [];

        // Combinar también con entradas locales recién guardadas en Pre-Registro
        let localEntries: any[] = [];
        try {
          const parsedLocal = JSON.parse(localStorage.getItem("hdv_mock_establishments") || "[]");
          if (Array.isArray(parsedLocal)) localEntries = parsedLocal;
        } catch {
          // ignore
        }

        const dbFiltered = rows.filter((row: any) => isThemeParkOrZoo(row));
        const seenSlugs = new Set(dbFiltered.map((r: any) => String(r.slug || "").toLowerCase()));
        const localFiltered = localEntries.filter(
          (item: any) =>
            isThemeParkOrZoo(item) &&
            (!item.status || item.status === "approved") &&
            !seenSlugs.has(String(item.slug || "").toLowerCase())
        );

        const mapped: ThemeParkZooListing[] = [...dbFiltered, ...localFiltered].map((row: any) => {
          const primaryImage =
            row.establishment_images?.find((img: any) => img.is_primary)?.image_url ||
            row.establishment_images?.[0]?.image_url ||
            row.primary_image ||
            "";
          return {
            id: row.id,
            slug: row.slug,
            name: row.name,
            description: row.description || "",
            destination_name:
              row.destinations?.name || row.destination_name || row.city || row.state || "Venezuela",
            city: row.city || "",
            state: row.state || row.destinations?.state || "",
            primary_image: primaryImage,
            hours: row.hours || "",
            metadata: extractThemeParkZooMetadata(row),
          };
        });

        if (active) setListings(mapped);
      } catch (err) {
        console.warn("Error cargando Zoológicos, Acuarios y Parques Temáticos:", err);
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchListings();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    return listings.filter((item) => {
      if (selectedSubtipo !== "all" && item.metadata.subtipo !== selectedSubtipo) return false;
      if (selectedEstado !== "all" && item.metadata.estado_operativo !== selectedEstado) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = [
          item.name,
          item.destination_name,
          item.city,
          item.state,
          item.description,
          ...item.metadata.destacados_clave,
          ...item.metadata.insignias_destacadas,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [listings, selectedSubtipo, selectedEstado, search]);

  const canonicalUrl = `https://hotelesdevenezuela.com/${THEME_PARK_ZOO_CATEGORY_SLUG}`;

  return (
    <div className="min-h-screen bg-[#0e011f] text-white font-sans">
      <SeoHead
        title="Zoológicos, Acuarios y Parques Temáticos en Venezuela | Hoteles de Venezuela"
        description="Guía oficial de zoológicos, acuarios, parques acuáticos, parques recreativos y centros de conservación en Venezuela. Consulta estado operativo, destacados clave y dónde hospedarte cerca con 0% comisiones."
        canonicalUrl={canonicalUrl}
        schemas={[
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: `${THEME_PARK_ZOO_CATEGORY_NAME} en Venezuela`,
            description:
              "Directorio oficial de zoológicos, acuarios, parques acuáticos, parques temáticos y centros de conservación en Venezuela con hospedajes cercanos sin comisiones.",
            url: canonicalUrl,
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Inicio", item: "https://hotelesdevenezuela.com/" },
              {
                "@type": "ListItem",
                position: 2,
                name: THEME_PARK_ZOO_CATEGORY_NAME,
                item: canonicalUrl,
              },
            ],
          },
        ]}
      />

      {/* Hero Dark-Mode Glassmorphism con acentos dorados, magenta y turquesa */}
      <section
        className="relative overflow-hidden pt-16 pb-16 sm:pt-20 sm:pb-20 px-4 sm:px-6 border-b border-white/10"
        style={{
          background:
            "radial-gradient(circle at 18% 18%, rgba(0,200,212,0.2), transparent 45%), radial-gradient(circle at 82% 24%, rgba(255,0,150,0.18), transparent 45%), linear-gradient(150deg, #0e011f 0%, #1a0533 60%, #0e011f 100%)",
        }}
      >
        <div className="max-w-6xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-[#D4AF37]/40 text-[#D4AF37] text-[11px] font-black uppercase tracking-[0.2em] mb-5">
            <PawPrint className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Fauna, Parques Acuáticos & Recreación Familiar</span>
          </div>

          <h1
            className="text-3xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight max-w-4xl mx-auto"
            style={{ fontFamily: "'Playfair Display', serif" }}
          >
            Zoológicos, Acuarios y{" "}
            <span
              style={{
                background: "linear-gradient(90deg, #00C8D4, #FF0096)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Parques Temáticos
            </span>{" "}
            en Venezuela
          </h1>

          <p className="text-slate-300 text-sm sm:text-base mt-5 max-w-2xl mx-auto leading-relaxed">
            Explora zoológicos, acuarios, parques acuáticos, bosques recreativos y centros de
            conservación con información verificada de estado operativo, insignias familiares y{" "}
            <strong className="text-[#00C8D4]">hospedajes cercanos con 0% comisiones</strong>.
          </p>

          {/* Barra de filtros */}
          <div className="mt-9 max-w-4xl mx-auto rounded-3xl p-4 sm:p-5 bg-white/[0.06] border border-white/15 backdrop-blur-xl shadow-2xl grid grid-cols-1 md:grid-cols-12 gap-3 text-left">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar parque, ciudad, fauna o atracción..."
                className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#0e011f]/80 border border-white/15 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#00C8D4]"
              />
            </div>

            <div className="md:col-span-4">
              <select
                value={selectedSubtipo}
                onChange={(e) => setSelectedSubtipo(e.target.value)}
                aria-label="Filtrar por subtipo de recinto"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0e011f]/80 border border-white/15 text-xs font-bold text-white focus:outline-none focus:border-[#00C8D4]"
              >
                <option value="all">Todos los subtipos</option>
                {(Object.keys(THEME_PARK_ZOO_SUBTIPO_LABELS) as ThemeParkZooSubtipo[]).map((key) => (
                  <option key={key} value={key}>
                    {THEME_PARK_ZOO_SUBTIPO_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={selectedEstado}
                onChange={(e) => setSelectedEstado(e.target.value)}
                aria-label="Filtrar por estado operativo"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0e011f]/80 border border-white/15 text-xs font-bold text-white focus:outline-none focus:border-[#FF0096]"
              >
                <option value="all">Cualquier estado</option>
                {(Object.keys(THEME_PARK_ZOO_ESTADO_META) as ThemeParkZooEstadoOperativo[]).map((key) => (
                  <option key={key} value={key}>
                    {THEME_PARK_ZOO_ESTADO_META[key].shortLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Resultados */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Filter className="w-4 h-4 text-[#00C8D4]" />
            <span>
              {filtered.length}{" "}
              {filtered.length === 1 ? "recinto disponible" : "recintos disponibles"}
            </span>
          </div>
          <Link
            href="/hoteles-en-venezuela"
            className="inline-flex items-center gap-1.5 text-xs font-black text-[#00C8D4] hover:underline"
          >
            <Bed className="w-4 h-4" />
            <span>Ver hoteles y posadas con 0% comisiones</span>
          </Link>
        </div>

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center">
            <Loader2 className="w-9 h-9 text-[#00C8D4] animate-spin mb-3" />
            <p className="text-xs font-bold text-slate-400">
              Cargando zoológicos, acuarios y parques temáticos...
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl p-12 bg-white/[0.04] border border-white/10 text-center max-w-2xl mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-[#00C8D4] flex items-center justify-center mx-auto mb-4">
              <Waves className="w-7 h-7 text-white" />
            </div>
            <h2
              className="text-2xl font-bold text-white"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              Catálogo en Expansión Activa
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
              Aún no hay recintos publicados que coincidan con tu filtro. Muy pronto verás fichas
              verificadas de zoológicos, parques acuáticos y parques recreativos como Parque Bararida,
              Bosque Macuto y más, junto a los mejores hoteles cercanos sin comisiones.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link href="/pre-registro">
                <button
                  type="button"
                  className="px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-wider text-white cursor-pointer"
                  style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
                >
                  Registrar un Recinto (Sin WhatsApp obligatorio)
                </button>
              </Link>
              <Link href="/hoteles-en-venezuela">
                <button
                  type="button"
                  className="px-6 py-3 rounded-2xl text-xs font-bold text-white bg-white/10 hover:bg-white/15 border border-white/15 cursor-pointer"
                >
                  Explorar Hoteles en Venezuela
                </button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => {
              const estado = THEME_PARK_ZOO_ESTADO_META[item.metadata.estado_operativo];
              return (
                <Link
                  key={item.id}
                  href={`/establecimiento/${item.slug}`}
                  className="group rounded-3xl overflow-hidden bg-white/[0.05] border border-white/12 hover:border-[#00C8D4]/50 backdrop-blur-md transition-all flex flex-col justify-between text-left shadow-xl"
                >
                  <div>
                    <div className="relative h-52 bg-[#1a0533] overflow-hidden">
                      <img
                        src={optimizeImageUrl(
                          item.primary_image ||
                            "https://images.unsplash.com/photo-1504173010664-32509aeebb62?w=700&auto=format&fit=crop",
                          700
                        )}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0e011f]/85 via-transparent to-transparent" />

                      <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#0e011f]/80 border border-[#D4AF37]/40 text-[#D4AF37] text-[10px] font-black uppercase tracking-wider backdrop-blur-md">
                        {THEME_PARK_ZOO_SUBTIPO_LABELS[item.metadata.subtipo]}
                      </span>

                      <span
                        className={`absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-black backdrop-blur-md ${estado.badgeBg} ${estado.badgeText} ${estado.borderColor}`}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: estado.dotColor }}
                        />
                        {estado.shortLabel}
                      </span>
                    </div>

                    <div className="p-5 space-y-3">
                      <div>
                        <h2
                          className="text-lg font-bold text-white group-hover:text-[#00C8D4] transition-colors line-clamp-1"
                          style={{ fontFamily: "'Playfair Display', serif" }}
                        >
                          {item.name}
                        </h2>
                        <p className="text-xs text-slate-300 mt-1 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#FF0096] shrink-0" />
                          <span>{item.destination_name}, Venezuela</span>
                        </p>
                      </div>

                      {item.description && (
                        <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      )}

                      {item.metadata.insignias_destacadas.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {item.metadata.insignias_destacadas.slice(0, 3).map((b) => (
                            <span
                              key={b}
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#00C8D4]/15 border border-[#00C8D4]/30 text-[#00C8D4] text-[10px] font-bold"
                            >
                              <span>{b}</span>
                            </span>
                          ))}
                        </div>
                      )}

                      {item.metadata.destacados_clave.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {item.metadata.destacados_clave.slice(0, 3).map((sp) => (
                            <span
                              key={sp}
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-amber-100 text-[10px] font-bold"
                            >
                              <Sparkles className="w-2.5 h-2.5 text-[#D4AF37]" />
                              <span>{sp}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-white/10 flex items-center justify-between text-xs font-black">
                    <span className="text-[#00C8D4] inline-flex items-center gap-1">
                      <Compass className="w-3.5 h-3.5" />
                      Ver ficha y hospedaje cercano
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#FF0096] group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Banner de Cross-Selling hacia Hospedajes Directos (0% comisiones) */}
        <div
          className="mt-16 rounded-3xl p-8 sm:p-10 text-center shadow-2xl"
          style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
        >
          <div className="max-w-2xl mx-auto space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/20 text-white text-[10px] font-black uppercase tracking-widest">
              <ShieldCheck className="w-3.5 h-3.5" />
              Trato Directo · 0% Comisiones
            </span>
            <h2
              className="text-2xl sm:text-4xl font-bold text-white"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              ¿Planeando un viaje familiar en Venezuela?
            </h2>
            <p className="text-white/90 text-xs sm:text-sm leading-relaxed">
              Combina tu visita a zoológicos, acuarios y parques temáticos con hoteles y posadas
              boutique verificados donde reservas directo por WhatsApp sin intermediarios.
            </p>
            <div className="pt-2">
              <Link href="/hoteles-en-venezuela">
                <button
                  type="button"
                  className="px-8 py-3.5 rounded-2xl bg-white text-[#FF0096] font-black text-xs sm:text-sm uppercase tracking-wider shadow-xl hover:bg-slate-50 transition-all cursor-pointer"
                >
                  Explorar Hoteles y Posadas Directos →
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
