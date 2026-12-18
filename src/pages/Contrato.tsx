import React, { useMemo, useState } from "react";
import { Link } from "wouter";
import {
  ArrowLeft,
  Award,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  FileSignature,
  Globe,
  Layers,
  Lock,
  MessageCircle,
  Printer,
  Scale,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  UserCheck,
} from "lucide-react";
import { SeoHead } from "@/components/seo/SeoHead";
import { CORPORATE_EMAILS } from "@/config/corporateEmails";
import { MEMBERSHIP_PLANS_CATALOG } from "@/config/membershipPlans";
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

export function Contrato() {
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
  const [representante, setRepresentante] = useState<string>(() =>
    cleanResidualInternalValue(getInitialQueryParam("representante", ""))
  );
  const [cargoRepresentante, setCargoRepresentante] = useState<string>(() =>
    cleanResidualInternalValue(getInitialQueryParam("cargo", "Representante Legal")) ||
    "Representante Legal"
  );
  const [ciudad, setCiudad] = useState<string>(() =>
    cleanResidualInternalValue(getInitialQueryParam("ciudad", ""))
  );
  const [folio, setFolio] = useState<string>(() =>
    cleanResidualInternalValue(getInitialQueryParam("folio", ""))
  );
  const [selectedPlanId, setSelectedPlanId] = useState<string>(() =>
    getInitialQueryParam("plan", "hdv-pro-fundador")
  );
  const [billingCycle, setBillingCycle] = useState<"anual" | "mensual">(() =>
    getInitialQueryParam("ciclo", "anual") === "mensual" ? "mensual" : "anual"
  );
  const [fechaEmision, setFechaEmision] = useState<string>(() =>
    getInitialQueryParam("fecha", getTodayFormatted())
  );
  const [showEditor, setShowEditor] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  const entity = useMemo(
    () => resolveSigningEntityProfile(signingEntity),
    [signingEntity]
  );

  const selectedPlan = useMemo(
    () =>
      MEMBERSHIP_PLANS_CATALOG.find((p) => p.id === selectedPlanId) ||
      MEMBERSHIP_PLANS_CATALOG[2],
    [selectedPlanId]
  );

  const safeRazonSocial = cleanResidualInternalValue(razonSocial);
  const safeRif = cleanResidualInternalValue(rif);
  const safeRepresentante = cleanResidualInternalValue(representante);
  const safeCargo = cleanResidualInternalValue(cargoRepresentante);
  const safeCiudad = cleanResidualInternalValue(ciudad);
  const safeFolio = cleanResidualInternalValue(folio).toUpperCase();
  const safeFecha = fechaEmision.trim() || getTodayFormatted();

  const handlePrint = () => {
    if (typeof window === "undefined") return;
    const saasTpl = DEFAULT_CONTRACT_TEMPLATES[1];
    const planLabel = `${selectedPlan.name} (${
      billingCycle === "anual"
        ? `$${selectedPlan.annualPriceUsd} USD/año`
        : `$${selectedPlan.monthlyPriceUsd} USD/mes`
    } · 0% comisiones)`;
    const opened = openPrintableContractPdf({
      contractCode: documentCode,
      templateName: saasTpl.name,
      effectivePeriod: LEGAL_EFFECTIVE_PERIOD,
      version: CONTRACT_LEGAL_SCHEMA_VERSION,
      silentFallback: true,
      form: {
        signingEntity,
        establishmentName: safeRazonSocial,
        rif: safeRif,
        contactName: safeRepresentante,
        contactRole: safeCargo || "Representante Legal",
        contactEmail: "",
        contactWhatsapp: "",
        cityDestination: safeCiudad,
        folio: safeFolio,
        financialCorrelative: /^HDV-FAC-/i.test(safeFolio) ? safeFolio : "",
        planOrQuota: planLabel,
        capacityLimit:
          saasTpl.default_metadata.capacity_limit ||
          "Capacidad liberada según membresía SaaS activa (sin tope de habitaciones)",
        issueDate: safeFecha,
      },
      clauses: saasTpl.clauses_json,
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
    if (safeRepresentante) params.set("representante", safeRepresentante);
    if (safeCargo) params.set("cargo", safeCargo);
    if (safeCiudad) params.set("ciudad", safeCiudad);
    if (safeFolio) params.set("folio", safeFolio);
    if (selectedPlanId) params.set("plan", selectedPlanId);
    params.set("ciclo", billingCycle);
    if (safeFecha) params.set("fecha", safeFecha);

    const qs = params.toString();
    const url = `${window.location.origin}/contrato${qs ? `?${qs}` : ""}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      // Fallback silencioso
    }
  };

  const whatsappHref = `https://wa.me/${OFFICIAL_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hola equipo de Ventas de Hoteles de Venezuela, deseo revisar el Contrato General de Servicios SaaS (${LEGAL_EFFECTIVE_PERIOD}) para ${
      safeRazonSocial || "mi establecimiento"
    } (${selectedPlan.name}).`
  )}`;

  return (
    <div className="hdv-legal-print-page min-h-screen bg-[#f8fafc] text-[#1e293b] py-10 sm:py-12 px-4 sm:px-6 lg:px-8">
      <SeoHead
        title="Contrato General de Servicios SaaS y Posicionamiento Digital (2026–2027) | Hoteles de Venezuela"
        description="Contrato General de Servicios SaaS vigente 2026–2027 con deslinde societario explícito, no intermediación (0% comisiones), tope objetivo de responsabilidad, exclusión de fuerza mayor y terceros, indemnidad de contenido y ley aplicable."
        canonicalUrl="https://hotelesdevenezuela.com/contrato"
      />

      <article className="hdv-legal-print-card max-w-4xl mx-auto bg-white rounded-3xl shadow-xl border border-slate-100 p-6 sm:p-10">
        {/* Cabecera */}
        <header className="hdv-legal-print-header border-b border-slate-200 pb-6 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 print:hidden hdv-print-hide">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-bold text-[#00C8D4] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Volver al Inicio
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowEditor((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0f172a] transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#00C8D4]" />
                <span>{showEditor ? "Ocultar Datos" : "Completar Datos del Abonado"}</span>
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
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0e011f] hover:bg-[#1a0533] text-xs font-bold text-white transition-colors cursor-pointer shadow-sm"
              >
                <Printer className="w-3.5 h-3.5 text-[#00C8D4]" />
                <span>Imprimir / Guardar PDF</span>
              </button>
            </div>
          </div>

          {/* Enlace rápido al Contrato de Alianza Top 50 (solo pantalla) */}
          <div className="mb-5 p-3.5 rounded-2xl bg-gradient-to-r from-[#0e011f] to-[#1a0533] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden hdv-print-hide">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-[#FF0096] flex items-center justify-center shrink-0">
                <Award className="w-4 h-4 text-white" />
              </span>
              <p className="text-xs text-slate-200 leading-snug">
                ¿Tu establecimiento ingresa por invitación de la{" "}
                <strong className="text-white">Colección Prestigio 2027 / Top 50 Fundadores</strong>?
              </p>
            </div>
            <Link
              href="/contrato-alianzas"
              className="px-3.5 py-2 rounded-xl bg-[#00C8D4] text-[#0e011f] text-[11px] font-black uppercase tracking-wider shrink-0 text-center hover:opacity-95 transition-opacity"
            >
              Ver Contrato de Alianza Top 50
            </Link>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#0e011f] via-[#9B00CC] to-[#FF0096] flex items-center justify-center text-white shadow-md shrink-0 print:hidden hdv-print-hide">
              <FileSignature className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[#9B00CC] mb-1">
                Contrato General Oficial SaaS · Vigencia {LEGAL_EFFECTIVE_PERIOD}
              </span>
              <h1
                className="text-2xl sm:text-3xl font-black text-[#0f172a] leading-tight"
                style={{
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontVariantNumeric: "lining-nums",
                  fontFeatureSettings: '"lnum" 1',
                }}
              >
                Contrato General de Servicios Tecnológicos, Membresía SaaS y Posicionamiento Digital
              </h1>
              <p className="text-xs text-slate-600 font-medium mt-1.5 leading-relaxed">
                Entidad Suscriptora Principal: <strong>{entity.legalName}</strong> ({entity.taxIdLabel}:{" "}
                <strong>{entity.taxIdValue}</strong>) · Vigencia Oficial {LEGAL_EFFECTIVE_PERIOD}.
              </p>
            </div>
          </div>

          {/* Cinta Resumen Documental */}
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
                Plan &amp; Modalidad
              </span>
              <span className="font-bold text-[#9B00CC] break-words">
                {selectedPlan.name} ·{" "}
                {billingCycle === "anual"
                  ? `$${selectedPlan.annualPriceUsd}/año`
                  : `$${selectedPlan.monthlyPriceUsd}/mes`}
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
            Sugerencia PDF: al pulsar <strong>Imprimir / Guardar PDF</strong>, desactiva{" "}
            <em>Encabezados y pies de página</em> en el diálogo del navegador para un PDF institucional limpio.
          </p>
        </header>

        {/* Panel opcional de autocompletado (no sale en PDF) */}
        {showEditor && (
          <div className="mb-8 p-5 rounded-2xl bg-slate-50 border border-[#00C8D4]/40 space-y-4 print:hidden hdv-print-hide">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-black uppercase tracking-wider text-[#0e011f]">
                Datos del Contrato (Vista Previa y PDF)
              </h2>
              <span className="text-[11px] text-slate-500">
                Este panel se oculta automáticamente al imprimir o guardar como PDF
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <label className="space-y-1 sm:col-span-2 lg:col-span-3">
                <span className="font-bold text-[#9B00CC] block">
                  Entidad Suscriptora / Responsable Principal
                </span>
                <select
                  value={signingEntity}
                  onChange={(e) => setSigningEntity(e.target.value as SigningEntityKey)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-[#0f172a] font-bold outline-none focus:border-[#00C8D4] cursor-pointer"
                >
                  <option value="webmasterpro_ve">
                    Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5 · Venezuela)
                  </option>
                  <option value="hdv_llc_us">
                    Hoteles de Venezuela LLC (Olathe, KS · EE. UU.)
                  </option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-700 block">Razón Social / Establecimiento</span>
                <input
                  type="text"
                  name="hdv_saas_razon_social"
                  autoComplete="off"
                  value={razonSocial}
                  onChange={(e) => setRazonSocial(e.target.value)}
                  placeholder="Ej. Hotel Posada Boutique C.A."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#0f172a] outline-none focus:border-[#00C8D4]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700 block">RIF / Identificación Fiscal</span>
                <input
                  type="text"
                  name="hdv_saas_rif"
                  autoComplete="off"
                  value={rif}
                  onChange={(e) => setRif(e.target.value)}
                  placeholder="Ej. J-12345678-9"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#0f172a] outline-none focus:border-[#00C8D4]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700 block">Representante Legal</span>
                <input
                  type="text"
                  name="hdv_saas_representante"
                  autoComplete="off"
                  value={representante}
                  onChange={(e) => setRepresentante(e.target.value)}
                  placeholder="Nombre y Apellido"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#0f172a] outline-none focus:border-[#00C8D4]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700 block">Cargo</span>
                <input
                  type="text"
                  name="hdv_saas_cargo"
                  autoComplete="off"
                  value={cargoRepresentante}
                  onChange={(e) => setCargoRepresentante(e.target.value)}
                  placeholder="Representante Legal"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#0f172a] outline-none focus:border-[#00C8D4]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700 block">Ciudad / Destino</span>
                <input
                  type="text"
                  name="hdv_saas_ciudad"
                  autoComplete="off"
                  value={ciudad}
                  onChange={(e) => setCiudad(e.target.value)}
                  placeholder="Ej. Barquisimeto, Lara"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#0f172a] outline-none focus:border-[#00C8D4]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700 block">Plan SaaS Seleccionado</span>
                <select
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#0f172a] outline-none focus:border-[#00C8D4]"
                >
                  {MEMBERSHIP_PLANS_CATALOG.map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name} (${plan.monthlyPriceUsd}/mes · ${plan.annualPriceUsd}/año)
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700 block">Ciclo y Referencia</span>
                <div className="flex gap-2">
                  <select
                    value={billingCycle}
                    onChange={(e) =>
                      setBillingCycle(e.target.value === "mensual" ? "mensual" : "anual")
                    }
                    className="w-28 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[#0f172a] outline-none focus:border-[#00C8D4]"
                  >
                    <option value="anual">Anual</option>
                    <option value="mensual">Mensual</option>
                  </select>
                  <input
                    type="text"
                    name="hdv_saas_folio"
                    autoComplete="off"
                    value={folio}
                    onChange={(e) => setFolio(e.target.value)}
                    placeholder="HDV-FAC-2027-0001"
                    className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#0f172a] font-mono outline-none focus:border-[#00C8D4]"
                  />
                </div>
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-bold text-slate-700 block">Fecha de Emisión</span>
                <input
                  type="text"
                  name="hdv_saas_fecha"
                  autoComplete="off"
                  value={fechaEmision}
                  onChange={(e) => setFechaEmision(e.target.value)}
                  className="w-full sm:w-72 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#0f172a] outline-none focus:border-[#00C8D4]"
                />
              </label>
            </div>
          </div>
        )}

        {/* Cláusulas */}
        <div className="space-y-6 text-sm text-slate-600 leading-relaxed">
          {/* PRIMERA: ENTIDAD SUSCRIPTORA Y DESLINDE */}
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
              <span>PRIMERA: Entidad Suscriptora, Deslinde Societario e Identificación de Partes</span>
            </h2>
            <p className="mb-2.5">
              Suscrito por <strong className="text-[#0f172a]">{entity.legalName}</strong> (
              {entity.taxIdLabel}: <strong className="text-[#0f172a]">{entity.taxIdValue}</strong>,
              con domicilio en {entity.address}), actuando como{" "}
              <strong>Entidad Suscriptora y Responsable Principal</strong> para{" "}
              {entity.operationalScope} (en adelante <strong>“LA ENTIDAD SUSCRIPTORA”</strong>); y
              por la otra parte{" "}
              <strong className="text-[#0f172a]">
                {safeRazonSocial || "el Establecimiento Abonado suscriptor"}
              </strong>
              {safeRif ? (
                <>
                  , identificada con RIF <strong className="text-[#0f172a] font-mono">{safeRif}</strong>
                </>
              ) : null}
              {safeCiudad ? (
                <>
                  , ubicada en <strong className="text-[#0f172a]">{safeCiudad}</strong>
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
                  , bajo referencia{" "}
                  <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[#0f172a] font-mono text-xs font-bold">
                    {safeFolio}
                  </code>
                </>
              ) : null}{" "}
              (en adelante <strong>“EL ESTABLECIMIENTO ABONADO”</strong>).
            </p>
            <p className="text-xs sm:text-sm bg-white p-3.5 rounded-xl border border-slate-200 text-slate-700">
              <strong>Deslinde expreso de entidades:</strong>{" "}
              <strong>{COMPANY_VE_NAME}</strong> (RIF: {COMPANY_VE_RIF}, Venezuela) y{" "}
              <strong>{COMPANY_US_NAME}</strong> (Olathe, KS, EE. UU.) son personas jurídicas
              independientes con patrimonios, registros fiscales y jurisdicciones separadas. No
              existe solidaridad pasiva ni responsabilidad subsidiaria automática de{" "}
              <strong>{entity.counterpartLegalName}</strong> ({entity.counterpartRole}) respecto de
              las obligaciones asumidas directamente por LA ENTIDAD SUSCRIPTORA.
            </p>
          </section>

          {/* SEGUNDA: PLANES SAAS Y NO INTERMEDIACIÓN */}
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
                <Layers className="w-4 h-4 text-white" />
              </span>
              <span>SEGUNDA: Planes SaaS Vigentes y Cláusula de No Intermediación (0% Comisiones)</span>
            </h2>
            <p className="mb-3">
              Las tarifas y alcances vigentes se publican en{" "}
              <Link href="/membresias" className="text-[#00C8D4] font-bold hover:underline">
                https://hotelesdevenezuela.com/membresias
              </Link>{" "}
              (sin comisiones por reserva):
            </p>

            {/* Tabla fixed-layout segura para A4 PDF (sin cortes de columna) */}
            <div className="rounded-xl border border-slate-200 bg-white mb-3 overflow-hidden">
              <table
                className="w-full text-left text-[11px] sm:text-xs border-collapse"
                style={{ tableLayout: "fixed" }}
              >
                <colgroup>
                  <col style={{ width: "33%" }} />
                  <col style={{ width: "18%" }} />
                  <col style={{ width: "30%" }} />
                  <col style={{ width: "19%" }} />
                </colgroup>
                <thead>
                  <tr className="bg-[#0e011f] text-white">
                    <th className="py-2 px-2.5 font-bold">Plan SaaS Oficial</th>
                    <th className="py-2 px-2.5 font-bold">Mensual</th>
                    <th className="py-2 px-2.5 font-bold">Anual</th>
                    <th className="py-2 px-2.5 font-bold">Comisión</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {MEMBERSHIP_PLANS_CATALOG.map((plan) => {
                    const isSelected = plan.id === selectedPlan.id;
                    return (
                      <tr
                        key={plan.id}
                        className={isSelected ? "bg-cyan-50/70 font-semibold" : ""}
                      >
                        <td className="py-2 px-2.5 text-[#0f172a] font-bold break-words">
                          {plan.name}
                          {isSelected ? " (Activo)" : ""}
                        </td>
                        <td className="py-2 px-2.5 font-mono break-words">
                          ${plan.monthlyPriceUsd}/mes
                        </td>
                        <td className="py-2 px-2.5 font-mono break-words">
                          ${plan.annualPriceUsd}/año
                        </td>
                        <td className="py-2 px-2.5 font-bold text-[#0f172a] break-words">
                          0% Directo
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>
                <strong>Plan y ciclo aplicable:</strong>{" "}
                <strong className="text-[#0f172a]">{selectedPlan.name}</strong> —{" "}
                <strong className="text-[#0f172a]">
                  {billingCycle === "anual"
                    ? `Anual ($${selectedPlan.annualPriceUsd} USD/año)`
                    : `Mensual ($${selectedPlan.monthlyPriceUsd} USD/mes)`}
                </strong>
                . La pauta publicitaria externa (Meta Ads / Google Ads) corre exclusivamente por
                cuenta de EL ESTABLECIMIENTO ABONADO.
              </li>
              <li>
                <strong>Cláusula expresa de No Intermediación y Trato Directo:</strong> El ecosistema
                Hoteles de Venezuela provee exclusivamente directorio digital, software SaaS y
                visibilidad orgánica bajo <strong>0% comisiones</strong>. En ningún caso actúa como{" "}
                <strong>
                  agencia de viajes, OTA, recaudador de fondos ni garante de pagos, reembolsos,
                  cancelaciones, contracargos o no-shows
                </strong>{" "}
                entre huéspedes y EL ESTABLECIMIENTO ABONADO.
              </li>
            </ul>
          </section>

          {/* TERCERA: MONEDA, FACTURACIÓN, CONVERSIÓN Y CONDICIONES FISCALES */}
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
                <Scale className="w-4 h-4 text-white" />
              </span>
              <span>TERCERA: Moneda de Referencia, Facturación, Conversión y Condiciones Fiscales</span>
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Moneda de referencia y conversión en Venezuela:</strong> Todas las tarifas
                de planes SaaS (planes anuales de <strong>$180</strong>, <strong>$365</strong>,{" "}
                <strong>$390</strong> o <strong>$790 USD/año</strong>, así como modalidades mensuales
                de <strong>$19</strong>, <strong>$35</strong>, <strong>$39</strong> o{" "}
                <strong>$79 USD/mes</strong>) se expresan en <strong>dólares estadounidenses (USD)</strong>{" "}
                como moneda de referencia. En contratos suscritos con{" "}
                <strong>{COMPANY_VE_NAME}</strong> (RIF: {COMPANY_VE_RIF}), el pago podrá liquidarse
                en <strong>bolívares (VES)</strong> a la tasa oficial publicada por el{" "}
                <strong>Banco Central de Venezuela (BCV)</strong> vigente para la fecha efectiva de
                pago, o en divisas por los canales autorizados por LA ENTIDAD SUSCRIPTORA. En
                contratos suscritos directamente con <strong>{COMPANY_US_NAME}</strong> (EE. UU.), el
                pago se liquida en USD por los medios internacionales habilitados.
              </li>
              <li>
                <strong>Facturación, impuestos, retenciones y separación de exoneraciones:</strong>{" "}
                Cada suscripción paga activa emite su factura o comprobante comercial correspondiente
                (serie comercial <code>HDV-FAC-...</code> o documento fiscal aplicable según la
                Entidad Suscriptora). Las tarifas base no incluyen tributos indirectos o bancarios
                exigibles conforme a ley (tales como IVA o IGTF en Venezuela cuando apliquen); los
                contribuyentes especiales obligados a practicar retenciones deberán consignar
                oportunamente sus comprobantes de retención oficiales. Se deja constancia expresa de
                que los correlativos de exoneración (<code>HDV-EXO-...</code>) rigen exclusivamente
                para el Programa 50 Fundadores / Colección Prestigio ($0.00 base) y no aplican ni se
                superponen con los planes SaaS pagos regulados en este instrumento.
              </li>
            </ul>
          </section>

          {/* CUARTA: VIGENCIA, EJECUCIÓN, REEMBOLSOS Y CONTRACARGOS */}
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
                <Scale className="w-4 h-4 text-white" />
              </span>
              <span>CUARTA: Vigencia 2026–2027, Ejecución Definitiva, Reembolsos y Contracargos</span>
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Vigencia y ejecución definitiva:</strong> Rige para la{" "}
                <strong>Vigencia Oficial {LEGAL_EFFECTIVE_PERIOD}</strong> por el ciclo mensual o
                anual contratado, renovable previa confirmación y pago. Dada la asignación inmediata
                de licencias, infraestructura cloud y configuración técnica, los montos abonados por
                periodos activados constituyen fondos de ejecución definitiva no reembolsables por
                cancelación anticipada.
              </li>
              <li>
                <strong>Reembolsos, disputas y contracargos:</strong> Toda disputa de cobro,
                solicitud de reversión o contracargo en bancos, tarjetas o pasarelas de pago se rige
                estrictamente por la política publicada en los{" "}
                <Link href="/terminos" className="text-[#00C8D4] font-bold hover:underline">
                  Términos y Condiciones (/terminos)
                </Link>{" "}
                y por los registros de activación y comprobantes del canal utilizado.
              </li>
            </ul>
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
              <span>QUINTA: SLA, Exclusión de Fuerza Mayor, Terceros y Límite de Responsabilidad</span>
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Exclusión de fuerza mayor y terceros:</strong> Se procura una meta técnica
                del 99% de operatividad, excluyendo mantenimientos programados, fuerza mayor, caso
                fortuito y fallas de terceros fuera de control razonable:{" "}
                <strong>
                  cortes eléctricos, ISP, DNS, CDN (Cloudflare), Supabase, Resend, WhatsApp/Meta o
                  cambios en APIs, políticas o algoritmos de Google
                </strong>
                .
              </li>
              <li>
                <strong>Tope objetivo de responsabilidad:</strong> En planes pagos, ante una
                interrupción continua imputable exclusivamente a LA ENTIDAD SUSCRIPTORA superior a
                cuarenta y ocho (48) horas, el único remedio será un{" "}
                <strong>crédito proporcional en días de vigencia</strong>, sin exceder en ningún caso
                el monto efectivamente cobrado durante el ciclo vigente ni generar responsabilidad
                por lucro cesante o daños indirectos. En periodos promocionales o exonerados ($0.00),
                la responsabilidad máxima queda limitada a <strong>$0.00 USD</strong> o al mínimo
                legal irrenunciable.
              </li>
            </ul>
          </section>

          {/* SEXTA: INDEMNIDAD, PROPIEDAD INTELECTUAL, LICENCIAMIENTO DE MARCA Y VALORACIÓN */}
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
              <span>
                SEXTA: Indemnidad de Contenido, Propiedad Intelectual, Licenciamiento de Marca y
                Valoración
              </span>
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Declaración e indemnidad del establecimiento:</strong> EL ESTABLECIMIENTO
                ABONADO declara contar con derechos y licencias vigentes sobre todas las fotos,
                marcas, tarifas, permisos y líneas de WhatsApp cargadas, y mantendrá indemne a LA
                ENTIDAD SUSCRIPTORA y a las entidades del ecosistema Hoteles de Venezuela ante
                cualquier reclamo de terceros o autoridades.
              </li>
              <li>
                <strong>Titularidad y licenciamiento expreso de marca y Sello Oficial HDV:</strong> La
                marca <strong>Hoteles de Venezuela</strong>, el dominio{" "}
                <code>hotelesdevenezuela.com</code> y el <strong>Sello Oficial HDV</strong> son
                propiedad exclusiva de <strong>{COMPANY_US_NAME}</strong> (EE. UU.) y se utilizan y
                licencian bajo autorización comercial vigente otorgada a{" "}
                <strong>{COMPANY_VE_NAME}</strong> (cuando suscribe en Venezuela) o de forma directa
                por <strong>{COMPANY_US_NAME}</strong> (cuando suscribe directamente). El código
                fuente, software y arquitectura multi-tenant son propiedad intelectual exclusiva de{" "}
                <strong>{COMPANY_VE_NAME}</strong>, licenciados bajo autorización vigente para la
                operación del servicio.
              </li>
              <li>
                <strong>“Valoración de Google”:</strong> Verificada y actualizada únicamente por
                Hoteles de Venezuela, sin autocalificación.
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
                comercial, contactos, leads de WhatsApp y registros de reservas pertenecen
                exclusivamente a EL ESTABLECIMIENTO ABONADO. Cada establecimiento es responsable de
                mantener sus propios respaldos operativos, comerciales y multimedia; LA ENTIDAD
                SUSCRIPTORA no garantiza la recuperación de datos ante eliminaciones, alteraciones,
                sobrescrituras o cargas erróneas realizadas por el usuario o personal con acceso a su
                cuenta.
              </li>
              <li>
                <strong>Ámbito operativo independiente y cumplimiento de privacidad:</strong> Cada
                parte trata los datos personales como responsable independiente dentro de su propio
                ámbito operativo (LA ENTIDAD SUSCRIPTORA sobre cuentas de acceso, facturación, logs de
                seguridad y operación técnica; EL ESTABLECIMIENTO ABONADO sobre los datos personales,
                comunicaciones y reservaciones directas de sus huéspedes), obligándose a resguardarlos
                conforme a la normativa aplicable y a la{" "}
                <Link href="/privacidad" className="text-[#00C8D4] font-bold hover:underline">
                  Política de Privacidad (/privacidad)
                </Link>
                .
              </li>
            </ul>
          </section>

          {/* OCTAVA: SUSPENSIÓN, ANTISPAM Y RESGUARDO LOGÍSTICO */}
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
              <span>OCTAVA: Causales de Suspensión/Resolución, Antispam y Resguardo Logístico</span>
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Causales de suspensión o resolución:</strong> LA ENTIDAD SUSCRIPTORA podrá
                suspender o resolver el acceso de manera inmediata (preservando la trazabilidad
                histórica) ante fraude, suplantación, scraping automatizado, envío de spam, falsedad
                en datos o morosidad prolongada.
              </li>
              <li>
                <strong>Resguardo logístico in situ (mutuo acuerdo):</strong> Toda auditoría técnica
                presencial o apoyo logístico u hospedaje para personal técnico queda sujeta
                estrictamente a disponibilidad del alojamiento, notificación previa y mutuo acuerdo
                escrito.
              </li>
            </ul>
          </section>

          {/* NOVENA: LEY APLICABLE Y PRELACIÓN */}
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
                <Star className="w-4 h-4 text-white" />
              </span>
              <span>NOVENA: Ley Aplicable, Resolución de Disputas y Prelación de Idioma/Versión</span>
            </h2>
            <p className="mb-2">
              <strong>Ley aplicable y jurisdicción:</strong> {entity.governingLawClause}
            </p>
            <p>
              <strong>Prelación de idioma y versión:</strong> El <strong>idioma español</strong>{" "}
              prevalece sobre cualquier traducción. En caso de discrepancia, prevalece la versión más
              reciente suscrita identificada por su código único (
              <code className="font-mono font-bold">{documentCode}</code>), complementada por los{" "}
              <Link href="/terminos" className="text-[#00C8D4] font-bold hover:underline">
                Términos y Condiciones (/terminos)
              </Link>{" "}
              y la{" "}
              <Link href="/privacidad" className="text-[#00C8D4] font-bold hover:underline">
                Política de Privacidad (/privacidad)
              </Link>
              .
            </p>
          </section>

          {/* DÉCIMA: FIRMAS */}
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
              <span>DÉCIMA: Aceptación Vinculante y Firmas</span>
            </h2>
            <p className="mb-5">
              Emitido bajo el código único{" "}
              <strong className="font-mono text-[#0f172a]">{documentCode}</strong> en fecha{" "}
              <strong className="text-[#0f172a]">{safeFecha}</strong>. La firma de este instrumento o
              la activación formal del plan seleccionado perfeccionan la aceptación vinculante de sus
              cláusulas.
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
                    Por El Establecimiento Abonado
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
                      {safeFolio || "Emisión directa SaaS"}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Representante Legal:{" "}
                    <strong>{safeRepresentante || "Titular / Representante Legal Autorizado"}</strong>
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Cargo: <strong>{safeCargo || "Representante Legal"}</strong>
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
              Departamento Comercial y Legal · 0% Comisiones
            </span>
            <h3
              className="text-xl sm:text-2xl font-bold text-white"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1',
              }}
            >
              ¿Necesitas emitir este contrato personalizado o activar tu membresía?
            </h3>
            <p className="text-xs text-white/90">
              Escríbenos a {CORPORATE_EMAILS.ventas} o conversa directo por WhatsApp con un asesor.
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
              <span>WhatsApp Ventas</span>
            </a>
            <Link
              href="/membresias"
              className="px-5 py-3 rounded-2xl bg-[#0e011f] text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg hover:bg-[#1a0533] transition-colors"
            >
              <CheckCircle2 className="w-4 h-4 text-[#00C8D4]" />
              <span>Ver Membresías</span>
            </Link>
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
              https://hotelesdevenezuela.com/contrato · {CORPORATE_EMAILS.gerencia}
            </span>
          </p>
        </footer>
      </article>
    </div>
  );
}
