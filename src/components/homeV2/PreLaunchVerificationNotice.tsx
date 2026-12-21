import React from "react";
import { ShieldCheck } from "lucide-react";

/**
 * Bloque discreto y elegante de Aviso de Pre-lanzamiento y Verificación Corporativa.
 * Se renderiza al cierre de la página principal (justo antes del Footer global),
 * conservando la paleta oficial dark glassmorphism (#0e011f / #1a0533, #00C8D4, #FF0096).
 */
export const PreLaunchVerificationNotice: React.FC = () => {
  return (
    <section
      aria-label="Aviso de Pre-lanzamiento y Verificación Corporativa"
      className="relative overflow-hidden py-10 sm:py-12 px-4 sm:px-6 bg-gradient-to-b from-[#1a0533] via-[#0e011f] to-[#0e011f] border-t border-white/10"
    >
      {/* Acentos ambientales sutiles */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 w-72 h-72 rounded-full opacity-15 blur-3xl"
        style={{ background: "radial-gradient(circle, #00C8D4 0%, transparent 70%)" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-1/4 w-72 h-72 rounded-full opacity-15 blur-3xl"
        style={{ background: "radial-gradient(circle, #FF0096 0%, transparent 70%)" }}
      />

      <div className="relative z-10 max-w-5xl mx-auto">
        <div className="rounded-3xl bg-white/[0.04] backdrop-blur-md border border-white/12 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.65)] px-5 sm:px-8 py-6 sm:py-7 text-left">
          <div className="flex items-start gap-3.5 sm:gap-4">
            <div className="w-10 h-10 rounded-xl bg-[#00C8D4] flex items-center justify-center shrink-0 shadow-md shadow-[#00C8D4]/25 mt-0.5">
              <ShieldCheck className="w-5 h-5 text-white stroke-[2.2]" />
            </div>

            <div className="space-y-2 min-w-0">
              <h2
                className="text-base sm:text-lg font-bold text-white tracking-tight leading-snug"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                Aviso de Pre-lanzamiento y Verificación Corporativa
              </h2>

              <p className="text-xs sm:text-[13px] text-slate-300 leading-relaxed font-sans font-medium">
                Hoteles de Venezuela se encuentra actualmente en fase de pre-lanzamiento y curaduría
                para la edición 2027. Únicamente los establecimientos identificados con el Sello de
                Anfitrión Verificado cuentan con membresía activa, perfil administrado y acuerdo
                directo vigente. Los demás alojamientos y operadores mostrados corresponden a fichas
                referenciales en proceso de invitación, evaluación o negociación comercial, pudiendo
                ser reclamadas, actualizadas o retiradas en cualquier momento a solicitud de su
                titular legal a través de nuestros canales oficiales.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
