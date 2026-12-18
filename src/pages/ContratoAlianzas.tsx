import React, { useState } from "react";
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
  Loader2,
  Lock,
  MessageCircle,
  Printer,
  Scale,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  UserCheck,
} from "lucide-react";
import { SeoHead } from "@/components/seo/SeoHead";
import { CORPORATE_EMAILS } from "@/config/corporateEmails";
import { OFFICIAL_WHATSAPP_NUMBER } from "@/config/whatsapp";
import {
  getReceiptByFolio,
  syncSalesStateFromSupabase,
} from "@/lib/salesDepartmentStore";

const LEGAL_EFFECTIVE_PERIOD = "2026–2027";
const COMPANY_VE_NAME = "Webmasterpro Entertainment Corporation, C.A.";
const COMPANY_VE_RIF = "J-40505778-5";
const COMPANY_US_NAME = "Hoteles de Venezuela LLC";
const COMPANY_US_ADDRESS = "408 W Poplar St, Olathe, KS 66061, Estados Unidos de América";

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
  const [razonSocial, setRazonSocial] = useState<string>(() =>
    getInitialQueryParam("razon_social", "")
  );
  const [rif, setRif] = useState<string>(() => getInitialQueryParam("rif", ""));
  const [folio, setFolio] = useState<string>(() =>
    getInitialQueryParam("folio", "HDV-PR-2026-0021")
  );
  const [correlativoExo, setCorrelativoExo] = useState<string>(() =>
    getInitialQueryParam("exo", "HDV-EXO-2027-____")
  );
  const [representante, setRepresentante] = useState<string>(() =>
    getInitialQueryParam("representante", "")
  );
  const [cargoRepresentante, setCargoRepresentante] = useState<string>(() =>
    getInitialQueryParam("cargo", "Propietario / Gerente General")
  );
  const [ciudad, setCiudad] = useState<string>(() =>
    getInitialQueryParam("ciudad", "")
  );
  const [fechaEmision, setFechaEmision] = useState<string>(() =>
    getInitialQueryParam("fecha", getTodayFormatted())
  );

  const [showEditor, setShowEditor] = useState<boolean>(true);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [lookupLoading, setLookupLoading] = useState<boolean>(false);
  const [lookupFeedback, setLookupFeedback] = useState<string | null>(null);

  const displayRazonSocial =
    razonSocial.trim() || "[RAZÓN SOCIAL / NOMBRE DEL ESTABLECIMIENTO ALIADO]";
  const displayRif = rif.trim() || "[NÚMERO DE RIF / ID FISCAL]";
  const displayFolio = folio.trim().toUpperCase() || "HDV-PR-2026-____";
  const displayExo = correlativoExo.trim().toUpperCase() || "HDV-EXO-2027-____";
  const displayRepresentante =
    representante.trim() || "[NOMBRE DEL TITULAR O REPRESENTANTE LEGAL]";
  const displayCargo = cargoRepresentante.trim() || "Representante Autorizado";
  const displayCiudad = ciudad.trim() || "[CIUDAD / ESTADO, VENEZUELA]";
  const displayFecha = fechaEmision.trim() || "____ / ____ / 2027";

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const handleCopyPrefilledUrl = async () => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (razonSocial.trim()) params.set("razon_social", razonSocial.trim());
    if (rif.trim()) params.set("rif", rif.trim());
    if (folio.trim()) params.set("folio", folio.trim().toUpperCase());
    if (correlativoExo.trim() && !correlativoExo.includes("____")) {
      params.set("exo", correlativoExo.trim().toUpperCase());
    }
    if (representante.trim()) params.set("representante", representante.trim());
    if (cargoRepresentante.trim()) params.set("cargo", cargoRepresentante.trim());
    if (ciudad.trim()) params.set("ciudad", ciudad.trim());
    if (fechaEmision.trim()) params.set("fecha", fechaEmision.trim());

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
          `No se encontró el folio ${cleanFolio} en los pre-registros sincronizados. Puedes editar los campos manualmente.`
        );
      } else {
        if (matched.establishmentTitle) setRazonSocial(String(matched.establishmentTitle));
        const rawRif = String((matched as any).rif || "").trim();
        if (rawRif) setRif(rawRif);
        const rawContact = String(
          (matched as any).contactPersonName ||
            (matched.origin !== "agente_ventas" ? matched.registrantName : "") ||
            ""
        ).trim();
        if (rawContact && !/agente\s+de\s+ventas|\bAG-/i.test(rawContact)) {
          setRepresentante(rawContact.replace(/^Propietario\s*\/\s*Gerente:\s*/i, "").trim());
        }
        const locParts = Array.from(
          new Set(
            [matched.destinationName, matched.city, matched.state]
              .map((v) => String(v || "").trim())
              .filter(Boolean)
          )
        ).join(", ");
        if (locParts) setCiudad(locParts);
        if (matched.financialCorrelative) {
          setCorrelativoExo(String(matched.financialCorrelative));
        }
        setLookupFeedback(`Datos cargados automáticamente desde el folio ${cleanFolio}.`);
      }
    } catch {
      setLookupFeedback(
        "No se pudo consultar el folio en este momento. Completa los campos manualmente."
      );
    } finally {
      setLookupLoading(false);
    }
  };

  const whatsappHref = `https://wa.me/${OFFICIAL_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hola equipo de Alianzas de Hoteles de Venezuela, deseo formalizar el Contrato de Alianza Top 50 Fundadores / Colección Prestigio 2027 para ${displayRazonSocial} (Folio: ${displayFolio}).`
  )}`;

  return (
    <div className="hdv-legal-print-page min-h-screen bg-[#f8fafc] text-[#1e293b] py-10 sm:py-12 px-4 sm:px-6 lg:px-8">
      <SeoHead
        title="Contrato de Alianza Comercial — Colección Prestigio 2027 / Top 50 Fundadores | Hoteles de Venezuela"
        description="Contrato de Alianza Comercial Oficial para establecimientos seleccionados en la Colección Prestigio 2027 / Top 50 Fundadores de Hoteles de Venezuela. 0% comisiones, trato directo por WhatsApp, hasta 50 unidades de cortesía con escalado en tiempo real y Valoración de Google verificada."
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
                Ver Contrato Marco SaaS
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowEditor((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0f172a] transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#00C8D4]" />
                <span>{showEditor ? "Ocultar Panel de Datos" : "Editar Datos del Aliado"}</span>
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
                <span>{copiedLink ? "Enlace Copiado" : "Copiar Enlace Prellenado"}</span>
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
                Instrumento oficial de afiliación preferencial bajo modelo{" "}
                <strong>0% comisiones por intermediación</strong> y trato directo por WhatsApp ·{" "}
                <strong>{COMPANY_VE_NAME}</strong> (RIF: <strong>{COMPANY_VE_RIF}</strong>) y{" "}
                <strong>{COMPANY_US_NAME}</strong>.
              </p>
            </div>
          </div>

          {/* Cinta Resumen del Expediente (visible en pantalla y en PDF) */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-2xl bg-slate-50 border border-slate-200 p-3.5 text-xs">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
                Folio de Pre-Registro
              </span>
              <span className="font-mono font-black text-[#0f172a]">{displayFolio}</span>
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
                Correlativo Programa Fundador
              </span>
              <span className="font-mono font-bold text-[#9B00CC]">{displayExo}</span>
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
                Fecha de Emisión
              </span>
              <span className="font-bold text-[#0f172a]">{displayFecha}</span>
            </div>
          </div>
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
                  Los datos que ingreses aquí se reflejan en tiempo real en el contrato y en el PDF
                  (este panel no se imprime).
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
              <label className="space-y-1">
                <span className="font-bold text-slate-200 block">
                  Razón Social / Establecimiento Aliado
                </span>
                <input
                  type="text"
                  value={razonSocial}
                  onChange={(e) => setRazonSocial(e.target.value)}
                  placeholder="Ej. Hotel Cayena Caracas, C.A."
                  className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-white placeholder:text-slate-400 outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-200 block">RIF / Identificación Fiscal</span>
                <input
                  type="text"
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
                  value={ciudad}
                  onChange={(e) => setCiudad(e.target.value)}
                  placeholder="Ej. Caracas, Distrito Capital"
                  className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-white placeholder:text-slate-400 outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-200 block">Correlativo Exoneración (Opcional)</span>
                <input
                  type="text"
                  value={correlativoExo}
                  onChange={(e) => setCorrelativoExo(e.target.value)}
                  placeholder="HDV-EXO-2027-0001"
                  className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-pink-300 font-mono placeholder:text-slate-400 outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-bold text-slate-200 block">Fecha del Contrato</span>
                <input
                  type="text"
                  value={fechaEmision}
                  onChange={(e) => setFechaEmision(e.target.value)}
                  className="w-full sm:w-72 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-white outline-none focus:border-[#00C8D4]"
                />
              </label>
            </div>
          </div>
        )}

        {/* Comparecencia de las Partes */}
        <section className="hdv-legal-print-section bg-slate-50 p-5 sm:p-6 rounded-2xl border border-slate-200/80 mb-6 text-sm text-slate-700 leading-relaxed">
          <h2
            className="text-base sm:text-lg font-bold text-[#0f172a] mb-2.5 flex items-center gap-2.5"
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontVariantNumeric: "lining-nums",
              fontFeatureSettings: '"lnum" 1',
            }}
          >
            <span className="w-8 h-8 rounded-xl bg-[#0e011f] text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
              <Building2 className="w-4 h-4 text-white" />
            </span>
            <span>PRIMERA: Identificación de las Partes</span>
          </h2>
          <p className="mb-2.5">
            Entre <strong>{COMPANY_VE_NAME}</strong>, sociedad mercantil debidamente inscrita bajo
            el Registro de Información Fiscal (RIF) <strong>{COMPANY_VE_RIF}</strong>, encargada de
            la operación tecnológica, soporte y despliegues digitales en la República Bolivariana de
            Venezuela, conjuntamente con <strong>{COMPANY_US_NAME}</strong>, domiciliada en{" "}
            {COMPANY_US_ADDRESS}, titular del ecosistema y portal turístico{" "}
            <strong>hotelesdevenezuela.com</strong> (en lo sucesivo denominadas conjuntamente{" "}
            <strong>“HOTELES DE VENEZUELA”</strong> o <strong>“LAS ENTIDADES OPERADORAS”</strong>);
            y por la otra parte,{" "}
            <strong className="text-[#0f172a]">{displayRazonSocial}</strong>, identificada con RIF{" "}
            <strong className="text-[#0f172a]">{displayRif}</strong>, domiciliada en{" "}
            <strong className="text-[#0f172a]">{displayCiudad}</strong>, representada en este acto
            por <strong className="text-[#0f172a]">{displayRepresentante}</strong> ({displayCargo}),
            con Folio de Pre-Registro Oficial{" "}
            <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[#0f172a] font-mono text-xs font-bold">
              {displayFolio}
            </code>{" "}
            (en lo sucesivo <strong>“EL ESTABLECIMIENTO ALIADO”</strong>), se celebra el presente{" "}
            <strong>Contrato de Alianza Comercial — Colección Prestigio 2027 / Top 50 Fundadores</strong>,
            regido por las siguientes cláusulas:
          </p>
        </section>

        {/* Cláusulas */}
        <div className="space-y-6 text-sm text-slate-600 leading-relaxed">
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
                SEGUNDA: Objeto y Beneficio Fundador — Colección Prestigio 2027 (Top 50)
              </span>
            </h2>
            <p className="mb-2.5">
              En virtud de su trayectoria y estándar de hospitalidad, EL ESTABLECIMIENTO ALIADO es
              incorporado al cupo unificado y limitado de{" "}
              <strong>cincuenta (50) establecimientos fundadores</strong> dentro de la{" "}
              <strong>Colección Prestigio 2027 / Alianza Top 50 Fundadores</strong> (identificado con
              el correlativo{" "}
              <code className="px-1.5 py-0.5 rounded bg-slate-100 text-[#0f172a] font-mono text-xs font-bold">
                {displayExo}
              </code>
              ), gozando de las siguientes condiciones preferenciales:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>0% Comisiones por Intermediación:</strong> Hoteles de Venezuela no cobra
                comisiones, porcentajes ni recargos por las consultas o reservas concretadas. El{" "}
                <strong>100% del ingreso de cada estadía</strong> pertenece íntegramente a EL
                ESTABLECIMIENTO ALIADO.
              </li>
              <li>
                <strong>Trato Directo por WhatsApp y Canales Oficiales:</strong> Todo viajero
                interesado conecta directamente con la central de reservas, WhatsApp oficial y
                canales verificados del establecimiento, sin intermediarios de pago.
              </li>
              <li>
                <strong>Exoneración de Membresía Fundador:</strong> Durante la vigencia de la
                alianza, EL ESTABLECIMIENTO ALIADO disfruta de presencia verificada en el directorio
                nacional, posicionamiento orgánico SEO en Google, mapa interactivo, insignia de
                verificación HDV y acceso al Panel de Propietarios (<code>/mis-negocios</code>) bajo
                los parámetros base del programa fundador.
              </li>
            </ul>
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
              <span>TERCERA: Límite de Capacidad de Cortesía y Escalado Bajo Demanda</span>
            </h2>
            <p className="mb-2.5">
              Para preservar el rendimiento técnico y la estabilidad del ecosistema compartido bajo
              el cupo de cortesía Top 50 Fundadores / Prestigio 2027, el inventario operativo del
              establecimiento se rige por las siguientes reglas transparentes de capacidad:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Tope Base de Cortesía:</strong> El beneficio fundador incluye una capacidad
                operativa gratuita de hasta <strong>cincuenta (50) unidades o habitaciones</strong>{" "}
                registradas en el Panel de Propietarios y hasta{" "}
                <strong>cinco (5) fotografías de alta definición por unidad</strong>, junto con los
                módulos esenciales de ficha verificada, geolocalización y CRM Leads WhatsApp.
              </li>
              <li>
                <strong>Liberación Automática con Membresía Paga:</strong> En cualquier momento, si
                EL ESTABLECIMIENTO ALIADO desea superar las 50 unidades, ampliar su galería o activar
                potenciadores exclusivos (Aplicación Web Propia avanzada, prioridad en portada o
                módulos corporativos), podrá suscribir una membresía paga vigente (
                <Link href="/membresias" className="text-[#00C8D4] font-bold hover:underline">
                  /membresias
                </Link>
                ), liberando automáticamente los límites de capacidad del sistema.
              </li>
              <li>
                <strong>Ampliación de Capacidad en Tiempo Real Bajo Demanda:</strong> Para
                temporadas altas, congresos, eventos especiales o picos de demanda, EL
                ESTABLECIMIENTO ALIADO podrá solicitar ampliación de capacidad o recursos operativos
                en tiempo real bajo demanda, previa coordinación comercial con Hoteles de Venezuela,
                manteniendo siempre intacto el principio de <strong>0% comisiones por reserva</strong>.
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
            <p className="mb-2.5">
              Con el objetivo de garantizar máxima transparencia, credibilidad editorial y confianza
              ante los viajeros nacionales e internacionales:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                La puntuación exhibida en tarjetas, directorios y ficha pública del alojamiento se
                presenta exclusivamente bajo la etiqueta oficial{" "}
                <strong>“Valoración de Google”</strong>.
              </li>
              <li>
                Dicha valoración es <strong>verificada y actualizada únicamente por Hoteles de Venezuela</strong>{" "}
                con respaldo en la reputación pública real del establecimiento.
              </li>
              <li>
                Queda estrictamente prohibida y bloqueada a nivel de sistema cualquier forma de{" "}
                <strong>autocalificación, alteración unilateral o manipulación de estrellas</strong>{" "}
                por parte de EL ESTABLECIMIENTO ALIADO o terceros.
              </li>
            </ul>
          </section>

          {/* QUINTA */}
          <section className="hdv-legal-print-section p-5 sm:p-6 rounded-2xl border border-slate-200/80">
            <h2
              className="text-base sm:text-lg font-bold text-[#0f172a] mb-3 flex items-center gap-2.5"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1',
              }}
            >
              <span className="w-8 h-8 rounded-xl bg-[#0e011f] text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
                <Scale className="w-4 h-4 text-white" />
              </span>
              <span>QUINTA: Vigencia 2026–2027 y Continuidad de Folios Históricos</span>
            </h2>
            <p>
              La presente alianza rige bajo la <strong>Vigencia Oficial {LEGAL_EFFECTIVE_PERIOD}</strong>,
              con validez inmediata a partir de su suscripción o confirmación digital desde diciembre
              de 2026 y cobertura continua durante todo el ejercicio 2027. Los folios de pre-registro
              y exoneración emitidos en 2026 (<code>HDV-PR-2026-...</code>,{" "}
              <code>HDV-EXO-2026-...</code>) conservan plena validez jurídica y trazabilidad junto
              con los emitidos en 2027. Cualquiera de las partes podrá solicitar la revisión o
              culminación de la alianza mediante notificación escrita con al menos quince (15) días
              continuos de antelación, sin penalidades sobre reservas previamente confirmadas con
              huéspedes.
            </p>
          </section>

          {/* SEXTA */}
          <section className="hdv-legal-print-section p-5 sm:p-6 rounded-2xl border border-slate-200/80 bg-slate-50">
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
              <span>SEXTA: Propiedad Intelectual, Titularidad de Datos y Confidencialidad</span>
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Propiedad del Software y Marca HDV:</strong> La plataforma web, código
                fuente, arquitectura multi-tenant, paneles administrativos y el{" "}
                <strong>Sello Oficial de Verificación HDV</strong> son propiedad exclusiva de{" "}
                <strong>{COMPANY_VE_NAME}</strong> y <strong>{COMPANY_US_NAME}</strong>.
              </li>
              <li>
                <strong>Propiedad Exclusiva de Datos del Aliado:</strong> Toda la base de datos de
                huéspedes, leads de WhatsApp, tarifas y reservas gestionadas por EL ESTABLECIMIENTO
                ALIADO son de su exclusiva titularidad.
              </li>
              <li>
                <strong>Licencia de Promoción y Veracidad:</strong> EL ESTABLECIMIENTO ALIADO
                autoriza la publicación no exclusiva y gratuita de sus fotografías, logotipos y datos
                comerciales en <strong>hotelesdevenezuela.com</strong> y canales oficiales de la
                marca, asumiendo plena responsabilidad por su veracidad, vigencia tarifaria y
                cumplimiento legal/operativo.
              </li>
              <li>
                <strong>Confidencialidad y Seguridad:</strong> Ambas partes se comprometen a
                resguardar la confidencialidad de credenciales de acceso, condiciones preferenciales
                de esta alianza y datos personales conforme a la{" "}
                <Link href="/privacidad" className="text-[#00C8D4] font-bold hover:underline">
                  Política de Privacidad Oficial
                </Link>
                .
              </li>
            </ul>
          </section>

          {/* SÉPTIMA */}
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
              <span>SÉPTIMA: Verificación In Situ y Resguardo Logístico (Mutuo Acuerdo)</span>
            </h2>
            <p>
              Cuando LAS ENTIDADES OPERADORAS y EL ESTABLECIMIENTO ALIADO acuerden realizar visitas
              técnicas de inspección, producción audiovisual, auditoría de calidad o levantamiento
              fotográfico en sitio, cualquier condición de apoyo logístico u hospedaje para el equipo
              técnico designado estará{" "}
              <strong>sujeta estrictamente a disponibilidad del alojamiento, notificación previa y mutuo acuerdo escrito</strong>.
            </p>
          </section>

          {/* OCTAVA: BLOQUE DE FIRMAS */}
          <section className="hdv-legal-print-section p-5 sm:p-6 rounded-2xl border border-slate-200/80 bg-slate-50">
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
              <span>OCTAVA: Aceptación y Firmas de Conformidad</span>
            </h2>
            <p className="mb-5">
              En señal de plena conformidad con todas las cláusulas precedentes y con los{" "}
              <Link href="/terminos" className="text-[#00C8D4] font-bold hover:underline">
                Términos y Condiciones Oficiales (Vigencia {LEGAL_EFFECTIVE_PERIOD})
              </Link>
              , las partes suscriben el presente instrumento (o lo validan digitalmente bajo el Folio{" "}
              <strong className="font-mono text-[#0f172a]">{displayFolio}</strong>) en fecha{" "}
              <strong className="text-[#0f172a]">{displayFecha}</strong>.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-8">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#9B00CC] block">
                    Por Hoteles de Venezuela (Entidades Operadoras)
                  </span>
                  <p className="text-xs font-bold text-[#0f172a] mt-1.5">{COMPANY_VE_NAME}</p>
                  <p className="text-[11px] text-slate-500 font-mono">RIF: {COMPANY_VE_RIF}</p>
                  <p className="text-xs font-bold text-[#0f172a] mt-2">{COMPANY_US_NAME}</p>
                  <p className="text-[11px] text-slate-500">
                    hotelesdevenezuela.com · Dirección Comercial & Alianzas
                  </p>
                </div>
                <div className="border-t border-slate-300 pt-2 text-[11px] text-slate-600">
                  Firma Autorizada y Sello Oficial HDV
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-8">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#00C8D4] block">
                    Por El Establecimiento Aliado (Top 50 Fundadores)
                  </span>
                  <p className="text-xs font-bold text-[#0f172a] mt-1.5">{displayRazonSocial}</p>
                  <p className="text-[11px] text-slate-500 font-mono">
                    RIF: {displayRif} · Folio: {displayFolio}
                  </p>
                  <p className="text-[11px] text-slate-600 mt-2">
                    Representante: <strong>{displayRepresentante}</strong> ({displayCargo})
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {displayCiudad} · {displayFecha}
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
              Imprime o guarda este contrato en PDF, o coordina tu validación directa con{" "}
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

        {/* Pie legal oficial */}
        <footer className="hdv-legal-print-footer mt-8 pt-6 border-t border-slate-200 text-center space-y-1">
          <p className="text-xs text-slate-700 font-semibold">
            © {LEGAL_EFFECTIVE_PERIOD} {COMPANY_US_NAME} y {COMPANY_VE_NAME} (RIF: {COMPANY_VE_RIF}).
            Todos los derechos reservados.
          </p>
          <p className="text-xs text-slate-600 font-medium flex flex-wrap items-center justify-center gap-x-2">
            <Globe className="w-3.5 h-3.5 text-[#00C8D4] print:hidden hdv-print-hide" />
            <span>
              Vigencia Oficial {LEGAL_EFFECTIVE_PERIOD} ·
              https://hotelesdevenezuela.com/contrato-alianzas · {CORPORATE_EMAILS.alianzas}
            </span>
          </p>
        </footer>
      </article>
    </div>
  );
}
