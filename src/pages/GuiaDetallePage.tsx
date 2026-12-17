import { useEffect, useState } from "react";
import { useRoute } from "wouter";
import { Loader2 } from "lucide-react";
import { ExpeditionGuideView } from "@/components/guides/ExpeditionGuideView";
import { GuiaEntityTemplate } from "@/components/guides/GuiaEntityTemplate";
import { fetchGuiaEntityBySlug, getGuiaEntityFromSeed } from "@/lib/guiaEntitiesService";
import type { GuiaEntity } from "@/types/guiaEntity";

/**
 * Controlador unificado para /guia/:slug.
 * 1. Si el slug corresponde a una ficha informativa estructurada (GuiaEntity / datos_guia JSONB),
 *    renderiza la plantilla unificada <GuiaEntityTemplate />.
 * 2. En caso contrario, delega sin alteraciones a <ExpeditionGuideView /> para preservar el 100%
 *    de las guías de expedición GPS existentes.
 */
export function GuiaDetallePage() {
  const [match, params] = useRoute<{ slug: string }>("/guia/:slug");
  const slug = match && params?.slug ? String(params.slug) : "";

  const [resolvedSlug, setResolvedSlug] = useState<string>(() => slug);
  const [guiaEntity, setGuiaEntity] = useState<GuiaEntity | null>(() =>
    slug ? getGuiaEntityFromSeed(slug) : null
  );
  const [checkingEntity, setCheckingEntity] = useState<boolean>(() =>
    Boolean(slug && !getGuiaEntityFromSeed(slug))
  );

  useEffect(() => {
    let active = true;

    if (!slug) {
      setGuiaEntity(null);
      setResolvedSlug("");
      setCheckingEntity(false);
      return;
    }

    const immediate = getGuiaEntityFromSeed(slug);
    if (immediate) {
      setGuiaEntity(immediate);
      setResolvedSlug(slug);
      setCheckingEntity(false);
      return;
    }

    setCheckingEntity(true);
    fetchGuiaEntityBySlug(slug)
      .then((found) => {
        if (!active) return;
        setGuiaEntity(found);
        setResolvedSlug(slug);
        setCheckingEntity(false);
      })
      .catch(() => {
        if (!active) return;
        setGuiaEntity(null);
        setResolvedSlug(slug);
        setCheckingEntity(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (checkingEntity && resolvedSlug !== slug) {
    return (
      <div className="min-h-[65vh] bg-[#F8FAFC] flex flex-col items-center justify-center gap-3 px-4">
        <Loader2 className="w-8 h-8 text-[#00C8D4] animate-spin" />
        <p className="text-xs font-medium text-slate-500">Cargando guía informativa...</p>
      </div>
    );
  }

  if (guiaEntity && resolvedSlug === slug) {
    return <GuiaEntityTemplate guia={guiaEntity} />;
  }

  return <ExpeditionGuideView />;
}
