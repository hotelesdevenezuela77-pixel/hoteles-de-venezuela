import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Calendar,
  FileCheck,
  Globe,
  ListFilter,
  MessageSquare,
  Sparkles,
  TrendingUp,
} from "lucide-react";

export interface OwnerRadarAxisMetric {
  id: string;
  label: string;
  shortLabel: string;
  score: number; // 0..100 real computed score
  detail: string;
  targetTab: string;
  actionLabel: string;
  accentColor: string;
}

interface OwnerPerformanceRadarProps {
  establishmentKey: string | number;
  establishmentName: string;
  metrics: OwnerRadarAxisMetric[];
  onNavigateTab: (tabId: string) => void;
}

const ICON_BY_AXIS: Record<string, React.ComponentType<{ className?: string }>> = {
  visibilidad: TrendingUp,
  leads: MessageSquare,
  inventario: ListFilter,
  agenda: Calendar,
  web_cms: Globe,
  contenido: FileCheck,
};

export function OwnerPerformanceRadar({
  establishmentKey,
  establishmentName,
  metrics,
  onNavigateTab,
}: OwnerPerformanceRadarProps) {
  const [animProgress, setAnimProgress] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Expansión suave del polígono desde el centro hacia los valores reales al entrar o cambiar establecimiento
  useEffect(() => {
    let rafId = 0;
    const durationMs = 820;
    const startTime = performance.now();
    setAnimProgress(0);

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimProgress(eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [establishmentKey, metrics.map((m) => m.score).join(",")]);

  const count = metrics.length || 6;
  const cx = 230;
  const cy = 195;
  const maxRadius = 108;
  const levels = [25, 50, 75, 100];

  const getPoint = (index: number, valuePercent: number, clamp = true) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const normalized = clamp ? Math.max(0, Math.min(100, valuePercent)) : Math.max(0, valuePercent);
    const r = (normalized / 100) * maxRadius;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      angle,
    };
  };

  const polygonPoints = useMemo(() => {
    return metrics
      .map((m, idx) => {
        // Mínimo visual sutil de 6% cuando score=0 para que el polígono se perciba desde el centro sin falsificar el dato 0%
        const visualRadius = m.score > 0 ? m.score * animProgress : 4 * animProgress;
        const p = getPoint(idx, visualRadius);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(" ");
  }, [metrics, animProgress]);

  const averageScore = useMemo(() => {
    if (metrics.length === 0) return 0;
    return Math.round(metrics.reduce((acc, m) => acc + m.score, 0) / metrics.length);
  }, [metrics]);

  const activeAxis = hoveredIndex !== null ? metrics[hoveredIndex] : null;

  return (
    <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-[0_14px_38px_-16px_rgba(15,23,42,0.08)] flex flex-col justify-between text-left h-full">
      {/* Encabezado del Radar */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-sm"
            style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
          >
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-[#00C8D4] block">
              Radar de Rendimiento del Propietario
            </span>
            <h3 className="text-base sm:text-lg font-bold text-slate-500 leading-tight mt-0.5">
              Estado Operativo · {establishmentName}
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Pasa el cursor sobre cualquier eje para inspeccionar su puntaje real y acceder al módulo.
            </p>
          </div>
        </div>

        <div
          className="flex items-center gap-2.5 px-4 py-2 rounded-2xl text-white shrink-0 self-start shadow-sm"
          style={{
            background:
              averageScore >= 70
                ? "linear-gradient(135deg, #00C8D4 0%, #0EA5E9 100%)"
                : averageScore >= 40
                  ? "linear-gradient(135deg, #9B00CC 0%, #6D28D9 100%)"
                  : "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)",
          }}
        >
          <span className="text-[10px] font-black uppercase tracking-wider text-white/90">
            Índice Global
          </span>
          <span className="text-lg font-black tabular-nums leading-none text-white">
            {Math.round(averageScore * animProgress)}%
          </span>
        </div>
      </div>

      {/* Cuerpo: SVG Radar + Panel lateral interactivo de ejes */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-center pt-4 flex-1">
        <div className="xl:col-span-7 flex items-center justify-center">
          <svg
            viewBox="0 0 460 390"
            className="w-full max-w-[440px] h-auto select-none overflow-visible"
            role="img"
            aria-label={`Radar de rendimiento de ${establishmentName}`}
          >
            <defs>
              <linearGradient id="hdvOwnerRadarFill" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#00C8D4" stopOpacity="0.42" />
                <stop offset="52%" stopColor="#9B00CC" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#FF0096" stopOpacity="0.42" />
              </linearGradient>
              <linearGradient id="hdvOwnerRadarStroke" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#00C8D4" />
                <stop offset="50%" stopColor="#9B00CC" />
                <stop offset="100%" stopColor="#FF0096" />
              </linearGradient>
              <filter id="hdvRadarSoftGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Anillos concéntricos tipo telaraña */}
            {levels.map((lvl) => {
              const ringPts = Array.from({ length: count })
                .map((_, idx) => {
                  const p = getPoint(idx, lvl);
                  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                })
                .join(" ");
              return (
                <polygon
                  key={lvl}
                  points={ringPts}
                  fill={lvl === 100 ? "#F8FAFC" : "none"}
                  stroke="#E2E8F0"
                  strokeWidth={lvl === 100 ? "1.4" : "1"}
                  strokeDasharray={lvl === 100 ? undefined : "3 3"}
                />
              );
            })}

            {/* Etiquetas discretas de escala */}
            {[50, 100].map((lvl) => (
              <text
                key={`scale-${lvl}`}
                x={cx + 8}
                y={cy - (lvl / 100) * maxRadius + 11}
                className="fill-slate-400 text-[9px] font-bold tabular-nums"
              >
                {lvl}%
              </text>
            ))}

            {/* Radios por eje */}
            {metrics.map((m, idx) => {
              const end = getPoint(idx, 100);
              const isHovered = hoveredIndex === idx;
              return (
                <line
                  key={`axis-${m.id}`}
                  x1={cx}
                  y1={cy}
                  x2={end.x}
                  y2={end.y}
                  stroke={isHovered ? m.accentColor : "#CBD5E1"}
                  strokeWidth={isHovered ? "2" : "1"}
                  strokeOpacity={isHovered ? 0.95 : 0.7}
                />
              );
            })}

            {/* Polígono animado de rendimiento real */}
            <polygon
              points={polygonPoints}
              fill="url(#hdvOwnerRadarFill)"
              stroke="url(#hdvOwnerRadarStroke)"
              strokeWidth="2.5"
              strokeLinejoin="round"
              filter="url(#hdvRadarSoftGlow)"
            />

            {/* Puntos interactivos y etiquetas por eje */}
            {metrics.map((m, idx) => {
              const visualVal = m.score > 0 ? m.score * animProgress : 4 * animProgress;
              const pt = getPoint(idx, visualVal);
              const outerPt = getPoint(idx, 100);
              const sinA = Math.sin(outerPt.angle);
              const cosA = Math.cos(outerPt.angle);
              const isTop = sinA < -0.9;
              const isBottom = sinA > 0.9;

              // Posicionamiento exterior sin recorte (fuera del anillo del 100% y de los nodos)
              const labelX = isTop || isBottom ? cx : cx + (maxRadius + 24) * cosA;
              const labelY = isTop
                ? outerPt.y - 34
                : isBottom
                  ? outerPt.y + 24
                  : cy + (maxRadius + 20) * sinA - 5;
              const scoreY = isTop
                ? outerPt.y - 19
                : isBottom
                  ? outerPt.y + 39
                  : labelY + 14;

              const isHovered = hoveredIndex === idx;
              const textAnchor = isTop || isBottom ? "middle" : cosA > 0 ? "start" : "end";

              return (
                <g
                  key={`node-${m.id}`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onClick={() => onNavigateTab(m.targetTab)}
                >
                  {/* Área táctil amplia para hover cómodo */}
                  <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />

                  {isHovered && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="10"
                      fill={m.accentColor}
                      fillOpacity="0.2"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHovered ? "6" : "4.5"}
                    fill="#FFFFFF"
                    stroke={m.accentColor}
                    strokeWidth="2.5"
                  />

                  <text
                    x={labelX}
                    y={labelY}
                    textAnchor={textAnchor}
                    dominantBaseline="middle"
                    className={`text-[11px] font-extrabold transition-colors ${
                      isHovered ? "fill-slate-500" : "fill-slate-400"
                    }`}
                  >
                    {m.shortLabel}
                  </text>
                  <text
                    x={labelX}
                    y={scoreY}
                    textAnchor={textAnchor}
                    dominantBaseline="middle"
                    className="text-[10.5px] font-black tabular-nums"
                    fill={m.accentColor}
                  >
                    {m.score}%
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Detalle interactivo de ejes en el lado derecho */}
        <div className="xl:col-span-5 space-y-2">
          {metrics.map((m, idx) => {
            const isHovered = hoveredIndex === idx;
            const AxisIcon = ICON_BY_AXIS[m.id] || Sparkles;
            return (
              <button
                key={m.id}
                type="button"
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                onClick={() => onNavigateTab(m.targetTab)}
                className={`w-full p-2.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                  isHovered
                    ? "bg-slate-50 border-[#00C8D4] shadow-sm translate-x-0.5"
                    : "bg-white border-slate-100 hover:border-slate-200"
                }`}
              >
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
                  style={{ backgroundColor: m.accentColor }}
                >
                  <AxisIcon className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-500 leading-tight">
                      {m.label}
                    </span>
                    <span
                      className="text-xs font-black tabular-nums shrink-0"
                      style={{ color: m.accentColor }}
                    >
                      {m.score}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1.5">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${Math.round(m.score * animProgress)}%`,
                        backgroundColor: m.accentColor,
                      }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 font-medium mt-1 leading-snug">
                    {m.detail}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Pie contextual dinámico al hacer hover */}
      <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        {activeAxis ? (
          <>
            <span className="text-slate-400 font-semibold">
              <strong style={{ color: activeAxis.accentColor }}>{activeAxis.label}:</strong>{" "}
              {activeAxis.detail} (<span className="font-black tabular-nums">{activeAxis.score}%</span>)
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab(activeAxis.targetTab)}
              style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black text-white hover:brightness-110 transition-all shadow-xs cursor-pointer shrink-0"
            >
              <span>{activeAxis.actionLabel}</span>
              <ArrowRight className="w-3.5 h-3.5 text-white" />
            </button>
          </>
        ) : (
          <>
            <span className="text-slate-500 font-medium">
              Métricas calculadas en tiempo real con los datos reales de tu negocio (0% comisiones).
            </span>
            <span className="text-[11px] font-bold text-[#00C8D4] shrink-0">
              Haz clic en un eje para gestionarlo
            </span>
          </>
        )}
      </div>
    </div>
  );
}
