import React from "react";
import { DollarSign, Compass, Ticket, AlertTriangle, TrendingUp, Clock } from "lucide-react";
import type { AgencyKpiSummary } from "../../types/agencyTourOperator";

interface AgencyKpiHeaderProps {
  kpis: AgencyKpiSummary;
}

export const AgencyKpiHeader: React.FC<AgencyKpiHeaderProps> = ({ kpis }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      {/* 1. Volumen de Ventas & Margen Neto Markup */}
      <div className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/85 p-5 shadow-xs hover:shadow-md hover:border-[#00C8D4]/50 transition-all text-left">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider">
            Ventas & Margen Neto
          </span>
          <div className="w-9 h-9 rounded-xl bg-[#00C8D4] flex items-center justify-center shadow-sm shrink-0">
            <DollarSign className="w-5 h-5 text-white" />
          </div>
        </div>

        <div className="flex flex-col">
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black text-[#0f172a] tracking-tight tabular-nums">
              ${kpis.monthlyGrossSalesUsd.toLocaleString()}
            </span>
            <span className="text-[11px] text-emerald-600 font-extrabold inline-flex items-center">
              <TrendingUp className="w-3.5 h-3.5 mr-0.5" /> Bruto
            </span>
          </div>
          <div className="text-xs font-semibold text-slate-500 mt-0.5 tabular-nums">
            Bs.{" "}
            {kpis.monthlyGrossSalesBs.toLocaleString("es-VE", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
        </div>

        <div className="mt-3.5 bg-emerald-50 border border-emerald-200/80 p-2.5 rounded-xl flex items-center justify-between text-xs">
          <span className="text-emerald-800 font-semibold">
            Margen ({kpis.averageMarkupPercentage}%):
          </span>
          <span className="text-emerald-700 font-black tabular-nums">
            +${kpis.monthlyNetMarginUsd.toLocaleString()} USD
          </span>
        </div>
      </div>

      {/* 2. Viajeros Activos en Ruta */}
      <div className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/85 p-5 shadow-xs hover:shadow-md hover:border-[#FF0096]/50 transition-all text-left">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider">
            Viajeros en Ruta
          </span>
          <div className="w-9 h-9 rounded-xl bg-[#FF0096] flex items-center justify-center shadow-sm shrink-0">
            <Compass className="w-5 h-5 text-white" />
          </div>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-black text-[#0f172a] tracking-tight tabular-nums">
            {kpis.activeTravelersInRoute}
          </span>
          <span className="text-xs text-slate-500 font-semibold">
            turistas registrados
          </span>
        </div>

        <div className="mt-4 bg-cyan-50/80 border border-cyan-200/80 p-2.5 rounded-xl flex items-center justify-between text-xs">
          <span className="text-slate-700 font-semibold inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-[#008f99]" />
            <span>Salidas 48h:</span>
          </span>
          <span className="text-[#0f172a] font-black tabular-nums">
            {kpis.departuresNext48h} pax
          </span>
        </div>
      </div>

      {/* 3. Embudo Comercial */}
      <div className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/85 p-5 shadow-xs hover:shadow-md hover:border-[#9B00CC]/50 transition-all text-left">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider">
            Embudo Comercial
          </span>
          <div className="w-9 h-9 rounded-xl bg-[#9B00CC] flex items-center justify-center shadow-sm shrink-0">
            <Ticket className="w-5 h-5 text-white" />
          </div>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-black text-[#0f172a] tracking-tight tabular-nums">
            {kpis.quotesCountConfirmed + kpis.quotesCountPaidFull}
          </span>
          <span className="text-xs text-slate-500 font-semibold">
            reservas cerradas
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="bg-amber-50 border border-amber-200/80 p-2 rounded-xl text-center">
            <span className="block text-[10px] text-amber-800 font-extrabold uppercase">
              Seña Pagada
            </span>
            <span className="text-base font-black text-[#0f172a] tabular-nums">
              {kpis.quotesCountConfirmed}
            </span>
          </div>
          <div className="bg-emerald-50 border border-emerald-200/80 p-2 rounded-xl text-center">
            <span className="block text-[10px] text-emerald-800 font-extrabold uppercase">
              Liquidadas
            </span>
            <span className="text-base font-black text-[#0f172a] tabular-nums">
              {kpis.quotesCountPaidFull}
            </span>
          </div>
        </div>
      </div>

      {/* 4. Cuentas por Pagar a Proveedores */}
      <div className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/85 p-5 shadow-xs hover:shadow-md hover:border-amber-400/60 transition-all text-left">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider">
            Por Pagar Proveedores
          </span>
          <div className="w-9 h-9 rounded-xl bg-amber-500 flex items-center justify-center shadow-sm shrink-0">
            <AlertTriangle className="w-5 h-5 text-white" />
          </div>
        </div>

        <div className="flex flex-col">
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-black text-amber-600 tracking-tight tabular-nums">
              ${kpis.pendingSupplierPayablesUsd.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500 font-bold">USD</span>
          </div>
          <div className="text-xs font-semibold text-slate-500 mt-0.5 tabular-nums">
            Bs.{" "}
            {kpis.pendingSupplierPayablesBs.toLocaleString("es-VE", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
        </div>

        <div
          className={`mt-3.5 p-2.5 rounded-xl border flex items-center justify-between text-xs ${
            kpis.urgentDeadlinesCount > 0
              ? "bg-rose-50 border-rose-200 text-rose-800"
              : "bg-slate-50 border-slate-200/80 text-slate-600"
          }`}
        >
          <span className="font-semibold">Vencimientos &lt; 72h:</span>
          <span
            className={`font-black px-2 py-0.5 rounded-lg text-[11px] tabular-nums ${
              kpis.urgentDeadlinesCount > 0
                ? "bg-rose-600 text-white"
                : "bg-slate-200 text-slate-700"
            }`}
          >
            {kpis.urgentDeadlinesCount} pagos
          </span>
        </div>
      </div>
    </div>
  );
};
