import React, { useEffect, useState } from "react";
import { Link } from "wouter";
import {
  Activity,
  Bed,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  HeartHandshake,
  Leaf,
  MapPin,
  PawPrint,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { TrackedWhatsAppButton } from "@/components/layout/TrackedWhatsAppButton";
import { formatSafeBlogDate } from "@/lib/blogDate";
import { optimizeImageUrl } from "@/lib/utils";
import {
  consolidateAndDeduplicatePublicEstablishments,
  isReceiptPubliclyListed,
  mapPublishedReceiptToPublicEstablishment,
  syncSalesStateFromSupabase,
} from "@/lib/salesDepartmentStore";
import { classifyEstablishmentBlock } from "@/lib/homePrioritiesStore";
import {
  extractThemeParkZooMetadata,
  hasVerifiedDirectContact,
  isThemeParkOrZoo,
  THEME_PARK_ZOO_CATEGORY_NAME,
  THEME_PARK_ZOO_ESTADO_META,
  THEME_PARK_ZOO_GESTION_LABELS,
  THEME_PARK_ZOO_SUBTIPO_LABELS,
  type ThemeParkZooMetadata,
} from "@/types/zooAquarium";

interface NearbyLodging {
  id: number;
  slug: string;
  name: string;
  category_name: string;
  destination_name: string;
  primary_image: string;
  rating_avg: number;
  whatsapp?: string;
  phone?: string;
}

interface LinkedReport {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  featured_image: string;
  reading_time: number;
  published_at?: string | null;
  created_at?: string | null;
}

interface ZooAquariumPublicSectionProps {
  establishment: {
    id: number;
    slug: string;
    name: string;
    destination_name?: string;
    city?: string;
    state?: string;
    hours?: string;
    category_metadata?: unknown;
  };
}

function normalizeGeo(value?: string | null): string {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export const ZooAquariumPublicSection: React.FC<ZooAquariumPublicSectionProps> = ({
  establishment,
}) => {
  const metadata: ThemeParkZooMetadata = extractThemeParkZooMetadata(establishment);
  const estadoInfo = THEME_PARK_ZOO_ESTADO_META[metadata.estado_operativo];

  const [nearbyLodgings, setNearbyLodgings] = useState<NearbyLodging[]>([]);
  const [linkedReports, setLinkedReports] = useState<LinkedReport[]>([]);
  const [loadingRelated, setLoadingRelated] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadRelatedContent() {
      setLoadingRelated(true);
      try {
        const syncedState = await syncSalesStateFromSupabase().catch(() => null);
        const syncedReceipts = syncedState?.receipts || [];
        const publicReceipts = syncedReceipts.filter(isReceiptPubliclyListed);

        const { data: dbEsts } = await supabase
          .from("establishments")
          .select(
            "id, slug, name, city, state, whatsapp, phone, rating_avg, is_featured, membership_tier, categories(name, slug), destinations(name, slug, state), establishment_images(image_url, is_primary)"
          )
          .eq("status", "approved")
          .limit(120);

        const mappedDb = (dbEsts || []).map((row: any) => ({
          id: row.id,
          slug: row.slug,
          name: row.name,
          city: row.city || "",
          state: row.state || row.destinations?.state || "",
          whatsapp: row.whatsapp || "",
          phone: row.phone || "",
          rating_avg: Number(row.rating_avg) || 0,
          category_name: row.categories?.name || "Hotel",
          category_slug: row.categories?.slug || "hoteles",
          destination_name: row.destinations?.name || row.city || row.state || "Venezuela",
          primary_image:
            row.establishment_images?.find((img: any) => img.is_primary)?.image_url ||
            row.establishment_images?.[0]?.image_url ||
            "",
        }));

        const mappedReceipts = publicReceipts.map((r) =>
          mapPublishedReceiptToPublicEstablishment(r, [])
        );

        const publicConsolidated = consolidateAndDeduplicatePublicEstablishments(
          [...mappedDb, ...mappedReceipts],
          syncedReceipts
        );

        // Solo alojamientos públicos (Hoteles, Resorts y Posadas) con contacto directo verificado (0% comisiones)
        const onlyLodgings = publicConsolidated.filter((item: any) => {
          if (item.slug === establishment.slug) return false;
          if (isThemeParkOrZoo(item)) return false;
          if (!hasVerifiedDirectContact(item)) return false;
          const block = classifyEstablishmentBlock(item);
          return block === "hoteles" || block === "posadas";
        });

        const targetDest = normalizeGeo(establishment.destination_name);
        const targetCity = normalizeGeo(establishment.city);
        const targetState = normalizeGeo(establishment.state);

        const scoredLodgings = onlyLodgings
          .map((item: any) => {
            const iDest = normalizeGeo(item.destination_name);
            const iCity = normalizeGeo(item.city);
            const iState = normalizeGeo(item.state);
            let score = 0;
            if (targetDest && (iDest === targetDest || iDest.includes(targetDest) || targetDest.includes(iDest))) {
              score += 50;
            }
            if (targetCity && (iCity === targetCity || iDest.includes(targetCity))) {
              score += 35;
            }
            if (targetState && (iState === targetState || iDest.includes(targetState))) {
              score += 25;
            }
            score += Number(item.rating_avg || 0);
            return { item, score };
          })
          .sort((a, b) => b.score - a.score);

        const exactRegionMatches = scoredLodgings.filter((x) => x.score >= 25).slice(0, 6);
        const finalLodgings = (
          exactRegionMatches.length > 0 ? exactRegionMatches : scoredLodgings.slice(0, 4)
        ).map(({ item }: any) => ({
          id: item.id,
          slug: item.slug,
          name: item.name,
          category_name: item.category_name || "Hospedaje",
          destination_name: item.destination_name || item.city || item.state || "Venezuela",
          primary_image: item.primary_image || "",
          rating_avg: Number(item.rating_avg) || 0,
          whatsapp: item.whatsapp || item.phone || "",
          phone: item.phone || "",
        }));

        // Cargar reportajes editoriales vinculados (o sugeridos por destino/tema)
        const linkedSlugs = metadata.reportajes_vinculados || [];
        let reports: LinkedReport[] = [];
        if (linkedSlugs.length > 0) {
          const { data: exactReports } = await supabase
            .from("blog_posts")
            .select("id, slug, title, excerpt, featured_image, reading_time, published_at, created_at")
            .eq("status", "published")
            .in("slug", linkedSlugs);
          if (Array.isArray(exactReports)) {
            reports = exactReports as LinkedReport[];
          }
        }

        if (reports.length === 0) {
          const { data: allPublished } = await supabase
            .from("blog_posts")
            .select("id, slug, title, excerpt, featured_image, reading_time, published_at, created_at")
            .eq("status", "published")
            .order("created_at", { ascending: false })
            .limit(20);
          if (Array.isArray(allPublished)) {
            const keywords = [targetDest, targetCity, targetState, "parque", "zoologico", "familia", "fauna", "naturaleza"]
              .filter((k) => k && k.length >= 4);
            const matched = allPublished.filter((post: any) => {
              const hay = normalizeGeo(`${post.title} ${post.excerpt || ""}`);
              return keywords.some((kw) => hay.includes(kw));
            });
            reports = (matched.length > 0 ? matched : allPublished).slice(0, 3) as LinkedReport[];
          }
        }

        if (active) {
          setNearbyLodgings(finalLodgings);
          setLinkedReports(reports.slice(0, 4));
        }
      } catch (err) {
        console.warn("Error cargando hospedajes cercanos y reportajes:", err);
      } finally {
        if (active) setLoadingRelated(false);
      }
    }

    loadRelatedContent();
    return () => {
      active = false;
    };
  }, [
    establishment.id,
    establishment.slug,
    establishment.destination_name,
    establishment.city,
    establishment.state,
    (metadata.reportajes_vinculados || []).join(","),
  ]);

  const locationLabel =
    establishment.destination_name || establishment.city || establishment.state || "Venezuela";

  return (
    <div className="space-y-12 text-left">
      {/* ── 1. BLOQUE PRINCIPAL DE ESTADO OPERATIVO, DESTACADOS E INSIGNIAS ── */}
      <section
        className="rounded-3xl p-6 sm:p-10 text-white border border-white/15 shadow-2xl relative overflow-hidden"
        style={{
          background:
            "radial-gradient(circle at 12% 15%, rgba(0,200,212,0.18), transparent 44%), radial-gradient(circle at 88% 22%, rgba(255,0,150,0.16), transparent 45%), linear-gradient(145deg, #0e011f 0%, #1a0533 60%, #0e011f 100%)",
        }}
      >
        {/* Cabecera de badges: Categoría, Subtipo y Estado Operativo claro */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FF0096] text-white text-[11px] font-black uppercase tracking-wider shadow-md">
              <PawPrint className="w-3.5 h-3.5 text-white" />
              <span>{THEME_PARK_ZOO_CATEGORY_NAME}</span>
            </span>

            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/45 text-[#D4AF37] text-[11px] font-black uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{THEME_PARK_ZOO_SUBTIPO_LABELS[metadata.subtipo]}</span>
            </span>
          </div>

          <div
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl border text-xs font-black ${estadoInfo.badgeBg} ${estadoInfo.badgeText} ${estadoInfo.borderColor}`}
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: estadoInfo.dotColor }}
            />
            <span>{estadoInfo.label}</span>
          </div>
        </div>

        {/* Matriz de datos clave del recinto */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          <div className="rounded-2xl p-4 bg-white/[0.05] border border-white/10">
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-8 h-8 rounded-xl bg-[#00C8D4] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-white" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">
                Gestión del Recinto
              </span>
            </div>
            <p className="text-sm font-bold text-white">
              {THEME_PARK_ZOO_GESTION_LABELS[metadata.gestion]}
            </p>
          </div>

          <div className="rounded-2xl p-4 bg-white/[0.05] border border-white/10">
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-8 h-8 rounded-xl bg-[#9B00CC] flex items-center justify-center shrink-0">
                <Activity className="w-4 h-4 text-white" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">
                Clasificación de Visita
              </span>
            </div>
            <p className="text-sm font-bold text-white">
              {THEME_PARK_ZOO_SUBTIPO_LABELS[metadata.subtipo]}
            </p>
          </div>

          <div className="rounded-2xl p-4 bg-white/[0.05] border border-white/10">
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-8 h-8 rounded-xl bg-[#D4AF37] flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4 text-white" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">
                Horario Referencial
              </span>
            </div>
            <p className="text-sm font-bold text-white">
              {establishment.hours || metadata.horario_referencial || "Consultar horario vigente"}
            </p>
          </div>
        </div>

        {/* Destacados Clave + Enfoque / Resumen + Insignias del Target */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-8">
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-2xl p-5 bg-white/[0.05] border border-white/10">
              <div className="flex items-center gap-2.5 mb-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-500 flex items-center justify-center shrink-0">
                  <Leaf className="w-4 h-4 text-white" />
                </div>
                <h2
                  className="text-lg font-bold text-white"
                  style={{ fontFamily: "'Playfair Display', serif" }}
                >
                  Destacados Clave del Recinto
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {metadata.destacados_clave.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-amber-100 text-xs font-bold"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    <span>{item}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl p-5 bg-white/[0.05] border border-white/10">
              <div className="flex items-center gap-2.5 mb-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#00C8D4] flex items-center justify-center shrink-0">
                  <HeartHandshake className="w-4 h-4 text-white" />
                </div>
                <h3
                  className="text-base font-bold text-white"
                  style={{ fontFamily: "'Playfair Display', serif" }}
                >
                  Enfoque & Experiencia del Visitante
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                {metadata.enfoque_resumen}
              </p>
              <p className="text-[11px] text-slate-400 mt-3 pt-3 border-t border-white/10">
                Nota informativa: {estadoInfo.description}
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl p-5 bg-white/[0.05] border border-white/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 rounded-xl bg-[#FF0096] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4 text-white" />
                </div>
                <h3
                  className="text-base font-bold text-white"
                  style={{ fontFamily: "'Playfair Display', serif" }}
                >
                  Insignias y Servicios del Recinto
                </h3>
              </div>
              <ul className="space-y-2.5">
                {metadata.insignias_destacadas.map((srv) => (
                  <li key={srv} className="flex items-center gap-2.5 text-xs sm:text-sm text-white/90">
                    <span className="w-5 h-5 rounded-md bg-[#00C8D4] flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                    </span>
                    <span>{srv}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
              <span className="text-slate-300 font-semibold">Guía oficial Hoteles de Venezuela</span>
              <span className="text-[#00C8D4] font-black">0% Comisiones</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. BLOQUE AUTOMÁTICO DE CROSS-SELLING: DÓNDE HOSPEDARTE CERCA ──── */}
      <section id="donde-hospedarte-cerca" className="space-y-6 scroll-mt-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00C8D4]/12 border border-[#00C8D4]/30 text-[#009fb0] text-[10px] font-black uppercase tracking-[0.2em] mb-2">
              <Bed className="w-3.5 h-3.5" />
              <span>Trato Directo · 0% Comisiones</span>
            </span>
            <h2
              className="text-2xl sm:text-3xl font-bold text-[#0f172a]"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              Dónde hospedarte cerca de {establishment.name}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Hoteles y posadas activos en <strong className="text-slate-900">{locationLabel}</strong>{" "}
              y regiones cercanas con contacto directo por WhatsApp y sin intermediarios.
            </p>
          </div>

          <Link
            href="/hoteles-en-venezuela"
            className="inline-flex items-center gap-1.5 text-xs font-black text-[#FF0096] hover:underline shrink-0"
          >
            <span>Explorar todos los alojamientos</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {loadingRelated ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-72 rounded-3xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : nearbyLodgings.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {nearbyLodgings.map((hotel) => (
              <div
                key={hotel.id}
                className="rounded-3xl overflow-hidden bg-white border border-slate-200/90 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 bg-slate-100 overflow-hidden">
                    <img
                      src={optimizeImageUrl(
                        hotel.primary_image ||
                          "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&auto=format&fit=crop",
                        600
                      )}
                      alt={hotel.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#0e011f]/80 text-white text-[10px] font-black uppercase tracking-wider backdrop-blur-md">
                      {hotel.category_name}
                    </span>
                    {hotel.rating_avg > 0 && (
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/95 text-slate-900 text-[11px] font-black flex items-center gap-1 shadow-sm">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {hotel.rating_avg.toFixed(1)}
                      </span>
                    )}
                  </div>

                  <div className="p-5">
                    <h3
                      className="text-base font-bold text-[#0f172a] line-clamp-1"
                      style={{ fontFamily: "'Playfair Display', serif" }}
                    >
                      {hotel.name}
                    </h3>
                    <p className="text-xs text-slate-500 font-semibold mt-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#00C8D4] shrink-0" />
                      <span className="truncate">{hotel.destination_name}, Venezuela</span>
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 space-y-2">
                  {(hotel.whatsapp || hotel.phone) && (
                    <TrackedWhatsAppButton
                      whatsappNumber={hotel.whatsapp || hotel.phone || ""}
                      establishmentId={hotel.id}
                      establishmentName={hotel.name}
                      establishmentSlug={hotel.slug}
                      buttonLocation="whatsapp_cross_sell_zoologico_parque"
                      customMessage={`Hola! Estoy planeando visitar ${establishment.name} (${locationLabel}) y vi ${hotel.name} en Hoteles de Venezuela. Quisiera consultar disponibilidad directa (0% comisiones).`}
                      className="w-full !py-2.5 !px-4 !rounded-xl !text-[11px] !font-black uppercase tracking-wider"
                    >
                      WhatsApp Directo (0% Comisión)
                    </TrackedWhatsAppButton>
                  )}

                  <Link href={`/establecimiento/${hotel.slug}`} className="block">
                    <button
                      type="button"
                      className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-[#0e011f] text-slate-800 hover:text-white text-xs font-extrabold transition-colors cursor-pointer"
                    >
                      Ver Ficha del Alojamiento →
                    </button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl p-8 bg-slate-50 border border-slate-200 text-center">
            <p className="text-sm text-slate-600 font-semibold">
              Explora todos los hoteles y posadas verificados con trato directo en Venezuela.
            </p>
            <Link href="/hoteles-en-venezuela">
              <button
                type="button"
                className="mt-4 px-6 py-3 rounded-2xl bg-[#00C8D4] text-white text-xs font-black uppercase tracking-wider cursor-pointer"
              >
                Ver Alojamientos con 0% Comisiones
              </button>
            </Link>
          </div>
        )}
      </section>

      {/* ── 3. REPORTAJES EDITORIALES VINCULADOS ──────────────────────────── */}
      {linkedReports.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#9B00CC]/10 border border-[#9B00CC]/25 text-[#9B00CC] text-[10px] font-black uppercase tracking-[0.2em] mb-2">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Guías & Reportajes Relacionados</span>
              </span>
              <h2
                className="text-2xl sm:text-3xl font-bold text-[#0f172a]"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                Lecturas Recomendadas para tu Visita
              </h2>
            </div>

            <Link
              href="/blog"
              className="inline-flex items-center gap-1 text-xs font-black text-[#009fb0] hover:underline shrink-0"
            >
              <span>Ir al Blog</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {linkedReports.map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.slug}`}
                className="group rounded-3xl overflow-hidden bg-white border border-slate-200/90 shadow-sm hover:shadow-lg transition-all flex flex-col"
              >
                <div className="h-40 bg-slate-100 overflow-hidden">
                  <img
                    src={optimizeImageUrl(
                      post.featured_image ||
                        "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=600&auto=format&fit=crop",
                      600
                    )}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {formatSafeBlogDate(post.published_at || post.created_at)} · {post.reading_time || 5} min
                    </p>
                    <h3
                      className="text-base font-bold text-[#0f172a] group-hover:text-[#FF0096] transition-colors mt-1.5 line-clamp-2"
                      style={{ fontFamily: "'Playfair Display', serif" }}
                    >
                      {post.title}
                    </h3>
                    {post.excerpt && (
                      <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                        {post.excerpt}
                      </p>
                    )}
                  </div>
                  <span className="text-xs font-black text-[#009fb0] mt-4 inline-flex items-center gap-1">
                    <span>Leer reportaje</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
