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
  extractZooAquariumMetadata,
  ZOO_ESTADO_OPERATIVO_META,
  ZOO_GESTION_LABELS,
  ZOO_REGIMEN_FAUNA_LABELS,
  ZOO_TIPO_RECINTO_LABELS,
  type ZooAquariumMetadata,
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
  const metadata: ZooAquariumMetadata = extractZooAquariumMetadata(establishment);
  const statusMeta = ZOO_ESTADO_OPERATIVO_META[metadata.estado_operativo];

  const [nearbyLodgings, setNearbyLodgings] = useState<NearbyLodging[]>([]);
  const [linkedReports, setLinkedReports] = useState<LinkedReport[]>([]);
  const [loadingRelated, setLoadingRelated] = useState(true);

  const locationLabel =
    establishment.destination_name || establishment.city || establishment.state || "Venezuela";

  useEffect(() => {
    let active = true;
    async function loadCrossSellingAndReports() {
      setLoadingRelated(true);
      try {
        const [salesState, estRes, destRes, catRes, blogRes] = await Promise.all([
          syncSalesStateFromSupabase().catch(() => null),
          supabase
            .from("establishments")
            .select(
              `
              id, slug, name, city, state, phone, whatsapp, rating_avg, is_featured, status,
              categories (name, slug),
              destinations (name, slug, state),
              establishment_images (image_url, is_primary)
            `
            )
            .eq("status", "approved"),
          supabase.from("destinations").select("id, slug, name, state"),
          supabase.from("categories").select("id, slug, name"),
          supabase
            .from("blog_posts")
            .select("id, slug, title, excerpt, featured_image, reading_time, published_at, created_at")
            .eq("status", "published")
            .order("id", { ascending: false }),
        ]);

        if (!active) return;

        // 1. Módulo automático "Dónde hospedarte cerca" (solo hospedajes activos habilitados por pre-registro)
        const syncedReceipts = Array.isArray(salesState?.receipts) ? salesState.receipts : [];
        const destRows = (destRes.data || []) as Array<{
          id: number;
          slug: string;
          name: string;
          state: string;
        }>;
        const catRows = (catRes.data || []) as Array<{ id: number; slug: string; name: string }>;

        const mappedReceipts = syncedReceipts
          .filter(isReceiptPubliclyListed)
          .map((r) => mapPublishedReceiptToPublicEstablishment(r, destRows, catRows) as any);

        const mappedDb = (estRes.data || []).map((item: any) => ({
          id: item.id,
          slug: item.slug,
          name: item.name,
          category_name: item.categories?.name || "Alojamiento",
          category_slug: item.categories?.slug || "",
          destination_name: item.destinations?.name || item.city || item.state || "Venezuela",
          destination_slug: item.destinations?.slug || "",
          state: item.destinations?.state || item.state || "",
          primary_image:
            item.establishment_images?.find((img: any) => img.is_primary)?.image_url ||
            item.establishment_images?.[0]?.image_url ||
            "",
          rating_avg: item.rating_avg || 0,
          whatsapp: item.whatsapp || item.phone || "",
          phone: item.phone || "",
          is_featured: Boolean(item.is_featured),
          services: "[]",
        }));

        const publicCatalog = consolidateAndDeduplicatePublicEstablishments(
          [...mappedDb, ...mappedReceipts],
          syncedReceipts
        );

        const targetTokens = [
          normalizeGeo(establishment.destination_name),
          normalizeGeo(establishment.city),
          normalizeGeo(establishment.state),
        ].filter(Boolean);

        // Solo hoteles y posadas (excluir el propio recinto)
        const onlyLodgings = publicCatalog.filter((item: any) => {
          if (item.slug === establishment.slug) return false;
          const block = classifyEstablishmentBlock(item);
          return block === "hoteles" || block === "posadas";
        });

        const sameLocation = onlyLodgings.filter((item: any) => {
          const itemGeo = `${normalizeGeo(item.destination_name)} ${normalizeGeo(item.state)} ${normalizeGeo(item.city)}`;
          return targetTokens.some((tok) => tok.length >= 3 && itemGeo.includes(tok));
        });

        const chosenLodgings = (sameLocation.length > 0 ? sameLocation : onlyLodgings)
          .sort((a: any, b: any) => (b.rating_avg || 0) - (a.rating_avg || 0))
          .slice(0, 3)
          .map((item: any) => ({
            id: item.id,
            slug: item.slug,
            name: item.name,
            category_name: item.category_name || "Hospedaje Verificado",
            destination_name: item.destination_name || "Venezuela",
            primary_image: item.primary_image || "",
            rating_avg: item.rating_avg || 0,
            whatsapp: item.whatsapp || item.phone || "",
            phone: item.phone || "",
          }));

        setNearbyLodgings(chosenLodgings);

        // 2. Reportajes editoriales vinculados o del destino
        const allBlogs = (blogRes.data || []) as LinkedReport[];
        const explicitSlugs = metadata.reportajes_vinculados || [];
        const explicitMatches = explicitSlugs
          .map((slug) => allBlogs.find((b) => b.slug === slug))
          .filter(Boolean) as LinkedReport[];

        const geoMatches = allBlogs.filter((b) => {
          if (explicitMatches.some((m) => m.slug === b.slug)) return false;
          const haystack = normalizeGeo(`${b.title} ${b.excerpt} ${b.slug}`);
          const nameTok = normalizeGeo(establishment.name);
          return (
            (nameTok.length >= 4 && haystack.includes(nameTok)) ||
            targetTokens.some((tok) => tok.length >= 4 && haystack.includes(tok))
          );
        });

        setLinkedReports([...explicitMatches, ...geoMatches].slice(0, 3));
      } catch (err) {
        console.warn("ZooAquariumPublicSection load warning:", err);
      } finally {
        if (active) setLoadingRelated(false);
      }
    }

    loadCrossSellingAndReports();
  }, [
    establishment.id,
    establishment.slug,
    establishment.name,
    establishment.destination_name,
    establishment.city,
    establishment.state,
  ]);

  return (
    <div className="space-y-12 mt-10 text-left">
      {/* 1. BLOQUE PRINCIPAL DE METADATOS DEL RECINTO (DARK-MODE GLASSMORPHISM HDV) */}
      <section
        className="rounded-3xl p-6 sm:p-8 lg:p-10 text-white shadow-2xl border border-white/10 relative overflow-hidden"
        style={{
          background:
            "radial-gradient(circle at 88% 15%, rgba(212,175,55,0.16), transparent 40%), linear-gradient(145deg, #0e011f 0%, #1a0533 65%, #120829 100%)",
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5 pb-6 border-b border-white/10">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#00C8D4]/20 border border-[#00C8D4]/40 text-[#00C8D4] text-[10px] font-black uppercase tracking-widest">
                <PawPrint className="w-3.5 h-3.5" />
                Zoológicos y Acuarios · {ZOO_TIPO_RECINTO_LABELS[metadata.tipo_recinto]}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37] text-[10px] font-black uppercase tracking-widest">
                <ShieldCheck className="w-3.5 h-3.5" />
                Trato Directo · 0% Comisiones
              </span>
            </div>

            <h2
              className="text-2xl sm:text-3xl font-bold text-white leading-tight"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              Ficha de Conservación, Fauna y Estado Operativo
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              {metadata.enfoque_conservacion}
            </p>
          </div>

          {/* Tarjeta destacada de Estado Operativo */}
          <div
            className={`rounded-2xl p-4 border shrink-0 max-w-sm ${statusMeta.badgeBg} ${statusMeta.borderColor}`}
          >
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider">
              <Activity className="w-4 h-4 shrink-0" style={{ color: statusMeta.dotColor }} />
              <span className={statusMeta.badgeText}>{statusMeta.label}</span>
            </div>
            <p className="text-[11px] text-slate-200 mt-1.5 leading-snug">
              {statusMeta.description}
            </p>
            {(establishment.hours || metadata.horario_referencial) && (
              <p className="text-[11px] text-white/90 font-bold flex items-center gap-1.5 mt-2 pt-2 border-t border-white/10">
                <Clock className="w-3.5 h-3.5 text-[#00C8D4] shrink-0" />
                <span>{establishment.hours || metadata.horario_referencial}</span>
              </p>
            )}
          </div>
        </div>

        {/* Clasificación Técnica + Fauna Destacada + Servicios Visitante */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-6">
          {/* Gestión & Régimen */}
          <div className="rounded-2xl p-5 bg-white/[0.05] border border-white/10 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#9B00CC] flex items-center justify-center shrink-0">
                <Leaf className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-sm font-black uppercase tracking-wider text-white">
                Gestión & Régimen de Fauna
              </h3>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold block">
                  Tipo de Recinto
                </span>
                <span className="text-white font-bold mt-0.5 block">
                  {ZOO_TIPO_RECINTO_LABELS[metadata.tipo_recinto]}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold block">
                  Administración / Gestión
                </span>
                <span className="text-white font-bold mt-0.5 block">
                  {ZOO_GESTION_LABELS[metadata.gestion]}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold block">
                  Régimen de Hábitat
                </span>
                <span className="text-[#00C8D4] font-bold mt-0.5 block">
                  {ZOO_REGIMEN_FAUNA_LABELS[metadata.regimen_fauna]}
                </span>
              </div>
            </div>
          </div>

          {/* Fauna Destacada */}
          <div className="rounded-2xl p-5 bg-white/[0.05] border border-white/10 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#D4AF37] flex items-center justify-center shrink-0">
                <PawPrint className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-sm font-black uppercase tracking-wider text-white">
                Especies & Fauna Destacada
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {metadata.fauna_destacada.map((species) => (
                <span
                  key={species}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/35 text-amber-100 text-xs font-bold"
                >
                  <Sparkles className="w-3 h-3 text-[#D4AF37] shrink-0" />
                  <span>{species}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Servicios para el visitante */}
          <div className="rounded-2xl p-5 bg-white/[0.05] border border-white/10 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#00C8D4] flex items-center justify-center shrink-0">
                <HeartHandshake className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-sm font-black uppercase tracking-wider text-white">
                Servicios para el Visitante
              </h3>
            </div>
            <ul className="space-y-2">
              {metadata.servicios_visitante.map((service) => (
                <li key={service} className="flex items-center gap-2 text-xs text-slate-200 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-[#00C8D4] shrink-0" />
                  <span>{service}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 2. MÓDULO AUTOMÁTICO DE CROSS-SELLING: "DÓNDE HOSPEDARTE CERCA" */}
      {!loadingRelated && nearbyLodgings.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF0096]/10 border border-[#FF0096]/25 text-[#FF0096] text-[10px] font-black uppercase tracking-widest mb-2">
                <Bed className="w-3.5 h-3.5" />
                Reserva Directa · 0% Comisiones
              </span>
              <h2
                className="text-2xl sm:text-3xl font-bold text-[#0f172a]"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                Dónde hospedarte cerca de {establishment.name}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Hoteles y posadas verificados en {locationLabel} con contacto directo por WhatsApp sin intermediarios.
              </p>
            </div>
            <Link
              href="/establecimientos"
              className="text-xs font-black uppercase tracking-wider text-[#00C8D4] hover:text-[#FF0096] inline-flex items-center gap-1 shrink-0"
            >
              <span>Ver todos los alojamientos</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {nearbyLodgings.map((hotel) => (
              <div
                key={hotel.slug}
                className="rounded-3xl bg-white border border-slate-200/90 overflow-hidden shadow-sm hover:shadow-xl transition-all flex flex-col justify-between"
              >
                <div>
                  <Link href={`/establecimiento/${hotel.slug}`}>
                    <div className="h-44 overflow-hidden relative bg-slate-100 cursor-pointer">
                      <img
                        src={
                          hotel.primary_image
                            ? optimizeImageUrl(hotel.primary_image, 600)
                            : "/placeholder-hotel.jpg"
                        }
                        alt={hotel.name}
                        loading="lazy"
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                      />
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#0e011f]/85 text-white text-[10px] font-black uppercase tracking-wider">
                        {hotel.category_name}
                      </span>
                      {hotel.rating_avg > 0 && (
                        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/95 text-[#0f172a] text-[10px] font-black inline-flex items-center gap-1 shadow-xs">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          {hotel.rating_avg.toFixed(1)}
                        </span>
                      )}
                    </div>
                  </Link>
                  <div className="p-5">
                    <p className="text-[11px] font-bold text-[#00C8D4] flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      <span>{hotel.destination_name}</span>
                    </p>
                    <Link href={`/establecimiento/${hotel.slug}`}>
                      <h3 className="text-base font-extrabold text-[#0f172a] hover:text-[#FF0096] transition-colors mt-1 line-clamp-2 cursor-pointer">
                        {hotel.name}
                      </h3>
                    </Link>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-0 space-y-2">
                  {hotel.whatsapp && (
                    <TrackedWhatsAppButton
                      whatsappNumber={hotel.whatsapp}
                      establishmentId={hotel.id}
                      establishmentName={hotel.name}
                      establishmentSlug={hotel.slug}
                      buttonLocation="zoo_cross_selling_hospedaje_cercano"
                      customMessage={`Hola! Estoy planeando visitar ${establishment.name} (${locationLabel}) y vi ${hotel.name} en Hoteles de Venezuela. ¿Tienen disponibilidad directa?`}
                      className="!w-full !py-2.5 !px-4 !rounded-xl !text-[11px] !font-black"
                    >
                      WhatsApp Directo (0% Comisión)
                    </TrackedWhatsAppButton>
                  )}
                  <Link href={`/establecimiento/${hotel.slug}`}>
                    <button
                      type="button"
                      className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                    >
                      Ver Ficha del Alojamiento →
                    </button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. REPORTAJES EDITORIALES ASOCIADOS DEL RECINTO O DESTINO */}
      {!loadingRelated && linkedReports.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#00C8D4]/10 border border-[#00C8D4]/25 text-[#00C8D4] text-[10px] font-black uppercase tracking-widest mb-2">
                <BookOpen className="w-3.5 h-3.5" />
                Guías y Reportajes Relacionados
              </span>
              <h2
                className="text-2xl sm:text-3xl font-bold text-[#0f172a]"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                Reportajes sobre {locationLabel} y su Biodiversidad
              </h2>
            </div>
            <Link
              href="/blog"
              className="text-xs font-black uppercase tracking-wider text-[#FF0096] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <span>Ver todos los reportajes</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {linkedReports.map((post) => {
              const safeDate = formatSafeBlogDate(post.published_at, post.created_at);
              return (
                <article
                  key={post.id}
                  className="rounded-3xl bg-white border border-slate-200/90 overflow-hidden shadow-sm hover:shadow-xl transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="h-40 overflow-hidden bg-slate-100 relative">
                      <img
                        src={
                          post.featured_image
                            ? optimizeImageUrl(post.featured_image, 600)
                            : "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600"
                        }
                        alt={post.title}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-xl bg-[#00C8D4] text-[#0e011f] text-[10px] font-black uppercase">
                        {post.reading_time || 6} Min de lectura
                      </span>
                    </div>
                    <div className="p-5">
                      {safeDate && (
                        <span className="text-[10px] font-bold text-slate-400 block mb-1">
                          {safeDate}
                        </span>
                      )}
                      <h3 className="text-sm font-extrabold text-[#0f172a] line-clamp-2 leading-snug">
                        {post.title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-2 line-clamp-2">{post.excerpt}</p>
                    </div>
                  </div>
                  <div className="px-5 pb-5 pt-0">
                    <Link href={`/blog/${post.slug}`}>
                      <span className="text-xs font-extrabold text-[#FF0096] hover:underline inline-flex items-center gap-1 cursor-pointer">
                        Leer reportaje completo →
                      </span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
