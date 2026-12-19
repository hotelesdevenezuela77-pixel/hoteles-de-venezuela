import React, { useEffect, useState } from "react";
import { Users, Plus, FileText, Download } from "lucide-react";
import type { AgencyPassenger, AgencyQuote } from "../../types/agencyTourOperator";

interface AgencyPassengerManifestProps {
  quotes?: AgencyQuote[];
  passengers?: AgencyPassenger[];
  onAddPassenger: (passenger: Partial<AgencyPassenger>) => void;
}

export const AgencyPassengerManifest: React.FC<AgencyPassengerManifestProps> = ({
  quotes = [],
  passengers = [],
  onAddPassenger
}) => {
  const safeQuotes = quotes || [];
  const safePassengers = passengers || [];

  const [selectedQuoteId, setSelectedQuoteId] = useState<string>(safeQuotes[0]?.id || "");

  useEffect(() => {
    if (!selectedQuoteId && safeQuotes[0]?.id) {
      setSelectedQuoteId(safeQuotes[0].id);
    }
  }, [safeQuotes, selectedQuoteId]);

  const selectedQuote = safeQuotes.find((q) => q.id === selectedQuoteId) || safeQuotes[0];

  const [fullName, setFullName] = useState("");
  const [docType, setDocType] = useState("Cédula");
  const [docNumber, setDocNumber] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [nationality, setNationality] = useState("Venezolana");
  const [dietary, setDietary] = useState("Ninguna");
  const [medical, setMedical] = useState("Ninguna");
  const [emergency, setEmergency] = useState("");

  const manifestPassengers = selectedQuote
    ? safePassengers.filter((p) => p.quote_id === selectedQuote.id)
    : safePassengers;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !docNumber.trim()) return;

    onAddPassenger({
      quote_id: selectedQuote?.id || selectedQuoteId || "general",
      full_name: fullName.trim(),
      document_type: docType,
      document_number: docNumber.trim(),
      birth_date: birthDate,
      nationality,
      dietary_restrictions: dietary.trim() || "Ninguna",
      medical_conditions: medical.trim() || "Ninguna",
      emergency_contact: emergency.trim()
    });

    setFullName("");
    setDocNumber("");
    setEmergency("");
  };

  return (
    <div className="rounded-3xl bg-white border border-slate-200/85 p-5 sm:p-6 shadow-xs text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-100 pb-4 mb-6 gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FF0096] flex items-center justify-center shadow-sm shrink-0">
            <Users className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3
              className="text-lg font-bold text-[#0f172a]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Gestor de Pasajeros & Manifiesto de Viaje (Rooming List)
            </h3>
            <p className="text-xs text-slate-500">
              Fichas médicas, restricciones alimentarias y listas oficiales para Capitanía /
              Aerolíneas
            </p>
          </div>
        </div>

        <div className="w-full sm:w-auto">
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">
            Expedición Seleccionada:
          </label>
          <select
            value={selectedQuote?.id || ""}
            onChange={(e) => setSelectedQuoteId(e.target.value)}
            disabled={safeQuotes.length === 0}
            className="w-full sm:w-72 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-[#0f172a] text-xs font-bold focus:bg-white focus:outline-none focus:border-[#FF0096] disabled:opacity-60"
          >
            {safeQuotes.length === 0 ? (
              <option value="">Sin expediciones registradas aún</option>
            ) : (
              safeQuotes.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.quote_number} - {q.client_name} ({q.package_title})
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* FORMULARIO DE REGISTRO PASAJERO (Col 5) */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-slate-50/90 p-5 rounded-2xl border border-slate-200/90 space-y-4"
        >
          <h4 className="font-black text-[#0f172a] text-xs uppercase tracking-wider flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-[#FF0096]" />
            <span>Registrar Pasajero al Manifiesto</span>
          </h4>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
              Nombre Completo (Igual a Cédula/Pasaporte)
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ej: Alejandro Magno Torrealba"
              className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[#0f172a] text-xs font-semibold focus:outline-none focus:border-[#FF0096]"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Documento</label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl py-2 px-2 text-[#0f172a] text-xs font-bold"
              >
                <option value="Cédula">Cédula</option>
                <option value="Pasaporte">Pasaporte</option>
              </select>
            </div>

            <div className="col-span-2">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Número Documento
              </label>
              <input
                type="text"
                required
                value={docNumber}
                onChange={(e) => setDocNumber(e.target.value)}
                placeholder="Ej: V-18.450.990"
                className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-[#0f172a] text-xs font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Fecha Nacimiento
              </label>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-[#0f172a] text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Nacionalidad
              </label>
              <input
                type="text"
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                placeholder="Venezolana"
                className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-[#0f172a] text-xs font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
              Restricciones Alimentarias / Alergias
            </label>
            <input
              type="text"
              value={dietary}
              onChange={(e) => setDietary(e.target.value)}
              placeholder="Ej: Alergia a mariscos / Vegetariano"
              className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-[#0f172a] text-xs focus:outline-none focus:border-[#FF0096]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
              Condiciones Médicas / Medicamentos
            </label>
            <input
              type="text"
              value={medical}
              onChange={(e) => setMedical(e.target.value)}
              placeholder="Ej: Asma (inhalador) / Hipertensión"
              className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-[#0f172a] text-xs focus:outline-none focus:border-[#FF0096]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
              Contacto de Emergencia (Nombre y Teléfono)
            </label>
            <input
              type="text"
              value={emergency}
              onChange={(e) => setEmergency(e.target.value)}
              placeholder="Ej: María Torrealba +58 414 111 2233"
              className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-[#0f172a] text-xs focus:outline-none focus:border-[#FF0096]"
            />
          </div>

          <button
            type="submit"
            disabled={!fullName.trim() || !docNumber.trim()}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white font-extrabold text-xs shadow-md disabled:opacity-45 transition-all uppercase tracking-wider cursor-pointer"
          >
            Agregar Pasajero al Manifiesto
          </button>
        </form>

        {/* MANIFIESTO DE PASAJEROS CREADO (Col 7) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h4 className="font-black text-[#0f172a] text-xs uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#00C8D4]" />
              <span>Manifiesto Oficial ({manifestPassengers.length} pax)</span>
            </h4>

            <button
              type="button"
              disabled={manifestPassengers.length === 0}
              onClick={() => window.print()}
              className="px-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#00C8D4] hover:bg-cyan-50 text-[#0f172a] font-bold text-xs flex items-center gap-1.5 disabled:opacity-45 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-[#008f99]" />
              <span>Imprimir / PDF</span>
            </button>
          </div>

          {manifestPassengers.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-200 p-8 text-center space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-[#FF0096] flex items-center justify-center mx-auto shadow-xs">
                <Users className="w-5 h-5 text-white" />
              </div>
              <p className="text-sm font-extrabold text-[#0f172a]">
                Sin pasajeros registrados en este manifiesto (0)
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                Registra los documentos, alergias y contactos de emergencia de tus viajeros para
                preparar el rooming list oficial.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {manifestPassengers.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-2 hover:border-[#FF0096]/40 transition-all text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#0f172a] text-sm">{p.full_name}</span>
                    <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-lg bg-cyan-50 border border-cyan-200 text-[#008f99] font-extrabold">
                      {p.document_type}: {p.document_number}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold">
                        Restricciones Alimentarias:
                      </span>
                      <span
                        className={
                          p.dietary_restrictions !== "Ninguna"
                            ? "text-amber-700 font-extrabold"
                            : "text-slate-600 font-medium"
                        }
                      >
                        {p.dietary_restrictions}
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold">
                        Condiciones Médicas:
                      </span>
                      <span
                        className={
                          p.medical_conditions !== "Ninguna"
                            ? "text-rose-700 font-extrabold"
                            : "text-slate-600 font-medium"
                        }
                      >
                        {p.medical_conditions}
                      </span>
                    </div>
                  </div>

                  {p.emergency_contact && (
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 text-[11px] text-slate-500 flex items-center justify-between gap-2">
                      <span>Contacto Emergencia:</span>
                      <span className="font-bold text-[#0f172a]">{p.emergency_contact}</span>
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
