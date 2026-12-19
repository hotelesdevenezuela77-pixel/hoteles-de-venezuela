import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "wouter";
import {
  CalendarPlus,
  Check,
  CheckCircle2,
  Cloud,
  CloudOff,
  GripHorizontal,
  ListChecks,
  MapPin,
  Minimize2,
  Plus,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { createClientUuid } from "@/lib/ownerPersistence";
import type { QuickNoteItem } from "@/lib/quickNotesAgendaBridge";
import {
  fetchRemoteQuickNotes,
  type QuickNotesSyncPayload,
  type QuickNotesSyncResult,
} from "@/lib/quickNotesSync";

export interface QuickNotesFloatProps {
  /**
   * Callback disparado al presionar "Pasar a Agenda" en una nota del checklist.
   */
  onSendToAgenda?: (note: QuickNoteItem) => void;
  /**
   * Callback opcional con debounce para sincronizar con Supabase (`admin_quick_notes`).
   */
  onSyncNote?: (
    payload: QuickNotesSyncPayload
  ) => Promise<QuickNotesSyncResult | boolean | void> | QuickNotesSyncResult | boolean | void;
  /**
   * Retardo en milisegundos para la sincronización opcional (por defecto 900ms).
   */
  debounceMs?: number;
}

interface FloatingPosition {
  x: number;
  y: number;
}

type SyncBadgeState = "local" | "syncing" | "synced";

const VIEWPORT_MARGIN = 12;
const DRAG_THRESHOLD_PX = 5;
const COLLAPSED_FALLBACK_SIZE = { width: 158, height: 48 };
const EXPANDED_FALLBACK_SIZE = { width: 344, height: 432 };

function getNotesStorageKey(userId: string): string {
  return `hdv_quick_notes_v1_${userId}`;
}

function getPosStorageKey(userId: string): string {
  return `hdv_quick_notes_pos_v1_${userId}`;
}

function clampToViewport(
  x: number,
  y: number,
  width: number,
  height: number
): FloatingPosition {
  if (typeof window === "undefined") {
    return { x, y };
  }
  const maxX = Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN);
  const maxY = Math.max(VIEWPORT_MARGIN, window.innerHeight - height - VIEWPORT_MARGIN);
  return {
    x: Math.round(Math.min(Math.max(VIEWPORT_MARGIN, x), maxX)),
    y: Math.round(Math.min(Math.max(VIEWPORT_MARGIN, y), maxY)),
  };
}

function getDefaultPosition(): FloatingPosition {
  if (typeof window === "undefined") {
    return { x: 24, y: 120 };
  }
  // Posición inicial libre de ChatWidget (bottom-24 right-4) y BackgroundMusicPlayer (bottom-6 left-6)
  const initialX = window.innerWidth - COLLAPSED_FALLBACK_SIZE.width - 20;
  const initialY = Math.max(88, window.innerHeight - 168);
  return clampToViewport(
    initialX,
    initialY,
    COLLAPSED_FALLBACK_SIZE.width,
    COLLAPSED_FALLBACK_SIZE.height
  );
}

interface StoredNotesEnvelope {
  checklist: QuickNoteItem[];
  updatedAt: string | null;
  dirty: boolean;
}

function parseIsoMs(iso?: string | null): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function getItemFreshnessMs(item: QuickNoteItem): number {
  return Math.max(
    parseIsoMs(item.updated_at),
    parseIsoMs(item.sent_to_agenda_at),
    parseIsoMs(item.created_at)
  );
}

function readStoredNotesEnvelope(userId: string): StoredNotesEnvelope {
  if (typeof window === "undefined") {
    return { checklist: [], updatedAt: null, dirty: false };
  }
  try {
    const raw = window.localStorage.getItem(getNotesStorageKey(userId));
    if (!raw) return { checklist: [], updatedAt: null, dirty: false };
    const parsed = JSON.parse(raw);

    // Retrocompatibilidad con formato de arreglo plano previo
    if (Array.isArray(parsed)) {
      const checklist = parsed.filter(
        (item: any): item is QuickNoteItem =>
          Boolean(item) && typeof item.id === "string" && typeof item.text === "string"
      );
      const maxMs = checklist.reduce((acc, it) => Math.max(acc, getItemFreshnessMs(it)), 0);
      return {
        checklist,
        updatedAt: maxMs > 0 ? new Date(maxMs).toISOString() : null,
        dirty: checklist.length > 0,
      };
    }

    if (parsed && Array.isArray(parsed.checklist)) {
      const checklist = parsed.checklist.filter(
        (item: any): item is QuickNoteItem =>
          Boolean(item) && typeof item.id === "string" && typeof item.text === "string"
      );
      return {
        checklist,
        updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : null,
        dirty: Boolean(parsed.dirty),
      };
    }
    return { checklist: [], updatedAt: null, dirty: false };
  } catch {
    return { checklist: [], updatedAt: null, dirty: false };
  }
}

function writeStoredNotesEnvelope(userId: string, envelope: StoredNotesEnvelope) {
  if (typeof window === "undefined" || !userId) return;
  try {
    window.localStorage.setItem(getNotesStorageKey(userId), JSON.stringify(envelope));
  } catch {
    // Ignorar errores de cuota
  }
}

function readStoredPosition(userId: string): FloatingPosition {
  if (typeof window === "undefined") return getDefaultPosition();
  try {
    const raw = window.localStorage.getItem(getPosStorageKey(userId));
    if (!raw) return getDefaultPosition();
    const parsed = JSON.parse(raw);
    if (
      typeof parsed?.x === "number" &&
      Number.isFinite(parsed.x) &&
      typeof parsed?.y === "number" &&
      Number.isFinite(parsed.y)
    ) {
      return clampToViewport(
        parsed.x,
        parsed.y,
        COLLAPSED_FALLBACK_SIZE.width,
        COLLAPSED_FALLBACK_SIZE.height
      );
    }
  } catch {
    // Fallback a posición por defecto
  }
  return getDefaultPosition();
}

/**
 * Fusiona listas local y remota respetando siempre la versión más reciente por ítem
 * (nunca sobrescribe notas más recientes con datos antiguos al iniciar sesión).
 */
function mergeNotesPreservingNewest(
  localList: QuickNoteItem[],
  remoteList: QuickNoteItem[]
): QuickNoteItem[] {
  const byId = new Map<string, QuickNoteItem>();
  for (const item of remoteList) {
    byId.set(item.id, item);
  }
  for (const localItem of localList) {
    const remoteItem = byId.get(localItem.id);
    if (!remoteItem) {
      byId.set(localItem.id, localItem);
    } else if (getItemFreshnessMs(localItem) >= getItemFreshnessMs(remoteItem)) {
      byId.set(localItem.id, localItem);
    }
  }
  return Array.from(byId.values()).sort(
    (a, b) => parseIsoMs(b.created_at) - parseIsoMs(a.created_at)
  );
}

export function QuickNotesFloat({
  onSendToAgenda,
  onSyncNote,
  debounceMs = 900,
}: QuickNotesFloatProps) {
  const { user, loading: authLoading } = useAuth();
  const [location] = useLocation();
  const userId = String(user?.id || "").trim();

  const [isExpanded, setIsExpanded] = useState(false);
  const [items, setItems] = useState<QuickNoteItem[]>([]);
  const [draftText, setDraftText] = useState("");
  const [position, setPosition] = useState<FloatingPosition>(() => getDefaultPosition());
  const [isDragging, setIsDragging] = useState(false);
  const [syncState, setSyncState] = useState<SyncBadgeState>("local");
  const [recentlySentId, setRecentlySentId] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const hydratedUserRef = useRef<string | null>(null);
  const skipNextSyncRef = useRef<boolean>(true);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
    moved: boolean;
    source: "pill" | "header";
  }>({
    active: false,
    pointerId: null,
    startClientX: 0,
    startClientY: 0,
    originX: 0,
    originY: 0,
    moved: false,
    source: "pill",
  });

  const cleanCurrentRoute = useMemo(() => {
    const raw = String(location || "/").split("?")[0].trim();
    return raw || "/";
  }, [location]);

  const pendingCount = useMemo(
    () => items.filter((item) => !item.completed).length,
    [items]
  );

  const completedCount = items.length - pendingCount;

  const measureCurrentBox = useCallback(() => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect && rect.width > 0 && rect.height > 0) {
      return { width: rect.width, height: rect.height };
    }
    return isExpanded ? EXPANDED_FALLBACK_SIZE : COLLAPSED_FALLBACK_SIZE;
  }, [isExpanded]);

  const persistPosition = useCallback(
    (pos: FloatingPosition) => {
      if (!userId || typeof window === "undefined") return;
      try {
        window.localStorage.setItem(getPosStorageKey(userId), JSON.stringify(pos));
      } catch {
        // Ignorar errores de cuota
      }
    },
    [userId]
  );

  // Hidratación segura por usuario: compara timestamps local vs Supabase para nunca sobrescribir notas más recientes
  useEffect(() => {
    if (!userId) {
      hydratedUserRef.current = null;
      setItems([]);
      setIsExpanded(false);
      return;
    }

    let cancelled = false;
    skipNextSyncRef.current = true;
    const localEnv = readStoredNotesEnvelope(userId);
    const localPos = readStoredPosition(userId);
    setItems(localEnv.checklist);
    setPosition(localPos);
    setSyncState(localEnv.dirty ? "local" : "synced");
    hydratedUserRef.current = userId;

    void (async () => {
      const remoteSnap = await fetchRemoteQuickNotes(userId);
      if (cancelled) return;

      if (remoteSnap === null) {
        // Tabla no disponible o sin red: conservar estado local marcado como Guardado local / Sin sincronizar
        setSyncState("local");
        return;
      }

      const localMs = parseIsoMs(localEnv.updatedAt);
      const remoteMs = parseIsoMs(remoteSnap.updatedAt);

      // Caso 1: remoto es estrictamente más reciente y no hay cambios locales sin sincronizar
      if (!localEnv.dirty && remoteMs > localMs) {
        skipNextSyncRef.current = true;
        setItems(remoteSnap.checklist);
        writeStoredNotesEnvelope(userId, {
          checklist: remoteSnap.checklist,
          updatedAt: remoteSnap.updatedAt || new Date().toISOString(),
          dirty: false,
        });
        setSyncState("synced");
        return;
      }

      // Caso 2: existen cambios locales más recientes o pendientes -> fusionar conservando los más recientes y subir a Supabase
      const merged = mergeNotesPreservingNewest(localEnv.checklist, remoteSnap.checklist);
      const needsPushToRemote =
        localEnv.dirty ||
        localMs > remoteMs ||
        JSON.stringify(merged) !== JSON.stringify(remoteSnap.checklist);

      skipNextSyncRef.current = true;
      setItems(merged);

      if (needsPushToRemote && onSyncNote && merged.length > 0) {
        setSyncState("syncing");
        const pushTimestamp = new Date().toISOString();
        try {
          const result = await onSyncNote({
            userId,
            checklist: merged,
            updatedAt: pushTimestamp,
          });
          if (cancelled) return;
          const didSync =
            result === true ||
            (typeof result === "object" && result !== null && result.synced === true);
          writeStoredNotesEnvelope(userId, {
            checklist: merged,
            updatedAt: pushTimestamp,
            dirty: !didSync,
          });
          setSyncState(didSync ? "synced" : "local");
        } catch {
          if (cancelled) return;
          writeStoredNotesEnvelope(userId, {
            checklist: merged,
            updatedAt: localEnv.updatedAt || new Date().toISOString(),
            dirty: true,
          });
          setSyncState("local");
        }
      } else {
        writeStoredNotesEnvelope(userId, {
          checklist: merged,
          updatedAt: remoteSnap.updatedAt || localEnv.updatedAt || new Date().toISOString(),
          dirty: false,
        });
        setSyncState("synced");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, onSyncNote]);

  // Guardar en localStorage y disparar onSyncNote opcional con debounce
  useEffect(() => {
    if (!userId || hydratedUserRef.current !== userId) return;

    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }

    const mutationIso = new Date().toISOString();
    writeStoredNotesEnvelope(userId, {
      checklist: items,
      updatedAt: mutationIso,
      dirty: true,
    });

    if (!onSyncNote) {
      setSyncState("local");
      return;
    }

    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current);
    }

    setSyncState("syncing");
    syncTimerRef.current = setTimeout(() => {
      void (async () => {
        try {
          const result = await onSyncNote({
            userId,
            checklist: items,
            updatedAt: mutationIso,
          });
          const didSync =
            result === true ||
            (typeof result === "object" && result !== null && result.synced === true);
          writeStoredNotesEnvelope(userId, {
            checklist: items,
            updatedAt: mutationIso,
            dirty: !didSync,
          });
          setSyncState(didSync ? "synced" : "local");
        } catch {
          writeStoredNotesEnvelope(userId, {
            checklist: items,
            updatedAt: mutationIso,
            dirty: true,
          });
          setSyncState("local");
        }
      })();
    }, debounceMs);

    return () => {
      if (syncTimerRef.current) {
        clearTimeout(syncTimerRef.current);
      }
    };
  }, [items, userId, onSyncNote, debounceMs]);

  // Re-clamp automático al expandir/colapsar para que nunca quede fuera del viewport
  useLayoutEffect(() => {
    if (!userId) return;
    const { width, height } = measureCurrentBox();
    setPosition((prev) => {
      const next = clampToViewport(prev.x, prev.y, width, height);
      if (next.x === prev.x && next.y === prev.y) return prev;
      persistPosition(next);
      return next;
    });
  }, [isExpanded, userId, measureCurrentBox, persistPosition]);

  // Re-clamp automático al redimensionar la ventana
  useEffect(() => {
    if (!userId || typeof window === "undefined") return;
    const handleResize = () => {
      const { width, height } = measureCurrentBox();
      setPosition((prev) => {
        const next = clampToViewport(prev.x, prev.y, width, height);
        persistPosition(next);
        return next;
      });
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [userId, measureCurrentBox, persistPosition]);

  // Enfocar input al abrir la tarjeta
  useEffect(() => {
    if (isExpanded) {
      const timer = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(timer);
    }
  }, [isExpanded]);

  // Pointer Events Drag (setPointerCapture nativo, sin librerías externas)
  const handlePointerDown = (
    e: React.PointerEvent<HTMLElement>,
    source: "pill" | "header"
  ) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (source === "header") {
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest("button, input, a, textarea")) {
        return;
      }
    }

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: position.x,
      originY: position.y,
      moved: false,
      source,
    };

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Algunos navegadores pueden rechazar captura en punteros sintéticos
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const state = dragRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    const dx = e.clientX - state.startClientX;
    const dy = e.clientY - state.startClientY;

    if (!state.moved && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
      state.moved = true;
      setIsDragging(true);
    }

    if (state.moved) {
      const { width, height } = measureCurrentBox();
      const clamped = clampToViewport(
        state.originX + dx,
        state.originY + dy,
        width,
        height
      );
      setPosition(clamped);
    }
  };

  const finishPointerDrag = (e: React.PointerEvent<HTMLElement>, canceled = false) => {
    const state = dragRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // noop
    }

    const wasMoved = state.moved;
    const source = state.source;

    dragRef.current.active = false;
    dragRef.current.pointerId = null;
    dragRef.current.moved = false;
    setIsDragging(false);

    if (wasMoved) {
      const { width, height } = measureCurrentBox();
      const dx = e.clientX - state.startClientX;
      const dy = e.clientY - state.startClientY;
      const finalPos = clampToViewport(
        state.originX + dx,
        state.originY + dy,
        width,
        height
      );
      setPosition(finalPos);
      persistPosition(finalPos);
    } else if (!canceled && source === "pill") {
      setIsExpanded(true);
    }
  };

  const handleAddItem = () => {
    const trimmed = draftText.trim();
    if (!trimmed) return;
    const nowIso = new Date().toISOString();
    const newItem: QuickNoteItem = {
      id: createClientUuid(),
      text: trimmed,
      completed: false,
      ruta_origen: cleanCurrentRoute,
      created_at: nowIso,
      updated_at: nowIso,
    };
    setItems((prev) => [newItem, ...prev]);
    setDraftText("");
  };

  const handleToggleItem = (id: string) => {
    const nowIso = new Date().toISOString();
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, completed: !item.completed, updated_at: nowIso }
          : item
      )
    );
  };

  const handleDeleteItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearCompleted = () => {
    setItems((prev) => prev.filter((item) => !item.completed));
  };

  const handleTransferToAgenda = (note: QuickNoteItem) => {
    const nowIso = new Date().toISOString();
    const updatedNote: QuickNoteItem = {
      ...note,
      sent_to_agenda_at: nowIso,
      updated_at: nowIso,
    };
    setItems((prev) =>
      prev.map((item) => (item.id === note.id ? updatedNote : item))
    );
    setRecentlySentId(note.id);
    setTimeout(() => {
      setRecentlySentId((curr) => (curr === note.id ? null : curr));
    }, 2400);
    onSendToAgenda?.(updatedNote);
  };

  // Ocultar completamente si no hay sesión activa o aún está cargando
  if (authLoading || !userId || typeof document === "undefined") {
    return null;
  }

  const content = (
    <div
      ref={containerRef}
      style={{
        position: "fixed",
        left: `${position.x}px`,
        top: `${position.y}px`,
        zIndex: 9990,
        touchAction: "none",
      }}
      className="print:hidden hdv-print-hide font-sans select-none"
      aria-label="Notas Rápidas persistentes"
    >
      {!isExpanded ? (
        <button
          type="button"
          onPointerDown={(e) => handlePointerDown(e, "pill")}
          onPointerMove={handlePointerMove}
          onPointerUp={(e) => finishPointerDrag(e, false)}
          onPointerCancel={(e) => finishPointerDrag(e, true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setIsExpanded(true);
            }
          }}
          title="Notas Rápidas (clic para abrir · arrastra para mover)"
          className={`group flex items-center gap-2.5 pl-2 pr-3.5 py-2 rounded-full bg-white/95 backdrop-blur-md border border-slate-200/90 text-[#1e293b] shadow-[0_10px_28px_-8px_rgba(14,1,31,0.28)] hover:border-[#00C8D4]/70 transition-shadow ${
            isDragging ? "cursor-grabbing scale-[1.02] shadow-2xl" : "cursor-grab"
          }`}
        >
          <span
            className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-sm"
            style={{
              background: "linear-gradient(135deg, #FF0096 0%, #00C8D4 100%)",
            }}
          >
            <ListChecks className="w-4 h-4 text-white" />
          </span>
          <span className="text-xs font-extrabold tracking-tight text-[#1e293b] whitespace-nowrap">
            Notas
          </span>
          <span
            className="min-w-[22px] h-[22px] px-1.5 rounded-full text-[11px] font-black text-white flex items-center justify-center tabular-nums shadow-xs"
            style={{
              background:
                pendingCount > 0
                  ? "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)"
                  : "#00C8D4",
            }}
          >
            {pendingCount}
          </span>
        </button>
      ) : (
        <div
          className={`w-[320px] sm:w-[348px] max-w-[calc(100vw-24px)] bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/95 shadow-[0_20px_50px_-12px_rgba(14,1,31,0.32)] overflow-hidden flex flex-col text-[#1e293b] ${
            isDragging ? "ring-2 ring-[#00C8D4]/60" : ""
          }`}
          style={{ maxHeight: "min(440px, calc(100vh - 24px))" }}
        >
          {/* Barra superior decorativa gradiente oficial */}
          <div
            className="h-1 w-full shrink-0"
            style={{
              background: "linear-gradient(90deg, #FF0096 0%, #00C8D4 100%)",
            }}
          />

          {/* Cabecera arrastrable */}
          <div
            onPointerDown={(e) => handlePointerDown(e, "header")}
            onPointerMove={handlePointerMove}
            onPointerUp={(e) => finishPointerDrag(e, false)}
            onPointerCancel={(e) => finishPointerDrag(e, true)}
            className={`px-3.5 py-2.5 bg-slate-50/90 border-b border-slate-200/80 flex items-center justify-between gap-2 shrink-0 ${
              isDragging ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 shadow-xs"
                style={{
                  background: "linear-gradient(135deg, #FF0096 0%, #00C8D4 100%)",
                }}
              >
                <ListChecks className="w-3.5 h-3.5 text-white" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-black tracking-tight text-[#0f172a] truncate">
                    Notas Rápidas
                  </h3>
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-[#FF0096]/10 text-[#FF0096] tabular-nums">
                    {pendingCount}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-slate-500 font-semibold">
                  {syncState === "synced" ? (
                    <>
                      <Cloud className="w-3 h-3 text-[#00C8D4]" />
                      <span>Sincronizado</span>
                    </>
                  ) : syncState === "syncing" ? (
                    <>
                      <Cloud className="w-3 h-3 text-[#FF0096] animate-pulse" />
                      <span>Guardando...</span>
                    </>
                  ) : (
                    <>
                      <CloudOff className="w-3 h-3 text-amber-500" />
                      <span className="text-amber-700">Guardado local / Sin sincronizar</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <span
                className="p-1 text-slate-400"
                title="Arrastra desde la cabecera para mover"
              >
                <GripHorizontal className="w-4 h-4" />
              </span>
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="w-7 h-7 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                title="Minimizar a burbuja"
                aria-label="Minimizar notas rápidas"
              >
                <Minimize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Entrada rápida de checklist */}
          <div className="p-3 border-b border-slate-100 bg-white shrink-0">
            <div className="flex items-center gap-1.5">
              <input
                ref={inputRef}
                type="text"
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddItem();
                  }
                }}
                placeholder="Nueva nota o pendiente (Enter)..."
                className="flex-1 min-w-0 px-3 py-2 text-xs font-medium text-[#1e293b] placeholder:text-slate-400 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#00C8D4] transition-colors select-text"
              />
              <button
                type="button"
                onClick={handleAddItem}
                disabled={!draftText.trim()}
                className="w-8 h-8 rounded-xl text-white flex items-center justify-center shrink-0 disabled:opacity-40 transition-opacity cursor-pointer shadow-xs"
                style={{
                  background: "linear-gradient(135deg, #FF0096 0%, #00C8D4 100%)",
                }}
                title="Agregar nota"
                aria-label="Agregar nota"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-1.5 flex items-center gap-1 text-[10px] text-slate-400 font-semibold truncate">
              <MapPin className="w-3 h-3 text-[#00C8D4] shrink-0" />
              <span className="truncate">Ruta actual: {cleanCurrentRoute}</span>
            </div>
          </div>

          {/* Lista de pendientes */}
          <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2 bg-slate-50/40 min-h-[120px]">
            {items.length === 0 ? (
              <div className="py-7 px-4 text-center">
                <p className="text-xs font-bold text-slate-500">
                  Sin pendientes anotados
                </p>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  Anota seguimientos mientras navegas y pásalos a tu Agenda con un clic.
                </p>
              </div>
            ) : (
              items.map((note) => {
                const isJustSent = recentlySentId === note.id;
                return (
                  <div
                    key={note.id}
                    className={`group p-2.5 rounded-xl border transition-all ${
                      note.completed
                        ? "bg-slate-50/80 border-slate-200/70"
                        : "bg-white border-slate-200/90 hover:border-[#00C8D4]/60 shadow-2xs"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleItem(note.id)}
                        aria-label={
                          note.completed
                            ? "Marcar como pendiente"
                            : "Marcar como completada"
                        }
                        className={`mt-0.5 w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          note.completed
                            ? "bg-[#00C8D4] border-[#00C8D4] text-white"
                            : "bg-white border-slate-300 hover:border-[#FF0096]"
                        }`}
                      >
                        {note.completed && <Check className="w-3 h-3 stroke-[3]" />}
                      </button>

                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-xs leading-snug break-words select-text ${
                            note.completed
                              ? "line-through text-slate-400 font-medium"
                              : "text-[#1e293b] font-semibold"
                          }`}
                        >
                          {note.text}
                        </p>

                        <div className="mt-1.5 flex items-center flex-wrap gap-1.5">
                          <span
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[10px] font-semibold max-w-[140px] truncate"
                            title={`Capturada en ${note.ruta_origen}`}
                          >
                            <MapPin className="w-2.5 h-2.5 text-[#00C8D4] shrink-0" />
                            <span className="truncate">{note.ruta_origen}</span>
                          </span>

                          {note.sent_to_agenda_at && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10px] font-bold">
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              <span>{isJustSent ? "Enviada" : "En Agenda"}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {onSendToAgenda && (
                          <button
                            type="button"
                            onClick={() => handleTransferToAgenda(note)}
                            className="px-2 py-1 rounded-lg bg-[#00C8D4]/10 hover:bg-[#00C8D4] text-[#008d96] hover:text-white border border-[#00C8D4]/30 text-[10px] font-extrabold flex items-center gap-1 transition-colors cursor-pointer"
                            title="Pasar a Agenda (calendario drag & drop)"
                          >
                            <CalendarPlus className="w-3 h-3" />
                            <span className="hidden sm:inline">Agenda</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(note.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#FF0096] hover:bg-[#FF0096]/10 transition-colors cursor-pointer"
                          title="Eliminar nota"
                          aria-label="Eliminar nota"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Pie compacto */}
          {items.length > 0 && (
            <div className="px-3.5 py-2 bg-white border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 font-semibold shrink-0">
              <span>
                {pendingCount} pendiente{pendingCount === 1 ? "" : "s"} · {completedCount} lista
                {completedCount === 1 ? "" : "s"}
              </span>
              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearCompleted}
                  className="text-[#FF0096] hover:underline font-bold cursor-pointer"
                >
                  Limpiar completadas
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );

  return createPortal(content, document.body);
}
