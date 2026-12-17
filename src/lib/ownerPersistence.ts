import { resolveRealEstablishmentForLead } from "@/components/layout/TrackedWhatsAppButton";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Tablas detectadas como no disponibles aún en el schema cache de PostgREST
 * durante la sesión actual (ej. antes de aplicar la migración SQL).
 * Evita repetir peticiones 404 PGRST205 en consola en cada render o interacción.
 */
const unavailableTables = new Set<string>();

export function isValidUuid(value: unknown): boolean {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

export function isTableUnavailable(tableName: string): boolean {
  return unavailableTables.has(tableName);
}

export function markTableUnavailableIfMissing(tableName: string, error: any): boolean {
  if (!error) return false;
  const code = String(error?.code || "").toUpperCase();
  const status = Number(error?.status || error?.statusCode || 0);
  const message = String(error?.message || error?.details || "").toLowerCase();

  const isMissingTable =
    code === "PGRST205" ||
    code === "42P01" ||
    status === 404 ||
    message.includes("could not find the table") ||
    message.includes("schema cache") ||
    (message.includes("relation") && message.includes("does not exist"));

  if (isMissingTable) {
    unavailableTables.add(tableName);
    return true;
  }
  return false;
}

/**
 * Resuelve el ID real de `public.establishments` para persistencia segura con FK y RLS.
 * - Si el establecimiento ya tiene un ID real (< 900000 y > 0), lo devuelve directamente.
 * - Si tiene un ID sintético de Pre-Registro (>= 900000), intenta resolverlo por `slug` o `name`.
 * - Si todavía no existe una fila real en `public.establishments`, retorna `null` para evitar
 *   errores de clave foránea o consultas inválidas contra Supabase (manteniendo respaldo local).
 */
export async function resolvePersistableEstablishmentId(params: {
  establishmentId?: number | null;
  establishmentSlug?: string | null;
  establishmentName?: string | null;
}): Promise<number | null> {
  const rawId =
    typeof params.establishmentId === "number" &&
    Number.isFinite(params.establishmentId) &&
    params.establishmentId > 0
      ? Math.trunc(params.establishmentId)
      : null;

  if (rawId !== null && rawId < 900000) {
    return rawId;
  }

  const resolved = await resolveRealEstablishmentForLead({
    establishmentId: rawId,
    establishmentSlug: params.establishmentSlug,
    establishmentName: params.establishmentName,
  });

  if (resolved.id && Number.isFinite(resolved.id) && resolved.id > 0 && resolved.id < 900000) {
    return Math.trunc(resolved.id);
  }

  return null;
}

export function createClientUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
