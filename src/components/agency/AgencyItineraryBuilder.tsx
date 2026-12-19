import React, { useEffect, useState } from "react";
import { Compass, Clock, MapPin, Plus, QrCode, Sun } from "lucide-react";
import type { AgencyQuote, AgencyItineraryDay } from "../../types/agencyTourOperator";

interface AgencyItineraryBuilderProps {
  quotes?: AgencyQuote[];
  itineraries?: AgencyItineraryDay[];
  onAddItineraryDay: (day: Partial<AgencyItineraryDay>) => void;
}

export const AgencyItineraryBuilder: React.FC<AgencyItineraryBuilderProps> = ({
  quotes = [],
  itineraries = [],
  onAddItineraryDay
}) => {
  const safeQuotes = quotes || [];
  const safeItineraries = itineraries || [];

  const [selectedQuoteId, setSelectedQuoteId] = useState<string>(safeQuotes[0]?.id || "");

  useEffect(() => {
    if (!selectedQuoteId && safeQuotes[0]?.id) {
      setSelectedQuoteId(safeQuotes[0].id);
    }
  }, [safeQuotes, selectedQuoteId]);

  const selectedQuote = safeQuotes.find((q) => q.id === selectedQuoteId) || safeQuotes[0];

  const [dayNumber, setDayNumber] = useState(1);
  const [timeSchedule, setTimeSchedule] = useState("08:30 AM");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [locationName, setLocationName] = useState("");
  const [outfit, setOutfit] = useState("");

  const quoteItineraries = selectedQuote
    ? safeItineraries.filter((it) => it.quote_id === selectedQuote.id)
    : safeItineraries;

  const handleAddDay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    onAddItineraryDay({
      quote_id: selectedQuote?.id || selectedQuoteId || "general",
      day_number: dayNumber,
      time_schedule: timeSchedule.trim(),
      title: title.trim(),
      description: description.trim(),
      location_name: locationName.trim(),
      outfit_recommendations: outfit.trim()
    });

    setTitle("");
    setDescription("");
    setLocationName("");
    setOutfit("");
  };

  return (
    <div className="rounded-3xl bg-white border border-slate-200/85 p-5 sm:p-6 shadow-xs text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-100 pb-4 mb-6 gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#9B00CC] flex items-center justify-center shadow-sm shrink-0">
            <Compass className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3
              className="text-lg font-bold text-[#0f172a]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Generador de Itinerarios & Voucher Digital QR
            </h3>
            <p className="text-xs text-slate-500">
              Planificación cronológica de la expedición y orden de servicio para el viajero
            </p>
          </div>
        </div>

        {/* Selector de Expedición / Reserva */}
        <div className="w-full sm:w-auto">
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">
            Seleccionar Expedición:
          </label>
          <select
            value={selectedQuote?.id || ""}
            onChange={(e) => setSelectedQuoteId(e.target.value)}
            disabled={safeQuotes.length === 0}
            className="w-full sm:w-72 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-[#0f172a] text-xs font-bold focus:bg-white focus:outline-none focus:border-[#9B00CC] disabled:opacity-60"
          >
            {safeQuotes.length === 0 ? (
              <option value="">Sin cotizaciones registradas aún</option>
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
        {/* FORMULARIO AGREGAR DÍA (Col 5) */}
        <form
          onSubmit={handleAddDay}
          className="lg:col-span-5 bg-slate-50/90 p-5 rounded-2xl border border-slate-200/90 space-y-4"
        >
          <h4 className="font-black text-[#0f172a] text-xs uppercase tracking-wider flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-[#9B00CC]" />
            <span>Agregar Hito de Itinerario</span>
          </h4>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Día #
              </label>
              <input
                type="number"
                min="1"
                required
                value={dayNumber}
                onChange={(e) => setDayNumber(parseInt(e.target.value) || 1)}
                className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-[#0f172a] text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Horario Programado
              </label>
              <input
                type="text"
                required
                value={timeSchedule}
                onChange={(e) => setTimeSchedule(e.target.value)}
                placeholder="Ej: 08:30 AM"
                className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-[#0f172a] text-xs font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
              Título de la Actividad / Zarpe
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Zarpe a Cayo Sombrero & Snorkel"
              className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[#0f172a] text-xs font-semibold focus:outline-none focus:border-[#9B00CC]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
              Lugar / Punto de Encuentro
            </label>
            <input
              type="text"
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              placeholder="Ej: Embarcadero Principal"
              className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[#0f172a] text-xs font-semibold focus:outline-none focus:border-[#9B00CC]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
              Descripción Detallada
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explicación paso a paso de la actividad..."
              className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-[#0f172a] text-xs font-medium focus:outline-none focus:border-[#9B00CC]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
              Recomendación de Vestimenta / Equipaje
            </label>
            <input
              type="text"
              value={outfit}
              onChange={(e) => setOutfit(e.target.value)}
              placeholder="Ej: Traje de baño, camisa protectora UV, calzado acuático"
              className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-[#0f172a] text-xs font-medium focus:outline-none focus:border-[#9B00CC]"
            />
          </div>

          <button
            type="submit"
            disabled={!title.trim() || !description.trim()}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#9B00CC] to-[#00C8D4] hover:opacity-95 text-white font-extrabold text-xs shadow-md disabled:opacity-45 transition-all uppercase tracking-wider cursor-pointer"
          >
            Agregar Día al Itinerario
          </button>
        </form>

        {/* VOUCHER DIGITAL & ITINERARIO VISUAL (Col 7) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Tarjeta de Voucher Digital con QR */}
          {selectedQuote ? (
            <div className="bg-gradient-to-br from-[#0e011f] via-[#1a0533] to-[#0e011f] p-5 rounded-2xl border border-[#00C8D4]/40 shadow-md space-y-3 text-white">
              <div className="flex items-center justify-between border-b border-white/15 pb-3 gap-3">
                <div>
                  <span className="text-[10px] font-mono text-[#00C8D4] font-bold uppercase">
                    VOUCHER DE SERVICIO HDV-AGENCY · {selectedQuote.quote_number}
                  </span>
                  <h4
                    className="font-bold text-white text-base mt-0.5"
                    style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                  >
                    {selectedQuote.package_title}
                  </h4>
                </div>
                <div className="w-12 h-12 bg-white p-1.5 rounded-xl shadow-md shrink-0 flex items-center justify-center">
                  <QrCode className="w-9 h-9 text-[#0e011f]" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-300 block text-[10px]">Titular de la Reserva:</span>
                  <span className="font-bold text-white">{selectedQuote.client_name}</span>
                </div>
                <div>
                  <span className="text-slate-300 block text-[10px]">Pasajeros Confirmados:</span>
                  <span className="font-bold text-white">
                    {selectedQuote.adults_count} Adultos, {selectedQuote.children_count} Niños
                  </span>
                </div>
                <div>
                  <span className="text-slate-300 block text-[10px]">Fechas del Viaje:</span>
                  <span className="font-bold text-emerald-300">
                    {selectedQuote.travel_start_date} al {selectedQuote.travel_end_date}
                  </span>
                </div>
                <div>
                  <span className="text-slate-300 block text-[10px]">Estado Financiero:</span>
                  <span className="font-bold text-[#FF0096] uppercase">{selectedQuote.status}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-200 p-6 text-center space-y-1.5">
              <p className="text-xs font-extrabold text-[#0f172a]">
                Sin expedición seleccionada para el Voucher QR
              </p>
              <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                Registra una cotización o reserva con el botón <strong>Nueva Cotización</strong> para
                generar el Voucher Digital QR con los datos del titular y pasajeros.
              </p>
            </div>
          )}

          {/* Lista Cronológica Día por Día */}
          <div className="space-y-3">
            <h4 className="font-black text-[#0f172a] text-xs uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#00C8D4]" />
              <span>Cronograma de Viaje ({quoteItineraries.length} hitos)</span>
            </h4>

            {quoteItineraries.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-200 p-6 text-center">
                <p className="text-xs font-semibold text-slate-500">
                  Aún no has cargado hitos de itinerario. Añade el Día 1 desde el formulario.
                </p>
              </div>
            ) : (
              quoteItineraries.map((it) => (
                <div
                  key={it.id}
                  className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-2 hover:border-[#9B00CC]/50 transition-all text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-purple-100 border border-purple-200 text-[#9B00CC] font-black font-mono text-[10px]">
                      DÍA {it.day_number} • {it.time_schedule}
                    </span>
                    {it.location_name && (
                      <span className="text-slate-600 font-semibold flex items-center text-[11px]">
                        <MapPin className="w-3.5 h-3.5 text-[#00C8D4] mr-1" />
                        {it.location_name}
                      </span>
                    )}
                  </div>

                  <h5 className="font-bold text-[#0f172a] text-sm">{it.title}</h5>
                  <p className="text-slate-600 text-xs leading-relaxed">{it.description}</p>

                  {it.outfit_recommendations && (
                    <div className="bg-amber-50 p-2.5 rounded-xl border border-amber-200/80 text-[11px] text-amber-900 flex items-center gap-1.5 font-medium">
                      <Sun className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>Equipaje sugerido: {it.outfit_recommendations}</span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
