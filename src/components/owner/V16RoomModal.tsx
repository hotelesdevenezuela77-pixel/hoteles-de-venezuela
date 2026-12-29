import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  X,
  BedDouble,
  DollarSign,
  Bath,
  Utensils,
  Sparkles,
  Sun,
  Upload,
  Check,
  Save,
} from "lucide-react";
import {
  V16_BATH_ADAPTED_ITEMS,
  V16_BATH_AMENITIES_ITEMS,
  V16_BED_NUMERIC_FIELDS,
  V16_EQUIPAMIENTO_SECTIONS,
  V16_EXTERIORES_ITEMS,
  V16_KITCHEN_AMENITIES_ITEMS,
  createEmptyUnitSpec,
  normalizeRoomV16Spec,
  patchV16UnitSpecSection,
  type V16RoomSectionKey,
  type V16UnitSpec,
} from "@/lib/v16UnitsCatalog";
import type { V16UnitKind } from "@/lib/v16PortfolioService";

export interface V16RoomSubmitPayload {
  id?: number | null;
  name: string;
  description: string;
  capacity: number;
  price_per_night: number;
  quantity: number;
  room_number: string;
  primary_image: string;
  is_active: boolean;
  unit_kind: V16UnitKind;
  recamaras_count: number;
  v16_unit_spec: V16UnitSpec;
  sectionEdited?: V16RoomSectionKey | "full";
}

interface V16RoomModalProps {
  isOpen: boolean;
  mode: "create" | "edit_section";
  editingRoom?: any | null;
  sectionToEdit?: V16RoomSectionKey | null;
  defaultUnitKind?: V16UnitKind;
  isLoveHotelSubcategory?: boolean;
  onClose: () => void;
  onCompressImage: (file: File) => Promise<string>;
  onSubmit: (payload: V16RoomSubmitPayload) => Promise<void> | void;
}

const SECTION_TITLES: Record<V16RoomSectionKey, string> = {
  basic: "Editar Información Básica (C05.1 · C05.5 · C05.6)",
  beds: "Editar Configuración de Camas (C05.24 – C05.31)",
  equipment: "Editar Equipamiento de la Habitación (C06.1.1 – C06.1.4)",
  exteriors: "Editar Exteriores Privados (C06.2.1 – C06.2.8)",
  bathroom: "Editar Baño Privado o Compartido (C05.11 · C05.12 · C06.3.1 · C06.3.2)",
  kitchen: "Editar Cocina Privada (C05.18 · C05.19 · C05.23 · C06.3.3)",
  status: "Editar Estado, Tarifa y Galería Principal",
};

export function V16RoomModal({
  isOpen,
  mode,
  editingRoom,
  sectionToEdit = null,
  defaultUnitKind = "habitacion",
  isLoveHotelSubcategory = false,
  onClose,
  onCompressImage,
  onSubmit,
}: V16RoomModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [capacity, setCapacity] = useState(2);
  const [pricePerNight, setPricePerNight] = useState(100);
  const [quantity, setQuantity] = useState(1);
  const [roomNumber, setRoomNumber] = useState("");
  const [primaryImage, setPrimaryImage] = useState("");
  const [isActive, setIsActive] = useState(false); // V16: Estado inicial DESACTIVADA (Recomendado)
  const [unitKind, setUnitKind] = useState<V16UnitKind>(defaultUnitKind);
  const [spec, setSpec] = useState<V16UnitSpec>(() => createEmptyUnitSpec(defaultUnitKind));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (mode === "edit_section" && editingRoom) {
      const normalized = normalizeRoomV16Spec(editingRoom);
      setName(editingRoom.name || "");
      setDescription(editingRoom.description || "");
      setCapacity(Number(editingRoom.capacity || 2));
      setPricePerNight(Number(editingRoom.price_per_night || 100));
      setQuantity(Number(editingRoom.quantity || 1));
      setRoomNumber(editingRoom.room_number || "");
      setPrimaryImage(
        editingRoom.primary_image ||
          editingRoom.cover_image ||
          (Array.isArray(editingRoom.photos) ? editingRoom.photos[0] : "") ||
          ""
      );
      setIsActive(Boolean(editingRoom.is_active));
      setUnitKind(normalized.unitKind);
      setSpec(normalized);
    } else {
      const nextKind = defaultUnitKind || "habitacion";
      setName("");
      setDescription("");
      setCapacity(2);
      setPricePerNight(100);
      setQuantity(1);
      setRoomNumber("");
      setPrimaryImage("");
      setIsActive(false); // Regla estricta V16: siempre DESACTIVADA por defecto
      setUnitKind(nextKind);
      setSpec(createEmptyUnitSpec(nextKind));
    }
  }, [isOpen, mode, editingRoom, defaultUnitKind]);

  if (!isOpen || typeof document === "undefined") return null;

  const showSection = (key: V16RoomSectionKey) =>
    mode === "create" || !sectionToEdit || sectionToEdit === key;

  const toggleCode = (list: string[], code: string): string[] =>
    list.includes(code) ? list.filter((c) => c !== code) : [...list, code];

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await onCompressImage(file);
      setPrimaryImage(compressed);
    } catch {
      // noop
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (showSection("basic") && !name.trim()) {
      alert("Indica el nombre comercial de la habitación (C05.1).");
      return;
    }

    setSaving(true);
    try {
      let finalSpec = spec;
      if (mode === "edit_section" && editingRoom && sectionToEdit) {
        const existingSpec = normalizeRoomV16Spec(editingRoom);
        finalSpec = patchV16UnitSpecSection(existingSpec, sectionToEdit, spec);
      }

      await onSubmit({
        id: editingRoom?.id ?? null,
        name: name.trim() || editingRoom?.name || "Habitación",
        description,
        capacity: Number(capacity) || 2,
        price_per_night: Number(pricePerNight) || 100,
        quantity: Number(quantity) || 1,
        room_number: roomNumber,
        primary_image: primaryImage,
        is_active: isActive,
        unit_kind: unitKind,
        recamaras_count: 1,
        v16_unit_spec: {
          ...finalSpec,
          unitKind,
          recamarasCount: 1,
        },
        sectionEdited: mode === "edit_section" && sectionToEdit ? sectionToEdit : "full",
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const createButtonLabel =
    unitKind === "dormitorio"
      ? "CREAR DORMITORIO"
      : unitKind === "camarote"
        ? "CREAR CAMAROTE"
        : unitKind === "cabana"
          ? "CREAR CABAÑA / BUNGALOW"
          : "CREAR HABITACIÓN";

  const modalTitle =
    mode === "edit_section" && sectionToEdit
      ? SECTION_TITLES[sectionToEdit]
      : unitKind === "dormitorio"
        ? "Añadir Dormitorio (CS-03)"
        : unitKind === "camarote"
          ? "Añadir Camarote (CS-04)"
          : unitKind === "cabana"
            ? "Añadir Cabaña / Bungalow (CS-02)"
            : "Añadir Habitación (CS-01 · C05.1)";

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
          style={{ background: "linear-gradient(135deg, #0e011f 0%, #1a0533 55%, #9B00CC 100%)" }}
        >
          <div className="flex items-center gap-3 min-w-0 text-left">
            <div className="w-10 h-10 rounded-2xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0">
              <BedDouble className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#00C8D4] block">
                {mode === "edit_section"
                  ? `Edición Granular Parcial · ${editingRoom?.name || "Habitación"}`
                  : "Directrices V16 · Ficha de Habitación"}
              </span>
              <h3 className="font-serif font-bold text-lg text-white leading-tight truncate">
                {modalTitle}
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

        {/* Formulario */}
        <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6 text-left">
          {/* 1. INFORMACIÓN BÁSICA */}
          {showSection("basic") && (
            <section className="p-5 rounded-2xl bg-slate-50/90 border border-slate-200/90 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2.5">
                <span className="px-2 py-0.5 rounded bg-[#00C8D4] text-white text-[10px] font-black font-mono">
                  C05.1 · C05.5 · C05.6
                </span>
                <h4 className="text-sm font-serif font-bold text-slate-800">
                  Información Básica de la Habitación
                </h4>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-6">
                  <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                    C05.1 Nombre comercial de la Habitación *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Habitación Doble Deluxe Vista al Mar"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                    C05.5 Ocupación máxima *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={20}
                    value={capacity}
                    onChange={(e) => setCapacity(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                    C05.6 Tamaño en m² *
                  </label>
                  <input
                    type="number"
                    required
                    min={5}
                    max={1500}
                    value={spec.sizeSqm}
                    onChange={(e) =>
                      setSpec((prev) => ({ ...prev, sizeSqm: Math.max(0, Number(e.target.value) || 0) }))
                    }
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-[#00C8D4]"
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
                      className="w-full pl-8 pr-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-[#00C8D4]"
                    />
                  </div>
                </div>

                <div className="md:col-span-4">
                  <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                    Cantidad de habitaciones de este tipo *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                    Código / Números identificadores
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. Hab 101-108"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>

                <div className="md:col-span-12">
                  <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                    Descripción comercial de la habitación
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Detalles destacados sobre vistas, distribución o ambiente..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>
              </div>
            </section>
          )}

          {/* 2. CAMAS (C05.24 a C05.30 + C05.31) */}
          {showSection("beds") && (
            <section className="p-5 rounded-2xl bg-slate-50/90 border border-slate-200/90 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2.5">
                <span className="px-2 py-0.5 rounded bg-[#9B00CC] text-white text-[10px] font-black font-mono">
                  C05.24 – C05.31
                </span>
                <h4 className="text-sm font-serif font-bold text-slate-800">
                  Camas (indicar el número de camas de los distintos tipos)
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {V16_BED_NUMERIC_FIELDS.map((field) => (
                  <div
                    key={field.code}
                    className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-black font-mono text-[#9B00CC] block">
                        {field.code}
                      </span>
                      <span className="text-xs font-bold text-slate-700 leading-snug block">
                        {field.label}
                      </span>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={Number(spec.beds[field.key] || 0)}
                      onChange={(e) =>
                        setSpec((prev) => ({
                          ...prev,
                          beds: {
                            ...prev.beds,
                            [field.key]: Math.max(0, Number(e.target.value) || 0),
                          },
                        }))
                      }
                      className="w-16 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs font-black text-slate-800 shrink-0"
                    />
                  </div>
                ))}
              </div>

              {/* C05.31 Opción elegible por el huésped al reservar */}
              <div
                className={`p-4 rounded-2xl border-2 transition-all space-y-3 ${
                  spec.beds.c05_31_enabled
                    ? "bg-[#FF0096]/5 border-[#FF0096]"
                    : "bg-white border-slate-200"
                }`}
              >
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={spec.beds.c05_31_enabled}
                    onChange={(e) =>
                      setSpec((prev) => ({
                        ...prev,
                        beds: { ...prev.beds, c05_31_enabled: e.target.checked },
                      }))
                    }
                    className="mt-0.5 w-4 h-4 accent-[#FF0096]"
                  />
                  <div>
                    <span className="text-[10px] font-black font-mono text-[#FF0096] uppercase">
                      C05.31 · Opción configurable por el huésped en la reserva
                    </span>
                    <span className="block text-xs font-extrabold text-slate-800">
                      A elegir entre 2 camas individuales (indicar tamaño) o 1 cama doble (indicar tamaño)
                    </span>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Al activar esta casilla, el huésped podrá elegir su preferencia de camas durante la reserva y quedará registrada automáticamente en el pedido.
                    </p>
                  </div>
                </label>

                {spec.beds.c05_31_enabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#FF0096]/20">
                    <div>
                      <label className="block text-[10.5px] font-extrabold text-slate-600 mb-1">
                        Tamaño de las 2 camas individuales
                      </label>
                      <input
                        type="text"
                        placeholder="Ej. 1,00 x 2,00 m"
                        value={spec.beds.c05_31_single_size}
                        onChange={(e) =>
                          setSpec((prev) => ({
                            ...prev,
                            beds: { ...prev.beds, c05_31_single_size: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[10.5px] font-extrabold text-slate-600 mb-1">
                        Tamaño de la cama doble
                      </label>
                      <input
                        type="text"
                        placeholder="Ej. Queen 1,80 x 2,00 m o King 2,00 x 2,00 m"
                        value={spec.beds.c05_31_double_size}
                        onChange={(e) =>
                          setSpec((prev) => ({
                            ...prev,
                            beds: { ...prev.beds, c05_31_double_size: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
                      />
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* 3. EQUIPAMIENTO (C06.1.1 – C06.1.4) */}
          {showSection("equipment") && (
            <section className="p-5 rounded-2xl bg-slate-50/90 border border-slate-200/90 space-y-5">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#00C8D4] text-white flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <h4 className="text-sm font-serif font-bold text-slate-800">
                  Equipamiento de la Habitación (C06.1.1 – C06.1.4)
                </h4>
              </div>

              {V16_EQUIPAMIENTO_SECTIONS.map((grp) => {
                const visibleItems = grp.items.filter(
                  (it) => !it.loveHotelOnly || isLoveHotelSubcategory
                );
                return (
                  <div key={grp.code} className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black font-mono text-[#008f99] bg-[#00C8D4]/15 px-2 py-0.5 rounded">
                        {grp.code}
                      </span>
                      <span className="text-xs font-black uppercase tracking-wider text-slate-700">
                        {grp.title}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {visibleItems.map((it) => {
                        const checked = spec.equipmentCodes.includes(it.code);
                        return (
                          <label
                            key={it.code}
                            className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all select-none ${
                              checked
                                ? "bg-[#00C8D4]/10 border-[#00C8D4] text-slate-800"
                                : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setSpec((prev) => ({
                                  ...prev,
                                  equipmentCodes: toggleCode(prev.equipmentCodes, it.code),
                                }))
                              }
                              className="mt-0.5 w-4 h-4 accent-[#00C8D4] shrink-0"
                            />
                            <div className="min-w-0">
                              <span className="text-xs font-bold block leading-snug">{it.label}</span>
                              <span className="text-[9.5px] font-mono text-slate-400">{it.code}</span>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* 4. EXTERIORES PRIVADOS (C06.2.1 – C06.2.8) */}
          {showSection("exteriors") && (
            <section className="p-5 rounded-2xl bg-slate-50/90 border border-slate-200/90 space-y-3.5">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#9B00CC] text-white flex items-center justify-center">
                  <Sun className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h4 className="text-sm font-serif font-bold text-slate-800">
                    C06.2 · Exteriores Privados integrados en la unidad
                  </h4>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {V16_EXTERIORES_ITEMS.map((it) => {
                  const checked = spec.exteriorCodes.includes(it.code);
                  return (
                    <label
                      key={it.code}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all select-none ${
                        checked
                          ? "bg-[#9B00CC]/10 border-[#9B00CC] text-slate-800"
                          : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSpec((prev) => ({
                            ...prev,
                            exteriorCodes: toggleCode(prev.exteriorCodes, it.code),
                          }))
                        }
                        className="mt-0.5 w-4 h-4 accent-[#9B00CC] shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-bold block leading-snug">{it.label}</span>
                        <span className="text-[9.5px] font-mono text-slate-400">{it.code}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>
          )}

          {/* 5. BAÑO (C05.11 o C05.12 + C06.3.1 & C06.3.2) */}
          {showSection("bathroom") && (
            <section className="p-5 rounded-2xl bg-slate-50/90 border border-slate-200/90 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#00C8D4] text-white flex items-center justify-center">
                  <Bath className="w-4 h-4 text-white" />
                </div>
                <h4 className="text-sm font-serif font-bold text-slate-800">
                  Baño (C05.11 o C05.12 · C06.3.1 · C06.3.2)
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setSpec((prev) => ({
                      ...prev,
                      bathroom: { ...prev.bathroom, mode: "C05.11" },
                    }))
                  }
                  className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                    spec.bathroom.mode === "C05.11"
                      ? "bg-[#00C8D4]/10 border-[#00C8D4]"
                      : "bg-white border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black font-mono text-[#008f99]">C05.11</span>
                    {spec.bathroom.mode === "C05.11" && <Check className="w-4 h-4 text-[#00C8D4]" />}
                  </div>
                  <span className="text-xs font-extrabold text-slate-800 block mt-1">
                    Baño privado en habitación
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setSpec((prev) => ({
                      ...prev,
                      bathroom: {
                        ...prev.bathroom,
                        mode: "C05.12",
                        sharedRoomsCount: Math.max(2, prev.bathroom.sharedRoomsCount || 2),
                      },
                    }))
                  }
                  className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                    spec.bathroom.mode === "C05.12"
                      ? "bg-[#FF0096]/10 border-[#FF0096]"
                      : "bg-white border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black font-mono text-[#FF0096]">C05.12</span>
                    {spec.bathroom.mode === "C05.12" && <Check className="w-4 h-4 text-[#FF0096]" />}
                  </div>
                  <span className="text-xs font-extrabold text-slate-800 block mt-1">
                    Baño compartido con otras habitaciones (otros huéspedes)
                  </span>
                </button>
              </div>

              {spec.bathroom.mode === "C05.12" && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <label className="text-xs font-extrabold text-amber-900">
                    Número de habitaciones que comparten el baño:
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={50}
                    value={Number(spec.bathroom.sharedRoomsCount || 2)}
                    onChange={(e) =>
                      setSpec((prev) => ({
                        ...prev,
                        bathroom: {
                          ...prev.bathroom,
                          sharedRoomsCount: Math.max(2, Number(e.target.value) || 2),
                        },
                      }))
                    }
                    className="w-28 px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs font-black text-slate-800 text-center"
                  />
                </div>
              )}

              {(spec.bathroom.mode === "C05.11" || spec.bathroom.mode === "C05.12") && (
                <div className="space-y-4 pt-2">
                  <div>
                    <span className="text-xs font-black uppercase tracking-wider text-slate-700 block mb-2">
                      C06.3.1 · Amenidades de Baño (Privado o compartido)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {V16_BATH_AMENITIES_ITEMS.map((it) => {
                        const checked = spec.bathroom.amenityCodes.includes(it.code);
                        return (
                          <label
                            key={it.code}
                            className={`flex items-start gap-2 p-2.5 rounded-xl border cursor-pointer select-none ${
                              checked
                                ? "bg-[#00C8D4]/10 border-[#00C8D4] text-slate-800"
                                : "bg-white border-slate-200 text-slate-600"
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
                              className="mt-0.5 w-4 h-4 accent-[#00C8D4] shrink-0"
                            />
                            <div className="min-w-0">
                              <span className="text-xs font-bold block leading-snug">{it.label}</span>
                              <span className="text-[9.5px] font-mono text-slate-400">{it.code}</span>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <span className="text-xs font-black uppercase tracking-wider text-slate-700 block mb-2">
                      C06.3.2 · Baño Adaptado a personas de movilidad reducida (Privado o compartido)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {V16_BATH_ADAPTED_ITEMS.map((it) => {
                        const checked = spec.bathroom.adaptedCodes.includes(it.code);
                        return (
                          <label
                            key={it.code}
                            className={`flex items-start gap-2 p-2.5 rounded-xl border cursor-pointer select-none ${
                              checked
                                ? "bg-[#9B00CC]/10 border-[#9B00CC] text-slate-800"
                                : "bg-white border-slate-200 text-slate-600"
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
                              className="mt-0.5 w-4 h-4 accent-[#9B00CC] shrink-0"
                            />
                            <div className="min-w-0">
                              <span className="text-xs font-bold block leading-snug">{it.label}</span>
                              <span className="text-[9.5px] font-mono text-slate-400">{it.code}</span>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 6. COCINA PRIVADA (C05.18 + C05.23, C05.19 o Sin cocina + C06.3.3.1..14) */}
          {showSection("kitchen") && (
            <section className="p-5 rounded-2xl bg-slate-50/90 border border-slate-200/90 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#FF0096] text-white flex items-center justify-center">
                  <Utensils className="w-4 h-4 text-white" />
                </div>
                <h4 className="text-sm font-serif font-bold text-slate-800">
                  Indicar el tipo de Cocina (C05.18 · C05.19 · Sin cocina)
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: "C05.18" as const, code: "C05.18", label: "Cocina grande privada" },
                  { id: "C05.19" as const, code: "C05.19", label: "Mini cocina privada" },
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
                    className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                      spec.kitchen.mode === opt.id
                        ? "bg-[#FF0096]/10 border-[#FF0096]"
                        : "bg-white border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black font-mono text-[#FF0096]">
                        {opt.code}
                      </span>
                      {spec.kitchen.mode === opt.id && <Check className="w-4 h-4 text-[#FF0096]" />}
                    </div>
                    <span className="text-xs font-extrabold text-slate-800 block mt-1">
                      {opt.label}
                    </span>
                  </button>
                ))}
              </div>

              {spec.kitchen.mode === "C05.18" && (
                <div className="p-3.5 rounded-xl bg-white border border-[#FF0096]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <label className="text-xs font-extrabold text-slate-800">
                    C05.23 Tamaño de la cocina en m²:
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={500}
                    value={Number(spec.kitchen.sizeSqm || 12)}
                    onChange={(e) =>
                      setSpec((prev) => ({
                        ...prev,
                        kitchen: {
                          ...prev.kitchen,
                          sizeSqm: Math.max(1, Number(e.target.value) || 1),
                        },
                      }))
                    }
                    className="w-28 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-800 text-center"
                  />
                </div>
              )}

              {(spec.kitchen.mode === "C05.18" || spec.kitchen.mode === "C05.19") && (
                <div className="space-y-2.5 pt-2">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                    C06.3.3 · Amenidades en Cocina (C06.3.3.1 – C06.3.3.14)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {V16_KITCHEN_AMENITIES_ITEMS.map((it) => {
                      const checked = spec.kitchen.amenityCodes.includes(it.code);
                      return (
                        <label
                          key={it.code}
                          className={`flex items-start gap-2 p-2.5 rounded-xl border cursor-pointer select-none ${
                            checked
                              ? "bg-[#FF0096]/10 border-[#FF0096] text-slate-800"
                              : "bg-white border-slate-200 text-slate-600"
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
                            className="mt-0.5 w-4 h-4 accent-[#FF0096] shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="text-xs font-bold block leading-snug">{it.label}</span>
                            <span className="text-[9.5px] font-mono text-slate-400">{it.code}</span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 7. ESTADO / CONFIGURACIÓN Y FOTO PRINCIPAL */}
          {showSection("status") && (
            <section className="p-5 rounded-2xl bg-slate-50/90 border border-slate-200/90 space-y-4">
              {mode === "edit_section" && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                      Tarifa base (USD)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={pricePerNight}
                      onChange={(e) => setPricePerNight(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                      Cantidad de habitaciones
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
                      Código / Números
                    </label>
                    <input
                      type="text"
                      value={roomNumber}
                      onChange={(e) => setRoomNumber(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
                    />
                  </div>
                </div>
              )}

              {/* Fotografía Principal */}
              <div className="space-y-2.5">
                <label className="block text-[11px] font-extrabold text-slate-600">
                  Fotografía principal de la habitación
                </label>
                {primaryImage && (
                  <div className="rounded-xl overflow-hidden h-36 max-w-sm border border-slate-200">
                    <img src={primaryImage} alt="Vista previa" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-xl">
                  <label className="flex items-center justify-center gap-2 py-2.5 px-4 bg-[#00C8D4]/15 hover:bg-[#00C8D4]/25 border border-[#00C8D4]/40 rounded-xl text-xs font-extrabold text-[#008f99] cursor-pointer">
                    <Upload className="w-4 h-4" />
                    <span>Subir imagen</span>
                    <input type="file" accept="image/*" onChange={handleImageFile} className="hidden" />
                  </label>
                  <input
                    type="url"
                    placeholder="O pega URL de imagen..."
                    value={primaryImage.startsWith("data:") ? "" : primaryImage}
                    onChange={(e) => setPrimaryImage(e.target.value)}
                    className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-600"
                  />
                </div>
              </div>

              {/* Estado inicial DESACTIVADA (Recomendado) */}
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-black text-amber-900 uppercase block">
                    ESTADO INICIAL: {isActive ? "ACTIVADA" : "DESACTIVADA (RECOMENDADO)"}
                  </span>
                  <span className="text-[11px] text-amber-700 font-semibold block">
                    Recuerda activar la habitación cuando esté lista para ser visible en el catálogo público.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsActive((prev) => !prev)}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase cursor-pointer transition-colors shrink-0 ${
                    isActive
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                  }`}
                >
                  {isActive ? "ACTIVADA" : "DESACTIVADA"}
                </button>
              </div>
            </section>
          )}

          {/* Footer CTA */}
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
                {saving
                  ? "Guardando..."
                  : mode === "edit_section"
                    ? "GUARDAR SECCIÓN"
                    : createButtonLabel}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
