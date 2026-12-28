import React from "react";
import { Award, ShieldCheck } from "lucide-react";
import {
  EXCELLENCE_SEAL_IMAGE_SM_URL,
  EXCELLENCE_SEAL_IMAGE_URL,
  type ExcellenceSealAward,
} from "@/lib/excellenceSealStore";
import { VERIFIED_HDV_SEAL_IMAGE_URL } from "@/lib/establishmentSeals";

interface ExcellenceSealBadgeProps {
  award: ExcellenceSealAward;
  variant?: "card-emblem" | "card-pill" | "detail-showcase";
  className?: string;
}

/**
 * Componente visual oficial del Sello "Certificado de Excelencia 2027 — Premio a la Excelencia"
 * de Hoteles de Venezuela.
 */
export function ExcellenceSealBadge({
  award,
  variant = "card-emblem",
  className = "",
}: ExcellenceSealBadgeProps) {
  const edition = award.edition || "2027";
  const altText = `Certificado de Excelencia ${edition} — Premio a la Excelencia Hoteles de Venezuela · ${award.name}`;

  if (variant === "card-pill") {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide text-white shadow-md border border-amber-300/60 ${className}`}
        style={{
          background: "linear-gradient(135deg, #9B00CC 0%, #FF0096 55%, #b45309 100%)",
        }}
        title={`Certificado de Excelencia ${edition} · Código ${award.awardCode}`}
      >
        <span className="w-3.5 h-3.5 rounded-full bg-white/20 flex items-center justify-center shrink-0">
          <Award className="w-2.5 h-2.5 text-white stroke-[2.5]" />
        </span>
        <span>EXCELENCIA {edition}</span>
      </span>
    );
  }

  if (variant === "card-emblem") {
    return (
      <div
        className={`relative rounded-full bg-white/95 p-1 shadow-[0_6px_18px_rgba(14,1,31,0.38)] ring-2 ring-amber-400/85 pointer-events-none select-none shrink-0 ${className}`}
        title={`Certificado de Excelencia ${edition} — Hoteles de Venezuela`}
      >
        <img
          src={EXCELLENCE_SEAL_IMAGE_SM_URL}
          alt={altText}
          className="w-full h-full object-contain rounded-full"
          loading="lazy"
          width={64}
          height={64}
        />
      </div>
    );
  }

  // variant === "detail-showcase"
  return (
    <div
      className={`rounded-3xl border border-amber-200/80 bg-gradient-to-br from-white via-amber-50/40 to-fuchsia-50/35 p-5 sm:p-6 shadow-md shadow-amber-900/5 ${className}`}
    >
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
        <div className="shrink-0 relative">
          <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl bg-white p-2 shadow-lg shadow-amber-900/10 border border-amber-200/90 flex items-center justify-center">
            <img
              src={EXCELLENCE_SEAL_IMAGE_URL}
              alt={altText}
              className="w-full h-full object-contain"
              loading="lazy"
              width={128}
              height={128}
            />
          </div>
        </div>

        <div className="flex-1 text-center sm:text-left min-w-0">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-2">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest text-white shadow-xs"
              style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
            >
              <Award className="w-3 h-3 text-white" />
              Premio a la Excelencia {edition}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0e011f] text-white text-[10px] font-bold tracking-wider">
              <ShieldCheck className="w-3 h-3 text-[#00C8D4]" />
              {award.awardCode}
            </span>
          </div>

          <h3
            className="text-lg sm:text-xl font-bold text-[#0f172a] leading-snug"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            Certificado de Excelencia {edition} — Hoteles de Venezuela
          </h3>

          <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
            {award.citation ||
              "Distinción editorial exclusiva otorgada por Hoteles de Venezuela a establecimientos de alto perfil que sobresalen por su hospitalidad, diseño y experiencia fuera de serie."}
          </p>

          <p className="text-[11px] font-semibold text-slate-400 mt-2.5">
            Adjudicación curatorial oficial · Independiente del Sello de Verificado HDV · 0% comisiones en reservas directas.
          </p>
        </div>
      </div>
    </div>
  );
}

interface EstablishmentSealsOverlayProps {
  isVerifiedHdv: boolean;
  excellenceAward: ExcellenceSealAward | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Contenedor unificado de emblemas circulares oficiales (Sello Verificado HDV + Certificado de Excelencia 2027)
 * con z-index elevado y contraste garantizado sobre fotografías de tarjetas, mapas y fichas.
 */
export function EstablishmentSealsOverlay({
  isVerifiedHdv,
  excellenceAward,
  size = "md",
  className = "",
}: EstablishmentSealsOverlayProps) {
  if (!isVerifiedHdv && !excellenceAward) return null;

  const verifiedSize =
    size === "sm"
      ? "w-10 h-10"
      : size === "lg"
        ? "w-14 h-14"
        : "w-12 h-12";
  const excellenceSize =
    size === "sm"
      ? "w-11 h-11"
      : size === "lg"
        ? "w-16 h-16"
        : "w-14 h-14";

  return (
    <div
      className={`flex items-end gap-1.5 pointer-events-none select-none z-30 ${className}`}
    >
      {isVerifiedHdv && (
        <div
          className={`${verifiedSize} rounded-full bg-white/95 p-0.5 shadow-[0_6px_16px_rgba(14,1,31,0.35)] ring-2 ring-[#00C8D4]/85 shrink-0`}
          title="Establecimiento Verificado Oficial · Sello HDV"
        >
          <img
            src={VERIFIED_HDV_SEAL_IMAGE_URL}
            alt="Sello de Verificado Hoteles de Venezuela"
            className="w-full h-full object-contain rounded-full"
            loading="lazy"
            width={56}
            height={56}
          />
        </div>
      )}
      {excellenceAward && (
        <ExcellenceSealBadge
          award={excellenceAward}
          variant="card-emblem"
          className={excellenceSize}
        />
      )}
    </div>
  );
}

interface EstablishmentSealsPillsProps {
  isVerifiedHdv: boolean;
  excellenceAward: ExcellenceSealAward | null;
  verifiedLabel?: string;
  className?: string;
}

/**
 * Etiquetas compactas unificadas (RECOMENDADO HDV + EXCELENCIA 2027) para cabeceras de tarjeta,
 * comparador, mapa interactivo y ficha pública.
 */
export function EstablishmentSealsPills({
  isVerifiedHdv,
  excellenceAward,
  verifiedLabel = "RECOMENDADO HDV",
  className = "",
}: EstablishmentSealsPillsProps) {
  if (!isVerifiedHdv && !excellenceAward) return null;

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {isVerifiedHdv && (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide bg-[#FF0096] text-white shadow-md">
          <span className="w-3.5 h-3.5 rounded-full bg-white/20 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-2.5 h-2.5 text-white stroke-[2.5]" />
          </span>
          <span>{verifiedLabel}</span>
        </span>
      )}
      {excellenceAward && (
        <ExcellenceSealBadge award={excellenceAward} variant="card-pill" />
      )}
    </div>
  );
}
