// =============================================================================
// SERVICIO V16 DE PORTAFOLIO, GUARDADO PARCIAL POR SECCIÓN Y NOMENCLATURA
// Hoteles de Venezuela — Arquitectura PostgreSQL + JSONB Nativo (V16)
//
// Reglas:
// - 100% retrocompatible con borradores/datos V15 existentes (`v15_tags_values`).
// - Guardado parcial (PATCH/MERGE acotado por sección/paso): nunca borra ni
//   sobrescribe tags de pasos no editados ni columnas protegidas de Google Rating.
// - Resuelve de forma segura `C00.1.18.1..C00.1.18.18` -> `C00.1.19` y `C00.2.4`.
// =============================================================================

import { supabase } from "./supabase";
import {
  SERVICE_CATEGORIES_V15,
  SERVICE_SUBCATEGORIES_V15,
  TIPO_VIA_OTRO_VALUE,
  type CountryCodeV15,
} from "./v15MasterCatalog";

// DOC 77 V16_2: C05.18 Cocina grande privada | C05.19 Mini cocina privada | C05.20 Cocina compartida con otros huéspedes
export const V16_SHARED_KITCHEN_TOGGLE_CODE = "C05.20";
export const V16_SHARED_KITCHEN_LEGACY_CODE = "C05.19";

/**
 * Lee de forma retrocompatible el estado de Cocina Compartida en el establecimiento:
 * prioriza el código normalizado DOC 77 V16_2 (`C05.20`) y conserva compatibilidad
 * con registros previos guardados bajo `C05.19` o `v16_shared_kitchen.enabled`.
 */
export function isEstablishmentSharedKitchenEnabledV16(
  tagValues?: Record<string, any> | null,
  fallbackSharedKitchen?: { enabled?: boolean } | null
): boolean {
  if (tagValues && V16_SHARED_KITCHEN_TOGGLE_CODE in tagValues) {
    return Boolean(tagValues[V16_SHARED_KITCHEN_TOGGLE_CODE]);
  }
  if (fallbackSharedKitchen && typeof fallbackSharedKitchen.enabled === "boolean") {
    return fallbackSharedKitchen.enabled;
  }
  if (tagValues && V16_SHARED_KITCHEN_LEGACY_CODE in tagValues) {
    return Boolean(tagValues[V16_SHARED_KITCHEN_LEGACY_CODE]);
  }
  return false;
}

export const V16_SHARED_KITCHEN_AMENITY_CODES = [
  "C06.3.3.1",
  "C06.3.3.2",
  "C06.3.3.3",
  "C06.3.3.4",
  "C06.3.3.5",
  "C06.3.3.6",
  "C06.3.3.7",
  "C06.3.3.8",
  "C06.3.3.9",
  "C06.3.3.10",
  "C06.3.3.11",
  "C06.3.3.12",
  "C06.3.3.13",
  "C06.3.3.14",
] as const;

export const V16_SEGMENTED_ADDRESS_CODES = [
  "C00.1.18.1",
  "C00.1.18.2",
  "C00.1.18.3",
  "C00.1.18.4",
  "C00.1.18.5",
  "C00.1.18.6",
  "C00.1.18.7",
  "C00.1.18.8",
  "C00.1.18.9",
  "C00.1.18.10",
  "C00.1.18.11",
  "C00.1.18.12",
  "C00.1.18.13",
  "C00.1.18.14",
  "C00.1.18.15",
  "C00.1.18.16",
  "C00.1.18.17",
  "C00.1.18.18",
] as const;

export type V16UnitKind = "habitacion" | "suite" | "dormitorio" | "camarote" | "cabana";

export interface V16CategoryNomenclature {
  serviceCategoryId: number;
  categoryCode: string;
  categoryLabel: string;
  unitsPlural: string;
  primaryAddLabel: string;
  primaryUnitKind: V16UnitKind;
  secondaryAddLabel?: string;
  secondaryUnitKind?: V16UnitKind;
  inventoryButtonLabel: string;
  sellsWholeProperty: boolean;
  unitExplanation: string;
}

/**
 * Devuelve la nomenclatura V16 de unidades habitacionales según la categoría de servicio:
 * - CS-01: Habitaciones (C05.1, 1 estancia) y Suites / Recámaras (C05.2, 2+ estancias)
 * - CS-02: Mixto (Habitaciones/Suites CS-01 + Cabañas/Casas/Mobilhome CS-03)
 * - CS-03: Inmueble completo con Dormitorios
 * - CS-04: Embarcación completa con Camarotes
 */
export function getCategoryUnitNomenclature(
  serviceCategoryId?: number | null,
  fallbackCategoryName?: string | null
): V16CategoryNomenclature {
  let catId = Number(serviceCategoryId || 0);
  if (!catId || catId < 1 || catId > 4) {
    const raw = String(fallbackCategoryName || "").toLowerCase();
    if (/barco|yate|embarc|nautic|velero|catamar|charter/.test(raw)) catId = 4;
    else if (/casa|villa|chalet|finca|hacienda|apartamento|vivienda/.test(raw)) catId = 3;
    else if (/resort|camping|glamping|complejo|bungalow|cabaña|apartahotel/.test(raw)) catId = 2;
    else catId = 1;
  }

  if (catId === 2) {
    return {
      serviceCategoryId: 2,
      categoryCode: "CS-02",
      categoryLabel: "Resorts, Campings y Complejos",
      unitsPlural: "Unidades del Complejo",
      primaryAddLabel: "Añadir Habitación / Suite",
      primaryUnitKind: "habitacion",
      secondaryAddLabel: "Añadir Cabaña / Bungalow",
      secondaryUnitKind: "cabana",
      inventoryButtonLabel: "Inventario de Unidades",
      sellsWholeProperty: false,
      unitExplanation:
        "Combina amenidades comunes del complejo con unidades tipo habitación/suite o cabañas, casas y mobilhomes.",
    };
  }

  if (catId === 3) {
    return {
      serviceCategoryId: 3,
      categoryCode: "CS-03",
      categoryLabel: "Inmuebles y Viviendas Vacacionales",
      unitsPlural: "Dormitorios",
      primaryAddLabel: "Añadir Dormitorio",
      primaryUnitKind: "dormitorio",
      inventoryButtonLabel: "Inventario de Dormitorios",
      sellsWholeProperty: true,
      unitExplanation:
        "Se comercializa y reserva el inmueble completo; sus estancias de descanso se denominan dormitorios.",
    };
  }

  if (catId === 4) {
    return {
      serviceCategoryId: 4,
      categoryCode: "CS-04",
      categoryLabel: "Alojamiento en Embarcaciones y Servicios Náuticos",
      unitsPlural: "Camarotes",
      primaryAddLabel: "Añadir Camarote",
      primaryUnitKind: "camarote",
      inventoryButtonLabel: "Inventario de Camarotes",
      sellsWholeProperty: true,
      unitExplanation:
        "Se comercializa la embarcación completa (en puerto o con navegación); sus dormitorios se denominan camarotes.",
    };
  }

  return {
    serviceCategoryId: 1,
    categoryCode: "CS-01",
    categoryLabel: "Hoteles y Hospedajes con Recepción",
    unitsPlural: "Habitaciones y Suites",
    primaryAddLabel: "Añadir Habitación",
    primaryUnitKind: "habitacion",
    secondaryAddLabel: "Añadir Suite",
    secondaryUnitKind: "suite",
    inventoryButtonLabel: "Inventario de Habitaciones y Suites",
    sellsWholeProperty: false,
    unitExplanation:
      "Habitaciones (C05.1, una estancia) y Suites (C05.2, dos o más estancias / recámaras) vendibles por unidad.",
  };
}

export function getServiceCategoryMetaV16(
  serviceCategoryId?: number | null,
  subcategoryId?: number | null
): {
  categoryCode: string;
  categoryName: string;
  subcategoryCode: string;
  subcategoryName: string;
} {
  const cat =
    SERVICE_CATEGORIES_V15.find((c) => c.id === Number(serviceCategoryId || 1)) ||
    SERVICE_CATEGORIES_V15[0];
  const sub =
    SERVICE_SUBCATEGORIES_V15.find((s) => s.id === Number(subcategoryId || 1)) ||
    SERVICE_SUBCATEGORIES_V15.find((s) => s.serviceCategoryId === cat.id && s.isParent) ||
    SERVICE_SUBCATEGORIES_V15[0];

  return {
    categoryCode: cat.code,
    categoryName: cat.frontTitle,
    subcategoryCode: sub.code,
    subcategoryName: sub.name,
  };
}

/**
 * Resuelve de forma segura las referencias C00.1.18.1–C00.1.18.18 hacia la
 * dirección postal legible C00.1.19 (respetando formato VE / ES y datos heredados).
 */
export function composeSegmentedPostalAddress(
  tagValues: Record<string, any>,
  countryIso: CountryCodeV15 = "VE",
  fallbackAddress = ""
): string {
  const clean = (k: string) => String(tagValues?.[k] ?? "").trim();

  const rawTipoVia = clean("C00.1.18.1");
  const effectiveTipoVia =
    rawTipoVia.toUpperCase() === TIPO_VIA_OTRO_VALUE
      ? clean("C00.1.18.1_custom")
      : rawTipoVia;

  const streetPart = [effectiveTipoVia, clean("C00.1.18.2"), clean("C00.1.18.3")]
    .filter(Boolean)
    .join(" ");

  const interiorPart = [
    clean("C00.1.18.4") ? `Portal ${clean("C00.1.18.4")}` : "",
    clean("C00.1.18.5") ? `Bloque ${clean("C00.1.18.5")}` : "",
    clean("C00.1.18.6") ? `Esc. ${clean("C00.1.18.6")}` : "",
    clean("C00.1.18.7") ? `Piso ${clean("C00.1.18.7")}` : "",
    clean("C00.1.18.8") ? `Pta. ${clean("C00.1.18.8")}` : "",
  ]
    .filter(Boolean)
    .join(", ");

  const buildingPart = clean("C00.1.18.16");
  const sectorPart =
    countryIso === "VE"
      ? [clean("C00.1.18.14"), clean("C00.1.18.13"), clean("C00.1.18.15")]
          .filter(Boolean)
          .join(", ")
      : clean("C00.1.18.15");

  const geoPart =
    countryIso === "VE"
      ? [clean("C00.1.18.11"), clean("C00.1.18.10"), clean("C00.1.18.12")]
          .filter(Boolean)
          .join(", ")
      : [clean("C00.1.18.11"), clean("C00.1.18.10"), clean("C00.1.18.9")]
          .filter(Boolean)
          .join(", ");

  const zipPart = clean("C00.1.18.18") ? `CP ${clean("C00.1.18.18")}` : "";
  const refPart = clean("C00.1.18.17");

  const assembled = [streetPart, interiorPart, buildingPart, sectorPart, geoPart, zipPart, refPart]
    .filter(Boolean)
    .join(" · ");

  if (assembled) return assembled;
  if (clean("C00.1.19")) return clean("C00.1.19");
  return String(fallbackAddress || "").trim();
}

export interface V16StoredEstablishmentConfig {
  countryIso: CountryCodeV15;
  countryCategoryId: number;
  selectedCategoryId: number;
  selectedSubcategoryId: number;
  tagValues: Record<string, any>;
  poiList: any[];
  sharedKitchen: {
    enabled: boolean;
    amenities: string[];
  };
  updatedAt: string;
}

export interface V16PartialSectionPatch {
  sectionId: string;
  partialTagValues?: Record<string, any>;
  poiList?: any[];
  serviceCategoryId?: number;
  subcategoryId?: number;
  countryIso?: CountryCodeV15;
}

/**
 * Función pura de guardado parcial (PATCH/MERGE acotado por sección):
 * Fusiona ÚNICAMENTE las claves de la sección modificada preservando el resto
 * de etiquetas de otros pasos, el estado de cocina compartida (C05.19 + C06.3.3.1..14)
 * y la dirección postal compuesta (C00.1.19) sin sobrescribir campos ajenos.
 */
export function mergeV16PartialSectionPayload(
  existing: Partial<V16StoredEstablishmentConfig> | null | undefined,
  patch: V16PartialSectionPatch
): V16StoredEstablishmentConfig {
  const prevTags: Record<string, any> = {
    ...(existing?.tagValues && typeof existing.tagValues === "object"
      ? existing.tagValues
      : {}),
  };

  const nextCountry: CountryCodeV15 =
    patch.countryIso || existing?.countryIso || "VE";
  const nextCatId =
    Number(patch.serviceCategoryId ?? existing?.selectedCategoryId ?? 1) || 1;
  const nextSubId =
    Number(patch.subcategoryId ?? existing?.selectedSubcategoryId ?? 1) || 1;

  const mergedTags: Record<string, any> = {
    ...prevTags,
    ...(patch.partialTagValues || {}),
  };

  // Si se editaron campos segmentados C00.1.18.*, recomponer automáticamente C00.1.19
  const touchedAddressSegment = Object.keys(patch.partialTagValues || {}).some((k) =>
    k.startsWith("C00.1.18.")
  );
  if (touchedAddressSegment) {
    const composed = composeSegmentedPostalAddress(mergedTags, nextCountry, prevTags["C00.1.19"]);
    if (composed) {
      mergedTags["C00.1.19"] = composed;
    }
  }

  // Consistencia condicional de Cocina Compartida (DOC 77 V16_2: C05.20 -> C06.3.3.1..C06.3.3.14)
  // Mantiene retrocompatibilidad si un caller antiguo envía C05.19 en el patch del establecimiento
  const hasExplicitV16Toggle = Boolean(
    patch.partialTagValues && V16_SHARED_KITCHEN_TOGGLE_CODE in patch.partialTagValues
  );
  const hasLegacyToggle = Boolean(
    patch.partialTagValues &&
      !hasExplicitV16Toggle &&
      V16_SHARED_KITCHEN_LEGACY_CODE in patch.partialTagValues &&
      patch.sectionId.includes("paso-3")
  );
  if (hasLegacyToggle) {
    mergedTags[V16_SHARED_KITCHEN_TOGGLE_CODE] = Boolean(
      patch.partialTagValues![V16_SHARED_KITCHEN_LEGACY_CODE]
    );
  }

  const sharedKitchenEnabled = isEstablishmentSharedKitchenEnabledV16(
    mergedTags,
    existing?.sharedKitchen
  );
  if (!sharedKitchenEnabled) {
    for (const code of V16_SHARED_KITCHEN_AMENITY_CODES) {
      if (hasExplicitV16Toggle || hasLegacyToggle) {
        mergedTags[code] = false;
      }
    }
  }

  const activeKitchenAmenities = sharedKitchenEnabled
    ? V16_SHARED_KITCHEN_AMENITY_CODES.filter((code) => Boolean(mergedTags[code]))
    : [];

  return {
    countryIso: nextCountry,
    countryCategoryId: nextCountry === "VE" ? 1 : 2,
    selectedCategoryId: nextCatId,
    selectedSubcategoryId: nextSubId,
    tagValues: mergedTags,
    poiList: Array.isArray(patch.poiList)
      ? patch.poiList
      : Array.isArray(existing?.poiList)
        ? existing.poiList
        : [],
    sharedKitchen: {
      enabled: sharedKitchenEnabled,
      amenities: [...activeKitchenAmenities],
    },
    updatedAt: new Date().toISOString(),
  };
}

export function getV16LocalStorageKey(establishmentId: number | string): string {
  return `hdv_wizard_v15_${establishmentId}`;
}

export function readV16EstablishmentConfigLocal(
  establishmentId: number | string
): Partial<V16StoredEstablishmentConfig> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(getV16LocalStorageKey(establishmentId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function writeV16EstablishmentConfigLocal(
  establishmentId: number | string,
  config: V16StoredEstablishmentConfig
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      getV16LocalStorageKey(establishmentId),
      JSON.stringify(config)
    );
    window.localStorage.setItem("hdv_v15_active_property_config", JSON.stringify(config));
  } catch {
    // noop
  }
}

/**
 * Ejecuta un PATCH / UPSERT parcial acotado por sección sobre `public.establishments`
 * (vía RPC `patch_establishment_v16_section` con RLS del propietario o fallback UPDATE seguro
 * sin tocar jamás columnas protegidas de valoración de Google).
 */
export async function patchEstablishmentV16Section(params: {
  establishmentId: number | string;
  dbEstablishmentId?: number | null;
  existingState?: Partial<V16StoredEstablishmentConfig> | null;
  patch: V16PartialSectionPatch;
}): Promise<{
  ok: boolean;
  persistedInSupabase: boolean;
  mergedConfig: V16StoredEstablishmentConfig;
  error?: string;
}> {
  const localExisting = readV16EstablishmentConfigLocal(params.establishmentId);
  const baseState = params.existingState || localExisting || {};

  const mergedConfig = mergeV16PartialSectionPayload(baseState, params.patch);
  writeV16EstablishmentConfigLocal(params.establishmentId, mergedConfig);

  const numericDbId = Number(params.dbEstablishmentId ?? params.establishmentId);
  const canPersistDb = Number.isFinite(numericDbId) && numericDbId > 0 && numericDbId < 900000;

  if (!canPersistDb) {
    return {
      ok: true,
      persistedInSupabase: false,
      mergedConfig,
    };
  }

  // 1. Intentar RPC atómico server-side (hace JSONB `||` partial merge con RLS del propietario)
  try {
    const { error: rpcError } = await supabase.rpc("patch_establishment_v16_section", {
      p_establishment_id: numericDbId,
      p_section_id: params.patch.sectionId,
      p_partial_tags: params.patch.partialTagValues || {},
      p_poi_list: Array.isArray(params.patch.poiList) ? params.patch.poiList : null,
      p_shared_kitchen: mergedConfig.sharedKitchen,
      p_service_category_id: mergedConfig.selectedCategoryId,
      p_subcategory_id: mergedConfig.selectedSubcategoryId,
      p_country_category_id: mergedConfig.countryCategoryId,
    });
    if (!rpcError) {
      return {
        ok: true,
        persistedInSupabase: true,
        mergedConfig,
      };
    }
  } catch {
    // Continuar al fallback de UPDATE directo si la migración RPC aún no se ejecuta
  }

  // 2. Fallback seguro: leer JSONB vigente de BD para evitar sobreescrituras y hacer UPDATE acotado
  try {
    const { data: currentRow } = await supabase
      .from("establishments")
      .select("v15_tags_values, points_of_interest, v15_wizard_state, service_category_id, subcategory_id, country_category_id")
      .eq("id", numericDbId)
      .maybeSingle();

    const dbMerged = mergeV16PartialSectionPayload(
      {
        countryIso: currentRow?.country_category_id === 2 ? "ES" : mergedConfig.countryIso,
        selectedCategoryId: currentRow?.service_category_id ?? mergedConfig.selectedCategoryId,
        selectedSubcategoryId: currentRow?.subcategory_id ?? mergedConfig.selectedSubcategoryId,
        tagValues:
          currentRow?.v15_tags_values && typeof currentRow.v15_tags_values === "object"
            ? currentRow.v15_tags_values
            : mergedConfig.tagValues,
        poiList: Array.isArray(currentRow?.points_of_interest)
          ? currentRow.points_of_interest
          : mergedConfig.poiList,
      },
      params.patch
    );

    const updatePayload: Record<string, any> = {
      country_category_id: dbMerged.countryCategoryId,
      service_category_id: dbMerged.selectedCategoryId,
      subcategory_id: dbMerged.selectedSubcategoryId,
      v15_tags_values: dbMerged.tagValues,
      points_of_interest: dbMerged.poiList,
      v15_wizard_state: {
        ...(currentRow?.v15_wizard_state && typeof currentRow.v15_wizard_state === "object"
          ? currentRow.v15_wizard_state
          : {}),
        lastEditedSection: params.patch.sectionId,
        sharedKitchen: dbMerged.sharedKitchen,
        version: "V16",
        updatedAt: dbMerged.updatedAt,
      },
    };

    // Sincronizar columnas de contacto/dirección visibles si fueron parte explícita del patch
    const pTags = params.patch.partialTagValues || {};
    if (typeof pTags["C00.1.1"] === "string" && pTags["C00.1.1"].trim()) {
      updatePayload.name = pTags["C00.1.1"].trim();
    }
    if (typeof pTags["C00.1.4"] === "string") {
      updatePayload.website = pTags["C00.1.4"].trim();
    }
    if (typeof pTags["C00.1.9"] === "string") {
      updatePayload.description = pTags["C00.1.9"].trim();
    }
    if (
      typeof dbMerged.tagValues["C00.1.19"] === "string" &&
      (Object.keys(pTags).some((k) => k.startsWith("C00.1.18.")) || "C00.1.19" in pTags)
    ) {
      updatePayload.address = dbMerged.tagValues["C00.1.19"].trim();
    }
    if (typeof pTags["C00.3.2.6"] === "string" && pTags["C00.3.2.6"].trim()) {
      updatePayload.whatsapp = pTags["C00.3.2.6"].trim();
    }
    if (typeof pTags["C00.3.2.3"] === "string" && pTags["C00.3.2.3"].trim()) {
      updatePayload.phone = pTags["C00.3.2.3"].trim();
    }

    const { error: updateErr } = await supabase
      .from("establishments")
      .update(updatePayload)
      .eq("id", numericDbId);

    if (updateErr) {
      return {
        ok: true,
        persistedInSupabase: false,
        mergedConfig: dbMerged,
        error: updateErr.message,
      };
    }

    writeV16EstablishmentConfigLocal(params.establishmentId, dbMerged);
    return {
      ok: true,
      persistedInSupabase: true,
      mergedConfig: dbMerged,
    };
  } catch (err: any) {
    return {
      ok: true,
      persistedInSupabase: false,
      mergedConfig,
      error: err?.message || "Guardado local exitoso; sincronización DB diferida.",
    };
  }
}
