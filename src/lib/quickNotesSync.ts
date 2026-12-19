// =============================================================================
// SINCRONIZACIÓN OPCIONAL DE NOTAS RÁPIDAS CON SUPABASE (`admin_quick_notes`)
// - Usa columna JSONB `checklist` por `user_id`.
// - Protegido con `isTableUnavailable` / `markTableUnavailableIfMissing` para
//   degradar limpiamente a localStorage sin errores repetidos 404/PGRST205
//   mientras la tabla no haya sido creada o migrada en Supabase.
// =============================================================================

import { supabase } from "./supabase";
import {
  isTableUnavailable,
  markTableUnavailableIfMissing,
} from "./ownerPersistence";
import type { QuickNoteItem } from "./quickNotesAgendaBridge";

export const QUICK_NOTES_TABLE = "admin_quick_notes";

export interface QuickNotesRemoteSnapshot {
  checklist: QuickNoteItem[];
  updatedAt: string | null;
}

export interface QuickNotesSyncPayload {
  userId: string;
  checklist: QuickNoteItem[];
  updatedAt: string;
}

export interface QuickNotesSyncResult {
  synced: boolean;
  reason?: "table_unavailable" | "error" | "ok";
}

function isPermissionOrRlsError(error: any): boolean {
  if (!error) return false;
  const code = String(error?.code || "").toUpperCase();
  const status = Number(error?.status || error?.statusCode || 0);
  const msg = String(error?.message || "").toLowerCase();
  return (
    code === "42501" ||
    status === 401 ||
    status === 403 ||
    msg.includes("row-level security") ||
    msg.includes("permission denied")
  );
}

/**
 * Lee el checklist JSONB y su `updated_at` guardados en `public.admin_quick_notes` para el usuario.
 * Retorna `null` si la tabla aún no existe o el usuario no tiene permiso remoto.
 */
export async function fetchRemoteQuickNotes(
  userId: string
): Promise<QuickNotesRemoteSnapshot | null> {
  const cleanUserId = String(userId || "").trim();
  if (!cleanUserId || isTableUnavailable(QUICK_NOTES_TABLE)) {
    return null;
  }

  try {
    const { data, error } = await supabase
      .from(QUICK_NOTES_TABLE)
      .select("checklist, updated_at")
      .eq("user_id", cleanUserId)
      .maybeSingle();

    if (error) {
      markTableUnavailableIfMissing(QUICK_NOTES_TABLE, error);
      return null;
    }

    if (!data) {
      return { checklist: [], updatedAt: null };
    }

    const rawList = (data as any)?.checklist;
    const remoteUpdatedAt =
      typeof (data as any)?.updated_at === "string" ? (data as any).updated_at : null;
    if (!Array.isArray(rawList)) {
      return { checklist: [], updatedAt: remoteUpdatedAt };
    }

    const checklist = rawList
      .filter((item: any) => item && typeof item.text === "string" && item.text.trim().length > 0)
      .map((item: any) => {
        const createdAt =
          typeof item.created_at === "string" ? item.created_at : new Date().toISOString();
        const updatedAt =
          typeof item.updated_at === "string" ? item.updated_at : createdAt;
        return {
          id: String(item.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`),
          text: String(item.text).trim(),
          completed: Boolean(item.completed),
          ruta_origen:
            typeof item.ruta_origen === "string" && item.ruta_origen.trim()
              ? item.ruta_origen
              : "/",
          created_at: createdAt,
          updated_at: updatedAt,
          ...(typeof item.sent_to_agenda_at === "string"
            ? { sent_to_agenda_at: item.sent_to_agenda_at }
            : {}),
        };
      });

    return { checklist, updatedAt: remoteUpdatedAt };
  } catch (err) {
    markTableUnavailableIfMissing(QUICK_NOTES_TABLE, err);
    return null;
  }
}

/**
 * Sincroniza (upsert) el checklist JSONB del usuario en `public.admin_quick_notes`.
 * Nunca lanza excepciones no controladas para no interrumpir el flujo local.
 */
export async function syncQuickNotesToSupabase(
  payload: QuickNotesSyncPayload
): Promise<QuickNotesSyncResult> {
  const cleanUserId = String(payload.userId || "").trim();
  if (!cleanUserId || isTableUnavailable(QUICK_NOTES_TABLE)) {
    return { synced: false, reason: "table_unavailable" };
  }

  try {
    const { error } = await supabase
      .from(QUICK_NOTES_TABLE)
      .upsert(
        {
          user_id: cleanUserId,
          checklist: payload.checklist,
          updated_at: payload.updatedAt,
        },
        { onConflict: "user_id" }
      );

    if (error) {
      if (markTableUnavailableIfMissing(QUICK_NOTES_TABLE, error) || isPermissionOrRlsError(error)) {
        return { synced: false, reason: "table_unavailable" };
      }
      return { synced: false, reason: "error" };
    }

    return { synced: true, reason: "ok" };
  } catch (err) {
    markTableUnavailableIfMissing(QUICK_NOTES_TABLE, err);
    return { synced: false, reason: "error" };
  }
}
