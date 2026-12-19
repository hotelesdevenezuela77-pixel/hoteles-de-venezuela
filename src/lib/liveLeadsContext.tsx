// =============================================================================
// PROVEEDOR EN VIVO DE LEADS (SUPABASE REALTIME postgres_changes INSERT)
// Hoteles de Venezuela — Modelo 0% Comisiones / Trato Directo
//
// Reglas estrictas:
// - Activo ÚNICAMENTE para roles `admin` (isStrictAdminUser) y `owner`.
// - Oculto y 100% inerte para rol `tourist` y visitantes anónimos.
// - Respeta `public.is_hdv_strict_admin()` y aislamiento multi-tenant por
//   `owner_user_id` / `establishment_id` / `establishment_slug`.
// - No requiere librerías externas ni altera migraciones SQL existentes.
// =============================================================================

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { supabase } from "./supabase";
import { useAuth } from "./auth";
import { isStrictAdminUser, resolveUserPrimaryRole } from "@/config/adminAccess";
import { isRestrictedSandboxOwnerEmail } from "./ownerAccessPolicy";

export type LiveLeadRole = "admin" | "owner";
export type LiveRealtimeStatus = "idle" | "connecting" | "live" | "standby";

export interface LiveLeadAlertItem {
  id: string;
  sourceTable: "establishment_whatsapp_leads" | "whatsapp_leads";
  name: string;
  phone: string;
  establishmentId: number | null;
  establishmentSlug: string;
  establishmentName: string;
  originLabel: string;
  message: string;
  createdAt: string;
  timestampMs: number;
}

interface LiveLeadsContextValue {
  isEligible: boolean;
  role: LiveLeadRole | null;
  leads: LiveLeadAlertItem[];
  unreadCount: number;
  lastSeenMs: number;
  realtimeStatus: LiveRealtimeStatus;
  activeToast: LiveLeadAlertItem | null;
  dismissToast: () => void;
  markAllAsRead: () => void;
  refreshLeads: () => Promise<void>;
}

const LiveLeadsContext = createContext<LiveLeadsContextValue>({
  isEligible: false,
  role: null,
  leads: [],
  unreadCount: 0,
  lastSeenMs: 0,
  realtimeStatus: "idle",
  activeToast: null,
  dismissToast: () => {},
  markAllAsRead: () => {},
  refreshLeads: async () => {},
});

const MAX_LIVE_LEADS = 25;
const DEDUP_WINDOW_MS = 20_000;

function getLastSeenStorageKey(userId: string): string {
  return `hdv_live_leads_last_seen_v1_${userId}`;
}

function cleanPhoneDigits(phone?: string | null): string {
  return String(phone || "").replace(/\D/g, "");
}

export function buildDirectWhatsAppUrl(phone?: string | null, leadName?: string, estName?: string): string | null {
  let digits = cleanPhoneDigits(phone);
  if (digits.length < 7) return null;
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = `58${digits.slice(1)}`;
  } else if (digits.length === 10 && digits.startsWith("4")) {
    digits = `58${digits}`;
  }
  const greeting = estName
    ? `Hola ${leadName || ""}, recibimos tu consulta directa para ${estName} a través de Hoteles de Venezuela.`
    : `Hola ${leadName || ""}, recibimos tu consulta directa a través de Hoteles de Venezuela.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(greeting.trim())}`;
}

function extractSlugFromText(text?: string | null): string {
  const raw = String(text || "");
  if (!raw) return "";
  const slugMatch = raw.match(/Slug:\s*([a-zA-Z0-9-]+)/i);
  if (slugMatch?.[1]) return slugMatch[1].toLowerCase().trim();
  const parenMatch = raw.match(/\(([a-zA-Z0-9-]+)\)\s*$/);
  if (parenMatch?.[1]) return parenMatch[1].toLowerCase().trim();
  return "";
}

function deriveOriginLabel(rawSource?: string | null, pageUrl?: string | null): string {
  const src = String(rawSource || "").toLowerCase();
  const page = String(pageUrl || "").toLowerCase();
  if (src.includes("catalogo") || src.includes("catalog") || page.includes("/establecimientos")) {
    return "Catálogo";
  }
  if (src.includes("ficha") || src.includes("detalle") || page.includes("/establecimiento/")) {
    return "Ficha Directa";
  }
  if (src.includes("chat")) {
    return "Chat Web";
  }
  return "WhatsApp Directo";
}

function isSameLeadEvent(a: LiveLeadAlertItem, b: LiveLeadAlertItem): boolean {
  if (a.id === b.id) return true;
  const timeDiff = Math.abs(a.timestampMs - b.timestampMs);
  if (timeDiff > DEDUP_WINDOW_MS) return false;

  const phoneA = cleanPhoneDigits(a.phone);
  const phoneB = cleanPhoneDigits(b.phone);
  const phonesSame =
    phoneA.length >= 7 &&
    phoneB.length >= 7 &&
    (phoneA === phoneB || phoneA.slice(-10) === phoneB.slice(-10));

  const estSame =
    (a.establishmentId !== null && b.establishmentId !== null && a.establishmentId === b.establishmentId) ||
    (a.establishmentSlug !== "" && a.establishmentSlug === b.establishmentSlug);

  if (phonesSame && estSame) return true;
  return false;
}

function readStoredLastSeenMs(userId: string): number {
  if (typeof window === "undefined" || !userId) return 0;
  try {
    const raw = window.localStorage.getItem(getLastSeenStorageKey(userId));
    const parsed = Number(raw || 0);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function LiveLeadsProvider({ children }: { children: React.ReactNode }) {
  const { user, profile, loading: authLoading } = useAuth();
  const userId = String(user?.id || "").trim();
  const userEmail = String(user?.email || profile?.email || "").toLowerCase().trim();
  const isSandboxOwner = isRestrictedSandboxOwnerEmail(userEmail);

  const role: LiveLeadRole | null = useMemo(() => {
    if (authLoading || !userId) return null;
    if (!isSandboxOwner && isStrictAdminUser(user, profile)) {
      return "admin";
    }
    if (isSandboxOwner || resolveUserPrimaryRole(user, profile) === "owner") {
      return "owner";
    }
    // Rol turista / visitante: bloqueado explícitamente
    return null;
  }, [authLoading, userId, isSandboxOwner, user, profile]);

  const isEligible = role !== null;

  const [leads, setLeads] = useState<LiveLeadAlertItem[]>([]);
  const [lastSeenMs, setLastSeenMs] = useState<number>(0);
  const [realtimeStatus, setRealtimeStatus] = useState<LiveRealtimeStatus>("idle");
  const [activeToast, setActiveToast] = useState<LiveLeadAlertItem | null>(null);

  const ownedEstIdsRef = useRef<Set<number>>(new Set());
  const ownedEstSlugsRef = useRef<Set<string>>(new Set());
  const estNameByIdRef = useRef<Map<number, string>>(new Map());
  const estNameBySlugRef = useRef<Map<string, string>>(new Map());
  const estSlugByIdRef = useRef<Map<number, string>>(new Map());

  const normalizeRow = useCallback(
    (
      table: "establishment_whatsapp_leads" | "whatsapp_leads",
      row: any
    ): LiveLeadAlertItem | null => {
      if (!row) return null;

      const createdAt =
        typeof row.created_at === "string" && row.created_at
          ? row.created_at
          : new Date().toISOString();
      const parsedMs = Date.parse(createdAt);
      const timestampMs = Number.isFinite(parsedMs) ? parsedMs : Date.now();

      const rawEstId = Number(row.establishment_id);
      const establishmentId =
        Number.isFinite(rawEstId) && rawEstId > 0 ? Math.trunc(rawEstId) : null;

      let establishmentSlug = String(row.establishment_slug || "").toLowerCase().trim();
      if (!establishmentSlug && establishmentId && estSlugByIdRef.current.has(establishmentId)) {
        establishmentSlug = estSlugByIdRef.current.get(establishmentId) || "";
      }
      if (!establishmentSlug && table === "whatsapp_leads") {
        establishmentSlug =
          extractSlugFromText(row.notes) || extractSlugFromText(row.interest);
      }

      // Doble aislamiento en cliente para propietarios (respaldo adicional sobre RLS)
      if (role === "owner") {
        const matchesId =
          establishmentId !== null && ownedEstIdsRef.current.has(establishmentId);
        const matchesSlug =
          establishmentSlug !== "" && ownedEstSlugsRef.current.has(establishmentSlug);
        if (!matchesId && !matchesSlug) {
          return null;
        }
      }

      const resolvedEstName =
        (establishmentId && estNameByIdRef.current.get(establishmentId)) ||
        (establishmentSlug && estNameBySlugRef.current.get(establishmentSlug)) ||
        (table === "whatsapp_leads" && typeof row.interest === "string"
          ? String(row.interest)
              .replace(/^Establecimiento:\s*/i, "")
              .replace(/\s*\([a-zA-Z0-9-]+\)\s*$/, "")
              .trim()
          : "") ||
        (establishmentSlug
          ? establishmentSlug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
          : "Consulta General HDV");

      if (table === "establishment_whatsapp_leads") {
        const name = String(row.visitor_name || row.name || "Viajero interesado").trim();
        const phone = String(row.visitor_phone || row.phone || "").trim();
        const message = String(row.message || "").trim();
        return {
          id: `ewl-${row.id ?? `${timestampMs}-${cleanPhoneDigits(phone)}`}`,
          sourceTable: table,
          name,
          phone,
          establishmentId,
          establishmentSlug,
          establishmentName: resolvedEstName,
          originLabel: deriveOriginLabel(row.origin_source, row.source_page),
          message,
          createdAt,
          timestampMs,
        };
      }

      const name = String(row.name || "Viajero interesado").trim();
      const phone = String(row.phone || "").trim();
      const message = String(row.notes || row.interest || "").trim();
      return {
        id: `wl-${row.id ?? `${timestampMs}-${cleanPhoneDigits(phone)}`}`,
        sourceTable: table,
        name,
        phone,
        establishmentId,
        establishmentSlug,
        establishmentName: resolvedEstName,
        originLabel: deriveOriginLabel(row.source, row.notes),
        message,
        createdAt,
        timestampMs,
      };
    },
    [role]
  );

  const loadEstablishmentDirectory = useCallback(async () => {
    if (!isEligible || !userId) return;
    try {
      let query = supabase.from("establishments").select("id, slug, name");
      if (role === "owner") {
        query = query.eq("owner_user_id", userId);
      } else {
        query = query.limit(500);
      }
      const { data } = await query;
      const nextOwnedIds = new Set<number>();
      const nextOwnedSlugs = new Set<string>();
      const nextNameById = new Map<number, string>();
      const nextNameBySlug = new Map<string, string>();
      const nextSlugById = new Map<number, string>();

      for (const est of data || []) {
        const id = Number((est as any).id);
        const slug = String((est as any).slug || "").toLowerCase().trim();
        const name = String((est as any).name || "").trim();
        if (Number.isFinite(id) && id > 0) {
          if (role === "owner") nextOwnedIds.add(id);
          if (name) nextNameById.set(id, name);
          if (slug) nextSlugById.set(id, slug);
        }
        if (slug) {
          if (role === "owner") nextOwnedSlugs.add(slug);
          if (name) nextNameBySlug.set(slug, name);
        }
      }

      ownedEstIdsRef.current = nextOwnedIds;
      ownedEstSlugsRef.current = nextOwnedSlugs;
      estNameByIdRef.current = nextNameById;
      estNameBySlugRef.current = nextNameBySlug;
      estSlugByIdRef.current = nextSlugById;
    } catch {
      // Fallo silencioso: RLS sigue protegiendo las lecturas
    }
  }, [isEligible, role, userId]);

  const refreshLeads = useCallback(async () => {
    if (!isEligible || !userId) return;
    await loadEstablishmentDirectory();

    try {
      const [ewlRes, wlRes] = await Promise.all([
        supabase
          .from("establishment_whatsapp_leads")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(20),
        supabase
          .from("whatsapp_leads")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(20),
      ]);

      const combined: LiveLeadAlertItem[] = [];
      for (const row of ewlRes.data || []) {
        const item = normalizeRow("establishment_whatsapp_leads", row);
        if (item) combined.push(item);
      }
      for (const row of wlRes.data || []) {
        const item = normalizeRow("whatsapp_leads", row);
        if (item) combined.push(item);
      }

      combined.sort((a, b) => b.timestampMs - a.timestampMs);

      const deduped: LiveLeadAlertItem[] = [];
      for (const candidate of combined) {
        if (!deduped.some((existing) => isSameLeadEvent(existing, candidate))) {
          deduped.push(candidate);
        }
        if (deduped.length >= MAX_LIVE_LEADS) break;
      }

      setLeads(deduped);
    } catch {
      // Mantener lista actual sin romper la sesión
    }
  }, [isEligible, userId, loadEstablishmentDirectory, normalizeRow]);

  const handleIncomingInsert = useCallback(
    (
      table: "establishment_whatsapp_leads" | "whatsapp_leads",
      payload: any
    ) => {
      const incoming = normalizeRow(table, payload?.new);
      if (!incoming) return;

      let wasAdded = false;
      setLeads((prev) => {
        if (prev.some((existing) => isSameLeadEvent(existing, incoming))) {
          return prev;
        }
        wasAdded = true;
        return [incoming, ...prev].slice(0, MAX_LIVE_LEADS);
      });

      if (wasAdded) {
        setActiveToast(incoming);
      }
    },
    [normalizeRow]
  );

  // Ciclo de vida: carga inicial + suscripción Supabase Realtime (solo admin y owner)
  useEffect(() => {
    if (!isEligible || !userId) {
      setLeads([]);
      setActiveToast(null);
      setRealtimeStatus("idle");
      return;
    }

    const storedLastSeen = readStoredLastSeenMs(userId);
    // Si es la primera vez en este dispositivo, fijar referencia para no marcar historial antiguo como bombardeo
    const effectiveLastSeen = storedLastSeen > 0 ? storedLastSeen : Date.now() - 24 * 60 * 60 * 1000;
    setLastSeenMs(effectiveLastSeen);
    setRealtimeStatus("connecting");

    let isMounted = true;
    void refreshLeads();

    const channelName = `hdv-live-leads-${role}-${userId}`;
    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "establishment_whatsapp_leads",
        },
        (payload) => {
          if (!isMounted) return;
          handleIncomingInsert("establishment_whatsapp_leads", payload);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "whatsapp_leads",
        },
        (payload) => {
          if (!isMounted) return;
          handleIncomingInsert("whatsapp_leads", payload);
        }
      )
      .subscribe((status) => {
        if (!isMounted) return;
        if (status === "SUBSCRIBED") {
          setRealtimeStatus("live");
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          setRealtimeStatus("standby");
        }
      });

    return () => {
      isMounted = false;
      void supabase.removeChannel(channel);
    };
  }, [isEligible, role, userId, refreshLeads, handleIncomingInsert]);

  const markAllAsRead = useCallback(() => {
    const now = Date.now();
    setLastSeenMs(now);
    if (userId && typeof window !== "undefined") {
      try {
        window.localStorage.setItem(getLastSeenStorageKey(userId), String(now));
      } catch {
        // noop
      }
    }
  }, [userId]);

  const dismissToast = useCallback(() => {
    setActiveToast(null);
  }, []);

  const unreadCount = useMemo(() => {
    if (!isEligible || leads.length === 0) return 0;
    return leads.filter((lead) => lead.timestampMs > lastSeenMs).length;
  }, [isEligible, leads, lastSeenMs]);

  const value = useMemo<LiveLeadsContextValue>(
    () => ({
      isEligible,
      role,
      leads,
      unreadCount,
      lastSeenMs,
      realtimeStatus,
      activeToast,
      dismissToast,
      markAllAsRead,
      refreshLeads,
    }),
    [
      isEligible,
      role,
      leads,
      unreadCount,
      lastSeenMs,
      realtimeStatus,
      activeToast,
      dismissToast,
      markAllAsRead,
      refreshLeads,
    ]
  );

  return (
    <LiveLeadsContext.Provider value={value}>
      {children}
    </LiveLeadsContext.Provider>
  );
}

export function useLiveLeads(): LiveLeadsContextValue {
  return useContext(LiveLeadsContext);
}
