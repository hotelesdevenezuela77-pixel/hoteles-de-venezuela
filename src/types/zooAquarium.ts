import { supabase } from "@/lib/supabase";

export const THEME_PARK_ZOO_CATEGORY_SLUG = "zoologicos-acuarios-parques-tematicos";
export const THEME_PARK_ZOO_CATEGORY_NAME = "Zoológicos, Acuarios y Parques Temáticos";
export const LEGACY_ZOO_AQUARIUM_SLUG = "zoologicos-y-acuarios";

// Alias retrocompatibles
export const ZOO_AQUARIUM_CATEGORY_SLUG = THEME_PARK_ZOO_CATEGORY_SLUG;
export const ZOO_AQUARIUM_CATEGORY_NAME = THEME_PARK_ZOO_CATEGORY_NAME;

export type ThemeParkZooSubtipo =
  | "zoologico"
  | "acuario_parque_marino"
  | "parque_acuatico"
  | "parque_tematico_recreativo"
  | "centro_conservacion";

export type ThemeParkZooGestion = "publica" | "privada" | "mixta";

export type ThemeParkZooEstadoOperativo =
  | "operativo"
  | "horario_especial"
  | "en_rehabilitacion"
  | "por_confirmar";

export interface ThemeParkZooMetadata {
  subtipo: ThemeParkZooSubtipo;
  gestion: ThemeParkZooGestion;
  estado_operativo: ThemeParkZooEstadoOperativo;
  destacados_clave: string[];
  enfoque_resumen: string;
  insignias_destacadas: string[];
  horario_referencial?: string;
  reportajes_vinculados?: string[];
}

export type ZooAquariumMetadata = ThemeParkZooMetadata;

export interface TargetBadgeOption {
  id: string;
  label: string;
  desc: string;
  color: string;
}

export const THEME_PARK_ZOO_BADGES: TargetBadgeOption[] = [
  {
    id: "conservacion_fauna",
    label: "Conservación de Fauna",
    desc: "Protección y hábitat animal",
    color: "bg-emerald-600",
  },
  {
    id: "jardin_botanico",
    label: "Jardín Botánico",
    desc: "Flora y colección vegetal",
    color: "bg-green-600",
  },
  {
    id: "recorridos_educativos",
    label: "Recorridos Educativos",
    desc: "Charlas y visitas guiadas",
    color: "bg-[#00C8D4]",
  },
  {
    id: "atracciones_acuaticas",
    label: "Atracciones Acuáticas",
    desc: "Piscinas, toboganes y agua",
    color: "bg-sky-600",
  },
  {
    id: "zona_infantil_familiar",
    label: "Zona Infantil Familiar",
    desc: "Juegos seguros para niños",
    color: "bg-[#FF0096]",
  },
  {
    id: "areas_recreativas",
    label: "Áreas Recreativas",
    desc: "Esparcimiento al aire libre",
    color: "bg-[#9B00CC]",
  },
  {
    id: "areas_verdes_sombras",
    label: "Áreas Verdes y Sombras",
    desc: "Caminerías y bosque natural",
    color: "bg-teal-600",
  },
  {
    id: "estacionamiento",
    label: "Estacionamiento",
    desc: "Acceso vehicular en el recinto",
    color: "bg-slate-600",
  },
  {
    id: "kioscos_cafetin",
    label: "Kioscos / Cafetín",
    desc: "Hidratación y snacks",
    color: "bg-amber-600",
  },
  {
    id: "ideal_familias",
    label: "Ideal para Familias",
    desc: "Plan recreativo de día completo",
    color: "bg-pink-600",
  },
  {
    id: "visitas_grupales",
    label: "Visitas Grupales",
    desc: "Escuelas, paseos y excursiones",
    color: "bg-indigo-600",
  },
];

export const THEME_PARK_ZOO_BADGE_LABELS: string[] = THEME_PARK_ZOO_BADGES.map((b) => b.label);

export const DEFAULT_THEME_PARK_ZOO_METADATA: ThemeParkZooMetadata = {
  subtipo: "zoologico",
  gestion: "publica",
  estado_operativo: "operativo",
  destacados_clave: ["Fauna autóctona venezolana", "Áreas verdes y caminerías"],
  enfoque_resumen:
    "Recinto recreativo y de conservación orientado a familias, educación ambiental y disfrute responsable en Venezuela.",
  insignias_destacadas: ["Conservación de Fauna", "Ideal para Familias", "Áreas Verdes y Sombras"],
  horario_referencial: "Martes a Domingo · 9:00 AM – 4:30 PM",
  reportajes_vinculados: [],
};

export const DEFAULT_ZOO_AQUARIUM_METADATA = DEFAULT_THEME_PARK_ZOO_METADATA;

export const THEME_PARK_ZOO_SUBTIPO_LABELS: Record<ThemeParkZooSubtipo, string> = {
  zoologico: "Zoológico",
  acuario_parque_marino: "Acuario / Parque Marino",
  parque_acuatico: "Parque Acuático",
  parque_tematico_recreativo: "Parque Temático / Recreativo",
  centro_conservacion: "Centro de Conservación",
};

export const THEME_PARK_ZOO_GESTION_LABELS: Record<ThemeParkZooGestion, string> = {
  publica: "Gestión Pública (Estadal / Municipal / MINEC)",
  privada: "Gestión Privada",
  mixta: "Gestión Mixta / Fundación",
};

export const THEME_PARK_ZOO_ESTADO_META: Record<
  ThemeParkZooEstadoOperativo,
  {
    label: string;
    shortLabel: string;
    description: string;
    badgeBg: string;
    badgeText: string;
    dotColor: string;
    borderColor: string;
  }
> = {
  operativo: {
    label: "Operativo · Abierto al Público",
    shortLabel: "Operativo",
    description: "El recinto recibe visitantes en su horario habitual.",
    badgeBg: "bg-emerald-500/15",
    badgeText: "text-emerald-300",
    dotColor: "#10B981",
    borderColor: "border-emerald-400/35",
  },
  horario_especial: {
    label: "Horario Especial · Fines de Semana / Aforo Controlado",
    shortLabel: "Horario Especial",
    description: "Funciona con jornadas o días específicos; se recomienda revisar antes de acudir.",
    badgeBg: "bg-amber-500/15",
    badgeText: "text-amber-300",
    dotColor: "#F59E0B",
    borderColor: "border-amber-400/35",
  },
  en_rehabilitacion: {
    label: "En Rehabilitación · Acceso Parcial o Temporalmente Cerrado",
    shortLabel: "En Rehabilitación",
    description: "Recinto en jornada de mejoras de hábitats, piscinas o mantenimiento técnico.",
    badgeBg: "bg-[#FF0096]/15",
    badgeText: "text-[#FF0096]",
    dotColor: "#FF0096",
    borderColor: "border-[#FF0096]/40",
  },
  por_confirmar: {
    label: "Estado Operativo por Confirmar",
    shortLabel: "Por Confirmar",
    description: "Confirma en canales locales o redes del recinto antes de planificar la visita.",
    badgeBg: "bg-[#00C8D4]/15",
    badgeText: "text-[#00C8D4]",
    dotColor: "#00C8D4",
    borderColor: "border-[#00C8D4]/35",
  },
};

export const THEME_PARK_ZOO_SUGGESTED_HIGHLIGHTS: string[] = [
  "Manatíes",
  "Oso frontino",
  "Cóndor andino",
  "Jaguar y felinos",
  "Caimán del Orinoco",
  "Fauna xerófila y reptiles",
  "Guacamayas y aviario",
  "Peces del Orinoco / Acuario",
  "Toboganes acuáticos",
  "Piscinas recreativas e infantiles",
  "Chapoteadero y juegos de agua",
  "Bosque y senderos ecológicos",
  "Laguna y paseos en bote",
  "Zonas temáticas e infantiles",
  "Jardín botánico y flora nativa",
  "Área de picnic y caminerías",
];

// Alias retrocompatibles para imports previos
export const ZOO_TIPO_RECINTO_LABELS = THEME_PARK_ZOO_SUBTIPO_LABELS;
export const ZOO_GESTION_LABELS = THEME_PARK_ZOO_GESTION_LABELS;
export const ZOO_ESTADO_OPERATIVO_META = THEME_PARK_ZOO_ESTADO_META;
export const ZOO_SUGGESTED_FAUNA = THEME_PARK_ZOO_SUGGESTED_HIGHLIGHTS;
export const ZOO_SUGGESTED_SERVICES = THEME_PARK_ZOO_BADGE_LABELS;

function normalizeText(value?: string | null): string {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function hasVerifiedDirectContact(
  est?: {
    whatsapp?: string | null;
    phone?: string | null;
    whatsappNumber?: string | null;
  } | null
): boolean {
  if (!est) return false;
  const raw = String(est.whatsapp || est.whatsappNumber || est.phone || "").trim();
  if (!raw) return false;
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 7) return false;
  // Evitar números de marcador/placeholder como +58 412 1234567
  if (digits.endsWith("4121234567") || digits === "1234567") return false;
  return true;
}

export function isThemeParkOrZoo(
  est?: {
    category_slug?: string | null;
    categorySlug?: string | null;
    category_name?: string | null;
    categoryName?: string | null;
    categories?: { name?: string | null; slug?: string | null } | null;
    slug?: string | null;
    name?: string | null;
    property_type?: string | null;
  } | null
): boolean {
  if (!est) return false;
  const catSlug = normalizeText(est.category_slug || est.categorySlug || est.categories?.slug);
  const catName = normalizeText(est.category_name || est.categoryName || est.categories?.name);
  const propType = normalizeText(est.property_type);

  if (
    catSlug === THEME_PARK_ZOO_CATEGORY_SLUG ||
    catSlug === LEGACY_ZOO_AQUARIUM_SLUG ||
    catSlug === "zoologicos" ||
    catSlug === "acuarios" ||
    catSlug === "zoologico" ||
    catSlug === "acuario" ||
    catSlug === "parques-tematicos" ||
    catSlug === "parques-acuaticos" ||
    propType === "zoologico" ||
    propType === "acuario" ||
    propType === "parque_acuatico" ||
    propType === "parque_tematico" ||
    propType === "zoologicos_y_acuarios" ||
    propType === "zoologicos_acuarios_parques_tematicos"
  ) {
    return true;
  }

  if (
    catName.includes("zoologico") ||
    catName.includes("acuario") ||
    catName.includes("parque marino") ||
    catName.includes("parque acuatico") ||
    catName.includes("parques acuaticos") ||
    catName.includes("parque tematico") ||
    catName.includes("parques tematicos") ||
    catName.includes("centro de conservacion")
  ) {
    return true;
  }

  return false;
}

export const isZooOrAquarium = isThemeParkOrZoo;

export function getSchemaOrgTypeForSubtipo(subtipo: ThemeParkZooSubtipo): string {
  switch (subtipo) {
    case "zoologico":
      return "Zoo";
    case "acuario_parque_marino":
      return "Aquarium";
    case "parque_acuatico":
      return "WaterPark";
    case "parque_tematico_recreativo":
      return "AmusementPark";
    case "centro_conservacion":
    default:
      return "TouristAttraction";
  }
}

function mapLegacySubtipo(rawVal: unknown): ThemeParkZooSubtipo {
  const val = String(rawVal || "").trim();
  if (val in THEME_PARK_ZOO_SUBTIPO_LABELS) return val as ThemeParkZooSubtipo;
  switch (val) {
    case "zoologico_publico":
    case "zoologico_privado":
      return "zoologico";
    case "acuario":
    case "parque_marino":
      return "acuario_parque_marino";
    case "centro_conservacion":
      return "centro_conservacion";
    default:
      return DEFAULT_THEME_PARK_ZOO_METADATA.subtipo;
  }
}

function mapLegacyGestion(rawVal: unknown): ThemeParkZooGestion {
  const val = String(rawVal || "").trim();
  if (val in THEME_PARK_ZOO_GESTION_LABELS) return val as ThemeParkZooGestion;
  if (val === "publica_minec") return "publica";
  return DEFAULT_THEME_PARK_ZOO_METADATA.gestion;
}

function mapLegacyEstado(rawVal: unknown): ThemeParkZooEstadoOperativo {
  const val = String(rawVal || "").trim();
  if (val in THEME_PARK_ZOO_ESTADO_META) return val as ThemeParkZooEstadoOperativo;
  if (val === "horario_restringido") return "horario_especial";
  return DEFAULT_THEME_PARK_ZOO_METADATA.estado_operativo;
}

export function sanitizeThemeParkZooMetadata(raw: unknown): ThemeParkZooMetadata {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_THEME_PARK_ZOO_METADATA };
  }
  const obj = raw as Record<string, unknown>;
  const nested =
    obj.theme_park_zoo && typeof obj.theme_park_zoo === "object"
      ? (obj.theme_park_zoo as Record<string, unknown>)
      : obj.zoo_aquarium && typeof obj.zoo_aquarium === "object"
        ? (obj.zoo_aquarium as Record<string, unknown>)
        : obj;

  const cleanStringList = (input: unknown, fallback: string[]): string[] => {
    if (!Array.isArray(input)) return [...fallback];
    const items = input.map((item) => String(item || "").trim()).filter(Boolean);
    return Array.from(new Set(items));
  };

  const subtipo = mapLegacySubtipo(nested.subtipo ?? nested.tipo_recinto);
  const gestion = mapLegacyGestion(nested.gestion);
  const estado_operativo = mapLegacyEstado(nested.estado_operativo);

  const destacados_clave = cleanStringList(
    nested.destacados_clave ?? nested.fauna_destacada,
    DEFAULT_THEME_PARK_ZOO_METADATA.destacados_clave
  );

  const insignias_destacadas = cleanStringList(
    nested.insignias_destacadas ?? nested.servicios_visitante,
    DEFAULT_THEME_PARK_ZOO_METADATA.insignias_destacadas
  );

  const rawResumen = nested.enfoque_resumen ?? nested.enfoque_conservacion;
  const enfoque_resumen =
    typeof rawResumen === "string" && rawResumen.trim()
      ? rawResumen.trim()
      : DEFAULT_THEME_PARK_ZOO_METADATA.enfoque_resumen;

  return {
    subtipo,
    gestion,
    estado_operativo,
    destacados_clave,
    enfoque_resumen,
    insignias_destacadas,
    horario_referencial:
      typeof nested.horario_referencial === "string"
        ? nested.horario_referencial.trim()
        : DEFAULT_THEME_PARK_ZOO_METADATA.horario_referencial,
    reportajes_vinculados: cleanStringList(nested.reportajes_vinculados, []),
  };
}

export const sanitizeZooAquariumMetadata = sanitizeThemeParkZooMetadata;

function getLocalStorageKey(idOrSlug: number | string): string {
  return `hdv_theme_park_zoo_meta_${String(idOrSlug).toLowerCase().trim()}`;
}

function getLegacyLocalStorageKey(idOrSlug: number | string): string {
  return `hdv_zoo_aquarium_meta_${String(idOrSlug).toLowerCase().trim()}`;
}

export function readLocalThemeParkZooMetadata(
  id?: number | null,
  slug?: string | null
): ThemeParkZooMetadata | null {
  if (typeof window === "undefined") return null;
  try {
    const keys = [
      id ? getLocalStorageKey(id) : null,
      slug ? getLocalStorageKey(slug) : null,
      id ? getLegacyLocalStorageKey(id) : null,
      slug ? getLegacyLocalStorageKey(slug) : null,
    ].filter(Boolean) as string[];
    for (const k of keys) {
      const raw = window.localStorage.getItem(k);
      if (raw) {
        return sanitizeThemeParkZooMetadata(JSON.parse(raw));
      }
    }
  } catch {
    // ignore storage error
  }
  return null;
}

export const readLocalZooAquariumMetadata = readLocalThemeParkZooMetadata;

export function extractThemeParkZooMetadata(
  est?: {
    id?: number | null;
    slug?: string | null;
    category_metadata?: unknown;
  } | null
): ThemeParkZooMetadata {
  if (est?.category_metadata && typeof est.category_metadata === "object") {
    const obj = est.category_metadata as Record<string, unknown>;
    if (
      obj.theme_park_zoo ||
      obj.zoo_aquarium ||
      obj.subtipo ||
      obj.tipo_recinto ||
      obj.estado_operativo
    ) {
      return sanitizeThemeParkZooMetadata(obj);
    }
  }
  const local = readLocalThemeParkZooMetadata(est?.id, est?.slug);
  if (local) return local;
  return { ...DEFAULT_THEME_PARK_ZOO_METADATA };
}

export const extractZooAquariumMetadata = extractThemeParkZooMetadata;

export async function saveThemeParkZooMetadata(
  establishmentId: number,
  slug: string | undefined,
  metadata: ThemeParkZooMetadata,
  extraFields?: {
    description?: string;
    hours?: string;
    whatsapp?: string;
    phone?: string;
    address?: string;
  }
): Promise<{ ok: boolean; persistedInDb: boolean; error?: string }> {
  const cleanMeta = sanitizeThemeParkZooMetadata(metadata);

  if (typeof window !== "undefined") {
    try {
      const serialized = JSON.stringify({ theme_park_zoo: cleanMeta });
      if (establishmentId) {
        window.localStorage.setItem(getLocalStorageKey(establishmentId), serialized);
      }
      if (slug) {
        window.localStorage.setItem(getLocalStorageKey(slug), serialized);
      }
    } catch {
      // ignore quota error
    }
  }

  if (!establishmentId || establishmentId <= 0 || establishmentId >= 900000) {
    return { ok: true, persistedInDb: false };
  }

  const baseUpdate: Record<string, unknown> = {
    services: JSON.stringify(cleanMeta.insignias_destacadas),
    has_reservations_enabled: false,
    updated_at: new Date().toISOString(),
  };
  if (extraFields?.description !== undefined) baseUpdate.description = extraFields.description;
  if (extraFields?.hours !== undefined) baseUpdate.hours = extraFields.hours;
  if (extraFields?.whatsapp !== undefined) baseUpdate.whatsapp = extraFields.whatsapp;
  if (extraFields?.phone !== undefined) baseUpdate.phone = extraFields.phone;
  if (extraFields?.address !== undefined) baseUpdate.address = extraFields.address;

  const { error: jsonbError } = await supabase
    .from("establishments")
    .update({
      ...baseUpdate,
      category_metadata: { theme_park_zoo: cleanMeta },
    })
    .eq("id", establishmentId);

  if (!jsonbError) {
    return { ok: true, persistedInDb: true };
  }

  // Fallback no destructivo si aún no se ejecuta la migración SQL de category_metadata
  const { error: baseError } = await supabase
    .from("establishments")
    .update(baseUpdate)
    .eq("id", establishmentId);

  if (baseError) {
    return {
      ok: true,
      persistedInDb: false,
      error: jsonbError.message || baseError.message,
    };
  }
  return {
    ok: true,
    persistedInDb: false,
    error: jsonbError.message,
  };
}

export const saveZooAquariumMetadata = saveThemeParkZooMetadata;
