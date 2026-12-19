import React, { useState } from "react";
import { Package, Plus, Percent, Layers, Clock, Users } from "lucide-react";
import { useBcvExchangeRate } from "@/hooks/useBcvExchangeRate";
import type { AgencyPackage } from "../../types/agencyTourOperator";

interface AgencyPackagingEngineProps {
  packages?: AgencyPackage[];
  onCreatePackage: (pkg: Partial<AgencyPackage>) => void;
}

export const AgencyPackagingEngine: React.FC<AgencyPackagingEngineProps> = ({
  packages = [],
  onCreatePackage
}) => {
  const { bcvRate, formatBs } = useBcvExchangeRate();
  const safePackages = packages || [];
  const [title, setTitle] = useState("");
  const [destination, setDestination] = useState("Archipiélago Los Roques");
  const [durationDays, setDurationDays] = useState(3);
  const [durationNights, setDurationNights] = useState(2);
  const [netCostUsd, setNetCostUsd] = useState<string>("500");
  const [markupPercentage, setMarkupPercentage] = useState<number>(25);
  const [minPassengers, setMinPassengers] = useState(2);
  const [inclusionsText, setInclusionsText] = useState(
    "Hospedaje VIP, Traslados en Lancha, Cavas de Hielo y Sombrilla"
  );

  // Calculadora en directo (USD + VES tasa BCV oficial en vivo)
  const net = parseFloat(netCostUsd) || 0;
  const markupAmount = net * (markupPercentage / 100);
  const calculatedPriceUsd = Math.round(net + markupAmount);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || net <= 0) return;

    onCreatePackage({
      title: title.trim(),
      destination: destination.trim(),
      duration_days: durationDays,
      duration_nights: durationNights,
      net_cost_usd: net,
      markup_percentage: markupPercentage,
      price_per_person_usd: calculatedPriceUsd,
      min_passengers: minPassengers,
      inclusions: inclusionsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    });

    setTitle("");
    setNetCostUsd("500");
  };

  return (
    <div className="rounded-3xl bg-white border border-slate-200/85 p-5 sm:p-6 shadow-xs text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#00C8D4] flex items-center justify-center shadow-sm shrink-0">
            <Package className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3
              className="text-lg font-bold text-[#0f172a]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Creador de Paquetes & Calculadora de Markup
            </h3>
            <p className="text-xs text-slate-500">
              Ensamblador dinámico de productos turísticos multiservicio · 0% comisiones HDV
            </p>
          </div>
        </div>
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-600 tabular-nums shrink-0">
          BCV: Bs.{" "}
          {bcvRate.toLocaleString("es-VE", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          })}{" "}
          / USD
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* FORMULARIO DE ENSAMBLADO (Col 6) */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 bg-slate-50/90 p-5 rounded-2xl border border-slate-200/90 space-y-4"
        >
          <h4 className="font-black text-[#0f172a] text-xs uppercase tracking-wider flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-[#00C8D4]" />
            <span>Ensamblar Nuevo Paquete</span>
          </h4>

          {/* Nombre y Destino */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Nombre Comercial del Paquete
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej: Escapada VIP Morrocoy 3D/2N"
                className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[#0f172a] text-xs font-semibold focus:outline-none focus:border-[#00C8D4]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Destino Principal
              </label>
              <input
                type="text"
                required
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Ej: Archipiélago Los Roques"
                className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[#0f172a] text-xs font-semibold focus:outline-none focus:border-[#00C8D4]"
              />
            </div>
          </div>

          {/* Días / Noches y Mínimo Pasajeros */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Días</label>
              <input
                type="number"
                min="1"
                value={durationDays}
                onChange={(e) => setDurationDays(parseInt(e.target.value) || 1)}
                className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-[#0f172a] text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Noches</label>
              <input
                type="number"
                min="0"
                value={durationNights}
                onChange={(e) => setDurationNights(parseInt(e.target.value) || 0)}
                className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-[#0f172a] text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Min. Pax</label>
              <input
                type="number"
                min="1"
                value={minPassengers}
                onChange={(e) => setMinPassengers(parseInt(e.target.value) || 1)}
                className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-[#0f172a] text-xs font-bold"
              />
            </div>
          </div>

          {/* CALCULADORA DE MARKUP (Moneda Dual USD / VES BCV) */}
          <div className="bg-white p-4 rounded-2xl border border-cyan-200/80 shadow-2xs space-y-3">
            <span className="text-xs font-black text-[#008f99] uppercase tracking-wider flex items-center gap-1.5">
              <Percent className="w-4 h-4 text-[#00C8D4]" />
              <span>Calculadora de Costos & Margen Propio (Markup)</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-600 font-bold mb-1">
                  Costo Neto Proveedores ($ USD)
                </label>
                <input
                  type="number"
                  step="1"
                  value={netCostUsd}
                  onChange={(e) => setNetCostUsd(e.target.value)}
                  placeholder="Ej: 500"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-[#0f172a] text-xs font-black focus:bg-white focus:outline-none focus:border-[#00C8D4]"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-600 font-bold mb-1">
                  Margen Agencia (Markup %)
                </label>
                <select
                  value={markupPercentage}
                  onChange={(e) => setMarkupPercentage(parseFloat(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-[#0f172a] text-xs font-bold focus:bg-white focus:outline-none focus:border-[#00C8D4]"
                >
                  <option value={15}>15% (Bajo)</option>
                  <option value={20}>20% (Estándar)</option>
                  <option value={25}>25% (Recomendado)</option>
                  <option value={30}>30% (Premium)</option>
                  <option value={35}>35% (Alta Temporada)</option>
                </select>
              </div>
            </div>

            {/* Resultado Tarifa Pública USD + VES */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="block text-[10px] text-slate-400 font-extrabold uppercase">
                  Precio Venta p/p:
                </span>
                <span className="text-xl font-black text-[#0f172a] tabular-nums">
                  ${calculatedPriceUsd.toLocaleString()} USD
                </span>
                <span className="block text-[11px] font-semibold text-slate-500 tabular-nums">
                  Bs. {formatBs(calculatedPriceUsd)} (BCV)
                </span>
              </div>
              <div className="text-right">
                <span className="block text-[10px] text-emerald-700 font-extrabold uppercase">
                  Ganancia Neta Agencia (0% HDV):
                </span>
                <span className="text-base font-black text-emerald-600 tabular-nums">
                  +${Math.round(markupAmount).toLocaleString()} USD
                </span>
              </div>
            </div>
          </div>

          {/* Inclusiones */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
              Inclusiones Principales (Separar por comas)
            </label>
            <input
              type="text"
              value={inclusionsText}
              onChange={(e) => setInclusionsText(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[#0f172a] text-xs font-medium focus:outline-none focus:border-[#00C8D4]"
            />
          </div>

          <button
            type="submit"
            disabled={!title.trim() || net <= 0}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white font-extrabold text-xs shadow-md disabled:opacity-45 transition-all uppercase tracking-wider cursor-pointer"
          >
            Guardar y Publicar Paquete
          </button>
        </form>

        {/* CATÁLOGO DE PAQUETES ACTIVOS (Col 6) */}
        <div className="lg:col-span-6 space-y-4">
          <h4 className="font-black text-[#0f172a] text-xs uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-[#FF0096]" />
            <span>Catálogo de Paquetes Activos ({safePackages.length})</span>
          </h4>

          {safePackages.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-200 p-8 text-center space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-[#00C8D4] flex items-center justify-center mx-auto shadow-xs">
                <Package className="w-5 h-5 text-white" />
              </div>
              <p className="text-sm font-extrabold text-[#0f172a]">
                Sin paquetes publicados todavía (0)
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                Usa el ensamblador de la izquierda para cargar tu primer paquete turístico en
                Supabase con cálculo automático de margen en USD y VES (BCV).
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
              {safePackages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-2.5 hover:border-[#00C8D4]/60 transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-mono text-[#008f99] font-extrabold uppercase">
                        {pkg.destination}
                      </span>
                      <h5 className="font-bold text-[#0f172a] text-sm leading-snug">
                        {pkg.title}
                      </h5>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="px-2.5 py-1 rounded-full bg-pink-50 border border-[#FF0096]/30 text-[#FF0096] font-black text-[11px] inline-block tabular-nums">
                        ${pkg.price_per_person_usd} p/p
                      </span>
                      <span className="block text-[10px] text-slate-500 font-semibold mt-0.5 tabular-nums">
                        Bs. {formatBs(pkg.price_per_person_usd)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 font-semibold">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#00C8D4]" />
                      {pkg.duration_days} Días / {pkg.duration_nights} Noches
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#9B00CC]" />
                      Mín. {pkg.min_passengers} pax
                    </span>
                    <span className="text-emerald-700 font-extrabold">
                      Markup: {pkg.markup_percentage}%
                    </span>
                  </div>

                  {Array.isArray(pkg.inclusions) && pkg.inclusions.length > 0 && (
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 text-[11px] text-slate-600">
                      <span className="block text-[10px] text-slate-400 font-extrabold uppercase mb-1">
                        Incluye:
                      </span>
                      <ul className="list-disc list-inside space-y-0.5">
                        {pkg.inclusions.map((inc, idx) => (
                          <li key={idx} className="truncate">
                            {inc}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
