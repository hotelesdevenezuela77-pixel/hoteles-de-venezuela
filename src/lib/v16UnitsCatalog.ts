// =============================================================================
// CATÁLOGO Y MODELO JSONB V16 PARA HABITACIONES (C05.1), SUITES (C05.2) Y RECÁMARAS
// Categoría CS-01 y compatibilidad total con DOC 77 V16_2
// =============================================================================

import type { V16UnitKind } from "./v16PortfolioService";

export interface V16TagItem {
  code: string;
  label: string;
  loveHotelOnly?: boolean;
}

export interface V16TagSection {
  code: string;
  title: string;
  items: V16TagItem[];
}

export const V16_BED_NUMERIC_FIELDS: Array<{
  code: "C05.24" | "C05.25" | "C05.26" | "C05.27" | "C05.28" | "C05.29" | "C05.30";
  key: keyof V16BedsConfig;
  label: string;
}> = [
  { code: "C05.24", key: "c05_24", label: "Número de camas individuales (2,00 x De 1,00 a 1,35 m)" },
  { code: "C05.25", key: "c05_25", label: "Número de camas doble King Size (2,00 x 2,00 m)" },
  { code: "C05.26", key: "c05_26", label: "Número de camas doble Queen Size (2,00 x 1,80 m)" },
  { code: "C05.27", key: "c05_27", label: "Número de camas doble Full Size (2,00 x 1,50 m)" },
  { code: "C05.28", key: "c05_28", label: "Número de Literas (2 camas de aprox. 1,90 x 0,90m)" },
  { code: "C05.29", key: "c05_29", label: "Número de Sofás-cama individuales" },
  { code: "C05.30", key: "c05_30", label: "Número de Sofás-cama dobles" },
];

export const V16_EQUIPAMIENTO_SECTIONS: V16TagSection[] = [
  {
    code: "C06.1.1",
    title: "Descanso y Confort",
    items: [
      { code: "C06.1.1.1", label: "Ropa de cama" },
      { code: "C06.1.1.2", label: "Almohadas a la carta" },
      { code: "C06.1.1.3", label: "Armario" },
      { code: "C06.1.1.4", label: "Walk-in closet" },
      { code: "C06.1.1.5", label: "Perchero" },
      { code: "C06.1.1.6", label: "Mosquitera" },
      { code: "C06.1.1.7", label: "Insonorización" },
      { code: "C06.1.1.8", label: "Cortinas opacas / persianas" },
      { code: "C06.1.1.9", label: "Plancha / Utensilios de planchado" },
      { code: "C06.1.1.10", label: "Suelo de cerámica" },
      { code: "C06.1.1.11", label: "Suelo de madera / parquet" },
      { code: "C06.1.1.12", label: "Suelo de Moqueta hipoalergénica" },
      { code: "C06.1.1.13", label: "Tendedero de ropa" },
      { code: "C06.1.1.14", label: "Habitaciones sin humo" },
      { code: "C06.1.1.15", label: "Fruta de cortesía" },
      { code: "C06.1.1.16", label: "Vino/Champagne de cortesía" },
    ],
  },
  {
    code: "C06.1.2",
    title: "Climatización y Suministros (Privado)",
    items: [
      { code: "C06.1.2.1", label: "Aire Acondicionado" },
      { code: "C06.1.2.2", label: "Calefacción" },
      { code: "C06.1.2.3", label: "Chimenea eléctrica" },
      { code: "C06.1.2.4", label: "Ventiladores de techo" },
      { code: "C06.1.2.5", label: "Enchufe cerca de la cama" },
      { code: "C06.1.2.6", label: "Cargadores USB integrados" },
    ],
  },
  {
    code: "C06.1.3",
    title: "Tecnología y Entretenimiento (Privado)",
    items: [
      { code: "C06.1.3.1", label: "TV pantalla plana" },
      { code: "C06.1.3.2", label: "Servicios de streaming (Netflix, HBO, etc.)" },
      { code: "C06.1.3.3", label: "Altavoces Bluetooth" },
      { code: "C06.1.3.4", label: "Consola de videojuegos" },
      { code: "C06.1.3.5", label: "Canales por cable" },
      { code: "C06.1.3.6", label: "Canales vía satélite" },
      { code: "C06.1.3.7", label: "Canales de pago" },
      { code: "C06.1.3.8", label: "Canales de contenido adultos (X/Erótico) incluido (Love hotels)", loveHotelOnly: true },
    ],
  },
  {
    code: "C06.1.4",
    title: "Zona de Trabajo y Estar (Privado)",
    items: [
      { code: "C06.1.4.1", label: "Escritorio" },
      { code: "C06.1.4.2", label: "Silla ergonómica" },
      { code: "C06.1.4.3", label: "Sofá" },
      { code: "C06.1.4.4", label: "Zona de estar" },
      { code: "C06.1.4.5", label: "Caja fuerte (tamaño Laptop/Portátil)" },
      { code: "C06.1.4.6", label: "Caja fuerte (pequeña)" },
    ],
  },
];

export const V16_EXTERIORES_ITEMS: V16TagItem[] = [
  { code: "C06.2.1", label: "Balcón" },
  { code: "C06.2.2", label: "Terraza privada" },
  { code: "C06.2.3", label: "Terraza privada cubierta (o semicubierta)" },
  { code: "C06.2.4", label: "Patio interior privado" },
  { code: "C06.2.5", label: "Jardín privado" },
  { code: "C06.2.6", label: "Barbacoa privada" },
  { code: "C06.2.7", label: "Mobiliario exterior privado" },
  { code: "C06.2.8", label: "Terraza con Jacuzzi/piscina privada sin visibilidad exterior (pantallas opacas)" },
];

export const V16_BATH_AMENITIES_ITEMS: V16TagItem[] = [
  { code: "C06.3.1.1", label: "Papel higiénico" },
  { code: "C06.3.1.2", label: "Dispensador de Papel de manos" },
  { code: "C06.3.1.3", label: "Toallas en baño" },
  { code: "C06.3.1.4", label: "Toallas en habitación (baño compartido)" },
  { code: "C06.3.1.5", label: "Ducha ras de suelo" },
  { code: "C06.3.1.6", label: "Bañera profunda" },
  { code: "C06.3.1.7", label: "Jacuzzis/hidromasaje privado" },
  { code: "C06.3.1.8", label: "Secador de pelo" },
  { code: "C06.3.1.9", label: "Albornoz" },
  { code: "C06.3.1.10", label: "Zapatillas" },
  { code: "C06.3.1.11", label: "Artículos de aseo gratuitos" },
  { code: "C06.3.1.12", label: "Bidet" },
  { code: "C06.3.1.13", label: "Ducha higiénica" },
  { code: "C06.3.1.14", label: "Toallero eléctrico calefactado" },
];

export const V16_BATH_ADAPTED_ITEMS: V16TagItem[] = [
  { code: "C06.3.2.1", label: "Lavamanos más bajo" },
  { code: "C06.3.2.2", label: "WC elevado" },
  { code: "C06.3.2.3", label: "WC con barras de apoyo" },
  { code: "C06.3.2.4", label: "Ducha adaptada para sillas de ruedas" },
  { code: "C06.3.2.5", label: "Bañera a ras de suelo adaptada con silla" },
  { code: "C06.3.2.6", label: "Cuerda de emergencia en el baño" },
  { code: "C06.3.2.7", label: "Señalización en braille" },
  { code: "C06.3.2.8", label: "Guiado auditivo" },
];

export const V16_KITCHEN_AMENITIES_ITEMS: V16TagItem[] = [
  { code: "C06.3.3.1", label: "Mesa de comedor" },
  { code: "C06.3.3.2", label: "Cafetera" },
  { code: "C06.3.3.3", label: "Tostadora" },
  { code: "C06.3.3.4", label: "Hervidor eléctrico" },
  { code: "C06.3.3.5", label: "Placa vitro de cocina" },
  { code: "C06.3.3.6", label: "Microondas" },
  { code: "C06.3.3.7", label: "Horno" },
  { code: "C06.3.3.8", label: "Nevera completa" },
  { code: "C06.3.3.9", label: "Nevera/minibar" },
  { code: "C06.3.3.10", label: "Lavavajillas" },
  { code: "C06.3.3.11", label: "Lavadora" },
  { code: "C06.3.3.12", label: "Utensilios de cocina" },
  { code: "C06.3.3.13", label: "Vajilla" },
  { code: "C06.3.3.14", label: "Productos de limpieza" },
];

const ALL_UNIT_TAG_LABELS: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const s of V16_EQUIPAMIENTO_SECTIONS) {
    for (const i of s.items) map[i.code] = i.label;
  }
  for (const i of V16_EXTERIORES_ITEMS) map[i.code] = i.label;
  for (const i of V16_BATH_AMENITIES_ITEMS) map[i.code] = i.label;
  for (const i of V16_BATH_ADAPTED_ITEMS) map[i.code] = i.label;
  for (const i of V16_KITCHEN_AMENITIES_ITEMS) map[i.code] = i.label;
  return map;
})();

export function getV16UnitTagLabel(code: string): string {
  return ALL_UNIT_TAG_LABELS[code] || code;
}

export interface V16BedsConfig {
  c05_24: number; // individuales
  c05_25: number; // King
  c05_26: number; // Queen
  c05_27: number; // Full
  c05_28: number; // Literas
  c05_29: number; // Sofá-cama individual
  c05_30: number; // Sofá-cama doble
  c05_31_enabled: boolean;
  c05_31_single_size: string;
  c05_31_double_size: string;
}

export interface V16BathroomConfig {
  mode: "C05.11" | "C05.12" | "C05.14" | "C05.15" | "none";
  sharedRoomsCount?: number; // cuando es C05.12
  suiteBathAmenityScope?: "same_for_all" | "individual_per_recamara"; // cuando es C05.15
  amenityCodes: string[]; // C06.3.1.*
  adaptedCodes: string[]; // C06.3.2.*
}

export interface V16KitchenConfig {
  mode: "C05.18" | "C05.19" | "C05.21" | "C05.22" | "none";
  sizeSqm?: number; // C05.23 cuando es C05.18 o C05.21
  miniKitchenRecamaras?: number[]; // índices 1-based cuando es C05.22
  amenityCodes: string[]; // C06.3.3.1..14
}

export interface V16SuiteRecamaraSpec {
  id: string;
  index: number; // 1, 2, 3...
  name: string; // "Recámara 1", "Recámara 2"...
  maxOccupancy: number; // C05.5
  sizeSqm: number; // C05.6
  beds: V16BedsConfig;
  equipmentCodes: string[]; // C06.1.1..C06.1.4
  exteriorCodes: string[]; // C06.2.1..C06.2.8
  hasMiniKitchen?: boolean;
  kitchenAmenityCodes?: string[];
  privateBathroom?: {
    amenityCodes: string[]; // C06.3.1.*
    adaptedCodes: string[]; // C06.3.2.*
  } | null;
  photos?: string[];
}

export interface V16UnitSpec {
  schemaVersion: "V16_2";
  unitKind: V16UnitKind;
  sizeSqm: number; // C05.6
  recamarasCount: number; // C05.7 (para suites) o 1 (para habitación)
  beds: V16BedsConfig;
  equipmentCodes: string[]; // C06.1.1..C06.1.4
  exteriorCodes: string[]; // C06.2.1..C06.2.8
  bathroom: V16BathroomConfig;
  kitchen: V16KitchenConfig;
  recamaras: V16SuiteRecamaraSpec[];
}

export type V16RoomSectionKey =
  | "basic"
  | "beds"
  | "equipment"
  | "exteriors"
  | "bathroom"
  | "kitchen"
  | "status";

export function createEmptyBedsConfig(): V16BedsConfig {
  return {
    c05_24: 0,
    c05_25: 0,
    c05_26: 0,
    c05_27: 0,
    c05_28: 0,
    c05_29: 0,
    c05_30: 0,
    c05_31_enabled: false,
    c05_31_single_size: "1,00 x 2,00 m",
    c05_31_double_size: "Queen 1,80 x 2,00 m",
  };
}

export function createEmptyUnitSpec(unitKind: V16UnitKind = "habitacion"): V16UnitSpec {
  const isSuite = unitKind === "suite";
  return {
    schemaVersion: "V16_2",
    unitKind,
    sizeSqm: isSuite ? 60 : 28,
    recamarasCount: isSuite ? 2 : 1,
    beds: createEmptyBedsConfig(),
    equipmentCodes: [],
    exteriorCodes: [],
    bathroom: {
      mode: isSuite ? "none" : "C05.11",
      sharedRoomsCount: 2,
      suiteBathAmenityScope: "same_for_all",
      amenityCodes: [],
      adaptedCodes: [],
    },
    kitchen: {
      mode: "none",
      sizeSqm: 12,
      miniKitchenRecamaras: [],
      amenityCodes: [],
    },
    recamaras: [],
  };
}

export function createEmptyRecamaraSpec(index: number): V16SuiteRecamaraSpec {
  return {
    id: `recamara_${Date.now()}_${index}`,
    index,
    name: `Recámara ${index}`,
    maxOccupancy: 2,
    sizeSqm: 24,
    beds: createEmptyBedsConfig(),
    equipmentCodes: [],
    exteriorCodes: [],
    hasMiniKitchen: false,
    kitchenAmenityCodes: [],
    privateBathroom: {
      amenityCodes: [],
      adaptedCodes: [],
    },
    photos: [],
  };
}

export function normalizeRoomV16Spec(room: any): V16UnitSpec {
  const inferredKind: V16UnitKind =
    room?.v16_unit_spec?.unitKind ||
    room?.unit_kind ||
    (String(room?.name || "").toLowerCase().includes("suite") ? "suite" : "habitacion");

  const base = createEmptyUnitSpec(inferredKind);
  const raw = room?.v16_unit_spec;
  if (!raw || typeof raw !== "object") {
    return {
      ...base,
      recamarasCount: Number(room?.recamaras_count || base.recamarasCount),
    };
  }

  return {
    ...base,
    ...raw,
    schemaVersion: "V16_2",
    unitKind: raw.unitKind || inferredKind,
    sizeSqm: Number(raw.sizeSqm ?? base.sizeSqm) || 0,
    recamarasCount: Number(raw.recamarasCount ?? room?.recamaras_count ?? base.recamarasCount) || 1,
    beds: {
      ...createEmptyBedsConfig(),
      ...(raw.beds && typeof raw.beds === "object" ? raw.beds : {}),
    },
    equipmentCodes: Array.isArray(raw.equipmentCodes) ? raw.equipmentCodes : [],
    exteriorCodes: Array.isArray(raw.exteriorCodes) ? raw.exteriorCodes : [],
    bathroom: {
      ...base.bathroom,
      ...(raw.bathroom && typeof raw.bathroom === "object" ? raw.bathroom : {}),
      amenityCodes: Array.isArray(raw.bathroom?.amenityCodes) ? raw.bathroom.amenityCodes : [],
      adaptedCodes: Array.isArray(raw.bathroom?.adaptedCodes) ? raw.bathroom.adaptedCodes : [],
    },
    kitchen: {
      ...base.kitchen,
      ...(raw.kitchen && typeof raw.kitchen === "object" ? raw.kitchen : {}),
      amenityCodes: Array.isArray(raw.kitchen?.amenityCodes) ? raw.kitchen.amenityCodes : [],
      miniKitchenRecamaras: Array.isArray(raw.kitchen?.miniKitchenRecamaras)
        ? raw.kitchen.miniKitchenRecamaras
        : [],
    },
    recamaras: Array.isArray(raw.recamaras) ? raw.recamaras : [],
  };
}

/**
 * Guardado parcial puro de una sección de Habitación/Suite sin alterar las demás secciones.
 */
export function patchV16UnitSpecSection(
  existing: V16UnitSpec,
  section: V16RoomSectionKey | "suite_basic" | "suite_bathroom" | "suite_kitchen" | "suite_recamaras",
  patch: Partial<V16UnitSpec>
): V16UnitSpec {
  switch (section) {
    case "basic":
    case "suite_basic":
      return {
        ...existing,
        sizeSqm: patch.sizeSqm ?? existing.sizeSqm,
        recamarasCount: patch.recamarasCount ?? existing.recamarasCount,
      };
    case "beds":
      return {
        ...existing,
        beds: patch.beds ? { ...existing.beds, ...patch.beds } : existing.beds,
      };
    case "equipment":
      return {
        ...existing,
        equipmentCodes: patch.equipmentCodes ?? existing.equipmentCodes,
      };
    case "exteriors":
      return {
        ...existing,
        exteriorCodes: patch.exteriorCodes ?? existing.exteriorCodes,
      };
    case "bathroom":
    case "suite_bathroom":
      return {
        ...existing,
        bathroom: patch.bathroom ? { ...existing.bathroom, ...patch.bathroom } : existing.bathroom,
      };
    case "kitchen":
    case "suite_kitchen":
      return {
        ...existing,
        kitchen: patch.kitchen ? { ...existing.kitchen, ...patch.kitchen } : existing.kitchen,
      };
    case "suite_recamaras":
      return {
        ...existing,
        recamaras: patch.recamaras ?? existing.recamaras,
        recamarasCount: patch.recamaras
          ? Math.max(existing.recamarasCount, patch.recamaras.length)
          : existing.recamarasCount,
      };
    default:
      return { ...existing };
  }
}

/**
 * Construye una lista plana de etiquetas para mantener retrocompatibilidad con `rooms.amenities`.
 */
export function buildFlattenedRoomAmenitiesString(spec: V16UnitSpec): string {
  const codes = new Set<string>();
  for (const c of spec.equipmentCodes) codes.add(c);
  for (const c of spec.exteriorCodes) codes.add(c);
  for (const c of spec.bathroom.amenityCodes) codes.add(c);
  for (const c of spec.bathroom.adaptedCodes) codes.add(c);
  for (const c of spec.kitchen.amenityCodes) codes.add(c);
  for (const rec of spec.recamaras) {
    for (const c of rec.equipmentCodes || []) codes.add(c);
    for (const c of rec.exteriorCodes || []) codes.add(c);
    for (const c of rec.privateBathroom?.amenityCodes || []) codes.add(c);
    for (const c of rec.privateBathroom?.adaptedCodes || []) codes.add(c);
  }
  return Array.from(codes).join(",");
}

export interface RoomC0531ChoiceOption {
  enabled: boolean;
  labelTwoSingles: string;
  labelOneDouble: string;
  recamaraContext?: string;
}

/**
 * Extrae si una habitación o alguna recámara de una Suite habilita la opción C05.31
 * ("A elegir entre 2 camas individuales o 1 cama doble") para mostrar el selector al huésped al reservar.
 */
export function extractRoomC0531Choice(room: any): RoomC0531ChoiceOption {
  const spec = normalizeRoomV16Spec(room);
  if (spec.beds?.c05_31_enabled) {
    const sSize = spec.beds.c05_31_single_size?.trim() || "1,00 x 2,00 m";
    const dSize = spec.beds.c05_31_double_size?.trim() || "Queen / King";
    return {
      enabled: true,
      labelTwoSingles: `2 camas individuales (${sSize})`,
      labelOneDouble: `1 cama doble (${dSize})`,
    };
  }
  const recWithChoice = (spec.recamaras || []).find((rec) => rec.beds?.c05_31_enabled);
  if (recWithChoice) {
    const sSize = recWithChoice.beds.c05_31_single_size?.trim() || "1,00 x 2,00 m";
    const dSize = recWithChoice.beds.c05_31_double_size?.trim() || "Queen / King";
    return {
      enabled: true,
      labelTwoSingles: `2 camas individuales (${sSize})`,
      labelOneDouble: `1 cama doble (${dSize})`,
      recamaraContext: recWithChoice.name,
    };
  }
  return {
    enabled: false,
    labelTwoSingles: "",
    labelOneDouble: "",
  };
}
