import { supabase } from "@/lib/supabase";

export const ZOO_AQUARIUM_CATEGORY_SLUG = "zoologicos-y-acuarios";
export const ZOO_AQUARIUM_CATEGORY_NAME = "Zoológicos y Acuarios";

export type ZooRecintoType =
  | "zoologico_publico"
  | "zoologico_privado"
  | "acuario"
  | "parque_marino"
  | "centro_conservacion";

export type ZooGestionType = "publica_minec" | "privada" | "mixta";

export type ZooRegimenFaunaType =
  | "semi_libertad"
  | "exhibicion_fauna_autoctona"
  | "contacto_terapia"
  | "conservacion_reproduccion"
  | "acuario_serpentario"
  | "mixto";

export type ZooEstadoOperativoType =
  | "operativo"
  | "en_rehabilitacion"
  | "horario_restringido"
  | "por_confirmar";

export interface ZooAquariumMetadata {
  tipo_recinto: ZooRecintoType;
  gestion: ZooGestionType;
  regimen_fauna: ZooRegimenFaunaType;
  fauna_destacada: string[];
  estado_operativo: ZooEstadoOperativoType;
  servicios_visitante: string[];
  enfoque_conservacion: string;
  horario_referencial?: string;
  reportajes_vinculados?: string[];
}

export const DEFAULT_ZOO_AQUARIUM_METADATA: ZooAquariumMetadata = {
  tipo_recinto: "zoologico_publico",
  gestion: "publica_minec",
  regimen_fauna: "exhibicion_fauna_autoctona",
  fauna_destacada: ["Fauna autóctona venezolana"],
  estado_operativo: "operativo",
  servicios_visitante: ["Visitas guiadas", "Área recreativa", "Estacionamiento"],
  enfoque_conservacion:
    "Espacio dedicado a la conservación de la biodiversidad venezolana, educación ambiental y protección de especies en riesgo.",
  horario_referencial: "Martes a Domingo · 9:00 AM – 4:30 PM",
  reportajes_vinculados: [],
};

export const ZOO_TIPO_RECINTO_LABELS: Record<ZooRecintoType, string> = {
  zoologico_publico: "Zoológico Público",
  zoologico_privado: "Zoológico Privado",
  acuario: "Acuario",
  parque_marino: "Parque Marino",
  centro_conservacion: "Centro de Conservación",
};

export const ZOO_GESTION_LABELS: Record<ZooGestionType, string> = {
  publica_minec: "Gestión Pública (MINEC / Inparques)",
  privada: "Gestión Privada",
  mixta: "Gestión Mixta / Fundación",
};

export const ZOO_REGIMEN_FAUNA_LABELS: Record<ZooRegimenFaunaType, string> = {
  semi_libertad: "Semi-libertad / Hábitats Abiertos",
  exhibicion_fauna_autoctona: "Exhibición de Fauna Autóctona",
  contacto_terapia: "Contacto Educativo & Terapia Asistida",
  conservacion_reproduccion: "Conservación & Reproducción en Cautiverio",
  acuario_serpentario: "Acuario & Serpentario Especializado",
  mixto: "Régimen Mixto (Exhibición + Conservación)",
};

export const ZOO_ESTADO_OPERATIVO_META: Record<
  ZooEstadoOperativoType,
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
  horario_restringido: {
    label: "Horario Restringido · Consultar antes de ir",
    shortLabel: "Horario Restringido",
    description: "Acceso limitado a ciertos días, áreas o aforos controlados.",
    badgeBg: "bg-amber-500/15",
    badgeText: "text-amber-300",
    dotColor: "#F59E0B",
    borderColor: "border-amber-400/35",
  },
  en_rehabilitacion: {
    label: "En Rehabilitación · Acceso Parcial o Temporalmente Cerrado",
    shortLabel: "En Rehabilitación",
    description: "Recinto en jornada de mejoras de hábitats o mantenimiento técnico.",
    badgeBg: "bg-[#FF0096]/15",
    badgeText: "text-[#FF0096]",
    dotColor: "#FF0096",
    borderColor: "border-[#FF0096]/40",
  },
  por_confirmar: {
    label: "Estado Operativo por Confirmar",
    shortLabel: "Por Confirmar",
    description: "Se recomienda confirmar disponibilidad directa por WhatsApp antes de la visita.",
    badgeBg: "bg-[#00C8D4]/15",
    badgeText: "text-[#00C8D4]",
    dotColor: "#00C8D4",
    borderColor: "border-[#00C8D4]/35",
  },
};

export const ZOO_SUGGESTED_FAUNA: string[] = [
  "Manatíes",
  "Oso frontino",
  "Cóndor andino",
  "Jaguar (Panthera onca)",
  "Caimán del Orinoco",
  "Fauna xerófila",
  "Tortuga arrau",
  "Guacamayas y aves tropicales",
  "Pirañas y peces del Orinoco",
  "Toninas / Delfines de río",
  "Cunaguaros y pumas",
  "Reptiles y serpentario",
];

export const ZOO_SUGGESTED_SERVICES: string[] = [
  "Visitas guiadas",
  "Área recreativa",
  "Estacionamiento",
  "Jardín botánico",
  "Recorridos escolares",
  "Cafetería / Snacks",
  "Baños públicos",
  "Accesibilidad PMR",
  "Área de picnic",
  "Charlas de conservación",
  "Tienda de recuerdos",
  "Primeros auxilios",
];

function normalizeText(value?: string | null): string {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function isZooOrAquarium(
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
    catSlug === ZOO_AQUARIUM_CATEGORY_SLUG ||
    catSlug === "zoologicos" ||
    catSlug === "acuarios" ||
    catSlug === "zoologico" ||
    catSlug === "acuario" ||
    propType === "zoologico" ||
    propType === "acuario" ||
    propType === "zoologicos_y_acuarios"
  ) {
    return true;
  }

  if (
    catName.includes("zoologico") ||
    catName.includes("acuario") ||
    catName.includes("parque marino") ||
    catName.includes("centro de conservacion")
  ) {
    return true;
  }

  return false;
}

export function sanitizeZooAquariumMetadata(raw: unknown): ZooAquariumMetadata {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_ZOO_AQUARIUM_METADATA };
  }
  const obj = raw as Record<string, unknown>;
  const nested =
    obj.zoo_aquarium && typeof obj.zoo_aquarium === "object"
      ? (obj.zoo_aquarium as Record<string, unknown>)
      : obj;

  const tipoRecinto =
    typeof nested.tipo_recinto === "string" &&
    nested.tipo_recinto in ZOO_TIPO_RECINTO_LABELS
      ? (nested.tipo_recinto as ZooRecintoType)
      : DEFAULT_ZOO_AQUARIUM_METADATA.tipo_recinto;

  const gestion =
    typeof nested.gestion === "string" && nested.gestion in ZOO_GESTION_LABELS
      ? (nested.gestion as ZooGestionType)
      : DEFAULT_ZOO_AQUARIUM_METADATA.gestion;

  const regimenFauna =
    typeof nested.regimen_fauna === "string" &&
    nested.regimen_fauna in ZOO_REGIMEN_FAUNA_LABELS
      ? (nested.regimen_fauna as ZooRegimenFaunaType)
      : DEFAULT_ZOO_AQUARIUM_METADATA.regimen_fauna;

  const estadoOperativo =
    typeof nested.estado_operativo === "string" &&
    nested.estado_operativo in ZOO_ESTADO_OPERATIVO_META
      ? (nested.estado_operativo as ZooEstadoOperativoType)
      : DEFAULT_ZOO_AQUARIUM_METADATA.estado_operativo;

  const cleanStringList = (input: unknown, fallback: string[]): string[] => {
    if (!Array.isArray(input)) return [...fallback];
    const items = input
      .map((item) => String(item || "").trim())
      .filter(Boolean);
    return Array.from(new Set(items));
  };

  return {
    tipo_recinto: tipoRecinto,
    gestion,
    regimen_fauna: regimenFauna,
    fauna_destacada: cleanStringList(
      nested.fauna_destacada,
      DEFAULT_ZOO_AQUARIUM_METADATA.fauna_destacada
    ),
    estado_operativo: estadoOperativo,
    servicios_visitante: cleanStringList(
      nested.servicios_visitante,
      DEFAULT_ZOO_AQUARIUM_METADATA.servicios_visitante
    ),
    enfoque_conservacion:
      typeof nested.enfoque_conservacion === "string" && nested.enfoque_conservacion.trim()
        ? nested.enfoque_conservacion.trim()
        : DEFAULT_ZOO_AQUARIUM_METADATA.enfoque_conservacion,
    horario_referencial:
      typeof nested.horario_referencial === "string"
        ? nested.horario_referencial.trim()
        : DEFAULT_ZOO_AQUARIUM_METADATA.horario_referencial,
    reportajes_vinculados: cleanStringList(nested.reportajes_vinculados, []),
  };
}

function getLocalStorageKey(idOrSlug: number | string): string {
  return `hdv_zoo_aquarium_meta_${String(idOrSlug).toLowerCase().trim()}`;
}

export function readLocalZooAquariumMetadata(
  id?: number | null,
  slug?: string | null
): ZooAquariumMetadata | null {
  if (typeof window === "undefined") return null;
  try {
    const keys = [
      id ? getLocalStorageKey(id) : null,
      slug ? getLocalStorageKey(slug) : null,
    ].filter(Boolean) as string[];
    for (const k of keys) {
      const raw = window.localStorage.getItem(k);
      if (raw) {
        return sanitizeZooAquariumMetadata(JSON.parse(raw));
      }
    }
  } catch {
    // ignore storage error
  }
  return null;
}

export function extractZooAquariumMetadata(
  est?: {
    id?: number | null;
    slug?: string | null;
    category_metadata?: unknown;
  } | null
): ZooAquariumMetadata {
  if (est?.category_metadata && typeof est.category_metadata === "object") {
    const obj = est.category_metadata as Record<string, unknown>;
    if (obj.zoo_aquarium || obj.tipo_recinto || obj.estado_operativo) {
      return sanitizeZooAquariumMetadata(obj);
    }
  }
  const local = readLocalZooAquariumMetadata(est?.id, est?.slug);
  if (local) return local;
  return { ...DEFAULT_ZOO_AQUARIUM_METADATA };
}

export async function saveZooAquariumMetadata(
  establishmentId: number,
  slug: string | undefined,
  metadata: ZooAquariumMetadata,
  extraFields?: {
    description?: string;
    hours?: string;
    whatsapp?: string;
    phone?: string;
    address?: string;
  }
): Promise<{ ok: boolean; persistedInDb: boolean; error?: string }> {
  const cleanMeta = sanitizeZooAquariumMetadata(metadata);

  if (typeof window !== "undefined") {
    try {
      const serialized = JSON.stringify({ zoo_aquarium: cleanMeta });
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
    services: JSON.stringify(cleanMeta.servicios_visitante),
    has_reservations_enabled: false,
    updated_at: new Date().toISOString(),
  };
  if (extraFields?.description !== undefined) baseUpdate.description = extraFields.description;
  if (extraFields?.hours !== undefined) baseUpdate.hours = extraFields.hours;
  if (extraFields?.whatsapp !== undefined) baseUpdate.whatsapp = extraFields.whatsapp;
  if (extraFields?.phone !== undefined) baseUpdate.phone = extraFields.phone;
  if (extraFields?.address !== undefined) baseUpdate.address = extraFields.address;

  // Intentar guardar en la columna JSONB category_metadata
  const { error: jsonbError } = await supabase
    .from("establishments")
    .update({
      ...baseUpdate,
      category_metadata: { zoo_aquarium: cleanMeta },
    })
    .eq("id", establishmentId);

  if (!jsonbError) {
    return { ok: true, persistedInDb: true };
  }

  // Fallback no destructivo si aún no se ha ejecutado la migración SQL de category_metadata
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
