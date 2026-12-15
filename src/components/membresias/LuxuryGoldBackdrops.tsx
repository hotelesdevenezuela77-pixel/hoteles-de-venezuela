import React from "react";

export const GOLD_METALLIC_GRADIENT =
  "linear-gradient(135deg, #7C5812 0%, #D4AF37 32%, #FFF3B0 50%, #C59B27 72%, #8A6216 100%)";

export const GOLD_METALLIC_HORIZONTAL =
  "linear-gradient(90deg, #7C5812 0%, #D4AF37 30%, #FFF3B0 50%, #C59B27 72%, #8A6216 100%)";

export const GOLD_HAIRLINE_DIVIDER =
  "linear-gradient(90deg, transparent 0%, rgba(124,88,18,0.45) 16%, rgba(212,175,55,0.75) 36%, rgba(255,243,176,0.95) 50%, rgba(197,155,39,0.75) 66%, rgba(138,98,22,0.45) 84%, transparent 100%)";

/**
 * Fondo principal de ondas e hilos dorados finos y fluidos sobre negro carbón profundo (#08070B).
 * 100% SVG/CSS liviano, sin figuras geométricas (sin hexágonos, rombos ni cuadrículas),
 * sin imágenes externas y optimizado para Microsoft Edge y todos los navegadores.
 */
export const GoldSilkWavesBackdrop: React.FC<{ idPrefix?: string; className?: string }> = ({
  idPrefix = "hdv-silk",
  className = "",
}) => {
  const gradMain = `${idPrefix}-gold-main`;
  const gradMid = `${idPrefix}-gold-mid`;
  const gradSoft = `${idPrefix}-gold-soft`;
  const gradGlow = `${idPrefix}-gold-glow`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 overflow-hidden ${className}`}
    >
      {/* Resplandor dorado suave contenido detrás del Hero */}
      <div
        className="absolute -top-28 left-1/2 -translate-x-1/2 w-[680px] h-[340px] rounded-full blur-3xl opacity-22"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(255,243,176,0.34) 0%, rgba(212,175,55,0.16) 44%, transparent 74%)",
        }}
      />
      <div
        className="absolute bottom-6 right-1/5 w-[440px] h-[260px] rounded-full blur-3xl opacity-16"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(212,175,55,0.28) 0%, rgba(124,88,18,0.12) 52%, transparent 76%)",
        }}
      />

      {/* Ondas e hilos dorados metálicos fluidos */}
      <svg
        viewBox="0 0 1440 760"
        fill="none"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full opacity-55"
      >
        <defs>
          <linearGradient id={gradMain} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7C5812" stopOpacity="0" />
            <stop offset="22%" stopColor="#D4AF37" stopOpacity="0.62" />
            <stop offset="50%" stopColor="#FFF3B0" stopOpacity="0.92" />
            <stop offset="76%" stopColor="#C59B27" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#8A6216" stopOpacity="0" />
          </linearGradient>

          <linearGradient id={gradMid} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7C5812" stopOpacity="0" />
            <stop offset="30%" stopColor="#D4AF37" stopOpacity="0.4" />
            <stop offset="55%" stopColor="#FFF3B0" stopOpacity="0.56" />
            <stop offset="80%" stopColor="#C59B27" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#8A6216" stopOpacity="0" />
          </linearGradient>

          <linearGradient id={gradSoft} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7C5812" stopOpacity="0" />
            <stop offset="48%" stopColor="#D4AF37" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#8A6216" stopOpacity="0" />
          </linearGradient>

          <radialGradient id={gradGlow} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF3B0" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#D4AF37" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#7C5812" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Haz fluido superior */}
        <path
          d="M-80 148 C 210 48, 460 258, 780 132 C 1060 22, 1260 176, 1520 82"
          stroke={`url(#${gradMain})`}
          strokeWidth="1.5"
        />
        <path
          d="M-80 166 C 228 72, 476 274, 796 150 C 1074 42, 1274 192, 1520 104"
          stroke={`url(#${gradMid})`}
          strokeWidth="0.95"
        />
        <path
          d="M-80 184 C 244 96, 494 290, 814 168 C 1090 62, 1288 208, 1520 124"
          stroke={`url(#${gradSoft})`}
          strokeWidth="0.65"
        />

        {/* Haz fluido envolvente inferior */}
        <path
          d="M-80 610 C 260 486, 540 692, 875 552 C 1130 446, 1300 568, 1520 476"
          stroke={`url(#${gradMain})`}
          strokeWidth="1.4"
        />
        <path
          d="M-80 628 C 276 508, 556 710, 892 572 C 1146 468, 1316 586, 1520 498"
          stroke={`url(#${gradMid})`}
          strokeWidth="0.85"
        />
        <path
          d="M-80 646 C 292 530, 572 726, 908 590 C 1162 490, 1332 604, 1520 518"
          stroke={`url(#${gradSoft})`}
          strokeWidth="0.6"
        />

        {/* Puntos de luz circular suave a lo largo de los hilos (sin figuras geométricas) */}
        <circle cx="242" cy="112" r="2.6" fill={`url(#${gradGlow})`} />
        <circle cx="1162" cy="114" r="2.8" fill={`url(#${gradGlow})`} />
        <circle cx="1078" cy="500" r="2.4" fill={`url(#${gradGlow})`} />
      </svg>
    </div>
  );
};

/**
 * Resplandor dorado suave + hilos curvos fluidos para tarjetas y bloques focales.
 * Cero hexágonos, cero rombos, cero cuadrículas y cero líneas cruzadas.
 */
export const GoldCardSilkGlowBackdrop: React.FC<{
  idPrefix: string;
  intensity?: "subtle" | "featured" | "banner";
  className?: string;
}> = ({ idPrefix, intensity = "featured", className = "" }) => {
  const ribbonGradId = `${idPrefix}-ribbon-grad`;
  const softRibbonGradId = `${idPrefix}-soft-ribbon-grad`;
  const orbGradId = `${idPrefix}-orb-grad`;

  const waveOpacity = intensity === "banner" ? 0.52 : intensity === "featured" ? 0.42 : 0.28;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 overflow-hidden rounded-[inherit] ${className}`}
    >
      {/* Resplandor dorado ambiental en esquina superior */}
      <div
        className="absolute -top-20 -right-16 w-64 h-64 rounded-full blur-3xl"
        style={{
          opacity: intensity === "banner" ? 0.24 : intensity === "featured" ? 0.18 : 0.12,
          background:
            "radial-gradient(circle, rgba(255,243,176,0.5) 0%, rgba(212,175,55,0.22) 45%, transparent 72%)",
        }}
      />

      {/* Hilos curvos dorados suaves (sin geometría ni patrones) */}
      <svg
        viewBox="0 0 600 420"
        fill="none"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
        style={{ opacity: waveOpacity }}
      >
        <defs>
          <linearGradient id={ribbonGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7C5812" stopOpacity="0" />
            <stop offset="28%" stopColor="#D4AF37" stopOpacity="0.65" />
            <stop offset="52%" stopColor="#FFF3B0" stopOpacity="0.95" />
            <stop offset="76%" stopColor="#C59B27" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#8A6216" stopOpacity="0" />
          </linearGradient>

          <linearGradient id={softRibbonGradId} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7C5812" stopOpacity="0" />
            <stop offset="45%" stopColor="#D4AF37" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#8A6216" stopOpacity="0" />
          </linearGradient>

          <radialGradient id={orbGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF3B0" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#D4AF37" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#7C5812" stopOpacity="0" />
          </radialGradient>
        </defs>

        <path
          d="M 245 -14 C 340 82, 468 122, 622 138"
          stroke={`url(#${ribbonGradId})`}
          strokeWidth="1.45"
        />
        <path
          d="M 288 -18 C 378 68, 492 104, 626 116"
          stroke={`url(#${softRibbonGradId})`}
          strokeWidth="0.85"
        />
        <path
          d="M -24 358 C 145 306, 285 388, 472 330"
          stroke={`url(#${softRibbonGradId})`}
          strokeWidth="0.8"
        />

        {/* Punto de luz circular suave sobre la curva */}
        <circle cx="496" cy="116" r="5" fill={`url(#${orbGradId})`} />
        <circle cx="496" cy="116" r="1.6" fill="#FFF3B0" />
      </svg>
    </div>
  );
};
