import React, { useMemo, useState } from "react";
import { Link } from "wouter";
import {
  ArrowLeft,
  Award,
  Building2,
  Check,
  Copy,
  FileSignature,
  Globe,
  Layers,
  Loader2,
  Lock,
  MessageCircle,
  Printer,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  UserCheck,
} from "lucide-react";
import { SeoHead } from "@/components/seo/SeoHead";
import { CORPORATE_EMAILS } from "@/config/corporateEmails";
import { OFFICIAL_WHATSAPP_NUMBER } from "@/config/whatsapp";
import {
  cleanResidualInternalValue,
  CONTRACT_LEGAL_SCHEMA_VERSION,
  DEFAULT_CONTRACT_TEMPLATES,
  generateContractCode,
  openPrintableContractPdf,
  resolveSigningEntityProfile,
  type SigningEntityKey,
} from "@/lib/contractsService";
import {
  getReceiptByFolio,
  syncSalesStateFromSupabase,
} from "@/lib/salesDepartmentStore";

const LEGAL_EFFECTIVE_PERIOD = "2026–2027";
const COMPANY_VE_NAME = "Webmasterpro Entertainment Corporation, C.A.";
const COMPANY_VE_RIF = "J-40505778-5";
const COMPANY_US_NAME = "Hoteles de Venezuela LLC";

function getInitialQueryParam(key: string, fallback = ""): string {
  if (typeof window === "undefined") return fallback;
  try {
    const val = new URLSearchParams(window.location.search).get(key);
    return val ? val.trim() : fallback;
  } catch {
    return fallback;
  }
}

function getTodayFormatted(): string {
  try {
    return new Intl.DateTimeFormat("es-VE", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function ContratoAlianzas() {
  const [documentCode] = useState<string>(() => {
    const incoming = cleanResidualInternalValue(getInitialQueryParam("codigo", "")).toUpperCase();
    return incoming || generateContractCode(0);
  });
  const [signingEntity, setSigningEntity] = useState<SigningEntityKey>(() =>
    getInitialQueryParam("entidad", "webmasterpro_ve") === "hdv_llc_us"
      ? "hdv_llc_us"
      : "webmasterpro_ve"
  );
  const [razonSocial, setRazonSocial] = useState<string>(() =>
    cleanResidualInternalValue(getInitialQueryParam("razon_social", ""))
  );
  const [rif, setRif] = useState<string>(() =>
    cleanResidualInternalValue(getInitialQueryParam("rif", ""))
  );
  const [folio, setFolio] = useState<string>(() =>
    cleanResidualInternalValue(getInitialQueryParam("folio", ""))
  );
  const [correlativoExo, setCorrelativoExo] = useState<string>(() =>
    cleanResidualInternalValue(getInitialQueryParam("exo", ""))
  );
  const [representante, setRepresentante] = useState<string>(() =>
    cleanResidualInternalValue(getInitialQueryParam("representante", ""))
  );
  const [cargoRepresentante, setCargoRepresentante] = useState<string>(() =>
    cleanResidualInternalValue(getInitialQueryParam("cargo", "Propietario / Gerente General")) ||
    "Propietario / Gerente General"
  );
  const [ciudad, setCiudad] = useState<string>(() =>
    cleanResidualInternalValue(getInitialQueryParam("ciudad", ""))
  );
  const [fechaEmision, setFechaEmision] = useState<string>(() =>
    getInitialQueryParam("fecha", getTodayFormatted())
  );

  const [showEditor, setShowEditor] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [lookupLoading, setLookupLoading] = useState<boolean>(false);
  const [lookupFeedback, setLookupFeedback] = useState<string | null>(null);

  const entity = useMemo(
    () => resolveSigningEntityProfile(signingEntity),
    [signingEntity]
  );

  const safeRazonSocial = cleanResidualInternalValue(razonSocial);
  const safeRif = cleanResidualInternalValue(rif);
  const safeFolio = cleanResidualInternalValue(folio).toUpperCase();
  const safeExo = cleanResidualInternalValue(correlativoExo).toUpperCase();
  const safeRepresentante = cleanResidualInternalValue(representante);
  const safeCargo = cleanResidualInternalValue(cargoRepresentante);
  const safeCiudad = cleanResidualInternalValue(ciudad);
  const safeFecha = fechaEmision.trim() || getTodayFormatted();

  const handlePrint = () => {
    if (typeof window === "undefined") return;
    const allianceTpl = DEFAULT_CONTRACT_TEMPLATES[0];
    const opened = openPrintableContractPdf({
      contractCode: documentCode,
      templateName: allianceTpl.name,
      effectivePeriod: LEGAL_EFFECTIVE_PERIOD,
      version: CONTRACT_LEGAL_SCHEMA_VERSION,
      silentFallback: true,
      form: {
        signingEntity,
        establishmentName: safeRazonSocial,
        rif: safeRif,
        contactName: safeRepresentante,
        contactRole: safeCargo || "Propietario / Gerente General",
        contactEmail: "",
        contactWhatsapp: "",
        cityDestination: safeCiudad,
        folio: safeFolio,
        financialCorrelative: safeExo,
        planOrQuota:
          allianceTpl.default_metadata.plan_or_quota ||
          "Alianza Top 50 Fundadores / Prestigio 2027 (Exoneración Base $0.00)",
        capacityLimit:
          allianceTpl.default_metadata.capacity_limit ||
          "Hasta 50 unidades/habitaciones y 5 fotos por unidad",
        issueDate: safeFecha,
      },
      clauses: allianceTpl.clauses_json,
    });
    if (!opened) {
      window.print();
    }
  };

  const handleCopyPrefilledUrl = async () => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    params.set("codigo", documentCode);
    params.set("entidad", signingEntity);
    if (safeRazonSocial) params.set("razon_social", safeRazonSocial);
    if (safeRif) params.set("rif", safeRif);
    if (safeFolio) params.set("folio", safeFolio);
    if (safeExo) params.set("exo", safeExo);
    if (safeRepresentante) params.set("representante", safeRepresentante);
    if (safeCargo) params.set("cargo", safeCargo);
    if (safeCiudad) params.set("ciudad", safeCiudad);
    if (safeFecha) params.set("fecha", safeFecha);

    const qs = params.toString();
    const url = `${window.location.origin}/contrato-alianzas${qs ? `?${qs}` : ""}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      // Fallback silencioso
    }
  };

  const handleLookupByFolio = async () => {
    const cleanFolio = folio.trim().toUpperCase();
    if (!cleanFolio) {
      setLookupFeedback("Ingresa un Folio de Pre-Registro válido (ej. HDV-PR-2026-0021).");
      return;
    }
    setLookupLoading(true);
    setLookupFeedback(null);
    try {
      const synced = await syncSalesStateFromSupabase().catch(() => null);
      const receipts =
        synced && Array.isArray(synced.receipts) && synced.receipts.length > 0
          ? synced.receipts
          : [];
      const matched =
        receipts.find((r) => String(r.folio || "").trim().toUpperCase() === cleanFolio) ||
        getReceiptByFolio(cleanFolio);

      if (!matched) {
        setLookupFeedback(
          `No se encontró el folio ${cleanFolio} en los pre-registros sincronizados. Puedes completar los campos manualmente.`
        );
      } else {
        setRazonSocial(cleanResidualInternalValue(matched.establishmentTitle));
        setRif(cleanResidualInternalValue((matched as any).rif));
        const rawContact = cleanResidualInternalValue(
          (matched as any).contactPersonName ||
            (matched.origin !== "agente_ventas" ? matched.registrantName : "")
        );
        setRepresentante(rawContact.replace(/^Propietario\s*\/\s*Gerente:\s*/i, "").trim());
        const locParts = Array.from(
          new Set(
            [matched.destinationName, matched.city, matched.state]
              .map((v) => String(v || "").trim())
              .filter(Boolean)
          )
        ).join(", ");
        setCiudad(locParts);
        setCorrelativoExo(cleanResidualInternalValue(matched.financialCorrelative).toUpperCase());
        setLookupFeedback(`Datos cargados automáticamente desde el folio ${cleanFolio}.`);
      }
    } catch {
      setLookupFeedback("No se pudo consultar el folio en este momento. Completa los campos manualmente.");
    } finally {
      setLookupLoading(false);
    }
  };

  const whatsappHref = `https://wa.me/${OFFICIAL_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hola equipo de Alianzas de Hoteles de Venezuela, deseo formalizar el Contrato de Alianza Top 50 Fundadores / Colección Prestigio 2027 para ${
      safeRazonSocial || "mi establecimiento"
    }${safeFolio ? ` (Folio: ${safeFolio})` : ""}.`
  )}`;

  return (
    <div className="hdv-legal-print-page min-h-screen bg-[#f8fafc] text-[#1e293b] py-10 sm:py-12 px-4 sm:px-6 lg:px-8">
      <SeoHead
        title="Contrato de Alianza Comercial — Colección Prestigio 2027 / Top 50 Fundadores | Hoteles de Venezuela"
        description="Contrato de Alianza Comercial Oficial (Vigencia 2026–2027) para establecimientos seleccionados en la Colección Prestigio 2027 / Top 50 Fundadores. Deslinde societario claro, 0% comisiones sin intermediación, tope de cortesía de 50 unidades y Valoración de Google verificada."
        canonicalUrl="https://hotelesdevenezuela.com/contrato-alianzas"
      />

      <article className="hdv-legal-print-card max-w-4xl mx-auto bg-white rounded-3xl shadow-xl border border-slate-100 p-6 sm:p-10">
        {/* Cabecera */}
        <header className="hdv-legal-print-header border-b border-slate-200 pb-6 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 print:hidden hdv-print-hide">
            <div className="flex items-center gap-4">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00C8D4] hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Inicio
              </Link>
              <Link
                href="/contrato"
                className="text-xs font-bold text-slate-500 hover:text-[#9B00CC] transition-colors"
              >
                Ver Contrato General SaaS
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowEditor((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0f172a] transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#00C8D4]" />
                <span>{showEditor ? "Ocultar Datos" : "Personalizar Datos del Aliado"}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyPrefilledUrl}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0f172a] transition-colors cursor-pointer"
              >
                {copiedLink ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#FF0096]" />
                )}
                <span>{copiedLink ? "Enlace Copiado" : "Copiar Enlace"}</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0e011f] hover:bg-[#1a0533] text-xs font-bold text-white transition-colors cursor-pointer shadow-sm"
              >
                <Printer className="w-3.5 h-3.5 text-[#00C8D4]" />
                <span>Imprimir / Guardar PDF</span>
              </button>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#0e011f] via-[#9B00CC] to-[#FF0096] flex items-center justify-center text-white shadow-md shrink-0 print:hidden hdv-print-hide">
              <Award className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[#FF0096] mb-1">
                Alianza Estratégica Oficial · Cupo Unificado Top 50 · Vigencia {LEGAL_EFFECTIVE_PERIOD}
              </span>
              <h1
                className="text-2xl sm:text-3xl font-black text-[#0f172a] leading-tight"
                style={{
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontVariantNumeric: "lining-nums",
                  fontFeatureSettings: '"lnum" 1',
                }}
              >
                Contrato de Alianza Comercial — Colección Prestigio 2027 / Top 50 Fundadores
              </h1>
              <p className="text-xs text-slate-600 font-medium mt-1.5 leading-relaxed">
                Entidad Suscriptora Principal: <strong>{entity.legalName}</strong> ({entity.taxIdLabel}:{" "}
                <strong>{entity.taxIdValue}</strong>) · Modelo estricto de{" "}
                <strong>0% comisiones sin intermediación</strong>.
              </p>
            </div>
          </div>

          {/* Cinta Resumen del Expediente (limpia, sin N/A ni [POR COMPLETAR]) */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 rounded-2xl bg-slate-50 border border-slate-200 p-3.5 text-xs">
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
                Código Único de Contrato
              </span>
              <span className="font-mono font-black text-[#0e011f] break-all">{documentCode}</span>
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
                Entidad Suscriptora Principal
              </span>
              <span className="font-bold text-[#0f172a] break-words">{entity.legalName}</span>
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
                Folio de Pre-Registro
              </span>
              <span className="font-mono font-black text-[#9B00CC] break-all">
                {safeFolio || "Pendiente de asignación"}
              </span>
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
                Fecha de Emisión
              </span>
              <span className="font-bold text-[#0f172a]">{safeFecha}</span>
            </div>
          </div>

          <p className="mt-2.5 text-[11px] text-slate-500 print:hidden hdv-print-hide">
            Sugerencia PDF: al pulsar <strong>Imprimir / Guardar PDF</strong>, desactiva la casilla{" "}
            <em>Encabezados y pies de página</em> del navegador para obtener un documento limpio sin URL.
          </p>
        </header>

        {/* Panel Dinámico de Datos del Aliado (oculto al imprimir/PDF) */}
        {showEditor && (
          <div className="mb-8 p-5 rounded-2xl bg-[#0e011f] text-white border border-[#00C8D4]/40 space-y-4 print:hidden hdv-print-hide">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <h2 className="text-xs font-black uppercase tracking-wider text-[#00C8D4]">
                  Personalizar Datos del Establecimiento Aliado
                </h2>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Este panel se oculta automáticamente al imprimir o guardar como PDF.
                </p>
              </div>
              <button
                type="button"
                onClick={handleLookupByFolio}
                disabled={lookupLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#00C8D4] hover:opacity-90 text-[#0e011f] text-[11px] font-black uppercase tracking-wider transition-opacity cursor-pointer disabled:opacity-60"
              >
                {lookupLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Search className="w-3.5 h-3.5" />
                )}
                <span>Autocompletar por Folio</span>
              </button>
            </div>

            {lookupFeedback && (
              <div className="text-[11px] px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-cyan-200">
                {lookupFeedback}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <label className="space-y-1 sm:col-span-2 lg:col-span-3">
                <span className="font-bold text-cyan-300 block">
                  Entidad Suscriptora / Responsable Principal
                </span>
                <select
                  value={signingEntity}
                  onChange={(e) => setSigningEntity(e.target.value as SigningEntityKey)}
                  className="w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-white outline-none focus:border-[#00C8D4] cursor-pointer"
                >
                  <option value="webmasterpro_ve" className="text-slate-900">
                    Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5 · Venezuela)
                  </option>
                  <option value="hdv_llc_us" className="text-slate-900">
                    Hoteles de Venezuela LLC (Olathe, KS · EE. UU.)
                  </option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-200 block">
                  Razón Social / Establecimiento Aliado
                </span>
                <input
                  type="text"
                  name="hdv_alliance_razon_social"
                  autoComplete="off"
                  value={razonSocial}
                  onChange={(e) => setRazonSocial(e.target.value)}
                  placeholder="Ej. Hotel Jirahara Barquisimeto, C.A."
                  className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-white placeholder:text-slate-400 outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-200 block">RIF / Identificación Fiscal</span>
                <input
                  type="text"
                  name="hdv_alliance_rif"
                  autoComplete="off"
                  value={rif}
                  onChange={(e) => setRif(e.target.value)}
                  placeholder="Ej. J-31234567-8"
                  className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-white placeholder:text-slate-400 outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-200 block">Folio de Pre-Registro</span>
                <input
                  type="text"
                  name="hdv_alliance_folio"
                  autoComplete="off"
                  value={folio}
                  onChange={(e) => setFolio(e.target.value)}
                  placeholder="HDV-PR-2026-0021"
                  className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-cyan-300 font-mono font-bold placeholder:text-slate-400 outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-200 block">Representante Legal</span>
                <input
                  type="text"
                  name="hdv_alliance_representante"
                  autoComplete="off"
                  value={representante}
                  onChange={(e) => setRepresentante(e.target.value)}
                  placeholder="Nombre y Apellido"
                  className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-white placeholder:text-slate-400 outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-200 block">Cargo</span>
                <input
                  type="text"
                  name="hdv_alliance_cargo"
                  autoComplete="off"
                  value={cargoRepresentante}
                  onChange={(e) => setCargoRepresentante(e.target.value)}
                  placeholder="Propietario / Gerente General"
                  className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-white placeholder:text-slate-400 outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-200 block">Ciudad / Destino</span>
                <input
                  type="text"
                  name="hdv_alliance_ciudad"
                  autoComplete="off"
                  value={ciudad}
                  onChange={(e) => setCiudad(e.target.value)}
                  placeholder="Ej. Barquisimeto, Lara"
                  className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-white placeholder:text-slate-400 outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-200 block">Correlativo Exoneración</span>
                <input
                  type="text"
                  name="hdv_alliance_exo"
                  autoComplete="off"
                  value={correlativoExo}
                  onChange={(e) => setCorrelativoExo(e.target.value)}
                  placeholder="HDV-EXO-2026-0021"
                  className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-pink-300 font-mono placeholder:text-slate-400 outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-bold text-slate-200 block">Fecha del Contrato</span>
                <input
                  type="text"
                  name="hdv_alliance_fecha"
                  autoComplete="off"
                  value={fechaEmision}
                  onChange={(e) => setFechaEmision(e.target.value)}
                  className="w-full sm:w-72 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-white outline-none focus:border-[#00C8D4]"
                />
              </label>
            </div>
          </div>
        )}

        {/* Cláusulas Blindadas */}
        <div className="space-y-6 text-sm text-slate-600 leading-relaxed">
          {/* PRIMERA */}
          <section className="hdv-legal-print-section bg-slate-50 p-5 sm:p-6 rounded-2xl border border-slate-200/80">
            <h2
              className="text-base sm:text-lg font-bold text-[#0f172a] mb-3 flex items-center gap-2.5"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1',
              }}
            >
              <span className="w-8 h-8 rounded-xl bg-[#0e011f] text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
                <Building2 className="w-4 h-4 text-white" />
              </span>
              <span>PRIMERA: Entidad Suscriptora, Deslinde Societario e Identificación de las Partes</span>
            </h2>
            <p className="mb-2.5">
              El presente Contrato de Alianza Comercial es suscrito por{" "}
              <strong className="text-[#0f172a]">{entity.legalName}</strong> ({entity.taxIdLabel}:{" "}
              <strong className="text-[#0f172a]">{entity.taxIdValue}</strong>, con domicilio en{" "}
              {entity.address}), actuando en calidad de{" "}
              <strong>Entidad Suscriptora y Responsable Principal</strong> para{" "}
              {entity.operationalScope} (en adelante <strong>“LA ENTIDAD SUSCRIPTORA”</strong>); y
              por la otra parte{" "}
              <strong className="text-[#0f172a]">
                {safeRazonSocial || "el Establecimiento Aliado suscriptor"}
              </strong>
              {safeRif ? (
                <>
                  , identificada con RIF <strong className="text-[#0f172a] font-mono">{safeRif}</strong>
                </>
              ) : null}
              {safeCiudad ? (
                <>
                  , domiciliada en <strong className="text-[#0f172a]">{safeCiudad}</strong>
                </>
              ) : null}
              , actuando{" "}
              {safeRepresentante ? (
                <>
                  a través de <strong className="text-[#0f172a]">{safeRepresentante}</strong>
                  {safeCargo ? `, en su carácter de ${safeCargo}` : ""}
                </>
              ) : (
                "a través de su representante legal debidamente autorizado"
              )}
              {safeFolio ? (
                <>
                  , bajo el Folio de Pre-Registro Oficial{" "}
                  <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[#0f172a] font-mono text-xs font-bold">
                    {safeFolio}
                  </code>
                </>
              ) : null}{" "}
              (en adelante <strong>“EL ESTABLECIMIENTO ALIADO”</strong>).
            </p>
            <p className="text-xs sm:text-sm bg-white p-3.5 rounded-xl border border-slate-200 text-slate-700">
              <strong>Deslinde expreso de entidades:</strong>{" "}
              <strong>{COMPANY_VE_NAME}</strong> (RIF: {COMPANY_VE_RIF}, República Bolivariana de
              Venezuela) y <strong>{COMPANY_US_NAME}</strong> (408 W Poplar St, Olathe, KS 66061,
              EE. UU.) son personas jurídicas independientes y autónomas con patrimonios, registros
              fiscales y jurisdicciones separadas. Cada entidad responde exclusivamente por las
              obligaciones que suscribe en forma directa; no existe solidaridad pasiva, mancomunidad
              ni responsabilidad subsidiaria automática de <strong>{entity.counterpartLegalName}</strong>{" "}
              ({entity.counterpartRole}) respecto de las obligaciones asumidas por LA ENTIDAD
              SUSCRIPTORA.
            </p>
          </section>

          {/* SEGUNDA */}
          <section className="hdv-legal-print-section p-5 sm:p-6 rounded-2xl border border-slate-200/80">
            <h2
              className="text-base sm:text-lg font-bold text-[#0f172a] mb-3 flex items-center gap-2.5"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1',
              }}
            >
              <span className="w-8 h-8 rounded-xl bg-[#FF0096] text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
                <Award className="w-4 h-4 text-white" />
              </span>
              <span>
                SEGUNDA: Objeto, Beneficio Fundador ($0.00) y Cláusula de No Intermediación
              </span>
            </h2>
            <p className="mb-2.5">
              EL ESTABLECIMIENTO ALIADO es incorporado al cupo unificado de{" "}
              <strong>cincuenta (50) establecimientos fundadores</strong> dentro de la{" "}
              <strong>Colección Prestigio 2027 / Alianza Top 50 Fundadores</strong>
              {safeExo ? (
                <>
                  {" "}
                  (correlativo{" "}
                  <code className="px-1.5 py-0.5 rounded bg-slate-100 text-[#0f172a] font-mono text-xs font-bold">
                    {safeExo}
                  </code>
                  )
                </>
              ) : null}
              , gozando de exoneración de membresía base (<strong>$0.00 USD</strong>) y{" "}
              <strong>0% comisiones por reservaciones concretadas directamente</strong> con los
              huéspedes.
            </p>
            <p className="font-medium text-slate-700">
              <strong>Cláusula expresa de No Intermediación y Trato Directo:</strong> El ecosistema{" "}
              <strong>Hoteles de Venezuela</strong> provee únicamente directorio digital certificado,
              infraestructura tecnológica SaaS y visibilidad orgánica. En ningún caso actúa como{" "}
              <strong>
                agencia de viajes, operadora turística, OTA, recaudador de fondos, mandatario
                comercial ni garante de pagos, depósitos, reembolsos, cancelaciones, contracargos o
                no-shows
              </strong>{" "}
              entre viajeros y EL ESTABLECIMIENTO ALIADO. Toda negociación, cobro y prestación del
              hospedaje se realiza de forma directa y exclusiva entre el huésped y el establecimiento.
            </p>
          </section>

          {/* TERCERA */}
          <section className="hdv-legal-print-section p-5 sm:p-6 rounded-2xl border border-slate-200/80 bg-slate-50">
            <h2
              className="text-base sm:text-lg font-bold text-[#0f172a] mb-3 flex items-center gap-2.5"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1',
              }}
            >
              <span className="w-8 h-8 rounded-xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
                <Layers className="w-4 h-4 text-white" />
              </span>
              <span>TERCERA: Límite de Capacidad de Cortesía (50 Unidades) y Escalado</span>
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Tope base de cortesía:</strong> Hasta{" "}
                <strong>cincuenta (50) unidades o habitaciones</strong> y hasta{" "}
                <strong>cinco (5) fotografías por unidad</strong> en el Panel de Propietarios (
                <code>/mis-negocios</code>), junto con ficha verificada, geolocalización y CRM Leads
                WhatsApp.
              </li>
              <li>
                <strong>Liberación automática y ampliación bajo demanda:</strong> El tope se libera
                automáticamente al activar una membresía paga vigente en{" "}
                <Link href="/membresias" className="text-[#00C8D4] font-bold hover:underline">
                  /membresias
                </Link>{" "}
                o mediante ampliación de capacidad en tiempo real bajo demanda para eventos,
                congresos o temporadas altas, manteniendo siempre <strong>0% comisiones</strong>.
              </li>
            </ul>
          </section>

          {/* CUARTA */}
          <section className="hdv-legal-print-section p-5 sm:p-6 rounded-2xl border border-slate-200/80">
            <h2
              className="text-base sm:text-lg font-bold text-[#0f172a] mb-3 flex items-center gap-2.5"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1',
              }}
            >
              <span className="w-8 h-8 rounded-xl bg-[#9B00CC] text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
                <Star className="w-4 h-4 text-white" />
              </span>
              <span>CUARTA: Gobernanza de Valoración Pública (“Valoración de Google”)</span>
            </h2>
            <p>
              La puntuación pública exhibida bajo la etiqueta oficial{" "}
              <strong>“Valoración de Google”</strong> es verificada y actualizada exclusivamente por
              la administración de Hoteles de Venezuela con respaldo en fuentes públicas
              verificables. Queda estrictamente prohibida y bloqueada a nivel de sistema cualquier
              autocalificación o edición unilateral de puntuaciones por parte de EL ESTABLECIMIENTO
              ALIADO.
            </p>
          </section>

          {/* QUINTA: SLA, FUERZA MAYOR Y TOPE DE RESPONSABILIDAD */}
          <section className="hdv-legal-print-section p-5 sm:p-6 rounded-2xl border border-slate-200/80 bg-slate-50">
            <h2
              className="text-base sm:text-lg font-bold text-[#0f172a] mb-3 flex items-center gap-2.5"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1',
              }}
            >
              <span className="w-8 h-8 rounded-xl bg-[#0e011f] text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
                <ShieldAlert className="w-4 h-4 text-white" />
              </span>
              <span>QUINTA: SLA, Fuerza Mayor, Fallas de Terceros y Límite de Responsabilidad</span>
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Exclusión de fuerza mayor y terceros:</strong> Se procura una disponibilidad
                operativa del 99%, excluyendo mantenimientos programados, eventos de fuerza mayor,
                caso fortuito y fallas de terceros fuera de control razonable:{" "}
                <strong>
                  cortes o fluctuaciones eléctricas, ISP/telecomunicaciones, DNS, CDN (Cloudflare),
                  infraestructura cloud/base de datos (Supabase), proveedores de correo (Resend),
                  servicios de WhatsApp/Meta o cambios en APIs, políticas o algoritmos de Google
                </strong>
                .
              </li>
              <li>
                <strong>Tope objetivo de responsabilidad ($0.00 en cupo exonerado):</strong> Al
                tratarse de un cupo fundador/prestigio exonerado ($0.00 USD), la responsabilidad
                máxima acumulada de LA ENTIDAD SUSCRIPTORA por cualquier reclamo queda limitada
                estrictamente a <strong>$0.00 USD</strong> o al mínimo legal irrenunciable, sin
                indemnizaciones por lucro cesante ni daños indirectos. En caso de migración posterior
                a un plan pago, cualquier compensación por interrupción imputable superior a 48 horas
                continuas se limita exclusivamente a un <strong>crédito proporcional en días de vigencia</strong>{" "}
                (nunca superior a lo efectivamente cobrado en el ciclo vigente).
              </li>
            </ul>
          </section>

          {/* SEXTA: INDEMNIDAD, PROPIEDAD INTELECTUAL Y LICENCIAMIENTO DE MARCA */}
          <section className="hdv-legal-print-section p-5 sm:p-6 rounded-2xl border border-slate-200/80">
            <h2
              className="text-base sm:text-lg font-bold text-[#0f172a] mb-3 flex items-center gap-2.5"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1',
              }}
            >
              <span className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
                <Lock className="w-4 h-4 text-white" />
              </span>
              <span>SEXTA: Indemnidad de Contenido, Propiedad Intelectual y Licenciamiento de Marca</span>
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Declaración e indemnidad del establecimiento:</strong> EL ESTABLECIMIENTO
                ALIADO declara ser titular legítimo o contar con autorización vigente sobre todas las
                fotografías, videos, marcas, logotipos, tarifas, licencias turísticas/sanitarias y
                líneas de WhatsApp cargadas, comprometiéndose a{" "}
                <strong>mantener indemne</strong> a LA ENTIDAD SUSCRIPTORA y a las entidades del
                ecosistema Hoteles de Venezuela frente a cualquier reclamo, multa o acción de
                terceros o autoridades.
              </li>
              <li>
                <strong>Titularidad y licenciamiento expreso de marca y Sello Oficial HDV:</strong> La
                marca <strong>Hoteles de Venezuela</strong>, el dominio{" "}
                <code>hotelesdevenezuela.com</code> y el <strong>Sello Oficial HDV</strong> son
                propiedad exclusiva de <strong>{COMPANY_US_NAME}</strong> (EE. UU.) y se utilizan y
                licencian en este instrumento bajo autorización comercial vigente otorgada a{" "}
                <strong>{COMPANY_VE_NAME}</strong> (cuando suscribe en Venezuela) o de forma directa
                por <strong>{COMPANY_US_NAME}</strong> (cuando suscribe directamente).
              </li>
              <li>
                <strong>Propiedad intelectual del software:</strong> El código fuente, software,
                arquitectura multi-tenant e interfaces desarrolladas para el ecosistema son propiedad
                intelectual exclusiva de <strong>{COMPANY_VE_NAME}</strong>, licenciados bajo
                autorización vigente para la operación de la plataforma. Ninguna disposición
                transfiere titularidad sobre marcas, sellos o software a EL ESTABLECIMIENTO ALIADO.
              </li>
            </ul>
          </section>

          {/* SÉPTIMA: TRATAMIENTO DE DATOS PERSONALES, RESPALDOS, LEADS Y PRIVACIDAD */}
          <section className="hdv-legal-print-section p-5 sm:p-6 rounded-2xl border border-slate-200/80 bg-slate-50">
            <h2
              className="text-base sm:text-lg font-bold text-[#0f172a] mb-3 flex items-center gap-2.5"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1',
              }}
            >
              <span className="w-8 h-8 rounded-xl bg-[#0e011f] text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
                <ShieldCheck className="w-4 h-4 text-white" />
              </span>
              <span>SÉPTIMA: Tratamiento de Datos Personales, Respaldos, Leads y Privacidad</span>
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Titularidad exclusiva y respaldos del establecimiento:</strong> Toda la data
                comercial, contactos, leads de WhatsApp y registros de reservaciones generados por la
                operación del alojamiento pertenecen exclusivamente a EL ESTABLECIMIENTO ALIADO. Cada
                establecimiento es responsable de conservar sus propios respaldos operativos,
                comerciales y fotográficos; LA ENTIDAD SUSCRIPTORA no garantiza recuperación ante
                eliminaciones, alteraciones o cargas erróneas realizadas por el usuario o su personal
                autorizado.
              </li>
              <li>
                <strong>Ámbito operativo independiente y cumplimiento de privacidad:</strong> Cada
                parte actúa como responsable independiente del tratamiento de datos personales dentro
                de su propio ámbito operativo (LA ENTIDAD SUSCRIPTORA sobre cuentas administrativas,
                registros de auditoría y operación técnica del portal; EL ESTABLECIMIENTO ALIADO sobre
                los datos personales, documentos, comunicaciones y reservas directas de sus
                huéspedes), comprometiéndose al resguardo técnico, confidencialidad y cumplimiento de
                la normativa aplicable y de la{" "}
                <Link href="/privacidad" className="text-[#00C8D4] font-bold hover:underline">
                  Política de Privacidad (/privacidad)
                </Link>
                .
              </li>
            </ul>
          </section>

          {/* OCTAVA: VIGENCIA, SUSPENSIÓN Y RESGUARDO LOGÍSTICO */}
          <section className="hdv-legal-print-section p-5 sm:p-6 rounded-2xl border border-slate-200/80">
            <h2
              className="text-base sm:text-lg font-bold text-[#0f172a] mb-3 flex items-center gap-2.5"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1',
              }}
            >
              <span className="w-8 h-8 rounded-xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
                <ShieldCheck className="w-4 h-4 text-white" />
              </span>
              <span>OCTAVA: Vigencia 2026–2027, Causales de Suspensión y Resguardo Logístico</span>
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Vigencia y confidencialidad:</strong> Rige para la Vigencia Oficial{" "}
                <strong>{LEGAL_EFFECTIVE_PERIOD}</strong> (preservando trazabilidad de folios 2026).
                Ambas partes guardarán confidencialidad sobre credenciales y condiciones
                preferenciales.
              </li>
              <li>
                <strong>Causales de suspensión o resolución inmediata:</strong> LA ENTIDAD
                SUSCRIPTORA podrá suspender o resolver la ficha o accesos (conservando registros de
                auditoría) ante{" "}
                <strong>
                  fraude, suplantación de identidad, scraping automatizado, envío de spam, falsedad
                  manifiesta en tarifas/servicios o incumplimiento material
                </strong>
                .
              </li>
              <li>
                <strong>Resguardo logístico in situ (mutuo acuerdo):</strong> Toda visita técnica de
                verificación, auditoría o producción audiovisual con apoyo logístico u hospedaje
                queda sujeta estrictamente a disponibilidad del alojamiento, notificación previa y
                mutuo acuerdo escrito.
              </li>
            </ul>
          </section>

          {/* NOVENA: LEY APLICABLE, JURISDICCIÓN Y PRELACIÓN */}
          <section className="hdv-legal-print-section p-5 sm:p-6 rounded-2xl border border-slate-200/80 bg-slate-50">
            <h2
              className="text-base sm:text-lg font-bold text-[#0f172a] mb-3 flex items-center gap-2.5"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1',
              }}
            >
              <span className="w-8 h-8 rounded-xl bg-[#9B00CC] text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
                <Scale className="w-4 h-4 text-white" />
              </span>
              <span>NOVENA: Ley Aplicable, Resolución de Disputas y Prelación de Idioma/Versión</span>
            </h2>
            <p className="mb-2.5">
              <strong>Ley aplicable y jurisdicción:</strong> {entity.governingLawClause}
            </p>
            <p>
              <strong>Prelación de idioma y versión:</strong> El <strong>idioma español</strong>{" "}
              prevalece sobre cualquier traducción. En caso de discrepancia entre borradores o
              comunicaciones previas, prevalece la versión más reciente identificada por su código
              único de contrato (<code className="font-mono font-bold">{documentCode}</code>) y
              fecha, complementada por los{" "}
              <Link href="/terminos" className="text-[#00C8D4] font-bold hover:underline">
                Términos y Condiciones
              </Link>{" "}
              y la{" "}
              <Link href="/privacidad" className="text-[#00C8D4] font-bold hover:underline">
                Política de Privacidad
              </Link>
              .
            </p>
          </section>

          {/* DÉCIMA: BLOQUE DE FIRMAS */}
          <section className="hdv-legal-print-section p-5 sm:p-6 rounded-2xl border border-slate-200/80">
            <h2
              className="text-base sm:text-lg font-bold text-[#0f172a] mb-3 flex items-center gap-2.5"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1',
              }}
            >
              <span className="w-8 h-8 rounded-xl bg-[#FF0096] text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
                <UserCheck className="w-4 h-4 text-white" />
              </span>
              <span>DÉCIMA: Aceptación y Firmas de Conformidad</span>
            </h2>
            <p className="mb-5">
              En señal de conformidad, las partes suscriben el presente instrumento (Código{" "}
              <strong className="font-mono text-[#0f172a]">{documentCode}</strong>
              {safeFolio ? ` · Folio ${safeFolio}` : ""}) en fecha{" "}
              <strong className="text-[#0f172a]">{safeFecha}</strong>.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-8 min-w-0">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#9B00CC] block">
                    Por La Entidad Suscriptora Principal
                  </span>
                  <p className="text-xs font-bold text-[#0f172a] mt-1.5">{entity.legalName}</p>
                  <p className="text-[11px] text-slate-500 font-mono">
                    {entity.taxIdLabel}: {entity.taxIdValue}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">{entity.address}</p>
                  <p className="text-[11px] text-slate-500 font-mono mt-1">
                    Código: {documentCode}
                  </p>
                </div>
                <div className="border-t border-slate-300 pt-2 text-[11px] text-slate-600">
                  Firma Autorizada y Sello Corporativo
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-8 min-w-0">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#008f99] block">
                    Por El Establecimiento Aliado (Top 50 Fundadores)
                  </span>
                  <p className="text-xs font-bold text-[#0f172a] mt-1.5">
                    {safeRazonSocial || "Por consignar por el Establecimiento"}
                  </p>
                  <p className="text-[11px] text-slate-600 mt-1">
                    RIF / ID Fiscal:{" "}
                    <span className="font-mono font-semibold text-[#0f172a] whitespace-nowrap">
                      {safeRif || "Por consignar al suscribir"}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Folio de Pre-Registro:{" "}
                    <span className="font-mono font-semibold text-[#0f172a] whitespace-nowrap">
                      {safeFolio || "Pendiente de asignación"}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Representante Legal:{" "}
                    <strong>{safeRepresentante || "Titular / Representante Legal Autorizado"}</strong>
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Cargo: <strong>{safeCargo || "Propietario / Gerente General"}</strong>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {safeCiudad ? `${safeCiudad} · ` : ""}
                    {safeFecha}
                  </p>
                </div>
                <div className="border-t border-slate-300 pt-2 text-[11px] text-slate-600">
                  Firma del Titular / Representante Legal y Sello del Establecimiento
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Tarjeta de Cierre Corporativa (solo pantalla) */}
        <div
          className="mt-10 rounded-3xl p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl print:hidden hdv-print-hide"
          style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
        >
          <div className="space-y-1 text-center sm:text-left">
            <span className="text-[10px] font-black uppercase tracking-widest text-white/85 block">
              Colección Prestigio 2027 · Top 50 Fundadores
            </span>
            <h3
              className="text-xl sm:text-2xl font-bold text-white"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1',
              }}
            >
              ¿Listo para formalizar tu cupo fundador con 0% comisiones?
            </h3>
            <p className="text-xs text-white/90">
              Guarda este contrato en PDF o coordina tu validación directa con{" "}
              {CORPORATE_EMAILS.alianzas}.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 rounded-2xl bg-white text-[#FF0096] text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg hover:scale-105 transition-transform"
            >
              <MessageCircle className="w-4 h-4 text-[#FF0096]" />
              <span>Coordinar por WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={handlePrint}
              className="px-5 py-3 rounded-2xl bg-[#0e011f] text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg hover:bg-[#1a0533] transition-colors cursor-pointer"
            >
              <FileSignature className="w-4 h-4 text-[#00C8D4]" />
              <span>Guardar PDF</span>
            </button>
          </div>
        </div>

        {/* Pie institucional con trazabilidad dual independiente */}
        <footer className="hdv-legal-print-footer mt-8 pt-6 border-t border-slate-200 text-center space-y-1">
          <p className="text-xs text-slate-700 font-semibold">
            Trazabilidad Documental Oficial — Código <span className="font-mono">{documentCode}</span>{" "}
            (Vigencia {LEGAL_EFFECTIVE_PERIOD}): {COMPANY_VE_NAME} (RIF: {COMPANY_VE_RIF}, Venezuela)
            y {COMPANY_US_NAME} (Olathe, KS, EE. UU.) — personas jurídicas independientes.
          </p>
          <p className="text-xs text-slate-600 font-medium flex flex-wrap items-center justify-center gap-x-2">
            <Globe className="w-3.5 h-3.5 text-[#00C8D4] print:hidden hdv-print-hide" />
            <span>
              https://hotelesdevenezuela.com/contrato-alianzas · {CORPORATE_EMAILS.alianzas} ·{" "}
              {CORPORATE_EMAILS.gerencia}
            </span>
          </p>
        </footer>
      </article>
    </div>
  );
}
