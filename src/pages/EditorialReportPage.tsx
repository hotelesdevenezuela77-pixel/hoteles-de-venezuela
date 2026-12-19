import React, { useEffect } from "react";
import { useRoute, useLocation, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Compass } from "lucide-react";
import { SeoHead } from "@/components/seo/SeoHead";
import { EditorialReportTemplate } from "@/components/editorial/EditorialReportTemplate";
import { fetchPublishedEditorialReportBySlug } from "@/lib/editorialReportsService";
import type { EditorialReportRecord } from "@/types/editorialReport";

/**
 * Ruta pública dinámica `/reportajes/:slug` para todos los Reportajes Top-10
 * publicados desde `/admin/marketing/reportajes`.
 */
export function EditorialReportPage() {
  const [matched, params] = useRoute<{ slug: string }>("/reportajes/:slug");
  const [, setLocation] = useLocation();
  const slug = matched && params ? String(params.slug || "").trim().toLowerCase() : "";

  const {
    data: report,
    isLoading,
  } = useQuery<EditorialReportRecord | null>({
    queryKey: ["editorial-report-slug", slug],
    queryFn: () => fetchPublishedEditorialReportBySlug(slug),
    enabled: Boolean(slug),
    staleTime: 0,
    refetchOnMount: "always",
  });

  // Si el reportaje tiene una ruta canónica dedicada distinta (ej. /ecoturismo/aves-de-venezuela-por-zona), redirigir limpiamente
  useEffect(() => {
    if (
      report?.canonical_path &&
      report.canonical_path !== `/reportajes/${slug}` &&
      report.canonical_path.startsWith("/")
    ) {
      setLocation(report.canonical_path, { replace: true });
    }
  }, [report, slug, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center bg-white text-[#1e293b] px-4">
        <Loader2 className="w-8 h-8 animate-spin text-[#00C8D4] mb-3" />
        <p className="text-xs font-extrabold uppercase tracking-widest text-slate-400">
          Cargando reportaje editorial...
        </p>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center bg-white px-4 text-center">
        <SeoHead
          title="Reportaje no encontrado | Hoteles de Venezuela"
          description="El reportaje solicitado no está disponible o aún se encuentra en edición."
          noIndex
        />
        <span
          className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 shadow-sm"
          style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
        >
          <Compass className="w-7 h-7 text-white" />
        </span>
        <h1
          className="text-2xl sm:text-3xl font-bold text-[#0f172a]"
          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
        >
          Reportaje no disponible
        </h1>
        <p className="text-sm text-slate-500 max-w-md mt-2">
          Es posible que este reportaje todavía esté en borrador o haya sido movido a una nueva dirección.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/ecoturismo/aves-de-venezuela-por-zona"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00C8D4] text-white text-xs font-extrabold hover:opacity-95"
          >
            Ver Aves de Venezuela por Zona
          </Link>
          <Link
            href="/establecimientos"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Explorar Alojamientos
          </Link>
        </div>
      </div>
    );
  }

  return <EditorialReportTemplate report={report} />;
}
