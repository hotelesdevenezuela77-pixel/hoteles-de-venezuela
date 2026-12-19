import React, { useState } from "react";
import { Wallet, AlertTriangle, CheckCircle2, FileText, Plus, ShieldCheck } from "lucide-react";
import { useBcvExchangeRate } from "@/hooks/useBcvExchangeRate";
import type {
  SupplierPayment,
  ExpeditionExpense,
  ExpenseCategory
} from "../../types/agencyTourOperator";

interface AgencySupplierSettlementProps {
  supplierPayments?: SupplierPayment[];
  expeditionExpenses?: ExpeditionExpense[];
  onPaySupplier: (paymentId: string, bankRef: string) => void;
  onAddExpeditionExpense?: (expense: Partial<ExpeditionExpense>) => void;
  onAddExpense?: (expense: Partial<ExpeditionExpense>) => void;
}

const CATEGORY_LABELS: { [key in ExpenseCategory]: string } = {
  combustible: "Combustible de vehículos / lanchas",
  propinas: "Propinas a tripulación / choferes",
  entradas_parques: "Tasas Inparques / Impuestos",
  snacks_hidratacion: "Hielo, Bebidas & Snacks",
  peajes: "Peajes & Estacionamientos",
  imprevistos: "Imprevistos de campo"
};

export const AgencySupplierSettlement: React.FC<AgencySupplierSettlementProps> = ({
  supplierPayments = [],
  expeditionExpenses = [],
  onPaySupplier,
  onAddExpeditionExpense,
  onAddExpense
}) => {
  const { formatBs } = useBcvExchangeRate();
  const [activeSubTab, setActiveSubTab] = useState<"liquidaciones" | "gastos_campo">(
    "liquidaciones"
  );

  // State modal pago inline
  const [selectedPayId, setSelectedPayId] = useState<string | null>(null);
  const [bankRefInput, setBankRefInput] = useState("");

  // State gasto campo
  const [description, setDescription] = useState("");
  const [expenseCategory, setExpenseCategory] = useState<ExpenseCategory>("combustible");
  const [amountUsd, setAmountUsd] = useState("");
  const [loggedBy, setLoggedBy] = useState("Coordinador de Ruta");

  const safePayments = supplierPayments || [];
  const safeExpenses = expeditionExpenses || [];

  const pendingPayments = safePayments.filter((sp) => sp.status === "pending");
  const paidPayments = safePayments.filter((sp) => sp.status === "paid");

  const totalPendingUsd = pendingPayments.reduce((acc, sp) => acc + (sp.amount_usd || 0), 0);
  const totalExpensesUsd = safeExpenses.reduce((acc, exp) => acc + (exp.amount_usd || 0), 0);

  const handleExecutePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPayId) return;

    onPaySupplier(
      selectedPayId,
      bankRefInput.trim() || `REF-${Math.floor(100000 + Math.random() * 900000)}`
    );
    setSelectedPayId(null);
    setBankRefInput("");
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(amountUsd);
    if (!description.trim() || isNaN(val) || val <= 0) return;

    const submitExpense = onAddExpeditionExpense || onAddExpense;
    if (submitExpense) {
      submitExpense({
        description: description.trim(),
        category: expenseCategory,
        amount_usd: val,
        logged_by: loggedBy.trim()
      });
    }

    setDescription("");
    setAmountUsd("");
  };

  return (
    <div className="rounded-3xl bg-white border border-slate-200/85 p-5 sm:p-6 shadow-xs text-left">
      {/* Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between border-b border-slate-100 pb-4 mb-6 gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center shadow-sm shrink-0">
            <Wallet className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3
              className="text-lg font-bold text-[#0f172a]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Liquidaciones B2B & Libro de Gastos Operativos
            </h3>
            <p className="text-xs text-slate-500">
              Control de pagos a posadas, transportistas, lancheros y gastos de campo (USD / VES BCV)
            </p>
          </div>
        </div>

        {/* SubTab switcher */}
        <div className="flex flex-wrap bg-slate-100 p-1 rounded-2xl border border-slate-200 gap-1">
          <button
            type="button"
            onClick={() => setActiveSubTab("liquidaciones")}
            className={`px-3.5 py-2 rounded-xl text-[11px] font-extrabold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === "liquidaciones"
                ? "bg-amber-500 text-white shadow-sm"
                : "text-slate-600 hover:text-[#0f172a]"
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Liquidaciones (${totalPendingUsd.toLocaleString()} pend.)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("gastos_campo")}
            className={`px-3.5 py-2 rounded-xl text-[11px] font-extrabold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === "gastos_campo"
                ? "bg-[#FF0096] text-white shadow-sm"
                : "text-slate-600 hover:text-[#0f172a]"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Gastos de Expedición (${totalExpensesUsd.toLocaleString()})</span>
          </button>
        </div>
      </div>

      {/* SUBTAB 1: LIQUIDACIONES B2B */}
      {activeSubTab === "liquidaciones" && (
        <div className="space-y-6">
          {/* Modal Pago Rápido Inline */}
          {selectedPayId && (
            <form
              onSubmit={handleExecutePayment}
              className="bg-amber-50 border border-amber-300 p-4 rounded-2xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-black text-[#0f172a] text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-amber-600" />
                  <span>Confirmar Liquidación a Proveedor</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setSelectedPayId(null)}
                  className="text-xs font-bold text-slate-500 hover:text-[#0f172a] cursor-pointer"
                >
                  Cancelar
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Número de Referencia Bancaria / Transferencia
                  </label>
                  <input
                    type="text"
                    required
                    value={bankRefInput}
                    onChange={(e) => setBankRefInput(e.target.value)}
                    placeholder="Ej: REF-984120031"
                    className="w-full bg-white border border-amber-300 rounded-xl py-2 px-3 text-[#0f172a] text-xs font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs shadow-sm transition-all uppercase cursor-pointer"
                  >
                    Registrar Pago y Liquidar
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Listado de Pagos Pendientes */}
          <div className="space-y-3">
            <h4 className="font-black text-[#0f172a] text-xs uppercase tracking-wider">
              Cuentas por Pagar a Proveedores ({pendingPayments.length} pendientes)
            </h4>

            {pendingPayments.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-200 p-8 text-center space-y-1.5">
                <p className="text-xs font-extrabold text-[#0f172a]">
                  Sin liquidaciones pendientes por pagar (0)
                </p>
                <p className="text-[11px] text-slate-500">
                  Cuando registres compromisos con proveedores de hospedaje, transporte o lanchas,
                  aparecerán aquí con sus fechas límite y equivalente BCV.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pendingPayments.map((sp) => {
                  const deadlineMs = new Date(sp.payment_deadline).getTime();
                  const isUrgent = deadlineMs <= Date.now() + 72 * 3600000;

                  return (
                    <div
                      key={sp.id}
                      className={`p-4 rounded-2xl border transition-all ${
                        isUrgent
                          ? "bg-rose-50/80 border-rose-300"
                          : "bg-slate-50/80 border-slate-200/90"
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2 gap-2">
                        <div>
                          <span className="text-[10px] font-black uppercase text-amber-700">
                            {sp.service_category.replace("_", " ")}
                          </span>
                          <h5 className="font-bold text-[#0f172a] text-sm">{sp.provider_name}</h5>
                          <p className="text-[11px] text-slate-500">Reserva #{sp.quote_number}</p>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-lg font-black text-amber-600 tabular-nums block">
                            ${sp.amount_usd} USD
                          </span>
                          <span className="text-[10px] font-semibold text-slate-500 tabular-nums">
                            Bs. {formatBs(sp.amount_usd)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2.5 border-t border-slate-200/80 text-xs">
                        <span
                          className={
                            isUrgent
                              ? "text-rose-700 font-extrabold"
                              : "text-slate-500 font-semibold"
                          }
                        >
                          Vence: {sp.payment_deadline}
                        </span>

                        <button
                          type="button"
                          onClick={() => setSelectedPayId(sp.id)}
                          className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] transition-all cursor-pointer"
                        >
                          Liquidar Pago
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Historial de Pagos Realizados */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <h4 className="font-black text-slate-500 text-xs uppercase tracking-wider">
              Historial de Pagos Liquidados ({paidPayments.length})
            </h4>

            {paidPayments.length === 0 ? (
              <p className="text-xs text-slate-400">
                Aún no hay liquidaciones completadas en el historial.
              </p>
            ) : (
              <div className="space-y-2">
                {paidPayments.map((sp) => (
                  <div
                    key={sp.id}
                    className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <span className="font-bold text-[#0f172a]">{sp.provider_name}</span>
                        <span className="text-[10px] text-slate-500 block font-mono">
                          Ref: {sp.bank_reference}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="font-black text-emerald-700 tabular-nums block">
                        ${sp.amount_usd} USD
                      </span>
                      <span className="text-[10px] text-slate-500 tabular-nums">
                        Bs. {formatBs(sp.amount_usd)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 2: GASTOS DE EXPEDICIÓN */}
      {activeSubTab === "gastos_campo" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddExpense}
            className="lg:col-span-6 bg-slate-50/90 p-5 rounded-2xl border border-slate-200/90 space-y-4"
          >
            <h4 className="font-black text-[#0f172a] text-xs uppercase tracking-wider flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#FF0096]" />
              <span>Registrar Gasto Logístico de Campo</span>
            </h4>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Categoría del Gasto
              </label>
              <select
                value={expenseCategory}
                onChange={(e) => setExpenseCategory(e.target.value as ExpenseCategory)}
                className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[#0f172a] text-xs font-bold focus:outline-none focus:border-[#FF0096]"
              >
                {Object.entries(CATEGORY_LABELS).map(([catKey, catVal]) => (
                  <option key={catKey} value={catKey}>
                    {catVal}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Descripción del Egreso
              </label>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ej: Carga de 40L combustible lancha"
                className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[#0f172a] text-xs font-semibold focus:outline-none focus:border-[#FF0096]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                  Monto USD ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={amountUsd}
                  onChange={(e) => setAmountUsd(e.target.value)}
                  placeholder="Ej: 40.00"
                  className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[#0f172a] text-xs font-black focus:outline-none focus:border-[#FF0096]"
                />
                {parseFloat(amountUsd) > 0 && (
                  <span className="text-[10px] text-slate-500 font-semibold mt-1 block tabular-nums">
                    Bs. {formatBs(parseFloat(amountUsd))} (BCV)
                  </span>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                  Responsable de Campo
                </label>
                <input
                  type="text"
                  value={loggedBy}
                  onChange={(e) => setLoggedBy(e.target.value)}
                  placeholder="Ej: Guía de Ruta"
                  className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[#0f172a] text-xs font-semibold focus:outline-none focus:border-[#FF0096]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!description.trim() || !amountUsd}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white font-extrabold text-xs shadow-md disabled:opacity-45 transition-all uppercase tracking-wider cursor-pointer"
            >
              Asentar Gasto de Campo
            </button>
          </form>

          <div className="lg:col-span-6 space-y-4">
            <h4 className="font-black text-[#0f172a] text-xs uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#FF0096]" />
              <span>Historial de Egresos de Expedición ({safeExpenses.length})</span>
            </h4>

            {safeExpenses.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-200 p-8 text-center">
                <p className="text-xs font-extrabold text-[#0f172a]">
                  Sin gastos logísticos registrados (0)
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Registra combustible, peajes, tasas de parques o viáticos de campo desde el
                  formulario.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {safeExpenses.map((exp) => (
                  <div
                    key={exp.id}
                    className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/90 text-xs flex items-center justify-between gap-3 hover:border-[#FF0096]/40 transition-all"
                  >
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 block">
                        {CATEGORY_LABELS[exp.category]}
                      </span>
                      <p className="font-bold text-[#0f172a] leading-snug">{exp.description}</p>
                      <span className="text-[10px] text-slate-500">Por: {exp.logged_by}</span>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-sm font-black text-rose-600 tabular-nums block">
                        -${exp.amount_usd} USD
                      </span>
                      <span className="text-[10px] text-slate-500 tabular-nums">
                        Bs. {formatBs(exp.amount_usd)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
