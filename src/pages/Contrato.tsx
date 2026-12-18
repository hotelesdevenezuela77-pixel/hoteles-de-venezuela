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
  Server,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  UserCheck,
} from "lucide-react";
import { SeoHead } from "@/components/seo/SeoHead";
import { CORPORATE_EMAILS } from "@/config/corporateEmails";
import { MEMBERSHIP_PLANS_CATALOG } from "@/config/membershipPlans";
import { OFFICIAL_WHATSAPP_NUMBER } from "@/config/whatsapp";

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

export function Contrato() {
  const [razonSocial, setRazonSocial] = useState<string>(() =>
    getInitialQueryParam("razon_social", "")
  );
  const [rif, setRif] = useState<string>(() => getInitialQueryParam("rif", ""));
  const [representante, setRepresentante] = useState<string>(() =>
    getInitialQueryParam("representante", "")
  );
  const [ciudad, setCiudad] = useState<string>(() =>
    getInitialQueryParam("ciudad", "")
  );
  const [folio, setFolio] = useState<string>(() =>
    getInitialQueryParam("folio", "")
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

  const selectedPlan = useMemo(
    () =>
      MEMBERSHIP_PLANS_CATALOG.find((p) => p.id === selectedPlanId) ||
      MEMBERSHIP_PLANS_CATALOG[2],
    [selectedPlanId]
  );

  const displayRazonSocial =
    razonSocial.trim() || "[NOMBRE DEL ESTABLECIMIENTO / RAZÓN SOCIAL]";
  const displayRif = rif.trim() || "[NÚMERO DE RIF / ID FISCAL]";
  const displayRepresentante =
    representante.trim() || "[NOMBRE DEL REPRESENTANTE LEGAL]";
  const displayCiudad = ciudad.trim() || "[CIUDAD / ESTADO]";
  const displayFolio = folio.trim().toUpperCase() || "HDV-FAC-2027-____";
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
    if (representante.trim()) params.set("representante", representante.trim());
    if (ciudad.trim()) params.set("ciudad", ciudad.trim());
    if (folio.trim()) params.set("folio", folio.trim().toUpperCase());
    if (selectedPlanId) params.set("plan", selectedPlanId);
    params.set("ciclo", billingCycle);
    if (fechaEmision.trim()) params.set("fecha", fechaEmision.trim());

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
    `Hola equipo de Ventas de Hoteles de Venezuela, deseo revisar el Contrato de Servicios SaaS (${LEGAL_EFFECTIVE_PERIOD}) para ${displayRazonSocial} (${selectedPlan.name}).`
  )}`;

  return (
    <div className="hdv-legal-print-page min-h-screen bg-[#f8fafc] text-[#1e293b] py-10 sm:py-12 px-4 sm:px-6 lg:px-8">
      <SeoHead
        title="Contrato de Servicios SaaS y Posicionamiento Digital (2026–2027) | Hoteles de Venezuela"
        description="Contrato marco vigente 2026–2027 de servicios tecnológicos SaaS, membresías y posicionamiento digital de Hoteles de Venezuela LLC y Webmasterpro Entertainment Corporation, C.A., bajo modelo 0% comisiones y trato directo."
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

          {/* Aviso de acceso rápido al Contrato de Alianza Top 50 Fundadores (solo pantalla) */}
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
                Contrato Marco Oficial SaaS · Vigencia {LEGAL_EFFECTIVE_PERIOD}
              </span>
              <h1
                className="text-2xl sm:text-3xl font-black text-[#0f172a] leading-tight"
                style={{
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontVariantNumeric: "lining-nums",
                  fontFeatureSettings: '"lnum" 1',
                }}
              >
                Contrato de Prestación de Servicios Tecnológicos, Membresía SaaS y Posicionamiento Digital
              </h1>
              <p className="text-xs text-slate-600 font-medium mt-1.5 leading-relaxed">
                Vigencia Oficial {LEGAL_EFFECTIVE_PERIOD} (validez inmediata desde diciembre de 2026 y
                cobertura continua durante 2027) ·{" "}
                <strong>{COMPANY_VE_NAME}</strong> (RIF: <strong>{COMPANY_VE_RIF}</strong>, Venezuela) y{" "}
                <strong>{COMPANY_US_NAME}</strong> ({COMPANY_US_ADDRESS}).
              </p>
            </div>
          </div>
        </header>

        {/* Panel opcional de autocompletado (no sale en PDF) */}
        {showEditor && (
          <div className="mb-8 p-5 rounded-2xl bg-slate-50 border border-[#00C8D4]/40 space-y-4 print:hidden hdv-print-hide">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-black uppercase tracking-wider text-[#0e011f]">
                Datos del Establecimiento Abonado (Vista Previa y PDF)
              </h2>
              <span className="text-[11px] text-slate-500">
                Este panel se oculta automáticamente al imprimir o guardar como PDF
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-bold text-slate-700 block">Razón Social / Establecimiento</span>
                <input
                  type="text"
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
                  value={representante}
                  onChange={(e) => setRepresentante(e.target.value)}
                  placeholder="Nombre y Apellido"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#0f172a] outline-none focus:border-[#00C8D4]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700 block">Ciudad / Destino</span>
                <input
                  type="text"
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
                <span className="font-bold text-slate-700 block">Ciclo y Correlativo</span>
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
                    value={folio}
                    onChange={(e) => setFolio(e.target.value)}
                    placeholder="HDV-FAC-2027-0001"
                    className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#0f172a] font-mono outline-none focus:border-[#00C8D4]"
                  />
                </div>
              </label>
              <label className="space-y-1 sm:col-span-2 lg:col-span-3">
                <span className="font-bold text-slate-700 block">Fecha de Emisión</span>
                <input
                  type="text"
                  value={fechaEmision}
                  onChange={(e) => setFechaEmision(e.target.value)}
                  className="w-full sm:w-72 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#0f172a] outline-none focus:border-[#00C8D4]"
                />
              </label>
            </div>
          </div>
        )}

        {/* Comparecencia de Partes */}
        <section className="hdv-legal-print-section bg-slate-50 p-5 sm:p-6 rounded-2xl border border-slate-200/80 mb-6 text-sm text-slate-700 leading-relaxed">
          <p>
            <strong>ENTRE:</strong> por una parte,{" "}
            <strong>{COMPANY_VE_NAME}</strong>, sociedad mercantil debidamente inscrita bajo el RIF{" "}
            <strong>{COMPANY_VE_RIF}</strong>, encargada de la operación tecnológica, soporte técnico
            y desarrollo digital en la República Bolivariana de Venezuela, conjuntamente con{" "}
            <strong>{COMPANY_US_NAME}</strong>, domiciliada en {COMPANY_US_ADDRESS}, titular del
            portal y ecosistema turístico <strong>hotelesdevenezuela.com</strong> (en lo adelante
            denominadas conjuntamente <strong>“LA COMPAÑÍA”</strong> o{" "}
            <strong>“LAS ENTIDADES OPERADORAS”</strong>); y por la otra parte,{" "}
            <strong className="text-[#0f172a]">{displayRazonSocial}</strong>, RIF{" "}
            <strong className="text-[#0f172a]">{displayRif}</strong>, ubicado en{" "}
            <strong className="text-[#0f172a]">{displayCiudad}</strong>, representado por{" "}
            <strong className="text-[#0f172a]">{displayRepresentante}</strong> (en lo adelante{" "}
            <strong>“EL ESTABLECIMIENTO ABONADO”</strong>), bajo el correlativo de referencia{" "}
            <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[#0f172a] font-mono text-xs font-bold">
              {displayFolio}
            </code>
            , se ha convenido suscribir el presente contrato sujeto a las siguientes cláusulas:
          </p>
        </section>

        {/* Cláusulas */}
        <div className="space-y-6 text-sm text-slate-600 leading-relaxed">
          {/* PRIMERA */}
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
                <Building2 className="w-4 h-4 text-white" />
              </span>
              <span>PRIMERA: Objeto del Acuerdo y Modelo 0% Comisiones</span>
            </h2>
            <p className="mb-2.5">
              LA COMPAÑÍA proveerá a EL ESTABLECIMIENTO ABONADO acceso al ecosistema tecnológico
              SaaS, directorio certificado y posicionamiento orgánico SEO en Google de{" "}
              <strong>Hoteles de Venezuela (hotelesdevenezuela.com)</strong>, conforme al plan de
              membresía contratado y a las funcionalidades activas del panel de propietarios{" "}
              <code className="px-1.5 py-0.5 rounded bg-slate-100 text-[#0f172a] font-mono text-xs font-bold">
                /mis-negocios
              </code>
              .
            </p>
            <p>
              Todas las consultas y reservaciones originadas desde el portal y sus aplicaciones
              operan bajo un modelo estricto de <strong>0% comisiones por intermediación</strong> y{" "}
              <strong>trato directo por WhatsApp y canales oficiales del alojamiento</strong>. Ni
              Hoteles de Venezuela LLC ni Webmasterpro Entertainment Corporation, C.A. retienen
              porcentajes sobre estadías ni intermedian el cobro de hospedaje; el{" "}
              <strong>100% del monto de cada reserva</strong> corresponde exclusivamente a EL
              ESTABLECIMIENTO ABONADO.
            </p>
          </section>

          {/* SEGUNDA */}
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
                <Layers className="w-4 h-4 text-white" />
              </span>
              <span>SEGUNDA: Planes SaaS Vigentes, Infraestructura y Soporte</span>
            </h2>
            <p className="mb-3">
              Las tarifas, módulos operativos, capacidad liberada y condiciones de infraestructura
              cloud, SSL y soporte se rigen por el catálogo oficial vigente de membresías publicado
              en{" "}
              <Link href="/membresias" className="text-[#00C8D4] font-bold hover:underline">
                https://hotelesdevenezuela.com/membresias
              </Link>{" "}
              (modalidad Mensual o Anual, sin comisiones por reserva):
            </p>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white mb-3">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#0e011f] text-white">
                    <th className="py-2.5 px-3 font-bold">Plan SaaS Oficial</th>
                    <th className="py-2.5 px-3 font-bold">Modalidad Mensual</th>
                    <th className="py-2.5 px-3 font-bold">Modalidad Anual</th>
                    <th className="py-2.5 px-3 font-bold">Comisión por Reserva</th>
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
                        <td className="py-2.5 px-3 text-[#0f172a] font-bold">
                          {plan.name}
                          {isSelected ? " (Seleccionado)" : ""}
                        </td>
                        <td className="py-2.5 px-3 font-mono">${plan.monthlyPriceUsd} USD/mes</td>
                        <td className="py-2.5 px-3 font-mono">
                          ${plan.annualPriceUsd} USD/año{" "}
                          <span className="text-slate-500 font-sans">
                            ({plan.annualMonthlyEquivalent})
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-bold text-[#0f172a]">0% (Trato directo)</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>
                <strong>Plan y ciclo aplicable en este documento:</strong>{" "}
                <strong className="text-[#0f172a]">{selectedPlan.name}</strong> — modalidad{" "}
                <strong className="text-[#0f172a]">
                  {billingCycle === "anual"
                    ? `Anual ($${selectedPlan.annualPriceUsd} USD/año)`
                    : `Mensual ($${selectedPlan.monthlyPriceUsd} USD/mes)`}
                </strong>
                .
              </li>
              <li>
                <strong>Infraestructura y liberación de capacidad:</strong> La activación de una
                membresía paga libera automáticamente los límites base de unidades/habitaciones en
                el Panel de Propietarios y habilita los módulos correspondientes al nivel
                contratado (incluyendo soporte técnico, mantenimiento de infraestructura cloud,
                certificado SSL y actualizaciones evolutivas de la plataforma).
              </li>
              <li>
                <strong>Pauta publicitaria externa:</strong> En caso de contratarse campañas pagadas
                en plataformas de terceros (como Meta Ads o Google Ads), el presupuesto de inversión
                en pauta corre exclusivamente por cuenta de EL ESTABLECIMIENTO ABONADO.
              </li>
            </ul>
          </section>

          {/* TERCERA */}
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
              <span>TERCERA: Vigencia 2026–2027, Renovación y Ejecución de Recursos</span>
            </h2>
            <p className="mb-2.5">
              El presente contrato rige bajo la <strong>Vigencia Oficial {LEGAL_EFFECTIVE_PERIOD}</strong>{" "}
              (validez inmediata desde diciembre de 2026 y cobertura durante todo el ejercicio 2027),
              por el periodo mensual o anual efectivamente suscrito, renovable por periodos iguales
              previa confirmación y pago del ciclo correspondiente.
            </p>
            <p>
              Dada la asignación inmediata de licencias SaaS, recursos de infraestructura en la nube,
              indexación SEO y horas de configuración técnica especializada, los montos abonados por
              periodos ya activados o infraestructura reservada constituyen fondos de ejecución
              definitiva y no dan lugar a reembolsos en caso de cancelación anticipada por parte de
              EL ESTABLECIMIENTO ABONADO.
            </p>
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
              <span className="w-8 h-8 rounded-xl bg-[#0e011f] text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
                <Lock className="w-4 h-4 text-white" />
              </span>
              <span>CUARTA: Propiedad Intelectual del Software y Titularidad de los Datos</span>
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Propiedad del Software y la Plataforma:</strong> El código fuente, diseño,
                arquitectura multi-tenant, paneles operativos, marcas, dominios matrices y el{" "}
                <strong>Sello Oficial de Verificación HDV</strong> son propiedad intelectual
                exclusiva de <strong>{COMPANY_VE_NAME}</strong> y{" "}
                <strong>{COMPANY_US_NAME}</strong>. Se otorga a EL ESTABLECIMIENTO ABONADO una
                licencia de uso no exclusiva y no transferible mientras su membresía esté vigente.
              </li>
              <li>
                <strong>Titularidad Exclusiva de Datos y Reservas:</strong> Toda la data comercial,
                cartera de huéspedes, leads de WhatsApp, tarifas y registros de reservas generados
                por la operación del alojamiento son propiedad exclusiva e inalienable de EL
                ESTABLECIMIENTO ABONADO.
              </li>
            </ul>
          </section>

          {/* QUINTA */}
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
                <Server className="w-4 h-4 text-white" />
              </span>
              <span>QUINTA: Garantía de Disponibilidad (SLA) y Soporte Técnico</span>
            </h2>
            <p>
              LA COMPAÑÍA mantiene una meta de disponibilidad operativa del <strong>99%</strong> en
              la plataforma web y servicios cloud asociados. En caso de presentarse una interrupción
              técnica continua imputable exclusivamente a LA COMPAÑÍA por un lapso superior a
              cuarenta y ocho (48) horas consecutivas, se compensará a EL ESTABLECIMIENTO ABONADO
              con una extensión proporcional del servicio sin costo adicional.
            </p>
          </section>

          {/* SEXTA */}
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
                <Star className="w-4 h-4 text-white" />
              </span>
              <span>SEXTA: Corresponsabilidad, Veracidad de Información y Valoración Pública</span>
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Veracidad y actualización:</strong> EL ESTABLECIMIENTO ABONADO es
                responsable de la veracidad, titularidad legal y actualización oportuna de sus
                fotografías, logotipos, tarifas, disponibilidad, políticas y servicios declarados.
                Las solicitudes formales de ajuste asistido serán atendidas por soporte en un plazo
                objetivo de hasta cuarenta y ocho (48) horas hábiles.
              </li>
              <li>
                <strong>Gobernanza de “Valoración de Google”:</strong> La puntuación pública
                mostrada bajo la etiqueta oficial <strong>“Valoración de Google”</strong> es
                verificada y actualizada exclusivamente por Hoteles de Venezuela con base en fuentes
                públicas verificables, sin autocalificación ni alteración manual por parte del
                establecimiento.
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
              <span className="w-8 h-8 rounded-xl bg-[#9B00CC] text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
                <ShieldCheck className="w-4 h-4 text-white" />
              </span>
              <span>SÉPTIMA: Seguridad Técnica, Política Antispam y Resguardo Logístico</span>
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Política Antispam y Seguridad Forense:</strong> Queda estrictamente
                prohibido el envío de correo masivo no solicitado (Spam), la suplantación comercial
                o la extracción automatizada de datos. LA COMPAÑÍA aplicará protocolos de seguridad
                SSL/Edge y auditoría forense para proteger la integridad del ecosistema y la
                reputación de los dominios.
              </li>
              <li>
                <strong>Resguardo Logístico y Auditorías Técnicas In Situ:</strong> En caso de
                requerirse auditorías técnicas presenciales, verificación en sitio, levantamiento
                fotográfico o consultoría especializada en las instalaciones de EL ESTABLECIMIENTO
                ABONADO, cualquier apoyo logístico o de alojamiento para el personal técnico
                asignado quedará <strong>sujeto estrictamente a disponibilidad del alojamiento, notificación previa y mutuo acuerdo escrito</strong>{" "}
                entre ambas partes.
              </li>
            </ul>
          </section>

          {/* OCTAVA: ACEPTACIÓN Y BLOQUE DE FIRMAS */}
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
              <span>OCTAVA: Aceptación Vinculante, Trazabilidad y Firmas</span>
            </h2>
            <p className="mb-5">
              La firma de este instrumento, la validación digital desde el Pre-Registro Oficial (
              <Link href="/pre-registro" className="text-[#00C8D4] font-bold hover:underline">
                /pre-registro
              </Link>
              ) o la activación formal del plan seleccionado perfeccionan la aceptación vinculante
              de sus cláusulas, en complemento con los{" "}
              <Link href="/terminos" className="text-[#00C8D4] font-bold hover:underline">
                Términos y Condiciones Oficiales
              </Link>{" "}
              y la{" "}
              <Link href="/privacidad" className="text-[#00C8D4] font-bold hover:underline">
                Política de Privacidad
              </Link>
              . Emitido a la fecha: <strong className="text-[#0f172a]">{displayFecha}</strong>.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-8">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#9B00CC] block">
                    Por Las Entidades Operadoras
                  </span>
                  <p className="text-xs font-bold text-[#0f172a] mt-1">{COMPANY_VE_NAME}</p>
                  <p className="text-[11px] text-slate-500 font-mono">RIF: {COMPANY_VE_RIF}</p>
                  <p className="text-xs font-bold text-[#0f172a] mt-2">{COMPANY_US_NAME}</p>
                  <p className="text-[11px] text-slate-500">hotelesdevenezuela.com · USA</p>
                </div>
                <div className="border-t border-slate-300 pt-2 text-[11px] text-slate-600">
                  Firma Autorizada y Sello Corporativo · Gerencia / Dirección Comercial
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-8">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#00C8D4] block">
                    Por El Establecimiento Abonado
                  </span>
                  <p className="text-xs font-bold text-[#0f172a] mt-1">{displayRazonSocial}</p>
                  <p className="text-[11px] text-slate-500 font-mono">
                    RIF: {displayRif} · Ref: {displayFolio}
                  </p>
                  <p className="text-[11px] text-slate-600 mt-2">
                    Representante: <strong>{displayRepresentante}</strong>
                  </p>
                  <p className="text-[11px] text-slate-500">Fecha: {displayFecha}</p>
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

        {/* Pie legal oficial */}
        <footer className="hdv-legal-print-footer mt-8 pt-6 border-t border-slate-200 text-center space-y-1">
          <p className="text-xs text-slate-700 font-semibold">
            © {LEGAL_EFFECTIVE_PERIOD} {COMPANY_US_NAME} y {COMPANY_VE_NAME} (RIF: {COMPANY_VE_RIF}).
            Todos los derechos reservados.
          </p>
          <p className="text-xs text-slate-600 font-medium flex flex-wrap items-center justify-center gap-x-2">
            <Globe className="w-3.5 h-3.5 text-[#00C8D4] print:hidden hdv-print-hide" />
            <span>
              Vigencia Oficial {LEGAL_EFFECTIVE_PERIOD} · https://hotelesdevenezuela.com/contrato ·{" "}
              {CORPORATE_EMAILS.gerencia}
            </span>
          </p>
        </footer>
      </article>
    </div>
  );
}
