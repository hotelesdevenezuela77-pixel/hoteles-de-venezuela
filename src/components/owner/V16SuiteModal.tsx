import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  X,
  BedDouble,
  Edit3,
  Bath,
  Utensils,
  Plus,
  Trash2,
  Check,
  Save,
  DollarSign,
  Sparkles,
  Sun,
} from "lucide-react";
import {
  V16_BATH_ADAPTED_ITEMS,
  V16_BATH_AMENITIES_ITEMS,
  V16_BED_NUMERIC_FIELDS,
  V16_EQUIPAMIENTO_SECTIONS,
  V16_EXTERIORES_ITEMS,
  V16_KITCHEN_AMENITIES_ITEMS,
  createEmptyRecamaraSpec,
  createEmptyUnitSpec,
  normalizeRoomV16Spec,
  type V16SuiteRecamaraSpec,
  type V16UnitSpec,
} from "@/lib/v16UnitsCatalog";
import type { V16RoomSubmitPayload } from "./V16RoomModal";

export type SuiteSubPanelMode =
  | null
  | "edit_basic"
  | "bathroom"
  | "kitchen"
  | "recamara";

interface V16SuiteModalProps {
  isOpen: boolean;
  editingSuite?: any | null;
  initialSubPanel?: SuiteSubPanelMode;
  initialEditRecamaraId?: string | null;
  isLoveHotelSubcategory?: boolean;
  onClose: () => void;
  onSubmit: (payload: V16RoomSubmitPayload) => Promise<void> | void;
}

export function V16SuiteModal({
  isOpen,
  editingSuite = null,
  initialSubPanel = null,
  initialEditRecamaraId = null,
  isLoveHotelSubcategory = false,
  onClose,
  onSubmit,
}: V16SuiteModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [capacity, setCapacity] = useState(4);
  const [pricePerNight, setPricePerNight] = useState(160);
  const [quantity, setQuantity] = useState(1);
  const [roomNumber, setRoomNumber] = useState("");
  const [primaryImage, setPrimaryImage] = useState("");
  const [isActive, setIsActive] = useState(false); // V16: Estado inicial DESACTIVADA (Recomendado)
  const [spec, setSpec] = useState<V16UnitSpec>(() => createEmptyUnitSpec("suite"));

  const [activeSubPanel, setActiveSubPanel] = useState<SuiteSubPanelMode>(null);
  const [draftRecamara, setDraftRecamara] = useState<V16SuiteRecamaraSpec | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingSuite) {
      const normalized = normalizeRoomV16Spec(editingSuite);
      normalized.unitKind = "suite";
      setName(editingSuite.name || "");
      setDescription(editingSuite.description || "");
      setCapacity(Number(editingSuite.capacity || 4));
      setPricePerNight(Number(editingSuite.price_per_night || 160));
      setQuantity(Number(editingSuite.quantity || 1));
      setRoomNumber(editingSuite.room_number || "");
      setPrimaryImage(
        editingSuite.primary_image ||
          editingSuite.cover_image ||
          (Array.isArray(editingSuite.photos) ? editingSuite.photos[0] : "") ||
          ""
      );
      setIsActive(Boolean(editingSuite.is_active));
      setSpec(normalized);
      if (initialEditRecamaraId) {
        const found = normalized.recamaras.find((r) => r.id === initialEditRecamaraId);
        if (found) {
          setDraftRecamara({ ...found });
          setActiveSubPanel("recamara");
          return;
        }
      }
      if (initialSubPanel === "recamara") {
        setDraftRecamara(createEmptyRecamaraSpec(normalized.recamaras.length + 1));
      } else {
        setDraftRecamara(null);
      }
      setActiveSubPanel(initialSubPanel);
    } else {
      const empty = createEmptyUnitSpec("suite");
      setName("");
      setDescription("");
      setCapacity(4);
      setPricePerNight(160);
      setQuantity(1);
      setRoomNumber("");
      setPrimaryImage("");
      setIsActive(false); // Regla estricta V16: DESACTIVADA por defecto
      setSpec(empty);
      setDraftRecamara(null);
      setActiveSubPanel(null);
    }
  }, [isOpen, editingSuite, initialSubPanel, initialEditRecamaraId]);

  if (!isOpen || typeof document === "undefined") return null;

  const toggleCode = (list: string[], code: string): string[] =>
    list.includes(code) ? list.filter((c) => c !== code) : [...list, code];

  const isIndividualBathPerRecamara =
    spec.bathroom.mode === "C05.15" &&
    spec.bathroom.suiteBathAmenityScope === "individual_per_recamara";

  const openAddRecamara = () => {
    const nextIdx = spec.recamaras.length + 1;
    const rec = createEmptyRecamaraSpec(nextIdx);
    if (
      spec.kitchen.mode === "C05.22" &&
      (spec.kitchen.miniKitchenRecamaras || []).includes(nextIdx)
    ) {
      rec.hasMiniKitchen = true;
    }
    setDraftRecamara(rec);
    setActiveSubPanel("recamara");
  };

  const openEditRecamara = (rec: V16SuiteRecamaraSpec) => {
    setDraftRecamara({
      ...rec,
      beds: { ...rec.beds },
      equipmentCodes: [...(rec.equipmentCodes || [])],
      exteriorCodes: [...(rec.exteriorCodes || [])],
      privateBathroom: rec.privateBathroom
        ? {
            amenityCodes: [...(rec.privateBathroom.amenityCodes || [])],
            adaptedCodes: [...(rec.privateBathroom.adaptedCodes || [])],
          }
        : { amenityCodes: [], adaptedCodes: [] },
    });
    setActiveSubPanel("recamara");
  };

  const handleSaveDraftRecamara = () => {
    if (!draftRecamara) return;
    const cleanedRec: V16SuiteRecamaraSpec = {
      ...draftRecamara,
      name: draftRecamara.name.trim() || `Recámara ${draftRecamara.index}`,
      privateBathroom: isIndividualBathPerRecamara
        ? draftRecamara.privateBathroom || { amenityCodes: [], adaptedCodes: [] }
        : null,
    };

    setSpec((prev) => {
      const exists = prev.recamaras.some((r) => r.id === cleanedRec.id);
      const nextRecs = exists
        ? prev.recamaras.map((r) => (r.id === cleanedRec.id ? cleanedRec : r))
        : [...prev.recamaras, cleanedRec];
      return {
        ...prev,
        recamaras: nextRecs,
        recamarasCount: Math.max(prev.recamarasCount, nextRecs.length),
      };
    });
    setDraftRecamara(null);
    setActiveSubPanel(null);
  };

  const handleDeleteRecamara = (id: string) => {
    setSpec((prev) => {
      const filtered = prev.recamaras
        .filter((r) => r.id !== id)
        .map((r, i) => ({
          ...r,
          index: i + 1,
          name: /^Recámara \d+$/.test(r.name) ? `Recámara ${i + 1}` : r.name,
        }));
      return { ...prev, recamaras: filtered };
    });
  };

  const handleSaveSuite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert("Indica el nombre comercial de la Suite (C05.2).");
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        id: editingSuite?.id ?? null,
        name: name.trim(),
        description,
        capacity: Number(capacity) || 4,
        price_per_night: Number(pricePerNight) || 160,
        quantity: Number(quantity) || 1,
        room_number: roomNumber,
        primary_image: primaryImage,
        is_active: isActive,
        unit_kind: "suite",
        recamaras_count: Math.max(2, Number(spec.recamarasCount) || spec.recamaras.length || 2),
        v16_unit_spec: {
          ...spec,
          unitKind: "suite",
          recamarasCount: Math.max(2, Number(spec.recamarasCount) || spec.recamaras.length || 2),
        },
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const recamarasCountOptions = Array.from(
    { length: Math.max(2, spec.recamarasCount || 2) },
    (_, i) => i + 1
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-[#0e011f]/75 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 my-auto">
        {/* Cabecera */}
        <div
          className="px-6 py-5 text-white flex items-center justify-between gap-4 shrink-0"
          style={{ background: "linear-gradient(135deg, #0e011f 0%, #9B00CC 60%, #FF0096 100%)" }}
        >
          <div className="flex items-center gap-3 min-w-0 text-left">
            <div className="w-10 h-10 rounded-2xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0">
              <BedDouble className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#00C8D4] block">
                Directrices V16 · CS-01 · C05.2 Suite y Recámaras
              </span>
              <h3 className="font-serif font-bold text-lg text-white leading-tight truncate">
                {editingSuite ? `Gestionar Suite — ${editingSuite.name}` : "Añadir Suite (C05.2)"}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-[#FF0096] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido */}
        <form onSubmit={handleSaveSuite} className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6 text-left">
          {/* SUBPANEL ACTIVO: AÑADIR/EDITAR BAÑO */}
          {activeSubPanel === "bathroom" && (
            <div className="p-5 rounded-2xl bg-cyan-50/50 border-2 border-[#00C8D4] space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-[#00C8D4]/30 pb-2.5">
                <h4 className="text-sm font-serif font-bold text-slate-800 flex items-center gap-2">
                  <Bath className="w-4 h-4 text-[#00C8D4]" />
                  <span>Configurar Baño de la Suite (C05.14 · C05.15)</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setActiveSubPanel(null)}
                  className="px-3 py-1 rounded-lg bg-[#00C8D4] text-white text-xs font-black cursor-pointer"
                >
                  Listo · Volver a Suite
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setSpec((prev) => ({
                      ...prev,
                      bathroom: {
                        ...prev.bathroom,
                        mode: "C05.14",
                        suiteBathAmenityScope: "same_for_all",
                      },
                    }))
                  }
                  className={`p-3.5 rounded-2xl border-2 text-left cursor-pointer ${
                    spec.bathroom.mode === "C05.14"
                      ? "bg-white border-[#00C8D4] shadow-xs"
                      : "bg-white/70 border-slate-200"
                  }`}
                >
                  <span className="text-[10px] font-black font-mono text-[#008f99]">C05.14</span>
                  <span className="block text-xs font-extrabold text-slate-800 mt-0.5">
                    Un (1) baño por todas las recámaras
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setSpec((prev) => ({
                      ...prev,
                      bathroom: {
                        ...prev.bathroom,
                        mode: "C05.15",
                        suiteBathAmenityScope: prev.bathroom.suiteBathAmenityScope || "same_for_all",
                      },
                    }))
                  }
                  className={`p-3.5 rounded-2xl border-2 text-left cursor-pointer ${
                    spec.bathroom.mode === "C05.15"
                      ? "bg-white border-[#9B00CC] shadow-xs"
                      : "bg-white/70 border-slate-200"
                  }`}
                >
                  <span className="text-[10px] font-black font-mono text-[#9B00CC]">C05.15</span>
                  <span className="block text-xs font-extrabold text-slate-800 mt-0.5">
                    Un (1) baño para cada recámara
                  </span>
                </button>
              </div>

              {/* Si elige C05.15 -> elegir entre mismas amenidades o individualizadas */}
              {spec.bathroom.mode === "C05.15" && (
                <div className="p-4 rounded-2xl bg-white border border-[#9B00CC]/30 space-y-2.5">
                  <span className="text-xs font-black text-[#9B00CC] block">
                    Opciones para C05.15 (Un baño para cada recámara):
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setSpec((prev) => ({
                          ...prev,
                          bathroom: { ...prev.bathroom, suiteBathAmenityScope: "same_for_all" },
                        }))
                      }
                      className={`p-3 rounded-xl border-2 text-left text-xs font-bold cursor-pointer ${
                        spec.bathroom.suiteBathAmenityScope === "same_for_all"
                          ? "bg-[#9B00CC]/10 border-[#9B00CC] text-slate-800"
                          : "bg-slate-50 border-slate-200 text-slate-600"
                      }`}
                    >
                      Mismas amenidades de baño para las recámaras
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSpec((prev) => ({
                          ...prev,
                          bathroom: {
                            ...prev.bathroom,
                            suiteBathAmenityScope: "individual_per_recamara",
                          },
                        }))
                      }
                      className={`p-3 rounded-xl border-2 text-left text-xs font-bold cursor-pointer ${
                        spec.bathroom.suiteBathAmenityScope === "individual_per_recamara"
                          ? "bg-[#FF0096]/10 border-[#FF0096] text-slate-800"
                          : "bg-slate-50 border-slate-200 text-slate-600"
                      }`}
                    >
                      Amenidades de baño individualizadas para cada recámara
                    </button>
                  </div>
                </div>
              )}

              {spec.bathroom.mode === "C05.15" && isIndividualBathPerRecamara ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900">
                  Las amenidades de baño (C06.3.1 y C06.3.2) se configurarán de forma individual dentro de cada recámara al pulsar <strong>AÑADIR RECÁMARA</strong>.
                </div>
              ) : spec.bathroom.mode === "C05.14" || spec.bathroom.mode === "C05.15" ? (
                <div className="space-y-4">
                  <div>
                    <span className="text-xs font-black uppercase text-slate-700 block mb-2">
                      C06.3.1 · Amenidades de Baño (Privado o compartido)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {V16_BATH_AMENITIES_ITEMS.map((it) => {
                        const checked = spec.bathroom.amenityCodes.includes(it.code);
                        return (
                          <label
                            key={it.code}
                            className={`flex items-start gap-2 p-2.5 rounded-xl border cursor-pointer ${
                              checked
                                ? "bg-white border-[#00C8D4] text-slate-800"
                                : "bg-white/70 border-slate-200 text-slate-600"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setSpec((prev) => ({
                                  ...prev,
                                  bathroom: {
                                    ...prev.bathroom,
                                    amenityCodes: toggleCode(prev.bathroom.amenityCodes, it.code),
                                  },
                                }))
                              }
                              className="mt-0.5 w-4 h-4 accent-[#00C8D4]"
                            />
                            <div className="min-w-0">
                              <span className="text-xs font-bold block">{it.label}</span>
                              <span className="text-[9.5px] font-mono text-slate-400">{it.code}</span>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <span className="text-xs font-black uppercase text-slate-700 block mb-2">
                      C06.3.2 · Baño Adaptado a personas de movilidad reducida
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {V16_BATH_ADAPTED_ITEMS.map((it) => {
                        const checked = spec.bathroom.adaptedCodes.includes(it.code);
                        return (
                          <label
                            key={it.code}
                            className={`flex items-start gap-2 p-2.5 rounded-xl border cursor-pointer ${
                              checked
                                ? "bg-white border-[#9B00CC] text-slate-800"
                                : "bg-white/70 border-slate-200 text-slate-600"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setSpec((prev) => ({
                                  ...prev,
                                  bathroom: {
                                    ...prev.bathroom,
                                    adaptedCodes: toggleCode(prev.bathroom.adaptedCodes, it.code),
                                  },
                                }))
                              }
                              className="mt-0.5 w-4 h-4 accent-[#9B00CC]"
                            />
                            <div className="min-w-0">
                              <span className="text-xs font-bold block">{it.label}</span>
                              <span className="text-[9.5px] font-mono text-slate-400">{it.code}</span>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {/* SUBPANEL ACTIVO: AÑADIR/EDITAR COCINA */}
          {activeSubPanel === "kitchen" && (
            <div className="p-5 rounded-2xl bg-pink-50/40 border-2 border-[#FF0096] space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-[#FF0096]/25 pb-2.5">
                <h4 className="text-sm font-serif font-bold text-slate-800 flex items-center gap-2">
                  <Utensils className="w-4 h-4 text-[#FF0096]" />
                  <span>Configurar Cocina de la Suite (C05.21 · C05.22 · C05.23)</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setActiveSubPanel(null)}
                  className="px-3 py-1 rounded-lg bg-[#FF0096] text-white text-xs font-black cursor-pointer"
                >
                  Listo · Volver a Suite
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: "C05.21" as const, code: "C05.21", label: "Cocina grande común para todas las recámaras" },
                  { id: "C05.22" as const, code: "C05.22", label: "Mini cocina privada para cada recámara" },
                  { id: "none" as const, code: "SIN COCINA", label: "Sin cocina" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setSpec((prev) => ({
                        ...prev,
                        kitchen: {
                          ...prev.kitchen,
                          mode: opt.id,
                          amenityCodes: opt.id === "none" ? [] : prev.kitchen.amenityCodes,
                        },
                      }))
                    }
                    className={`p-3.5 rounded-2xl border-2 text-left cursor-pointer ${
                      spec.kitchen.mode === opt.id
                        ? "bg-white border-[#FF0096] shadow-xs"
                        : "bg-white/70 border-slate-200"
                    }`}
                  >
                    <span className="text-[10px] font-black font-mono text-[#FF0096]">{opt.code}</span>
                    <span className="block text-xs font-extrabold text-slate-800 mt-0.5">{opt.label}</span>
                  </button>
                ))}
              </div>

              {spec.kitchen.mode === "C05.21" && (
                <div className="p-3.5 rounded-xl bg-white border border-[#FF0096]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <label className="text-xs font-extrabold text-slate-800">
                    C05.23 Tamaño de la cocina en m²:
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={500}
                    value={Number(spec.kitchen.sizeSqm || 14)}
                    onChange={(e) =>
                      setSpec((prev) => ({
                        ...prev,
                        kitchen: { ...prev.kitchen, sizeSqm: Math.max(1, Number(e.target.value) || 1) },
                      }))
                    }
                    className="w-28 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-center"
                  />
                </div>
              )}

              {spec.kitchen.mode === "C05.22" && (
                <div className="p-4 rounded-xl bg-white border border-[#FF0096]/30 space-y-2">
                  <span className="text-xs font-extrabold text-slate-800 block">
                    Indica en qué recámaras hay mini cocina privada:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {recamarasCountOptions.map((idx) => {
                      const active = (spec.kitchen.miniKitchenRecamaras || []).includes(idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            setSpec((prev) => {
                              const curr = prev.kitchen.miniKitchenRecamaras || [];
                              const next = curr.includes(idx)
                                ? curr.filter((x) => x !== idx)
                                : [...curr, idx].sort((a, b) => a - b);
                              return {
                                ...prev,
                                kitchen: { ...prev.kitchen, miniKitchenRecamaras: next },
                              };
                            })
                          }
                          className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer transition-colors ${
                            active
                              ? "bg-[#FF0096] text-white"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                        >
                          Recámara {idx}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {(spec.kitchen.mode === "C05.21" || spec.kitchen.mode === "C05.22") && (
                <div className="space-y-2">
                  <span className="text-xs font-black uppercase text-slate-700 block">
                    C06.3.3 · Amenidades en Cocina (C06.3.3.1 – C06.3.3.14)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {V16_KITCHEN_AMENITIES_ITEMS.map((it) => {
                      const checked = spec.kitchen.amenityCodes.includes(it.code);
                      return (
                        <label
                          key={it.code}
                          className={`flex items-start gap-2 p-2.5 rounded-xl border cursor-pointer ${
                            checked
                              ? "bg-white border-[#FF0096] text-slate-800"
                              : "bg-white/70 border-slate-200 text-slate-600"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSpec((prev) => ({
                                ...prev,
                                kitchen: {
                                  ...prev.kitchen,
                                  amenityCodes: toggleCode(prev.kitchen.amenityCodes, it.code),
                                },
                              }))
                            }
                            className="mt-0.5 w-4 h-4 accent-[#FF0096]"
                          />
                          <div className="min-w-0">
                            <span className="text-xs font-bold block">{it.label}</span>
                            <span className="text-[9.5px] font-mono text-slate-400">{it.code}</span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SUBPANEL ACTIVO: AÑADIR / EDITAR RECÁMARA */}
          {activeSubPanel === "recamara" && draftRecamara && (
            <div className="p-5 rounded-2xl bg-purple-50/40 border-2 border-[#9B00CC] space-y-5">
              <div className="flex items-center justify-between gap-2 border-b border-[#9B00CC]/25 pb-2.5">
                <div>
                  <span className="text-[10px] font-black uppercase text-[#9B00CC]">
                    Ficha de Recámara dentro de la Suite
                  </span>
                  <h4 className="text-base font-serif font-bold text-slate-800">
                    {draftRecamara.name}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDraftRecamara(null);
                    setActiveSubPanel(null);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Cancelar recámara
                </button>
              </div>

              {/* Info Básica Recámara */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                    Nombre de la Recámara
                  </label>
                  <input
                    type="text"
                    value={draftRecamara.name}
                    onChange={(e) => setDraftRecamara({ ...draftRecamara, name: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                    C05.5 Ocupación máxima
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={draftRecamara.maxOccupancy}
                    onChange={(e) =>
                      setDraftRecamara({
                        ...draftRecamara,
                        maxOccupancy: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                    C05.6 Tamaño en m²
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={500}
                    value={draftRecamara.sizeSqm}
                    onChange={(e) =>
                      setDraftRecamara({
                        ...draftRecamara,
                        sizeSqm: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
              </div>

              {/* Camas Recámara C05.24..C05.31 */}
              <div className="space-y-2.5">
                <span className="text-xs font-black uppercase text-slate-700 block">
                  Camas de {draftRecamara.name} (C05.24 – C05.31)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {V16_BED_NUMERIC_FIELDS.map((field) => (
                    <div
                      key={field.code}
                      className="p-2.5 bg-white rounded-xl border border-slate-200 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="text-[9.5px] font-mono font-black text-[#9B00CC] block">
                          {field.code}
                        </span>
                        <span className="text-[11px] font-bold text-slate-700 block leading-snug">
                          {field.label}
                        </span>
                      </div>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={Number(draftRecamara.beds[field.key] || 0)}
                        onChange={(e) =>
                          setDraftRecamara({
                            ...draftRecamara,
                            beds: {
                              ...draftRecamara.beds,
                              [field.key]: Math.max(0, Number(e.target.value) || 0),
                            },
                          })
                        }
                        className="w-14 px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-center text-xs font-black shrink-0"
                      />
                    </div>
                  ))}
                </div>

                {/* C05.31 en Recámara */}
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftRecamara.beds.c05_31_enabled}
                    onChange={(e) =>
                      setDraftRecamara({
                        ...draftRecamara,
                        beds: { ...draftRecamara.beds, c05_31_enabled: e.target.checked },
                      })
                    }
                    className="mt-0.5 w-4 h-4 accent-[#FF0096]"
                  />
                  <div className="text-xs">
                    <span className="font-extrabold text-slate-800 block">
                      C05.31 A elegir entre 2 camas individuales o 1 cama doble (configurable por el huésped al reservar)
                    </span>
                    {draftRecamara.beds.c05_31_enabled && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                        <input
                          type="text"
                          placeholder="Tamaño 2 individuales"
                          value={draftRecamara.beds.c05_31_single_size}
                          onChange={(e) =>
                            setDraftRecamara({
                              ...draftRecamara,
                              beds: { ...draftRecamara.beds, c05_31_single_size: e.target.value },
                            })
                          }
                          className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                        />
                        <input
                          type="text"
                          placeholder="Tamaño 1 cama doble"
                          value={draftRecamara.beds.c05_31_double_size}
                          onChange={(e) =>
                            setDraftRecamara({
                              ...draftRecamara,
                              beds: { ...draftRecamara.beds, c05_31_double_size: e.target.value },
                            })
                          }
                          className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
                        />
                      </div>
                    )}
                  </div>
                </label>
              </div>

              {/* Equipamiento de la Recámara (C06.1.1..C06.1.4) */}
              <div className="space-y-3">
                <span className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#00C8D4]" />
                  <span>Equipamiento de la Recámara (C06.1.1 – C06.1.4)</span>
                </span>
                {V16_EQUIPAMIENTO_SECTIONS.map((grp) => (
                  <div key={grp.code} className="space-y-1.5">
                    <span className="text-[10.5px] font-black text-[#008f99] block">
                      {grp.code} · {grp.title}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                      {grp.items
                        .filter((it) => !it.loveHotelOnly || isLoveHotelSubcategory)
                        .map((it) => {
                          const checked = draftRecamara.equipmentCodes.includes(it.code);
                          return (
                            <label
                              key={it.code}
                              className={`flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer ${
                                checked
                                  ? "bg-white border-[#00C8D4] font-bold text-slate-800"
                                  : "bg-white/70 border-slate-200 text-slate-600"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setDraftRecamara({
                                    ...draftRecamara,
                                    equipmentCodes: toggleCode(draftRecamara.equipmentCodes, it.code),
                                  })
                                }
                                className="w-3.5 h-3.5 accent-[#00C8D4]"
                              />
                              <span className="truncate">{it.label}</span>
                            </label>
                          );
                        })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Exteriores Privados de la Recámara (C06.2) */}
              <div className="space-y-2">
                <span className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-[#9B00CC]" />
                  <span>C06.2 · Exteriores Privados de la Recámara</span>
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                  {V16_EXTERIORES_ITEMS.map((it) => {
                    const checked = draftRecamara.exteriorCodes.includes(it.code);
                    return (
                      <label
                        key={it.code}
                        className={`flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer ${
                          checked
                            ? "bg-white border-[#9B00CC] font-bold text-slate-800"
                            : "bg-white/70 border-slate-200 text-slate-600"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setDraftRecamara({
                              ...draftRecamara,
                              exteriorCodes: toggleCode(draftRecamara.exteriorCodes, it.code),
                            })
                          }
                          className="w-3.5 h-3.5 accent-[#9B00CC]"
                        />
                        <span className="truncate">{it.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Mini cocina privada si la Suite eligió C05.22 */}
              {spec.kitchen.mode === "C05.22" && (
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-white border border-[#FF0096]/40 cursor-pointer text-xs font-extrabold text-slate-800">
                  <input
                    type="checkbox"
                    checked={Boolean(draftRecamara.hasMiniKitchen)}
                    onChange={(e) =>
                      setDraftRecamara({ ...draftRecamara, hasMiniKitchen: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#FF0096]"
                  />
                  <span>Esta recámara dispone de mini cocina privada (C05.22)</span>
                </label>
              )}

              {/* Baño Privado en Recámara SOLO cuando Suite eligió C05.15 + amenidades individualizadas */}
              {isIndividualBathPerRecamara && (
                <div className="p-4 rounded-2xl bg-white border-2 border-[#00C8D4] space-y-3">
                  <span className="text-xs font-black uppercase text-[#008f99] block">
                    BAÑO PRIVADO EN RECÁMARA (Amenidades individualizadas · C06.3.1 & C06.3.2)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                    {V16_BATH_AMENITIES_ITEMS.map((it) => {
                      const current = draftRecamara.privateBathroom?.amenityCodes || [];
                      const checked = current.includes(it.code);
                      return (
                        <label
                          key={it.code}
                          className={`flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer ${
                            checked ? "bg-[#00C8D4]/10 border-[#00C8D4] font-bold" : "border-slate-200"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setDraftRecamara({
                                ...draftRecamara,
                                privateBathroom: {
                                  amenityCodes: toggleCode(current, it.code),
                                  adaptedCodes: draftRecamara.privateBathroom?.adaptedCodes || [],
                                },
                              })
                            }
                            className="w-3.5 h-3.5 accent-[#00C8D4]"
                          />
                          <span className="truncate">{it.label}</span>
                        </label>
                      );
                    })}
                  </div>
                  <span className="text-[10.5px] font-black uppercase text-slate-600 block pt-1">
                    C06.3.2 · Baño Adaptado PMR
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                    {V16_BATH_ADAPTED_ITEMS.map((it) => {
                      const current = draftRecamara.privateBathroom?.adaptedCodes || [];
                      const checked = current.includes(it.code);
                      return (
                        <label
                          key={it.code}
                          className={`flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer ${
                            checked ? "bg-[#9B00CC]/10 border-[#9B00CC] font-bold" : "border-slate-200"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setDraftRecamara({
                                ...draftRecamara,
                                privateBathroom: {
                                  amenityCodes: draftRecamara.privateBathroom?.amenityCodes || [],
                                  adaptedCodes: toggleCode(current, it.code),
                                },
                              })
                            }
                            className="w-3.5 h-3.5 accent-[#9B00CC]"
                          />
                          <span className="truncate">{it.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveDraftRecamara}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer flex items-center gap-2"
                >
                  <Check className="w-4 h-4 text-white" />
                  <span>CREAR RECÁMARA</span>
                </button>
              </div>
            </div>
          )}

          {/* VISTA PRINCIPAL DE SUITE: Información Básica + 4 Botones + Fichas de Recámara */}
          {activeSubPanel !== "recamara" && (
            <>
              <section className="p-5 rounded-2xl bg-slate-50/90 border border-slate-200/90 space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#9B00CC] text-white text-[10px] font-black font-mono">
                      C05.2 · C05.5 · C05.6 · C05.7
                    </span>
                    <h4 className="text-sm font-serif font-bold text-slate-800">
                      Información Básica de la Suite
                    </h4>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-6">
                    <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                      C05.2 Nombre comercial de la Suite *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. Suite Presidencial Vista Panorámica"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                      C05.5 Ocupación *
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={capacity}
                      onChange={(e) => setCapacity(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                      C05.6 m² *
                    </label>
                    <input
                      type="number"
                      required
                      min={10}
                      value={spec.sizeSqm}
                      onChange={(e) =>
                        setSpec((prev) => ({ ...prev, sizeSqm: Math.max(0, Number(e.target.value) || 0) }))
                      }
                      className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                      C05.7 Recámaras *
                    </label>
                    <input
                      type="number"
                      required
                      min={2}
                      max={12}
                      value={spec.recamarasCount}
                      onChange={(e) =>
                        setSpec((prev) => ({
                          ...prev,
                          recamarasCount: Math.max(2, Number(e.target.value) || 2),
                        }))
                      }
                      className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                    />
                  </div>

                  <div className="md:col-span-4">
                    <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                      Tarifa base por noche (USD) *
                    </label>
                    <div className="relative">
                      <DollarSign className="w-4 h-4 text-emerald-600 absolute left-3 top-2.5" />
                      <input
                        type="number"
                        required
                        min={1}
                        value={pricePerNight}
                        onChange={(e) => setPricePerNight(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full pl-8 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                      />
                    </div>
                  </div>
                  <div className="md:col-span-4">
                    <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                      Cantidad de Suites disponibles *
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                      Código / Números
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Suite 501"
                      value={roomNumber}
                      onChange={(e) => setRoomNumber(e.target.value)}
                      className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                    />
                  </div>
                </div>

                {/* Los 4 Botones Obligatorios de la Ventana de Suite */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveSubPanel(null)}
                    className="px-3.5 py-2.5 rounded-xl bg-[#0e011f] hover:bg-[#1a0533] text-white text-[11px] font-black uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#00C8D4]" />
                    <span>1. EDITAR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSubPanel("bathroom")}
                    className="px-3.5 py-2.5 rounded-xl bg-[#00C8D4] hover:bg-[#00b0bd] text-white text-[11px] font-black uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Bath className="w-3.5 h-3.5 text-white" />
                    <span>2. AÑADIR BAÑO</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSubPanel("kitchen")}
                    className="px-3.5 py-2.5 rounded-xl bg-[#FF0096] hover:bg-[#e00084] text-white text-[11px] font-black uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Utensils className="w-3.5 h-3.5 text-white" />
                    <span>3. AÑADIR COCINA</span>
                  </button>
                  <button
                    type="button"
                    onClick={openAddRecamara}
                    className="px-3.5 py-2.5 rounded-xl bg-[#9B00CC] hover:bg-[#8200ad] text-white text-[11px] font-black uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-white" />
                    <span>4. AÑADIR RECÁMARA</span>
                  </button>
                </div>
              </section>

              {/* Resumen de Baño y Cocina configurados */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-black uppercase text-[#008f99] block">Baño de la Suite</span>
                    <span className="text-xs font-bold text-slate-700">
                      {spec.bathroom.mode === "C05.14"
                        ? `C05.14 · Un baño para todas las recámaras (${spec.bathroom.amenityCodes.length} amenidades)`
                        : spec.bathroom.mode === "C05.15"
                          ? isIndividualBathPerRecamara
                            ? "C05.15 · Baño individualizado por cada recámara"
                            : `C05.15 · Un baño por recámara (mismas amenidades: ${spec.bathroom.amenityCodes.length})`
                          : "Pendiente por configurar"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSubPanel("bathroom")}
                    className="px-2.5 py-1.5 rounded-lg bg-[#00C8D4]/15 text-[#008f99] text-[10.5px] font-black cursor-pointer shrink-0"
                  >
                    Editar
                  </button>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-black uppercase text-[#FF0096] block">Cocina de la Suite</span>
                    <span className="text-xs font-bold text-slate-700">
                      {spec.kitchen.mode === "C05.21"
                        ? `C05.21 · Cocina grande común (${spec.kitchen.sizeSqm || 0} m² · ${spec.kitchen.amenityCodes.length} amenidades)`
                        : spec.kitchen.mode === "C05.22"
                          ? `C05.22 · Mini cocina en recámaras ${(spec.kitchen.miniKitchenRecamaras || []).join(", ") || "por definir"}`
                          : "Sin cocina configurada"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSubPanel("kitchen")}
                    className="px-2.5 py-1.5 rounded-lg bg-[#FF0096]/15 text-[#FF0096] text-[10.5px] font-black cursor-pointer shrink-0"
                  >
                    Editar
                  </button>
                </div>
              </div>

              {/* Fichas de Recámara dentro de la ventana de Suite */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">
                    Fichas de Recámara configuradas ({spec.recamaras.length} / {spec.recamarasCount})
                  </h4>
                  <button
                    type="button"
                    onClick={openAddRecamara}
                    className="text-xs font-black text-[#9B00CC] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Añadir Recámara {spec.recamaras.length + 1}</span>
                  </button>
                </div>

                {spec.recamaras.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                    Pulsa <strong>4. AÑADIR RECÁMARA</strong> para crear Recámara 1, Recámara 2, etc. dentro de esta Suite.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {spec.recamaras.map((rec) => (
                      <div
                        key={rec.id}
                        className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                            {rec.name}
                          </span>
                          <p className="text-xs font-bold text-slate-700 mt-1">
                            Ocupación: {rec.maxOccupancy} pers. · {rec.sizeSqm} m²
                          </p>
                          <p className="text-[10.5px] text-slate-500">
                            {rec.equipmentCodes.length} equip. · {rec.exteriorCodes.length} ext.
                            {rec.beds.c05_31_enabled ? " · C05.31 elegible" : ""}
                            {isIndividualBathPerRecamara
                              ? ` · Baño priv.: ${rec.privateBathroom?.amenityCodes.length || 0}`
                              : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditRecamara(rec)}
                            className="p-1.5 rounded-lg bg-[#00C8D4] text-white cursor-pointer"
                            title="Editar recámara"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRecamara(rec.id)}
                            className="p-1.5 rounded-lg bg-[#FF0096] text-white cursor-pointer"
                            title="Eliminar recámara"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Estado inicial DESACTIVADA (Recomendado) */}
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-black text-amber-900 uppercase block">
                    ESTADO INICIAL: {isActive ? "ACTIVADA" : "DESACTIVADA (RECOMENDADO)"}
                  </span>
                  <span className="text-[11px] text-amber-700 font-semibold block">
                    Recuerda activar la suite cuando esté lista para ser visible en el catálogo público.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsActive((prev) => !prev)}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase cursor-pointer shrink-0 ${
                    isActive ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {isActive ? "ACTIVADA" : "DESACTIVADA"}
                </button>
              </div>

              {/* Footer CTA: CREAR SUITE */}
              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3 px-5 rounded-2xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-extrabold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 px-5 rounded-2xl bg-gradient-to-r from-[#00C8D4] via-[#9B00CC] to-[#FF0096] hover:opacity-95 text-white text-xs font-black uppercase tracking-wider shadow-lg cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <Save className="w-4 h-4 text-white" />
                  <span>
                    {saving ? "Guardando..." : editingSuite ? "GUARDAR SUITE" : "CREAR SUITE"}
                  </span>
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>,
    document.body
  );
}
