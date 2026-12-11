/**
 * Política centralizada de acceso restringido para cuentas de propietarios en modo pruebas / inducción.
 *
 * Regla estricta para `ramiropf26@gmail.com`:
 * - Puede operar todos los módulos del panel de propietario ÚNICAMENTE sobre sus 3 establecimientos de prueba:
 *   1. Hostal Entre 2 Aguas (ID 81 · Posadas)
 *   2. Hotel Boutique Valle del Turbio / Valles del Turbio (ID 82 · Hoteles)
 *   3. La casa de Jerónimo (ID 301 · Agencias de Viajes)
 * - Tiene BLOQUEADO por completo cualquier acceso a paneles administrativos globales de Hoteles de Venezuela,
 *   consolas internas (`/admin`, `/admin/*`, `/andromeda`, `/crm`, `/centaurus`, `/hdv-acceso-llc2027`),
 *   auditoría general, configuración global o gestión de otros establecimientos.
 */

export const RESTRICTED_SANDBOX_OWNER_EMAILS = new Set<string>([
  "ramiropf26@gmail.com",
]);

export const RAMIRO_SANDBOX_OWNER_UUID = "f5fedca0-7394-449b-af79-cb4378f5e919";

export const RAMIRO_ALLOWED_ESTABLISHMENT_IDS = new Set<number>([81, 82, 301]);

export const RAMIRO_ALLOWED_ESTABLISHMENT_SLUGS = new Set<string>([
  "hostal-entre-2-aguas",
  "hotel-boutique-valle-del-turbio",
  "hotel-boutique-valles-del-turbio",
  "la-casa-de-jer-nimo",
  "la-casa-de-jeronimo",
]);

const RAMIRO_ALLOWED_NORMALIZED_NAMES = new Set<string>([
  "hostal entre 2 aguas",
  "hotel boutique valle del turbio",
  "hotel boutique valles del turbio",
  "la casa de jeronimo",
]);

function normalizeTextForAccess(value?: string | null): string {
  if (!value) return "";
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isRestrictedSandboxOwnerEmail(email?: string | null): boolean {
  if (!email) return false;
  return RESTRICTED_SANDBOX_OWNER_EMAILS.has(email.toLowerCase().trim());
}

export function isEstablishmentAllowedForRestrictedOwner(
  est?: {
    id?: number | string | null;
    slug?: string | null;
    name?: string | null;
    title?: string | null;
    owner_user_id?: string | null;
  } | null,
  email?: string | null
): boolean {
  if (!isRestrictedSandboxOwnerEmail(email)) return true;
  if (!est) return false;

  if (
    est.owner_user_id &&
    String(est.owner_user_id).toLowerCase().trim() === RAMIRO_SANDBOX_OWNER_UUID
  ) {
    return true;
  }

  const numericId = Number(est.id);
  if (!Number.isNaN(numericId) && RAMIRO_ALLOWED_ESTABLISHMENT_IDS.has(numericId)) {
    return true;
  }

  const cleanSlug = String(est.slug || "").toLowerCase().trim();
  if (cleanSlug && RAMIRO_ALLOWED_ESTABLISHMENT_SLUGS.has(cleanSlug)) {
    return true;
  }

  const normName = normalizeTextForAccess(est.name || est.title);
  if (normName && RAMIRO_ALLOWED_NORMALIZED_NAMES.has(normName)) {
    return true;
  }

  return false;
}

export interface SandboxFallbackEstablishment {
  id: number;
  name: string;
  slug: string;
  status: string;
  category_name: string;
  category_id: number;
  destination_name: string;
  destination_id: number;
  rating_avg: number;
  review_count: number;
  created_at: string;
  address: string;
  phone: string;
  whatsapp: string;
  website: string;
  description: string;
  membership_tier: string;
  services: string;
}

export function getRestrictedSandboxFallbackEstablishments(): SandboxFallbackEstablishment[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 81,
      name: "Hostal Entre 2 Aguas",
      slug: "hostal-entre-2-aguas",
      status: "approved",
      category_name: "Posadas",
      category_id: 2,
      destination_name: "Barquisimeto",
      destination_id: 4,
      rating_avg: 4.9,
      review_count: 28,
      created_at: nowIso,
      address: "Barquisimeto, Estado Lara",
      phone: "+58 412-0000000",
      whatsapp: "+58 412-0000000",
      website: "https://hostalentre2aguas.com",
      description: "Posada de prueba asignada al panel de propietario para validación de módulos de hospedaje.",
      membership_tier: "premium",
      services: "Reservas Directas, Wi-Fi, Aire Acondicionado, Atención Personalizada",
    },
    {
      id: 82,
      name: "Hotel Boutique Valle del Turbio",
      slug: "hotel-boutique-valle-del-turbio",
      status: "approved",
      category_name: "Hoteles",
      category_id: 1,
      destination_name: "Barquisimeto",
      destination_id: 4,
      rating_avg: 4.8,
      review_count: 19,
      created_at: nowIso,
      address: "Barquisimeto, Estado Lara",
      phone: "+58 412-0000000",
      whatsapp: "+58 412-0000000",
      website: "",
      description: "Hotel boutique de prueba asignado al panel de propietario para evaluación operativa.",
      membership_tier: "premium",
      services: "Habitaciones Boutique, Desayuno, Estacionamiento, Reservas Directas",
    },
    {
      id: 301,
      name: "La casa de Jerónimo",
      slug: "la-casa-de-jer-nimo",
      status: "pending",
      category_name: "Agencias de Viajes",
      category_id: 11,
      destination_name: "Mérida",
      destination_id: 9,
      rating_avg: 4.8,
      review_count: 12,
      created_at: nowIso,
      address: "Mérida, Estado Mérida",
      phone: "+58 412-0000000",
      whatsapp: "+58 412-0000000",
      website: "",
      description: "Establecimiento de prueba asignado al panel de propietario para pruebas de módulo Agencia y Experiencias.",
      membership_tier: "basico",
      services: "Paquetes Turísticos, Traslados, Atención WhatsApp Directa",
    },
  ];
}
