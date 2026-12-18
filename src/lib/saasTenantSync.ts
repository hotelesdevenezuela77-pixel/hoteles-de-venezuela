import { supabase } from "./supabase";
import type { SalesPreRegistrationReceipt } from "./salesDepartmentStore";

/**
 * Evento global emitido al completar una sincronización desde `/pre-registro`
 * para que Directorio, Ficha de Detalle y Aplicación Web SaaS reflejen cambios
 * en tiempo real manteniendo aislamiento estricto por tenant.
 */
export const HDV_SAAS_SYNC_UPDATED_EVENT = "hdv_saas_sync_updated";

export interface SaaSSyncRoomItem {
  id?: number | string;
  establishment_id?: number | string;
  establishment_slug?: string;
  room_sync_key?: string;
  name: string;
  description?: string;
  beds_summary?: string;
  capacity: number;
  price_per_night: number;
  size_m2?: number;
  category?: string;
  amenities?: string | string[];
  primary_image?: string;
  cover_image?: string;
  photos?: string[];
  is_active?: boolean;
}

export interface SaaSSyncProfilePayload {
  version: number;
  tenant_id: string;
  folio: string;
  slug: string;
  establishment_id: number | null;
  is_saas: boolean;
  plan_id: string;
  modality: string;
  membership_tier: string;
  name: string;
  short_description: string;
  category_name: string;
  destination_name: string;
  city: string;
  state: string;
  address: string;
  whatsapp: string;
  phone: string;
  official_email: string;
  official_website: string;
  latitude: number | null;
  longitude: number | null;
  base_price_from: number;
  show_official_prices: boolean;
  primary_image: string;
  gallery_images: string[];
  badges: {
    has_power_plant?: boolean;
    has_water_247?: boolean;
    has_starlink?: boolean;
    is_pet_friendly?: boolean;
    has_hdv_seal?: boolean;
  };
  key_service_pills: string[];
  services: string[];
  rooms: SaaSSyncRoomItem[];
  synced_at: string;
}

export interface PreRegistrationSyncInput {
  establishmentId?: number | string | null;
  slug: string;
  folio: string;
  tenantId?: string | null;
  isSaaS?: boolean;
  planId?: string;
  modality?: string;
  membershipTier?: string;
  isFeatured?: boolean;
  publishDirectly?: boolean;
  hasHdvSeal?: boolean;
  isAdminSession?: boolean;
  isThemeParkZoo?: boolean;
  ratingAvg?: number | null;
  name: string;
  shortDescription: string;
  categoryName: string;
  categoryId?: number | null;
  destinationName: string;
  destinationId?: number | null;
  city: string;
  state: string;
  address?: string;
  whatsapp: string;
  phone?: string;
  officialEmail?: string;
  officialWebsite?: string;
  latitude?: number | string | null;
  longitude?: number | string | null;
  basePriceFrom?: number;
  showOfficialPrices?: boolean;
  hours?: string;
  primaryImage: string;
  galleryImages: string[];
  badges: {
    has_power_plant?: boolean;
    has_water_247?: boolean;
    has_starlink?: boolean;
    is_pet_friendly?: boolean;
    has_hdv_seal?: boolean;
  };
  keyServicePills: string[];
  services: string[];
  rooms: SaaSSyncRoomItem[];
}

export interface PreRegistrationSyncResult {
  establishmentId: number | null;
  tenantId: string;
  slug: string;
  folio: string;
  isSaaS: boolean;
  persistedEstablishment: boolean;
  persistedImages: boolean;
  persistedRoomsCount: number;
  saasProfile: SaaSSyncProfilePayload;
  warnings: string[];
}

const SAAS_ACTIVE_TIERS = new Set([
  "fundador",
  "diamante",
  "gold",
  "premium",
  "pro",
  "elite",
  "saas",
  "connect",
  "corporativo",
  "esencial",
  "hoteles_3_4",
  "hoteles-3-4",
]);

const SAAS_ACTIVE_MODALITIES = new Set([
  "fundadores_50",
  "fundador_50",
  "exclusivo_prestigio",
  "comercial_estandar",
  "saas_pro",
  "saas_elite",
]);

export function normalizeRoomSyncKey(name?: string | null): string {
  return String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .trim();
}

export function resolveCanonicalTenantId(params: {
  tenantId?: string | null;
  slug?: string | null;
  folio?: string | null;
  establishmentId?: number | string | null;
}): string {
  const explicit = String(params.tenantId || "").trim().toLowerCase();
  if (explicit) return explicit;
  const cleanSlug = String(params.slug || "").trim().toLowerCase();
  if (cleanSlug) return `tenant:${cleanSlug}`;
  const cleanFolio = String(params.folio || "").trim().toUpperCase();
  if (cleanFolio) return `folio:${cleanFolio}`;
  return `est:${String(params.establishmentId || "pending")}`;
}

/**
 * Determina de forma global y dinámica (sin hardcoding por cliente)
 * si una cuenta/establecimiento tiene plan o flag SaaS activo.
 */
export function isSaaSAccount(input?: {
  is_saas?: boolean | null;
  isSaaS?: boolean | null;
  tenant_id?: string | null;
  folio?: string | null;
  membership_tier?: string | null;
  membershipTier?: string | null;
  modality?: string | null;
  plan_id?: string | null;
  planId?: string | null;
  has_reservations_enabled?: boolean | null;
  saas_config?: any;
  facility_photos?: any;
} | null): boolean {
  if (!input) return false;
  if (input.is_saas === true || input.isSaaS === true) return true;
  if (input.saas_config?.is_saas === true) return true;
  if (input.facility_photos?.saas_sync?.is_saas === true) return true;
  if (input.has_reservations_enabled === true) return true;
  if (input.tenant_id && String(input.tenant_id).trim().length > 0) return true;

  const tier = String(input.membership_tier || input.membershipTier || "")
    .trim()
    .toLowerCase();
  if (tier && SAAS_ACTIVE_TIERS.has(tier)) return true;

  const mod = String(input.modality || "").trim().toLowerCase();
  if (mod && SAAS_ACTIVE_MODALITIES.has(mod)) return true;

  const plan = String(input.plan_id || input.planId || "").trim().toLowerCase();
  if (
    plan &&
    (plan.includes("saas") ||
      plan.includes("pro") ||
      plan.includes("elite") ||
      plan.includes("fundador") ||
      plan.includes("gold") ||
      plan.includes("premium") ||
      plan.includes("esencial") ||
      plan.includes("connect") ||
      plan.includes("diario") ||
      plan.includes("3-4"))
  ) {
    return true;
  }

  return false;
}

function parseNumericCoord(val?: number | string | null): number | null {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Number.parseFloat(val.trim());
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function normalizeUniquePhotoUrls(primary?: string | null, gallery?: string[] | null): string[] {
  const list: string[] = [];
  const seen = new Set<string>();
  for (const raw of [primary, ...(Array.isArray(gallery) ? gallery : [])]) {
    if (typeof raw !== "string") continue;
    const clean = raw.trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    list.push(clean);
  }
  return list;
}

/**
 * Extrae el snapshot SaaS unificado desde un registro de `public.establishments`
 * (leyendo tanto `saas_config` como `facility_photos.saas_sync`) y opcionalmente
 * lo complementa con el comprobante sincronizado por `folio`/`slug` sin mezclar tenants.
 */
export function extractSaaSSyncProfile(
  dbRow?: Record<string, any> | null,
  syncedReceipts?: SalesPreRegistrationReceipt[] | null
): SaaSSyncProfilePayload | null {
  const rawFromCol =
    dbRow?.saas_config && typeof dbRow.saas_config === "object"
      ? (dbRow.saas_config as Partial<SaaSSyncProfilePayload>)
      : null;
  const rawFromFacility =
    dbRow?.facility_photos &&
    typeof dbRow.facility_photos === "object" &&
    dbRow.facility_photos.saas_sync &&
    typeof dbRow.facility_photos.saas_sync === "object"
      ? (dbRow.facility_photos.saas_sync as Partial<SaaSSyncProfilePayload>)
      : null;

  const dbSlug = String(dbRow?.slug || rawFromCol?.slug || rawFromFacility?.slug || "")
    .trim()
    .toLowerCase();
  const dbFolio = String(dbRow?.folio || rawFromCol?.folio || rawFromFacility?.folio || "")
    .trim()
    .toUpperCase();
  const dbId = typeof dbRow?.id === "number" ? dbRow.id : null;

  // Buscar recibo coincidente SOLO por folio, slug o establishmentId exacto (aislamiento estricto)
  const matchedReceipt = Array.isArray(syncedReceipts)
    ? syncedReceipts.find((r) => {
        if (!r) return false;
        const rFolio = String(r.folio || "").trim().toUpperCase();
        const rSlug = String(r.establishmentSlug || "").trim().toLowerCase();
        if (dbFolio && rFolio && dbFolio === rFolio) return true;
        if (dbSlug && rSlug && dbSlug === rSlug) return true;
        if (dbId && r.establishmentId && Number(r.establishmentId) === dbId) return true;
        return false;
      }) || null
    : null;

  if (!rawFromCol && !rawFromFacility && !matchedReceipt) {
    return null;
  }

  // Elegir la fuente con timestamp más reciente entre JSONB en DB y recibo sincronizado
  const dbSyncedAt = String(rawFromCol?.synced_at || rawFromFacility?.synced_at || "");
  const receiptUpdatedAt = String(
    matchedReceipt?.updatedAtIso || matchedReceipt?.confirmedAtIso || matchedReceipt?.createdAtIso || ""
  );
  const preferReceipt =
    Boolean(matchedReceipt) &&
    (!dbSyncedAt || (receiptUpdatedAt && receiptUpdatedAt > dbSyncedAt));

  const baseJson = {
    ...(rawFromCol || {}),
    ...(rawFromFacility || {}),
  };

  const mergedPrimary =
    (preferReceipt ? matchedReceipt?.primaryImage : baseJson.primary_image) ||
    baseJson.primary_image ||
    matchedReceipt?.primaryImage ||
    "";
  const mergedGallery = normalizeUniquePhotoUrls(
    mergedPrimary,
    preferReceipt
      ? [
          ...(Array.isArray(matchedReceipt?.galleryImages) ? matchedReceipt.galleryImages : []),
          ...(Array.isArray(baseJson.gallery_images) ? baseJson.gallery_images : []),
        ]
      : [
          ...(Array.isArray(baseJson.gallery_images) ? baseJson.gallery_images : []),
          ...(Array.isArray(matchedReceipt?.galleryImages) ? matchedReceipt.galleryImages : []),
        ]
  );

  const mergedRoomsRaw =
    preferReceipt && Array.isArray(matchedReceipt?.realRooms) && matchedReceipt.realRooms.length > 0
      ? matchedReceipt.realRooms
      : Array.isArray(baseJson.rooms) && baseJson.rooms.length > 0
        ? baseJson.rooms
        : Array.isArray(matchedReceipt?.realRooms)
          ? matchedReceipt.realRooms
          : [];

  const slug = dbSlug || String(matchedReceipt?.establishmentSlug || "").trim().toLowerCase();
  const folio = dbFolio || String(matchedReceipt?.folio || "").trim().toUpperCase();
  const tenantId = resolveCanonicalTenantId({
    tenantId: dbRow?.tenant_id || baseJson.tenant_id,
    slug,
    folio,
    establishmentId: dbId || matchedReceipt?.establishmentId,
  });

  const basePrice = Number(
    (preferReceipt ? matchedReceipt?.basePriceFrom : baseJson.base_price_from) ??
      baseJson.base_price_from ??
      matchedReceipt?.basePriceFrom ??
      dbRow?.base_price ??
      dbRow?.price_min ??
      0
  );

  return {
    version: 1,
    tenant_id: tenantId,
    folio,
    slug,
    establishment_id:
      dbId ??
      (typeof matchedReceipt?.establishmentId === "number" ? matchedReceipt.establishmentId : null),
    is_saas: isSaaSAccount({
      is_saas: dbRow?.is_saas ?? baseJson.is_saas,
      tenant_id: tenantId,
      folio,
      membership_tier: dbRow?.membership_tier || baseJson.membership_tier,
      modality: baseJson.modality || matchedReceipt?.modality,
      plan_id: baseJson.plan_id || matchedReceipt?.planId,
      has_reservations_enabled: dbRow?.has_reservations_enabled,
      saas_config: rawFromCol,
      facility_photos: dbRow?.facility_photos,
    }),
    plan_id: String(baseJson.plan_id || matchedReceipt?.planId || ""),
    modality: String(baseJson.modality || matchedReceipt?.modality || ""),
    membership_tier: String(dbRow?.membership_tier || baseJson.membership_tier || "basic"),
    name: String(
      (preferReceipt ? matchedReceipt?.establishmentTitle : baseJson.name) ||
        baseJson.name ||
        dbRow?.name ||
        matchedReceipt?.establishmentTitle ||
        ""
    ).trim(),
    short_description: String(
      (preferReceipt ? matchedReceipt?.shortDescription : baseJson.short_description) ||
        baseJson.short_description ||
        dbRow?.description ||
        matchedReceipt?.shortDescription ||
        ""
    ).trim(),
    category_name: String(
      baseJson.category_name || matchedReceipt?.categoryName || dbRow?.categories?.name || ""
    ).trim(),
    destination_name: String(
      baseJson.destination_name ||
        matchedReceipt?.destinationName ||
        dbRow?.destinations?.name ||
        ""
    ).trim(),
    city: String(baseJson.city || matchedReceipt?.city || dbRow?.city || "").trim(),
    state: String(baseJson.state || matchedReceipt?.state || dbRow?.state || "").trim(),
    address: String(baseJson.address || dbRow?.address || "").trim(),
    whatsapp: String(
      (preferReceipt ? matchedReceipt?.whatsappNumber : baseJson.whatsapp) ||
        baseJson.whatsapp ||
        dbRow?.whatsapp ||
        matchedReceipt?.whatsappNumber ||
        dbRow?.phone ||
        ""
    ).trim(),
    phone: String(
      baseJson.phone || dbRow?.phone || matchedReceipt?.whatsappNumber || dbRow?.whatsapp || ""
    ).trim(),
    official_email: String(
      baseJson.official_email || matchedReceipt?.officialEmail || dbRow?.email || ""
    ).trim(),
    official_website: String(
      baseJson.official_website || matchedReceipt?.officialWebsite || dbRow?.website || ""
    ).trim(),
    latitude: parseNumericCoord(
      baseJson.latitude ?? matchedReceipt?.latitude ?? dbRow?.latitude ?? null
    ),
    longitude: parseNumericCoord(
      baseJson.longitude ?? matchedReceipt?.longitude ?? dbRow?.longitude ?? null
    ),
    base_price_from: Number.isFinite(basePrice) && basePrice > 0 ? basePrice : 0,
    show_official_prices:
      typeof baseJson.show_official_prices === "boolean"
        ? baseJson.show_official_prices
        : Number.isFinite(basePrice) && basePrice > 0,
    primary_image: mergedPrimary || mergedGallery[0] || "",
    gallery_images: mergedGallery,
    badges: {
      ...(matchedReceipt?.badges || {}),
      ...(baseJson.badges || {}),
    },
    key_service_pills: Array.isArray(
      preferReceipt ? matchedReceipt?.keyServicePills : baseJson.key_service_pills
    )
      ? ((preferReceipt
          ? matchedReceipt?.keyServicePills
          : baseJson.key_service_pills) as string[])
      : Array.isArray(baseJson.key_service_pills)
        ? baseJson.key_service_pills
        : Array.isArray(matchedReceipt?.keyServicePills)
          ? matchedReceipt.keyServicePills
          : [],
    services: Array.isArray(baseJson.services) ? baseJson.services : [],
    rooms: mergedRoomsRaw.map((rm: any, idx: number) => ({
      id: rm.id ?? `saas-rm-${idx + 1}`,
      establishment_id: dbId ?? undefined,
      establishment_slug: slug,
      room_sync_key: rm.room_sync_key || normalizeRoomSyncKey(rm.name),
      name: String(rm.name || "").trim(),
      description: String(rm.description || rm.beds_summary || "").trim(),
      beds_summary: String(rm.beds_summary || rm.description || "").trim(),
      capacity: Math.max(1, Number(rm.capacity) || 2),
      price_per_night: Math.max(0, Number(rm.price_per_night) || 0),
      size_m2: rm.size_m2 ? Number(rm.size_m2) : undefined,
      category: String(rm.category || "Habitación").trim(),
      amenities: rm.amenities || "",
      primary_image: rm.primary_image || rm.cover_image || (Array.isArray(rm.photos) ? rm.photos[0] : "") || "",
      cover_image: rm.cover_image || rm.primary_image || (Array.isArray(rm.photos) ? rm.photos[0] : "") || "",
      photos: Array.isArray(rm.photos) ? rm.photos.filter(Boolean) : [],
      is_active: rm.is_active !== false,
    })),
    synced_at: dbSyncedAt || receiptUpdatedAt || new Date().toISOString(),
  };
}

/**
 * Resuelve habitaciones de forma ESTRICTAMENTE AISLADA por tenant (`establishment_id` / `slug`).
 * Nunca mezcla habitaciones de otro establecimiento ni inyecta catálogos genéricos ajenos.
 */
export async function resolveTenantRoomsStrictly(params: {
  establishmentId?: number | string | null;
  slug?: string | null;
  saasProfile?: SaaSSyncProfilePayload | null;
  validatedReceipt?: SalesPreRegistrationReceipt | null;
}): Promise<SaaSSyncRoomItem[]> {
  const numericId =
    typeof params.establishmentId === "number" && Number.isFinite(params.establishmentId)
      ? params.establishmentId
      : typeof params.establishmentId === "string" && /^\d+$/.test(params.establishmentId.trim())
        ? Number(params.establishmentId.trim())
        : null;
  const cleanSlug = String(params.slug || "").trim().toLowerCase();

  // 1. Fuente primaria: Supabase `public.rooms` filtrado estrictamente por `establishment_id`
  let dbRooms: any[] = [];
  if (numericId && numericId > 0 && numericId < 900000) {
    try {
      const { data, error } = await supabase
        .from("rooms")
        .select("*")
        .eq("establishment_id", numericId);
      if (!error && Array.isArray(data)) {
        dbRooms = data.filter((r: any) => r && r.is_active !== false);
      }
    } catch {
      // Fallback limpio a snapshot JSONB del mismo tenant
    }
  }

  // 2. Snapshot JSONB en `establishments.saas_config` / `facility_photos.saas_sync` del MISMO tenant
  const saasRooms = Array.isArray(params.saasProfile?.rooms)
    ? params.saasProfile.rooms.filter((r) => r && r.is_active !== false && r.name)
    : [];

  // 3. Recibo de pre-registro validado/sincronizado del MISMO tenant
  const receiptRooms = Array.isArray(params.validatedReceipt?.realRooms)
    ? params.validatedReceipt.realRooms.filter((r) => r && r.name)
    : [];

  // 4. Respaldo local `hdv_custom_rooms` ESTRICTAMENTE filtrado al mismo `establishment_id` o `slug`
  let localRooms: any[] = [];
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem("hdv_custom_rooms");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          localRooms = parsed.filter((r: any) => {
            if (!r || r.is_active === false) return false;
            const rId =
              typeof r.establishment_id === "number"
                ? r.establishment_id
                : /^\d+$/.test(String(r.establishment_id || ""))
                  ? Number(r.establishment_id)
                  : null;
            const rSlug = String(r.establishment_slug || "").trim().toLowerCase();
            if (numericId && rId && numericId === rId) return true;
            if (cleanSlug && rSlug && cleanSlug === rSlug) return true;
            return false;
          });
        }
      }
    } catch {
      // ignore malformed localStorage
    }
  }

  // Combinar con precedencia de datos más completos y recientes sin duplicar unidades
  // Orden: local/receipt/saasRooms primero y `dbRooms` al final (o priorizando `saasRooms` cuando contiene descripción/camas enriquecidas)
  const uniqueMap = new Map<string, SaaSSyncRoomItem>();
  const ingest = (list: any[], sourcePriority: "db" | "saas" | "receipt" | "local") => {
    for (const rm of list) {
      const rawName = String(rm.name || rm.nombre || rm.title || rm.room_number || "").trim();
      const key = normalizeRoomSyncKey(rawName || String(rm.id || ""));
      if (!key) continue;

      const prev = uniqueMap.get(key);
      const cover =
        rm.primary_image ||
        rm.cover_image ||
        (Array.isArray(rm.photos) && rm.photos[0]) ||
        (Array.isArray(rm.fotos) && rm.fotos[0]) ||
        prev?.primary_image ||
        "";
      const photosArr = Array.from(
        new Set(
          [
            cover,
            ...(Array.isArray(rm.photos) ? rm.photos : []),
            ...(Array.isArray(rm.fotos) ? rm.fotos : []),
            ...(Array.isArray(prev?.photos) ? prev.photos : []),
          ]
            .map((u) => String(u || "").trim())
            .filter(Boolean)
        )
      );

      const price = Number(
        rm.price_per_night ?? rm.tarifa_base ?? rm.price_usd ?? rm.price ?? prev?.price_per_night ?? 0
      );
      const cap = Number(rm.capacity ?? rm.capacidad_max ?? rm.max_guests ?? prev?.capacity ?? 2);
      const beds = String(rm.beds_summary || rm.description || rm.descripcion || prev?.beds_summary || "").trim();

      uniqueMap.set(key, {
        ...(prev || {}),
        id: sourcePriority === "db" && rm.id ? rm.id : prev?.id || rm.id || key,
        establishment_id: numericId ?? prev?.establishment_id ?? rm.establishment_id,
        establishment_slug: cleanSlug || prev?.establishment_slug || rm.establishment_slug,
        room_sync_key: key,
        name: rawName || prev?.name || "Habitación",
        description: String(rm.description || rm.descripcion || beds || prev?.description || "").trim(),
        beds_summary: beds,
        capacity: Number.isFinite(cap) && cap > 0 ? cap : 2,
        price_per_night: Number.isFinite(price) && price >= 0 ? price : 0,
        size_m2: rm.size_m2 ? Number(rm.size_m2) : prev?.size_m2,
        category: String(rm.category || rm.categoria || prev?.category || "Habitación").trim(),
        amenities: rm.amenities ?? rm.comodidades ?? prev?.amenities ?? "",
        primary_image: cover,
        cover_image: cover,
        photos: photosArr,
        is_active: true,
      });
    }
  };

  ingest(localRooms, "local");
  ingest(receiptRooms, "receipt");
  ingest(saasRooms, "saas");
  ingest(dbRooms, "db");

  return Array.from(uniqueMap.values());
}

/**
 * Propaga automáticamente cualquier registro, edición o actualización realizada desde `/pre-registro`
 * a la única fuente de verdad en Supabase (PostgreSQL + JSONB) y a los 3 destinos:
 *   1. Directorio (`establishments` + `establishment_images` + caché sincronizada)
 *   2. Página de detalle (`/establecimiento/:slug`, habitaciones y contacto directo)
 *   3. Aplicación Web del cliente SaaS (`TenantApp` / `SaaSTenantLandingPage`, filtrada por tenant/folio)
 *
 * Aplica de forma GLOBAL a TODOS los clientes SaaS (nunca hardcoded a un solo cliente)
 * manteniendo aislamiento estricto entre tenants.
 */
export async function syncPreRegistrationToAllDestinations(
  input: PreRegistrationSyncInput
): Promise<PreRegistrationSyncResult> {
  const warnings: string[] = [];
  const cleanSlug = String(input.slug || "").trim().toLowerCase();
  const cleanFolio = String(input.folio || "").trim().toUpperCase();
  const numericLat = parseNumericCoord(input.latitude);
  const numericLng = parseNumericCoord(input.longitude);
  const allPhotos = normalizeUniquePhotoUrls(input.primaryImage, input.galleryImages);
  const primaryImg = allPhotos[0] || "";
  const effectiveBasePrice =
    !input.isThemeParkZoo && typeof input.basePriceFrom === "number" && input.basePriceFrom > 0
      ? input.basePriceFrom
      : 0;
  const cleanContactPhone = String(input.whatsapp || input.phone || "").trim();

  const resolvedIsSaaS = isSaaSAccount({
    is_saas: input.isSaaS,
    tenant_id: input.tenantId,
    folio: cleanFolio,
    membership_tier: input.membershipTier,
    modality: input.modality,
    plan_id: input.planId,
    has_reservations_enabled: input.isSaaS,
  });

  // 1. Resolver el registro existente en `public.establishments` sin cruzar entre tenants
  let resolvedEstablishmentId: number | null =
    typeof input.establishmentId === "number" &&
    Number.isFinite(input.establishmentId) &&
    input.establishmentId > 0 &&
    input.establishmentId < 900000
      ? input.establishmentId
      : null;

  let existingFacilityPhotos: Record<string, any> = {};
  try {
    let existingRow: any = null;
    if (resolvedEstablishmentId) {
      const { data } = await supabase
        .from("establishments")
        .select("id, slug, facility_photos, has_reservations_enabled")
        .eq("id", resolvedEstablishmentId)
        .maybeSingle();
      if (data) existingRow = data;
    }
    if (!existingRow && cleanSlug) {
      const { data } = await supabase
        .from("establishments")
        .select("id, slug, facility_photos, has_reservations_enabled")
        .eq("slug", cleanSlug)
        .maybeSingle();
      if (data) existingRow = data;
    }
    if (existingRow?.id) {
      resolvedEstablishmentId = Number(existingRow.id);
      if (existingRow.facility_photos && typeof existingRow.facility_photos === "object") {
        existingFacilityPhotos = { ...existingRow.facility_photos };
      }
    }
  } catch (err: any) {
    warnings.push(`Lectura previa de establecimiento: ${err?.message || "modo fallback"}`);
  }

  const tenantId = resolveCanonicalTenantId({
    tenantId: input.tenantId,
    slug: cleanSlug,
    folio: cleanFolio,
    establishmentId: resolvedEstablishmentId,
  });

  const normalizedRooms: SaaSSyncRoomItem[] = (!input.isThemeParkZoo && Array.isArray(input.rooms)
    ? input.rooms
    : []
  )
    .filter((rm) => rm && String(rm.name || "").trim().length > 0)
    .map((rm, idx) => {
      const cleanName = String(rm.name || "").trim();
      const rmPhotos = normalizeUniquePhotoUrls(rm.primary_image || rm.cover_image, rm.photos);
      return {
        id: rm.id ?? `room-${idx + 1}`,
        establishment_id: resolvedEstablishmentId ?? undefined,
        establishment_slug: cleanSlug,
        room_sync_key: rm.room_sync_key || normalizeRoomSyncKey(cleanName),
        name: cleanName,
        description: String(rm.description || rm.beds_summary || "").trim(),
        beds_summary: String(rm.beds_summary || rm.description || "").trim(),
        capacity: Math.max(1, Number(rm.capacity) || 2),
        price_per_night: Math.max(0, Number(rm.price_per_night) || 0),
        size_m2: rm.size_m2 ? Number(rm.size_m2) : undefined,
        category: String(rm.category || "Habitación").trim(),
        amenities: rm.amenities ?? "",
        primary_image: rmPhotos[0] || "",
        cover_image: rmPhotos[0] || "",
        photos: rmPhotos,
        is_active: rm.is_active !== false,
      };
    });

  const nowIso = new Date().toISOString();
  const saasProfile: SaaSSyncProfilePayload = {
    version: 1,
    tenant_id: tenantId,
    folio: cleanFolio,
    slug: cleanSlug,
    establishment_id: resolvedEstablishmentId,
    is_saas: resolvedIsSaaS,
    plan_id: String(input.planId || ""),
    modality: String(input.modality || ""),
    membership_tier: String(input.membershipTier || "basic"),
    name: String(input.name || "").trim(),
    short_description: String(input.shortDescription || "").trim(),
    category_name: String(input.categoryName || "").trim(),
    destination_name: String(input.destinationName || "").trim(),
    city: String(input.city || "").trim(),
    state: String(input.state || "").trim(),
    address: String(input.address || `${input.city || ""}, ${input.state || ""}`).replace(/^,\s*|,\s*$/g, "").trim(),
    whatsapp: cleanContactPhone,
    phone: cleanContactPhone,
    official_email: String(input.officialEmail || "").trim(),
    official_website: String(input.officialWebsite || "").trim(),
    latitude: numericLat,
    longitude: numericLng,
    base_price_from: effectiveBasePrice,
    show_official_prices: Boolean(input.showOfficialPrices && effectiveBasePrice > 0),
    primary_image: primaryImg,
    gallery_images: allPhotos,
    badges: { ...input.badges },
    key_service_pills: Array.isArray(input.keyServicePills) ? input.keyServicePills : [],
    services: Array.isArray(input.services) ? input.services : [],
    rooms: normalizedRooms,
    synced_at: nowIso,
  };

  // Preservar branding y area_photos previos en `facility_photos` y fusionar `saas_sync` + portada/galería
  const prevBranding =
    existingFacilityPhotos.branding && typeof existingFacilityPhotos.branding === "object"
      ? existingFacilityPhotos.branding
      : {};
  const prevAreaPhotos =
    existingFacilityPhotos.area_photos && typeof existingFacilityPhotos.area_photos === "object"
      ? existingFacilityPhotos.area_photos
      : {};

  const mergedFacilityPhotos: Record<string, any> = {
    ...existingFacilityPhotos,
    branding: {
      ...prevBranding,
      ...(primaryImg ? { banner_url: primaryImg } : {}),
    },
    ...(allPhotos.length > 0
      ? {
          area_photos: {
            ...prevAreaPhotos,
            galeria: allPhotos,
            ...(primaryImg ? { fachada: Array.from(new Set([primaryImg, ...(Array.isArray(prevAreaPhotos.fachada) ? prevAreaPhotos.fachada : [])])) } : {}),
          },
        }
      : {}),
    saas_sync: saasProfile,
  };

  // 2. Persistir en `public.establishments` usando SOLO columnas 100% verificadas en producción (0 HTTP 400)
  const canonicalEstablishmentPayload: Record<string, any> = {
    name: saasProfile.name,
    slug: cleanSlug,
    description: saasProfile.short_description,
    address: saasProfile.address,
    city: saasProfile.city,
    state: saasProfile.state,
    phone: input.isThemeParkZoo ? cleanContactPhone || null : cleanContactPhone,
    whatsapp: input.isThemeParkZoo ? cleanContactPhone || null : cleanContactPhone,
    ...(saasProfile.official_email ? { email: saasProfile.official_email } : {}),
    ...(saasProfile.official_website ? { website: saasProfile.official_website } : {}),
    ...(input.isAdminSession && input.ratingAvg !== undefined
      ? {
          rating_avg:
            typeof input.ratingAvg === "number" && Number.isFinite(input.ratingAvg) && input.ratingAvg > 0
              ? Number(Math.min(5, Math.max(1, input.ratingAvg)).toFixed(1))
              : null,
        }
      : {}),
    ...(input.isThemeParkZoo ? { price_level: "", hours: input.hours || "" } : {}),
    is_featured: Boolean(input.isFeatured),
    has_hdv_seal: Boolean(input.hasHdvSeal),
    has_reservations_enabled: resolvedIsSaaS,
    membership_tier: saasProfile.membership_tier,
    status: input.publishDirectly ? "approved" : "pending",
    services: JSON.stringify(saasProfile.services),
    facility_photos: mergedFacilityPhotos,
    latitude: numericLat,
    longitude: numericLng,
    ...(input.destinationId ? { destination_id: input.destinationId } : {}),
    ...(input.categoryId ? { category_id: input.categoryId } : {}),
  };

  let persistedEstablishment = false;
  try {
    if (resolvedEstablishmentId) {
      const { data: updatedEst, error: updateErr } = await supabase
        .from("establishments")
        .update(canonicalEstablishmentPayload)
        .eq("id", resolvedEstablishmentId)
        .select("id")
        .maybeSingle();
      if (!updateErr && updatedEst?.id) {
        resolvedEstablishmentId = Number(updatedEst.id);
        persistedEstablishment = true;
      } else if (updateErr) {
        warnings.push(`Update establishments: ${updateErr.message}`);
      }
    } else {
      const { data: upsertedEst, error: upsertErr } = await supabase
        .from("establishments")
        .upsert(canonicalEstablishmentPayload, { onConflict: "slug" })
        .select("id")
        .maybeSingle();
      if (!upsertErr && upsertedEst?.id) {
        resolvedEstablishmentId = Number(upsertedEst.id);
        persistedEstablishment = true;
      } else if (upsertErr) {
        warnings.push(`Upsert establishments: ${upsertErr.message}`);
      }
    }

    // Actualizar establishment_id dentro de saasProfile tras resolver el ID real
    saasProfile.establishment_id = resolvedEstablishmentId;
    saasProfile.rooms = saasProfile.rooms.map((rm) => ({
      ...rm,
      establishment_id: resolvedEstablishmentId ?? rm.establishment_id,
    }));

    // Sincronizar columnas SaaS dedicadas (si la migración SQL 20261218 ya fue aplicada en Supabase)
    if (persistedEstablishment && resolvedEstablishmentId) {
      const extendedPayload: Record<string, any> = {
        is_saas: resolvedIsSaaS,
        tenant_id: tenantId,
        folio: cleanFolio || null,
        saas_config: saasProfile,
        saas_synced_at: nowIso,
        price_min: effectiveBasePrice > 0 ? effectiveBasePrice : null,
        base_price: effectiveBasePrice > 0 ? effectiveBasePrice : null,
      };
      await supabase
        .from("establishments")
        .update(extendedPayload)
        .eq("id", resolvedEstablishmentId)
        .then(({ error }) => {
          // Si la migración aún no se ejecuta en el SQL Editor, `facility_photos.saas_sync` ya garantiza persistencia 100%
          if (error && !/column .* does not exist/i.test(error.message || "")) {
            warnings.push(`Extended SaaS metadata: ${error.message}`);
          }
        });
    }
  } catch (err: any) {
    warnings.push(`Establishments sync: ${err?.message || "error de red"}`);
  }

  // 3. Sincronizar galería de fotos en `public.establishment_images` (aislado a `resolvedEstablishmentId`)
  let persistedImages = false;
  if (resolvedEstablishmentId && allPhotos.length > 0) {
    try {
      await supabase
        .from("establishment_images")
        .delete()
        .eq("establishment_id", resolvedEstablishmentId);
      const { error: imgErr } = await supabase.from("establishment_images").insert(
        allPhotos.map((imgUrl, idx) => ({
          establishment_id: resolvedEstablishmentId,
          image_url: imgUrl,
          is_primary: idx === 0,
        }))
      );
      if (!imgErr) {
        persistedImages = true;
      } else {
        warnings.push(`establishment_images: ${imgErr.message}`);
      }
    } catch (err: any) {
      warnings.push(`establishment_images: ${err?.message || "error"}`);
    }
  }

  // 4. Sincronización idempotente de `public.rooms` aislada por `establishment_id` (sin duplicar filas ni tocar otros tenants)
  let persistedRoomsCount = 0;
  if (!input.isThemeParkZoo && resolvedEstablishmentId && normalizedRooms.length > 0) {
    try {
      const { data: existingDbRooms } = await supabase
        .from("rooms")
        .select("id, name, is_active")
        .eq("establishment_id", resolvedEstablishmentId);

      const existingByKey = new Map<string, any>();
      if (Array.isArray(existingDbRooms)) {
        for (const row of existingDbRooms) {
          const k = normalizeRoomSyncKey(row.name);
          if (k && !existingByKey.has(k)) {
            existingByKey.set(k, row);
          }
        }
      }

      const incomingKeys = new Set<string>();
      for (const rm of normalizedRooms) {
        const key = rm.room_sync_key || normalizeRoomSyncKey(rm.name);
        if (!key) continue;
        incomingKeys.add(key);

        const roomPayload: Record<string, any> = {
          establishment_id: resolvedEstablishmentId,
          name: rm.name,
          description: rm.beds_summary || rm.description || "",
          capacity: rm.capacity || 2,
          price_per_night: rm.price_per_night || 0,
          amenities: Array.isArray(rm.amenities) ? rm.amenities.join(", ") : String(rm.amenities || ""),
          category: rm.category || "Habitación",
          is_active: true,
          ...(rm.primary_image ? { primary_image: rm.primary_image, cover_image: rm.primary_image } : {}),
          ...(Array.isArray(rm.photos) && rm.photos.length > 0 ? { photos: rm.photos } : {}),
        };

        const existingMatch = existingByKey.get(key);
        if (existingMatch?.id) {
          const { error: updRoomErr } = await supabase
            .from("rooms")
            .update(roomPayload)
            .eq("id", existingMatch.id)
            .eq("establishment_id", resolvedEstablishmentId);
          if (!updRoomErr) persistedRoomsCount++;
        } else {
          const { error: insRoomErr } = await supabase.from("rooms").insert(roomPayload);
          if (!insRoomErr) persistedRoomsCount++;
        }
      }

      // Desactivar suavemente (sin borrar historial) habitaciones previamente cargadas que ya no están en la lista editada
      if (Array.isArray(existingDbRooms)) {
        for (const row of existingDbRooms) {
          const k = normalizeRoomSyncKey(row.name);
          if (k && !incomingKeys.has(k) && row.is_active !== false) {
            await supabase
              .from("rooms")
              .update({ is_active: false })
              .eq("id", row.id)
              .eq("establishment_id", resolvedEstablishmentId);
          }
        }
      }
    } catch (err: any) {
      warnings.push(`rooms sync: ${err?.message || "error"}`);
    }
  }

  // 5. Sincronizar cachés locales estrictamente segmentadas por tenant (sin contaminar otros clientes)
  if (typeof window !== "undefined") {
    // 5a. Habitaciones locales `hdv_custom_rooms`: reemplazar SOLO las del tenant actual
    try {
      const localRoomsKey = "hdv_custom_rooms";
      const existingLocalRooms: any[] = JSON.parse(localStorage.getItem(localRoomsKey) || "[]");
      const otherTenantsRooms = Array.isArray(existingLocalRooms)
        ? existingLocalRooms.filter((item: any) => {
            if (!item) return false;
            const sameSlug =
              cleanSlug && String(item.establishment_slug || "").trim().toLowerCase() === cleanSlug;
            const sameId =
              resolvedEstablishmentId && Number(item.establishment_id) === resolvedEstablishmentId;
            return !sameSlug && !sameId;
          })
        : [];

      const tenantRoomsToCache = normalizedRooms.map((rm, idx) => ({
        id: typeof rm.id === "number" ? rm.id : Date.now() + idx + 10,
        establishment_id: resolvedEstablishmentId ?? Date.now(),
        establishment_slug: cleanSlug,
        room_sync_key: rm.room_sync_key,
        name: rm.name,
        description: rm.beds_summary || rm.description || "",
        beds_summary: rm.beds_summary || rm.description || "",
        capacity: rm.capacity || 2,
        price_per_night: rm.price_per_night || 0,
        size_m2: rm.size_m2,
        category: rm.category || "Habitación",
        amenities: rm.amenities || "",
        primary_image: rm.primary_image || "",
        cover_image: rm.cover_image || "",
        photos: rm.photos || [],
        is_active: true,
      }));

      localStorage.setItem(
        localRoomsKey,
        JSON.stringify([...tenantRoomsToCache, ...otherTenantsRooms])
      );
    } catch {
      // ignore localStorage quota errors
    }

    // 5b. Configuración SaaS del cliente (`hdv_tenants_configurations`): actualizar/crear SOLO para este tenant si es SaaS
    if (resolvedIsSaaS) {
      try {
        const tenantsKey = "hdv_tenants_configurations";
        const savedTenants: any[] = JSON.parse(localStorage.getItem(tenantsKey) || "[]");
        const cleanDomain = saasProfile.official_website
          ? saasProfile.official_website
              .replace(/^https?:\/\//i, "")
              .replace(/\/.*$/, "")
              .trim()
          : `${cleanSlug}.hotelesdevenezuela.com`;

        const existingIdx = Array.isArray(savedTenants)
          ? savedTenants.findIndex(
              (t: any) =>
                (t?.slug && String(t.slug).toLowerCase() === cleanSlug) ||
                (resolvedEstablishmentId && Number(t?.establishment_id) === resolvedEstablishmentId) ||
                (cleanFolio && t?.folio && String(t.folio).toUpperCase() === cleanFolio)
            )
          : -1;

        const prevTenant = existingIdx >= 0 ? savedTenants[existingIdx] : null;
        const nextTenantEntry = {
          ...(prevTenant || {}),
          establishment_id: resolvedEstablishmentId || prevTenant?.establishment_id || Date.now(),
          tenant_id: tenantId,
          folio: cleanFolio || prevTenant?.folio || "",
          is_saas: true,
          slug: cleanSlug,
          name: saasProfile.name,
          template: prevTenant?.template || "A",
          domain: prevTenant?.domain || cleanDomain,
          branding: {
            primary_color: prevTenant?.branding?.primary_color || "#00C8D4",
            secondary_color: prevTenant?.branding?.secondary_color || "#9B00CC",
            accent_color: prevTenant?.branding?.accent_color || "#FF0096",
            font_title: prevTenant?.branding?.font_title || "Playfair Display",
            font_body: prevTenant?.branding?.font_body || "Montserrat",
            logo_url: prevTenant?.branding?.logo_url || primaryImg || "/images/logo-hdv-transparent.png",
            banner_url: primaryImg || prevTenant?.branding?.banner_url || "",
          },
          modules: prevTenant?.modules || {
            reservas: true,
            pos: false,
            galeria: true,
            contacto: true,
            cms: true,
          },
          contact: {
            phone: saasProfile.phone || prevTenant?.contact?.phone || "",
            whatsapp: saasProfile.whatsapp || prevTenant?.contact?.whatsapp || "",
            email: saasProfile.official_email || prevTenant?.contact?.email || "",
            instagram: prevTenant?.contact?.instagram || "",
          },
          saas_profile: saasProfile,
        };

        const nextList = Array.isArray(savedTenants) ? [...savedTenants] : [];
        if (existingIdx >= 0) {
          nextList[existingIdx] = nextTenantEntry;
        } else {
          nextList.push(nextTenantEntry);
        }
        localStorage.setItem(tenantsKey, JSON.stringify(nextList));
        window.dispatchEvent(
          new CustomEvent("hdv_tenant_config_updated", { detail: nextTenantEntry })
        );
      } catch {
        // ignore localStorage errors
      }
    }

    // 5c. Emitir evento global con payload del tenant para actualización en vivo en los 3 destinos
    window.dispatchEvent(
      new CustomEvent(HDV_SAAS_SYNC_UPDATED_EVENT, {
        detail: {
          tenantId,
          folio: cleanFolio,
          slug: cleanSlug,
          establishmentId: resolvedEstablishmentId,
          isSaaS: resolvedIsSaaS,
          saasProfile,
        },
      })
    );
  }

  return {
    establishmentId: resolvedEstablishmentId,
    tenantId,
    slug: cleanSlug,
    folio: cleanFolio,
    isSaaS: resolvedIsSaaS,
    persistedEstablishment,
    persistedImages,
    persistedRoomsCount,
    saasProfile,
    warnings,
  };
}
