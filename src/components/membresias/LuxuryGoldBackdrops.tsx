import React from "react";

/**
 * Matiz 1 (Fluido): Ondas e hilos dorados finos de corte elegante sobre fondo carbón/obsidiana.
 * 100% SVG inline liviano (<3 KB), sin imágenes externas ni impacto en LCP/red.
 */
export const GoldSilkWavesBackdrop: React.FC<{ idPrefix?: string; className?: string }> = ({
  idPrefix = "hdv-silk",
  className = "",
}) => {
  const gradPrimary = `${idPrefix}-gold-primary`;
  const gradSoft = `${idPrefix}-gold-soft`;
  const gradSheen = `${idPrefix}-gold-sheen`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 overflow-hidden ${className}`}
    >
      {/* Brillo ambiental champán sumamente contenido en bordes */}
      <div
        className="absolute -top-32 left-1/4 w-[520px] h-[340px] rounded-full blur-3xl opacity-15"
        style={{
          background:
            "radial-gradient(circle, rgba(247,227,161,0.55) 0%, rgba(212,175,55,0.18) 45%, transparent 72%)",
        }}
      />
      <div
        className="absolute bottom-0 right-1/6 w-[460px] h-[280px] rounded-full blur-3xl opacity-12"
        style={{
          background:
            "radial-gradient(circle, rgba(212,175,55,0.45) 0%, rgba(155,0,204,0.16) 55%, transparent 75%)",
        }}
      />

      {/* Hilos y ondas doradas fluidas */}
      <svg
        viewBox="0 0 1440 760"
        fill="none"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full opacity-55"
      >
        <defs>
          <linearGradient id={gradPrimary} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#D4AF37" stopOpacity="0" />
            <stop offset="18%" stopColor="#F9E7A8" stopOpacity="0.58" />
            <stop offset="50%" stopColor="#D4AF37" stopOpacity="0.82" />
            <stop offset="82%" stopColor="#F5D98B" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#8C6214" stopOpacity="0" />
          </linearGradient>

          <linearGradient id={gradSoft} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8C6214" stopOpacity="0" />
            <stop offset="28%" stopColor="#D4AF37" stopOpacity="0.34" />
            <stop offset="65%" stopColor="#FCE9B0" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
          </linearGradient>

          <radialGradient id={gradSheen} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF4CC" stopOpacity="0.9" />
            <stop offset="55%" stopColor="#D4AF37" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Haz superior izquierdo fluido */}
        <path
          d="M-60 155 C 210 65, 420 265, 760 148 C 1035 52, 1245 182, 1500 96"
          stroke={`url(#${gradPrimary})`}
          strokeWidth="1.45"
        />
        <path
          d="M-60 174 C 225 90, 440 282, 775 166 C 1045 72, 1260 198, 1500 118"
          stroke={`url(#${gradSoft})`}
          strokeWidth="0.95"
        />
        <path
          d="M-60 192 C 240 112, 460 298, 790 184 C 1060 92, 1275 214, 1500 138"
          stroke={`url(#${gradSoft})`}
          strokeWidth="0.65"
          strokeOpacity="0.7"
        />

        {/* Haz inferior fluido envolvente */}
        <path
          d="M-80 615 C 260 495, 520 695, 860 558 C 1120 452, 1295 572, 1520 485"
          stroke={`url(#${gradPrimary})`}
          strokeWidth="1.35"
        />
        <path
          d="M-80 634 C 275 518, 535 712, 875 578 C 1135 475, 1310 590, 1520 508"
          stroke={`url(#${gradSoft})`}
          strokeWidth="0.85"
        />
        <path
          d="M-80 652 C 290 540, 550 728, 890 596 C 1150 496, 1325 608, 1520 530"
          stroke={`url(#${gradSoft})`}
          strokeWidth="0.6"
          strokeOpacity="0.65"
        />

        {/* Micro destellos puntuales sobre los hilos (muy sutiles y fuera del bloque de texto) */}
        <circle cx="212" cy="116" r="2.2" fill={`url(#${gradSheen})`} />
        <circle cx="1188" cy="134" r="2.5" fill={`url(#${gradSheen})`} />
        <circle cx="1084" cy="508" r="2.2" fill={`url(#${gradSheen})`} />
      </svg>
    </div>
  );
};

/**
 * Matiz 2 (Estructurado): Patrón geométrico/hexagonal sutil con curva dorada y destellos contenidos.
 * Ideal para tarjetas destacadas (HDV Pro / HDV Elite), bloque ROI, Club y Cupones y franjas focales.
 */
export const GoldHexArcBackdrop: React.FC<{
  idPrefix: string;
  variant?: "card" | "roi" | "banner";
  className?: string;
}> = ({ idPrefix, variant = "card", className = "" }) => {
  const hexPatternId = `${idPrefix}-hex-pattern`;
  const maskGradId = `${idPrefix}-mask-grad`;
  const maskId = `${idPrefix}-hex-mask`;
  const arcGradId = `${idPrefix}-arc-grad`;
  const sparkleGradId = `${idPrefix}-sparkle-grad`;

  const hexOpacity = variant === "banner" ? 0.2 : variant === "roi" ? 0.16 : 0.19;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 overflow-hidden rounded-[inherit] ${className}`}
    >
      <svg
        viewBox="0 0 600 420"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full"
      >
        <defs>
          {/* Teselación hexagonal geométrica fina */}
          <pattern
            id={hexPatternId}
            width="44"
            height="38.1"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M11 0 L33 0 L44 19.05 L33 38.1 L11 38.1 L0 19.05 Z"
              fill="none"
              stroke="#D4AF37"
              strokeWidth="0.65"
              strokeOpacity={hexOpacity}
            />
          </pattern>

          {/* Máscara radial/esquina para mantener el centro 100% limpio para texto y precios */}
          <radialGradient id={maskGradId} cx="86%" cy="16%" r="72%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
          <mask id={maskId}>
            <rect width="600" height="420" fill={`url(#${maskGradId})`} />
          </mask>

          {/* Curva metálica dorada */}
          <linearGradient id={arcGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#D4AF37" stopOpacity="0" />
            <stop offset="30%" stopColor="#FCE9B0" stopOpacity="0.65" />
            <stop offset="68%" stopColor="#D4AF37" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#8C6214" stopOpacity="0" />
          </linearGradient>

          <radialGradient id={sparkleGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF7DA" stopOpacity="1" />
            <stop offset="45%" stopColor="#D4AF37" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Malla hexagonal contenida hacia la esquina superior derecha */}
        <rect width="600" height="420" fill={`url(#${hexPatternId})`} mask={`url(#${maskId})`} />

        {/* Curva dorada arquitectónica doble */}
        <path
          d="M 290 -18 C 365 88, 475 138, 622 152"
          stroke={`url(#${arcGradId})`}
          strokeWidth="1.5"
        />
        <path
          d="M 332 -22 C 402 72, 498 118, 626 128"
          stroke={`url(#${arcGradId})`}
          strokeWidth="0.75"
          strokeOpacity="0.65"
        />

        {/* Destellos geométricos puntuales (estrella de 4 puntas contenida en esquina superior derecha) */}
        <g transform="translate(524 128)" opacity="0.85">
          <circle r="11" fill={`url(#${sparkleGradId})`} />
          <path
            d="M0 -7 L1.4 -1.4 L7 0 L1.4 1.4 L0 7 L-1.4 1.4 L-7 0 L-1.4 -1.4 Z"
            fill="#FFF3C4"
          />
        </g>

        <g transform="translate(424 72)" opacity="0.65">
          <circle r="7" fill={`url(#${sparkleGradId})`} />
          <path
            d="M0 -4.5 L0.9 -0.9 L4.5 0 L0.9 0.9 L0 4.5 L-0.9 0.9 L-4.5 0 L-0.9 -0.9 Z"
            fill="#F7E3A1"
          />
        </g>

        {variant === "banner" && (
          <g transform="translate(86 336)" opacity="0.6">
            <circle r="8" fill={`url(#${sparkleGradId})`} />
            <path
              d="M0 -5 L1 -1 L5 0 L1 1 L0 5 L-1 1 L-5 0 L-1 -1 Z"
              fill="#FFF3C4"
            />
          </g>
        )}
      </svg>
    </div>
  );
};
