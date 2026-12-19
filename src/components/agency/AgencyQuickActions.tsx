import React from "react";
import { Ticket, Compass, FileCheck, Wallet } from "lucide-react";

interface AgencyQuickActionsProps {
  onOpenNewQuoteModal: () => void;
  onNavigateItinerary: () => void;
  onEmitVoucher: () => void;
  onOpenPaySupplierModal: () => void;
}

export const AgencyQuickActions: React.FC<AgencyQuickActionsProps> = ({
  onOpenNewQuoteModal,
  onNavigateItinerary,
  onEmitVoucher,
  onOpenPaySupplierModal
}) => {
  return (
    <div className="rounded-2xl bg-white border border-slate-200/90 shadow-sm p-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {/* 1. Nueva Cotización / Reserva */}
        <button
          type="button"
          onClick={onOpenNewQuoteModal}
          className="flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white font-extrabold text-xs shadow-sm transition-all cursor-pointer"
        >
          <div className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
            <Ticket className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="truncate">Nueva Cotización</span>
        </button>

        {/* 2. Diseñar Itinerario */}
        <button
          type="button"
          onClick={onNavigateItinerary}
          className="flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-xl bg-[#00C8D4] hover:bg-[#00b5c0] text-white font-extrabold text-xs shadow-sm transition-all cursor-pointer"
        >
          <div className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
            <Compass className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="truncate">Diseñar Itinerario</span>
        </button>

        {/* 3. Emitir Voucher QR */}
        <button
          type="button"
          onClick={onEmitVoucher}
          className="flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-xl bg-slate-50 hover:bg-purple-50 border border-slate-200 hover:border-[#9B00CC]/40 text-[#0f172a] font-extrabold text-xs transition-all cursor-pointer"
        >
          <div className="w-6 h-6 rounded-lg bg-[#9B00CC] flex items-center justify-center shrink-0">
            <FileCheck className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="truncate">Emitir Voucher QR</span>
        </button>

        {/* 4. Registrar Pago a Proveedor */}
        <button
          type="button"
          onClick={onOpenPaySupplierModal}
          className="flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-[#0f172a] font-extrabold text-xs transition-all cursor-pointer"
        >
          <div className="w-6 h-6 rounded-lg bg-amber-500 flex items-center justify-center shrink-0">
            <Wallet className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="truncate">Pago Proveedor</span>
        </button>
      </div>
    </div>
  );
};
