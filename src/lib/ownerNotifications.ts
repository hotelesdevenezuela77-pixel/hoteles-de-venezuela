// =============================================================================
// SERVICIO Y HOOK DE NOTIFICACIONES AISLADAS PARA PROPIETARIOS (/mis-negocios)
// Hoteles de Venezuela — Modelo 0% Comisiones / Trato Directo
//
// Reglas estrictas de seguridad y aislamiento multi-tenant:
// 1. Filtra SIEMPRE por los establishment_ids / establishment_slugs asignados
//    al propietario autenticado (o a la propiedad asistida en Modo Asistencia).
// 2. Si el propietario no tiene establecimientos vinculados, devuelve vacío []
//    y NO realiza consultas ni fallback al feed global de administración.
// 3. Doble barrera: filtro explícito en consulta Supabase (.in(...)) + verificación
//    estricta en memoria (assertMatchesOwnerScope) antes de exponer cualquier ítem.
// 4. Soporta marcar individual como leída, marcar todas como leídas y refresco
//    manual sin recargar la página.
// =============================================================================

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "./supabase";
import { buildDirectWhatsAppUrl } from "./liveLeadsContext";
import {
  resolveEstablishmentSeals,
  type UnifiedEstablishmentSealCandidate,
} from "./establishmentSeals";
import {
  resolveCanonicalExcellenceSlug,
  useExcellenceSeals,
} from "./excellenceSealStore";

export type OwnerNotificationCategory =
  | "reserva"
  | "lead"
  | "pago"
  | "sello"
  | "resena"
  | "aviso";

export type OwnerRealtimeStatus = "idle" | "connecting" | "live" | "standby";

export interface OwnerNotificationEstablishmentRef
  extends UnifiedEstablishmentSealCandidate {
  id: number | string;
  slug: string;
  name: string;
  db_establishment_id?: number | null;
  membership_tier?: string | null;
  membership_unlocked?: boolean | null;
}

export interface OwnerNotificationItem {
  id: string;
  category: OwnerNotificationCategory;
  sourceLabel: string;
  title: string;
  subtitle: string;
  establishmentId: number | null;
  establishmentSlug: string;
  establishmentName: string;
  actorName?: string;
  actorPhone?: string;
  actionTab: string;
  createdAt: string;
  timestampMs: number;
  isRead: boolean;
  persistedNotificationId?: string;
  whatsappUrl?: string | null;
}

export interface OwnerScopeIndex {
  realNumericIds: number[];
  idSet: Set<number>;
  slugSet: Set<string>;
  nameById: Map<number, string>;
  slugById: Map<number, string>;
  nameBySlug: Map<string, string>;
  idBySlug: Map<string, number>;
}

const MAX_OWNER_NOTIFICATIONS = 40;
const SYNTHETIC_ID_THRESHOLD = 900000;
const LEAD_DEDUP_WINDOW_MS = 20_000;

let ownerNotificationsTableAvailable: boolean | null = null;
let ownerNotificationReadsTableAvailable: boolean | null = null;

function cleanDigits(phone?: string | null): string {
  return String(phone || "").replace(/\D/g, "");
}

function normalizeSlug(slug?: string | null): string {
  return String(slug || "").trim().toLowerCase();
}

function isMissingTableError(error: any): boolean {
  if (!error) return false;
  const code = String(error.code || "");
  const msg = String(error.message || "").toLowerCase();
  const status = Number(error.status || 0);
  return (
    status === 404 ||
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table")
  );
}

function extractSlugFromLeadText(text?: string | null): string {
  const raw = String(text || "");
  if (!raw) return "";
  const slugMatch = raw.match(/Slug:\s*([a-zA-Z0-9-]+)/i);
  if (slugMatch?.[1]) return slugMatch[1].toLowerCase().trim();
  const parenMatch = raw.match(/\(([a-zA-Z0-9-]+)\)\s*$/);
  if (parenMatch?.[1]) return parenMatch[1].toLowerCase().trim();
  return "";
}

function deriveLeadOriginLabel(rawSource?: string | null, pageUrl?: string | null): string {
  const src = String(rawSource || "").toLowerCase();
  const page = String(pageUrl || "").toLowerCase();
  if (src.includes("catalogo") || src.includes("catalog") || page.includes("/establecimientos")) {
    return "Lead Catálogo";
  }
  if (src.includes("ficha") || src.includes("detalle") || page.includes("/establecimiento/")) {
    return "Lead Ficha";
  }
  if (src.includes("chat")) {
    return "Lead Chat";
  }
  return "Lead WhatsApp";
}

function formatPaymentStatusLabel(rawStatus?: string | null): string {
  const s = String(rawStatus || "").toLowerCase().trim();
  if (s === "approved" || s === "verified" || s === "paid" || s === "pagado" || s === "aprobado") {
    return "Pago Verificado";
  }
  if (s === "rejected" || s === "rechazado" || s === "failed") {
    return "Pago Rechazado";
  }
  return "Pago en Revisión";
}

function formatReservationStatusLabel(rawStatus?: string | null): string {
  const s = String(rawStatus || "").toLowerCase().trim();
  if (s === "confirmed" || s === "confirmada") return "Reserva Confirmada";
  if (s === "cancelled" || s === "cancelada") return "Reserva Cancelada";
  if (s === "checked_in") return "Check-in Activo";
  return "Nueva Solicitud PMS";
}

/**
 * Construye el índice estricto de propiedades del propietario.
 * Excluye IDs sintéticos (>= 900000) de consultas numéricas a PostgreSQL,
 * pero conserva sus slugs canónicos para vincular leads/sellos sin cruces.
 */
export function buildOwnerScopeIndex(
  establishments: OwnerNotificationEstablishmentRef[]
): OwnerScopeIndex {
  const idSet = new Set<number>();
  const slugSet = new Set<string>();
  const nameById = new Map<number, string>();
  const slugById = new Map<number, string>();
  const nameBySlug = new Map<string, string>();
  const idBySlug = new Map<string, number>();

  for (const est of establishments || []) {
    if (!est) continue;
    const rawId = Number(est.db_establishment_id ?? est.id);
    const isRealDbId =
      Number.isFinite(rawId) && rawId > 0 && rawId < SYNTHETIC_ID_THRESHOLD;
    const rawSlug = normalizeSlug(est.slug);
    const canonSlug = resolveCanonicalExcellenceSlug(est.slug, est.name);
    const name = String(est.name || rawSlug || "Tu Establecimiento").trim();

    if (isRealDbId) {
      idSet.add(rawId);
      nameById.set(rawId, name);
      if (canonSlug || rawSlug) {
        slugById.set(rawId, canonSlug || rawSlug);
      }
    }

    for (const s of [rawSlug, canonSlug]) {
      if (!s) continue;
      slugSet.add(s);
      nameBySlug.set(s, name);
      if (isRealDbId) {
        idBySlug.set(s, rawId);
      }
    }
  }

  return {
    realNumericIds: Array.from(idSet).sort((a, b) => a - b),
    idSet,
    slugSet,
    nameById,
    slugById,
    nameBySlug,
    idBySlug,
  };
}

/**
 * Función pura de aislamiento multi-tenant: descarta cualquier notificación
 * cuyo establishmentId / establishmentSlug no pertenezca explícitamente al propietario.
 */
export function filterNotificationsForOwnerScope(
  items: OwnerNotificationItem[],
  scope: OwnerScopeIndex
): OwnerNotificationItem[] {
  if (scope.idSet.size === 0 && scope.slugSet.size === 0) {
    return [];
  }
  return items.filter((item) => {
    const matchesId =
      item.establishmentId !== null && scope.idSet.has(item.establishmentId);
    const normalizedItemSlug = normalizeSlug(item.establishmentSlug);
    const matchesSlug =
      normalizedItemSlug !== "" && scope.slugSet.has(normalizedItemSlug);
    return matchesId || matchesSlug;
  });
}

function getLocalReadKeysStorageKey(ownerKey: string): string {
  return `hdv_owner_notif_read_keys_v1_${ownerKey}`;
}

function readLocalReadKeySet(ownerKey: string): Set<string> {
  if (typeof window === "undefined" || !ownerKey) return new Set();
  try {
    const raw = window.localStorage.getItem(getLocalReadKeysStorageKey(ownerKey));
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function writeLocalReadKeySet(ownerKey: string, keys: Set<string>): void {
  if (typeof window === "undefined" || !ownerKey) return;
  try {
    const trimmed = Array.from(keys).slice(-250);
    window.localStorage.setItem(
      getLocalReadKeysStorageKey(ownerKey),
      JSON.stringify(trimmed)
    );
  } catch {
    // Ignorar errores de cuota/modo privado
  }
}

function isDuplicateLeadNotification(
  a: OwnerNotificationItem,
  b: OwnerNotificationItem
): boolean {
  if (a.category !== "lead" || b.category !== "lead") return false;
  if (a.id === b.id) return true;
  if (Math.abs(a.timestampMs - b.timestampMs) > LEAD_DEDUP_WINDOW_MS) return false;

  const phoneA = cleanDigits(a.actorPhone);
  const phoneB = cleanDigits(b.actorPhone);
  const samePhone =
    phoneA.length >= 7 &&
    phoneB.length >= 7 &&
    (phoneA === phoneB || phoneA.slice(-10) === phoneB.slice(-10));

  const sameEst =
    (a.establishmentId !== null &&
      b.establishmentId !== null &&
      a.establishmentId === b.establishmentId) ||
    (a.establishmentSlug !== "" && a.establishmentSlug === b.establishmentSlug);

  return samePhone && sameEst;
}

export interface UseOwnerNotificationsOptions {
  ownerUserId?: string | null;
  establishments: OwnerNotificationEstablishmentRef[];
  activeEstablishmentId?: number | string | null;
  /**
   * Cuando true (ej. Modo Asistencia sobre un hotel puntual), limita el alcance
   * estrictamente al establecimiento activo si se pasa `activeEstablishmentId`.
   */
  restrictToActiveOnly?: boolean;
}

export interface UseOwnerNotificationsResult {
  notifications: OwnerNotificationItem[];
  unreadCount: number;
  loading: boolean;
  realtimeStatus: OwnerRealtimeStatus;
  hasLinkedProperties: boolean;
  scopedEstablishmentsCount: number;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  refresh: () => Promise<void>;
}

export function useOwnerNotifications({
  ownerUserId,
  establishments,
  activeEstablishmentId,
  restrictToActiveOnly = false,
}: UseOwnerNotificationsOptions): UseOwnerNotificationsResult {
  const excellenceConfig = useExcellenceSeals();

  const scopedEstablishments = useMemo(() => {
    const valid = (establishments || []).filter(
      (e) => e && (Number(e.id) > 0 || Boolean(e.slug))
    );
    if (restrictToActiveOnly && activeEstablishmentId) {
      const targetNum = Number(activeEstablishmentId);
      const matched = valid.filter(
        (e) =>
          Number(e.id) === targetNum ||
          Number(e.db_establishment_id) === targetNum
      );
      if (matched.length > 0) return matched;
    }
    return valid;
  }, [establishments, activeEstablishmentId, restrictToActiveOnly]);

  const scope = useMemo(
    () => buildOwnerScopeIndex(scopedEstablishments),
    [scopedEstablishments]
  );

  const scopeSignature = useMemo(() => {
    const idsPart = scope.realNumericIds.join(",");
    const slugsPart = Array.from(scope.slugSet).sort().join(",");
    return `${String(ownerUserId || "anon")}|${idsPart}|${slugsPart}`;
  }, [ownerUserId, scope]);

  const hasLinkedProperties = scope.idSet.size > 0 || scope.slugSet.size > 0;

  const [rawItems, setRawItems] = useState<OwnerNotificationItem[]>([]);
  const [readKeySet, setReadKeySet] = useState<Set<string>>(() =>
    readLocalReadKeySet(scopeSignature)
  );
  const [loading, setLoading] = useState(false);
  const [realtimeStatus, setRealtimeStatus] = useState<OwnerRealtimeStatus>("idle");

  const scopeRef = useRef(scope);
  scopeRef.current = scope;
  const scopedEstsRef = useRef(scopedEstablishments);
  scopedEstsRef.current = scopedEstablishments;
  const excellenceRef = useRef(excellenceConfig);
  excellenceRef.current = excellenceConfig;

  useEffect(() => {
    setReadKeySet(readLocalReadKeySet(scopeSignature));
  }, [scopeSignature]);

  const buildLocalSealNotifications = useCallback((): OwnerNotificationItem[] => {
    const ests = scopedEstsRef.current;
    const excCfg = excellenceRef.current;
    const result: OwnerNotificationItem[] = [];

    for (const est of ests) {
      const seals = resolveEstablishmentSeals(est, { excellenceConfig: excCfg });
      const rawId = Number(est.db_establishment_id ?? est.id);
      const estId =
        Number.isFinite(rawId) && rawId > 0 && rawId < SYNTHETIC_ID_THRESHOLD
          ? rawId
          : null;
      const canonSlug = resolveCanonicalExcellenceSlug(est.slug, est.name) || normalizeSlug(est.slug);

      if (seals.excellenceAward) {
        const awardedAt =
          seals.excellenceAward.awardedAt || new Date().toISOString();
        const ts = Date.parse(awardedAt);
        result.push({
          id: `seal-exc-${canonSlug}-${seals.excellenceAward.awardCode}`,
          category: "sello",
          sourceLabel: `Excelencia ${seals.excellenceAward.edition}`,
          title: `Certificado de Excelencia ${seals.excellenceAward.edition} activo`,
          subtitle: `${seals.excellenceAward.awardCode} · ${
            seals.excellenceAward.citation || "Distinción oficial visible en tu ficha y portada."
          }`,
          establishmentId: estId,
          establishmentSlug: canonSlug,
          establishmentName: est.name,
          actionTab: "resumen",
          createdAt: awardedAt,
          timestampMs: Number.isFinite(ts) ? ts : Date.now(),
          isRead: false,
        });
      }

      if (seals.isVerifiedHdv) {
        result.push({
          id: `seal-hdv-${canonSlug}`,
          category: "sello",
          sourceLabel: "Sello Verificado HDV",
          title: "Sello Verificado HDV activo en tu ficha",
          subtitle: "Tu establecimiento muestra verificación oficial y trato directo 0% comisiones.",
          establishmentId: estId,
          establishmentSlug: canonSlug,
          establishmentName: est.name,
          actionTab: "resumen",
          createdAt: "2026-12-01T12:00:00.000Z",
          timestampMs: Date.parse("2026-12-01T12:00:00.000Z"),
          isRead: false,
        });
      }
    }

    return result;
  }, []);

  const refresh = useCallback(async () => {
    const currentScope = scopeRef.current;

    // REGLA OBLIGATORIA: Sin propiedades vinculadas -> vacío inmediato, CERO fallback global
    if (currentScope.idSet.size === 0 && currentScope.slugSet.size === 0) {
      setRawItems([]);
      return;
    }

    setLoading(true);
    try {
      const realIds = currentScope.realNumericIds;
      const slugs = Array.from(currentScope.slugSet);
      const collected: OwnerNotificationItem[] = [...buildLocalSealNotifications()];

      const [
        resQuery,
        ewlByIdQuery,
        ewlBySlugQuery,
        wlByIdQuery,
        wlBySlugQuery,
        payQuery,
        revQuery,
        persistedNotifQuery,
        persistedReadsQuery,
      ] = await Promise.all([
        realIds.length > 0
          ? supabase
              .from("reservations")
              .select("*")
              .in("establishment_id", realIds)
              .order("created_at", { ascending: false })
              .limit(20)
          : Promise.resolve({ data: [], error: null }),

        realIds.length > 0
          ? supabase
              .from("establishment_whatsapp_leads")
              .select("*")
              .in("establishment_id", realIds)
              .order("created_at", { ascending: false })
              .limit(20)
          : Promise.resolve({ data: [], error: null }),

        slugs.length > 0
          ? supabase
              .from("establishment_whatsapp_leads")
              .select("*")
              .in("establishment_slug", slugs)
              .order("created_at", { ascending: false })
              .limit(20)
          : Promise.resolve({ data: [], error: null }),

        realIds.length > 0
          ? supabase
              .from("whatsapp_leads")
              .select("*")
              .in("establishment_id", realIds)
              .order("created_at", { ascending: false })
              .limit(20)
          : Promise.resolve({ data: [], error: null }),

        slugs.length > 0
          ? supabase
              .from("whatsapp_leads")
              .select("*")
              .in("establishment_slug", slugs)
              .order("created_at", { ascending: false })
              .limit(20)
          : Promise.resolve({ data: [], error: null }),

        realIds.length > 0
          ? supabase
              .from("membership_payments")
              .select("*")
              .in("establishment_id", realIds)
              .order("payment_date", { ascending: false })
              .limit(15)
          : Promise.resolve({ data: [], error: null }),

        realIds.length > 0
          ? supabase
              .from("reviews")
              .select("*")
              .in("establishment_id", realIds)
              .order("created_at", { ascending: false })
              .limit(12)
          : Promise.resolve({ data: [], error: null }),

        realIds.length > 0 && ownerNotificationsTableAvailable !== false
          ? supabase
              .from("owner_notifications")
              .select("*")
              .in("establishment_id", realIds)
              .order("created_at", { ascending: false })
              .limit(20)
          : Promise.resolve({ data: [], error: null }),

        ownerUserId && ownerNotificationReadsTableAvailable !== false
          ? supabase
              .from("owner_notification_reads")
              .select("notification_key")
              .eq("user_id", String(ownerUserId))
              .limit(300)
          : Promise.resolve({ data: [], error: null }),
      ]);

      if (persistedNotifQuery.error && isMissingTableError(persistedNotifQuery.error)) {
        ownerNotificationsTableAvailable = false;
      } else if (!persistedNotifQuery.error && realIds.length > 0) {
        ownerNotificationsTableAvailable = true;
      }

      if (persistedReadsQuery.error && isMissingTableError(persistedReadsQuery.error)) {
        ownerNotificationReadsTableAvailable = false;
      } else if (!persistedReadsQuery.error && ownerUserId) {
        ownerNotificationReadsTableAvailable = true;
        const merged = new Set(readLocalReadKeySet(scopeSignature));
        for (const r of (persistedReadsQuery.data || []) as any[]) {
          if (r?.notification_key) merged.add(String(r.notification_key));
        }
        writeLocalReadKeySet(scopeSignature, merged);
        setReadKeySet(merged);
      }

      // 1. Reservas y Solicitudes PMS
      for (const r of (resQuery.data || []) as any[]) {
        const estId = Number(r.establishment_id);
        if (!Number.isFinite(estId) || !currentScope.idSet.has(estId)) continue;
        const estName = currentScope.nameById.get(estId) || "Tu Establecimiento";
        const estSlug = currentScope.slugById.get(estId) || "";
        const guestName = String(r.guest_name || r.customer_name || "Huésped directo").trim();
        const guestPhone = String(r.guest_phone || r.customer_phone || "").trim();
        const createdAt = r.created_at || new Date().toISOString();
        const ts = Date.parse(createdAt);
        const datesRange =
          r.check_in_date && r.check_out_date
            ? `${r.check_in_date} → ${r.check_out_date}`
            : r.check_in_date || "Fecha por confirmar";
        const amountTxt = Number(r.total_amount) > 0 ? ` · $${Number(r.total_amount).toFixed(0)}` : "";

        collected.push({
          id: `res-${r.id}`,
          category: "reserva",
          sourceLabel: formatReservationStatusLabel(r.status),
          title: guestName,
          subtitle: `${r.room_type || "Alojamiento"} · ${datesRange}${amountTxt}`,
          establishmentId: estId,
          establishmentSlug: estSlug,
          establishmentName: estName,
          actorName: guestName,
          actorPhone: guestPhone,
          actionTab: "operaciones",
          createdAt,
          timestampMs: Number.isFinite(ts) ? ts : Date.now(),
          isRead: false,
          whatsappUrl: buildDirectWhatsAppUrl(guestPhone, guestName, estName),
        });
      }

      // 2. Leads Directos (establishment_whatsapp_leads + whatsapp_leads)
      const allEwl = [
        ...((ewlByIdQuery.data || []) as any[]),
        ...((ewlBySlugQuery.data || []) as any[]),
      ];
      for (const row of allEwl) {
        const rawEstId = Number(row.establishment_id);
        const estId = Number.isFinite(rawEstId) && rawEstId > 0 ? rawEstId : null;
        const estSlug =
          normalizeSlug(row.establishment_slug) ||
          (estId ? currentScope.slugById.get(estId) || "" : "");

        if (
          !(estId !== null && currentScope.idSet.has(estId)) &&
          !(estSlug !== "" && currentScope.slugSet.has(estSlug))
        ) {
          continue;
        }

        const estName =
          (estId && currentScope.nameById.get(estId)) ||
          (estSlug && currentScope.nameBySlug.get(estSlug)) ||
          "Tu Establecimiento";
        const name = String(row.visitor_name || row.name || "Viajero interesado").trim();
        const phone = String(row.visitor_phone || row.phone || "").trim();
        const createdAt = row.created_at || new Date().toISOString();
        const ts = Date.parse(createdAt);

        collected.push({
          id: `ewl-${row.id}`,
          category: "lead",
          sourceLabel: deriveLeadOriginLabel(row.origin_source, row.source_page),
          title: name,
          subtitle: String(row.message || "Solicitud de contacto directo por WhatsApp").trim(),
          establishmentId: estId ?? (estSlug ? currentScope.idBySlug.get(estSlug) ?? null : null),
          establishmentSlug: estSlug,
          establishmentName: estName,
          actorName: name,
          actorPhone: phone,
          actionTab: "crm_whatsapp",
          createdAt,
          timestampMs: Number.isFinite(ts) ? ts : Date.now(),
          isRead: false,
          whatsappUrl: buildDirectWhatsAppUrl(phone, name, estName),
        });
      }

      const allWl = [
        ...((wlByIdQuery.data || []) as any[]),
        ...((wlBySlugQuery.data || []) as any[]),
      ];
      for (const row of allWl) {
        const rawEstId = Number(row.establishment_id);
        const estId = Number.isFinite(rawEstId) && rawEstId > 0 ? rawEstId : null;
        const estSlug =
          normalizeSlug(row.establishment_slug) ||
          extractSlugFromLeadText(row.notes) ||
          extractSlugFromLeadText(row.interest) ||
          (estId ? currentScope.slugById.get(estId) || "" : "");

        if (
          !(estId !== null && currentScope.idSet.has(estId)) &&
          !(estSlug !== "" && currentScope.slugSet.has(estSlug))
        ) {
          continue;
        }

        const estName =
          (estId && currentScope.nameById.get(estId)) ||
          (estSlug && currentScope.nameBySlug.get(estSlug)) ||
          "Tu Establecimiento";
        const name = String(row.name || "Viajero interesado").trim();
        const phone = String(row.phone || "").trim();
        const createdAt = row.created_at || new Date().toISOString();
        const ts = Date.parse(createdAt);

        collected.push({
          id: `wl-${row.id}`,
          category: "lead",
          sourceLabel: deriveLeadOriginLabel(row.source, row.notes),
          title: name,
          subtitle: String(row.notes || row.interest || "Consulta directa desde Hoteles de Venezuela").trim(),
          establishmentId: estId ?? (estSlug ? currentScope.idBySlug.get(estSlug) ?? null : null),
          establishmentSlug: estSlug,
          establishmentName: estName,
          actorName: name,
          actorPhone: phone,
          actionTab: "crm_whatsapp",
          createdAt,
          timestampMs: Number.isFinite(ts) ? ts : Date.now(),
          isRead: false,
          whatsappUrl: buildDirectWhatsAppUrl(phone, name, estName),
        });
      }

      // 3. Cambios de Estado de Pago / Membresía HDV Connect
      for (const pay of (payQuery.data || []) as any[]) {
        const estId = Number(pay.establishment_id);
        if (!Number.isFinite(estId) || !currentScope.idSet.has(estId)) continue;
        const estName = currentScope.nameById.get(estId) || "Tu Establecimiento";
        const estSlug = currentScope.slugById.get(estId) || "";
        const createdAt = pay.updated_at || pay.payment_date || pay.created_at || new Date().toISOString();
        const ts = Date.parse(createdAt);
        const amount = Number(pay.amount_usd ?? pay.amount ?? 0);
        const planLabel = String(pay.plan_name || pay.plan || "Membresía HDV Connect").trim();

        collected.push({
          id: `pay-${pay.id}-${pay.status || "pending"}`,
          category: "pago",
          sourceLabel: formatPaymentStatusLabel(pay.status),
          title: `${planLabel}${amount > 0 ? ` · $${amount.toFixed(2)} USD` : ""}`,
          subtitle: pay.reference_code
            ? `Ref. ${pay.reference_code} · 0% comisiones por reserva`
            : "Estado de pago y membresía en tu cuenta HDV",
          establishmentId: estId,
          establishmentSlug: estSlug,
          establishmentName: estName,
          actionTab: "finanzas",
          createdAt,
          timestampMs: Number.isFinite(ts) ? ts : Date.now(),
          isRead: false,
        });
      }

      // 4. Reseñas / Menciones de clientes sobre sus propiedades
      for (const rev of (revQuery.data || []) as any[]) {
        const estId = Number(rev.establishment_id);
        if (!Number.isFinite(estId) || !currentScope.idSet.has(estId)) continue;
        const estName = currentScope.nameById.get(estId) || "Tu Establecimiento";
        const estSlug = currentScope.slugById.get(estId) || "";
        const createdAt = rev.created_at || new Date().toISOString();
        const ts = Date.parse(createdAt);
        const reviewer = String(rev.guest_name || rev.author_name || "Viajero").trim();
        const rating = Number(rev.rating || 0);

        collected.push({
          id: `rev-${rev.id}`,
          category: "resena",
          sourceLabel: rating > 0 ? `Reseña ${rating.toFixed(1)}★` : "Nueva Reseña",
          title: reviewer,
          subtitle: String(rev.comment || rev.review_text || "Nueva opinión recibida en tu establecimiento.").trim(),
          establishmentId: estId,
          establishmentSlug: estSlug,
          establishmentName: estName,
          actorName: reviewer,
          actionTab: "marketing",
          createdAt,
          timestampMs: Number.isFinite(ts) ? ts : Date.now(),
          isRead: false,
        });
      }

      // 5. Notificaciones Persistidas Propias (`public.owner_notifications`)
      for (const n of (persistedNotifQuery.data || []) as any[]) {
        const estId = Number(n.establishment_id);
        if (!Number.isFinite(estId) || !currentScope.idSet.has(estId)) continue;
        const estName = currentScope.nameById.get(estId) || "Tu Establecimiento";
        const estSlug = normalizeSlug(n.establishment_slug) || currentScope.slugById.get(estId) || "";
        const createdAt = n.created_at || new Date().toISOString();
        const ts = Date.parse(createdAt);
        const cat = (["reserva", "lead", "pago", "sello", "resena", "aviso"].includes(String(n.category))
          ? String(n.category)
          : "aviso") as OwnerNotificationCategory;

        collected.push({
          id: `onotif-${n.id}`,
          category: cat,
          sourceLabel:
            cat === "pago"
              ? "Membresía HDV"
              : cat === "sello"
                ? "Sello Oficial"
                : cat === "reserva"
                  ? "Reserva PMS"
                  : cat === "lead"
                    ? "Lead Directo"
                    : "Aviso Cuenta",
          title: String(n.title || "Aviso de tu cuenta").trim(),
          subtitle: String(n.body || "").trim(),
          establishmentId: estId,
          establishmentSlug: estSlug,
          establishmentName: estName,
          actorName: n.actor_name ? String(n.actor_name) : undefined,
          actorPhone: n.actor_phone ? String(n.actor_phone) : undefined,
          actionTab: String(n.action_tab || "resumen"),
          createdAt,
          timestampMs: Number.isFinite(ts) ? ts : Date.now(),
          isRead: Boolean(n.is_read),
          persistedNotificationId: String(n.id),
          whatsappUrl: n.actor_phone
            ? buildDirectWhatsAppUrl(n.actor_phone, n.actor_name, estName)
            : null,
        });
      }

      // Barrera final estricta de aislamiento + deduplicación de leads espejo + orden descendente
      const strictlyOwned = filterNotificationsForOwnerScope(collected, currentScope);
      strictlyOwned.sort((a, b) => b.timestampMs - a.timestampMs);

      const deduped: OwnerNotificationItem[] = [];
      const seenIds = new Set<string>();
      for (const item of strictlyOwned) {
        if (seenIds.has(item.id)) continue;
        if (
          item.category === "lead" &&
          deduped.some((existing) => isDuplicateLeadNotification(existing, item))
        ) {
          continue;
        }
        seenIds.add(item.id);
        deduped.push(item);
        if (deduped.length >= MAX_OWNER_NOTIFICATIONS) break;
      }

      setRawItems(deduped);
    } catch {
      // Conservar estado previo sin romper la consola del propietario
    } finally {
      setLoading(false);
    }
  }, [buildLocalSealNotifications, ownerUserId, scopeSignature]);

  // Carga inicial + suscripción Realtime aislada estrictamente al propietario
  useEffect(() => {
    if (!hasLinkedProperties) {
      setRawItems([]);
      setRealtimeStatus("idle");
      return;
    }

    let isMounted = true;
    setRealtimeStatus("connecting");
    void refresh();

    const channelName = `hdv-owner-notif-${scopeSignature.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64)}`;
    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "reservations" },
        (payload: any) => {
          if (!isMounted) return;
          const estId = Number(payload?.new?.establishment_id);
          if (Number.isFinite(estId) && scopeRef.current.idSet.has(estId)) {
            void refresh();
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "establishment_whatsapp_leads" },
        (payload: any) => {
          if (!isMounted) return;
          const estId = Number(payload?.new?.establishment_id);
          const slug = normalizeSlug(payload?.new?.establishment_slug);
          if (
            (Number.isFinite(estId) && scopeRef.current.idSet.has(estId)) ||
            (slug !== "" && scopeRef.current.slugSet.has(slug))
          ) {
            void refresh();
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "membership_payments" },
        (payload: any) => {
          if (!isMounted) return;
          const estId = Number(payload?.new?.establishment_id);
          if (Number.isFinite(estId) && scopeRef.current.idSet.has(estId)) {
            void refresh();
          }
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
  }, [hasLinkedProperties, scopeSignature, refresh]);

  const notifications = useMemo<OwnerNotificationItem[]>(() => {
    return rawItems.map((item) => ({
      ...item,
      isRead: item.isRead || readKeySet.has(item.id),
    }));
  }, [rawItems, readKeySet]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const markAsRead = useCallback(
    async (notificationId: string) => {
      if (!notificationId) return;
      const target = rawItems.find((n) => n.id === notificationId);

      setReadKeySet((prev) => {
        const next = new Set(prev);
        next.add(notificationId);
        writeLocalReadKeySet(scopeSignature, next);
        return next;
      });

      if (target?.persistedNotificationId && ownerNotificationsTableAvailable !== false) {
        void supabase
          .from("owner_notifications")
          .update({ is_read: true, read_at: new Date().toISOString() })
          .eq("id", target.persistedNotificationId);
      }

      if (ownerUserId && ownerNotificationReadsTableAvailable !== false) {
        const { error } = await supabase.from("owner_notification_reads").upsert(
          {
            user_id: String(ownerUserId),
            establishment_id: target?.establishmentId ?? null,
            notification_key: notificationId,
            read_at: new Date().toISOString(),
          },
          { onConflict: "user_id,notification_key" }
        );
        if (error && isMissingTableError(error)) {
          ownerNotificationReadsTableAvailable = false;
        }
      }
    },
    [ownerUserId, rawItems, scopeSignature]
  );

  const markAllAsRead = useCallback(async () => {
    if (rawItems.length === 0) return;
    const allIds = rawItems.map((n) => n.id);
    const nowIso = new Date().toISOString();

    setReadKeySet((prev) => {
      const next = new Set(prev);
      for (const id of allIds) next.add(id);
      writeLocalReadKeySet(scopeSignature, next);
      return next;
    });

    const persistedIds = rawItems
      .map((n) => n.persistedNotificationId)
      .filter((id): id is string => Boolean(id));
    if (persistedIds.length > 0 && ownerNotificationsTableAvailable !== false) {
      void supabase
        .from("owner_notifications")
        .update({ is_read: true, read_at: nowIso })
        .in("id", persistedIds);
    }

    if (ownerUserId && ownerNotificationReadsTableAvailable !== false) {
      const payload = rawItems.map((n) => ({
        user_id: String(ownerUserId),
        establishment_id: n.establishmentId ?? null,
        notification_key: n.id,
        read_at: nowIso,
      }));
      const { error } = await supabase
        .from("owner_notification_reads")
        .upsert(payload, { onConflict: "user_id,notification_key" });
      if (error && isMissingTableError(error)) {
        ownerNotificationReadsTableAvailable = false;
      }
    }
  }, [ownerUserId, rawItems, scopeSignature]);

  return {
    notifications,
    unreadCount,
    loading,
    realtimeStatus,
    hasLinkedProperties,
    scopedEstablishmentsCount: scopedEstablishments.length,
    markAsRead,
    markAllAsRead,
    refresh,
  };
}
