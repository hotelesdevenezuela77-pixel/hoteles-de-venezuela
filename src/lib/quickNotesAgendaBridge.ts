// =============================================================================
// PUENTE LIGERO: NOTAS RÁPIDAS -> MÓDULOS DE AGENDA DRAG & DROP
// Sin librerías externas. Permite transferir cualquier nota/checklist hacia
// AdminAgenda (/admin/agenda), OwnerAgendaModule (/mis-negocios?tab=agenda)
// o TouristCalendar (/panel-turista?tab=calendario) sin reescribirlos.
// =============================================================================

export interface QuickNoteItem {
  id: string;
  text: string;
  completed: boolean;
  ruta_origen: string;
  created_at: string;
  updated_at?: string;
  sent_to_agenda_at?: string;
}

export const QUICK_NOTE_AGENDA_EVENT = "hdv:quick-note-to-agenda";
const STORAGE_KEY = "hdv_pending_quick_note_agenda_v1";
const MAX_HANDOFF_AGE_MS = 2 * 60 * 1000; // 2 minutos

interface StoredAgendaHandoff {
  note: QuickNoteItem;
  enqueuedAt: number;
}

/**
 * Encola una nota rápida para abrir el modal de creación en el módulo de Agenda
 * activo (inmediatamente vía CustomEvent si ya está montado, o vía sessionStorage
 * al navegar hacia la vista de Agenda).
 */
export function enqueueQuickNoteForAgenda(note: QuickNoteItem): void {
  if (typeof window === "undefined") return;
  try {
    const payload: StoredAgendaHandoff = {
      note,
      enqueuedAt: Date.now(),
    };
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    window.dispatchEvent(
      new CustomEvent<QuickNoteItem>(QUICK_NOTE_AGENDA_EVENT, {
        detail: note,
      })
    );
  } catch {
    // Ignorar errores de almacenamiento privado
  }
}

/**
 * Lee y consume una sola vez la nota pendiente de pasar a Agenda.
 * Devuelve null si no hay nada pendiente o si expiró.
 */
export function consumePendingQuickNoteForAgenda(): QuickNoteItem | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(STORAGE_KEY);
    const parsed = JSON.parse(raw) as StoredAgendaHandoff | null;
    if (!parsed?.note?.text) return null;
    if (Date.now() - Number(parsed.enqueuedAt || 0) > MAX_HANDOFF_AGE_MS) {
      return null;
    }
    return parsed.note;
  } catch {
    return null;
  }
}

/**
 * Construye la descripción sugerida para la Agenda preservando la ruta de origen.
 */
export function formatQuickNoteAgendaDescription(note: QuickNoteItem): string {
  const cleanRoute = note.ruta_origen || "/";
  return `Origen: Notas Rápidas (${cleanRoute})`;
}
