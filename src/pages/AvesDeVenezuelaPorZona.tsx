import React from "react";
import { useQuery } from "@tanstack/react-query";
import { EditorialReportTemplate } from "@/components/editorial/EditorialReportTemplate";
import {
  buildAvesSeedReportRecord,
  fetchPublishedEditorialReportByCanonicalPath,
} from "@/lib/editorialReportsService";
import { AVES_CANONICAL_PATH } from "@/data/avesVenezuela";
import type { EditorialReportRecord } from "@/types/editorialReport";

const INITIAL_AVES_REPORT = buildAvesSeedReportRecord();

/**
 * Página canónica `/ecoturismo/aves-de-venezuela-por-zona`.
 * Alimentada dinámicamente desde `public.editorial_reports` (con fotos en Cloudflare R2
 * cuando se carguen desde `/admin/marketing/reportajes`) y respaldo inmediato de los
 * 10 ítems semilla + SVG locales para render instantáneo sin parpadeo ni 404.
 */
export function AvesDeVenezuelaPorZona() {
  const { data: report = INITIAL_AVES_REPORT } = useQuery<EditorialReportRecord>({
    queryKey: ["editorial-report-canonical", AVES_CANONICAL_PATH],
    queryFn: async () => {
      const remote = await fetchPublishedEditorialReportByCanonicalPath(AVES_CANONICAL_PATH);
      return remote || INITIAL_AVES_REPORT;
    },
    initialData: INITIAL_AVES_REPORT,
    staleTime: 5 * 60 * 1000,
  });

  return <EditorialReportTemplate report={report} />;
}
