import React, { useMemo, useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  Binoculars,
  Bird,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Compass,
  Eye,
  Feather,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Sunrise,
  Trees,
  Waves,
} from "lucide-react";
import { SeoHead } from "@/components/seo/SeoHead";
import { ClusterAuthorityCtaBlock } from "@/components/seo/ClusterAuthorityCtaBlock";
import { TopEditorialReportsBlock } from "@/components/editorial/TopEditorialReportsBlock";
import {
  resolveAbsoluteCanonicalUrl,
  resolveAbsoluteMediaUrl,
  resolveEditorialItemImageUrl,
  type EditorialIconKey,
  type EditorialReportItem,
  type EditorialReportRecord,
} from "@/types/editorialReport";

const ICON_MAP: Record<EditorialIconKey, React.ComponentType<{ className?: string }>> = {
  bird: Bird,
  compass: Compass,
  trees: Trees,
  shield: ShieldCheck,
  map_pin: MapPin,
  building: Building2,
  waves: Waves,
  sparkles: Sparkles,
  calendar: Calendar,
  binoculars: Binoculars,
  feather: Feather,
  star: Star,
};

function renderEditorialIcon(iconKey: EditorialIconKey | string | undefined, className: string) {
  const IconComp = ICON_MAP[(iconKey as EditorialIconKey) || "sparkles"] || Sparkles;
  return <IconComp className={className} />;
}

function ReportCardImage({ item }: { item: EditorialReportItem }) {
  const primarySrc = resolveEditorialItemImageUrl(item);
  const fallbackSrc = item.fallback_image_path || "/images/placeholder-hdv.svg";
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const activeSrc = failedSrc === primarySrc ? fallbackSrc : primarySrc;

  return (
    <img
      key={activeSrc}
      src={activeSrc}
      alt={item.image_alt || `${item.title} — Hoteles de Venezuela`}
      width={800}
      height={520}
      loading="lazy"
      decoding="async"
      onError={() => {
        if (activeSrc !== fallbackSrc) {
          setFailedSrc(primarySrc);
        }
      }}
      className="w-full h-full object-cover"
    />
  );
}

export interface EditorialReportTemplateProps {
  report: EditorialReportRecord;
  isPreviewMode?: boolean;
}

export function EditorialReportTemplate({
  report,
  isPreviewMode = false,
}: EditorialReportTemplateProps) {
  const [activeGroup, setActiveGroup] = useState<string>("Todas");

  const filterGroups = useMemo(() => {
    if (Array.isArray(report.filter_groups) && report.filter_groups.length > 0) {
      return report.filter_groups;
    }
    return Array.from(new Set(report.items.map((it) => it.filter_group).filter(Boolean)));
  }, [report.filter_groups, report.items]);

  const filteredItems = useMemo(() => {
    if (activeGroup === "Todas") return report.items;
    return report.items.filter((item) => item.filter_group === activeGroup);
  }, [activeGroup, report.items]);

  const groupCounts = useMemo(() => {
    const counts: Record<string, number> = { Todas: report.items.length };
    for (const grp of filterGroups) {
      counts[grp] = report.items.filter((item) => item.filter_group === grp).length;
    }
    return counts;
  }, [filterGroups, report.items]);

  const canonicalUrl = resolveAbsoluteCanonicalUrl(report.canonical_path);
  const ogImageAbsolute = resolveAbsoluteMediaUrl(report.og_image_url);
  const publishedDate = (report.published_at || report.created_at || "2026-12-19").slice(0, 10);
  const modifiedDate = (report.updated_at || publishedDate).slice(0, 10);

  const jsonLdSchemas = useMemo(() => {
    const articleSchema = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: report.title,
      description: report.seo_description || report.subtitle,
      image: [ogImageAbsolute],
      inLanguage: "es-VE",
      datePublished: publishedDate,
      dateModified: modifiedDate,
      author: {
        "@type": "Organization",
        name: "Hoteles de Venezuela",
        url: "https://hotelesdevenezuela.com/",
      },
      publisher: {
        "@type": "Organization",
        name: "Hoteles de Venezuela",
        url: "https://hotelesdevenezuela.com/",
        logo: {
          "@type": "ImageObject",
          url: "https://hotelesdevenezuela.com/images/logo-hdv.png",
        },
      },
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": canonicalUrl,
      },
    };

    const itemListSchema = {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: report.title,
      description: report.seo_description || report.subtitle,
      itemListOrder: "https://schema.org/ItemListOrderAscending",
      numberOfItems: report.items.length,
      itemListElement: report.items.map((item, idx) => {
        const itemImg = resolveAbsoluteMediaUrl(resolveEditorialItemImageUrl(item));
        const anchorUrl = `${canonicalUrl}#ave-${item.slug}`;
        return {
          "@type": "ListItem",
          position: item.order || idx + 1,
          name: item.subtitle ? `${item.title} (${item.subtitle})` : item.title,
          url: anchorUrl,
          item: {
            "@type": "Thing",
            name: item.title,
            ...(item.subtitle ? { alternateName: item.subtitle } : {}),
            description: `${item.location_label}. ${item.habitat_or_context} ${item.best_time_label}`.trim(),
            image: itemImg,
            url: anchorUrl,
          },
        };
      }),
    };

    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Inicio",
          item: "https://hotelesdevenezuela.com/",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: report.breadcrumb_section_label || "Reportajes",
          item: resolveAbsoluteCanonicalUrl(report.breadcrumb_section_href || "/parques"),
        },
        {
          "@type": "ListItem",
          position: 3,
          name: report.title,
          item: canonicalUrl,
        },
      ],
    };

    return [articleSchema, itemListSchema, breadcrumbSchema];
  }, [report, canonicalUrl, ogImageAbsolute, publishedDate, modifiedDate]);

  return (
    <div className="min-h-screen bg-white text-[#1e293b] font-sans">
      {!isPreviewMode && (
        <SeoHead
          title={report.seo_title || `${report.title} | Hoteles de Venezuela`}
          description={report.seo_description || report.subtitle}
          keywords={report.seo_keywords}
          canonicalUrl={canonicalUrl}
          ogImage={ogImageAbsolute}
          ogType="article"
          schemas={jsonLdSchemas}
        />
      )}

      {/* Cabecera Full-Bleed Corporativa con fusión blanca inferior */}
      <header className="relative w-full overflow-hidden bg-gradient-to-br from-[#0e011f] via-[#1a0533] to-[#0e011f] pt-14 pb-24 md:pt-20 md:pb-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, #00C8D4 0%, transparent 70%)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, #FF0096 0%, transparent 70%)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white via-white/55 to-transparent"
        />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 text-center">
          {/* Breadcrumb rastreable */}
          <nav
            aria-label="Breadcrumb"
            className="inline-flex items-center flex-wrap justify-center gap-1.5 text-xs font-semibold text-slate-300 mb-6 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-sm"
          >
            <Link href="/" className="hover:text-[#00C8D4] transition-colors">
              Inicio
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link
              href={report.breadcrumb_section_href || "/parques"}
              className="hover:text-[#00C8D4] transition-colors"
            >
              {report.breadcrumb_section_label || "Reportajes"}
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-white font-bold" aria-current="page">
              {report.title}
            </span>
          </nav>

          <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.26em] text-[#00C8D4] mb-3">
            {report.category_kicker}
          </p>

          <h1
            className="text-3xl sm:text-5xl md:text-[54px] font-bold text-white leading-tight max-w-4xl mx-auto"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            {report.title}
          </h1>

          {report.subtitle && (
            <p className="mt-4 text-sm sm:text-base md:text-lg text-slate-200 max-w-3xl mx-auto leading-relaxed font-medium">
              {report.subtitle}
            </p>
          )}

          {/* Métricas rápidas */}
          {Array.isArray(report.hero_metrics) && report.hero_metrics.length > 0 && (
            <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3 max-w-3xl mx-auto">
              {report.hero_metrics.slice(0, 4).map((stat, idx) => (
                <div
                  key={`${stat.label}-${idx}`}
                  className="bg-white/95 backdrop-blur-md rounded-2xl p-3.5 border border-slate-200/80 shadow-md flex items-center gap-3 text-left"
                >
                  <span
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
                    style={{ backgroundColor: stat.bg || "#00C8D4" }}
                  >
                    {renderEditorialIcon(stat.icon, "w-4 h-4 text-white")}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">
                      {stat.label}
                    </p>
                    <p className="text-xs sm:text-sm font-black text-[#0f172a] truncate">
                      {stat.value}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 -mt-4 relative z-10">
        {/* Panel de Filtro + Índice Rápido */}
        <section
          aria-label="Filtros e índice del reportaje"
          className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 mb-10"
        >
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <span
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
                style={{ backgroundColor: "#00C8D4" }}
              >
                <MapPin className="w-5 h-5 text-white" />
              </span>
              <div>
                <h2
                  className="text-lg sm:text-xl font-bold text-[#0f172a]"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                >
                  {report.filter_title || "Explora por zona de Venezuela"}
                </h2>
                <p className="text-xs text-slate-500 font-medium">
                  {report.filter_subtitle ||
                    "Filtra por categoría o salta directamente a cada ficha."}
                </p>
              </div>
            </div>

            {filterGroups.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {["Todas", ...filterGroups].map((group) => {
                  const isSelected = activeGroup === group;
                  return (
                    <button
                      key={group}
                      type="button"
                      onClick={() => setActiveGroup(group)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                        isSelected
                          ? "bg-[#00C8D4] text-white border-[#00C8D4] shadow-sm"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#00C8D4]/60 hover:bg-cyan-50/40"
                      }`}
                    >
                      {group}{" "}
                      <span
                        className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] ${
                          isSelected
                            ? "bg-white/25 text-white"
                            : "bg-white text-slate-500 border border-slate-200"
                        }`}
                      >
                        {groupCounts[group] ?? 0}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Índice de anclas directas */}
          <div className="pt-4">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
              Índice rápido ({report.items.length} elementos)
            </p>
            <div className="flex flex-wrap gap-2">
              {report.items.map((item, idx) => (
                <a
                  key={item.id}
                  href={`#ave-${item.slug}`}
                  onClick={() => {
                    if (activeGroup !== "Todas" && activeGroup !== item.filter_group) {
                      setActiveGroup("Todas");
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-pink-50 border border-slate-200 hover:border-[#FF0096]/40 text-xs font-bold text-[#1e293b] hover:text-[#FF0096] transition-colors"
                >
                  <span className="text-[10px] font-black text-[#00C8D4] tabular-nums">
                    {String(item.order || idx + 1).padStart(2, "0")}
                  </span>
                  <span>{item.title}</span>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Tarjetas Editoriales Top-10 */}
        <section aria-label={`Listado de ${report.title}`} className="space-y-8">
          {filteredItems.map((item, idx) => {
            const orderNum = item.order || idx + 1;
            return (
              <article
                key={item.id}
                id={`ave-${item.slug}`}
                className="scroll-mt-24 bg-white rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow overflow-hidden"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  {/* Columna de imagen optimizada */}
                  <div className="lg:col-span-5 relative bg-slate-50 border-b lg:border-b-0 lg:border-r border-slate-100 flex flex-col">
                    <div className="relative w-full aspect-[800/520] overflow-hidden bg-slate-100">
                      <ReportCardImage item={item} />
                      <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-black text-white bg-[#0e011f]/90 backdrop-blur-xs tabular-nums">
                          #{String(orderNum).padStart(2, "0")}
                        </span>
                        {item.filter_group && (
                          <span
                            className="px-2.5 py-1 rounded-full text-[11px] font-extrabold text-white shadow-xs"
                            style={{ backgroundColor: item.accent_hex || "#00C8D4" }}
                          >
                            {item.filter_group}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Estado + consejo de campo + enlaces */}
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4 bg-slate-50/70">
                      <div className="space-y-2.5">
                        {item.status_badge && (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#00C8D4] shrink-0" />
                            <span>{item.status_badge}</span>
                          </div>
                        )}

                        {item.field_tip && (
                          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90">
                            <p className="text-[10px] font-black uppercase tracking-wider text-[#9B00CC] flex items-center gap-1.5 mb-1">
                              <Binoculars className="w-3.5 h-3.5" />
                              Consejo de campo
                            </p>
                            <p className="text-xs text-slate-600 leading-relaxed font-medium">
                              {item.field_tip}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        {item.links?.primary_href && item.links?.primary_label && (
                          <Link
                            href={item.links.primary_href}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-cyan-50 border border-slate-200 hover:border-[#00C8D4] text-xs font-bold text-[#0f172a] transition-colors"
                          >
                            <Compass className="w-3.5 h-3.5 text-[#00C8D4]" />
                            <span>{item.links.primary_label}</span>
                          </Link>
                        )}
                        {item.links?.secondary_href && item.links?.secondary_label && (
                          <Link
                            href={item.links.secondary_href}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-purple-50 border border-slate-200 hover:border-[#9B00CC]/50 text-xs font-bold text-[#0f172a] transition-colors"
                          >
                            <Trees className="w-3.5 h-3.5 text-[#9B00CC]" />
                            <span>{item.links.secondary_label}</span>
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Columna de ficha técnica */}
                  <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
                    <div>
                      {item.badge && (
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-pink-50 border border-[#FF0096]/25 text-[11px] font-extrabold text-[#FF0096]">
                            <Sparkles className="w-3 h-3" />
                            {item.badge}
                          </span>
                        </div>
                      )}

                      <h2
                        className="text-2xl sm:text-3xl font-bold text-[#0f172a] leading-snug"
                        style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                      >
                        {item.title}
                      </h2>
                      {item.subtitle && (
                        <p className="text-sm sm:text-base italic font-medium text-slate-500 mt-0.5">
                          {item.subtitle}
                        </p>
                      )}

                      {/* Grid Zona + Mejor época */}
                      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                          <div className="flex items-center gap-2 mb-1.5">
                            <span
                              className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                              style={{ backgroundColor: "#00C8D4" }}
                            >
                              <MapPin className="w-3.5 h-3.5 text-white" />
                            </span>
                            <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                              Zona / Ubicación
                            </h3>
                          </div>
                          <p className="text-xs sm:text-sm font-semibold text-[#1e293b] leading-snug">
                            {item.location_label}
                          </p>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                          <div className="flex items-center gap-2 mb-1.5">
                            <span
                              className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                              style={{ backgroundColor: "#9B00CC" }}
                            >
                              <Sunrise className="w-3.5 h-3.5 text-white" />
                            </span>
                            <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                              Mejor época y horario
                            </h3>
                          </div>
                          <p className="text-xs sm:text-sm font-medium text-[#1e293b] leading-snug">
                            {item.best_time_label}
                          </p>
                        </div>
                      </div>

                      {/* Hábitat / Contexto */}
                      {item.habitat_or_context && (
                        <div className="mt-4 p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80">
                          <div className="flex items-center gap-2 mb-1.5">
                            <span
                              className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                              style={{ backgroundColor: "#10b981" }}
                            >
                              <Trees className="w-3.5 h-3.5 text-white" />
                            </span>
                            <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                              Entorno / Parque Nacional
                            </h3>
                          </div>
                          <p className="text-xs sm:text-sm text-[#1e293b] leading-relaxed font-medium">
                            {item.habitat_or_context}
                          </p>
                        </div>
                      )}

                      {/* Highlights / Rasgos clave */}
                      {item.highlights && item.highlights.length > 0 && (
                        <div className="mt-4">
                          <div className="flex items-center gap-2 mb-2.5">
                            <span
                              className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                              style={{ backgroundColor: "#FF0096" }}
                            >
                              <Eye className="w-3.5 h-3.5 text-white" />
                            </span>
                            <h3 className="text-xs font-black uppercase tracking-wider text-[#0f172a]">
                              Claves de identificación y destacados
                            </h3>
                          </div>
                          <ul className="space-y-2">
                            {item.highlights.map((trait, hIdx) => (
                              <li
                                key={hIdx}
                                className="flex items-start gap-2.5 text-xs sm:text-sm text-[#1e293b] leading-relaxed"
                              >
                                <CheckCircle2 className="w-4 h-4 text-[#00C8D4] shrink-0 mt-0.5" />
                                <span>{trait}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* CTA de alojamiento 0% comisiones */}
                    {item.links?.lodging_href && item.links?.lodging_label && (
                      <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                            ¿Dónde hospedarte en esta zona?
                          </p>
                          <p className="text-xs font-semibold text-slate-600">
                            Reserva directo por WhatsApp con anfitriones verificados · 0% comisiones
                          </p>
                        </div>
                        <Link
                          href={item.links.lodging_href}
                          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold text-white shadow-sm hover:opacity-95 transition-opacity shrink-0"
                          style={{
                            background: "linear-gradient(135deg, #00C8D4 0%, #0284c7 100%)",
                          }}
                        >
                          <Building2 className="w-4 h-4" />
                          <span>{item.links.lodging_label}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {/* Bloque de consejos prácticos */}
        {report.tips_section?.items && report.tips_section.items.length > 0 && (
          <section
            aria-label={report.tips_section.title || "Recomendaciones de campo"}
            className="mt-14 bg-slate-50 rounded-3xl border border-slate-200 p-6 sm:p-8"
          >
            <div className="max-w-3xl mb-6">
              {report.tips_section.kicker && (
                <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#FF0096] mb-1.5">
                  {report.tips_section.kicker}
                </p>
              )}
              <h2
                className="text-2xl sm:text-3xl font-bold text-[#0f172a]"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                {report.tips_section.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {report.tips_section.items.map((tip, tIdx) => (
                <div
                  key={`${tip.title}-${tIdx}`}
                  className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs"
                >
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center mb-3.5 shadow-xs"
                    style={{ backgroundColor: tip.bg || "#00C8D4" }}
                  >
                    {renderEditorialIcon(tip.icon, "w-5 h-5 text-white")}
                  </span>
                  <h3 className="text-sm font-black text-[#0f172a] mb-1.5">{tip.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{tip.body}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Cierre CTA Corporativa Oficial (Gradiente Magenta -> Púrpura · 0% comisiones) */}
        {report.cta_section?.title && (
          <section
            aria-label="Reserva directa sin comisiones"
            className="mt-12 rounded-3xl p-7 sm:p-10 text-white shadow-xl relative overflow-hidden"
            style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
          >
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="max-w-2xl">
                {report.cta_section.kicker && (
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-white/85 mb-2">
                    {report.cta_section.kicker}
                  </p>
                )}
                <h2
                  className="text-2xl sm:text-3xl font-bold text-white leading-tight"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                >
                  {report.cta_section.title}
                </h2>
                {report.cta_section.body && (
                  <p className="mt-2.5 text-sm sm:text-base text-white/90 leading-relaxed">
                    {report.cta_section.body}
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                <Link
                  href={report.cta_section.primary_href || "/establecimientos"}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white text-[#FF0096] font-extrabold text-sm shadow-lg hover:bg-slate-50 transition-colors"
                >
                  <Building2 className="w-4 h-4" />
                  <span>{report.cta_section.primary_label || "Explorar Alojamientos"}</span>
                </Link>
                {report.cta_section.secondary_href && report.cta_section.secondary_label && (
                  <Link
                    href={report.cta_section.secondary_href}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold text-sm transition-colors"
                  >
                    <Trees className="w-4 h-4" />
                    <span>{report.cta_section.secondary_label}</span>
                  </Link>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Otros Reportajes Top-10 publicados (enlazado interno editorial + R2) */}
        {!isPreviewMode && (
          <div className="mt-12">
            <TopEditorialReportsBlock
              variant="compact"
              excludeSlug={report.slug}
              limit={3}
            />
          </div>
        )}

        {/* Retorno limpio al Home (/) dentro del clúster SEO */}
        <div className="mt-10">
          <ClusterAuthorityCtaBlock
            slug={report.canonical_path.replace(/^\/+/, "")}
            title={report.title}
            contentType="estatica"
            categoryLabel={report.breadcrumb_section_label || "Reportaje Editorial HDV"}
            variant="light"
          />
        </div>
      </main>
    </div>
  );
}
