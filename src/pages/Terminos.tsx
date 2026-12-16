import React from "react";
import { Link } from "wouter";
import {
  ShieldCheck,
  Building2,
  Scale,
  Camera,
  CreditCard,
  Lock,
  CheckCircle2,
  ArrowLeft,
  MessageCircle,
  Printer,
  Globe,
  Award
} from "lucide-react";
import { CORPORATE_EMAILS } from "@/config/corporateEmails";

const LEGAL_EFFECTIVE_PERIOD = "2026–2027";

export function Terminos() {
  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <div className="hdv-legal-print-page min-h-screen bg-[#f8fafc] text-[#1e293b] py-10 sm:py-12 px-4 sm:px-6 lg:px-8">
      <article className="hdv-legal-print-card max-w-4xl mx-auto bg-white rounded-3xl shadow-xl border border-slate-100 p-6 sm:p-10">
        {/* Cabecera */}
        <header className="hdv-legal-print-header border-b border-slate-200 pb-6 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4 print:hidden hdv-print-hide">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-bold text-[#00C8D4] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Volver al Inicio
            </Link>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0f172a] transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#9B00CC]" />
              <span>Imprimir / Guardar PDF</span>
            </button>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#0e011f] via-[#9B00CC] to-[#FF0096] flex items-center justify-center text-white shadow-md shrink-0 print:hidden hdv-print-hide">
              <Scale className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[#9B00CC] mb-1">
                Marco Legal y Operativo Oficial · Vigencia {LEGAL_EFFECTIVE_PERIOD}
              </span>
              <h1
                className="text-2xl sm:text-3xl font-black text-[#0f172a] leading-tight"
                style={{
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontVariantNumeric: "lining-nums",
                  fontFeatureSettings: '"lnum" 1'
                }}
              >
                Términos y Condiciones de Uso
              </h1>
              <p className="text-xs text-slate-600 font-medium mt-1.5 leading-relaxed">
                Vigencia Oficial {LEGAL_EFFECTIVE_PERIOD} (validez inmediata desde diciembre de 2026 y
                cobertura continua durante todo 2027) ·{" "}
                <strong>Hoteles de Venezuela LLC</strong> (408 W Poplar St, Olathe, KS 66061, USA) y{" "}
                <strong>Webmasterpro Entertainment Corporation, C.A.</strong> (operación en
                Venezuela, desarrollo web y servicios digitales).
              </p>
            </div>
          </div>
        </header>

        {/* Contenido Legal */}
        <div className="space-y-6 text-sm text-slate-600 leading-relaxed">
          {/* 1. Entidades Operadoras, Alcance Web y Modelo 0% Comisiones */}
          <section className="hdv-legal-print-section bg-slate-50 p-5 sm:p-6 rounded-2xl border border-slate-200/80">
            <h2
              className="text-base sm:text-lg font-bold text-[#0f172a] mb-3 flex items-center gap-2.5"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1'
              }}
            >
              <span className="w-8 h-8 rounded-xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
                <Building2 className="w-4 h-4 text-white" />
              </span>
              <span>1. Entidades Operadoras, Alcance Digital y Modelo 0% Comisiones</span>
            </h2>
            <div className="space-y-2.5">
              <p>
                Los presentes Términos y Condiciones regulan el acceso, navegación, pre-registro,
                afiliación comercial y uso de los servicios digitales del ecosistema{" "}
                <strong>Hoteles de Venezuela</strong>, operado de manera coordinada por:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Hoteles de Venezuela LLC</strong> (domiciliada en 408 W Poplar St, Olathe,
                  KS 66061, Estados Unidos de América), titular del portal y ecosistema turístico{" "}
                  <strong>hotelesdevenezuela.com</strong>, concebido como guía turística, directorio
                  certificado y plataforma SaaS que opera bajo un modelo estricto de{" "}
                  <strong>0% comisiones de intermediación</strong> y contacto directo entre los
                  viajeros y cada establecimiento afiliado (mediante WhatsApp oficial y canales
                  verificados).
                </li>
                <li>
                  <strong>Webmasterpro Entertainment Corporation, C.A.</strong>, con operación en la
                  República Bolivariana de Venezuela, responsable del respaldo en desarrollo web,
                  servicios digitales, despliegues multi-tenant, soporte técnico y arquitectura
                  tecnológica asociada al ecosistema.
                </li>
              </ul>
              <p>
                Ni <strong>Hoteles de Venezuela LLC</strong> ni{" "}
                <strong>Webmasterpro Entertainment Corporation, C.A.</strong> actúan como agencia
                intermediaria de cobro de estadías ni cobran porcentajes sobre las reservas
                concretadas directamente entre huéspedes y alojamientos.
              </p>
            </div>
          </section>

          {/* 2. Modalidades de Afiliación: 50 Fundadores / Prestigio 2026–2027 vs. Planes Comerciales SaaS */}
          <section className="hdv-legal-print-section p-5 sm:p-6 rounded-2xl border border-slate-200/80">
            <h2
              className="text-base sm:text-lg font-bold text-[#0f172a] mb-3 flex items-center gap-2.5"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1'
              }}
            >
              <span className="w-8 h-8 rounded-xl bg-[#9B00CC] text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
                <Award className="w-4 h-4 text-white" />
              </span>
              <span>
                2. Modalidades de Afiliación: Programa 50 Fundadores / Selección Exclusiva Prestigio
                y Planes SaaS
              </span>
            </h2>
            <p className="mb-2.5">
              La participación comercial de los establecimientos dentro del ecosistema se clasifica
              en dos modalidades claramente diferenciadas, ambas bajo trato directo y 0% comisiones
              por reserva:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>
                  Afiliaciones y Membresías Exoneradas (Programa 50 Fundadores / Selección Exclusiva
                  Prestigio 2026–2027):
                </strong>{" "}
                cupo unificado y limitado de cincuenta (50) establecimientos fundadores seleccionados
                por trayectoria, hospitalidad y estándar de servicio. Estas afiliaciones gozan de
                exoneración de membresía conforme a las condiciones vigentes del programa y quedan
                identificadas con correlativo financiero{" "}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 text-[#0f172a] font-mono text-xs font-bold">
                  HDV-EXO-AAAA-XXXX
                </code>{" "}
                (manteniendo plena validez los folios emitidos en 2026 y los nuevos emitidos a partir
                de 2027).
              </li>
              <li>
                <strong>Planes Comerciales SaaS y Membresías Anuales:</strong> suscripciones
                comerciales contratadas por establecimientos y operadores turísticos para acceder a
                posicionamiento destacado, aplicación web propia, módulos operativos, Club y Cupones
                y potenciadores digitales (disponibles en{" "}
                <Link href="/membresias" className="text-[#00C8D4] font-bold hover:underline">
                  /membresias
                </Link>
                ). Estas suscripciones se identifican con correlativo{" "}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 text-[#0f172a] font-mono text-xs font-bold">
                  HDV-FAC-AAAA-XXXX
                </code>{" "}
                y se rigen por las tarifas, vigencias y renovaciones vigentes al momento de su
                contratación. En caso de contratación de pauta publicitaria externa (como Meta Ads),
                el presupuesto de pauta corre exclusivamente por cuenta del establecimiento.
              </li>
            </ul>
          </section>

          {/* 3. Pre-Registro, Derechos de Imagen y Trazabilidad Legal Inalterable */}
          <section className="hdv-legal-print-section p-5 sm:p-6 rounded-2xl border border-slate-200/80">
            <h2
              className="text-base sm:text-lg font-bold text-[#0f172a] mb-3 flex items-center gap-2.5"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1'
              }}
            >
              <span className="w-8 h-8 rounded-xl bg-[#FF0096] text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
                <Camera className="w-4 h-4 text-white" />
              </span>
              <span>3. Pre-Registro Oficial, Derechos de Imagen y Trazabilidad de Consentimiento</span>
            </h2>
            <p className="mb-2.5">
              Todo propietario, gerente o representante autorizado que registre, valide o actualice
              un establecimiento a través del módulo de{" "}
              <Link href="/pre-registro" className="text-[#00C8D4] font-bold hover:underline">
                Pre-Registro Oficial
              </Link>{" "}
              o mediante gestión asistida de un Agente de Ventas HDV declara y garantiza que:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Ostenta la titularidad legal, representación mercantil (RIF / RTN) o autorización
                expresa y vigente del establecimiento turístico registrado.
              </li>
              <li>
                Autoriza de manera expresa, no exclusiva y gratuita a{" "}
                <strong>Hoteles de Venezuela LLC</strong> y a{" "}
                <strong>Webmasterpro Entertainment Corporation, C.A.</strong> para reproducir,
                optimizar y publicar sus fotografías, videos, logotipos, coordenadas GPS, tarifas
                referenciales y descripciones comerciales en <strong>hotelesdevenezuela.com</strong>,
                en sus aplicaciones multi-tenant y en canales promocionales oficiales de la marca.
              </li>
              <li>
                Al marcar la casilla obligatoria de aceptación en el pre-registro (
                <em>
                  &ldquo;Acepto los Términos y Condiciones de Hoteles de Venezuela y autorizo
                  expresamente la publicación y uso promocional de la información comercial, logotipo
                  y fotografías del establecimiento.&rdquo;
                </em>
                ), dicha aceptación queda asentada de forma inalterable junto con el{" "}
                <strong>Folio oficial</strong> (
                <code className="px-1.5 py-0.5 rounded bg-slate-100 text-[#0f172a] font-mono text-xs font-bold">
                  HDV-PR-AAAA-XXXX
                </code>
                , conservando intactos los folios históricos emitidos en 2026 y asignando el año en
                curso a partir de 2027), la <strong>fecha y hora exacta</strong>, la{" "}
                <strong>dirección IP</strong>, el{" "}
                <strong>User-Agent</strong> del navegador o dispositivo y la firma digital de
                validación en el Comprobante Oficial con Código QR, verificable públicamente en (
                <code className="px-1 py-0.5 rounded bg-slate-100 text-[#0f172a] font-mono text-xs font-bold whitespace-nowrap">
                  /verificar-registro/:folio
                </code>
                ), y en los registros inmutables de auditoría del sistema.
              </li>
            </ul>
          </section>

          {/* 4. Responsabilidad Exclusiva de los Establecimientos y Transacciones Directas */}
          <section className="hdv-legal-print-section p-5 sm:p-6 rounded-2xl border border-slate-200/80">
            <h2
              className="text-base sm:text-lg font-bold text-[#0f172a] mb-3 flex items-center gap-2.5"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1'
              }}
            >
              <span className="w-8 h-8 rounded-xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
                <CreditCard className="w-4 h-4 text-white" />
              </span>
              <span>4. Responsabilidad del Establecimiento, Tarifas y Pagos Directos</span>
            </h2>
            <p className="mb-2.5">
              Dado que las reservaciones y acuerdos de estadía se concretan directamente entre el
              viajero y la administración de cada alojamiento sin intermediación ni comisiones:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Veracidad y actualización de la oferta:</strong> cada establecimiento
                responde de forma exclusiva y directa por la veracidad, exactitud y actualización de
                su información comercial, tarifas vigentes, disponibilidad real de unidades,
                políticas de cancelación, horarios de check-in / check-out y servicios operativos
                declarados (tales como Planta Eléctrica 24/7, suministro continuo de agua,
                conectividad Starlink, estacionamiento, traslados y demás amenidades).
              </li>
              <li>
                <strong>Cumplimiento legal y operativo:</strong> cada establecimiento es único
                responsable de su cumplimiento mercantil, tributario, sanitario, laboral y turístico
                conforme a la legislación aplicable, así como de la calidad y seguridad del servicio
                prestado al huésped.
              </li>
              <li>
                <strong>Pagos directos al alojamiento:</strong> los pagos por concepto de hospedaje o
                servicios turísticos (Pago Móvil, transferencias bancarias a tasa oficial BCV, Zelle,
                Binance Pay, tarjetas o efectivo) son recibidos directamente en las cuentas oficiales
                de cada hotel, posada u operador.
              </li>
              <li>
                <strong>Reservas con menores de edad:</strong> en territorio venezolano, el huésped y
                el establecimiento deberán cumplir estrictamente con la normativa vigente (LOPNNA),
                presentando y verificando partidas de nacimiento o permisos de viaje correspondientes
                al momento del check-in.
              </li>
            </ul>
          </section>

          {/* 5. Sello de Verificación HDV, Arquitectura Tecnológica y Propiedad Intelectual */}
          <section className="hdv-legal-print-section p-5 sm:p-6 rounded-2xl border border-slate-200/80 bg-slate-50">
            <h2
              className="text-base sm:text-lg font-bold text-[#0f172a] mb-3 flex items-center gap-2.5"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1'
              }}
            >
              <span className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
                <ShieldCheck className="w-4 h-4 text-white" />
              </span>
              <span>5. Sello de Verificación HDV, Seguridad y Propiedad Intelectual</span>
            </h2>
            <p className="mb-2.5">
              El diseño, código fuente, arquitectura tecnológica multi-tenant, interfaces, marcas,
              logotipos y el <strong>Sello de Verificación e Inspección HDV</strong> son propiedad
              intelectual protegida de <strong>Hoteles de Venezuela LLC</strong> y{" "}
              <strong>Webmasterpro Entertainment Corporation, C.A.</strong>, según corresponda a
              cada componente y servicio digital.
            </p>
            <p>
              Queda estrictamente prohibida la reproducción total o parcial del directorio, el
              scraping automatizado de datos o contactos, la suplantación de identidad comercial y el
              uso no autorizado de nuestras insignias de verificación. Asimismo, las entidades
              operadoras se reservan la facultad de aplicar pausas preventivas de canales, candados
              de seguridad o suspensión temporal de publicación pública ante morosidad comercial o
              reportes fundados de riesgo de seguridad, preservando la trazabilidad histórica del
              registro.
            </p>
          </section>

          {/* 6. Protección de Datos y Contacto Oficial */}
          <section className="hdv-legal-print-section p-5 sm:p-6 rounded-2xl border border-slate-200/80">
            <h2
              className="text-base sm:text-lg font-bold text-[#0f172a] mb-3 flex items-center gap-2.5"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1'
              }}
            >
              <span className="w-8 h-8 rounded-xl bg-[#0e011f] text-white flex items-center justify-center shrink-0 print:hidden hdv-print-hide">
                <Lock className="w-4 h-4 text-white" />
              </span>
              <span>6. Protección de Datos, Verificación de Folios y Contacto Oficial</span>
            </h2>
            <p className="mb-2.5">
              El tratamiento de datos personales se rige por nuestra{" "}
              <Link href="/privacidad" className="text-[#00C8D4] font-bold hover:underline">
                Política de Privacidad Oficial
              </Link>
              . Para consultas legales, verificación de folios comerciales, ejercicio de derechos de
              privacidad o soporte a viajeros y propietarios, puede comunicarse con nuestro equipo a
              través de{" "}
              <a
                href={`mailto:${CORPORATE_EMAILS.contacto}`}
                className="font-bold text-[#0e011f] hover:text-[#FF0096] underline decoration-[#00C8D4]"
              >
                {CORPORATE_EMAILS.contacto}
              </a>
              ,{" "}
              <a
                href={`mailto:${CORPORATE_EMAILS.gerencia}`}
                className="font-bold text-[#0e011f] hover:text-[#FF0096] underline decoration-[#9B00CC]"
              >
                {CORPORATE_EMAILS.gerencia}
              </a>{" "}
              o{" "}
              <a
                href={`mailto:${CORPORATE_EMAILS.privacidad}`}
                className="font-bold text-[#0e011f] hover:text-[#FF0096] underline decoration-[#FF0096]"
              >
                {CORPORATE_EMAILS.privacidad}
              </a>{" "}
              (protección de datos), así como mediante nuestro{" "}
              <Link href="/soporte" className="text-[#FF0096] font-bold hover:underline">
                Centro de Soporte Técnico 24/7
              </Link>
              .
            </p>
            <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-[#00C8D4] print:hidden hdv-print-hide" />
                Portal oficial:{" "}
                <strong className="text-[#0f172a]">https://hotelesdevenezuela.com</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-[#9B00CC] print:hidden hdv-print-hide" />
                Operación y respaldo tecnológico en Venezuela:{" "}
                <strong className="text-[#0f172a]">
                  Webmasterpro Entertainment Corporation, C.A.
                </strong>
              </span>
            </p>
          </section>
        </div>

        {/* Tarjeta de Cierre Corporativa (Regla 4 AGENTS.md: Gradiente Magenta/Púrpura) */}
        <div
          className="mt-10 rounded-3xl p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl print:hidden hdv-print-hide"
          style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
        >
          <div className="space-y-1 text-center sm:text-left">
            <span className="text-[10px] font-black uppercase tracking-widest text-white/85 block">
              Atención Legal y Comercial Directa
            </span>
            <h3
              className="text-xl sm:text-2xl font-bold text-white"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontVariantNumeric: "lining-nums",
                fontFeatureSettings: '"lnum" 1'
              }}
            >
              ¿Deseas afiliar tu Hotel o Posada o necesitas asistencia?
            </h3>
            <p className="text-xs text-white/90">
              Nuestro Departamento de Ventas y Soporte está disponible para atenderte de inmediato.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            <Link
              href="/pre-registro"
              className="px-5 py-3 rounded-2xl bg-white text-[#FF0096] text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg hover:scale-105 transition-transform"
            >
              <CheckCircle2 className="w-4 h-4 text-[#FF0096]" />
              <span>Pre-Registro Oficial</span>
            </Link>
            <Link
              href="/soporte"
              className="px-5 py-3 rounded-2xl bg-[#0e011f] text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg hover:bg-[#1a0533] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#00C8D4]" />
              <span>Soporte 24/7</span>
            </Link>
          </div>
        </div>

        {/* Pie legal y copyright consistente 2026–2027 */}
        <footer className="hdv-legal-print-footer mt-8 pt-6 border-t border-slate-200 text-center space-y-1">
          <p className="text-xs text-slate-700 font-semibold">
            © {LEGAL_EFFECTIVE_PERIOD} Hoteles de Venezuela LLC y Webmasterpro Entertainment
            Corporation, C.A. Todos los derechos reservados.
          </p>
          <p className="text-xs text-slate-600 font-medium">
            Vigencia Oficial {LEGAL_EFFECTIVE_PERIOD} · https://hotelesdevenezuela.com/terminos
          </p>
        </footer>
      </article>
    </div>
  );
}
