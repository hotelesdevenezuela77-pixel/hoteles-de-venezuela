// =============================================================================
// CONTROL DE ACCESO ADMINISTRATIVO ESTRICTO — CLOUDFLARE PAGES FUNCTIONS (EDGE)
// Única fuente de verdad en el backend/edge para correos admin autorizados.
// =============================================================================

export const AUTHORIZED_ADMIN_EMAILS = [
  "hotelesdevenezuela77@gmail.com",
  "webmasterpro177@gmail.com",
] as const;

export const AUTHORIZED_ADMIN_EMAIL_SET: ReadonlySet<string> = new Set<string>(
  AUTHORIZED_ADMIN_EMAILS
);

export interface VerifiedStrictAdmin {
  userId: string;
  email: string;
  viaServiceRole: boolean;
}

export interface VerifiedJwtUser {
  userId: string;
  email: string;
  isStrictAdmin: boolean;
}

export function normalizeAdminEmail(email?: string | null): string {
  return String(email || "").trim().toLowerCase();
}

export function isAuthorizedAdminEmail(email?: string | null): boolean {
  const normalized = normalizeAdminEmail(email);
  if (!normalized) return false;
  return AUTHORIZED_ADMIN_EMAIL_SET.has(normalized);
}

function timingSafeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyAuthenticatedUserFromJwt(
  authHeader: string | null,
  supabaseUrl: string,
  anonKey: string
): Promise<{ user?: VerifiedJwtUser; status?: number; error?: string }> {
  if (!authHeader || !authHeader.toLowerCase().startsWith("bearer ")) {
    return { status: 401, error: "Token de sesión requerido." };
  }

  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    method: "GET",
    headers: {
      apikey: anonKey,
      Authorization: authHeader,
    },
  });

  if (!userRes.ok) {
    return { status: 401, error: "Sesión inválida o expirada." };
  }

  const user = (await userRes.json()) as { id?: string; email?: string };
  const userId = String(user?.id || "").trim();
  const email = normalizeAdminEmail(user?.email);

  if (!userId || !email) {
    return { status: 401, error: "No se pudo identificar al usuario autenticado." };
  }

  return {
    user: {
      userId,
      email,
      isStrictAdmin: isAuthorizedAdminEmail(email),
    },
  };
}

/**
 * Verifica de forma estricta que una solicitud administrativa provenga
 * ÚNICAMENTE de:
 *   1) service_role legítimo del servidor (coincidencia exacta con SUPABASE_SERVICE_ROLE_KEY), o
 *   2) un JWT válido de Supabase Auth perteneciente a uno de los 2 correos admin autorizados.
 * Rechaza con 401 (no autenticado) o 403 (correo no autorizado).
 */
export async function verifyStrictAdminRequest(
  authHeader: string | null,
  supabaseUrl: string,
  anonKey: string,
  serviceRoleKey?: string
): Promise<{ admin?: VerifiedStrictAdmin; status?: number; error?: string }> {
  if (!authHeader || !authHeader.toLowerCase().startsWith("bearer ")) {
    return { status: 401, error: "Token de sesión administrativa requerido." };
  }

  const rawToken = authHeader.slice(7).trim();
  const cleanServiceKey = String(serviceRoleKey || "").trim();
  if (cleanServiceKey && timingSafeEqual(rawToken, cleanServiceKey)) {
    return {
      admin: {
        userId: "service_role",
        email: AUTHORIZED_ADMIN_EMAILS[0],
        viaServiceRole: true,
      },
    };
  }

  const authCheck = await verifyAuthenticatedUserFromJwt(authHeader, supabaseUrl, anonKey);
  if (!authCheck.user) {
    return { status: authCheck.status || 401, error: authCheck.error || "Sesión inválida." };
  }

  if (!authCheck.user.isStrictAdmin) {
    return {
      status: 403,
      error: "Acceso denegado: correo no autorizado para operaciones administrativas.",
    };
  }

  return {
    admin: {
      userId: authCheck.user.userId,
      email: authCheck.user.email,
      viaServiceRole: false,
    },
  };
}

export interface VerifiedEditorialEditor {
  userId: string;
  email: string;
  role: "admin" | "marketing_seo";
  viaServiceRole: boolean;
}

/**
 * Verifica acceso editorial para CMS de Reportajes Top-10 y subida a Cloudflare R2.
 * Autoriza ÚNICAMENTE:
 *   1) service_role legítimo o los 2 correos admin estrictos, OR
 *   2) usuario autenticado cuyo perfil en `public.user_profiles` tiene `role = 'marketing_seo'`.
 */
export async function verifyEditorialEditorRequest(
  authHeader: string | null,
  supabaseUrl: string,
  anonKey: string,
  serviceRoleKey?: string
): Promise<{ editor?: VerifiedEditorialEditor; status?: number; error?: string }> {
  const strictRes = await verifyStrictAdminRequest(
    authHeader,
    supabaseUrl,
    anonKey,
    serviceRoleKey
  );

  if (strictRes.admin) {
    return {
      editor: {
        userId: strictRes.admin.userId,
        email: strictRes.admin.email,
        role: "admin",
        viaServiceRole: strictRes.admin.viaServiceRole,
      },
    };
  }

  // Si falló por 401 (sin sesión o token inválido), devolver 401 directamente
  if (strictRes.status === 401) {
    return { status: 401, error: strictRes.error || "Sesión requerida." };
  }

  // Si tiene sesión válida pero no es uno de los 2 correos admin, verificar rol `marketing_seo` en user_profiles
  const authCheck = await verifyAuthenticatedUserFromJwt(authHeader, supabaseUrl, anonKey);
  if (!authCheck.user) {
    return { status: authCheck.status || 401, error: authCheck.error || "Sesión inválida." };
  }

  const lookupKey = String(serviceRoleKey || "").trim() || anonKey;
  const lookupAuth = String(serviceRoleKey || "").trim()
    ? `Bearer ${String(serviceRoleKey).trim()}`
    : String(authHeader || "");

  try {
    const profileRes = await fetch(
      `${supabaseUrl}/rest/v1/user_profiles?select=role&user_id=eq.${encodeURIComponent(authCheck.user.userId)}&limit=1`,
      {
        method: "GET",
        headers: {
          apikey: lookupKey,
          Authorization: lookupAuth,
          Accept: "application/json",
        },
      }
    );

    if (profileRes.ok) {
      const rows = (await profileRes.json()) as Array<{ role?: string | null }>;
      const role = String(rows?.[0]?.role || "").trim().toLowerCase();
      if (role === "marketing_seo") {
        return {
          editor: {
            userId: authCheck.user.userId,
            email: authCheck.user.email,
            role: "marketing_seo",
            viaServiceRole: false,
          },
        };
      }
    }
  } catch {
    // Si falla consulta de perfil, denegar por defecto (fail-closed)
  }

  return {
    status: 403,
    error: "Acceso denegado: requiere rol admin o marketing_seo.",
  };
}
