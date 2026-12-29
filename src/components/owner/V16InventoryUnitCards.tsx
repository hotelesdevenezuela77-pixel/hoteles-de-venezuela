import React from "react";
import {
  Edit3,
  Trash2,
  CheckCircle,
  XCircle,
  BedDouble,
  Bath,
  Utensils,
  Sparkles,
  Sun,
  SlidersHorizontal,
  Plus,
} from "lucide-react";
import {
  V16_BED_NUMERIC_FIELDS,
  getV16UnitTagLabel,
  normalizeRoomV16Spec,
  type V16RoomSectionKey,
  type V16SuiteRecamaraSpec,
} from "@/lib/v16UnitsCatalog";
import type { SuiteSubPanelMode } from "./V16SuiteModal";

interface V16InventoryUnitCardProps {
  room: any;
  onToggleActive: (room: any) => void;
  onDeleteRoom: (roomId: number) => void;
  onEditRoomSection: (room: any, section: V16RoomSectionKey) => void;
  onDeleteRoomBathroom: (room: any) => void;
  onDeleteRoomKitchen: (room: any) => void;
  onOpenSuitePanel: (room: any, panel: SuiteSubPanelMode, recamaraId?: string | null) => void;
  onDeleteSuiteRecamara: (room: any, recamaraId: string) => void;
  gallerySlot: React.ReactNode;
}

export function V16InventoryUnitCard({
  room,
  onToggleActive,
  onDeleteRoom,
  onEditRoomSection,
  onDeleteRoomBathroom,
  onDeleteRoomKitchen,
  onOpenSuitePanel,
  onDeleteSuiteRecamara,
  gallerySlot,
}: V16InventoryUnitCardProps) {
  const spec = normalizeRoomV16Spec(room);
  const isSuite = spec.unitKind === "suite";

  const activeBedsSummary = V16_BED_NUMERIC_FIELDS.filter(
    (f) => Number(spec.beds[f.key] || 0) > 0
  ).map((f) => `${Number(spec.beds[f.key])}× ${f.code} ${f.label.split("(")[0].trim()}`);

  const isIndividualSuiteBath =
    spec.bathroom.mode === "C05.15" &&
    spec.bathroom.suiteBathAmenityScope === "individual_per_recamara";

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-6 text-left">
      {/* Cabecera Común: C05.1 o C05.2 + ACTIVAR/DESACTIVAR + ELIMINAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-xs"
            style={{
              background: isSuite
                ? "linear-gradient(135deg, #9B00CC 0%, #FF0096 100%)"
                : "linear-gradient(135deg, #00C8D4 0%, #00A8C8 100%)",
            }}
          >
            <BedDouble className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                  isSuite ? "bg-[#9B00CC] text-white" : "bg-[#00C8D4] text-white"
                }`}
              >
                {isSuite ? "Ficha de Suite · C05.2" : "Ficha de Habitación · C05.1"}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase text-white ${
                  room.is_active ? "bg-emerald-500" : "bg-[#FF0096]"
                }`}
              >
                {room.is_active ? "Activa" : "Desactivada"}
              </span>
            </div>
            <h4 className="font-serif font-bold text-lg text-slate-800 mt-1 break-words">
              {room.name}
            </h4>
            <p className="text-xs text-slate-500 font-semibold">
              Tarifa: <strong className="text-[#FF0096]">${Number(room.price_per_night || 0)} USD</strong> ·
              Ocupación (C05.5): <strong>{Number(room.capacity || 2)} pers.</strong> ·
              Tamaño (C05.6): <strong>{spec.sizeSqm} m²</strong> ·
              Stock: <strong>{Number(room.quantity || 1)}</strong>
              {isSuite ? ` · Recámaras (C05.7): ${spec.recamarasCount}` : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onToggleActive(room)}
            className={`px-3.5 py-2 rounded-xl text-xs font-black text-white flex items-center gap-1.5 cursor-pointer shadow-2xs ${
              room.is_active ? "bg-amber-500 hover:bg-amber-600" : "bg-emerald-500 hover:bg-emerald-600"
            }`}
          >
            {room.is_active ? (
              <>
                <XCircle className="w-3.5 h-3.5 text-white" />
                <span>Desactivar</span>
              </>
            ) : (
              <>
                <CheckCircle className="w-3.5 h-3.5 text-white" />
                <span>Activar</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => onDeleteRoom(Number(room.id))}
            className="px-3.5 py-2 rounded-xl bg-[#FF0096] hover:bg-[#e00084] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <Trash2 className="w-3.5 h-3.5 text-white" />
            <span>Eliminar</span>
          </button>
        </div>
      </div>

      {/* Cuerpo Principal: Secciones V16 a la izquierda + Galería Fotográfica a la derecha */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3.5">
          {!isSuite ? (
            <>
              {/* FICHA DE HABITACIÓN — 7 SECCIONES CON GUARDADO PARCIAL GRANULAR */}
              {/* 1. Información Básica */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
                <div className="min-w-0 text-xs">
                  <span className="text-[10px] font-black uppercase text-[#008f99] block">
                    1. Información Básica (C05.1 · C05.5 · C05.6)
                  </span>
                  <p className="font-bold text-slate-700 mt-0.5">
                    {room.name} · Máx. {room.capacity} huéspedes · {spec.sizeSqm} m²
                  </p>
                  {room.description && (
                    <p className="text-slate-500 mt-0.5 line-clamp-2">{room.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onEditRoomSection(room, "basic")}
                  className="px-3 py-1.5 rounded-xl bg-[#00C8D4] hover:bg-[#00b0bd] text-white text-[10.5px] font-black flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Edit3 className="w-3 h-3 text-white" />
                  <span>Editar</span>
                </button>
              </div>

              {/* 2. Camas */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
                <div className="min-w-0 text-xs">
                  <span className="text-[10px] font-black uppercase text-[#9B00CC] block">
                    2. Camas (C05.24 – C05.31)
                  </span>
                  <p className="font-semibold text-slate-700 mt-0.5">
                    {activeBedsSummary.length > 0
                      ? activeBedsSummary.join(" · ")
                      : "Sin configuración numérica de camas aún"}
                  </p>
                  {spec.beds.c05_31_enabled && (
                    <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-[#FF0096]/15 text-[#FF0096] text-[10px] font-black">
                      C05.31 Activa: 2 ind. ({spec.beds.c05_31_single_size}) o 1 doble ({spec.beds.c05_31_double_size})
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onEditRoomSection(room, "beds")}
                  className="px-3 py-1.5 rounded-xl bg-[#9B00CC] hover:bg-[#8200ad] text-white text-[10.5px] font-black flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Edit3 className="w-3 h-3 text-white" />
                  <span>Editar</span>
                </button>
              </div>

              {/* 3. Equipamiento */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
                <div className="min-w-0 text-xs flex-1">
                  <span className="text-[10px] font-black uppercase text-[#008f99] flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    <span>3. Equipamiento de la Habitación (C06.1.1 – C06.1.4)</span>
                  </span>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {spec.equipmentCodes.length === 0 ? (
                      <span className="text-slate-400">Sin equipamiento seleccionado</span>
                    ) : (
                      spec.equipmentCodes.slice(0, 8).map((c) => (
                        <span
                          key={c}
                          className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-slate-700"
                        >
                          {getV16UnitTagLabel(c)}
                        </span>
                      ))
                    )}
                    {spec.equipmentCodes.length > 8 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#00C8D4]/15 text-[#008f99] text-[10px] font-black">
                        +{spec.equipmentCodes.length - 8} más
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onEditRoomSection(room, "equipment")}
                  className="px-3 py-1.5 rounded-xl bg-[#00C8D4] hover:bg-[#00b0bd] text-white text-[10.5px] font-black flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Edit3 className="w-3 h-3 text-white" />
                  <span>Editar</span>
                </button>
              </div>

              {/* 4. Exteriores Privados */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
                <div className="min-w-0 text-xs flex-1">
                  <span className="text-[10px] font-black uppercase text-[#9B00CC] flex items-center gap-1">
                    <Sun className="w-3 h-3" />
                    <span>4. Exteriores Privados (C06.2.1 – C06.2.8)</span>
                  </span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {spec.exteriorCodes.length === 0 ? (
                      <span className="text-slate-400">Sin exteriores privados configurados</span>
                    ) : (
                      spec.exteriorCodes.map((c) => (
                        <span
                          key={c}
                          className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-slate-700"
                        >
                          {getV16UnitTagLabel(c)}
                        </span>
                      ))
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onEditRoomSection(room, "exteriors")}
                  className="px-3 py-1.5 rounded-xl bg-[#9B00CC] hover:bg-[#8200ad] text-white text-[10.5px] font-black flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Edit3 className="w-3 h-3 text-white" />
                  <span>Editar</span>
                </button>
              </div>

              {/* 5. Baño (Privado o Compartido + Eliminar) */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
                <div className="min-w-0 text-xs flex-1">
                  <span className="text-[10px] font-black uppercase text-[#008f99] flex items-center gap-1">
                    <Bath className="w-3 h-3" />
                    <span>
                      5.{" "}
                      {spec.bathroom.mode === "C05.12"
                        ? `Baño Compartido (${spec.bathroom.sharedRoomsCount || 2} habitaciones · C05.12)`
                        : spec.bathroom.mode === "C05.11"
                          ? "Baño Privado en Habitación (C05.11)"
                          : "Baño sin configurar"}
                    </span>
                  </span>
                  <p className="text-slate-600 font-semibold mt-0.5">
                    C06.3.1: {spec.bathroom.amenityCodes.length} amenidades · C06.3.2 PMR:{" "}
                    {spec.bathroom.adaptedCodes.length}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditRoomSection(room, "bathroom")}
                    className="px-3 py-1.5 rounded-xl bg-[#00C8D4] hover:bg-[#00b0bd] text-white text-[10.5px] font-black flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3 text-white" />
                    <span>Editar</span>
                  </button>
                  {spec.bathroom.mode !== "none" && (
                    <button
                      type="button"
                      onClick={() => onDeleteRoomBathroom(room)}
                      className="px-2.5 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 text-[10.5px] font-black cursor-pointer"
                    >
                      Eliminar
                    </button>
                  )}
                </div>
              </div>

              {/* 6. Cocina (C05.18 / C05.19 / Sin cocina + Eliminar) */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
                <div className="min-w-0 text-xs flex-1">
                  <span className="text-[10px] font-black uppercase text-[#FF0096] flex items-center gap-1">
                    <Utensils className="w-3 h-3" />
                    <span>
                      6.{" "}
                      {spec.kitchen.mode === "C05.18"
                        ? `Cocina Grande Privada (C05.18 · ${spec.kitchen.sizeSqm || 0} m²)`
                        : spec.kitchen.mode === "C05.19"
                          ? "Mini Cocina Privada (C05.19)"
                          : "Sin cocina"}
                    </span>
                  </span>
                  <p className="text-slate-600 font-semibold mt-0.5">
                    C06.3.3: {spec.kitchen.amenityCodes.length} / 14 equipamientos
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditRoomSection(room, "kitchen")}
                    className="px-3 py-1.5 rounded-xl bg-[#FF0096] hover:bg-[#e00084] text-white text-[10.5px] font-black flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3 text-white" />
                    <span>Editar</span>
                  </button>
                  {spec.kitchen.mode !== "none" && (
                    <button
                      type="button"
                      onClick={() => onDeleteRoomKitchen(room)}
                      className="px-2.5 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 text-[10.5px] font-black cursor-pointer"
                    >
                      Eliminar
                    </button>
                  )}
                </div>
              </div>

              {/* 7. Estado / Configuración */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                <div className="min-w-0 text-xs">
                  <span className="text-[10px] font-black uppercase text-slate-600 flex items-center gap-1">
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>7. Estado, Tarifa y Configuración Operativa</span>
                  </span>
                  <p className="text-slate-600 font-semibold mt-0.5">
                    Estado: {room.is_active ? "Activa" : "Desactivada"} · Código: {room.room_number || "N/A"} · ${room.price_per_night} USD
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onEditRoomSection(room, "status")}
                  className="px-3 py-1.5 rounded-xl bg-[#0e011f] hover:bg-[#1a0533] text-white text-[10.5px] font-black flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Edit3 className="w-3 h-3 text-[#00C8D4]" />
                  <span>Editar</span>
                </button>
              </div>
            </>
          ) : (
            <>
              {/* FICHA DE SUITE — 4 ACCIONES + BAÑO + COCINA + FICHAS DE RECÁMARA ANIDADAS */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => onOpenSuitePanel(room, "edit_basic")}
                  className="px-3 py-2 rounded-xl bg-[#0e011f] text-white text-[10.5px] font-black uppercase flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3 h-3 text-[#00C8D4]" />
                  <span>Editar</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSuitePanel(room, "bathroom")}
                  className="px-3 py-2 rounded-xl bg-[#00C8D4] text-white text-[10.5px] font-black uppercase flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Bath className="w-3 h-3 text-white" />
                  <span>Añadir Baño</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSuitePanel(room, "kitchen")}
                  className="px-3 py-2 rounded-xl bg-[#FF0096] text-white text-[10.5px] font-black uppercase flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Utensils className="w-3 h-3 text-white" />
                  <span>Añadir Cocina</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSuitePanel(room, "recamara")}
                  className="px-3 py-2 rounded-xl bg-[#9B00CC] text-white text-[10.5px] font-black uppercase flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3 text-white" />
                  <span>Añadir Recámara</span>
                </button>
              </div>

              {/* Baño de Suite */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="text-[10px] font-black uppercase text-[#008f99] block">
                    Baño de la Suite (C05.14 · C05.15)
                  </span>
                  <span className="font-bold text-slate-700">
                    {spec.bathroom.mode === "C05.14"
                      ? `C05.14 Un baño por todas las recámaras · ${spec.bathroom.amenityCodes.length} amenidades`
                      : spec.bathroom.mode === "C05.15"
                        ? isIndividualSuiteBath
                          ? "C05.15 Un baño por recámara · Amenidades individualizadas por recámara"
                          : `C05.15 Un baño por recámara · Mismas amenidades (${spec.bathroom.amenityCodes.length})`
                        : "Sin baño configurado"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenSuitePanel(room, "bathroom")}
                  className="px-2.5 py-1.5 rounded-lg bg-[#00C8D4] text-white text-[10px] font-black cursor-pointer shrink-0"
                >
                  Editar
                </button>
              </div>

              {/* Cocina de Suite */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="text-[10px] font-black uppercase text-[#FF0096] block">
                    Cocina de la Suite (C05.21 · C05.22 · C05.23)
                  </span>
                  <span className="font-bold text-slate-700">
                    {spec.kitchen.mode === "C05.21"
                      ? `C05.21 Cocina grande común (${spec.kitchen.sizeSqm || 0} m² · ${spec.kitchen.amenityCodes.length} amenidades)`
                      : spec.kitchen.mode === "C05.22"
                        ? `C05.22 Mini cocina en recámaras ${(spec.kitchen.miniKitchenRecamaras || []).join(", ") || "por definir"} (${spec.kitchen.amenityCodes.length} amenidades)`
                        : "Sin cocina configurada"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenSuitePanel(room, "kitchen")}
                  className="px-2.5 py-1.5 rounded-lg bg-[#FF0096] text-white text-[10px] font-black cursor-pointer shrink-0"
                >
                  Editar
                </button>
              </div>

              {/* Fichas de Recámara Anidadas */}
              <div className="space-y-2.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 block">
                  Fichas de Recámara ({spec.recamaras.length})
                </span>
                {spec.recamaras.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500 text-center">
                    No hay recámaras registradas aún. Pulsa <strong>AÑADIR RECÁMARA</strong> para agregar Recámara 1, Recámara 2, etc.
                  </div>
                ) : (
                  spec.recamaras.map((rec: V16SuiteRecamaraSpec) => (
                    <div
                      key={rec.id}
                      className="p-3.5 rounded-2xl bg-purple-50/40 border border-[#9B00CC]/25 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black uppercase">
                            {rec.name}
                          </span>
                          <span className="font-bold text-slate-700">
                            C05.5: {rec.maxOccupancy} pers. · C05.6: {rec.sizeSqm} m²
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenSuitePanel(room, "recamara", rec.id)}
                            className="px-2.5 py-1 rounded-lg bg-[#00C8D4] text-white text-[10px] font-black cursor-pointer"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSuiteRecamara(room, rec.id)}
                            className="px-2.5 py-1 rounded-lg bg-[#FF0096] text-white text-[10px] font-black cursor-pointer"
                          >
                            Eliminar
                          </button>
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-600 space-y-0.5">
                        <p>
                          <strong>Equipamiento / Exteriores:</strong> {rec.equipmentCodes.length} equip. ·{" "}
                          {rec.exteriorCodes.length} ext.
                          {rec.hasMiniKitchen ? " · Mini cocina privada" : ""}
                        </p>
                        {rec.beds?.c05_31_enabled && (
                          <p className="text-[#FF0096] font-bold">
                            C05.31 Elegible al reservar: 2 ind. ({rec.beds.c05_31_single_size}) o 1 doble ({rec.beds.c05_31_double_size})
                          </p>
                        )}
                        {isIndividualSuiteBath && (
                          <p className="text-[#008f99] font-bold">
                            Baño privado en recámara: {rec.privateBathroom?.amenityCodes.length || 0} amenidades ·{" "}
                            {rec.privateBathroom?.adaptedCodes.length || 0} PMR
                          </p>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>

        {/* Columna derecha: Galería Fotográfica existente */}
        <div className="lg:col-span-5">{gallerySlot}</div>
      </div>
    </div>
  );
}
