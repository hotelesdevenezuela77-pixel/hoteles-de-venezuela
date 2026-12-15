import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import {
  Activity,
  Bed,
  ChevronRight,
  Clock,
  Leaf,
  Loader2,
  MapPin,
  PawPrint,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { SeoHead } from "@/components/seo/SeoHead";
import { optimizeImageUrl } from "@/lib/utils";
import {
  isReceiptPubliclyListed,
  mapPublishedReceiptToPublicEstablishment,
  syncSalesStateFromSupabase,
} from "@/lib/salesDepartmentStore";
import {
  extractZooAquariumMetadata,
  isZooOrAquarium,
  ZOO_AQUARIUM_CATEGORY_NAME,
  ZOO_AQUARIUM_CATEGORY_SLUG,
  ZOO_ESTADO_OPERATIVO_META,
  ZOO_TIPO_RECINTO_LABELS,
  type ZooAquariumMetadata,
  type ZooEstadoOperativoType,
  type ZooRecintoType,
} from "@/types/zooAquarium";

interface ZooListing {
  id: number;
  slug: string;
  name: string;
  description: string;
  destination_name: string;
  state: string;
  primary_image: string;
  hours?: string;
  metadata: ZooAquariumMetadata;
}

export function ZoologicosYAcuarios() {
  const [listings, setListings] = useState<ZooListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTipo, setSelectedTipo] = useState<"all" | ZooRecintoType>("all");
  const [selectedEstado, setSelectedEstado] = useState<"all" | ZooEstadoOperativoType>("all");

  useEffect(() => {
    let active = true;
    async function loadZoosAndAquariums() {
      setLoading(true);
      try {
        const [salesState, estRes, destRes, catRes] = await Promise.all([
          syncSalesStateFromSupabase().catch(() => null),
          supabase
            .from("establishments")
            .select(
              `
              *,
              categories (id, name, slug),
              destinations (id, name, slug, state),
              establishment_images (image_url, is_primary)
            `
            )
            .eq("status", "approved")
            .order("name", { ascending: true }),
          supabase.from("destinations").select("id, slug, name, state"),
          supabase.from("categories").select("id, slug, name"),
        ]);

        if (!active) return;

        const destRows = (destRes.data || []) as Array<{
          id: number;
          slug: string;
          name: string;
          state: string;
        }>;
        const catRows = (catRes.data || []) as Array<{ id: number; slug: string; name: string }>;

        const bySlug = new Map<string, ZooListing>();

        for (const row of (estRes.data || []) as any[]) {
          if (!isZooOrAquarium(row)) continue;
          const primaryImg =
            row.establishment_images?.find((img: any) => img.is_primary)?.image_url ||
            row.establishment_images?.[0]?.image_url ||
            "";
          bySlug.set(row.slug, {
            id: row.id,
            slug: row.slug,
            name: row.name,
            description: row.description || "",
            destination_name: row.destinations?.name || row.city || row.state || "Venezuela",
            state: row.destinations?.state || row.state || "",
            primary_image: primaryImg,
            hours: row.hours || "",
            metadata: extractZooAquariumMetadata(row),
          });
        }

        const syncedReceipts = Array.isArray(salesState?.receipts) ? salesState.receipts : [];
        for (const r of syncedReceipts.filter(isReceiptPubliclyListed)) {
          const mapped = mapPublishedReceiptToPublicEstablishment(r, destRows, catRows) as any;
          if (!isZooOrAquarium(mapped)) continue;
          if (!bySlug.has(mapped.slug)) {
            bySlug.set(mapped.slug, {
              id: mapped.id,
              slug: mapped.slug,
              name: mapped.name,
              description: mapped.description || "",
              destination_name: mapped.destination_name || "Venezuela",
              state: mapped.state || "",
              primary_image: mapped.primary_image || "",
              hours: mapped.hours || "",
              metadata: extractZooAquariumMetadata(mapped),
            });
          }
        }

        setListings(Array.from(bySlug.values()));
      } catch (err) {
        console.warn("Error cargando Zoológicos y Acuarios:", err);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadZoosAndAquariums();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return listings.filter((item) => {
      if (selectedTipo !== "all" && item.metadata.tipo_recinto !== selectedTipo) return false;
      if (selectedEstado !== "all" && item.metadata.estado_operativo !== selectedEstado) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.destination_name.toLowerCase().includes(q) ||
        item.state.toLowerCase().includes(q) ||
        item.metadata.fauna_destacada.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [listings, searchQuery, selectedTipo, selectedEstado]);

  const schemas = useMemo(
    () => [
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: `${ZOO_AQUARIUM_CATEGORY_NAME} en Venezuela | Hoteles de Venezuela`,
        description:
          "Guía oficial de parques zoológicos, acuarios, parques marinos y centros de conservación en Venezuela con estado operativo, fauna destacada y hospedajes cercanos sin comisiones.",
        url: `https://hotelesdevenezuela.com/${ZOO_AQUARIUM_CATEGORY_SLUG}`,
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: "https://hotelesdevenezuela.com/" },
          {
            "@type": "ListItem",
            position: 2,
            name: ZOO_AQUARIUM_CATEGORY_NAME,
            item: `https://hotelesdevenezuela.com/${ZOO_AQUARIUM_CATEGORY_SLUG}`,
          },
        ],
      },
    ],
    []
  );

  return (
    <div className="min-h-screen bg-[#0e011f] text-white font-sans pb-20">
      <SeoHead
        title="Zoológicos y Acuarios en Venezuela | Parques Marinos y Conservación | Hoteles de Venezuela"
        description="Descubre los principales parques zoológicos, acuarios, parques marinos y centros de conservación de fauna en Venezuela: especies destacadas, estado operativo y hoteles cercanos con 0% comisiones."
        canonicalUrl={`https://hotelesdevenezuela.com/${ZOO_AQUARIUM_CATEGORY_SLUG}`}
        schemas={schemas}
      />

      {/* HERO DARK-MODE GLASSMORPHISM */}
      <section
        className="relative overflow-hidden py-16 sm:py-20 px-4 sm:px-6 border-b border-white/10"
        style={{
          background:
            "radial-gradient(circle at 20% 25%, rgba(0,200,212,0.18), transparent 45%), radial-gradient(circle at 82% 20%, rgba(212,175,55,0.16), transparent 44%), linear-gradient(150deg, #0e011f 0%, #1a0533 65%, #0e011f 100%)",
        }}
      >
        <div className="max-w-6xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/35 text-[#D4AF37] text-[11px] font-black uppercase tracking-[0.18em] mb-5">
            <PawPrint className="w-3.5 h-3.5" />
            <span>Biodiversidad, Fauna & Conservación en Venezuela</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-white leading-tight max-w-4xl mx-auto">
            Zoológicos, Acuarios y{" "}
            <span
              style={{
                background: "linear-gradient(90deg, #00C8D4, #FF0096)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Centros de Conservación
            </span>{" "}
            en Venezuela
          </h1>

          <p className="text-slate-300 text-sm sm:text-base mt-4 max-w-2xl mx-auto leading-relaxed">
            Consulta el estado operativo actualizado, especies emblemáticas y servicios para
            visitantes de cada recinto, junto a hoteles y posadas cercanos con trato directo y{" "}
            <strong className="text-[#00C8D4]">0% comisiones</strong>.
          </p>

          {/* Filtros */}
          <div className="mt-8 max-w-4xl mx-auto rounded-3xl p-4 bg-white/[0.06] border border-white/15 backdrop-blur-xl grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre, ciudad o especie (ej. Manatíes)..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#00C8D4]"
              />
            </div>

            <div className="md:col-span-4">
              <select
                value={selectedTipo}
                onChange={(e) => setSelectedTipo(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs font-bold text-white focus:outline-none focus:border-[#00C8D4]"
              >
                <option value="all">Todos los tipos de recinto</option>
                {(Object.keys(ZOO_TIPO_RECINTO_LABELS) as ZooRecintoType[]).map((k) => (
                  <option key={k} value={k}>
                    {ZOO_TIPO_RECINTO_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={selectedEstado}
                onChange={(e) => setSelectedEstado(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs font-bold text-white focus:outline-none focus:border-[#FF0096]"
              >
                <option value="all">Cualquier estado</option>
                {(Object.keys(ZOO_ESTADO_OPERATIVO_META) as ZooEstadoOperativoType[]).map((k) => (
                  <option key={k} value={k}>
                    {ZOO_ESTADO_OPERATIVO_META[k].shortLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* LISTADO DE RECINTOS */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 space-y-12">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-9 h-9 animate-spin text-[#00C8D4]" />
            <p className="text-xs font-bold text-slate-400">
              Cargando zoológicos, acuarios y centros de conservación...
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl p-10 bg-white/[0.05] border border-white/12 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#00C8D4] flex items-center justify-center mx-auto">
              <Leaf className="w-7 h-7 text-white" />
            </div>
            <h2 className="text-xl font-serif font-bold text-white">
              {listings.length === 0
                ? "Próximamente: Directorio Nacional de Zoológicos y Acuarios"
                : "No hay recintos que coincidan con tu filtro"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
              {listings.length === 0
                ? "¿Diriges un parque zoológico, acuario, parque marino o centro de conservación en Venezuela? Registra su ficha oficial sin comisiones."
                : "Prueba limpiando el buscador o seleccionando otro tipo de recinto o estado operativo."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/pre-registro"
                className="px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-wider text-white shadow-lg"
                style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
              >
                Registrar Recinto Oficial
              </Link>
              <Link
                href="/establecimientos"
                className="px-6 py-3 rounded-2xl text-xs font-bold text-white bg-white/10 hover:bg-white/15 border border-white/15"
              >
                Explorar Hoteles y Posadas
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => {
              const statusMeta = ZOO_ESTADO_OPERATIVO_META[item.metadata.estado_operativo];
              return (
                <article
                  key={item.slug}
                  className="rounded-3xl bg-white/[0.05] border border-white/12 overflow-hidden flex flex-col justify-between text-left hover:border-[#00C8D4]/50 transition-all shadow-xl"
                >
                  <div>
                    <Link href={`/establecimiento/${item.slug}`}>
                      <div className="h-48 overflow-hidden relative bg-[#1a0533] cursor-pointer">
                        <img
                          src={
                            item.primary_image
                              ? optimizeImageUrl(item.primary_image, 600)
                              : "https://images.unsplash.com/photo-1534567153574-2b12153a87f0?w=600"
                          }
                          alt={item.name}
                          loading="lazy"
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                        />
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#0e011f]/85 text-[#D4AF37] border border-[#D4AF37]/40 text-[10px] font-black uppercase tracking-wider">
                          {ZOO_TIPO_RECINTO_LABELS[item.metadata.tipo_recinto]}
                        </span>
                        <span
                          className={`absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black border backdrop-blur-md ${statusMeta.badgeBg} ${statusMeta.badgeText} ${statusMeta.borderColor}`}
                        >
                          <Activity className="w-3 h-3" />
                          {statusMeta.shortLabel}
                        </span>
                      </div>
                    </Link>

                    <div className="p-5 space-y-3">
                      <p className="text-[11px] font-bold text-[#00C8D4] flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span>{item.destination_name}, Venezuela</span>
                      </p>

                      <Link href={`/establecimiento/${item.slug}`}>
                        <h2 className="text-lg font-serif font-bold text-white hover:text-[#00C8D4] transition-colors line-clamp-2 cursor-pointer">
                          {item.name}
                        </h2>
                      </Link>

                      <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                        {item.metadata.enfoque_conservacion || item.description}
                      </p>

                      {item.metadata.fauna_destacada.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {item.metadata.fauna_destacada.slice(0, 4).map((sp) => (
                            <span
                              key={sp}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-amber-100 text-[10px] font-bold"
                            >
                              <Sparkles className="w-2.5 h-2.5 text-[#D4AF37]" />
                              {sp}
                            </span>
                          ))}
                        </div>
                      )}

                      {(item.hours || item.metadata.horario_referencial) && (
                        <p className="text-[11px] text-slate-400 flex items-center gap-1.5 pt-1">
                          <Clock className="w-3.5 h-3.5 text-[#00C8D4] shrink-0" />
                          <span className="truncate">
                            {item.hours || item.metadata.horario_referencial}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="p-5 pt-0">
                    <Link href={`/establecimiento/${item.slug}`}>
                      <button
                        type="button"
                        className="w-full py-3 px-4 rounded-2xl text-xs font-black text-white flex items-center justify-center gap-1.5 shadow-md hover:opacity-95 transition-all cursor-pointer"
                        style={{ background: "linear-gradient(135deg, #00C8D4 0%, #9B00CC 100%)" }}
                      >
                        <span>Ver Fauna, Horarios y Hoteles Cercanos</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Banner Cross-Selling de Hospedaje Directo */}
        <div
          className="rounded-3xl p-7 sm:p-10 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-2xl"
          style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
        >
          <div className="text-left max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-white text-[10px] font-black uppercase tracking-widest">
              <ShieldCheck className="w-3.5 h-3.5" />
              0% Comisiones · Trato Directo
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white">
              ¿Planeas visitar un zoológico o acuario en familia?
            </h2>
            <p className="text-white/90 text-xs sm:text-sm leading-relaxed">
              Encuentra hoteles, posadas boutique y resorts verificados cerca de tu destino con
              contacto directo por WhatsApp sin intermediarios.
            </p>
          </div>
          <Link
            href="/establecimientos"
            className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl bg-white text-[#FF0096] font-black text-xs sm:text-sm shadow-xl hover:bg-slate-50 transition-all shrink-0"
          >
            <Bed className="w-4 h-4" />
            <span>Explorar Hospedajes Cercanos</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
