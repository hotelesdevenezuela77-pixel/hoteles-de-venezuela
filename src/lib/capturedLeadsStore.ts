import { supabase } from "./supabase";

export type LeadOriginCategory = "catalogo" | "detalle_ficha" | "chat_general" | "b2b_comercial";

export interface CapturedLeadRecord {
  id: string;
  dbRowId?: number | null;
  establishmentId?: number | null;
  name: string;
  phone: string;
  establishmentName: string;
  establishmentSlug: string;
  isGeneralChat: boolean;
  channelLabel: string;
  originCategory: LeadOriginCategory;
  originLabel: string;
  rawSource: string;
  ipAddress: string;
  deviceType: "mobile" | "desktop" | "desconocido";
  createdAt: string;
  timestampMs: number;
  pageUrl: string;
  visitorType: string;
  message?: string;
  status?: "nuevo" | "en_gestion" | "reservado" | "descartado";
  sourcesMerged: string[];
}

export interface OwnerEstablishmentLeadTarget {
  id: number;
  slug?: string;
  name?: string;
}

export interface OwnerConsolidatedWhatsAppLead {
  id: string | number;
  dbRowId?: number | null;
  establishment_id: number;
  establishment_slug: string;
  establishment_name: string;
  visitor_name: string;
  visitor_phone: string;
  message: string;
  source_page: string;
  origin_category: LeadOriginCategory;
  origin_label: string;
  status: "nuevo" | "en_gestion" | "reservado" | "descartado";
  created_at: string;
  ip_address?: string;
  device_type?: "mobile" | "desktop" | "desconocido";
  sources_merged: string[];
}

interface RawCandidateLead {
  id: string;
  dbRowId?: number | null;
  sourceTable: string;
  name: string;
  phone: string;
  establishmentId?: number | null;
  establishmentName: string;
  establishmentSlug: string;
  eventType: string;
  rawSource: string;
  ipAddress: string;
  deviceType: "mobile" | "desktop" | "desconocido";
  createdAt: string;
  timestampMs: number;
  pageUrl: string;
  visitorType: string;
  message?: string;
  status?: "nuevo" | "en_gestion" | "reservado" | "descartado";
  notes?: string;
}

const EXCLUDED_B2B_SOURCES = new Set([
  "ventas_agente_hdv",
  "pre_registro_propietario",
  "pre_registro",
  "pre_registro_agente"
]);

function normalizeText(value: string): string {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function cleanPhoneDigits(phone: string): string {
  return String(phone || "").replace(/\D/g, "");
}

function phonesMatch(a: string, b: string): boolean {
  const da = cleanPhoneDigits(a);
  const db = cleanPhoneDigits(b);
  if (da.length < 7 || db.length < 7) return false;
  if (da === db) return true;
  const tailA = da.slice(-10);
  const tailB = db.slice(-10);
  if (tailA === tailB) return true;
  const tail7A = da.slice(-7);
  const tail7B = db.slice(-7);
  return tail7A === tail7B && (da.includes(db) || db.includes(da) || da.slice(-9) === db.slice(-9));
}

function isRealIp(ip?: string | null): boolean {
  const clean = String(ip || "").trim();
  if (!clean) return false;
  const lower = clean.toLowerCase();
  return (
    lower !== "—" &&
    lower !== "-" &&
    lower !== "no disponible" &&
    lower !== "127.0.0.1" &&
    lower !== "localhost" &&
    lower !== "unknown"
  );
}

function normalizeDeviceType(
  deviceRaw?: string | null,
  browserRaw?: string | null,
  notesRaw?: string | null
): "mobile" | "desktop" | "desconocido" {
  const d = String(deviceRaw || "").toLowerCase().trim();
  if (d === "mobile" || d === "movil" || d === "móvil") return "mobile";
  if (d === "desktop" || d === "escritorio") return "desktop";

  const notesMatch = String(notesRaw || "").match(/Dispositivo:\s*(mobile|desktop|m[oó]vil|escritorio)/i);
  if (notesMatch?.[1]) {
    const matched = notesMatch[1].toLowerCase();
    if (matched.startsWith("mob") || matched.startsWith("m")) return "mobile";
    return "desktop";
  }

  const ua = String(browserRaw || "");
  if (ua) {
    return /Mobi|Android|iPhone|iPad|iPod/i.test(ua) ? "mobile" : "desktop";
  }

  return "desconocido";
}

function extractIpFromNotes(notes?: string | null): string {
  const match = String(notes || "").match(/IP:\s*([^|\n•]+)/i);
  const candidate = match?.[1]?.trim() || "";
  return isRealIp(candidate) ? candidate : "";
}

function extractSlugFromNotes(notes?: string | null): string {
  const match = String(notes || "").match(/Slug:\s*([a-z0-9-]+)/i);
  return match?.[1]?.trim() || "";
}

function extractEstIdFromNotes(notes?: string | null): number | null {
  const match = String(notes || "").match(/EstID:\s*(\d+)/i);
  if (!match?.[1]) return null;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function normalizeLeadStatus(raw?: string | null): "nuevo" | "en_gestion" | "reservado" | "descartado" {
  const v = String(raw || "").toLowerCase().trim();
  if (v === "en_gestion" || v === "en gestion" || v === "contactado") return "en_gestion";
  if (v === "reservado" || v === "confirmado" || v === "convertido") return "reservado";
  if (v === "descartado" || v === "cancelado") return "descartado";
  return "nuevo";
}

function extractUrlFromNotes(notes?: string | null): string {
  const match = String(notes || "").match(/URL:\s*(https?:\/\/[^\s|]+)/i);
  return match?.[1]?.trim() || "";
}

function extractSlugFromUrl(url?: string | null): string {
  const raw = String(url || "");
  const match = raw.match(/\/establecimiento\/([^/?#]+)/i);
  if (!match?.[1]) return "";
  try {
    return decodeURIComponent(match[1]).trim();
  } catch {
    return match[1].trim();
  }
}

function extractEstablishmentFromInterest(interest?: string | null): { name: string; slug: string } {
  const raw = String(interest || "").trim();
  if (!raw) return { name: "", slug: "" };
  const match = raw.match(/^Establecimiento:\s*(.+)$/i);
  if (match?.[1]) {
    const body = match[1].trim();
    const slugMatch = body.match(/\(([a-z0-9-]+)\)\s*$/i);
    if (slugMatch?.[1]) {
      const cleanName = body.replace(/\(([a-z0-9-]+)\)\s*$/i, "").trim();
      return { name: cleanName, slug: slugMatch[1].trim() };
    }
    return { name: body, slug: "" };
  }
  const urlSlug = extractSlugFromUrl(raw);
  if (urlSlug) {
    return { name: "", slug: urlSlug };
  }
  return { name: "", slug: "" };
}

function parseExtraJson(raw: any): Record<string, any> {
  if (!raw) return {};
  if (typeof raw === "object") return raw;
  try {
    const parsed = JSON.parse(String(raw));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function parseTimestampMs(raw?: string | null): { iso: string; ms: number } {
  if (raw) {
    const ms = new Date(raw).getTime();
    if (Number.isFinite(ms) && ms > 0) {
      return { iso: new Date(ms).toISOString(), ms };
    }
  }
  const now = Date.now();
  return { iso: new Date(now).toISOString(), ms: now };
}

function classifyOriginAndChannel(candidate: {
  rawSource: string;
  eventType: string;
  pageUrl: string;
  establishmentName: string;
  establishmentSlug: string;
  visitorType?: string;
}): {
  isGeneralChat: boolean;
  originCategory: LeadOriginCategory;
  originLabel: string;
  channelLabel: string;
} {
  const srcRaw = String(candidate.rawSource || "").trim();
  const src = srcRaw.toLowerCase();
  const evt = String(candidate.eventType || "").toLowerCase().trim();
  const url = String(candidate.pageUrl || "").toLowerCase().trim();
  const hasEst = Boolean(
    (candidate.establishmentName &&
      candidate.establishmentName.toLowerCase() !== "chat general" &&
      candidate.establishmentName.toLowerCase() !== "planes b2b / empresas") ||
      candidate.establishmentSlug
  );

  // 0. Detección explícita de Leads Comerciales B2B (Membresías, Planes, Prestigio, Afiliación, Propietarios)
  if (
    src.includes("planes b2b") ||
    src.includes("b2b") ||
    src.includes("prestigio 2026") ||
    src.includes("herramientas b2b") ||
    src.includes("servicios b2b") ||
    src.includes("home b2b") ||
    src.includes("seo b2b") ||
    src.includes("afiliacion") ||
    src.includes("afiliación") ||
    evt === "b2b_cta_click"
  ) {
    return {
      isGeneralChat: false,
      originCategory: "b2b_comercial",
      originLabel: srcRaw || "Planes B2B · Comercial",
      channelLabel: "Planes B2B / Empresas"
    };
  }

  // 1. Detección explícita de Chat General (solo si NO está asociado a un establecimiento)
  if (
    !hasEst &&
    (evt === "chat_lead" ||
      src === "chat_widget" ||
      src === "whatsapp_widget" ||
      src.includes("widget") ||
      (!src.includes("establecimiento") && !src.includes("establishment") && !url.includes("/establecimiento/")))
  ) {
    const isWebChat = evt === "chat_lead" || src === "chat_widget";
    return {
      isGeneralChat: true,
      originCategory: "chat_general",
      originLabel: isWebChat ? "Chat General · Web Chat IA" : "Chat General · WhatsApp",
      channelLabel: isWebChat ? "Web Chat IA" : "WhatsApp Chat General"
    };
  }

  // 1b. Chat iniciado dentro de la ficha de un establecimiento concreto
  if (hasEst && (evt === "chat_lead" || src === "chat_widget" || src === "whatsapp_widget" || src.includes("widget"))) {
    return {
      isGeneralChat: false,
      originCategory: "detalle_ficha",
      originLabel: "Chat · Ficha del Hotel",
      channelLabel: "Chat Establecimiento"
    };
  }

  // 2. Detalle de Ficha (/establecimiento/:slug)
  if (
    src.includes("detalle") ||
    src.includes("direct_preloaded") ||
    url.includes("/establecimiento/")
  ) {
    let sub = "";
    if (src.includes("superior")) sub = " · Superior";
    else if (src.includes("central")) sub = " · Central";
    else if (src.includes("lateral")) sub = " · Lateral";
    else if (src.includes("banner")) sub = " · Banner";
    return {
      isGeneralChat: false,
      originCategory: "detalle_ficha",
      originLabel: `Detalle de Ficha${sub}`,
      channelLabel: "WhatsApp Establecimiento"
    };
  }

  // 3. Catálogo / Listado / Mapa / Home
  return {
    isGeneralChat: false,
    originCategory: "catalogo",
    originLabel: "Catálogo",
    channelLabel: "WhatsApp Establecimiento"
  };
}

function originSpecificityScore(originLabel: string): number {
  if (originLabel.includes("·")) return 3;
  if (originLabel === "Detalle de Ficha" || originLabel === "Catálogo") return 2;
  return 1;
}

function isLeadDuplicate(existing: CapturedLeadRecord, incoming: CapturedLeadRecord): boolean {
  // Ventana temporal de consolidación entre tablas paralelas (90 segundos)
  if (Math.abs(existing.timestampMs - incoming.timestampMs) > 90_000) {
    return false;
  }

  const samePhone = phonesMatch(existing.phone, incoming.phone);
  const nameA = normalizeText(existing.name);
  const nameB = normalizeText(incoming.name);
  const sameName = Boolean(nameA && nameB && (nameA === nameB || nameA.includes(nameB) || nameB.includes(nameA)));

  const targetA = normalizeText(existing.establishmentSlug || existing.establishmentName);
  const targetB = normalizeText(incoming.establishmentSlug || incoming.establishmentName);
  const sameTarget = Boolean(targetA && targetB && targetA === targetB);

  // Mismo teléfono dentro de 90s y mismo destino (o uno de los dos sin destino específico)
  if (samePhone) {
    if (existing.originCategory === "b2b_comercial" && incoming.originCategory === "b2b_comercial") {
      return normalizeText(existing.originLabel) === normalizeText(incoming.originLabel);
    }
    if (sameTarget || existing.isGeneralChat === incoming.isGeneralChat) return true;
    if (!existing.establishmentSlug || !incoming.establishmentSlug) return true;
  }

  // Mismo nombre y mismo destino dentro de 90s (cuando un origen omitió el teléfono)
  if (sameName && sameTarget) {
    return true;
  }

  // Misma IP válida + mismo destino + mismo canal en ventana corta de 15s
  if (
    isRealIp(existing.ipAddress) &&
    isRealIp(incoming.ipAddress) &&
    existing.ipAddress === incoming.ipAddress &&
    sameTarget &&
    Math.abs(existing.timestampMs - incoming.timestampMs) <= 15_000
  ) {
    return true;
  }

  return false;
}

function mergeTwoLeads(base: CapturedLeadRecord, incoming: CapturedLeadRecord): CapturedLeadRecord {
  const bestName =
    base.name && base.name !== "—"
      ? incoming.name.length > base.name.length && !incoming.name.includes("[")
        ? incoming.name
        : base.name
      : incoming.name;

  const bestPhone =
    cleanPhoneDigits(base.phone).length >= cleanPhoneDigits(incoming.phone).length
      ? base.phone || incoming.phone
      : incoming.phone || base.phone;

  const preferIncomingEst = base.isGeneralChat && !incoming.isGeneralChat;
  const bestEstName = preferIncomingEst
    ? incoming.establishmentName
    : base.establishmentName || incoming.establishmentName;
  const bestEstSlug = preferIncomingEst
    ? incoming.establishmentSlug
    : base.establishmentSlug || incoming.establishmentSlug;
  const isGeneralChat = base.isGeneralChat && incoming.isGeneralChat;

  const preferIncomingOrigin =
    preferIncomingEst ||
    originSpecificityScore(incoming.originLabel) > originSpecificityScore(base.originLabel);

  const bestIp = isRealIp(base.ipAddress)
    ? base.ipAddress
    : isRealIp(incoming.ipAddress)
    ? incoming.ipAddress
    : base.ipAddress || incoming.ipAddress;

  const bestDevice =
    base.deviceType !== "desconocido" ? base.deviceType : incoming.deviceType;

  const bestPageUrl = base.pageUrl || incoming.pageUrl;
  const bestVisitorType = base.visitorType || incoming.visitorType;
  const bestDbRowId = base.dbRowId ?? incoming.dbRowId ?? null;
  const bestEstablishmentId =
    (base.establishmentId && base.establishmentId < 900000 ? base.establishmentId : null) ??
    (incoming.establishmentId && incoming.establishmentId < 900000 ? incoming.establishmentId : null) ??
    base.establishmentId ??
    incoming.establishmentId ??
    null;
  const bestMessage =
    (base.message && base.message.trim().length > 0 ? base.message : "") ||
    (incoming.message && incoming.message.trim().length > 0 ? incoming.message : "");
  const bestStatus =
    base.status && base.status !== "nuevo"
      ? base.status
      : incoming.status || base.status || "nuevo";

  // Conservar el timestamp más preciso/antiguo del clic
  const useIncomingTs = incoming.timestampMs < base.timestampMs;

  return {
    id: base.id,
    dbRowId: bestDbRowId,
    establishmentId: isGeneralChat ? null : bestEstablishmentId,
    name: bestName,
    phone: bestPhone,
    establishmentName: isGeneralChat ? "Chat General" : bestEstName || "Establecimiento",
    establishmentSlug: isGeneralChat ? "" : bestEstSlug,
    isGeneralChat,
    channelLabel: preferIncomingEst ? incoming.channelLabel : base.channelLabel,
    originCategory: preferIncomingOrigin ? incoming.originCategory : base.originCategory,
    originLabel: preferIncomingOrigin ? incoming.originLabel : base.originLabel,
    rawSource: preferIncomingOrigin ? incoming.rawSource : base.rawSource,
    ipAddress: bestIp,
    deviceType: bestDevice,
    createdAt: useIncomingTs ? incoming.createdAt : base.createdAt,
    timestampMs: useIncomingTs ? incoming.timestampMs : base.timestampMs,
    pageUrl: bestPageUrl,
    visitorType: bestVisitorType,
    message: bestMessage,
    status: bestStatus,
    sourcesMerged: Array.from(new Set([...base.sourcesMerged, ...incoming.sourcesMerged]))
  };
}

function readLocalArray(key: string): any[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Consulta, normaliza y consolida sin duplicados los leads limpios de WhatsApp de establecimientos
 * y del chat general provenientes de `whatsapp_leads`, `establishment_whatsapp_leads`, `lead_events`
 * y `analytics_events` (+ respaldos locales), ordenados por fecha descendente.
 */
export async function fetchConsolidatedCapturedLeads(): Promise<CapturedLeadRecord[]> {
  const [waLeadsRes, estWaLeadsRes, analyticsEventsRes, estLookupRes] =
    await Promise.allSettled([
      supabase.from("whatsapp_leads").select("*").order("created_at", { ascending: false }).limit(500),
      supabase
        .from("establishment_whatsapp_leads")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
      supabase
        .from("analytics_events")
        .select("*")
        .in("event_type", ["whatsapp_lead", "chat_lead", "whatsapp_click"])
        .order("created_at", { ascending: false })
        .limit(500),
      supabase.from("establishments").select("id, name, slug")
    ]);

  // Diccionarios de referencia para resolver nombres/slugs reales de establecimientos
  const estById = new Map<number, { id: number; name: string; slug: string }>();
  const estBySlug = new Map<string, { id: number; name: string; slug: string }>();
  if (estLookupRes.status === "fulfilled" && Array.isArray(estLookupRes.value.data)) {
    for (const row of estLookupRes.value.data as any[]) {
      if (row?.id) {
        const entry = { id: Number(row.id), name: row.name || "", slug: row.slug || "" };
        estById.set(entry.id, entry);
        if (row?.slug) estBySlug.set(String(row.slug).toLowerCase(), entry);
      }
    }
  }

  const candidates: RawCandidateLead[] = [];

  // 1. whatsapp_leads (Supabase + local fallback)
  const dbWaLeads =
    waLeadsRes.status === "fulfilled" && Array.isArray(waLeadsRes.value.data)
      ? waLeadsRes.value.data
      : [];
  const localWaLeads = readLocalArray("hdv_mock_whatsapp_leads");
  for (const row of [...dbWaLeads, ...localWaLeads]) {
    if (!row) continue;
    const rawSource = String(row.source || "").toLowerCase().trim();
    const interest = String(row.interest || "");
    // Excluir registros internos B2B de pre-registro de propietarios/agentes
    if (EXCLUDED_B2B_SOURCES.has(rawSource) || /\[HDV-PR-/i.test(interest)) {
      continue;
    }

    const name = String(row.name || "").trim();
    const phone = String(row.phone || "").trim();
    if (!name && !phone) continue;

    const fromInterest = extractEstablishmentFromInterest(interest);
    const slugFromNotes = extractSlugFromNotes(row.notes);
    const slugFromCol = String(row.establishment_slug || "").trim();
    const resolvedSlug = slugFromCol || fromInterest.slug || slugFromNotes;
    const lookup = resolvedSlug ? estBySlug.get(resolvedSlug.toLowerCase()) : undefined;
    const estIdFromCol = row.establishment_id ? Number(row.establishment_id) : null;
    const estIdFromNotes = extractEstIdFromNotes(row.notes);
    const resolvedEstId = estIdFromCol || estIdFromNotes || lookup?.id || null;
    const { iso, ms } = parseTimestampMs(row.created_at ?? row.createdAt);

    candidates.push({
      id: `wl_${row.id ?? ms}`,
      sourceTable: "whatsapp_leads",
      name,
      phone,
      establishmentId: resolvedEstId,
      establishmentName: fromInterest.name || lookup?.name || "",
      establishmentSlug: resolvedSlug || lookup?.slug || "",
      eventType: row.channel === "chat" ? "chat_lead" : "whatsapp_lead",
      rawSource: String(row.source || "").trim() || (row.channel === "chat" ? "chat_widget" : "whatsapp_leads"),
      ipAddress: isRealIp(row.ip_address ?? row.ipAddress)
        ? String(row.ip_address ?? row.ipAddress).trim()
        : extractIpFromNotes(row.notes),
      deviceType: normalizeDeviceType(row.device_type ?? row.deviceType, "", row.notes),
      createdAt: iso,
      timestampMs: ms,
      pageUrl: String(row.page_url ?? row.pageUrl ?? "").trim() || extractUrlFromNotes(row.notes),
      visitorType: String(row.lead_type ?? row.leadType ?? "").trim(),
      message: String(row.message || "").trim(),
      status: normalizeLeadStatus(row.status),
      notes: row.notes || ""
    });
  }

  // 2. establishment_whatsapp_leads (Supabase)
  const dbEstWaLeads =
    estWaLeadsRes.status === "fulfilled" && Array.isArray(estWaLeadsRes.value.data)
      ? estWaLeadsRes.value.data
      : [];
  for (const row of dbEstWaLeads) {
    if (!row) continue;
    const rawName = String(row.visitor_name || "").trim();
    const cleanName = rawName.replace(/\s*\[[^\]]+\]\s*$/, "").trim() || rawName;
    const phone = String(row.visitor_phone || "").trim();
    if (!cleanName && !phone) continue;

    const estId = row.establishment_id ? Number(row.establishment_id) : null;
    const lookupById = estId ? estById.get(estId) : undefined;
    const urlSlug = extractSlugFromUrl(row.source_page);
    const colSlug = String(row.establishment_slug || "").trim();
    const lookupBySlug = (colSlug || urlSlug) ? estBySlug.get((colSlug || urlSlug).toLowerCase()) : undefined;
    const { iso, ms } = parseTimestampMs(row.created_at ?? row.createdAt);

    candidates.push({
      id: `ewl_${row.id ?? ms}`,
      dbRowId: typeof row.id === "number" ? row.id : Number.isFinite(Number(row.id)) ? Number(row.id) : null,
      sourceTable: "establishment_whatsapp_leads",
      name: cleanName,
      phone,
      establishmentId: estId || lookupBySlug?.id || null,
      establishmentName:
        String(row.establishment_name || "").trim() || lookupById?.name || lookupBySlug?.name || "",
      establishmentSlug: colSlug || lookupById?.slug || urlSlug || lookupBySlug?.slug || "",
      eventType: "whatsapp_lead",
      rawSource:
        String(row.origin_source || "").trim() ||
        (urlSlug ? "whatsapp_establecimiento_detalle" : "whatsapp_establecimiento_catalogo"),
      ipAddress: "",
      deviceType: "desconocido",
      createdAt: iso,
      timestampMs: ms,
      pageUrl: String(row.source_page || "").trim(),
      visitorType: "turista",
      message: String(row.message || "").trim(),
      status: normalizeLeadStatus(row.status)
    });
  }

  // 3. analytics_events (Supabase + local fallback `hdv_mock_lead_events`)
  const dbAnalyticsEvents =
    analyticsEventsRes.status === "fulfilled" && Array.isArray(analyticsEventsRes.value.data)
      ? analyticsEventsRes.value.data
      : [];
  const localLeadEvents = readLocalArray("hdv_mock_lead_events");
  for (const row of [...dbAnalyticsEvents, ...localLeadEvents]) {
    if (!row) continue;
    const evt = String(row.event_type ?? row.eventType ?? "").toLowerCase();
    if (!["whatsapp_lead", "chat_lead", "whatsapp_click"].includes(evt)) continue;

    const extra = parseExtraJson(row.extra_data ?? row.extraData);
    const name = String(extra.name || extra.visitor_name || extra.visitorName || "").trim();
    const phone = String(extra.phone || extra.visitor_phone || extra.visitorPhone || "").trim();
    if (!name && !phone) continue;

    const pageUrl = String(row.page_url ?? row.pageUrl ?? "").trim();
    const estId =
      row.establishment_id || extra.establishment_id
        ? Number(row.establishment_id || extra.establishment_id)
        : null;
    const lookupById = estId ? estById.get(estId) : undefined;
    const slug =
      String(extra.establishment_slug || "").trim() ||
      lookupById?.slug ||
      extractSlugFromUrl(pageUrl);
    const lookupBySlug = slug ? estBySlug.get(slug.toLowerCase()) : undefined;
    const estName =
      String(extra.establishment_name || "").trim() || lookupById?.name || lookupBySlug?.name || "";
    const ipCandidate = String(
      row.ip_address || row.ipAddress || row.ip_hash || row.ipHash || extra.ip_address || extra.ip || ""
    ).trim();
    const { iso, ms } = parseTimestampMs(extra.capturedAt || row.created_at || row.createdAt);

    candidates.push({
      id: `ae_${row.id ?? ms}`,
      sourceTable: "analytics_events",
      name,
      phone,
      establishmentId: estId,
      establishmentName: estName,
      establishmentSlug: slug,
      eventType: evt,
      rawSource: String(
        extra.origen_clic ||
          extra.origin_click ||
          extra.button_location ||
          extra.source ||
          (evt === "chat_lead" ? "chat_widget" : "")
      ).trim(),
      ipAddress: isRealIp(ipCandidate) ? ipCandidate : "",
      deviceType: normalizeDeviceType(row.device_type ?? row.deviceType ?? extra.device_type, row.browser),
      createdAt: iso,
      timestampMs: ms,
      pageUrl: pageUrl || String(extra.page_url || "").trim(),
      visitorType: String(extra.tipo_visitante || extra.tipo || extra.leadType || extra.lead_type || "").trim()
    });
  }

  // Normalizar cada candidato a CapturedLeadRecord
  const normalized: CapturedLeadRecord[] = candidates.map((c) => {
    const classification = classifyOriginAndChannel({
      rawSource: c.rawSource,
      eventType: c.eventType,
      pageUrl: c.pageUrl,
      establishmentName: c.establishmentName,
      establishmentSlug: c.establishmentSlug,
      visitorType: c.visitorType
    });

    const isB2B = classification.originCategory === "b2b_comercial";

    return {
      id: c.id,
      dbRowId: c.dbRowId ?? null,
      establishmentId: classification.isGeneralChat || isB2B ? null : c.establishmentId ?? null,
      name: c.name || "—",
      phone: c.phone || "—",
      establishmentName: classification.isGeneralChat
        ? "Chat General"
        : isB2B
        ? "Planes B2B / Empresas"
        : c.establishmentName || c.establishmentSlug || "Establecimiento",
      establishmentSlug: classification.isGeneralChat || isB2B ? "" : c.establishmentSlug,
      isGeneralChat: classification.isGeneralChat,
      channelLabel: classification.channelLabel,
      originCategory: classification.originCategory,
      originLabel: classification.originLabel,
      rawSource: c.rawSource,
      ipAddress: c.ipAddress || "No registrada",
      deviceType: c.deviceType,
      createdAt: c.createdAt,
      timestampMs: c.timestampMs,
      pageUrl: c.pageUrl,
      visitorType: c.visitorType || (isB2B ? "propietario" : ""),
      message: c.message || "",
      status: c.status || "nuevo",
      sourcesMerged: [c.sourceTable]
    };
  });

  // Ordenar por fecha descendente antes de consolidar para preservar siempre el registro más reciente arriba
  normalized.sort((a, b) => b.timestampMs - a.timestampMs);

  // Deduplicar y enriquecer campos combinando las 4 tablas
  const consolidated: CapturedLeadRecord[] = [];
  for (const item of normalized) {
    const existingIdx = consolidated.findIndex((existing) => isLeadDuplicate(existing, item));
    if (existingIdx >= 0) {
      consolidated[existingIdx] = mergeTwoLeads(consolidated[existingIdx], item);
    } else {
      consolidated.push(item);
    }
  }

  // Orden final garantizado por fecha descendente
  consolidated.sort((a, b) => b.timestampMs - a.timestampMs);
  return consolidated;
}

function normalizeSlugKey(slug?: string | null): string {
  return String(slug || "")
    .trim()
    .replace(/^\/+|\/+$/g, "")
    .toLowerCase();
}

function readStoredLeadStatuses(key: string): Record<string, "nuevo" | "en_gestion" | "reservado" | "descartado"> {
  if (typeof window === "undefined") return {};
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function persistOwnerLeadStatusOverride(
  establishmentId: number,
  establishmentSlug: string | undefined,
  leadId: string | number,
  status: "nuevo" | "en_gestion" | "reservado" | "descartado"
): void {
  if (typeof window === "undefined") return;
  const keys = [`hdv_owner_wa_lead_statuses_${establishmentId}`];
  const cleanSlug = normalizeSlugKey(establishmentSlug);
  if (cleanSlug) keys.push(`hdv_owner_wa_lead_statuses_slug_${cleanSlug}`);
  for (const key of keys) {
    try {
      const current = readStoredLeadStatuses(key);
      current[String(leadId)] = status;
      localStorage.setItem(key, JSON.stringify(current));
    } catch {
      // ignore
    }
  }
}

/**
 * Carga y consolida los leads de WhatsApp / Catálogo / Detalle / Chat estrictamente
 * filtrados a los establecimientos indicados (usado en /mis-negocios y CRM Leads WhatsApp,
 * incluyendo Modo Asistencia y establecimientos con ID sintético de Pre-Registro >= 900000).
 */
export async function fetchConsolidatedLeadsForEstablishments(
  targets: OwnerEstablishmentLeadTarget[]
): Promise<OwnerConsolidatedWhatsAppLead[]> {
  if (!Array.isArray(targets) || targets.length === 0) return [];

  const [allConsolidated, dbEstRes] = await Promise.all([
    fetchConsolidatedCapturedLeads(),
    supabase.from("establishments").select("id, slug, name")
  ]);

  const dbEstList = Array.isArray(dbEstRes.data) ? (dbEstRes.data as any[]) : [];

  // Enriquecer cada target con todos sus identificadores posibles (ID del dashboard, ID real en DB, slug y nombre normalizado)
  const enrichedTargets = targets.map((t) => {
    const targetSlug = normalizeSlugKey(t.slug);
    const targetNameNorm = normalizeText(t.name || "");
    const numericIds = new Set<number>();
    if (typeof t.id === "number" && Number.isFinite(t.id) && t.id > 0) {
      numericIds.add(Number(t.id));
    }

    for (const dbRow of dbEstList) {
      const dbId = Number(dbRow?.id || 0);
      const dbSlug = normalizeSlugKey(dbRow?.slug);
      const dbNameNorm = normalizeText(dbRow?.name || "");
      if (
        (targetSlug && dbSlug && dbSlug === targetSlug) ||
        (dbId > 0 && numericIds.has(dbId)) ||
        (targetNameNorm.length >= 4 && dbNameNorm && dbNameNorm === targetNameNorm)
      ) {
        if (dbId > 0) numericIds.add(dbId);
      }
    }

    return {
      target: t,
      numericIds,
      slug: targetSlug,
      nameNorm: targetNameNorm
    };
  });

  const matchTarget = (lead: {
    establishmentId?: number | null;
    establishmentSlug?: string;
    establishmentName?: string;
  }) => {
    const leadSlug = normalizeSlugKey(lead.establishmentSlug);
    const leadId = lead.establishmentId ? Number(lead.establishmentId) : null;
    const leadNameNorm = normalizeText(lead.establishmentName || "");

    // 1. Coincidencia exacta por slug (prioritaria para Pre-Registro / Catálogo / Ficha)
    if (leadSlug) {
      const bySlug = enrichedTargets.find((et) => et.slug && et.slug === leadSlug);
      if (bySlug) return bySlug;
    }

    // 2. Coincidencia exacta por establishment_id (real de DB o ID del target)
    if (leadId && Number.isFinite(leadId)) {
      const byId = enrichedTargets.find((et) => et.numericIds.has(leadId));
      if (byId) return byId;
    }

    // 3. Coincidencia exacta por nombre comercial normalizado (solo nombres específicos >= 4 caracteres)
    if (
      leadNameNorm.length >= 4 &&
      leadNameNorm !== "establecimiento" &&
      leadNameNorm !== "chat general" &&
      leadNameNorm !== "planes b2b / empresas"
    ) {
      const byName = enrichedTargets.find(
        (et) => et.nameNorm.length >= 4 && et.nameNorm === leadNameNorm
      );
      if (byName) return byName;
    }

    return null;
  };

  const results: OwnerConsolidatedWhatsAppLead[] = [];

  for (const lead of allConsolidated) {
    if (lead.isGeneralChat || lead.originCategory === "b2b_comercial") continue;
    const matched = matchTarget({
      establishmentId: lead.establishmentId,
      establishmentSlug: lead.establishmentSlug,
      establishmentName: lead.establishmentName
    });
    if (!matched) continue;

    const statusOverridesById = readStoredLeadStatuses(
      `hdv_owner_wa_lead_statuses_${matched.target.id}`
    );
    const statusOverridesBySlug = matched.slug
      ? readStoredLeadStatuses(`hdv_owner_wa_lead_statuses_slug_${matched.slug}`)
      : {};
    const effectiveId = lead.dbRowId ?? lead.id;
    const persistedStatus =
      statusOverridesById[String(effectiveId)] ||
      statusOverridesById[String(lead.id)] ||
      statusOverridesBySlug[String(effectiveId)] ||
      statusOverridesBySlug[String(lead.id)];

    results.push({
      id: effectiveId,
      dbRowId: lead.dbRowId ?? null,
      establishment_id: matched.target.id,
      establishment_slug: matched.slug || lead.establishmentSlug || "",
      establishment_name: matched.target.name || lead.establishmentName || "Establecimiento",
      visitor_name: lead.name && lead.name !== "—" ? lead.name : "Cliente Interesado",
      visitor_phone: lead.phone && lead.phone !== "—" ? lead.phone : "",
      message: lead.message || "",
      source_page: lead.pageUrl || lead.originLabel || "",
      origin_category: lead.originCategory,
      origin_label: lead.originLabel || "Catálogo",
      status: persistedStatus || lead.status || "nuevo",
      created_at: lead.createdAt,
      ip_address: lead.ipAddress,
      device_type: lead.deviceType,
      sources_merged: lead.sourcesMerged
    });
  }

  // Fusionar leads locales manuales / fallback guardados en localStorage para cada target
  for (const et of enrichedTargets) {
    const localKeys = Array.from(
      new Set([
        `hdv_owner_wa_leads_${et.target.id}`,
        ...Array.from(et.numericIds).map((id) => `hdv_owner_wa_leads_${id}`)
      ])
    );

    for (const localKey of localKeys) {
      const localList = readLocalArray(localKey).filter(
        (l: any) => l && !String(l.id || "").startsWith("demo-")
      );
      for (const loc of localList) {
        const locName = String(loc.visitor_name || "").trim();
        const locPhone = String(loc.visitor_phone || "").trim();
        if (!locName && !locPhone) continue;
        const locTs = parseTimestampMs(loc.created_at).ms;
        const alreadyExists = results.some((existing) => {
          if (String(existing.id) === String(loc.id)) return true;
          if (existing.establishment_id !== et.target.id) return false;
          const existingTs = parseTimestampMs(existing.created_at).ms;
          return (
            Math.abs(existingTs - locTs) <= 90_000 &&
            (phonesMatch(existing.visitor_phone, locPhone) ||
              (normalizeText(existing.visitor_name) === normalizeText(locName) && locName.length > 0))
          );
        });
        if (!alreadyExists) {
          const isManual =
            String(loc.id || "").startsWith("manual-") ||
            String(loc.source_page || "").toLowerCase().includes("manual");
          results.push({
            id: loc.id,
            dbRowId: typeof loc.id === "number" ? loc.id : null,
            establishment_id: et.target.id,
            establishment_slug: et.slug || String(loc.establishment_slug || ""),
            establishment_name: et.target.name || loc.establishment_name || "Establecimiento",
            visitor_name: locName || "Cliente Interesado",
            visitor_phone: locPhone,
            message: String(loc.message || ""),
            source_page: String(loc.source_page || ""),
            origin_category: isManual ? "detalle_ficha" : "catalogo",
            origin_label: isManual ? "Registro Manual" : String(loc.origin_label || "Catálogo"),
            status: normalizeLeadStatus(loc.status),
            created_at: parseTimestampMs(loc.created_at).iso,
            sources_merged: ["local_owner_crm"]
          });
        }
      }
    }
  }

  results.sort((a, b) => parseTimestampMs(b.created_at).ms - parseTimestampMs(a.created_at).ms);
  return results;
}

function escapeCsvCell(value: string): string {
  const str = String(value ?? "");
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportCapturedLeadsToCsv(leads: CapturedLeadRecord[]): void {
  const headers = [
    "Fecha y Hora",
    "Nombre",
    "Teléfono",
    "Establecimiento / Canal",
    "Slug",
    "Origen del Clic",
    "IP",
    "Dispositivo",
    "Tipo Visitante",
    "URL"
  ];

  const rows = leads.map((l) => {
    const dt = new Date(l.createdAt);
    const formattedDate = `${dt.toLocaleDateString("es-VE")} ${dt.toLocaleTimeString("es-VE", {
      hour12: false
    })}`;
    const deviceLabel =
      l.deviceType === "mobile"
        ? "Móvil"
        : l.deviceType === "desktop"
        ? "Escritorio"
        : "Desconocido";

    return [
      formattedDate,
      l.name,
      l.phone,
      l.establishmentName,
      l.establishmentSlug || "",
      l.originLabel,
      l.ipAddress,
      deviceLabel,
      l.visitorType || "turista",
      l.pageUrl || ""
    ].map(escapeCsvCell);
  });

  const csvBody = [headers.map(escapeCsvCell).join(","), ...rows.map((r) => r.join(","))].join("\r\n");
  const blob = new Blob(["\uFEFF" + csvBody], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const datePart = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `leads-capturados-hdv-${datePart}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
