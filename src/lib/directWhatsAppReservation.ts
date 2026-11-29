/**
 * Sistema Oficial de Reserva Directa Precargada por WhatsApp (0% Comisiones · Trato Directo)
 * Hoteles de Venezuela (hotelesdevenezuela.com) — Webmasterpro Entertainment Corporation, C.A. & Hoteles de Venezuela LLC
 *
 * REGLA ESTRICTA DE INTEGRIDAD DE DATOS:
 * - Utiliza única y exclusivamente las habitaciones/unidades reales asociadas al establecimiento.
 * - Prohibido inventar, hardcodear o rellenar habitaciones ficticias, tarifas simuladas o monedas inexistentes.
 * - Nunca emite valores undefined, null o NaN en la interfaz ni en el mensaje precargado de WhatsApp.
 */

export interface RealEstablishmentRoom {
  id: string | number;
  name: string;
  codeOrNumber?: string;
  capacity?: number;
  availableUnits?: number;
  pricePerNight?: number;
  currency?: string;
  bedsSummary?: string;
  sizeM2?: number;
  description?: string;
  amenities?: string[];
  primaryImage?: string;
}

export interface SelectedRoomOrderItem {
  room: RealEstablishmentRoom;
  quantity: number;
}

export interface GuestComposition {
  adults: number;
  children: number;
  totalGuests: number;
}

export interface DirectWhatsAppReservationOrder {
  reservationCode: string; // Ej: HDV-RES-20261129-A8F3 (idempotente para la misma selección)
  signatureKey: string;    // Hash determinista de la selección para reutilizar el mismo código si se reabre/reenvía
  createdAtIso: string;
  establishmentId: number | string;
  establishmentSlug: string;
  establishmentName: string;
  destinationLabel?: string;
  whatsappRaw?: string;
  whatsappNormalized: string; // Solo dígitos para https://wa.me/<telefono>
  selectedRooms: SelectedRoomOrderItem[];
  totalRoomsCount: number;
  guests: GuestComposition;
  checkInDate?: string;
  checkOutDate?: string;
  nightsCount?: number;
  touristName?: string;
  touristPhone?: string;
  touristEmail?: string;
  notes?: string;
}

const ORDERS_STORAGE_KEY = "hdv_direct_whatsapp_reservation_orders_v1";

/**
 * Normaliza un número telefónico venezolano o internacional para enlaces https://wa.me/<telefono>
 * eliminando espacios, signos '+', guiones, paréntesis o puntos.
 * Si es un número móvil/fijo venezolano de 11 dígitos que inicia en '0' (ej. 0414..., 0412..., 0424...),
 * convierte el '0' inicial al código de país '58'. Si tiene 10 dígitos y empieza en 412/414/424/416/426/2..., antepone '58'.
 */
export function normalizeWhatsAppPhoneForWaMe(rawPhone?: string | null): string {
  if (!rawPhone || typeof rawPhone !== "string") return "";
  const digitsOnly = rawPhone.replace(/\D/g, "");
  if (!digitsOnly || digitsOnly.length < 7) return "";

  if (digitsOnly.length === 11 && digitsOnly.startsWith("0")) {
    return `58${digitsOnly.slice(1)}`;
  }
  if (digitsOnly.length === 10 && /^(412|414|424|416|426|2\d{2})/.test(digitsOnly)) {
    return `58${digitsOnly}`;
  }
  return digitsOnly;
}

/**
 * Mapea y sanea los registros reales de habitaciones del establecimiento (desde Supabase / pre-registro / JSONB)
 * sin inventar ningún campo ausente ni rellenar precios ficticios.
 */
export function normalizeRealEstablishmentRooms(
  rawRooms: any[] | null | undefined,
  options?: { allowOfficialPrice?: boolean; fallbackImage?: string }
): RealEstablishmentRoom[] {
  if (!Array.isArray(rawRooms) || rawRooms.length === 0) return [];

  const allowPrice = options?.allowOfficialPrice !== false;
  const result: RealEstablishmentRoom[] = [];
  const seenKeys = new Set<string>();

  rawRooms.forEach((raw, idx) => {
    if (!raw || raw.is_active === false) return;
    const rawName = String(raw.name || raw.nombre || raw.title || "").trim();
    if (!rawName) return;

    const dedupKey = rawName
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();

    if (!dedupKey || seenKeys.has(dedupKey)) return;
    seenKeys.add(dedupKey);

    const rawCap = Number(raw.capacity ?? raw.capacidad_max ?? raw.max_guests);
    const validCapacity = Number.isFinite(rawCap) && rawCap > 0 ? Math.round(rawCap) : undefined;

    const rawQty = Number(raw.quantity ?? raw.available_units ?? raw.unidades);
    const validQty = Number.isFinite(rawQty) && rawQty > 0 ? Math.round(rawQty) : undefined;

    const rawPrice = Number(raw.price_per_night ?? raw.tarifa_base ?? raw.price_usd ?? raw.price);
    const validPrice =
      allowPrice && Number.isFinite(rawPrice) && rawPrice > 0 && rawPrice !== 100
        ? Math.round(rawPrice * 100) / 100
        : undefined;

    const rawCurrency = String(raw.currency || raw.moneda || (validPrice !== undefined ? "USD" : "")).trim();
    const validCurrency = validPrice !== undefined && rawCurrency ? rawCurrency : undefined;

    const rawSize = Number(raw.size_m2 ?? raw.sizeM2);
    const validSize = Number.isFinite(rawSize) && rawSize > 0 ? Math.round(rawSize) : undefined;

    const bedsSummary =
      typeof raw.beds_summary === "string" && raw.beds_summary.trim()
        ? raw.beds_summary.trim()
        : typeof raw.bed_type === "string" && raw.bed_type.trim()
        ? raw.bed_type.trim()
        : undefined;

    const codeOrNumber =
      raw.room_number !== undefined && raw.room_number !== null && String(raw.room_number).trim()
        ? String(raw.room_number).trim()
        : raw.code !== undefined && raw.code !== null && String(raw.code).trim()
        ? String(raw.code).trim()
        : undefined;

    const description =
      typeof raw.description === "string" && raw.description.trim()
        ? raw.description.trim()
        : typeof raw.descripcion === "string" && raw.descripcion.trim()
        ? raw.descripcion.trim()
        : undefined;

    let amenities: string[] | undefined;
    if (Array.isArray(raw.amenities)) {
      const clean = raw.amenities.map((a: any) => String(a || "").trim()).filter(Boolean);
      if (clean.length > 0) amenities = clean;
    } else if (typeof raw.amenities === "string" && raw.amenities.trim()) {
      const clean = raw.amenities
        .split(",")
        .map((a: string) => a.trim())
        .filter(Boolean);
      if (clean.length > 0) amenities = clean;
    }

    const primaryImage =
      (Array.isArray(raw.photos) && raw.photos[0]) ||
      raw.primary_image ||
      raw.cover_image ||
      raw.image_url ||
      options?.fallbackImage ||
      undefined;

    result.push({
      id: raw.id ?? `room-${idx + 1}`,
      name: rawName,
      codeOrNumber,
      capacity: validCapacity,
      availableUnits: validQty,
      pricePerNight: validPrice,
      currency: validCurrency,
      bedsSummary,
      sizeM2: validSize,
      description,
      amenities,
      primaryImage
    });
  });

  return result;
}

/**
 * Construye una firma determinista de los parámetros reales seleccionados en la orden
 * para que si el usuario reabre o reenvía la misma solicitud conserve exactamente el mismo código único.
 */
export function computeReservationOrderSignature(params: {
  establishmentId: number | string;
  establishmentSlug: string;
  selectedRooms: SelectedRoomOrderItem[];
  guests: GuestComposition;
  checkInDate?: string;
  checkOutDate?: string;
  nightsCount?: number;
  touristName?: string;
  touristPhone?: string;
  notes?: string;
}): string {
  const roomsKey = params.selectedRooms
    .filter(item => item.quantity > 0)
    .map(item => `${String(item.room.id)}:${item.room.name}:${item.quantity}`)
    .sort()
    .join("|");

  return [
    String(params.establishmentId || ""),
    String(params.establishmentSlug || "").toLowerCase(),
    roomsKey,
    `A${params.guests.adults}-C${params.guests.children}-T${params.guests.totalGuests}`,
    String(params.checkInDate || ""),
    String(params.checkOutDate || ""),
    String(params.nightsCount || ""),
    String(params.touristName || "").trim().toLowerCase(),
    String(params.touristPhone || "").replace(/\D/g, ""),
    String(params.notes || "").trim().toLowerCase()
  ].join("::");
}

function hashSignatureToHex(signature: string): string {
  let h = 2166136261;
  for (let i = 0; i < signature.length; i++) {
    h ^= signature.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).toUpperCase().padStart(8, "0");
}

/**
 * Genera o recupera el código único de reserva (ej. HDV-20261129-4F9A2C).
 * Si ya existe una orden creada con la misma firma en la sesión/almacenamiento, devuelve su mismo código.
 */
export function getOrCreateUniqueReservationOrder(params: {
  establishmentId: number | string;
  establishmentSlug: string;
  establishmentName: string;
  destinationLabel?: string;
  whatsappRaw?: string | null;
  selectedRooms: SelectedRoomOrderItem[];
  adults: number;
  children: number;
  checkInDate?: string;
  checkOutDate?: string;
  nightsCount?: number;
  touristName?: string;
  touristPhone?: string;
  touristEmail?: string;
  notes?: string;
}): DirectWhatsAppReservationOrder {
  const safeAdults = Math.max(1, Number.isFinite(params.adults) ? Math.round(params.adults) : 1);
  const safeChildren = Math.max(0, Number.isFinite(params.children) ? Math.round(params.children) : 0);
  const guests: GuestComposition = {
    adults: safeAdults,
    children: safeChildren,
    totalGuests: safeAdults + safeChildren
  };

  const validSelectedRooms = params.selectedRooms.filter(
    item => item && item.room && item.room.name && Number(item.quantity) > 0
  );
  const totalRoomsCount = validSelectedRooms.reduce((sum, item) => sum + item.quantity, 0);

  const cleanCheckIn = params.checkInDate?.trim() || undefined;
  const cleanCheckOut = params.checkOutDate?.trim() || undefined;
  let computedNights =
    typeof params.nightsCount === "number" && Number.isFinite(params.nightsCount) && params.nightsCount > 0
      ? Math.round(params.nightsCount)
      : undefined;

  if (cleanCheckIn && cleanCheckOut) {
    const startMs = new Date(cleanCheckIn).getTime();
    const endMs = new Date(cleanCheckOut).getTime();
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs) {
      computedNights = Math.max(1, Math.round((endMs - startMs) / 86400000));
    }
  }

  const signatureKey = computeReservationOrderSignature({
    establishmentId: params.establishmentId,
    establishmentSlug: params.establishmentSlug,
    selectedRooms: validSelectedRooms,
    guests,
    checkInDate: cleanCheckIn,
    checkOutDate: cleanCheckOut,
    nightsCount: computedNights,
    touristName: params.touristName,
    touristPhone: params.touristPhone,
    notes: params.notes
  });

  // Buscar si esta misma orden ya fue emitida para conservar exactamente su código único
  let storedOrders: DirectWhatsAppReservationOrder[] = [];
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) storedOrders = parsed;
      }
    } catch {}
  }

  const existingOrder = storedOrders.find(o => o && o.signatureKey === signatureKey);
  if (existingOrder) {
    return {
      ...existingOrder,
      whatsappRaw: params.whatsappRaw || existingOrder.whatsappRaw,
      whatsappNormalized: normalizeWhatsAppPhoneForWaMe(params.whatsappRaw || existingOrder.whatsappRaw)
    };
  }

  const now = new Date();
  const ymd = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("");
  const hashSuffix = hashSignatureToHex(signatureKey).slice(0, 6);
  const reservationCode = `HDV-${ymd}-${hashSuffix}`;

  const newOrder: DirectWhatsAppReservationOrder = {
    reservationCode,
    signatureKey,
    createdAtIso: now.toISOString(),
    establishmentId: params.establishmentId,
    establishmentSlug: params.establishmentSlug,
    establishmentName: params.establishmentName.trim(),
    destinationLabel: params.destinationLabel?.trim() || undefined,
    whatsappRaw: params.whatsappRaw?.trim() || undefined,
    whatsappNormalized: normalizeWhatsAppPhoneForWaMe(params.whatsappRaw),
    selectedRooms: validSelectedRooms,
    totalRoomsCount,
    guests,
    checkInDate: cleanCheckIn,
    checkOutDate: cleanCheckOut,
    nightsCount: computedNights,
    touristName: params.touristName?.trim() || undefined,
    touristPhone: params.touristPhone?.trim() || undefined,
    touristEmail: params.touristEmail?.trim() || undefined,
    notes: params.notes?.trim() || undefined
  };

  if (typeof window !== "undefined") {
    try {
      const updated = [newOrder, ...storedOrders.filter(o => o.reservationCode !== newOrder.reservationCode)].slice(
        0,
        100
      );
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  }

  return newOrder;
}

/**
 * Construye el mensaje de texto limpio y legible para WhatsApp con base exclusivamente en los datos reales
 * seleccionados en la orden (sin inventar valores ni incluir undefined, null o NaN).
 */
export function buildDirectWhatsAppReservationMessage(order: DirectWhatsAppReservationOrder): string {
  const lines: string[] = [];

  lines.push("🏨 *SOLICITUD DE RESERVA DIRECTA — HOTELES DE VENEZUELA*");
  lines.push(`🔖 *Código de Reserva:* ${order.reservationCode}`);
  lines.push(`📍 *Establecimiento:* ${order.establishmentName}`);
  if (order.destinationLabel) {
    lines.push(`🌎 *Ubicación:* ${order.destinationLabel}`);
  }
  lines.push("");

  // Habitaciones seleccionadas
  lines.push(`🛏️ *Habitaciones Solicitadas (${order.totalRoomsCount}):*`);
  order.selectedRooms.forEach(item => {
    const r = item.room;
    const detailsParts: string[] = [];
    if (r.codeOrNumber) {
      detailsParts.push(`Cód. ${r.codeOrNumber}`);
    }
    if (typeof r.capacity === "number" && Number.isFinite(r.capacity) && r.capacity > 0) {
      detailsParts.push(`Cap. ${r.capacity} ${r.capacity === 1 ? "persona" : "personas"}`);
    }
    if (typeof r.pricePerNight === "number" && Number.isFinite(r.pricePerNight) && r.pricePerNight > 0) {
      const curr = r.currency || "USD";
      detailsParts.push(`Tarifa: $${r.pricePerNight} ${curr}/noche`);
    }
    if (r.bedsSummary) {
      detailsParts.push(r.bedsSummary);
    }

    const detailsSuffix = detailsParts.length > 0 ? ` (${detailsParts.join(" · ")})` : "";
    lines.push(`• ${item.quantity}x ${r.name}${detailsSuffix}`);
  });
  lines.push("");

  // Composición de personas
  lines.push("👥 *Composición de Huéspedes:*");
  lines.push(`• Total de personas: ${order.guests.totalGuests}`);
  lines.push(`• Adultos: ${order.guests.adults}`);
  lines.push(`• Niños: ${order.guests.children}`);

  // Fechas / noches (solo si aplican o fueron seleccionadas)
  if (order.checkInDate || order.checkOutDate || (order.nightsCount && order.nightsCount > 0)) {
    lines.push("");
    lines.push("📅 *Estancia / Fechas:*");
    if (order.checkInDate) {
      lines.push(`• Check-in: ${order.checkInDate}`);
    }
    if (order.checkOutDate) {
      lines.push(`• Check-out: ${order.checkOutDate}`);
    }
    if (typeof order.nightsCount === "number" && Number.isFinite(order.nightsCount) && order.nightsCount > 0) {
      lines.push(`• Noches: ${order.nightsCount} ${order.nightsCount === 1 ? "noche" : "noches"}`);
    }
  }

  // Datos de contacto del turista (solo si fueron ingresados)
  if (order.touristName || order.touristPhone || order.touristEmail) {
    lines.push("");
    lines.push("👤 *Datos del Huésped:*");
    if (order.touristName) {
      lines.push(`• Nombre: ${order.touristName}`);
    }
    if (order.touristPhone) {
      lines.push(`• Teléfono / WhatsApp: ${order.touristPhone}`);
    }
    if (order.touristEmail) {
      lines.push(`• Correo: ${order.touristEmail}`);
    }
  }

  // Notas / requerimientos especiales (solo si el turista escribió algo)
  if (order.notes) {
    lines.push("");
    lines.push("📝 *Notas / Requerimientos:*");
    lines.push(order.notes);
  }

  lines.push("");
  lines.push(
    "✨ *Solicitud enviada desde Hoteles de Venezuela (hotelesdevenezuela.com) — 0% comisiones · Trato directo con el anfitrión.* Quedo atento(a) para confirmar disponibilidad y culminar mi reserva de forma personalizada."
  );

  return lines.join("\n");
}

/**
 * Construye la URL final https://wa.me/<telefono>?text=<mensaje_codificado>
 */
export function buildDirectWhatsAppReservationUrl(order: DirectWhatsAppReservationOrder): string | null {
  const cleanPhone = normalizeWhatsAppPhoneForWaMe(order.whatsappNormalized || order.whatsappRaw);
  if (!cleanPhone) return null;
  const message = buildDirectWhatsAppReservationMessage(order);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
