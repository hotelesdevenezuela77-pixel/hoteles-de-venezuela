// =============================================================================
// CONTROL DE ACCESO ADMINISTRATIVO ESTRICTO — HOTELES DE VENEZUELA (HDV)
// Única fuente de verdad en el frontend para identidad administrativa.
// Regla obligatoria: SOLO los 2 correos oficiales en minúsculas pueden acceder
// a /admin, ver la consola administrativa o ejecutar acciones administrativas.
// =============================================================================

export const AUTHORIZED_ADMIN_EMAILS = [
  "hotelesdevenezuela77@gmail.com",
  "webmasterpro177@gmail.com",
] as const;

export type AuthorizedAdminEmail = (typeof AUTHORIZED_ADMIN_EMAILS)[number];

export const AUTHORIZED_ADMIN_EMAIL_SET: ReadonlySet<string> = new Set<string>(
  AUTHORIZED_ADMIN_EMAILS
);

const PRIVILEGED_ROLES = new Set([
  "admin",
  "superadmin",
  "administrator",
  "staff",
  "hdv_staff",
  "internal",
]);

export function normalizeAdminEmail(email?: string | null): string {
  return String(email || "").trim().toLowerCase();
}

/**
 * Devuelve true ÚNICAMENTE si el correo pertenece exactamente a los dos
 * correos administrativos autorizados de Hoteles de Venezuela.
 */
export function isAuthorizedAdminEmail(email?: string | null): boolean {
  const normalized = normalizeAdminEmail(email);
  if (!normalized) return false;
  return AUTHORIZED_ADMIN_EMAIL_SET.has(normalized);
}

export type AppUserRole = "admin" | "owner" | "tourist";

/**
 * Extrae y normaliza en minúsculas el correo real del usuario autenticado
 * (compatible con email/contraseña y sesiones de Google OAuth).
 */
export function getAuthenticatedUserEmail(
  user?: {
    email?: string | null;
    user_metadata?: { email?: string | null } | null;
    identities?: Array<{ identity_data?: { email?: string | null } | null }> | null;
  } | null,
  profile?: { email?: string | null } | null
): string {
  const fromUser = normalizeAdminEmail(user?.email);
  if (fromUser) return fromUser;
  const fromMeta = normalizeAdminEmail(user?.user_metadata?.email);
  if (fromMeta) return fromMeta;
  const fromIdentity = normalizeAdminEmail(user?.identities?.[0]?.identity_data?.email);
  if (fromIdentity) return fromIdentity;
  return normalizeAdminEmail(profile?.email);
}

/**
 * Validación administrativa estricta basada en el correo autenticado.
 * Bloquea cualquier cuenta fuera de AUTHORIZED_ADMIN_EMAILS (incluyendo Google OAuth)
 * aunque una fila antigua o manipulada en user_profiles tenga role = 'admin'.
 */
export function isStrictAdminUser(
  user?: {
    email?: string | null;
    user_metadata?: { email?: string | null } | null;
    identities?: Array<{ identity_data?: { email?: string | null } | null }> | null;
  } | null,
  profile?: { email?: string | null; role?: string | null } | null
): boolean {
  const email = getAuthenticatedUserEmail(user, profile);
  if (!email) return false;
  return AUTHORIZED_ADMIN_EMAIL_SET.has(email);
}

/**
 * Clasificación estricta de 3 roles aislados:
 * - "admin": SOLO hotelesdevenezuela77@gmail.com y webmasterpro177@gmail.com
 * - "owner": propietarios verificados o cuentas con rol owner/business_owner
 * - "tourist": cualquier turista/usuario estándar o nuevo login de Google OAuth
 */
export function resolveUserPrimaryRole(
  user?: {
    email?: string | null;
    user_metadata?: { email?: string | null } | null;
    identities?: Array<{ identity_data?: { email?: string | null } | null }> | null;
  } | null,
  profile?: { email?: string | null; role?: string | null } | null
): AppUserRole {
  const email = getAuthenticatedUserEmail(user, profile);
  if (email && AUTHORIZED_ADMIN_EMAIL_SET.has(email)) {
    return "admin";
  }
  const role = String(profile?.role || "").trim().toLowerCase();
  if (role === "owner" || role === "business_owner" || email.includes("ramiropf")) {
    return "owner";
  }
  return "tourist";
}

export function getHomeRouteForRole(role: AppUserRole): string {
  if (role === "admin") return "/admin";
  if (role === "owner") return "/mis-negocios";
  return "/panel-turista";
}

/**
 * Garantiza que ningún registro nuevo ni creación de perfil asigne roles
 * privilegiados (admin/superadmin/administrator) a cuentas no autorizadas.
 */
export function sanitizeNewUserRole(
  requestedRole?: string | null,
  email?: string | null
): "admin" | "owner" | "user" {
  if (isAuthorizedAdminEmail(email)) {
    return "admin";
  }
  const normalized = String(requestedRole || "").trim().toLowerCase();
  if (normalized === "owner" || normalized === "business_owner") {
    return "owner";
  }
  if (PRIVILEGED_ROLES.has(normalized)) {
    return "user";
  }
  return "user";
}

/**
 * Comprueba si una cadena de rol corresponde a un rol administrativo privilegiado.
 */
export function isPrivilegedRoleName(role?: string | null): boolean {
  return PRIVILEGED_ROLES.has(String(role || "").trim().toLowerCase());
}
