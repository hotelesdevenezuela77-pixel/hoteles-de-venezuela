// =============================================================================
// TIPOS Y CATÁLOGOS BASE — EXPEDICIÓN DE RUTAS GPS Y FICHAS DE CAMPO (/guia/:slug)
// =============================================================================

export type ExpeditionGuideStatus = "draft" | "review" | "published" | "archived";

export type ExpeditionEnvironmentType =
  | "montana"
  | "costa"
  | "cayos"
  | "andes"
  | "llanos"
  | "selva_tepuyes"
  | "dunas_medanos"
  | "ciudad_ruta";

export type QuickPinCategory =
  | "comida"
  | "gasolina"
  | "actividad_costo"
  | "sitio_turistico"
  | "via_tierra"
  | "marina_muelle"
  | "alojamiento_aliado"
  | "mirador_fotografia"
  | "alerta_precaucion"
  | "fauna_naturaleza"
  | "senal_servicios"
  | "cultura_artesania";

export type RecommendedVehicleType = "sedan" | "suv_carro_alto" | "4x4";

export type RoadSurfaceType =
  | "asfalto"
  | "tierra"
  | "granzon"
  | "desvios"
  | "curvas_pendientes";

export type ExpeditionTagGroupKey =
  | "vialidad"
  | "servicios"
  | "experiencia"
  | "nautico"
  | "gastronomia"
  | "logistica"
  | "general";

export interface RouteCoordinate {
  lat: number;
  lng: number;
  timestamp: number;
}

export interface ExpeditionQuickPin {
  id: string;
  category: QuickPinCategory;
  label: string;
  lat: number;
  lng: number;
  captured_at: string; // ISO 8601
  route_km: number;
  photo_url?: string | null;
  voice_note_url?: string | null;
  voice_note_duration_sec?: number | null;
  cost_reference?: string | null;
  field_note?: string | null;
  reviewed_in_debrief?: boolean;
}

export interface ExpeditionRoadAccess {
  surface_types: RoadSurfaceType[];
  road_notes: string;
  recommended_vehicle: RecommendedVehicleType;
  vehicle_note?: string;
}

export interface ExpeditionMarinaBlock {
  dock_type: "muelle" | "rampa" | "orilla" | "marina_privada";
  dock_label?: string;
  parking_info?: string;
  services?: string[];
  departure_return_notes?: string;
  navigation_precautions?: string;
}

export interface ExpeditionStopItem {
  pin_id?: string | null;
  category: QuickPinCategory;
  title: string;
  detail?: string;
  cost_note?: string;
  route_km?: number | null;
  photo_url?: string | null;
}

export interface ExpeditionLogistics {
  mobile_signal?: string;
  payment_methods?: string[];
  fuel_note?: string;
  best_time_hint?: string;
}

export interface ExpeditionCustomTag {
  id?: string;
  slug: string;
  label: string;
  group_key: ExpeditionTagGroupKey;
  environment_scope?: (ExpeditionEnvironmentType | "general")[];
  usage_count?: number;
  is_custom?: boolean;
}

export interface ExpeditionRouteData {
  origin_label?: string;
  destination_label?: string;
  start_coord?: { lat: number; lng: number } | null;
  end_coord?: { lat: number; lng: number } | null;
  coords: RouteCoordinate[];
  quick_pins: ExpeditionQuickPin[];
}

export interface ExpeditionGuideData {
  road_access?: ExpeditionRoadAccess | null;
  marina_access?: ExpeditionMarinaBlock | null;
  stops_and_costs: ExpeditionStopItem[];
  practical_warning?: string | null;
  field_comment?: string | null;
  logistics?: ExpeditionLogistics | null;
  tags: ExpeditionCustomTag[];
  internal_links?: {
    destination_slug?: string | null;
    directory_query?: string | null;
    related_guide_slugs?: string[];
  };
  integrity_disclaimer?: string;
}

export interface ExpeditionGuideRecord {
  id: string;
  slug: string;
  title: string;
  one_line_summary: string;
  status: ExpeditionGuideStatus;
  destination_slug?: string | null;
  destination_name?: string | null;
  state_name?: string | null;
  environment_type?: ExpeditionEnvironmentType | null;
  expedition_recorded_at: string;
  field_updated_at?: string | null;
  distance_km: number;
  duration_sec: number;
  route_data: ExpeditionRouteData;
  guide_data: ExpeditionGuideData;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export const DEFAULT_INTEGRITY_DISCLAIMER =
  "Datos levantados en recorrido de campo como pauta práctica de referencia. El estado de vialidad, disponibilidad de servicios, horarios y costos referenciales están sujetos a clima, temporada y verificación previa.";

export const QUICK_PIN_CATEGORIES: ReadonlyArray<{
  key: QuickPinCategory;
  label: string;
  shortLabel: string;
  accentColor: string;
}> = [
  { key: "comida", label: "Comida", shortLabel: "Comida", accentColor: "#FF0096" },
  { key: "gasolina", label: "Gasolina", shortLabel: "Gasolina", accentColor: "#00C8D4" },
  { key: "actividad_costo", label: "Actividad / Costo", shortLabel: "Actividad", accentColor: "#9B00CC" },
  { key: "sitio_turistico", label: "Sitio turístico", shortLabel: "Sitio", accentColor: "#0EA5E9" },
  { key: "via_tierra", label: "Vía / Tierra", shortLabel: "Vía/Tierra", accentColor: "#D97706" },
  { key: "marina_muelle", label: "Marina / Muelle", shortLabel: "Marina", accentColor: "#0D9488" },
  { key: "alojamiento_aliado", label: "Alojamiento / Aliado", shortLabel: "Alojamiento", accentColor: "#E11D8F" },
  { key: "mirador_fotografia", label: "Mirador / Fotografía", shortLabel: "Mirador", accentColor: "#06B6D4" },
  { key: "alerta_precaucion", label: "Alerta / Precaución", shortLabel: "Alerta", accentColor: "#EA580C" },
  { key: "fauna_naturaleza", label: "Fauna / Naturaleza", shortLabel: "Fauna", accentColor: "#10B981" },
  { key: "senal_servicios", label: "Señal / Servicios", shortLabel: "Señal/Serv.", accentColor: "#6366F1" },
  { key: "cultura_artesania", label: "Cultura / Artesanía", shortLabel: "Cultura", accentColor: "#7C3AED" },
];

export const ENVIRONMENT_OPTIONS: ReadonlyArray<{
  key: ExpeditionEnvironmentType;
  label: string;
}> = [
  { key: "montana", label: "Montaña" },
  { key: "costa", label: "Costa y Playa" },
  { key: "cayos", label: "Cayos e Islas" },
  { key: "andes", label: "Andes y Páramo" },
  { key: "llanos", label: "Llanos" },
  { key: "selva_tepuyes", label: "Selva y Tepuyes" },
  { key: "dunas_medanos", label: "Dunas y Médanos" },
  { key: "ciudad_ruta", label: "Ciudad y Enlace Vial" },
];

export const ROAD_SURFACE_OPTIONS: ReadonlyArray<{
  key: RoadSurfaceType;
  label: string;
}> = [
  { key: "asfalto", label: "Asfalto / Pavimento" },
  { key: "tierra", label: "Tierra" },
  { key: "granzon", label: "Granzón" },
  { key: "desvios", label: "Desvíos / Tramos alternos" },
  { key: "curvas_pendientes", label: "Curvas o pendientes" },
];

export const VEHICLE_RECOMMENDATION_OPTIONS: ReadonlyArray<{
  key: RecommendedVehicleType;
  label: string;
  shortLabel: string;
}> = [
  { key: "sedan", label: "Sedán (vehículo liviano)", shortLabel: "Sedán" },
  { key: "suv_carro_alto", label: "Carro alto / SUV", shortLabel: "Carro alto / SUV" },
  { key: "4x4", label: "Tracción 4x4", shortLabel: "4x4" },
];

export const MARINA_DOCK_TYPE_OPTIONS: ReadonlyArray<{
  key: ExpeditionMarinaBlock["dock_type"];
  label: string;
}> = [
  { key: "muelle", label: "Muelle estructurado" },
  { key: "rampa", label: "Rampa de embarque" },
  { key: "orilla", label: "Embarque desde orilla / playa" },
  { key: "marina_privada", label: "Marina / embarcadero privado" },
];

export const PAYMENT_METHOD_OPTIONS: ReadonlyArray<{
  key: string;
  label: string;
}> = [
  { key: "pago_movil", label: "Pago Móvil" },
  { key: "efectivo_usd", label: "Efectivo (USD / Bs.)" },
  { key: "punto_venta", label: "Punto de venta" },
  { key: "punto_venta_limitado", label: "Punto de venta limitado" },
  { key: "zelle_transferencia", label: "Zelle / Transferencia previa" },
];

export const DEFAULT_EXPEDITION_TAGS: ExpeditionCustomTag[] = [
  { slug: "acceso-sedan", label: "Acceso en sedán", group_key: "vialidad", environment_scope: ["general"], is_custom: false },
  { slug: "recomendado-4x4", label: "Recomendado 4x4", group_key: "vialidad", environment_scope: ["montana", "llanos", "selva_tepuyes", "dunas_medanos"], is_custom: false },
  { slug: "tramo-tierra-granzon", label: "Tramo tierra / granzón", group_key: "vialidad", environment_scope: ["montana", "andes", "llanos"], is_custom: false },
  { slug: "curvas-pronunciadas", label: "Curvas pronunciadas", group_key: "vialidad", environment_scope: ["montana", "andes"], is_custom: false },
  { slug: "neblina-tarde", label: "Neblina en la tarde", group_key: "vialidad", environment_scope: ["montana", "andes"], is_custom: false },
  { slug: "clima-fresco", label: "Clima fresco", group_key: "experiencia", environment_scope: ["montana", "andes"], is_custom: false },
  { slug: "mirador-panoramico", label: "Mirador panorámico", group_key: "experiencia", environment_scope: ["montana", "andes", "costa"], is_custom: false },
  { slug: "parada-gastronomica", label: "Parada gastronómica local", group_key: "gastronomia", environment_scope: ["general"], is_custom: false },
  { slug: "estacion-servicio-previa", label: "Cargar combustible antes", group_key: "logistica", environment_scope: ["general"], is_custom: false },
  { slug: "senal-intermitente", label: "Señal móvil intermitente", group_key: "logistica", environment_scope: ["montana", "cayos", "selva_tepuyes", "llanos"], is_custom: false },
  { slug: "llevar-efectivo", label: "Llevar efectivo y pago móvil", group_key: "logistica", environment_scope: ["general"], is_custom: false },
  { slug: "zarpe-lancha-temprano", label: "Zarpe recomendado temprano", group_key: "nautico", environment_scope: ["costa", "cayos"], is_custom: false },
  { slug: "oleaje-tarde", label: "Oleaje fuerte en la tarde", group_key: "nautico", environment_scope: ["costa", "cayos"], is_custom: false },
  { slug: "estacionamiento-muelle", label: "Estacionamiento cerca del muelle", group_key: "nautico", environment_scope: ["costa", "cayos"], is_custom: false },
  { slug: "protector-salitre", label: "Exposición a sol y salitre", group_key: "nautico", environment_scope: ["costa", "cayos", "dunas_medanos"], is_custom: false },
  { slug: "avistamiento-fauna", label: "Avistamiento de fauna local", group_key: "experiencia", environment_scope: ["llanos", "selva_tepuyes", "cayos"], is_custom: false },
  { slug: "guia-local-recomendado", label: "Guía local recomendado", group_key: "servicios", environment_scope: ["selva_tepuyes", "andes", "llanos"], is_custom: false },
];

export function slugifyGuideText(raw: string): string {
  return String(raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

export function getQuickPinCategoryMeta(key: QuickPinCategory | string) {
  return QUICK_PIN_CATEGORIES.find((c) => c.key === key) || QUICK_PIN_CATEGORIES[3];
}

export function getEnvironmentLabel(key?: ExpeditionEnvironmentType | null): string {
  if (!key) return "Ruta de campo";
  return ENVIRONMENT_OPTIONS.find((e) => e.key === key)?.label || "Ruta de campo";
}

export function getVehicleLabel(key?: RecommendedVehicleType | null): string {
  if (!key) return "Por verificar";
  return VEHICLE_RECOMMENDATION_OPTIONS.find((v) => v.key === key)?.label || key;
}

export function getSurfaceLabel(key: RoadSurfaceType): string {
  return ROAD_SURFACE_OPTIONS.find((s) => s.key === key)?.label || key;
}

export function formatExpeditionDateTime(iso?: string | null): string {
  if (!iso) return "Fecha por confirmar";
  try {
    return new Intl.DateTimeFormat("es-VE", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatExpeditionDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "—";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs > 0) return `${hrs} h ${mins} min`;
  return `${Math.max(1, mins)} min`;
}
