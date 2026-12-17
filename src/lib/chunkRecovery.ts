/**
 * Motor unificado y anti-bucle de recuperación ante despliegues nuevos (Cloudflare Pages + Vite).
 *
 * Resuelve:
 * - "Failed to fetch dynamically imported module"
 * - "Expected a JavaScript module script but the server responded with a MIME type of text/html"
 * - "Importing a module script failed" / "Loading chunk" / `vite:preloadError`
 * - Service Workers o Cache Storage antiguos que sirven un `index.html` desactualizado
 * - Bucles de recarga con `?_nocache=...` (protección por ventana de enfriamiento de 60s)
 * - Conservación de query params legítimos (`?tab=...`, `?folio=...&slug=...`) y limpieza automática de `_nocache`.
 */

const RECOVERY_STATE_KEY = "hdv_chunk_recovery_state_v2";
const RECOVERY_COOLDOWN_MS = 60_000; // Máximo 1 recarga automática cada 60 segundos

interface RecoveryState {
  count: number;
  lastAt: number;
}

let recoveryInFlight = false;
let globalListenersInstalled = false;

export function isDynamicModuleError(error: unknown): boolean {
  if (!error) return false;
  const raw =
    typeof error === "string"
      ? error
      : `${(error as any)?.name || ""} ${(error as any)?.message || ""} ${String(error)}`;
  const msg = raw.toLowerCase();

  return (
    msg.includes("failed to fetch dynamically imported module") ||
    msg.includes("importing a module script failed") ||
    msg.includes("error loading dynamically imported module") ||
    msg.includes("expected a javascript module script") ||
    msg.includes("strict mime type checking") ||
    msg.includes('mime type of "text/html"') ||
    msg.includes("mime type of 'text/html'") ||
    msg.includes("unable to preload css") ||
    msg.includes("chunkloaderror") ||
    msg.includes("loading chunk") ||
    msg.includes("loading css chunk")
  );
}

function readRecoveryState(): RecoveryState {
  try {
    const raw = sessionStorage.getItem(RECOVERY_STATE_KEY);
    if (!raw) return { count: 0, lastAt: 0 };
    const parsed = JSON.parse(raw);
    return {
      count: Number(parsed?.count || 0),
      lastAt: Number(parsed?.lastAt || 0),
    };
  } catch {
    return { count: 0, lastAt: 0 };
  }
}

function writeRecoveryState(state: RecoveryState): void {
  try {
    sessionStorage.setItem(RECOVERY_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignorar errores de almacenamiento privado / cuota
  }
}

export function clearRecoveryState(): void {
  try {
    sessionStorage.removeItem(RECOVERY_STATE_KEY);
    // Limpiar también claves heredadas de versiones anteriores
    sessionStorage.removeItem("hdv_chunk_autofix_reload");
    sessionStorage.removeItem("hdv_chunk_retry");
  } catch {
    // ignore
  }
}

/**
 * Desregistra cualquier Service Worker heredado/obsoleto y purga Cache Storage del navegador
 * con un límite máximo de tiempo para nunca bloquear la recarga.
 */
export async function cleanupStaleServiceWorkersAndCaches(timeoutMs = 1500): Promise<void> {
  if (typeof window === "undefined") return;

  const cleanupTask = (async () => {
    try {
      if ("serviceWorker" in navigator && typeof navigator.serviceWorker.getRegistrations === "function") {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.allSettled(
          registrations.map(async (reg) => {
            try {
              await reg.update();
            } catch {
              // ignore update error before unregister
            }
            try {
              await reg.unregister();
            } catch {
              // ignore unregister error
            }
          })
        );
      }
    } catch {
      // ignore SW access errors (ej. iframes / modo privado)
    }

    try {
      if ("caches" in window && typeof window.caches?.keys === "function") {
        const cacheKeys = await window.caches.keys();
        await Promise.allSettled(cacheKeys.map((key) => window.caches.delete(key)));
      }
    } catch {
      // ignore Cache Storage access errors
    }
  })();

  await Promise.race([
    cleanupTask,
    new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
  ]);
}

/**
 * Construye una URL con `_nocache` preservando todos los parámetros legítimos y el hash.
 */
function buildCacheBustedUrl(targetPath?: string): string {
  const url = new URL(window.location.href);
  if (targetPath) {
    const resolved = new URL(targetPath, window.location.origin);
    url.pathname = resolved.pathname;
    url.search = resolved.search;
    url.hash = resolved.hash;
  }
  url.searchParams.set("_nocache", String(Date.now()));
  return url.toString();
}

/**
 * Elimina `_nocache` de la barra de direcciones tras una recarga exitosa,
 * manteniendo intactos todos los demás parámetros de consulta y el hash.
 */
export function stripNoCacheParamFromUrl(): void {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("_nocache")) return;
    url.searchParams.delete("_nocache");
    const cleanUrl = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState(window.history.state, "", cleanUrl || "/");
  } catch {
    // ignore URL manipulation errors
  }
}

/**
 * Intenta una única recuperación automática limpia tras detectar chunks obsoletos.
 * - Devuelve `true` si disparó la recarga limpia (el llamador puede quedar en espera).
 * - Devuelve `false` si ya se intentó recargar dentro de los últimos 60 segundos (evita bucles).
 */
export async function attemptChunkRecoveryOnce(reason = "dynamic-import"): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (recoveryInFlight) return true;

  const now = Date.now();
  const state = readRecoveryState();
  const withinCooldown = state.lastAt > 0 && now - state.lastAt < RECOVERY_COOLDOWN_MS;

  if (withinCooldown && state.count >= 1) {
    console.warn(`[ChunkRecovery] Recarga omitida para evitar bucle (${reason}).`);
    return false;
  }

  recoveryInFlight = true;
  writeRecoveryState({
    count: withinCooldown ? state.count + 1 : 1,
    lastAt: now,
  });

  console.warn(`[ChunkRecovery] Detectada versión desactualizada (${reason}). Limpiando caché y sincronizando...`);

  await cleanupStaleServiceWorkersAndCaches(1500);
  window.location.replace(buildCacheBustedUrl());
  return true;
}

/**
 * Recarga manual iniciada por el usuario desde la pantalla de recuperación.
 * Limpia el contador anti-bucle, Service Workers y Cache Storage antes de navegar.
 */
export async function forceCleanReload(targetPath?: string): Promise<void> {
  if (typeof window === "undefined") return;
  clearRecoveryState();
  await cleanupStaleServiceWorkersAndCaches(1500);
  window.location.replace(buildCacheBustedUrl(targetPath));
}

/**
 * Instala escuchas globales de arranque:
 * 1. Limpia `?_nocache=...` de la URL si el bundle cargó correctamente.
 * 2. Desregistra en segundo plano cualquier Service Worker obsoleto (HDV no usa SW personalizado).
 * 3. Escucha `vite:preloadError` y promesas rechazadas de módulos dinámicos con protección anti-bucle.
 */
export function installGlobalChunkRecoveryListeners(): void {
  if (typeof window === "undefined" || globalListenersInstalled) return;
  globalListenersInstalled = true;

  // 1. Limpiar parámetro `_nocache` tras una carga exitosa
  stripNoCacheParamFromUrl();

  // 2. Desregistrar Service Workers heredados en segundo plano sin bloquear el primer pintado
  if ("serviceWorker" in navigator && typeof navigator.serviceWorker.getRegistrations === "function") {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => {
        if (regs.length > 0) {
          void cleanupStaleServiceWorkersAndCaches(2000);
        }
      })
      .catch(() => {});
  }

  // 3. Hook oficial de Vite para fallos de precarga/carga de chunks tras un despliegue
  window.addEventListener("vite:preloadError", (event) => {
    event.preventDefault();
    void attemptChunkRecoveryOnce("vite:preloadError");
  });

  // 4. Red de seguridad para rechazos no capturados de import() dinámico
  window.addEventListener("unhandledrejection", (event) => {
    if (isDynamicModuleError(event.reason)) {
      event.preventDefault();
      void attemptChunkRecoveryOnce("unhandledrejection");
    }
  });
}
