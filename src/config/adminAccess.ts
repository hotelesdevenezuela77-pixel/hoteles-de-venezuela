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

/**
 * Validación administrativa estricta basada en el correo autenticado.
 * Bloquea cualquier cuenta fuera de AUTHORIZED_ADMIN_EMAILS aunque una fila
 * antigua o manipulada en user_profiles tenga role = 'admin'.
 */
export function isStrictAdminUser(
  user?: { email?: string | null } | null,
  profile?: { email?: string | null; role?: string | null } | null
): boolean {
  const authEmail = normalizeAdminEmail(user?.email);
  if (authEmail) {
    return AUTHORIZED_ADMIN_EMAIL_SET.has(authEmail);
  }
  const profileEmail = normalizeAdminEmail(profile?.email);
  if (profileEmail) {
    return AUTHORIZED_ADMIN_EMAIL_SET.has(profileEmail);
  }
  return false;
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
