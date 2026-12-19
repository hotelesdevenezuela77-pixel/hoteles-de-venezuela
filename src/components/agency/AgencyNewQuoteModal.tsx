import React, { useState } from "react";
import { createPortal } from "react-dom";
import { X, Ticket } from "lucide-react";
import { useBcvExchangeRate } from "@/hooks/useBcvExchangeRate";
import type { AgencyQuote, AgencyPackage } from "../../types/agencyTourOperator";

interface AgencyNewQuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  packages: AgencyPackage[];
  onCreateQuote: (quote: Partial<AgencyQuote>) => Promise<AgencyQuote>;
}

export const AgencyNewQuoteModal: React.FC<AgencyNewQuoteModalProps> = ({
  isOpen,
  onClose,
  packages,
  onCreateQuote
}) => {
  const { formatBs } = useBcvExchangeRate();
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [selectedPackageId, setSelectedPackageId] = useState<string>(packages[0]?.id || "");
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 3 * 24 * 3600000).toISOString().split("T")[0]
  );
  const [adultsCount, setAdultsCount] = useState(2);
  const [childrenCount, setChildrenCount] = useState(0);
  const [totalSaleUsd, setTotalSaleUsd] = useState("850");
  const [depositUsd, setDepositUsd] = useState("500");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || typeof document === "undefined") return null;

  const numericTotal = parseFloat(totalSaleUsd) || 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) return;

    setIsSubmitting(true);
    try {
      const selectedPkg = packages.find((p) => p.id === selectedPackageId);
      await onCreateQuote({
        client_name: clientName.trim(),
        client_email: clientEmail.trim(),
        client_phone: clientPhone.trim(),
        package_id: selectedPackageId || undefined,
        package_title: selectedPkg?.title || "Paquete a Medida",
        travel_start_date: startDate,
        travel_end_date: endDate,
        adults_count: adultsCount,
        children_count: childrenCount,
        total_sale_usd: parseFloat(totalSaleUsd) || 500,
        deposit_paid_usd: parseFloat(depositUsd) || 0
      });
      setClientName("");
      setClientEmail("");
      setClientPhone("");
      onClose();
    } catch (err) {
      console.error("Error al crear reserva:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-start sm:items-center justify-center p-4 pt-16 sm:pt-6 bg-[#0e011f]/70 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden rounded-3xl bg-white border border-slate-200 shadow-2xl my-auto text-left"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="shrink-0 flex items-center justify-between p-5 sm:p-6 text-white"
          style={{
            background: "linear-gradient(135deg, #00C8D4 0%, #6A35D8 58%, #9B00CC 100%)",
          }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 border border-white/25 flex items-center justify-center shrink-0">
              <Ticket className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3
                className="text-lg font-bold text-white leading-tight"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                Nueva Cotización / Reserva de Viaje
              </h3>
              <p className="text-xs text-white/85">
                Expediente directo 0% comisiones · Moneda dual USD / VES (BCV)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-white/85 hover:text-white hover:bg-white/15 cursor-pointer transition-colors"
            title="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 text-xs">
          <div>
            <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1">
              Nombre Titular de la Reserva *
            </label>
            <input
              type="text"
              required
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Ej: Dr. Carlos Silva / Familia Pérez"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-[#0f172a] text-xs font-semibold focus:bg-white focus:outline-none focus:border-[#00C8D4]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1">
                Teléfono WhatsApp *
              </label>
              <input
                type="text"
                required
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="+58 414 123 4567"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-[#0f172a] text-xs font-semibold focus:bg-white focus:outline-none focus:border-[#00C8D4]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1">
                Correo Electrónico
              </label>
              <input
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="cliente@email.com"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-[#0f172a] text-xs font-semibold focus:bg-white focus:outline-none focus:border-[#00C8D4]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1">
              Paquete Turístico Asociado
            </label>
            <select
              value={selectedPackageId}
              onChange={(e) => setSelectedPackageId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-[#0f172a] text-xs font-bold focus:bg-white focus:outline-none focus:border-[#00C8D4]"
            >
              <option value="">Paquete a Medida / Cotización Directa</option>
              {packages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} (${p.price_per_person_usd} p/p)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1">
                Salida
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-2.5 text-[#0f172a] text-xs font-semibold"
              />
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1">
                Retorno
              </label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-2.5 text-[#0f172a] text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1">
                Adultos
              </label>
              <input
                type="number"
                min={1}
                value={adultsCount}
                onChange={(e) => setAdultsCount(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-2.5 text-[#0f172a] text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1">
                Niños
              </label>
              <input
                type="number"
                min={0}
                value={childrenCount}
                onChange={(e) => setChildrenCount(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-2.5 text-[#0f172a] text-xs font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1">
                Monto Venta Total ($ USD)
              </label>
              <input
                type="number"
                required
                value={totalSaleUsd}
                onChange={(e) => setTotalSaleUsd(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-[#0f172a] text-xs font-black"
              />
              {numericTotal > 0 && (
                <span className="text-[10px] font-semibold text-slate-500 mt-1 block">
                  Ref. BCV: Bs. {formatBs(numericTotal)}
                </span>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1">
                Anticipo Pagado ($ USD)
              </label>
              <input
                type="number"
                value={depositUsd}
                onChange={(e) => setDepositUsd(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-emerald-700 text-xs font-black"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !clientName.trim()}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white font-extrabold text-xs shadow-md uppercase tracking-wider disabled:opacity-50 cursor-pointer transition-all"
            >
              {isSubmitting ? "Guardando..." : "Registrar Cotización / Reserva"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
