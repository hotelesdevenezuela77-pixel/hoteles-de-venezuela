import React, { useMemo, useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, ChevronRight, Layers, Sparkles } from "lucide-react";
import {
  fetchPublishedEditorialReports,
  getDefaultSeedEditorialReports,
} from "@/lib/editorialReportsService";
import {
  resolveEditorialReportCoverUrl,
  type EditorialReportRecord,
} from "@/types/editorialReport";

export interface TopEditorialReportsBlockProps {
  /** Excluye el slug del reportaje actual cuando se usa como bloque relacionado */
  excludeSlug?: string;
  /** Cantidad máxima de tarjetas visibles */
  limit?: number;
  /** Estilo visual: sección completa en Home o bloque compacto al pie de guías/reportajes */
  variant?: "home" | "compact";
  kicker?: string;
  title?: string;
  subtitle?: string;
}

const SEED_PUBLISHED_REPORTS = getDefaultSeedEditorialReports().filter(
  (r) => r.status === "published"
);

function EditorialReportCardCover({ report }: { report: EditorialReportRecord }) {
  const { primaryUrl, fallbackUrl } = resolveEditorialReportCoverUrl(report);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const activeSrc = failedSrc === primaryUrl ? fallbackUrl : primaryUrl;
  const firstAlt = report.items?.[0]?.image_alt || `${report.title} — Hoteles de Venezuela`;

  return (
    <img
      key={activeSrc}
      src={activeSrc}
      alt={firstAlt}
      width={640}
      height={400}
      loading="lazy"
      decoding="async"
      onError={() => {
        if (activeSrc !== fallbackUrl) {
          setFailedSrc(primaryUrl);
        }
      }}
      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
    />
  );
}

/**
 * Bloque reutilizable de Reportajes Editoriales Top-10.
 * Alimentado en vivo desde `public.editorial_reports` (solo `status = 'published'`,
 * ordenados por publicación/actualización), enlazando a `canonical_path` y priorizando
 * las imágenes reales hospedadas en Cloudflare R2 (`item.image_url`) sobre cualquier SVG.
 */
export function TopEditorialReportsBlock({
  excludeSlug,
  limit = 6,
  variant = "home",
  kicker,
  title,
  subtitle,
}: TopEditorialReportsBlockProps) {
  const fetchLimit = excludeSlug ? limit + 1 : limit;

  const { data: reports = SEED_PUBLISHED_REPORTS } = useQuery<EditorialReportRecord[]>({
    queryKey: ["published-editorial-reports-block", fetchLimit],
    queryFn: () => fetchPublishedEditorialReports(fetchLimit),
    placeholderData: SEED_PUBLISHED_REPORTS,
    staleTime: 60 * 1000,
    refetchOnMount: "always",
  });

  const visibleReports = useMemo(() => {
    const cleanExclude = String(excludeSlug || "").trim().toLowerCase();
    return reports
      .filter((rep) => rep.status === "published")
      .filter((rep) => (!cleanExclude ? true : rep.slug.toLowerCase() !== cleanExclude))
      .slice(0, limit);
  }, [reports, excludeSlug, limit]);

  if (visibleReports.length === 0) {
    return null;
  }

  const isCompact = variant === "compact";
  const resolvedKicker =
    kicker ||
    (isCompact ? "REPORTAJES TOP-10 · CURADURÍA HDV" : "REPORTAJES TOP-10 · EDICIÓN ESPECIAL");
  const resolvedTitle =
    title ||
    (isCompact ? "Explora otros Reportajes Top-10 de Venezuela" : "Reportajes Top-10 de Venezuela");
  const resolvedSubtitle =
    subtitle ||
    (isCompact
      ? "Guías visuales curadas por nuestro equipo editorial sobre biodiversidad, posadas boutique y destinos únicos con contacto directo 0 % comisiones."
      : "Selecciones curadas por Hoteles de Venezuela sobre aves, fauna autóctona y posadas exclusivas, con rutas prácticas y trato directo 0 % comisiones.");

  const gridColsClass =
    visibleReports.length === 1
      ? "grid-cols-1 max-w-xl"
      : visibleReports.length === 2
        ? "grid-cols-1 md:grid-cols-2"
        : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  const content = (
    <div className={isCompact ? "space-y-6" : "max-w-7xl mx-auto px-4 sm:px-6 space-y-9"}>
      {/* Cabecera */}
      <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-4">
        <div className="space-y-2 text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-black uppercase tracking-wider text-[#0f172a] shadow-2xs">
            <span
              className="w-5 h-5 rounded-md flex items-center justify-center shrink-0"
              style={{ backgroundColor: "#FF0096" }}
            >
              <Sparkles className="w-3 h-3 text-white" />
            </span>
            <span>{resolvedKicker}</span>
          </div>

          <h2
            className={
              isCompact
                ? "text-xl sm:text-2xl font-bold text-[#0f172a] tracking-tight"
                : "text-3xl sm:text-4xl font-bold text-[#0f172a] tracking-tight"
            }
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            {resolvedTitle}
          </h2>

          <p className="text-slate-600 text-xs sm:text-sm max-w-2xl font-medium leading-relaxed">
            {resolvedSubtitle}
          </p>
        </div>

        <Link
          href="/guia"
          className="text-xs font-black uppercase tracking-wider text-[#00C8D4] hover:text-[#FF0096] flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
        >
          <span>Ver guías y rutas</span>
          <ChevronRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Grid de Reportajes */}
      <div className={`grid ${gridColsClass} gap-6`}>
        {visibleReports.map((report) => {
          const targetHref =
            report.canonical_path && report.canonical_path.startsWith("/")
              ? report.canonical_path
              : `/reportajes/${report.slug}`;
          const itemCount = Array.isArray(report.items) ? report.items.length : 10;
          const summaryText = report.seo_description || report.subtitle || "";
          const previewTags = (report.filter_groups || []).slice(0, 3);

          return (
            <article
              key={report.id || report.slug}
              className="group bg-white rounded-3xl overflow-hidden border border-slate-200/90 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between h-full text-left"
            >
              <div>
                <Link href={targetHref} className="block relative aspect-[16/10] overflow-hidden bg-slate-100">
                  <EditorialReportCardCover report={report} />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0e011f]/65 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-xs text-[#0f172a] text-[10px] font-black uppercase tracking-wider shadow-xs">
                      <BookOpen className="w-3 h-3 text-[#00C8D4]" />
                      <span>{report.breadcrumb_section_label || "Reportaje"}</span>
                    </span>
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-white text-[10px] font-black uppercase tracking-wider shadow-xs"
                      style={{ backgroundColor: "#FF0096" }}
                    >
                      <Layers className="w-3 h-3" />
                      <span>Top {itemCount}</span>
                    </span>
                  </div>
                </Link>

                <div className="p-5 sm:p-6 space-y-3">
                  <Link href={targetHref} className="block">
                    <h3
                      className="text-lg sm:text-xl font-bold text-[#0f172a] group-hover:text-[#FF0096] transition-colors leading-snug line-clamp-2"
                      style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                    >
                      {report.title}
                    </h3>
                  </Link>

                  {summaryText && (
                    <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed line-clamp-3 font-medium">
                      {summaryText}
                    </p>
                  )}

                  {previewTags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {previewTags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-0.5 rounded-lg bg-slate-50 border border-slate-200/90 text-[10px] font-bold text-slate-600"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-1">
                <Link
                  href={targetHref}
                  className="inline-flex items-center justify-between w-full px-4 py-2.5 rounded-2xl bg-slate-50 group-hover:bg-[#00C8D4] text-[#0f172a] group-hover:text-white border border-slate-200/90 group-hover:border-[#00C8D4] text-xs font-extrabold transition-colors"
                >
                  <span>Explorar Reportaje Top {itemCount}</span>
                  <ArrowRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );

  if (isCompact) {
    return (
      <section
        aria-label="Reportajes Top-10 publicados"
        className="rounded-3xl bg-slate-50/80 border border-slate-200/80 p-6 sm:p-8"
      >
        {content}
      </section>
    );
  }

  return (
    <section
      aria-label="Reportajes Top-10 de Venezuela"
      className="py-16 sm:py-20 bg-white border-b border-slate-200/70"
    >
      {content}
    </section>
  );
}
