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
 * Alimentada dinámicamente desde `public.editorial_reports` (priorizando fotos reales
 * en Cloudflare R2 `item.image_url` sobre el SVG local) con `placeholderData` inmediato
 * para evitar pantalla en blanco mientras consulta la versión publicada en Supabase.
 */
export function AvesDeVenezuelaPorZona() {
  const { data: report = INITIAL_AVES_REPORT } = useQuery<EditorialReportRecord>({
    queryKey: ["editorial-report-canonical", AVES_CANONICAL_PATH],
    queryFn: async () => {
      const remote = await fetchPublishedEditorialReportByCanonicalPath(AVES_CANONICAL_PATH);
      return remote || INITIAL_AVES_REPORT;
    },
    placeholderData: INITIAL_AVES_REPORT,
    staleTime: 0,
    refetchOnMount: "always",
  });

  return <EditorialReportTemplate report={report} />;
}
