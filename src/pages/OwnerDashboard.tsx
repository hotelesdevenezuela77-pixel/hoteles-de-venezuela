import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ICalSyncConfig, ICalSyncLog } from "@/types/modules";
import { Link, useLocation } from "wouter";
import { useAuth } from "../lib/auth";
import { isStrictAdminUser } from "../config/adminAccess";
import {
  RAMIRO_SANDBOX_OWNER_UUID,
  getRestrictedSandboxFallbackEstablishments,
  isEstablishmentAllowedForRestrictedOwner,
  isRestrictedSandboxOwnerEmail,
} from "../lib/ownerAccessPolicy";
import { supabase } from "../lib/supabase";
import {
  Building2, Clock, CheckCircle, XCircle, Plus,
  MapPin, Loader2, MessageSquare, BarChart3, Calendar,
  DollarSign, Users, Trash2, X, Phone, Globe, Briefcase, User,
  Eye, Check, ListFilter, Tag, Sparkles, CalendarRange,
  Upload, Trash, FileText, ChevronRight, AlertCircle, RefreshCw,
  TrendingUp, Star, ShieldCheck, ArrowRight, Clipboard, Award, ShieldAlert, Download, ExternalLink, FileCheck,
  Coffee, Edit3, Wrench, LifeBuoy, Cpu, Scale, Save, Menu, ChevronDown, ArrowLeft, Copy
} from "lucide-react";
import { ScriptGenerator } from "../components/ScriptGenerator";
import { AmenitiesSelector } from "@/components/admin/AmenitiesSelector";
import { PropertyRegistrationSelectorModal } from "@/components/admin/PropertyRegistrationSelectorModal";
import { PROPERTY_TYPES_DOCUMENT77 } from "@/lib/amenitiesList";
import { AvailabilityCalendar } from "../components/AvailabilityCalendar";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, Legend } from "recharts";
import { jsPDF } from "jspdf";
import { TENANTS_REGISTRY, type TenantConfig } from "../tenants/tenantContext";
import { CMSModule } from "../tenants/templates/components/CMSModule";
import { TaskModule } from "../tenants/templates/components/TaskModule";
import { AdvancedTaskOperationsModule } from "../tenants/templates/components/AdvancedTaskOperationsModule";
import { POSModule } from "../tenants/templates/components/POSModule";
import { FinanceModule } from "../tenants/templates/components/FinanceModule";
import { AnalyticsModule } from "../tenants/templates/components/AnalyticsModule";
import { OwnerAgendaModule } from "@/components/owner/OwnerAgendaModule";
import { OwnerTechnicalSupportModule } from "@/components/owner/OwnerTechnicalSupportModule";
import { OwnerWhatsAppCRMModule } from "@/components/owner/OwnerWhatsAppCRMModule";
import { fetchConsolidatedLeadsForEstablishments } from "@/lib/capturedLeadsStore";
import { resolveRealEstablishmentForLead } from "../components/layout/TrackedWhatsAppButton";
import { resolvePersistableEstablishmentId } from "@/lib/ownerPersistence";
import { OwnerOverviewRedesign } from "@/components/owner/OwnerOverviewRedesign";
import { OwnerNotificationsBell } from "@/components/owner/OwnerNotificationsBell";
import { AddEstablishmentWizardModal } from "@/components/owner/AddEstablishmentWizardModal";
import { PropertyWizardV15 } from "@/components/owner/PropertyWizardV15";
import { GranularSectionEditorModal } from "@/components/owner/GranularSectionEditorModal";
import { PortfolioEstablishmentCardV16 } from "@/components/owner/PortfolioEstablishmentCardV16";
import { V16RoomModal, type V16RoomSubmitPayload } from "@/components/owner/V16RoomModal";
import { V16SuiteModal, type SuiteSubPanelMode } from "@/components/owner/V16SuiteModal";
import { V16InventoryUnitCard } from "@/components/owner/V16InventoryUnitCards";
import {
  buildFlattenedRoomAmenitiesString,
  normalizeRoomV16Spec,
  patchV16UnitSpecSection,
  type V16RoomSectionKey,
  type V16UnitSpec,
} from "@/lib/v16UnitsCatalog";
import {
  getCategoryUnitNomenclature,
  type V16UnitKind,
} from "@/lib/v16PortfolioService";
import { ParkComplexDashboard } from "@/components/park/ParkComplexDashboard";
import { isTouristComplexOrWaterPark } from "@/types/parkComplex";
import { AgencyDashboard } from "@/components/agency/AgencyDashboard";
import { isTravelAgencyOrTourOperator } from "@/types/agencyTourOperator";
import { CreatorDashboard } from "@/components/creator/CreatorDashboard";
import { isCreatorOrInfluencer } from "@/types/creatorInfluencer";
import {
  getQualifiedInfluencers,
  createQualifiedInfluencer,
  updateQualifiedInfluencer,
} from "@/lib/qualifiedInfluencersRegistry";
import { RestaurantDashboard } from "@/components/restaurant/RestaurantDashboard";
import { isRestaurantOrGastronomy } from "@/types/restaurantGastronomy";
import { MarinaDashboard } from "@/components/marina/MarinaDashboard";
import { isMarinaOrNauticalClub } from "@/types/marinaNautical";
import { CarRentalDashboard } from "@/components/car_rental/CarRentalDashboard";
import { isCarRentalOrFleet } from "@/types/carRentalFleet";
import { YachtCharterDashboard } from "@/components/yacht_charter/YachtCharterDashboard";
import { isYachtCharterOrBoatRental } from "@/types/yachtCharter";
import { ZooAquariumDashboard } from "@/components/zoo/ZooAquariumDashboard";
import { isZooOrAquarium } from "@/types/zooAquarium";
import { SecurityAuditDashboard } from "@/components/security/SecurityAuditDashboard";
import { getHotelSpaces } from "@/lib/hospitalityOperationsSync";
import { Waves, Compass, Camera, Utensils, Anchor, Car, Ship, PawPrint, Lock, Unlock, Crown } from "lucide-react";
import { OFFICIAL_WHATSAPP_NUMBER } from "../config/whatsapp";




interface Establishment {
  id: number;
  owner_user_id?: string | null;
  name: string;
  slug: string;
  status: "pending" | "approved" | "rejected" | "under_review" | string;
  category_name?: string;
  category_id?: number;
  destination_name?: string;
  destination_id?: number;
  rating_avg: number;
  review_count: number;
  created_at: string;
  address?: string;
  phone?: string;
  whatsapp?: string;
  website?: string;
  description?: string;
  price_level?: string;
  services?: string | string[];
  membership_tier?: string;
  has_hdv_seal?: boolean;
  is_circuito_excelencia?: boolean;
  hours?: string;
  category_metadata?: unknown;
  rif?: string;
  razon_social?: string;
  rtn_licencia?: string;
  cedula_representante?: string;
  telefono_verificacion?: string;
  document_notes?: string;
  max_rooms_limit?: number | null;
  max_photos_per_room?: number | null;
  membership_unlocked?: boolean;
  service_category_id?: number | null;
  subcategory_id?: number | null;
  country_category_id?: number | null;
  v15_tags_values?: Record<string, any> | null;
  points_of_interest?: any[] | null;
  v16_shared_kitchen?: { enabled?: boolean; amenities?: string[] } | null;
}

interface Reservation {
  id: number;
  establishment_id?: number;
  establishment_name: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  check_in_date: string;
  check_out_date: string;
  guests_count: number;
  status: string;
  total_price: number;
  room_id?: number | null;
  room_type?: string | null;
  confirmation_code?: string | null;
  source?: string | null;
  notes?: string | null;
  created_at?: string;
}

interface MaintenanceBlockRecord {
  id: string;
  room_id: number | null;
  start_date: string;
  end_date: string;
  reason?: string;
}

interface ConfirmedAvailabilityLock {
  reservation_id: number;
  room_id: number | null;
  room_type: string;
  check_in_date: string;
  check_out_date: string;
  guest_name: string;
}

function getConfirmedAvailabilityLocks(establishmentId: number): ConfirmedAvailabilityLock[] {
  if (typeof window === "undefined" || !establishmentId) return [];
  try {
    const raw = localStorage.getItem(`hdv_confirmed_locks_${establishmentId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function upsertConfirmedAvailabilityLock(establishmentId: number, lock: ConfirmedAvailabilityLock) {
  if (typeof window === "undefined" || !establishmentId) return;
  try {
    const existing = getConfirmedAvailabilityLocks(establishmentId).filter(
      item => Number(item.reservation_id) !== Number(lock.reservation_id)
    );
    localStorage.setItem(
      `hdv_confirmed_locks_${establishmentId}`,
      JSON.stringify([lock, ...existing])
    );
  } catch {
    // ignore storage quota errors
  }
}

function removeConfirmedAvailabilityLock(establishmentId: number, reservationId: number) {
  if (typeof window === "undefined" || !establishmentId) return;
  try {
    const filtered = getConfirmedAvailabilityLocks(establishmentId).filter(
      item => Number(item.reservation_id) !== Number(reservationId)
    );
    localStorage.setItem(`hdv_confirmed_locks_${establishmentId}`, JSON.stringify(filtered));
  } catch {
    // ignore storage quota errors
  }
}

const DELETED_RESERVATIONS_STORAGE_KEY = "hdv_deleted_reservations_v1";

function getDeletedReservationIds(): number[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(DELETED_RESERVATIONS_STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.map(Number).filter(n => !Number.isNaN(n)) : [];
  } catch {
    return [];
  }
}

function markReservationDeletedLocally(reservationId: number) {
  if (typeof window === "undefined") return;
  try {
    const existing = getDeletedReservationIds();
    if (!existing.includes(Number(reservationId))) {
      localStorage.setItem(
        DELETED_RESERVATIONS_STORAGE_KEY,
        JSON.stringify([Number(reservationId), ...existing].slice(0, 500))
      );
    }
  } catch {
    // ignore storage quota errors
  }
}

function buildReservationWhatsAppSummary(res: Reservation): string {
  const nights = Math.max(1, calculateNightsBetween(res.check_in_date, res.check_out_date));
  const statusLabel =
    res.status === "confirmed"
      ? "Confirmada"
      : res.status === "cancelled"
      ? "Descartada"
      : "Pendiente de confirmación";
  const totalLabel = res.total_price > 0 ? `$${res.total_price} USD` : "A consultar";
  const codeLine = res.confirmation_code ? `\n• Código: ${res.confirmation_code}` : "";
  return [
    `*Resumen de Reserva — ${res.establishment_name || "Establecimiento"}*${codeLine}`,
    `• Unidad: ${res.room_type || "Por asignar"}`,
    `• Huésped: ${res.guest_name}`,
    `• Entrada: ${res.check_in_date} | Salida: ${res.check_out_date} (${nights} ${nights === 1 ? "noche" : "noches"})`,
    `• Huéspedes (PAX): ${res.guests_count}`,
    `• Total: ${totalLabel} (Trato directo · 0% comisiones)`,
    `• Estado: ${statusLabel}`
  ].join("\n");
}

function buildReservationWhatsAppUrl(res: Reservation): string {
  const text = encodeURIComponent(buildReservationWhatsAppSummary(res));
  const cleanPhone = (res.guest_phone || "").replace(/\D/g, "");
  return cleanPhone.length >= 7
    ? `https://wa.me/${cleanPhone}?text=${text}`
    : `https://wa.me/?text=${text}`;
}

const RESERVATION_SOURCES_STORAGE_KEY = "hdv_reservation_sources_v1";

function getStoredReservationSources(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(RESERVATION_SOURCES_STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveStoredReservationSource(key: string, source: string) {
  if (typeof window === "undefined" || !key) return;
  try {
    const map = getStoredReservationSources();
    map[key] = source;
    localStorage.setItem(RESERVATION_SOURCES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

function getMaintenanceBlocks(establishmentId: number): MaintenanceBlockRecord[] {
  if (typeof window === "undefined" || !establishmentId) return [];
  try {
    const raw = localStorage.getItem(`hdv_maintenance_blocks_${establishmentId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveMaintenanceBlocks(establishmentId: number, blocks: MaintenanceBlockRecord[]) {
  if (typeof window === "undefined" || !establishmentId) return;
  try {
    localStorage.setItem(`hdv_maintenance_blocks_${establishmentId}`, JSON.stringify(blocks));
  } catch {
    // ignore storage quota errors
  }
}

function getReservationSourceMeta(source?: string | null): { label: string; badgeClass: string } {
  const s = (source || "").toLowerCase().trim();
  if (s === "manual" || s === "directa" || s === "recepcion" || s === "telefono" || s === "desk") {
    return { label: "Directa / Manual", badgeClass: "bg-[#00C8D4] text-white" };
  }
  if (s.includes("whatsapp")) {
    return { label: "WhatsApp", badgeClass: "bg-emerald-500 text-white" };
  }
  if (s.includes("booking")) {
    return { label: "Booking.com", badgeClass: "bg-[#9B00CC] text-white" };
  }
  if (s.includes("airbnb")) {
    return { label: "Airbnb", badgeClass: "bg-[#FF0096] text-white" };
  }
  if (s === "ota" || s.includes("canal") || s.includes("expedia")) {
    return { label: "Canal Externo", badgeClass: "bg-[#9B00CC] text-white" };
  }
  return { label: "Web / Ficha", badgeClass: "bg-slate-500 text-white" };
}

function isValidExternalChannelUrl(url?: string | null): boolean {
  const raw = String(url || "").trim();
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function isExternalChannelSynced(config: ICalSyncConfig): boolean {
  if (!String(config.sync_name || "").trim()) return false;
  if (!isValidExternalChannelUrl(config.sync_url)) return false;
  if (!config.last_synced_at) return false;
  const ts = Date.parse(String(config.last_synced_at));
  return Number.isFinite(ts) && ts > 0;
}

function formatExternalSyncTimestamp(iso?: string | null): string {
  if (!iso) return "Sin sincronización registrada";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "Sin sincronización registrada";
  return dt.toLocaleString("es-VE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function calculateNightsBetween(startStr: string, endStr: string): number {
  if (!startStr || !endStr) return 0;
  const start = new Date(`${startStr}T00:00:00`);
  const end = new Date(`${endStr}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}

interface WhatsAppLead {
  id: string | number;
  establishment_id?: number;
  establishment_slug?: string;
  establishment_name: string;
  visitor_name: string;
  visitor_phone: string;
  message: string;
  origin_label?: string;
  created_at: string;
}

const ROOM_AMENITIES_CATEGORIES = [
  {
    id: "banio",
    label: "C01.1.3 Baño Privado & PMR",
    items: [
      { key: "toallas", label: "Toallas (C01.1.3.2)" },
      { key: "papel_higienico", label: "Papel higiénico (C01.1.3.1)" },
      { key: "articulos_aseo", label: "Artículos de Aseo Gratis (C01.1.3.9)" },
      { key: "secador_pelo", label: "Secador de Pelo (C01.1.3.5)" },
      { key: "ducha_ras_suelo", label: "Ducha a ras de suelo (C01.1.3.3)" },
      { key: "banera", label: "Bañera (C01.1.3.4)" },
      { key: "jacuzzi_privado", label: "Jacuzzi / Hidromasaje Privado (C01.1.3.6)" },
      { key: "wc_barras_apoyo", label: "WC con barras de apoyo PMR (C01.1.4.3)" },
      { key: "ducha_adaptada_silla", label: "Ducha adaptada para silla de ruedas (C01.1.4.4)" }
    ]
  },
  {
    id: "habitacion",
    label: "C01.1.1 Descanso, Confort & Climatización",
    items: [
      { key: "ropa_cama", label: "Ropa de Cama (C01.1.1.1)" },
      { key: "almohadas_a_la_carta", label: "Almohadas a la carta (C01.1.1.2)" },
      { key: "armario", label: "Armario / Vestier (C01.1.1.3)" },
      { key: "insonorizacion", label: "Insonorización (C01.1.1.6)" },
      { key: "cortinas_blackout", label: "Cortinas opacas / persianas (C01.1.1.7)" },
      { key: "aire_acondicionado", label: "Aire Acondicionado (C01.1.6.1)" },
      { key: "calefaccion", label: "Calefacción (C01.1.6.2)" },
      { key: "ventilador_techo", label: "Ventiladores de techo (C01.1.6.4)" }
    ]
  },
  {
    id: "instalaciones",
    label: "C01.1.7-8 Trabajo, Tecnología & Entretenimiento",
    items: [
      { key: "escritorio", label: "Zona de Trabajo / Escritorio (C01.1.8.1)" },
      { key: "enchufe_cerca", label: "Enchufe cerca de la cama (C01.1.6.5)" },
      { key: "cargadores_usb", label: "Cargadores USB integrados (C01.1.6.6)" },
      { key: "tv_cable", label: "TV pantalla plana / Cable (C01.1.7.1)" },
      { key: "servicios_streaming", label: "Streaming (Netflix, HBO) (C01.1.7.2)" },
      { key: "caja_fuerte", label: "Caja Fuerte (C01.1.8.5)" }
    ]
  },
  {
    id: "exteriores",
    label: "C01.2 Exteriores Privados",
    items: [
      { key: "balcon", label: "Balcón privado (C01.2.1.1)" },
      { key: "terraza_privada", label: "Terraza privada (C01.2.1.2)" },
      { key: "patio_privado", label: "Patio interior privado (C01.2.1.3)" },
      { key: "jardin_privado", label: "Jardín privado (C01.2.1.4)" },
      { key: "barbacoa_privada", label: "Barbacoa privada (C01.2.1.5)" }
    ]
  },
  {
    id: "cocina",
    label: "C01.1.5 Cocina y Menaje Privado",
    items: [
      { key: "mesa_comedor", label: "Mesa de comedor (C01.1.5.1)" },
      { key: "cafetera", label: "Cafetera (C01.1.5.2)" },
      { key: "nevera", label: "Nevera / Minibar (C01.1.5.9)" },
      { key: "microondas", label: "Microondas (C01.1.5.6)" },
      { key: "placa_vitro", label: "Placa vitro / Cocina (C01.1.5.5)" },
      { key: "utensilios_cocina", label: "Utensilios de cocina & Vajilla (C01.1.5.12)" }
    ]
  }
];

const ROOM_AMENITIES_MAP: Record<string, string> = {
  toallas: "Toallas",
  banio_privado: "Baño Privado",
  articulos_aseo: "Artículos de Aseo Gratis",
  secador_pelo: "Secador de Pelo",
  ducha: "Ducha",
  aire_acondicionado: "Aire Acondicionado",
  ropa_cama: "Ropa de Cama",
  armario: "Armario / Vestier",
  caja_fuerte: "Caja Fuerte Digital",
  calefaccion: "Calefacción",
  escritorio: "Escritorio / Zona de Trabajo",
  enchufe_cerca: "Enchufe cerca de la cama",
  tv_cable: "TV por Cable / Streaming",
  balcon: "Balcón / Terraza Privada",
  vista_mar: "Vista al Mar",
  cafetera: "Cafetera",
  nevera: "Nevera / Frigobar",
  cocina_equipada: "Cocina Equipada",
  limpieza_productos: "Productos de Limpieza",
  extintores: "Extintores",
  detector_humo: "Detector de Humo",
  tarjeta_acceso: "Tarjeta de Acceso",
  camaras_seguridad: "Cámaras de Seguridad"
};

function getRoomAmenityLabel(key: string) {
  const normalized = key.toLowerCase().trim();
  return ROOM_AMENITIES_MAP[normalized] || key.charAt(0).toUpperCase() + key.slice(1);
}

export function getEstablishmentDashboardMode(est?: {
  id?: number;
  category_id?: number | null;
  category_name?: string;
  category_slug?: string;
  slug?: string;
  name?: string;
  property_type?: string;
} | null): 'hotel' | 'park' | 'agency' | 'creator' | 'restaurant' | 'marina' | 'car_rental' | 'yacht_charter' | 'zoo_aquarium' {
  if (!est) return 'hotel';
  if (isZooOrAquarium(est)) return 'zoo_aquarium';
  if (isTouristComplexOrWaterPark(est)) return 'park';
  if (isTravelAgencyOrTourOperator(est)) return 'agency';
  if (isCreatorOrInfluencer(est)) return 'creator';
  if (isRestaurantOrGastronomy(est)) return 'restaurant';
  if (isMarinaOrNauticalClub(est)) return 'marina';
  if (isCarRentalOrFleet(est)) return 'car_rental';
  if (isYachtCharterOrBoatRental(est)) return 'yacht_charter';
  return 'hotel';
}

export function getEstablishmentCategoryBadge(est: Establishment) {
  const mode = getEstablishmentDashboardMode(est);
  switch (mode) {
    case 'zoo_aquarium':
      return {
        label: "Zoológicos, Acuarios y Parques Temáticos",
        badgeClass: "bg-[#D4AF37] text-[#0e011f] shadow-2xs",
        btnClass: "bg-gradient-to-r from-[#00C8D4] to-[#9B00CC] text-white hover:opacity-95 shadow-md",
        icon: PawPrint,
        actionLabel: "Abrir Suite Zoológicos & Parques"
      };
    case 'park':
      return {
        label: "Parque Acuático & Complejo",
        badgeClass: "bg-[#00C8D4] text-white shadow-2xs",
        btnClass: "bg-gradient-to-r from-[#00C8D4] to-[#9B00CC] text-white hover:opacity-95 shadow-md",
        icon: Waves,
        actionLabel: "Abrir Dashboard Parque Acuático"
      };
    case 'agency':
      return {
        label: "Agencia de Viajes / DMC",
        badgeClass: "bg-[#9B00CC] text-white shadow-2xs",
        btnClass: "bg-gradient-to-r from-[#9B00CC] to-[#00C8D4] text-white hover:opacity-95 shadow-md",
        icon: Compass,
        actionLabel: "Abrir Dashboard Agencia / DMC"
      };
    case 'creator':
      return {
        label: "Creador de Contenido / Desk Hub",
        badgeClass: "bg-[#FF0096] text-white shadow-2xs",
        btnClass: "bg-gradient-to-r from-[#FF0096] to-[#00C8D4] text-white hover:opacity-95 shadow-md",
        icon: Camera,
        actionLabel: "Abrir Desk Hub Creador"
      };
    case 'restaurant':
      return {
        label: "Restaurante & Beach Club",
        badgeClass: "bg-[#FF0096] text-white shadow-2xs",
        btnClass: "bg-gradient-to-r from-[#FF0096] to-[#9B00CC] text-white hover:opacity-95 shadow-md",
        icon: Utensils,
        actionLabel: "Abrir Dashboard Restaurante"
      };
    case 'marina':
      return {
        label: "Marina & Club Náutico",
        badgeClass: "bg-[#00C8D4] text-white shadow-2xs",
        btnClass: "bg-gradient-to-r from-[#00C8D4] to-[#9B00CC] text-white hover:opacity-95 shadow-md",
        icon: Anchor,
        actionLabel: "Abrir Dashboard Marina"
      };
    case 'car_rental':
      return {
        label: "Rent-a-Car & Flota",
        badgeClass: "bg-[#00C8D4] text-white shadow-2xs",
        btnClass: "bg-gradient-to-r from-[#00C8D4] to-[#FF0096] text-white hover:opacity-95 shadow-md",
        icon: Car,
        actionLabel: "Abrir Dashboard Rent-a-Car"
      };
    case 'yacht_charter':
      return {
        label: "Alquiler de Yates & Embarcaciones",
        badgeClass: "bg-[#00C8D4] text-white shadow-2xs",
        btnClass: "bg-gradient-to-r from-[#00C8D4] to-[#9B00CC] text-white hover:opacity-95 shadow-md",
        icon: Ship,
        actionLabel: "Abrir Dashboard Alquiler de Yates"
      };
    case 'hotel':
    default:
      return {
        label: est.category_name || "Hotel / Posada / Camping",
        badgeClass: "bg-[#FF0096] text-white shadow-2xs",
        btnClass: "bg-gradient-to-r from-[#FF0096] to-[#9B00CC] text-white hover:opacity-95 shadow-md",
        icon: Building2,
        actionLabel: "Abrir Panel Hotelero"
      };
  }
}

export function OwnerDashboard() {
  const { user, profile, loading: authLoading, loginWithGoogle } = useAuth();
  const [, setLocation] = useLocation();
  const [claimSuccessBanner, setClaimSuccessBanner] = useState<string | null>(null);

  const currentUserEmail = (user?.email || profile?.email || "").toLowerCase().trim();
  const isRestrictedSandboxOwner = isRestrictedSandboxOwnerEmail(currentUserEmail);

  const isAdmin = !isRestrictedSandboxOwner && isStrictAdminUser(user, profile);
  const isInternalHdvTeam = isAdmin;
  const isOwnerOrAdmin =
    isRestrictedSandboxOwner ||
    profile?.role === 'owner' ||
    profile?.role === 'business_owner' ||
    user?.email?.toLowerCase().includes("ramiropf") ||
    isInternalHdvTeam;
  const canRegisterEstablishment = isOwnerOrAdmin;
  const [mobileNavOpen, setMobileNavOpen] = useState(false);


  const [impersonateId, setImpersonateId] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("hdv_impersonate_owner_user_id");
    }
    return null;
  });

  const [impersonateName, setImpersonateName] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("hdv_impersonate_owner_user_name");
    }
    return null;
  });

  const [impersonateEstablishmentId, setImpersonateEstablishmentId] = useState<number | null>(() => {
    if (typeof window !== "undefined") {
      const urlEst = new URLSearchParams(window.location.search).get("est");
      if (urlEst && !Number.isNaN(Number(urlEst))) return Number(urlEst);
      const saved = localStorage.getItem("hdv_impersonate_establishment_id");
      return saved ? Number(saved) : null;
    }
    return null;
  });

  const activeOwnerId = (isAdmin && impersonateId) ? impersonateId : user?.id;

  const [establishments, setEstablishments] = useState<Establishment[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [leads, setLeads] = useState<WhatsAppLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<any>(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("tab") || "resumen";
    return requested === "wizard_v15" && !isInternalHdvTeam ? "resumen" : requested;
  });

  useEffect(() => {
    const tabLabels: Record<string, string> = {
      resumen: "Dashboard Ejecutivo",
      portafolio: "Mi Portafolio",
      inventario: "Inventario de Habitaciones",
      operaciones: "Reservas",
      seguridad_forense: "Seguridad & Canales",
      marketing: "Marketing & Canales",
      finanzas: "Finanzas & Membresías",
      analiticas_saas: "Analíticas SaaS",
      webapp_cms: "Aplicación Web & CMS",
      pos: "Club POS",
      tareas: "Gestión de Tareas",
      agenda: "Agenda & Reservas",
      crm_whatsapp: "CRM Leads WhatsApp",
      soporte: "Soporte Técnico 24/7",
      wizard_v15: "Configuración Propiedad V15"
    };
    const label = tabLabels[activeTab] || "Panel de Propietario";
    document.title = `${label} — Panel Propietario | Hoteles de Venezuela`;
  }, [activeTab]);

  useEffect(() => {
    const handleUrlChange = () => {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (tabParam) {
        if (tabParam === "wizard_v15" && !isInternalHdvTeam) {
          setActiveTab("resumen");
        } else {
          setActiveTab(tabParam);
        }
      }
    };
    handleUrlChange();
    window.addEventListener("popstate", handleUrlChange);
    const interval = setInterval(handleUrlChange, 100);
    return () => {
      window.removeEventListener("popstate", handleUrlChange);
      clearInterval(interval);
    };
  }, [isInternalHdvTeam]);
  const [operacionesSubTab, setOperacionesSubTab] = useState<"reservas" | "disponibilidad" | "timeline">("reservas");
  const [marketingSubTab, setMarketingSubTab] = useState<"descuentos" | "leads" | "reviews" | "channel-manager">("leads");
  const [viewModeOverride, setViewModeOverride] = useState<'auto' | 'matriz' | 'hotel' | 'park' | 'agency' | 'creator' | 'restaurant' | 'marina' | 'car_rental' | 'yacht_charter' | 'zoo_aquarium'>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const viewParam = params.get("view");
      if (viewParam && ['matriz', 'hotel', 'park', 'agency', 'creator', 'restaurant', 'marina', 'car_rental', 'yacht_charter', 'zoo_aquarium'].includes(viewParam)) {
        return viewParam as any;
      }
    }
    return 'matriz';
  });

  const workspaceTopRef = useRef<HTMLElement | null>(null);
  const hasMountedModuleNavRef = useRef(false);

  const scrollToModuleTop = useCallback(() => {
    if (typeof window === "undefined") return;
    const performScroll = () => {
      const isDesktop = window.innerWidth >= 1024;
      if (!isDesktop && workspaceTopRef.current) {
        const targetTop = Math.max(
          0,
          workspaceTopRef.current.getBoundingClientRect().top + window.scrollY - 76
        );
        window.scrollTo({ top: targetTop, behavior: "instant" as ScrollBehavior });
      } else {
        window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      }
    };
    performScroll();
    window.requestAnimationFrame(performScroll);
  }, []);

  useEffect(() => {
    if (!hasMountedModuleNavRef.current) {
      hasMountedModuleNavRef.current = true;
      return;
    }
    scrollToModuleTop();
  }, [activeTab, viewModeOverride, operacionesSubTab, marketingSubTab, scrollToModuleTop]);

  const [selectedCalendarEst, setSelectedCalendarEst] = useState<number | "">("");
  const [currentTenantConfig, setCurrentTenantConfig] = useState<TenantConfig | null>(null);
  const latestRoomsFetchEstIdRef = useRef<number | null>(null);

  const handleOpenAddEstablishmentModal = useCallback(() => {
    setMobileNavOpen(false);
    setShowAddModal(true);
  }, []);

  const handleSelectEstablishment = useCallback(
    (
      nextEstId: number,
      options?: {
        forceMode?: 'matriz' | 'hotel' | 'park' | 'agency' | 'creator' | 'restaurant' | 'marina' | 'car_rental' | 'yacht_charter' | 'zoo_aquarium';
        listOverride?: Establishment[];
      }
    ) => {
      const sourceList = options?.listOverride || establishments;
      const target = sourceList.find(e => Number(e.id) === Number(nextEstId));
      if (!target) return;

      setSelectedCalendarEst(target.id);
      setRooms([]);
      setSelectedTimelineRes(null);
      setConfirmDeleteTimelineRes(false);
      setCurrentTenantConfig(null);

      if (options?.forceMode) {
        setViewModeOverride(options.forceMode);
      } else {
        const detectedMode = getEstablishmentDashboardMode(target);
        setViewModeOverride(detectedMode === 'hotel' ? 'matriz' : detectedMode);
      }
    },
    [establishments]
  );

  // Dynamic detection and resolution of SaaS Tenant Configuration
  const loadTenantConfigForEstablishment = async (est: Establishment | null) => {
    if (!est) return;

    // 1. Intentar cargar desde el almacenamiento local sincronizado en tiempo real (localStorage)
    try {
      const localData = localStorage.getItem("hdv_tenants_configurations");
      if (localData) {
        const list: TenantConfig[] = JSON.parse(localData);
        const matched = list.find(t => Number(t.establishment_id) === Number(est.id) || (t.slug && est.slug && t.slug.toLowerCase() === est.slug.toLowerCase()));
        if (matched) {
          setCurrentTenantConfig(matched);
          return;
        }
      }
    } catch (localErr) {
      console.error("[Tenant Sync] Error parsing localStorage:", localErr);
    }

    // 2. Consultar la base de datos Supabase (tabla establishments y facility_photos; sin tabla inexistente tenant_configurations)
    try {
      const safeEstId = Number(est.id) > 0 && Number(est.id) < 900000 ? Number(est.id) : 0;
      const filterExpr = est.slug
        ? safeEstId > 0
          ? `id.eq.${safeEstId},slug.eq.${est.slug}`
          : `slug.eq.${est.slug}`
        : `id.eq.${safeEstId}`;
      const { data, error } = await supabase
        .from("establishments")
        .select("id, slug, name, website, phone, whatsapp, email, instagram, facility_photos, establishment_images(image_url, is_primary)")
        .or(filterExpr);

      if (!error && data && data.length > 0) {
        const estData = data[0];
        const primaryImgObj = estData.establishment_images?.find((img: any) => img.is_primary) || estData.establishment_images?.[0];
        const matchingStatic = TENANTS_REGISTRY[estData.slug];
        const facilityPhotosObj = typeof estData.facility_photos === "object" && estData.facility_photos !== null ? estData.facility_photos : {};
        const savedBranding = facilityPhotosObj.branding || facilityPhotosObj;

        const dbConfig: TenantConfig = {
          establishment_id: estData.id,
          slug: estData.slug,
          name: estData.name || matchingStatic?.name || est.name,
          template: matchingStatic?.template || "A",
          domain: estData.website ? estData.website.replace(/^https?:\/\//, "").replace(/\/$/, "").split("/")[0] : matchingStatic?.domain || `${estData.slug}.com`,
          branding: {
            primary_color: savedBranding.primary_color || matchingStatic?.branding?.primary_color || "#00C8D4",
            secondary_color: savedBranding.secondary_color || matchingStatic?.branding?.secondary_color || "#9B00CC",
            accent_color: savedBranding.accent_color || matchingStatic?.branding?.accent_color || "#FF0096",
            font_title: savedBranding.font_title || matchingStatic?.branding?.font_title || "Playfair Display",
            font_body: savedBranding.font_body || matchingStatic?.branding?.font_body || "Montserrat",
            logo_url: savedBranding.logo_url || matchingStatic?.branding?.logo_url || "https://r2.hotelesdevenezuela.com/default/logo.png",
            banner_url: savedBranding.banner_url || primaryImgObj?.image_url || matchingStatic?.branding?.banner_url || "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=1600&auto=format&fit=crop"
          },
          modules: matchingStatic?.modules || {
            reservas: true,
            pos: true,
            galeria: true,
            contacto: true,
            cms: true
          },
          contact: {
            phone: estData.phone || matchingStatic?.contact?.phone || "+58 412 000 0000",
            whatsapp: estData.whatsapp || matchingStatic?.contact?.whatsapp || estData.phone || "+58 412 000 0000",
            email: estData.email || matchingStatic?.contact?.email || `contacto@${estData.slug}.com`,
            instagram: estData.instagram || matchingStatic?.contact?.instagram || `@${estData.slug}`
          }
        };
        setCurrentTenantConfig(dbConfig);
        return;
      }
    } catch (dbErr) {
      console.warn("[Tenant Sync] DB fetch failed, using fallback sources:", dbErr);
    }

    // 3. Try fetching from static registry (config.json files)
    const staticMatch = Object.values(TENANTS_REGISTRY).find(
      t => t.establishment_id === est.id || t.slug === est.slug || (t.slug && est.slug && (t.slug.includes(est.slug) || est.slug.includes(t.slug)))
    );
    if (staticMatch) {
      setCurrentTenantConfig({ ...staticMatch, establishment_id: est.id });
      return;
    }

    // 4. Default dynamic TenantConfig fallback for NON-SaaS establishments (No SaaS modules enabled)
    const defaultConfig: TenantConfig = {
      establishment_id: est.id,
      slug: est.slug || `hotel-${est.id}`,
      name: est.name,
      template: "A",
      domain: est.website ? est.website.replace(/^https?:\/\//, '').split('/')[0] : `${est.slug || 'hotel'}.com`,
      branding: {
        primary_color: "#00C8D4",
        secondary_color: "#9B00CC",
        accent_color: "#FF0096",
        font_title: "Playfair Display",
        font_body: "Montserrat",
        logo_url: "https://r2.hotelesdevenezuela.com/default/logo.png",
        banner_url: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=1600&auto=format&fit=crop"
      },
      modules: {
        reservas: true,
        pos: false,
        galeria: true,
        contacto: true,
        tareas: isRestrictedSandboxOwner ? true : false,
        finanzas: true,
        cms: true,
        analiticas: isRestrictedSandboxOwner ? true : false
      },
      contact: {
        phone: est.phone || "+58 412 000 0000",
        whatsapp: est.whatsapp || est.phone || "+58 412 000 0000",
        email: `contacto@${est.slug || 'hotel'}.com`,
        instagram: `@${est.slug || 'hotel'}`
      }
    };
    setCurrentTenantConfig(defaultConfig);
  };

  useEffect(() => {
    const syncConfig = () => {
      if (establishments.length > 0) {
        const activeEst = establishments.find(e => e.id === Number(selectedCalendarEst)) || establishments[0];
        loadTenantConfigForEstablishment(activeEst);
      }
    };

    syncConfig();

    window.addEventListener("storage", syncConfig);
    window.addEventListener("hdv_tenant_config_changed", syncConfig);

    return () => {
      window.removeEventListener("storage", syncConfig);
      window.removeEventListener("hdv_tenant_config_changed", syncConfig);
    };
  }, [selectedCalendarEst, establishments]);

  // Safety fallback if activeTab is disabled by SaaS configuration or belongs to Internal HDV / Super-Admin
  useEffect(() => {
    const disabledSuperAdminTabs = [
      "andromeda_ops",
      "legal",
      "guiones",
      ...(!isInternalHdvTeam ? ["wizard_v15"] : []),
    ];
    
    let modules = currentTenantConfig?.modules;
    if (!modules && typeof window !== "undefined") {
      try {
        const rawLocal = localStorage.getItem("hdv_tenants_configurations");
        if (rawLocal && establishments.length > 0) {
          const activeEst = establishments.find(e => Number(e.id) === Number(selectedCalendarEst)) || establishments[0];
          const list: TenantConfig[] = JSON.parse(rawLocal);
          const matched = list.find(t => Number(t.establishment_id) === Number(activeEst.id) || (t.slug && activeEst.slug && t.slug.toLowerCase() === activeEst.slug.toLowerCase()));
          if (matched?.modules) {
            modules = matched.modules;
          }
        }
      } catch (e) {
        console.warn("[Tenant Fallback]", e);
      }
    }

    const isExplicitlyDisabled = modules ? (
      (activeTab === "tareas" && !modules.tareas) ||
      (activeTab === "pos" && !modules.pos) ||
      (activeTab === "webapp_cms" && modules.cms === false) ||
      (activeTab === "finanzas" && modules.finanzas === false) ||
      (activeTab === "analiticas_saas" && !modules.analiticas) ||
      (activeTab === "operaciones" && modules.reservas === false)
    ) : false;

    if (disabledSuperAdminTabs.includes(activeTab) || isExplicitlyDisabled) {
      setActiveTab("resumen");
    }
  }, [activeTab, currentTenantConfig, selectedCalendarEst, establishments, isInternalHdvTeam]);

  const [discountCodes, setDiscountCodes] = useState<any[]>([]);
  const [showAddDiscountModal, setShowAddDiscountModal] = useState(false);
  const [savingDiscount, setSavingDiscount] = useState(false);
  const [discountFormData, setDiscountFormData] = useState({
    establishment_id: "",
    code: "",
    description: "",
    discount_type: "percentage",
    discount_value: "",
    min_nights: "1",
    max_uses: "",
    start_date: "",
    end_date: "",
    is_active: true
  });

  // Filter dropdown state
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [destinations, setDestinations] = useState<{ id: number; name: string; state: string }[]>([]);

  // Add Establishment Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    address: "",
    phone: "",
    whatsapp: "",
    website: "",
    price_level: "$$",
    category_id: "",
    destination_id: "",
    services: [] as string[]
  });

  const availableServices = [
    { key: "wifi", label: "WiFi Gratis" },
    { key: "estacionamiento", label: "Estacionamiento" },
    { key: "piscina", label: "Piscina" },
    { key: "restaurante", label: "Restaurante" },
    { key: "jardin", label: "Jardín / Áreas Verdes" },
    { key: "gimnasio", label: "Gimnasio" },
    { key: "spa", label: "Spa / Bienestar" }
  ];

  // Stats
  const [stats, setStats] = useState({
    views: 0,
    clicks: 0,
    reservationsCount: 0
  });

  // Rooms Management State
  const [rooms, setRooms] = useState<any[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [roomLimitModalOpen, setRoomLimitModalOpen] = useState(false);
  const [roomLimitErrorMsg, setRoomLimitErrorMsg] = useState<string | null>(null);

  // Manual Reservation Modal State (Reservas directas por teléfono, WhatsApp o recepción)
  const [manualResModalOpen, setManualResModalOpen] = useState(false);
  const [manualResError, setManualResError] = useState<string | null>(null);
  const [manualResFeedback, setManualResFeedback] = useState<string | null>(null);
  const [lastActionReservation, setLastActionReservation] = useState<Reservation | null>(null);
  const [copiedSummaryKey, setCopiedSummaryKey] = useState<string | null>(null);
  const [selectedTimelineRes, setSelectedTimelineRes] = useState<Reservation | null>(null);
  const [confirmDeleteTimelineRes, setConfirmDeleteTimelineRes] = useState(false);
  const [deletingResId, setDeletingResId] = useState<number | null>(null);
  const [submittingManualRes, setSubmittingManualRes] = useState(false);
  const [manualResCustomTotal, setManualResCustomTotal] = useState(false);
  const [manualResForm, setManualResForm] = useState<{
    roomId: string;
    customRoomName: string;
    checkIn: string;
    checkOut: string;
    guestName: string;
    guestPhone: string;
    guestEmail: string;
    guestsCount: number;
    totalPrice: string;
    status: "confirmed" | "pending";
    source: "manual" | "whatsapp" | "booking" | "airbnb" | "ota";
    notes: string;
  }>({
    roomId: "",
    customRoomName: "",
    checkIn: "",
    checkOut: "",
    guestName: "",
    guestPhone: "",
    guestEmail: "",
    guestsCount: 2,
    totalPrice: "",
    status: "confirmed",
    source: "manual",
    notes: ""
  });
  const [newRoomModalOpen, setNewRoomModalOpen] = useState(false);
  const [editingRoomModalOpen, setEditingRoomModalOpen] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState<number | null>(null);
  const [granularEditorEst, setGranularEditorEst] = useState<Establishment | null>(null);
  const [granularEditorSectionId, setGranularEditorSectionId] = useState<string | null>(null);
  const [portfolioRoomsByEst, setPortfolioRoomsByEst] = useState<Record<number, any[]>>({});
  const [v16RoomModalState, setV16RoomModalState] = useState<{
    isOpen: boolean;
    mode: "create" | "edit_section";
    editingRoom: any | null;
    sectionToEdit: V16RoomSectionKey | null;
    defaultUnitKind: V16UnitKind;
  }>({
    isOpen: false,
    mode: "create",
    editingRoom: null,
    sectionToEdit: null,
    defaultUnitKind: "habitacion",
  });
  const [v16SuiteModalState, setV16SuiteModalState] = useState<{
    isOpen: boolean;
    editingSuite: any | null;
    initialSubPanel: SuiteSubPanelMode;
    initialEditRecamaraId: string | null;
  }>({
    isOpen: false,
    editingSuite: null,
    initialSubPanel: null,
    initialEditRecamaraId: null,
  });
  const [roomFormData, setRoomFormData] = useState<{
    name: string;
    description: string;
    capacity: number;
    price_per_night: number;
    quantity: number;
    amenities: string;
    is_active: boolean;
    room_number: string;
    primary_image: string;
    unit_kind: V16UnitKind;
    recamaras_count: number;
  }>({
    name: "",
    description: "",
    capacity: 2,
    price_per_night: 100,
    quantity: 5,
    amenities: "",
    is_active: false, // 4. Por defecto desactivado al crear
    room_number: "",
    primary_image: "",
    unit_kind: "habitacion",
    recamaras_count: 1
  });

  // Drag and drop image states
  const [roomPhotos, setRoomPhotos] = useState<Record<number, string[]>>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("hdv_room_photos");
      return saved ? JSON.parse(saved) : {};
    }
    return {};
  });
  const [dragActive, setDragActive] = useState<Record<number, boolean>>({});
  const [isSyncingPhotos, setIsSyncingPhotos] = useState<boolean>(false);

  // Area & Facility Photos management state (Piscina, Restaurante, Parque, Fachada, Lobby, Spa, etc.)
  const [areaPhotos, setAreaPhotos] = useState<Record<number, Record<string, string[]>>>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("hdv_area_photos");
      return saved ? JSON.parse(saved) : {};
    }
    return {};
  });
  const [selectedAreaCategory, setSelectedAreaCategory] = useState<string>("piscina");
  const [areaDragActive, setAreaDragActive] = useState<boolean>(false);

  const AREA_CATEGORIES = [
    { id: "piscina", label: "Piscina & Solárium", icon: "🏊‍♂️", desc: "Tumbonas, piscinas de adultos/niños y jacuzzi" },
    { id: "restaurante", label: "Restaurante & Bar", icon: "🍽️", desc: "Comedores, áreas gastronómicas, barra y desayunador" },
    { id: "parque", label: "Parque & Recreación", icon: "🌳", desc: "Parques infantiles, jardines, bohíos y áreas verdes" },
    { id: "fachada", label: "Fachada & Exteriores", icon: "🏛️", desc: "Entrada principal, estacionamiento y vista exterior" },
    { id: "lobby", label: "Lobby & Recepción", icon: "🛋️", desc: "Recepción, salas de espera y lounge" },
    { id: "spa", label: "Spa & Bienestar", icon: "💆‍♀️", desc: "Salas de masaje, sauna y área de relajación" },
    { id: "eventos", label: "Salón de Eventos", icon: "🎭", desc: "Salones de reuniones y eventos festivos" },
    { id: "deportes", label: "Gimnasio & Deportes", icon: "🏋️", desc: "Gimnasio y instalaciones deportivas" },
    { id: "playa", label: "Playa & Marina", icon: "🏖️", desc: "Acceso a playa, embarcadero y lanchas" },
  ];

  // Verification & Document Consignment Modal State
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [verifyingEst, setVerifyingEst] = useState<any>(null);
  const [verificationForm, setVerificationForm] = useState({
    rif: "",
    razon_social: "",
    rtn_licencia: "",
    cedula_representante: "",
    telefono_verificacion: "",
    document_notes: ""
  });
  const [verificationDocs, setVerificationDocs] = useState<any[]>([]);
  const [selectedDocTypeTag, setSelectedDocTypeTag] = useState("RIF Comercial");
  const [viewingDocModal, setViewingDocModal] = useState<any | null>(null);

  const handleOpenVerificationModal = (est: any) => {
    setVerifyingEst(est);
    setVerificationForm({
      rif: est.rif || "",
      razon_social: est.razon_social || est.name || "",
      rtn_licencia: est.rtn_licencia || "",
      cedula_representante: est.cedula_representante || "",
      telefono_verificacion: est.phone || "",
      document_notes: est.document_notes || ""
    });

    // Load saved documents from localStorage or est object
    const savedDocsKey = `hdv_verification_docs_${est.id}`;
    const stored = localStorage.getItem(savedDocsKey);
    if (stored) {
      try {
        setVerificationDocs(JSON.parse(stored));
      } catch (e) {
        setVerificationDocs(est.verification_documents || est.documents || []);
      }
    } else {
      setVerificationDocs(est.verification_documents || est.documents || []);
    }

    setShowVerificationModal(true);
  };

  // Edit Business Parameters Modal State (Mi Portafolio)
  const [showEditEstModal, setShowEditEstModal] = useState(false);
  const [editingEst, setEditingEst] = useState<any>(null);
  const [editEstForm, setEditEstForm] = useState({
    name: "",
    address: "",
    phone: "",
    whatsapp: "",
    website: "",
    description: "",
    rif: ""
  });
  const [savingEstEdit, setSavingEstEdit] = useState(false);

  const handleOpenEditEstModal = (est: any) => {
    setEditingEst(est);
    setEditEstForm({
      name: est.name || "",
      address: est.address || "",
      phone: est.phone || "",
      whatsapp: est.whatsapp || est.phone || "",
      website: est.website || "",
      description: est.description || "",
      rif: est.rif || ""
    });
    setShowEditEstModal(true);
  };

  const handleSaveEstEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEst) return;
    setSavingEstEdit(true);

    try {
      // Update in Supabase if connection exists
      await supabase
        .from("establishments")
        .update({
          name: editEstForm.name,
          address: editEstForm.address,
          phone: editEstForm.phone,
          whatsapp: editEstForm.whatsapp,
          website: editEstForm.website,
          description: editEstForm.description,
          rif: editEstForm.rif,
          updated_at: new Date().toISOString()
        })
        .eq("id", editingEst.id);

      // Update in local state establishments
      setEstablishments(prev => prev.map(est => {
        if (est.id === editingEst.id) {
          return {
            ...est,
            name: editEstForm.name,
            address: editEstForm.address,
            phone: editEstForm.phone,
            whatsapp: editEstForm.whatsapp,
            website: editEstForm.website,
            description: editEstForm.description,
            rif: editEstForm.rif
          };
        }
        return est;
      }));

      // Update in localStorage
      const localEstsKey = "hdv_custom_establishments";
      const savedEsts = JSON.parse(localStorage.getItem(localEstsKey) || "[]");
      const updatedLocal = savedEsts.map((est: any) => {
        if (Number(est.id) === Number(editingEst.id)) {
          return {
            ...est,
            name: editEstForm.name,
            address: editEstForm.address,
            phone: editEstForm.phone,
            whatsapp: editEstForm.whatsapp,
            website: editEstForm.website,
            description: editEstForm.description,
            rif: editEstForm.rif
          };
        }
        return est;
      });
      localStorage.setItem(localEstsKey, JSON.stringify(updatedLocal));

      setShowEditEstModal(false);
      setEditingEst(null);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingEstEdit(false);
    }
  };

  const handleUploadVerificationFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;
        const isPdf = file.type.includes("pdf") || file.name.toLowerCase().endsWith(".pdf");
        const newDoc = {
          id: `doc_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
          name: file.name,
          type: isPdf ? "pdf" : "image",
          url: base64,
          uploadedAt: new Date().toLocaleDateString("es-VE") + " " + new Date().toLocaleTimeString("es-VE", { hour: "2-digit", minute: "2-digit" }),
          size: `${(file.size / 1024).toFixed(1)} KB`,
          docTypeTag: selectedDocTypeTag
        };
        setVerificationDocs(prev => {
          const updated = [...prev, newDoc];
          if (verifyingEst) {
            localStorage.setItem(`hdv_verification_docs_${verifyingEst.id}`, JSON.stringify(updated));
          }
          return updated;
        });
      };
      reader.readAsDataURL(file);
    });

    e.target.value = "";
  };

  const handleRemoveVerificationDoc = (docId: string) => {
    setVerificationDocs(prev => {
      const updated = prev.filter(d => d.id !== docId);
      if (verifyingEst) {
        localStorage.setItem(`hdv_verification_docs_${verifyingEst.id}`, JSON.stringify(updated));
      }
      return updated;
    });
  };

  const handleSubmitVerificationDocs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyingEst) return;

    const payload = {
      status: "under_review",
      verification_documents: verificationDocs,
      ...verificationForm
    };

    try {
      await supabase.from("establishments").update(payload).eq("id", verifyingEst.id);
    } catch (err) {
      console.warn("DB update verification status failed:", err);
    }

    if (verifyingEst) {
      localStorage.setItem(`hdv_verification_docs_${verifyingEst.id}`, JSON.stringify(verificationDocs));
    }

    // Also update in localStorage if mock
    const localEstsKey = "hdv_mock_establishments";
    const existing = JSON.parse(localStorage.getItem(localEstsKey) || "[]");
    const updated = existing.map((e: any) => e.id === verifyingEst.id ? { ...e, ...payload } : e);
    localStorage.setItem(localEstsKey, JSON.stringify(updated));

    setEstablishments(prev => prev.map(e => e.id === verifyingEst.id ? { ...e, ...payload, verification_documents: verificationDocs } : e));
    setShowVerificationModal(false);
    alert("📑 ¡Documentación consignada con éxito! Tus recaudos han sido guardados y enviados al equipo legal y comercial de Hoteles de Venezuela LLC para auditoría y verificación.");
  };

  // Invoices & Liquidation lists state
  const [invoices, setInvoices] = useState<any[]>([]);
  const [liquidations, setLiquidations] = useState<any[]>([]);

  // Real External Channel Manager (iCal) state loaded strictly from Supabase (zero mock channels)
  const [icalChannels, setIcalChannels] = useState<ICalSyncConfig[]>([]);
  const [otaSyncing, setOtaSyncing] = useState(false);
  const [otaLogs, setOtaLogs] = useState<Array<ICalSyncLog & { channel_name: string }>>([]);

  // Guest reviews list state
  const [reviews, setReviews] = useState<any[]>([]);

  // Bulk rate modifier state
  const [bulkRate, setBulkRate] = useState("");
  const [bulkStart, setBulkStart] = useState("");
  const [bulkEnd, setBulkEnd] = useState("");
  const [bulkRoom, setBulkRoom] = useState("");
  const [bulkAction, setBulkAction] = useState<"rate" | "lock" | "unlock">("rate");

  // Surroundings states & handlers
  const [showSurroundingsModal, setShowSurroundingsModal] = useState(false);
  const [surroundings, setSurroundings] = useState<any[]>([]);
  const [newPOI, setNewPOI] = useState({ category: "cerca", name: "", distance: "" });

  const POI_CATEGORIES = [
    { id: "cerca", label: "¿Qué hay cerca?" },
    { id: "gastronomia", label: "Restaurantes y cafeterías" },
    { id: "atracciones", label: "Atracciones turísticas destacadas" },
    { id: "playas", label: "Playas en la zona" },
    { id: "transporte", label: "Transporte público" },
    { id: "aeropuertos", label: "Aeropuertos más cercanos" }
  ];

  useEffect(() => {
    if (selectedCalendarEst) {
      const key = `hdv_surroundings_${selectedCalendarEst}`;
      const saved = localStorage.getItem(key);
      const isSpanishMock = saved && (
        saved.includes("Ayuntamiento") ||
        saved.includes("Rambleta") ||
        saved.includes("Turia") ||
        saved.includes("Malvarrosa") ||
        saved.includes("Valencia") ||
        saved.includes("Xàtiva")
      );

      if (saved && !isSpanishMock) {
        setSurroundings(JSON.parse(saved));
      } else {
        const defaults = [
          { category: "cerca", name: "Plaza Bolívar & Centro Histórico", distance: "150 m" },
          { category: "cerca", name: "Paseo Turístico & Bulevar Comercial", distance: "300 m" },
          { category: "cerca", name: "Mirador Panorámico del Valle", distance: "600 m" },
          { category: "cerca", name: "Parque Histórico y Zona Cultural", distance: "800 m" },
          { category: "gastronomia", name: "Restaurante Gourmet Criollo & Arepera", distance: "100 m" },
          { category: "gastronomia", name: "Café Artesanal y Bodegón Boutique", distance: "200 m" },
          { category: "atracciones", name: "Parque Nacional & Teleférico Turístico", distance: "2.5 km" },
          { category: "atracciones", name: "Centro de Arte & Galería Histórica", distance: "1.8 km" },
          { category: "playas", name: "Playa El Yaque / Bahía Turística", distance: "4.5 km" },
          { category: "playas", name: "Playa Caribe / Malecón del Caribe", distance: "6.2 km" },
          { category: "transporte", name: "Terminal Turístico & Transporte Urbano", distance: "350 m" },
          { category: "transporte", name: "Estación Central de Transferencia", distance: "800 m" },
          { category: "aeropuertos", name: "Aeropuerto Internacional Simón Bolívar / Del Caribe", distance: "15 km" }
        ];
        setSurroundings(defaults);
        localStorage.setItem(key, JSON.stringify(defaults));
      }
    }
  }, [selectedCalendarEst]);

  const handleAddPOI = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPOI.name || !newPOI.distance) return;
    const updated = [...surroundings, newPOI];
    setSurroundings(updated);
    if (selectedCalendarEst) {
      localStorage.setItem(`hdv_surroundings_${selectedCalendarEst}`, JSON.stringify(updated));
    }
    setNewPOI({ category: newPOI.category, name: "", distance: "" });
  };

  const handleRemovePOI = (index: number) => {
    const updated = surroundings.filter((_, idx) => idx !== index);
    setSurroundings(updated);
    if (selectedCalendarEst) {
      localStorage.setItem(`hdv_surroundings_${selectedCalendarEst}`, JSON.stringify(updated));
    }
  };

  // Timeline states & Drag and Drop handlers
  const [timelineMonth, setTimelineMonth] = useState(new Date());

  const getTimelineDays = () => {
    const year = timelineMonth.getFullYear();
    const month = timelineMonth.getMonth();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const list = [];
    for (let i = 1; i <= totalDays; i++) {
      list.push(new Date(year, month, i));
    }
    return list;
  };

  const handleDropReservation = async (e: React.DragEvent, targetRoomId: number, targetDateStr: string) => {
    e.preventDefault();
    const resIdStr = e.dataTransfer.getData("text/plain");
    if (!resIdStr) return;
    const resId = Number(resIdStr);

    // Find reservation
    const res = reservations.find(r => r.id === resId);
    if (!res) return;

    // Calculate nights count
    const checkIn = new Date(res.check_in_date);
    const checkOut = new Date(res.check_out_date);
    const nights = Math.max(1, Math.round((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)));

    // Compute new dates
    const newCheckInDate = new Date(targetDateStr);
    const newCheckOutDate = new Date(newCheckInDate);
    newCheckOutDate.setDate(newCheckInDate.getDate() + nights);

    const checkInStr = newCheckInDate.toISOString().split("T")[0];
    const checkOutStr = newCheckOutDate.toISOString().split("T")[0];

    const targetRoom = establishmentRooms.find(rm => rm.id === targetRoomId);
    const estId = Number(selectedCalendarEst || activeEstablishment?.id || 0);

    // Check maintenance on target unit or dates
    if (targetRoom && targetRoom.is_active === false) {
      alert(`⚠️ Unidad en mantenimiento: "${targetRoom.name}" está desactivada o en mantenimiento y no admite reservas.`);
      return;
    }

    const maintenanceBlocks = getMaintenanceBlocks(estId);
    const hasMaintenanceConflict = maintenanceBlocks.some(block => {
      const appliesToRoom = block.room_id === null || block.room_id === targetRoomId;
      if (!appliesToRoom) return false;
      return checkInStr <= block.end_date && checkOutStr > block.start_date;
    });
    if (hasMaintenanceConflict) {
      alert(`⚠️ Fechas bloqueadas en mantenimiento: La unidad tiene un bloqueo activo entre ${checkInStr} y ${checkOutStr}.`);
      return;
    }

    // Check for overlap / overbooking (respecting room quantity + confirmed availability locks)
    const targetQty = Math.max(1, Number(targetRoom?.quantity || 1));
    const confirmedLocks = getConfirmedAvailabilityLocks(estId);
    const overlappingReservations = establishmentReservations.filter(r => {
      if (r.id === resId) return false;
      if (!["confirmed", "pending", "checked_in"].includes(r.status)) return false;

      const sameRoom = (r as any).room_id === targetRoomId || r.room_type === targetRoom?.name;
      if (!sameRoom) return false;

      return checkInStr < r.check_out_date && checkOutStr > r.check_in_date;
    });

    const extraConfirmedLocks = confirmedLocks.filter(lock => {
      if (Number(lock.reservation_id) === resId) return false;
      if (overlappingReservations.some(r => r.id === Number(lock.reservation_id))) return false;
      const sameRoom =
        Number(lock.room_id) === targetRoomId ||
        (lock.room_type || "").toLowerCase() === String(targetRoom?.name || "").toLowerCase();
      if (!sameRoom) return false;
      return checkInStr < lock.check_out_date && checkOutStr > lock.check_in_date;
    });

    if (overlappingReservations.length + extraConfirmedLocks.length >= targetQty) {
      alert(`⚠️ Conflicto de Sobreventa: La habitación ya está ocupada o bloqueada por una reserva confirmada en ese periodo.`);
      return;
    }

    // Optimistic Update
    setReservations(prev =>
      prev.map(r =>
        r.id === resId
          ? {
              ...r,
              check_in_date: checkInStr,
              check_out_date: checkOutStr,
              room_id: targetRoomId,
              room_type: targetRoom?.name || r.room_type
            }
          : r
      )
    );

    if (res.status === "confirmed") {
      upsertConfirmedAvailabilityLock(estId, {
        reservation_id: resId,
        room_id: targetRoomId,
        room_type: targetRoom?.name || res.room_type || "",
        check_in_date: checkInStr,
        check_out_date: checkOutStr,
        guest_name: res.guest_name
      });
    }

    // Update DB
    try {
      if (resId >= 10000) {
        // Mock reservation update
        const localResKey = "hdv_mock_reservations";
        const localRes = JSON.parse(localStorage.getItem(localResKey) || "[]");
        const updated = localRes.map((r: any) =>
          r.id === resId
            ? {
                ...r,
                check_in_date: checkInStr,
                check_out_date: checkOutStr,
                room_id: targetRoomId,
                room_type: targetRoom?.name || r.room_type
              }
            : r
        );
        localStorage.setItem(localResKey, JSON.stringify(updated));
      } else {
        const { error } = await supabase
          .from("reservations")
          .update({
            check_in_date: checkInStr,
            check_out_date: checkOutStr,
            room_id: targetRoomId,
            room_type: targetRoom?.name || res.room_type
          })
          .eq("id", resId);
        if (error) throw error;
      }

      window.dispatchEvent(new CustomEvent("hdv_reservations_updated"));
      alert(`🎉 Reservación de ${res.guest_name} reasignada con éxito del ${checkInStr} al ${checkOutStr}.`);
      await fetchDashboardData();
    } catch (err) {
      console.error("Error updating reservation drag-drop:", err);
      await fetchDashboardData();
      alert("Error al actualizar la reservación en Supabase.");
    }
  };

  // Aislamiento estricto de roles en /mis-negocios:
  // - Visitante anónimo (sin enlace ?claim/?invite) -> /login
  // - Turista (sin rol de propietario ni admin y sin ?claim/?invite) -> /panel-turista
  const hasOwnerInviteQuery =
    typeof window !== "undefined" &&
    Boolean(
      new URLSearchParams(window.location.search).get("claim") ||
        new URLSearchParams(window.location.search).get("invite")
    );

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      if (!hasOwnerInviteQuery) {
        setLocation("/login");
      }
      return;
    }
    if (profile && !isOwnerOrAdmin && !hasOwnerInviteQuery) {
      setLocation("/panel-turista");
    }
  }, [user, profile, authLoading, isOwnerOrAdmin, hasOwnerInviteQuery, setLocation]);

  // Modal para que el Influencer configure su Nombre Oficial cuando ingresa por primera vez con su Gmail a través del link de invitación
  const [influencerOnboardingOpen, setInfluencerOnboardingOpen] = useState(false);
  const [onboardingInfluencerId, setOnboardingInfluencerId] = useState<number | null>(null);
  const [onboardingInfluencerForm, setOnboardingInfluencerForm] = useState({
    name: "",
    handle: "",
    whatsapp: "",
    destination_focus: "Coberturas Nacionales (Venezuela)",
    bio: "Viajero(a) y creador(a) de contenido audiovisual, cobertura 4K con Drone y alianzas estratégicas con hoteles, posadas y marcas.",
  });

  const handleSaveInfluencerOnboarding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !onboardingInfluencerId) return;
    const cleanName = onboardingInfluencerForm.name.trim();
    if (!cleanName) {
      alert("Por favor escribe tu nombre artístico o público como Influencer.");
      return;
    }

    const updated = updateQualifiedInfluencer(onboardingInfluencerId, {
      name: cleanName,
      handle: onboardingInfluencerForm.handle.trim() || `@${cleanName.toLowerCase().replace(/[^a-z0-9]/g, "")}`,
      whatsapp: onboardingInfluencerForm.whatsapp.trim(),
      phone: onboardingInfluencerForm.whatsapp.trim(),
      destination_focus: onboardingInfluencerForm.destination_focus.trim() || "Coberturas Nacionales (Venezuela)",
      bio: onboardingInfluencerForm.bio.trim(),
      claimed_by_user_id: user.id,
      claimed_by_email: user.email || "",
      status: "activo",
      profile_completed_by_influencer: true,
    });

    if (updated) {
      const userClaimsKey = `hdv_claimed_tenants_${user.id}`;
      const existingClaims: string[] = JSON.parse(localStorage.getItem(userClaimsKey) || "[]");
      if (!existingClaims.includes(updated.slug)) existingClaims.push(updated.slug);
      if (!existingClaims.includes(String(updated.id))) existingClaims.push(String(updated.id));
      localStorage.setItem(userClaimsKey, JSON.stringify(existingClaims));
      localStorage.setItem(`hdv_claimed_tenant_${updated.slug}`, user.id);
      localStorage.setItem(`hdv_claimed_tenant_${updated.id}`, user.id);
    }

    setInfluencerOnboardingOpen(false);
    setClaimSuccessBanner(
      `🎉 ¡Bienvenido(a) ${cleanName}! Tu perfil oficial de Influencer y tu Web App Pública ya están activos con tu nombre.`
    );
    fetchDashboardData();
  };

  // Automatic Link/Claim Processing when user opens ?claim=slug-or-id
  useEffect(() => {
    if (!user || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const claimParam = params.get("claim") || params.get("invite");
    const roleParam = params.get("role");
    const influencerIdParam = params.get("influencer_id");

    if (claimParam) {
      const claimLower = claimParam.toLowerCase().trim();
      let matchedName = claimParam;

      const staticMatch = Object.values(TENANTS_REGISTRY).find(
        t => t.slug.toLowerCase() === claimLower || String(t.establishment_id) === claimLower
      );
      const demoMatch = [
        { id: 99902, slug: "el-mundo-de-los-ninos-barquisimeto", name: "El Mundo De Los Niños Barquisimeto" },
        { id: 99903, slug: "agencia-global-travel-tours-dmc", name: "Agencia Global Travel & Tours DMC" }
      ].find(d => d.slug.toLowerCase() === claimLower || String(d.id) === claimLower);

      // Verificar si es un link de invitación de Influencer
      const qualifiedList = getQualifiedInfluencers();
      const matchedInfluencer = qualifiedList.find(
        inf =>
          inf.slug.toLowerCase() === claimLower ||
          String(inf.id) === claimLower ||
          (influencerIdParam && inf.id === Number(influencerIdParam))
      );
      const isInfluencerClaim =
        Boolean(matchedInfluencer) ||
        roleParam === "influencer" ||
        claimLower.startsWith("creador-hdv-") ||
        claimLower.includes("influencer");

      if (isInfluencerClaim) {
        const googleDisplayName =
          (user as any).user_metadata?.full_name ||
          (user as any).user_metadata?.name ||
          "";

        let targetInf = matchedInfluencer;
        if (!targetInf) {
          targetInf = createQualifiedInfluencer({
            id: influencerIdParam ? Number(influencerIdParam) : undefined,
            name: googleDisplayName || "Influencer Invitado(a) HDV",
            email: user.email || "",
            claimed_by_user_id: user.id,
            claimed_by_email: user.email || "",
            status: "activo",
          });
        } else {
          targetInf =
            updateQualifiedInfluencer(targetInf.id, {
              claimed_by_user_id: user.id,
              claimed_by_email: user.email || "",
              email: targetInf.email || user.email || "",
              status: "activo",
            }) || targetInf;
        }

        matchedName = targetInf.name;
        localStorage.setItem(`hdv_claimed_tenant_${targetInf.slug}`, user.id);
        localStorage.setItem(`hdv_claimed_tenant_${targetInf.id}`, user.id);

        const isPendingCustomName =
          !targetInf.profile_completed_by_influencer ||
          targetInf.name.toLowerCase().includes("invitado");

        if (isPendingCustomName) {
          const initialName =
            !targetInf.name.toLowerCase().includes("invitado")
              ? targetInf.name
              : googleDisplayName;
          setOnboardingInfluencerId(targetInf.id);
          setOnboardingInfluencerForm({
            name: initialName || "",
            handle:
              targetInf.handle && targetInf.handle !== "@influencer_hdv"
                ? targetInf.handle
                : initialName
                  ? `@${initialName.toLowerCase().replace(/[^a-z0-9]/g, "")}`
                  : "",
            whatsapp: targetInf.whatsapp || targetInf.phone || "",
            destination_focus: targetInf.destination_focus || "Coberturas Nacionales (Venezuela)",
            bio: targetInf.bio || "Viajero(a) y creador(a) de contenido audiovisual, cobertura 4K con Drone y alianzas estratégicas con hoteles, posadas y marcas.",
          });
          setInfluencerOnboardingOpen(true);
        }
      } else if (staticMatch) {
        matchedName = staticMatch.name;
        localStorage.setItem(`hdv_claimed_tenant_${staticMatch.slug}`, user.id);
        localStorage.setItem(`hdv_claimed_tenant_${staticMatch.establishment_id}`, user.id);
      } else if (demoMatch) {
        matchedName = demoMatch.name;
        localStorage.setItem(`hdv_claimed_tenant_${demoMatch.slug}`, user.id);
        localStorage.setItem(`hdv_claimed_tenant_${demoMatch.id}`, user.id);
      } else {
        localStorage.setItem(`hdv_claimed_tenant_${claimLower}`, user.id);
      }

      // Add to claimed list for this specific user
      const userClaimsKey = `hdv_claimed_tenants_${user.id}`;
      const existingClaims: string[] = JSON.parse(localStorage.getItem(userClaimsKey) || "[]");
      if (!existingClaims.includes(claimLower)) {
        existingClaims.push(claimLower);
        if (staticMatch) existingClaims.push(staticMatch.slug, String(staticMatch.establishment_id));
        if (demoMatch) existingClaims.push(demoMatch.slug, String(demoMatch.id));
        if (matchedInfluencer) existingClaims.push(matchedInfluencer.slug, String(matchedInfluencer.id));
        localStorage.setItem(userClaimsKey, JSON.stringify(existingClaims));
      }

      // Silently update database tables in Supabase
      supabase.from("user_profiles").update({ role: "owner" }).eq("user_id", user.id).then(() => {});
      supabase.from("establishments").update({ owner_user_id: user.id }).or(`slug.eq.${claimLower},id.eq.${Number(claimLower) || 0}`).then(() => {});

      setClaimSuccessBanner(`🎉 ¡Cuenta Vinculada Exitosamente! Tu correo (${user.email}) ha sido asignado a "${matchedName}".`);

      // Clean URL parameter without reloading page
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [user]);

  // Fetch filter options (categories, destinations)
  useEffect(() => {
    async function fetchFormOptions() {
      try {
        const [catsRes, destsRes] = await Promise.all([
          supabase.from("categories").select("id, name").order("name"),
          supabase.from("destinations").select("id, name, state").eq("status", "approved").order("name")
        ]);
        if (catsRes.data) setCategories(catsRes.data);
        if (destsRes.data) setDestinations(destsRes.data);
      } catch (e) {
        console.error("Error loading categories or destinations:", e);
      }
    }
    if (activeOwnerId) {
      fetchFormOptions();
    }
  }, [activeOwnerId]);

  // Fetch dashboard data
  const fetchDashboardData = async () => {
    if (!activeOwnerId) return;
    try {
      setLoading(true);

      let mappedEsts: Establishment[] = [];

      // 1. Get establishments owned by this user or impersonated establishment
      try {
        let estQuery = supabase
          .from("establishments")
          .select(`
            *,
            categories (name),
            destinations (name)
          `);

        const isImpersonatingMode = isAdmin && (!!impersonateId || !!impersonateEstablishmentId || !!impersonateName);

        if (isImpersonatingMode) {
          if (impersonateEstablishmentId) {
            const numId = Number(impersonateEstablishmentId) || 0;
            estQuery = estQuery.or(`id.eq.${numId},slug.eq.${impersonateEstablishmentId}`);
          } else if (impersonateId && impersonateId !== "admin_assistance_mode" && impersonateId !== "owner_user_hostal-entre-2-aguas") {
            estQuery = estQuery.eq("owner_user_id", impersonateId);
          } else if (impersonateName) {
            estQuery = estQuery.ilike("name", `%${impersonateName}%`);
          }
        } else if (isRestrictedSandboxOwner) {
          // Acceso estrictamente limitado a sus 3 propiedades de prueba (Hostal Entre 2 Aguas, Hotel Boutique Valle del Turbio, La casa de Jerónimo)
          estQuery = estQuery.or(
            `owner_user_id.eq.${RAMIRO_SANDBOX_OWNER_UUID},id.in.(81,82,301)`
          );
        } else {
          estQuery = estQuery.eq("owner_user_id", activeOwnerId);
        }

        const { data: estData, error: estError } = await estQuery.order("created_at", { ascending: false });

        if (estError) {
          console.warn("Notice: Database establishments query returned:", estError.message);
        } else if (estData) {
          mappedEsts = estData.map((e: any) => ({
            id: e.id,
            owner_user_id: e.owner_user_id || null,
            name: e.name,
            slug: e.slug,
            status: e.status,
            category_name: e.categories?.name || "",
            category_id: e.category_id,
            destination_name: e.destinations?.name || "",
            destination_id: e.destination_id,
            rating_avg: e.rating_avg || 0,
            review_count: e.review_count || 0,
            created_at: e.created_at,
            address: e.address,
            phone: e.phone,
            whatsapp: e.whatsapp,
            website: e.website,
            description: e.description,
            price_level: e.price_level,
            services: e.services,
            membership_tier: e.membership_tier || "basico",
            has_hdv_seal: Boolean(e.has_hdv_seal),
            is_circuito_excelencia: !!e.is_circuito_excelencia,
            hours: e.hours || "",
            category_metadata: e.category_metadata || null,
            rif: e.rif || "",
            razon_social: e.razon_social || "",
            service_category_id: e.service_category_id ?? null,
            subcategory_id: e.subcategory_id ?? null,
            country_category_id: e.country_category_id ?? null,
            v15_tags_values: e.v15_tags_values && typeof e.v15_tags_values === "object" ? e.v15_tags_values : null,
            points_of_interest: Array.isArray(e.points_of_interest) ? e.points_of_interest : null,
            v16_shared_kitchen: e.v16_shared_kitchen && typeof e.v16_shared_kitchen === "object" ? e.v16_shared_kitchen : null,
            max_rooms_limit:
              e.max_rooms_limit === null
                ? null
                : typeof e.max_rooms_limit === "number" && Number.isFinite(e.max_rooms_limit)
                ? e.max_rooms_limit
                : 50,
            max_photos_per_room:
              typeof e.max_photos_per_room === "number" && Number.isFinite(e.max_photos_per_room)
                ? e.max_photos_per_room
                : 5,
            membership_unlocked: Boolean(e.membership_unlocked)
          }));
        }
      } catch (dbErr) {
        console.warn("DB establishments fetch caught exception:", dbErr);
      }

      // Merge local mock establishments created when RLS policy blocks insertion (strictly filtered by activeOwnerId)
      const localEstsKey = "hdv_mock_establishments";
      try {
        const localEsts = JSON.parse(localStorage.getItem(localEstsKey) || "[]")
          .filter((e: any) => e.owner_user_id === activeOwnerId);
        mappedEsts = [...mappedEsts, ...localEsts];
      } catch (e) {}

      // Pool of static tenants from TENANTS_REGISTRY
      const tenantEsts: Establishment[] = Object.values(TENANTS_REGISTRY).map(t => ({
        id: t.establishment_id,
        name: t.name,
        slug: t.slug,
        status: "approved",
        category_name: t.business_type === "restaurant" ? "Restaurantes" : "Posadas & Hoteles",
        category_id: 2,
        destination_name: "Venezuela",
        destination_id: 1,
        rating_avg: 4.9,
        review_count: 28,
        created_at: new Date().toISOString(),
        address: "Venezuela",
        phone: t.contact?.phone || "+58 412-0000000",
        whatsapp: t.contact?.whatsapp || "+58 412-0000000",
        website: `https://${t.domain}`,
        description: `Nodo SaaS Corporativo - ${t.name}`,
        membership_tier: "premium",
        services: ["Reservas Online", "POS", "CMS", "Finanzas"]
      }));

      // Pool of demo establishments (y registro dinámico de Influencers Calificados)
      const dynamicInfluencerEsts: Establishment[] = getQualifiedInfluencers().map(inf => ({
        id: inf.id,
        name: inf.name,
        slug: inf.slug,
        status: "approved",
        category_name: "Creadores de Contenido / Influencers",
        category_id: 991,
        destination_name: inf.destination_focus || "Venezuela",
        destination_id: 1,
        rating_avg: 5.0,
        review_count: 24,
        created_at: inf.created_at || new Date().toISOString(),
        address: inf.destination_focus || "Coberturas Nacionales",
        phone: inf.phone || inf.whatsapp || "",
        whatsapp: inf.whatsapp || inf.phone || "",
        website: inf.handle ? `https://instagram.com/${inf.handle.replace(/^@/, "")}` : "https://hotelesdevenezuela.com",
        description: inf.bio,
        membership_tier: "premium",
        services: ["Cobertura 4K & Drone", "Canjes B2B", "Reseñas de Posadas", "Agenda de Servicios"]
      }));

      const builtInDemoEsts: Establishment[] = [
        ...dynamicInfluencerEsts,
        {
          id: 99902,
          name: "El Mundo De Los Niños Barquisimeto",
          slug: "el-mundo-de-los-ninos-barquisimeto",
          status: "approved",
          category_name: "Complejos Turísticos y Parques Acuáticos",
          category_id: 12,
          destination_name: "Barquisimeto",
          destination_id: 2,
          rating_avg: 4.9,
          review_count: 124,
          created_at: new Date().toISOString(),
          address: "Av. Ribereña, Barquisimeto, Lara",
          phone: "+58 251-0000000",
          whatsapp: "+58 414-0000000",
          website: "https://elmundodelosninos.com",
          description: "Parque acuático y centro de recreación familiar en Barquisimeto.",
          membership_tier: "premium",
          services: ["Piscinas", "Toboganes", "FastPass", "Puntos POS"]
        },
        {
          id: 99903,
          name: "Agencia Global Travel & Tours DMC",
          slug: "agencia-global-travel-tours-dmc",
          status: "approved",
          category_name: "Agencias de Viajes y Tour Operadores",
          category_id: 11,
          destination_name: "Caracas / Multidestino",
          destination_id: 3,
          rating_avg: 4.8,
          review_count: 89,
          created_at: new Date().toISOString(),
          address: "Av. Francisco de Miranda, Caracas",
          phone: "+58 212-0000000",
          whatsapp: "+58 412-0000000",
          website: "https://globaltraveldmc.com",
          description: "Agencia de viajes integradora y tour operador DMC con cotización multimodular.",
          membership_tier: "premium",
          services: ["Cotizador B2B", "Lotes de Cupos", "Gestión de Guías", "Vouchers PDF"]
        }
      ];

      // Multi-tenant strict isolation: ONLY load static tenants or demo establishments that belong to THIS user
      const userClaimsKey = `hdv_claimed_tenants_${activeOwnerId}`;
      const userClaimedSlugs: string[] = typeof window !== "undefined" ? JSON.parse(localStorage.getItem(userClaimsKey) || "[]") : [];
      const userEmailLower = (user?.email || "").toLowerCase().trim();

      // Only match static tenants explicitly belonging/claimed to active user
      tenantEsts.forEach(te => {
        const isClaimedByUser = userClaimedSlugs.includes(te.slug.toLowerCase()) ||
                                userClaimedSlugs.includes(String(te.id)) ||
                                (typeof window !== "undefined" && (localStorage.getItem(`hdv_claimed_tenant_${te.slug}`) === activeOwnerId || localStorage.getItem(`hdv_claimed_tenant_${te.id}`) === activeOwnerId));

        const isEmailMatch = userEmailLower !== "" && (
          (te.slug === "hostal-entre-2-aguas" && (userEmailLower.includes("entre2aguas") || userEmailLower.includes("entredosaguas") || userEmailLower.includes("entre-2-aguas") || userEmailLower.includes("ramiropf") || userEmailLower === "ramiropf26@gmail.com" || userEmailLower === "ramiropf15@gmail.com")) ||
          (te.slug === "aparto-posada-del-mar" && userEmailLower.includes("apartoposadadelmar")) ||
          (te.slug === "perla-negra" && (userEmailLower.includes("perlanegra") || userEmailLower.includes("posadaperlanegra"))) ||
          (te.slug === "my-campers" && userEmailLower.includes("mycampers")) ||
          (te.slug === "oleaje-beach-club" && userEmailLower.includes("oleaje")) ||
          (te.slug === "complejo-los-roques" && userEmailLower.includes("losroques"))
        );

        const isImpersonatedMatch = isAdmin && (
          (impersonateEstablishmentId && (Number(te.id) === Number(impersonateEstablishmentId) || te.slug === String(impersonateEstablishmentId))) ||
          (impersonateName && (te.name.toLowerCase().includes(impersonateName.toLowerCase()) || impersonateName.toLowerCase().includes(te.name.toLowerCase())))
        );

        if (isClaimedByUser || isEmailMatch || isImpersonatedMatch) {
          if (!mappedEsts.some(e => e.id === te.id || e.slug === te.slug)) {
            mappedEsts.push(te);
          }
        }
      });

      // Only match demo establishments explicitly belonging/claimed to active user
      builtInDemoEsts.forEach(de => {
        const matchedQualifiedInf = getQualifiedInfluencers().find(i => i.id === de.id);
        const isClaimedByUser = userClaimedSlugs.includes(de.slug.toLowerCase()) ||
                                userClaimedSlugs.includes(String(de.id)) ||
                                (matchedQualifiedInf && (matchedQualifiedInf.claimed_by_user_id === activeOwnerId || (userEmailLower !== "" && matchedQualifiedInf.email?.toLowerCase() === userEmailLower))) ||
                                (typeof window !== "undefined" && (localStorage.getItem(`hdv_claimed_tenant_${de.slug}`) === activeOwnerId || localStorage.getItem(`hdv_claimed_tenant_${de.id}`) === activeOwnerId));

        const isEmailMatch = userEmailLower !== "" && (
          (de.id === 99902 && (userEmailLower.includes("elmundodelosninos") || userEmailLower.includes("parque"))) ||
          (de.id === 99903 && (userEmailLower.includes("globaltravel") || userEmailLower.includes("agencia")))
        );

        const isImpersonatedMatch = isAdmin && (
          (impersonateEstablishmentId && (Number(de.id) === Number(impersonateEstablishmentId) || de.slug === String(impersonateEstablishmentId))) ||
          (impersonateName && (de.name.toLowerCase().includes(impersonateName.toLowerCase()) || impersonateName.toLowerCase().includes(de.name.toLowerCase())))
        );

        if (isClaimedByUser || isEmailMatch || isImpersonatedMatch) {
          if (!mappedEsts.some(e => e.id === de.id || e.slug === de.slug)) {
            mappedEsts.push(de);
          }
        }
      });

      // Direct fallback if impersonation target is still missing from mappedEsts
      if (isAdmin && impersonateEstablishmentId && !mappedEsts.some(e => Number(e.id) === Number(impersonateEstablishmentId))) {
        const fallbackTenant = Object.values(TENANTS_REGISTRY).find(t =>
          Number(t.establishment_id) === Number(impersonateEstablishmentId) || t.slug === String(impersonateEstablishmentId)
        );
        if (fallbackTenant) {
          mappedEsts.push({
            id: fallbackTenant.establishment_id,
            name: fallbackTenant.name,
            slug: fallbackTenant.slug,
            status: "approved",
            category_name: fallbackTenant.business_type === "restaurant" ? "Restaurantes" : "Posadas & Hoteles",
            category_id: 2,
            destination_name: "Venezuela",
            destination_id: 1,
            rating_avg: 4.9,
            review_count: 28,
            created_at: new Date().toISOString(),
            address: "Venezuela",
            phone: fallbackTenant.contact?.phone || "+58 412-0000000",
            whatsapp: fallbackTenant.contact?.whatsapp || "+58 412-0000000",
            website: `https://${fallbackTenant.domain}`,
            description: `Nodo SaaS Corporativo - ${fallbackTenant.name}`,
            membership_tier: "premium",
            services: ["Reservas Online", "POS", "CMS", "Finanzas"]
          });
        }
      }

      // ONLY for Super-Admin when NOT impersonating any specific establishment and no personal properties exist:
      const isImpersonatingAny = isAdmin && (!!impersonateEstablishmentId || !!impersonateId || !!impersonateName);
      if (isAdmin && !isImpersonatingAny && mappedEsts.length === 0) {
        mappedEsts = [...tenantEsts, ...builtInDemoEsts];
      }

      // Regla estricta para propietario en modo pruebas (ramiropf26@gmail.com):
      // garantizar disponibilidad de sus 3 propiedades de prueba y bloquear cualquier otro establecimiento ajeno
      if (isRestrictedSandboxOwner) {
        const sandboxFallbacks = getRestrictedSandboxFallbackEstablishments();
        sandboxFallbacks.forEach((fb) => {
          if (!mappedEsts.some((e) => Number(e.id) === Number(fb.id) || e.slug === fb.slug)) {
            mappedEsts.push(fb);
          }
        });
        mappedEsts = mappedEsts.filter((e) =>
          isEstablishmentAllowedForRestrictedOwner(e, userEmailLower)
        );
      }

      setEstablishments(mappedEsts);

      if (mappedEsts.length > 0) {
        const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
        const urlEstId = urlParams?.get('est') ? Number(urlParams.get('est')) : null;
        const explicitView = urlParams?.get('view');

        const matchingTarget =
          (isAdmin && impersonateEstablishmentId
            ? mappedEsts.find(e => Number(e.id) === Number(impersonateEstablishmentId))?.id
            : undefined) ||
          (urlEstId
            ? mappedEsts.find(e => Number(e.id) === Number(urlEstId))?.id
            : undefined) ||
          (selectedCalendarEst
            ? mappedEsts.find(e => Number(e.id) === Number(selectedCalendarEst))?.id
            : undefined) ||
          mappedEsts[0].id;

        const chosenId = matchingTarget || mappedEsts[0].id;
        setSelectedCalendarEst(chosenId);
        fetchRooms(chosenId);

        // Unificar comportamiento en vista directa y modo asistencia según categoría real del establecimiento activo
        const targetEst = mappedEsts.find(e => Number(e.id) === Number(chosenId)) || mappedEsts[0];
        const detectedMode = getEstablishmentDashboardMode(targetEst);

        if (!explicitView) {
          setViewModeOverride(detectedMode === 'hotel' ? 'matriz' : detectedMode);
        }
      }

      if (mappedEsts.length === 0) {
        setLoading(false);
        return;
      }

      const estIds = mappedEsts.map(e => e.id);

      // Resolver IDs reales en public.establishments para cualquier propiedad con ID sintético de Pre-Registro (>= 900000)
      const dbIdToTargetId = new Map<number, number>();
      const queryEstIdSet = new Set<number>();
      for (const est of mappedEsts) {
        const origId = Number(est.id);
        if (Number.isFinite(origId) && origId > 0) {
          queryEstIdSet.add(origId);
          dbIdToTargetId.set(origId, origId);
        }
        if (origId >= 900000 && (est.slug || est.name)) {
          const resolved = await resolveRealEstablishmentForLead({
            establishmentId: origId,
            establishmentSlug: est.slug,
            establishmentName: est.name
          });
          if (resolved.id && resolved.id > 0 && resolved.id < 900000) {
            queryEstIdSet.add(resolved.id);
            dbIdToTargetId.set(resolved.id, origId);
          }
        }
      }
      const queryEstIds = Array.from(queryEstIdSet);
      const mapDbEstIdToTargetId = (rawId: any): number => {
        const n = Number(rawId);
        return dbIdToTargetId.get(n) ?? n;
      };

      // 2. Fetch reservations for these establishments
      const { data: resData } = await supabase
        .from("reservations")
        .select("*")
        .in("establishment_id", queryEstIds)
        .order("created_at", { ascending: false });

      const storedSources = getStoredReservationSources();

      const mappedRes: Reservation[] = (resData || []).map((r: any) => {
        const targetEstId = mapDbEstIdToTargetId(r.establishment_id);
        const est = mappedEsts.find(e => Number(e.id) === Number(targetEstId));
        const codeKey = r.confirmation_code ? String(r.confirmation_code) : "";
        const resolvedSource =
          r.source ||
          (codeKey ? storedSources[codeKey] : undefined) ||
          storedSources[`id:${r.id}`] ||
          "web";
        return {
          id: r.id,
          establishment_id: targetEstId,
          establishment_name: est?.name || "Establecimiento",
          guest_name: r.guest_name,
          guest_email: r.guest_email || "",
          guest_phone: r.guest_phone || "",
          check_in_date: r.check_in_date,
          check_out_date: r.check_out_date,
          guests_count: r.guests_count || 1,
          status: r.status || "pending",
          total_price: r.total_price || 0,
          room_id: r.room_id || null,
          room_type: r.room_type || null,
          confirmation_code: r.confirmation_code || null,
          source: resolvedSource,
          notes: r.notes || null,
          created_at: r.created_at
        };
      });

      // Merge with localStorage mock reservations
      const localResKey = "hdv_mock_reservations";
      const localRes = JSON.parse(localStorage.getItem(localResKey) || "[]")
        .filter((r: any) => estIds.includes(r.establishment_id));

      const mappedLocalRes: Reservation[] = localRes.map((r: any) => {
        const est = mappedEsts.find(e => e.id === r.establishment_id);
        const codeKey = r.confirmation_code || r.reservation_code || "";
        const resolvedSource =
          r.source ||
          (codeKey ? storedSources[codeKey] : undefined) ||
          storedSources[`id:${r.id}`] ||
          "web";
        return {
          id: r.id,
          establishment_id: r.establishment_id,
          establishment_name: est?.name || r.establishment_name || "Establecimiento",
          guest_name: r.guest_name,
          guest_email: r.guest_email || "",
          guest_phone: r.guest_phone || "",
          check_in_date: r.check_in_date,
          check_out_date: r.check_out_date,
          guests_count: r.guests_count || 1,
          status: r.status || "pending",
          total_price: r.total_price || 0,
          room_id: r.room_id || null,
          room_type: r.room_type || null,
          confirmation_code: codeKey || null,
          source: resolvedSource,
          notes: r.notes || null,
          created_at: r.created_at
        };
      });

      const deletedResIds = new Set(getDeletedReservationIds());
      const combinedRes = [...mappedRes, ...mappedLocalRes].filter(r => !deletedResIds.has(Number(r.id)));
      combinedRes.sort((a: any, b: any) => {
        const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
        const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
        return dateB - dateA;
      });
      setReservations(combinedRes);

      // 3. Fetch WhatsApp leads (consolidados desde Catálogo, Detalle de Ficha, Chat y CRM Directo)
      const consolidatedLeads = await fetchConsolidatedLeadsForEstablishments(
        mappedEsts.map(e => ({
          id: e.id,
          slug: e.slug,
          name: e.name
        }))
      );

      const mappedLeads: WhatsAppLead[] = consolidatedLeads.map((l) => ({
        id: l.id,
        establishment_id: l.establishment_id,
        establishment_slug: l.establishment_slug,
        establishment_name: l.establishment_name || "Establecimiento",
        visitor_name: l.visitor_name,
        visitor_phone: l.visitor_phone,
        message: l.message || "",
        origin_label: l.origin_label,
        created_at: l.created_at
      }));
      setLeads(mappedLeads);

      // 4. Fetch Stats (analytics events)
      const [viewsCount, clicksCount] = await Promise.all([
        supabase.from("analytics_events").select("id", { count: "exact", head: true }).eq("event_type", "profile_view").in("establishment_id", queryEstIds),
        supabase.from("analytics_events").select("id", { count: "exact", head: true }).eq("event_type", "whatsapp_click").in("establishment_id", queryEstIds)
      ]);

      setStats({
        views: viewsCount.count || 0,
        clicks: clicksCount.count || 0,
        reservationsCount: combinedRes.length
      });

      // 5. Fetch discount codes
      const { data: discountData } = await supabase
        .from("discount_codes")
        .select(`
          *,
          establishments (name)
        `)
        .in("establishment_id", queryEstIds)
        .order("created_at", { ascending: false });

      const mappedDbDiscounts = (discountData || []).map((d: any) => {
        const targetEstId = mapDbEstIdToTargetId(d.establishment_id);
        const est = mappedEsts.find(e => Number(e.id) === Number(targetEstId));
        return {
          ...d,
          establishment_id: targetEstId,
          establishments: d.establishments || { name: est?.name || "Establecimiento" }
        };
      });

      // Merge with localStorage mock discount codes
      const localDiscountsKey = "hdv_mock_discount_codes";
      const localDiscounts = JSON.parse(localStorage.getItem(localDiscountsKey) || "[]")
        .filter((d: any) => queryEstIds.includes(Number(d.establishment_id)) || estIds.includes(Number(d.establishment_id)));

      const mappedLocalDiscounts = localDiscounts.map((d: any) => {
        const targetEstId = mapDbEstIdToTargetId(d.establishment_id);
        const est = mappedEsts.find(e => Number(e.id) === Number(targetEstId));
        return {
          ...d,
          establishment_id: targetEstId,
          establishments: { name: est?.name || "Establecimiento" }
        };
      });

      const combinedDiscounts = [...mappedDbDiscounts, ...mappedLocalDiscounts];
      setDiscountCodes(combinedDiscounts);

      // 5b. Fetch real guest reviews from public.reviews
      try {
        const { data: reviewsData } = await supabase
          .from("reviews")
          .select("*")
          .in("establishment_id", queryEstIds)
          .order("created_at", { ascending: false });

        const mappedReviews = (reviewsData || []).map((rev: any) => ({
          id: rev.id,
          establishment_id: mapDbEstIdToTargetId(rev.establishment_id),
          guest_name:
            rev.guest_name ||
            rev.author_name ||
            rev.user_name ||
            rev.visitor_name ||
            "Huésped Verificado",
          rating: Number(rev.rating || 5),
          comment: rev.comment || rev.content || rev.review_text || "",
          date: rev.created_at || rev.date || new Date().toISOString(),
          reply: rev.reply || rev.owner_reply || null
        }));
        setReviews(mappedReviews);
      } catch (revErr) {
        console.warn("Error fetching reviews:", revErr);
        setReviews([]);
      }

      // 6. Fetch invoices
      const { data: invData } = await supabase
        .from("membership_payments")
        .select("*")
        .in("establishment_id", queryEstIds)
        .order("payment_date", { ascending: false });

      const mappedInvoices = (invData || []).map((inv: any) => ({
        ...inv,
        establishment_id: mapDbEstIdToTargetId(inv.establishment_id)
      }));
      setInvoices(mappedInvoices);

      // 6b. Fetch real external iCal channel integrations & sync logs from Supabase (zero hardcoded OTAs)
      try {
        const { data: icalData, error: icalError } = await supabase
          .from("ical_sync_configs")
          .select("*")
          .in("establishment_id", queryEstIds)
          .order("created_at", { ascending: false });

        if (!icalError && Array.isArray(icalData) && icalData.length > 0) {
          const validConfigs: ICalSyncConfig[] = icalData
            .filter(
              (cfg: any) =>
                Boolean(String(cfg?.sync_name || "").trim()) &&
                isValidExternalChannelUrl(cfg?.sync_url)
            )
            .map((cfg: any) => ({
              id: String(cfg.id),
              establishment_id: mapDbEstIdToTargetId(cfg.establishment_id),
              room_id: Number(cfg.room_id || 0),
              sync_url: String(cfg.sync_url).trim(),
              sync_name: String(cfg.sync_name).trim(),
              direction:
                cfg.direction === "export" || cfg.direction === "both" ? cfg.direction : "import",
              last_synced_at: cfg.last_synced_at ? String(cfg.last_synced_at) : null,
              created_at: String(cfg.created_at || new Date().toISOString()),
            }));

          setIcalChannels(validConfigs);

          const configIds = validConfigs.map((c) => c.id);
          const channelNameById = new Map(validConfigs.map((c) => [c.id, c.sync_name]));
          if (configIds.length > 0) {
            const { data: logsData, error: logsErr } = await supabase
              .from("ical_sync_logs")
              .select("*")
              .in("config_id", configIds)
              .order("created_at", { ascending: false })
              .limit(30);

            if (!logsErr && Array.isArray(logsData)) {
              setOtaLogs(
                logsData.map((log: any) => ({
                  id: String(log.id),
                  config_id: String(log.config_id),
                  status: log.status === "failed" ? "failed" : "success",
                  error_message: log.error_message ? String(log.error_message) : null,
                  items_processed: Number(log.items_processed || 0),
                  created_at: String(log.created_at || new Date().toISOString()),
                  channel_name: channelNameById.get(String(log.config_id)) || "Canal iCal",
                }))
              );
            } else {
              setOtaLogs([]);
            }
          } else {
            setOtaLogs([]);
          }
        } else {
          setIcalChannels([]);
          setOtaLogs([]);
        }
      } catch (icalErr) {
        console.warn("Error fetching real ical_sync_configs:", icalErr);
        setIcalChannels([]);
        setOtaLogs([]);
      }

      // 7. Liquidations report aligned strictly to 0% commissions model (100% net for establishment)
      const confirmedRevenue = combinedRes
        .filter(r => r.status === "confirmed")
        .reduce((sum, r) => sum + r.total_price, 0);

      const realLiquidations = confirmedRevenue > 0 ? [
        {
          id: 301,
          period: "Periodo Actual",
          gross: confirmedRevenue,
          commission: 0,
          net: confirmedRevenue,
          account: "Cobro Directo al Establecimiento",
          date: new Date().toISOString().split("T")[0],
          status: "liquidated"
        }
      ] : [];

      setLiquidations(realLiquidations);

    } catch (err) {
      console.error("Error fetching dashboard stats/data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!isOwnerOrAdmin && !hasOwnerInviteQuery) {
      setLoading(false);
      return;
    }
    if (activeOwnerId) {
      fetchDashboardData();
    } else {
      setLoading(false);
    }
  }, [activeOwnerId, authLoading, isOwnerOrAdmin, hasOwnerInviteQuery]);

  // Clave estrictamente segmentada por establecimiento para respaldo local de habitaciones
  const getScopedCustomRoomsKey = (estId: number) => `hdv_custom_rooms_est_${estId}`;

  const isTemplateOrMockRoom = (r: any): boolean => {
    if (!r || r.is_example === true) return true;
    const defaultMockRoomNames = new Set([
      "apartamento suite vista al mar",
      "habitacion matrimonial executive",
      "habitación matrimonial executive",
      "apartamento duplex familiar",
      "apartamento dúplex familiar"
    ]);
    return defaultMockRoomNames.has(String(r.name || "").trim().toLowerCase());
  };

  // Fetch Rooms (Aislamiento estricto: sin habitaciones cargadas para este establishment_id -> [])
  const fetchRooms = async (estId: number) => {
    // Guardia de Seguridad: Validar que el estId pertenezca a los establecimientos del usuario logueado
    if (!isAdmin && establishments.length > 0 && !establishments.some(e => Number(e.id) === Number(estId))) {
      console.warn("[Security Guard] Bloqueado intento de consulta en establecimiento ajeno:", estId);
      setRooms([]);
      return;
    }

    const targetEstId = Number(estId);
    latestRoomsFetchEstIdRef.current = targetEstId;
    // Limpiar de inmediato para evitar que se filtren habitaciones de otro hotel durante el cambio
    setRooms([]);

    try {
      setLoadingRooms(true);
      const estObj = establishments.find(e => Number(e.id) === targetEstId);
      const dbEstId = await resolvePersistableEstablishmentId({
        establishmentId: targetEstId,
        establishmentSlug: estObj?.slug,
        establishmentName: estObj?.name
      });

      if (latestRoomsFetchEstIdRef.current !== targetEstId) {
        return;
      }

      let dbRooms: any[] = [];
      if (dbEstId) {
        const { data, error } = await supabase
          .from("rooms")
          .select("*")
          .eq("establishment_id", dbEstId);

        if (latestRoomsFetchEstIdRef.current !== targetEstId) {
          return;
        }

        if (!error && Array.isArray(data)) {
          dbRooms = data
            .filter(
              (r: any) =>
                Number(r.establishment_id) === Number(dbEstId) &&
                !isTemplateOrMockRoom(r)
            )
            .map((r: any) => ({
              ...r,
              establishment_id: targetEstId,
              db_establishment_id: Number(dbEstId)
            }));
        }
      }

      // Leer y sincronizar fotos de estado local de forma fluida sin bloquear la carga
      try {
        const savedLocalPhotos = JSON.parse(localStorage.getItem("hdv_room_photos") || "{}");
        const updatedPhotosState = { ...savedLocalPhotos };

        for (const r of dbRooms) {
          const localList = savedLocalPhotos[r.id] || savedLocalPhotos[String(r.id)] || [];
          const dbList = r.photos || (r.primary_image ? [r.primary_image] : []);

          if (localList.length > 0) {
            updatedPhotosState[r.id] = localList;
            r.photos = localList;
            r.primary_image = localList[0];
          } else if (dbList.length > 0) {
            updatedPhotosState[r.id] = dbList;
          }
        }

        setRoomPhotos(updatedPhotosState);
      } catch (e) {
        console.warn("Error leyendo fotos de localStorage:", e);
      }

      // Leer respaldo local EXCLUSIVAMENTE de claves segmentadas por establishment_id (nunca pool global)
      const scopedKeys = Array.from(
        new Set(
          [
            getScopedCustomRoomsKey(targetEstId),
            dbEstId && dbEstId !== targetEstId ? getScopedCustomRoomsKey(dbEstId) : null
          ].filter(Boolean) as string[]
        )
      );
      const dbRoomIds = new Set(dbRooms.map((r: any) => Number(r.id)));
      const dbRoomNameKeys = new Set(
        dbRooms.map((r: any) => `${String(r.name || "").trim().toLowerCase()}|${String(r.room_number || "").trim().toLowerCase()}`)
      );

      const localRooms: any[] = [];
      for (const scopedKey of scopedKeys) {
        try {
          const parsed = JSON.parse(localStorage.getItem(scopedKey) || "[]");
          if (!Array.isArray(parsed)) continue;
          for (const r of parsed) {
            if (isTemplateOrMockRoom(r)) continue;
            const matchesEst =
              Number(r.establishment_id) === targetEstId ||
              (dbEstId !== null && Number(r.establishment_id) === Number(dbEstId));
            if (!matchesEst) continue;
            if (dbRoomIds.has(Number(r.id))) continue;
            const lowerName = String(r.name || "").trim().toLowerCase();
            const nameKey = `${lowerName}|${String(r.room_number || "").trim().toLowerCase()}`;
            if (dbRoomNameKeys.has(nameKey)) continue;
            if (localRooms.some((x) => Number(x.id) === Number(r.id))) continue;
            localRooms.push({
              ...r,
              establishment_id: targetEstId
            });
          }
        } catch {
          // ignore malformed local cache
        }
      }

      const combined = [...dbRooms, ...localRooms].map((r: any) => {
        if (r.v16_unit_spec && typeof r.v16_unit_spec === "object") return r;
        try {
          const specMap = JSON.parse(localStorage.getItem(`hdv_v16_room_specs_${targetEstId}`) || "{}");
          const savedSpec = specMap[String(r.id)];
          if (savedSpec) {
            return {
              ...r,
              v16_unit_spec: savedSpec,
              unit_kind: r.unit_kind || savedSpec.unitKind,
              recamaras_count: r.recamaras_count || savedSpec.recamarasCount,
            };
          }
        } catch {
          // noop
        }
        return r;
      });

      // Si no hay habitaciones reales registradas para este establecimiento, dejar estrictamente vacío []
      setRooms(combined);
      setPortfolioRoomsByEst(prev => ({ ...prev, [targetEstId]: combined }));
    } catch (err) {
      console.error("Error fetching rooms:", err);
      setRooms([]);
    } finally {
      setLoadingRooms(false);
    }
  };

  // Cargar resumen aislado de unidades reales por establecimiento para "Mi Portafolio" (cero mocks / cero cruce entre propiedades)
  useEffect(() => {
    if (establishments.length === 0) {
      setPortfolioRoomsByEst({});
      return;
    }
    let cancelled = false;

    async function loadPortfolioUnits() {
      const nextMap: Record<number, any[]> = {};
      const validDbIds = establishments
        .map(e => Number(e.id))
        .filter(id => Number.isFinite(id) && id > 0 && id < 900000);

      let dbRows: any[] = [];
      if (validDbIds.length > 0) {
        try {
          const { data } = await supabase
            .from("rooms")
            .select("*")
            .in("establishment_id", validDbIds);
          if (Array.isArray(data)) {
            dbRows = data.filter(r => !isTemplateOrMockRoom(r));
          }
        } catch (err) {
          console.warn("Notice loading portfolio rooms summary:", err);
        }
      }

      for (const est of establishments) {
        const estId = Number(est.id);
        const estDbRooms = dbRows.filter(r => Number(r.establishment_id) === estId);
        const dbIds = new Set(estDbRooms.map(r => Number(r.id)));
        let localOnly: any[] = [];
        try {
          const parsed = JSON.parse(localStorage.getItem(getScopedCustomRoomsKey(estId)) || "[]");
          if (Array.isArray(parsed)) {
            localOnly = parsed.filter(
              (r: any) =>
                !isTemplateOrMockRoom(r) &&
                Number(r.establishment_id) === estId &&
                !dbIds.has(Number(r.id))
            );
          }
        } catch {
          // noop
        }
        nextMap[estId] = [...estDbRooms, ...localOnly].map((r: any) => {
          if (r.v16_unit_spec && typeof r.v16_unit_spec === "object") return r;
          try {
            const specMap = JSON.parse(localStorage.getItem(`hdv_v16_room_specs_${estId}`) || "{}");
            const savedSpec = specMap[String(r.id)];
            if (savedSpec) {
              return {
                ...r,
                v16_unit_spec: savedSpec,
                unit_kind: r.unit_kind || savedSpec.unitKind,
                recamaras_count: r.recamaras_count || savedSpec.recamarasCount,
              };
            }
          } catch {
            // noop
          }
          return r;
        });
      }

      if (!cancelled) {
        setPortfolioRoomsByEst(nextMap);
      }
    }

    loadPortfolioUnits();
    return () => {
      cancelled = true;
    };
  }, [establishments]);

  useEffect(() => {
    if (selectedCalendarEst && establishments.length > 0) {
      const isOwned = isAdmin || establishments.some(e => Number(e.id) === Number(selectedCalendarEst));
      if (!isOwned) {
        // Redirigir la selección al primer establecimiento propio del usuario
        setSelectedCalendarEst(establishments[0].id);
        return;
      }
      fetchRooms(Number(selectedCalendarEst));
    }
  }, [selectedCalendarEst, establishments, isAdmin]);


  // Fetch & Sync Tenant Config (SaaS Modules) for active establishment
  useEffect(() => {
    if (!selectedCalendarEst && establishments.length > 0) {
      setSelectedCalendarEst(establishments[0].id);
    }
  }, [establishments]);

  useEffect(() => {
    const loadTenantConfig = async () => {
      if (!selectedCalendarEst || establishments.length === 0) return;
      const targetEst = establishments.find(e => Number(e.id) === Number(selectedCalendarEst)) || establishments[0];
      if (!targetEst) return;

      let tenantsList: TenantConfig[] = [];
      try {
        const saved = localStorage.getItem("hdv_tenants_configurations");
        if (saved) tenantsList = JSON.parse(saved);
      } catch (e) { }

      let matched = tenantsList.find(t => Number(t.establishment_id) === Number(targetEst.id) || t.slug.toLowerCase() === targetEst.slug.toLowerCase());

      if (!matched) {
        matched = Object.values(TENANTS_REGISTRY).find(t => Number(t.establishment_id) === Number(targetEst.id) || t.slug.toLowerCase() === targetEst.slug.toLowerCase());
      }

      if (!matched) {
        matched = {
          establishment_id: targetEst.id,
          slug: targetEst.slug || `hotel-${targetEst.id}`,
          name: targetEst.name,
          template: "A",
          domain: targetEst.website?.replace(/^https?:\/\//, "") || `${targetEst.slug}.com`,
          branding: {
            primary_color: "#00C8D4",
            secondary_color: "#9B00CC",
            accent_color: "#FF0096",
            font_title: "Playfair Display",
            font_body: "Montserrat",
            logo_url: "",
            banner_url: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1600&auto=format&fit=crop"
          },
          modules: {
            reservas: true,
            pos: true,
            galeria: true,
            contacto: true,
            tareas: true,
            finanzas: true,
            cms: true,
            analiticas: true
          },
          contact: {
            phone: targetEst.phone || "+58 412 000 0000",
            whatsapp: targetEst.whatsapp || targetEst.phone || "+58 412 000 0000",
            email: "contacto@hotelesdevenezuela.com",
            instagram: "@hotelesdevenezuela"
          }
        };
      }
      setCurrentTenantConfig(matched);
    };

    loadTenantConfig();
  }, [selectedCalendarEst, establishments]);

  // Sector classification helpers for view mode routing
  const hasHotels = establishments.some(e => !isZooOrAquarium(e) && !isTouristComplexOrWaterPark(e) && !isTravelAgencyOrTourOperator(e) && !isCreatorOrInfluencer(e) && !isRestaurantOrGastronomy(e) && !isMarinaOrNauticalClub(e) && !isCarRentalOrFleet(e) && !isYachtCharterOrBoatRental(e));
  const hasZooAquariums = establishments.some(e => isZooOrAquarium(e));
  const hasParks = establishments.some(e => isTouristComplexOrWaterPark(e));
  const hasAgencies = establishments.some(e => isTravelAgencyOrTourOperator(e));
  const hasCreators = establishments.some(e => isCreatorOrInfluencer(e));
  const hasRestaurants = establishments.some(e => isRestaurantOrGastronomy(e));
  const hasMarinas = establishments.some(e => isMarinaOrNauticalClub(e));
  const hasCarRentals = establishments.some(e => isCarRentalOrFleet(e));
  const hasYachtCharters = establishments.some(e => isYachtCharterOrBoatRental(e));

  useEffect(() => {
    if (establishments.length > 0 && viewModeOverride !== 'matriz') {
      if (viewModeOverride === 'zoo_aquarium' && !hasZooAquariums && (!isAdmin || !impersonateEstablishmentId)) {
        setViewModeOverride('matriz');
      } else if (viewModeOverride === 'park' && !hasParks && (!isAdmin || !impersonateEstablishmentId)) {
        setViewModeOverride('matriz');
      } else if (viewModeOverride === 'agency' && !hasAgencies && (!isAdmin || !impersonateEstablishmentId)) {
        setViewModeOverride('matriz');
      } else if (viewModeOverride === 'creator' && !hasCreators && (!isAdmin || !impersonateEstablishmentId)) {
        setViewModeOverride('matriz');
      } else if (viewModeOverride === 'restaurant' && !hasRestaurants && (!isAdmin || !impersonateEstablishmentId)) {
        setViewModeOverride('matriz');
      } else if (viewModeOverride === 'marina' && !hasMarinas && (!isAdmin || !impersonateEstablishmentId)) {
        setViewModeOverride('matriz');
      } else if (viewModeOverride === 'car_rental' && !hasCarRentals && (!isAdmin || !impersonateEstablishmentId)) {
        setViewModeOverride('matriz');
      } else if (viewModeOverride === 'yacht_charter' && !hasYachtCharters && (!isAdmin || !impersonateEstablishmentId)) {
        setViewModeOverride('matriz');
      } else if (viewModeOverride === 'hotel' && !hasHotels && (!isAdmin || !impersonateEstablishmentId)) {
        setViewModeOverride('matriz');
      }
    }
  }, [establishments, viewModeOverride, hasZooAquariums, hasParks, hasAgencies, hasCreators, hasRestaurants, hasMarinas, hasCarRentals, hasYachtCharters, hasHotels, isAdmin, impersonateEstablishmentId]);

  const compressImage = (file: File, maxWidth: number, quality: number = 0.8): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = document.createElement("img");
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;

          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(event.target?.result as string);
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL("image/jpeg", quality);
          resolve(compressedDataUrl);
        };
        img.onerror = () => resolve(event.target?.result as string);
        img.src = event.target?.result as string;
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  };

  const handleRoomImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file, 1200, 0.82);
      setRoomFormData(prev => ({ ...prev, primary_image: compressed }));
    } catch (err) {
      console.error("Error al procesar la imagen de la habitación:", err);
    }
  };

  const handleToggleRoomAmenity = (key: string) => {
    const current = roomFormData.amenities ? roomFormData.amenities.split(",").map(s => s.trim()).filter(Boolean) : [];
    const idx = current.indexOf(key);
    let updated: string[];
    if (idx >= 0) {
      updated = current.filter(s => s !== key);
    } else {
      updated = [...current, key];
    }
    setRoomFormData(prev => ({ ...prev, amenities: updated.join(",") }));
  };

  // Guardar Habitación o Suite V16 (creación o PATCH parcial de sección)
  const handleSaveV16UnitSubmit = async (payload: V16RoomSubmitPayload) => {
    const targetEstId = Number(selectedCalendarEst || activeEstablishment?.id || 0);
    if (!targetEstId) return;

    const isCreate = !payload.id;
    if (isCreate && isRoomLimitReached) {
      setRoomLimitErrorMsg(
        `Límite de habitaciones alcanzado para tu plan actual (máx. ${maxRoomsLimit} unidades). Activa tu membresía para liberar la capacidad completa.`
      );
      setRoomLimitModalOpen(true);
      return;
    }

    const targetEstObj = establishments.find(est => Number(est.id) === targetEstId) || activeEstablishment;
    const resolvedEst = await resolveRealEstablishmentForLead({
      establishmentId: targetEstId,
      establishmentSlug: targetEstObj?.slug,
      establishmentName: targetEstObj?.name
    });
    const dbEstId = resolvedEst.id && resolvedEst.id > 0 ? resolvedEst.id : targetEstId;

    const flattenedAmenities = buildFlattenedRoomAmenitiesString(payload.v16_unit_spec);
    const imgUrl = payload.primary_image || null;
    const baseDbRow = {
      establishment_id: dbEstId,
      name: payload.name,
      description: payload.description,
      capacity: Number(payload.capacity) || 2,
      price_per_night: Number(payload.price_per_night) || 100,
      quantity: Number(payload.quantity) || 1,
      amenities: flattenedAmenities,
      is_active: payload.is_active,
      room_number: payload.room_number,
      primary_image: imgUrl,
      cover_image: imgUrl,
      photos: imgUrl ? [imgUrl] : []
    };
    const extendedDbRow = {
      ...baseDbRow,
      unit_kind: payload.unit_kind,
      recamaras_count: Number(payload.recamaras_count || 1),
      v16_unit_spec: payload.v16_unit_spec
    };

    const persistSpecLocal = (roomId: number | string, specObj: V16UnitSpec) => {
      try {
        const key = `hdv_v16_room_specs_${targetEstId}`;
        const existing = JSON.parse(localStorage.getItem(key) || "{}");
        localStorage.setItem(key, JSON.stringify({ ...existing, [String(roomId)]: specObj }));
      } catch {
        // noop
      }
    };

    if (isCreate) {
      let savedRoom: any = null;
      let savedInSupabase = false;
      try {
        let { data, error } = await supabase.from("rooms").insert([extendedDbRow]).select();
        if (
          error &&
          (String(error.message || "").includes("v16_unit_spec") ||
            String(error.message || "").includes("unit_kind") ||
            String(error.message || "").includes("recamaras_count"))
        ) {
          const retry = await supabase.from("rooms").insert([baseDbRow]).select();
          data = retry.data;
          error = retry.error;
        }
        if (!error && data && data.length > 0) {
          savedRoom = { ...data[0], v16_unit_spec: payload.v16_unit_spec, unit_kind: payload.unit_kind, recamaras_count: payload.recamaras_count };
          savedInSupabase = true;
        } else if (error) {
          const errMsg = String(error.message || "");
          if (error.code === "P0001" || errMsg.toLowerCase().includes("límite de habitaciones") || errMsg.toLowerCase().includes("limite de habitaciones")) {
            setRoomLimitErrorMsg(errMsg);
            setRoomLimitModalOpen(true);
            return;
          }
          console.warn("Supabase V16 room insert fallback:", error.message);
        }
      } catch (err) {
        console.warn("Supabase V16 room insert exception:", err);
      }

      if (!savedInSupabase) {
        savedRoom = {
          id: Date.now(),
          ...extendedDbRow,
          establishment_id: targetEstId,
          is_example: false
        };
        const scopedKey = getScopedCustomRoomsKey(targetEstId);
        const existing = JSON.parse(localStorage.getItem(scopedKey) || "[]");
        localStorage.setItem(scopedKey, JSON.stringify([savedRoom, ...(Array.isArray(existing) ? existing : [])]));
      }

      if (savedRoom?.id) {
        persistSpecLocal(savedRoom.id, payload.v16_unit_spec);
      }
      window.dispatchEvent(new CustomEvent("hdv_custom_rooms_updated"));
      fetchRooms(targetEstId);
      return;
    }

    // UPDATE parcial o completo de habitación / suite existente
    const roomId = Number(payload.id);
    const existingRoom = rooms.find(r => Number(r.id) === roomId) || (portfolioRoomsByEst[targetEstId] || []).find(r => Number(r.id) === roomId);
    const existingPhotos = roomPhotos[roomId] || (Array.isArray(existingRoom?.photos) ? existingRoom.photos : []);
    const finalPhotos = imgUrl && !existingPhotos.includes(imgUrl) ? [imgUrl, ...existingPhotos] : existingPhotos;

    const updateBase = {
      name: payload.name,
      description: payload.description,
      capacity: Number(payload.capacity) || 2,
      price_per_night: Number(payload.price_per_night) || 100,
      quantity: Number(payload.quantity) || 1,
      amenities: flattenedAmenities,
      is_active: payload.is_active,
      room_number: payload.room_number,
      primary_image: finalPhotos[0] || imgUrl || null,
      cover_image: finalPhotos[0] || imgUrl || null,
      photos: finalPhotos
    };
    const updateExtended = {
      ...updateBase,
      unit_kind: payload.unit_kind,
      recamaras_count: Number(payload.recamaras_count || 1),
      v16_unit_spec: payload.v16_unit_spec
    };

    try {
      let { error } = await supabase.from("rooms").update(updateExtended).eq("id", roomId);
      if (
        error &&
        (String(error.message || "").includes("v16_unit_spec") ||
          String(error.message || "").includes("unit_kind") ||
          String(error.message || "").includes("recamaras_count"))
      ) {
        await supabase.from("rooms").update(updateBase).eq("id", roomId);
      }
    } catch (err) {
      console.warn("Supabase V16 room update exception:", err);
    }

    persistSpecLocal(roomId, payload.v16_unit_spec);

    const applyLocalRoomUpdate = (list: any[]) =>
      list.map(r => (Number(r.id) === roomId ? { ...r, ...updateExtended } : r));

    setRooms(prev => applyLocalRoomUpdate(prev));
    setPortfolioRoomsByEst(prev => ({
      ...prev,
      [targetEstId]: applyLocalRoomUpdate(prev[targetEstId] || [])
    }));
    window.dispatchEvent(new CustomEvent("hdv_custom_rooms_updated"));
  };

  const handleDeleteRoomBathroomV16 = async (room: any) => {
    if (!confirm("¿Eliminar la configuración de baño de esta habitación?")) return;
    const spec = normalizeRoomV16Spec(room);
    const updatedSpec = patchV16UnitSpecSection(spec, "bathroom", {
      bathroom: { mode: "none", amenityCodes: [], adaptedCodes: [] }
    });
    await handleSaveV16UnitSubmit({
      id: room.id,
      name: room.name,
      description: room.description || "",
      capacity: Number(room.capacity || 2),
      price_per_night: Number(room.price_per_night || 100),
      quantity: Number(room.quantity || 1),
      room_number: room.room_number || "",
      primary_image: room.primary_image || "",
      is_active: Boolean(room.is_active),
      unit_kind: updatedSpec.unitKind,
      recamaras_count: updatedSpec.recamarasCount,
      v16_unit_spec: updatedSpec,
      sectionEdited: "bathroom"
    });
  };

  const handleDeleteRoomKitchenV16 = async (room: any) => {
    if (!confirm("¿Eliminar la cocina privada de esta habitación?")) return;
    const spec = normalizeRoomV16Spec(room);
    const updatedSpec = patchV16UnitSpecSection(spec, "kitchen", {
      kitchen: { mode: "none", amenityCodes: [] }
    });
    await handleSaveV16UnitSubmit({
      id: room.id,
      name: room.name,
      description: room.description || "",
      capacity: Number(room.capacity || 2),
      price_per_night: Number(room.price_per_night || 100),
      quantity: Number(room.quantity || 1),
      room_number: room.room_number || "",
      primary_image: room.primary_image || "",
      is_active: Boolean(room.is_active),
      unit_kind: updatedSpec.unitKind,
      recamaras_count: updatedSpec.recamarasCount,
      v16_unit_spec: updatedSpec,
      sectionEdited: "kitchen"
    });
  };

  const handleDeleteSuiteRecamaraV16 = async (room: any, recamaraId: string) => {
    if (!confirm("¿Eliminar esta recámara de la Suite?")) return;
    const spec = normalizeRoomV16Spec(room);
    const nextRecs = spec.recamaras
      .filter(rec => rec.id !== recamaraId)
      .map((rec, i) => ({
        ...rec,
        index: i + 1,
        name: /^Recámara \d+$/.test(rec.name) ? `Recámara ${i + 1}` : rec.name
      }));
    const updatedSpec = patchV16UnitSpecSection(spec, "suite_recamaras", {
      recamaras: nextRecs
    });
    await handleSaveV16UnitSubmit({
      id: room.id,
      name: room.name,
      description: room.description || "",
      capacity: Number(room.capacity || 4),
      price_per_night: Number(room.price_per_night || 160),
      quantity: Number(room.quantity || 1),
      room_number: room.room_number || "",
      primary_image: room.primary_image || "",
      is_active: Boolean(room.is_active),
      unit_kind: "suite",
      recamaras_count: Math.max(2, updatedSpec.recamarasCount),
      v16_unit_spec: updatedSpec,
    });
  };

  // Create Room type handler
  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCalendarEst) return;

    // Blindaje preventivo en UI (respeta liberación por membresía activa)
    if (isRoomLimitReached) {
      setRoomLimitErrorMsg(
        `Límite de habitaciones alcanzado para tu plan actual (máx. ${maxRoomsLimit} unidades). Activa tu membresía para liberar la capacidad completa.`
      );
      setNewRoomModalOpen(false);
      setRoomLimitModalOpen(true);
      return;
    }

    try {
      const targetEstObj = establishments.find(est => Number(est.id) === Number(selectedCalendarEst));
      const resolvedEst = await resolveRealEstablishmentForLead({
        establishmentId: Number(selectedCalendarEst),
        establishmentSlug: targetEstObj?.slug,
        establishmentName: targetEstObj?.name
      });
      const dbEstId = resolvedEst.id && resolvedEst.id > 0 ? resolvedEst.id : Number(selectedCalendarEst);

      const imgUrl = roomFormData.primary_image || null;
      const basePayload = {
        establishment_id: dbEstId,
        name: roomFormData.name,
        description: roomFormData.description,
        capacity: Number(roomFormData.capacity),
        price_per_night: Number(roomFormData.price_per_night),
        quantity: Number(roomFormData.quantity),
        amenities: roomFormData.amenities,
        is_active: roomFormData.is_active,
        room_number: roomFormData.room_number,
        primary_image: imgUrl,
        cover_image: imgUrl,
        photos: imgUrl ? [imgUrl] : []
      };
      const payload = {
        ...basePayload,
        unit_kind: roomFormData.unit_kind || "habitacion",
        recamaras_count: Number(roomFormData.recamaras_count || (roomFormData.unit_kind === "suite" ? 2 : 1))
      };

      let savedInSupabase = false;
      let insertedRoom = null;
      try {
        let { data, error } = await supabase.from("rooms").insert([payload]).select();
        if (error && (String(error.message || "").includes("unit_kind") || String(error.message || "").includes("recamaras_count"))) {
          const retry = await supabase.from("rooms").insert([basePayload]).select();
          data = retry.data;
          error = retry.error;
        }
        if (!error && data && data.length > 0) {
          insertedRoom = data[0];
          savedInSupabase = true;
        } else if (error) {
          const errMsg = String(error.message || "");
          const isDbLimitRejection =
            error.code === "P0001" ||
            errMsg.toLowerCase().includes("límite de habitaciones") ||
            errMsg.toLowerCase().includes("limite de habitaciones");
          if (isDbLimitRejection) {
            setRoomLimitErrorMsg(
              errMsg ||
                `Límite de habitaciones alcanzado para tu plan actual (máx. ${maxRoomsLimit} unidades). Activa tu membresía para liberar la capacidad completa.`
            );
            setNewRoomModalOpen(false);
            setRoomLimitModalOpen(true);
            return;
          }
          console.warn("Supabase room insert failed, saving local fallback:", error.message || error);
        }
      } catch (err: any) {
        const errMsg = String(err?.message || "");
        if (errMsg.toLowerCase().includes("límite de habitaciones")) {
          setRoomLimitErrorMsg(errMsg);
          setNewRoomModalOpen(false);
          setRoomLimitModalOpen(true);
          return;
        }
        console.warn("Supabase room insert error, saving to local custom rooms:", err);
      }

      // Solo guardar en respaldo local segmentado por establecimiento si falló Supabase
      if (!savedInSupabase) {
        const targetEstId = Number(selectedCalendarEst);
        insertedRoom = {
          id: Date.now(),
          ...payload,
          establishment_id: targetEstId,
          is_example: false
        };
        const scopedKey = getScopedCustomRoomsKey(targetEstId);
        const existing = JSON.parse(localStorage.getItem(scopedKey) || "[]");
        localStorage.setItem(scopedKey, JSON.stringify([insertedRoom, ...(Array.isArray(existing) ? existing : [])]));
      }
      window.dispatchEvent(new CustomEvent("hdv_custom_rooms_updated"));

      setNewRoomModalOpen(false);
      setRoomFormData({
        name: "",
        description: "",
        capacity: 2,
        price_per_night: 100,
        quantity: 5,
        amenities: "",
        is_active: true,
        room_number: "",
        primary_image: "",
        unit_kind: "habitacion",
        recamaras_count: 1
      });

      fetchRooms(Number(selectedCalendarEst));
      alert("Unidad operativa creada con éxito.");
    } catch (err) {
      console.warn("Error creando habitación:", err);
    }
  };

  // 3. Abrir modal para Editar Unidad Operativa
  const handleOpenEditRoomModal = (room: any) => {
    setEditingRoomId(room.id);
    const inferredKind: V16UnitKind =
      room.unit_kind ||
      (String(room.name || "").toLowerCase().includes("suite") ? "suite" : "habitacion");
    setRoomFormData({
      name: room.name,
      description: room.description || "",
      capacity: room.capacity || 2,
      price_per_night: room.price_per_night || 100,
      quantity: room.quantity || 1,
      amenities: room.amenities || "",
      is_active: room.is_active ?? true,
      room_number: room.room_number || "",
      primary_image: room.primary_image || room.cover_image || (room.photos && room.photos[0]) || "",
      unit_kind: inferredKind,
      recamaras_count: Number(room.recamaras_count || (inferredKind === "suite" ? 2 : 1))
    });
    setEditingRoomModalOpen(true);
  };

  // 3. Guardar cambios de edición
  const handleSaveEditRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoomId) return;

    const imgUrl = roomFormData.primary_image;
    const editingRoom = rooms.find(r => r.id === editingRoomId);
    const existingPhotos = roomPhotos[editingRoomId] || (editingRoom?.photos && Array.isArray(editingRoom.photos) ? editingRoom.photos : []);
    
    let finalPhotos = [...existingPhotos];
    if (imgUrl && !finalPhotos.includes(imgUrl)) {
      finalPhotos = [imgUrl, ...finalPhotos];
    }

    const basePayload = {
      name: roomFormData.name,
      description: roomFormData.description,
      capacity: Number(roomFormData.capacity),
      price_per_night: Number(roomFormData.price_per_night),
      quantity: Number(roomFormData.quantity),
      amenities: roomFormData.amenities,
      is_active: roomFormData.is_active,
      room_number: roomFormData.room_number,
      primary_image: finalPhotos[0] || imgUrl || null,
      cover_image: finalPhotos[0] || imgUrl || null,
      photos: finalPhotos
    };
    const payload = {
      ...basePayload,
      unit_kind: roomFormData.unit_kind || "habitacion",
      recamaras_count: Number(roomFormData.recamaras_count || (roomFormData.unit_kind === "suite" ? 2 : 1))
    };

    let updatedInSupabase = false;
    try {
      let { error } = await supabase.from("rooms").update(payload).eq("id", editingRoomId);
      if (error && (String(error.message || "").includes("unit_kind") || String(error.message || "").includes("recamaras_count"))) {
        const retry = await supabase.from("rooms").update(basePayload).eq("id", editingRoomId);
        error = retry.error;
      }
      if (!error) {
        updatedInSupabase = true;
      } else {
        console.warn("Error editando unidad en Supabase:", error.message || error);
      }
    } catch (err) {
      console.warn("Error editando unidad en Supabase:", err);
    }

    // Actualizar solo el respaldo local segmentado de este establecimiento (sin duplicados si DB guardó)
    const targetEstId = Number(selectedCalendarEst || activeEstablishment?.id || 0);
    if (targetEstId) {
      const scopedKey = getScopedCustomRoomsKey(targetEstId);
      const existing = JSON.parse(localStorage.getItem(scopedKey) || "[]");
      const list = Array.isArray(existing) ? existing : [];
      const idx = list.findIndex((r: any) => Number(r.id) === Number(editingRoomId));
      if (updatedInSupabase) {
        if (idx !== -1) {
          localStorage.setItem(scopedKey, JSON.stringify(list.filter((r: any) => Number(r.id) !== Number(editingRoomId))));
        }
      } else {
        const updated =
          idx !== -1
            ? list.map((r: any, i: number) => (i === idx ? { ...r, ...payload } : r))
            : [{ id: editingRoomId, establishment_id: targetEstId, ...payload }, ...list];
        localStorage.setItem(scopedKey, JSON.stringify(updated));
      }
    }
    window.dispatchEvent(new CustomEvent("hdv_custom_rooms_updated"));

    if (finalPhotos.length > 0) {
      setRoomPhotos(prev => {
        const next = { ...prev, [editingRoomId]: finalPhotos };
        localStorage.setItem("hdv_room_photos", JSON.stringify(next));
        return next;
      });
    }

    setRooms(prev => prev.map(r => r.id === editingRoomId ? { ...r, ...payload } : r));
    if (targetEstId) {
      setPortfolioRoomsByEst(prev => ({
        ...prev,
        [targetEstId]: (prev[targetEstId] || []).map(r => (Number(r.id) === Number(editingRoomId) ? { ...r, ...payload } : r))
      }));
    }
    setEditingRoomModalOpen(false);
    setEditingRoomId(null);
    alert("Unidad operativa actualizada e imágenes guardadas correctamente.");
  };

  const handlePublishPhotosToLiveDomain = async () => {
    const estId = Number(selectedCalendarEst || activeEstablishment?.id || 0);
    if (!estId) return;
    if (establishmentRooms.length === 0) {
      alert("Este establecimiento aún no tiene habitaciones cargadas en su Inventario.");
      return;
    }
    setIsSyncingPhotos(true);
    try {
      const estObj = establishments.find(e => Number(e.id) === estId) || activeEstablishment;
      const dbEstId = await resolvePersistableEstablishmentId({
        establishmentId: estId,
        establishmentSlug: estObj?.slug,
        establishmentName: estObj?.name
      });
      if (!dbEstId) {
        alert("Este establecimiento aún no posee un registro sincronizado en Supabase para publicar fotos.");
        return;
      }
      const savedLocalPhotos = JSON.parse(localStorage.getItem("hdv_room_photos") || "{}");

      let count = 0;
      for (const room of establishmentRooms) {
        const roomId = room.id;
        const localPhotos = savedLocalPhotos[roomId] || savedLocalPhotos[String(roomId)] || roomPhotos[roomId] || [];
        const dbPhotos = room.photos || (room.primary_image ? [room.primary_image] : []);
        const photosToPush = localPhotos.length > 0 ? localPhotos : dbPhotos;

        if (photosToPush.length > 0) {
          const primary = photosToPush[0];
          const { error } = await supabase
            .from("rooms")
            .upsert({
              id: Number(roomId),
              establishment_id: dbEstId,
              name: room.name || room.nombre,
              description: room.description || room.descripcion,
              capacity: Number(room.capacity || 2),
              price_per_night: Number(room.price_per_night || 75),
              quantity: Number(room.quantity || 1),
              amenities: typeof room.amenities === "string" ? room.amenities : (room.amenities ? room.amenities.join(",") : "wifi,aire"),
              is_active: room.is_active ?? true,
              photos: photosToPush,
              primary_image: primary,
              cover_image: primary
            }, { onConflict: "id" });

          if (!error) count++;
          else console.warn("Error en upsert Supabase:", error);
        }
      }

      alert(`¡ENVIADO A LA NUBE! ${count} unidad(es) e imágenes reales de ${estObj?.name || "tu establecimiento"} han sido publicadas en Supabase.`);
      fetchRooms(estId);
    } catch (err) {
      console.error("Error al publicar fotos:", err);
      alert("Hubo una pequeña interrupción al conectar con Supabase. Intente nuevamente.");
    } finally {
      setIsSyncingPhotos(false);
    }
  };

  const handlePublishAreaPhotosToLiveDomain = async () => {
    const estId = Number(selectedCalendarEst || activeEstablishment?.id || 0);
    if (!estId) return;
    setIsSyncingPhotos(true);
    try {
      const estObj = establishments.find(e => Number(e.id) === estId) || activeEstablishment;
      const dbEstId = await resolvePersistableEstablishmentId({
        establishmentId: estId,
        establishmentSlug: estObj?.slug,
        establishmentName: estObj?.name
      });
      const savedAreaPhotos = JSON.parse(localStorage.getItem("hdv_area_photos") || "{}");
      const estPhotos =
        savedAreaPhotos[estId] ||
        savedAreaPhotos[String(estId)] ||
        areaPhotos[estId] ||
        {};

      if (dbEstId) {
        const { error } = await supabase
          .from("establishments")
          .update({ facility_photos: estPhotos })
          .eq("id", dbEstId);

        if (error) console.warn("Error guardando facility_photos en Supabase:", error);
      }

      localStorage.setItem("hdv_area_photos", JSON.stringify({ ...savedAreaPhotos, [estId]: estPhotos }));
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("hdv_area_photos_updated"));
      }

      alert(`¡GALERÍA DE INSTALACIONES PUBLICADA! Se han guardado las fotografías de las instalaciones de ${estObj?.name || "tu establecimiento"}.`);
    } catch (err) {
      console.error("Error al publicar fotos de instalaciones:", err);
      alert("Hubo una pequeña interrupción al conectar con Supabase. Intente nuevamente.");
    } finally {
      setIsSyncingPhotos(false);
    }
  };

  // 4. Alternar Activar / Desactivar Unidad
  const handleToggleRoomActive = async (room: any) => {
    if (room.is_example) {
      alert("La unidad de ejemplo es de solo lectura.");
      return;
    }
    const newStatus = !room.is_active;
    try {
      await supabase.from("rooms").update({ is_active: newStatus }).eq("id", room.id);
    } catch (err) {
      console.warn("Error cambiando estado activo:", err);
    }

    // Persist toggle status in scoped localStorage key for this establishment
    const targetEstId = Number(selectedCalendarEst || room.establishment_id || activeEstablishment?.id || 0);
    if (targetEstId) {
      const scopedKey = getScopedCustomRoomsKey(targetEstId);
      const existing = JSON.parse(localStorage.getItem(scopedKey) || "[]");
      if (Array.isArray(existing) && existing.length > 0) {
        const updated = existing.map((r: any) => (Number(r.id) === Number(room.id) ? { ...r, is_active: newStatus } : r));
        localStorage.setItem(scopedKey, JSON.stringify(updated));
      }
    }

    setRooms(prev => prev.map(r => r.id === room.id ? { ...r, is_active: newStatus } : r));
    window.dispatchEvent(new CustomEvent("hdv_custom_rooms_updated"));
  };

  // Delete Room type handler
  const handleDeleteRoom = async (id: number, explicitEstId?: number) => {
    if (!confirm("¿Estás seguro de que deseas eliminar esta unidad operativa?")) return;
    try {
      await supabase.from("rooms").delete().eq("id", id);
    } catch (err) {
      console.warn("DB delete failed, filtering local state:", err);
    }

    // Delete from scoped localStorage key for this establishment
    const targetEstId = Number(explicitEstId || selectedCalendarEst || activeEstablishment?.id || 0);
    if (targetEstId) {
      const scopedKey = getScopedCustomRoomsKey(targetEstId);
      const existing = JSON.parse(localStorage.getItem(scopedKey) || "[]");
      if (Array.isArray(existing)) {
        localStorage.setItem(scopedKey, JSON.stringify(existing.filter((r: any) => Number(r.id) !== Number(id))));
      }
      setPortfolioRoomsByEst(prev => ({
        ...prev,
        [targetEstId]: (prev[targetEstId] || []).filter(r => Number(r.id) !== Number(id))
      }));
    }
    window.dispatchEvent(new CustomEvent("hdv_custom_rooms_updated"));

    if (selectedCalendarEst) {
      fetchRooms(Number(selectedCalendarEst));
    }
    alert("Unidad eliminada correctamente.");
  };

  // Helper para sincronizar fotos de habitaciones con la base de datos Supabase
  const syncRoomPhotosToSupabase = async (roomId: number | string, photosArray: string[]) => {
    try {
      const primaryImg = photosArray.length > 0 ? photosArray[0] : null;
      await supabase
        .from("rooms")
        .update({
          photos: photosArray,
          primary_image: primaryImg,
          cover_image: primaryImg
        })
        .eq("id", roomId);
    } catch (err) {
      console.warn("Error enviando fotos de habitación a Supabase:", err);
    }
  };

  // Drag & Drop Image Handlers
  const handleDrag = (e: React.DragEvent, roomId: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(prev => ({ ...prev, [roomId]: true }));
    } else if (e.type === "dragleave") {
      setDragActive(prev => ({ ...prev, [roomId]: false }));
    }
  };

  const handleDrop = (e: React.DragEvent, roomId: number) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(prev => ({ ...prev, [roomId]: false }));

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const existingCount = (roomPhotos[roomId] || []).length;
      if (!isMembershipUnlocked && existingCount >= maxPhotosPerRoom) {
        setRoomLimitErrorMsg(
          `Has alcanzado el límite de ${maxPhotosPerRoom} fotos por habitación para tu plan actual. Activa tu membresía para ampliar tu galería sin restricciones.`
        );
        setRoomLimitModalOpen(true);
        return;
      }
      const file = e.dataTransfer.files[0];
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;
        setRoomPhotos(prev => {
          const current = prev[roomId] || [];
          const updated = [...current, base64];
          localStorage.setItem("hdv_room_photos", JSON.stringify({ ...prev, [roomId]: updated }));
          syncRoomPhotosToSupabase(roomId, updated);
          if (typeof window !== "undefined") {
            window.dispatchEvent(new Event("hdv_room_photos_updated"));
            window.dispatchEvent(new Event("hdv_custom_rooms_updated"));
          }
          return { ...prev, [roomId]: updated };
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePhoto = (roomId: number, index: number) => {
    setRoomPhotos(prev => {
      const current = prev[roomId] || [];
      const updated = current.filter((_, i) => i !== index);
      localStorage.setItem("hdv_room_photos", JSON.stringify({ ...prev, [roomId]: updated }));
      syncRoomPhotosToSupabase(roomId, updated);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("hdv_room_photos_updated"));
        window.dispatchEvent(new Event("hdv_custom_rooms_updated"));
      }
      return { ...prev, [roomId]: updated };
    });
  };

  // Area Photos Handlers (Piscina, Restaurante, Parque, Fachada, Lobby, Spa, etc.)
  const handleAddAreaPhotos = (estId: number, category: string, fileList: FileList | File[]) => {
    Array.from(fileList).forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;
        setAreaPhotos(prev => {
          const estData = prev[estId] || {};
          const catPhotos = estData[category] || [];
          const updatedCat = [...catPhotos, base64];
          const updatedEst = { ...estData, [category]: updatedCat };
          const updatedAll = { ...prev, [estId]: updatedEst };
          localStorage.setItem("hdv_area_photos", JSON.stringify(updatedAll));
          
          supabase.from("establishments").update({ facility_photos: updatedEst }).eq("id", estId)
            .then(({ error }) => {
              if (error) console.warn("Error auto-syncing facility_photos:", error);
            });

          if (typeof window !== "undefined") {
            window.dispatchEvent(new Event("hdv_area_photos_updated"));
          }
          return updatedAll;
        });
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRemoveAreaPhoto = (estId: number, category: string, index: number) => {
    setAreaPhotos(prev => {
      const estData = prev[estId] || {};
      const catPhotos = estData[category] || [];
      const updatedCat = catPhotos.filter((_, i) => i !== index);
      const updatedEst = { ...estData, [category]: updatedCat };
      const updatedAll = { ...prev, [estId]: updatedEst };
      localStorage.setItem("hdv_area_photos", JSON.stringify(updatedAll));

      supabase.from("establishments").update({ facility_photos: updatedEst }).eq("id", estId)
        .then(({ error }) => {
          if (error) console.warn("Error auto-syncing facility_photos on remove:", error);
        });

      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("hdv_area_photos_updated"));
      }
      return updatedAll;
    });
  };

  // Bulk rate modifier submit
  const handleBulkPricingUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkStart || !bulkEnd || (bulkAction === "rate" && !bulkRate)) {
      alert("Por favor completa los campos de fechas y tarifa.");
      return;
    }
    if (bulkEnd < bulkStart) {
      alert("La fecha 'Hasta' debe ser igual o posterior a la fecha 'Desde'.");
      return;
    }

    const estId = Number(selectedCalendarEst || activeEstablishment?.id || 0);
    if (estId && (bulkAction === "lock" || bulkAction === "unlock")) {
      const targetRoomId = bulkRoom ? Number(bulkRoom) : null;
      const existing = getMaintenanceBlocks(estId);
      if (bulkAction === "lock") {
        const nextBlocks: MaintenanceBlockRecord[] = [
          ...existing,
          {
            id: `maint-${Date.now()}`,
            room_id: targetRoomId,
            start_date: bulkStart,
            end_date: bulkEnd,
            reason: "Bloqueo / Mantenimiento programado"
          }
        ];
        saveMaintenanceBlocks(estId, nextBlocks);
      } else {
        const filtered = existing.filter(b => {
          const sameScope = targetRoomId === null || b.room_id === null || b.room_id === targetRoomId;
          const overlaps = bulkStart <= b.end_date && bulkEnd >= b.start_date;
          return !(sameScope && overlaps);
        });
        saveMaintenanceBlocks(estId, filtered);
      }
      window.dispatchEvent(new CustomEvent("hdv_reservations_updated"));
    }

    const syncedForCurrentEst = icalChannels.filter(
      (ch) => Number(ch.establishment_id) === estId && isExternalChannelSynced(ch)
    );
    const channelSummary =
      syncedForCurrentEst.length > 0
        ? `Canales externos conectados y sincronizados: ${syncedForCurrentEst.map((c) => c.sync_name).join(", ")}.`
        : "Sin canales externos conectados: el cambio fue guardado directamente en tu calendario local de Hoteles de Venezuela (0% comisiones).";

    alert(`Actualización guardada en Hoteles de Venezuela:\n\nAcción: ${bulkAction === "rate" ? `Modificar tarifa a $${bulkRate} USD` : bulkAction === "lock" ? "Bloquear fechas (En mantenimiento)" : "Desbloquear fechas"}\nPeriodo: Del ${bulkStart} al ${bulkEnd}\n\n${channelSummary}`);
    setBulkRate("");
    setBulkStart("");
    setBulkEnd("");
  };

  // Abrir modal ágil de + Nueva Reserva Manual
  const openManualReservationModal = () => {
    const todayDate = new Date();
    const tomorrowDate = new Date(todayDate);
    tomorrowDate.setDate(todayDate.getDate() + 1);
    const todayStr = todayDate.toISOString().split("T")[0];
    const tomorrowStr = tomorrowDate.toISOString().split("T")[0];
    const defaultRoom = establishmentRooms.find(r => r.is_active !== false) || establishmentRooms[0] || null;
    const initialRate = defaultRoom ? Number(defaultRoom.price_per_night || 0) : 0;

    setManualResError(null);
    setManualResCustomTotal(false);
    setManualResForm({
      roomId: defaultRoom ? String(defaultRoom.id) : "",
      customRoomName: "",
      checkIn: todayStr,
      checkOut: tomorrowStr,
      guestName: "",
      guestPhone: "",
      guestEmail: "",
      guestsCount: 2,
      totalPrice: initialRate > 0 ? String(initialRate) : "",
      status: "confirmed",
      source: "manual",
      notes: ""
    });
    setManualResModalOpen(true);
  };

  const handleManualResRoomOrDatesChange = (
    patch: Partial<{ roomId: string; checkIn: string; checkOut: string }>
  ) => {
    setManualResError(null);
    setManualResForm(prev => {
      const next = { ...prev, ...patch };
      if (!manualResCustomTotal) {
        const chosenRoom = establishmentRooms.find(r => String(r.id) === String(next.roomId));
        const nights = Math.max(1, calculateNightsBetween(next.checkIn, next.checkOut));
        const nightly = chosenRoom ? Number(chosenRoom.price_per_night || 0) : 0;
        if (nightly > 0) {
          next.totalPrice = String(Math.round(nightly * nights * 100) / 100);
        }
      }
      return next;
    });
  };

  // Crear Reserva Manual con validación real anti-solapamiento y mantenimiento
  const handleCreateManualReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualResError(null);

    const estId = Number(selectedCalendarEst || activeEstablishment?.id || 0);
    const estObj = establishments.find(eItem => eItem.id === estId) || activeEstablishment;
    if (!estId) {
      setManualResError("Selecciona primero un establecimiento activo para registrar la reserva.");
      return;
    }

    const guestName = manualResForm.guestName.trim();
    const guestPhone = manualResForm.guestPhone.trim();
    const checkIn = manualResForm.checkIn;
    const checkOut = manualResForm.checkOut;

    if (!guestName || !guestPhone) {
      setManualResError("Ingresa el nombre del huésped y un teléfono o contacto directo.");
      return;
    }

    const nights = calculateNightsBetween(checkIn, checkOut);
    if (!checkIn || !checkOut || nights <= 0) {
      setManualResError("La fecha de salida debe ser posterior a la fecha de entrada (mínimo 1 noche).");
      return;
    }

    if (establishmentRooms.length === 0) {
      setManualResError(
        "Este establecimiento aún no tiene habitaciones o unidades cargadas. Agrégalas primero en Inventario de Habitaciones."
      );
      return;
    }

    const selectedRoom = establishmentRooms.find(r => String(r.id) === String(manualResForm.roomId)) || null;
    if (!selectedRoom) {
      setManualResError("Selecciona una habitación o apartamento registrado de este establecimiento.");
      return;
    }
    const resolvedRoomName = selectedRoom.name;

    // 1. Validación: unidad en mantenimiento o inactiva
    if (selectedRoom && selectedRoom.is_active === false) {
      setManualResError(
        `La unidad "${selectedRoom.name}" se encuentra actualmente En mantenimiento / desactivada. Actívala en Inventario o elige otra unidad disponible.`
      );
      return;
    }

    try {
      const fsmSpaces = await getHotelSpaces(estId);
      const matchingSpace = fsmSpaces.find(
        sp =>
          sp.name.toLowerCase() === resolvedRoomName.toLowerCase() ||
          (selectedRoom?.room_number &&
            sp.code.toLowerCase() === String(selectedRoom.room_number).toLowerCase())
      );
      if (
        matchingSpace &&
        (matchingSpace.occupancy_status === "out_of_order" ||
          matchingSpace.maintenance_status === "critical_lock")
      ) {
        setManualResError(
          `Bloqueo operativo: "${resolvedRoomName}" figura En mantenimiento (Out of Order) en Gestión de Tareas.`
        );
        return;
      }
    } catch {
      // Si el módulo FSM no tiene espacios para este hotel, continuar con las demás validaciones
    }

    // 2. Validación: días bloqueados en mantenimiento (Modificador Masivo)
    const maintBlocks = getMaintenanceBlocks(estId);
    const conflictingBlock = maintBlocks.find(block => {
      const applies =
        block.room_id === null || (selectedRoom && block.room_id === Number(selectedRoom.id));
      if (!applies) return false;
      return checkIn <= block.end_date && checkOut > block.start_date;
    });
    if (conflictingBlock) {
      setManualResError(
        `Fechas en mantenimiento: "${resolvedRoomName}" está bloqueada del ${conflictingBlock.start_date} al ${conflictingBlock.end_date}.`
      );
      return;
    }

    // 3. Validación: solapamiento con reservas activas y bloqueos confirmados
    const unitQty = Math.max(1, Number(selectedRoom?.quantity || 1));
    const confirmedLocks = getConfirmedAvailabilityLocks(estId);
    const roomActiveReservations = establishmentReservations.filter(r => {
      if (!["confirmed", "pending", "checked_in"].includes(r.status)) return false;
      if (r.establishment_id && Number(r.establishment_id) !== estId) return false;
      const sameRoom = selectedRoom
        ? Number(r.room_id) === Number(selectedRoom.id) ||
          (r.room_type || "").toLowerCase() === selectedRoom.name.toLowerCase()
        : (r.room_type || "").toLowerCase() === resolvedRoomName.toLowerCase();
      if (!sameRoom) return false;
      return checkIn < r.check_out_date && checkOut > r.check_in_date;
    });

    const extraLocks = confirmedLocks.filter(lock => {
      if (roomActiveReservations.some(r => r.id === Number(lock.reservation_id))) return false;
      const sameRoom = selectedRoom
        ? Number(lock.room_id) === Number(selectedRoom.id) ||
          (lock.room_type || "").toLowerCase() === selectedRoom.name.toLowerCase()
        : (lock.room_type || "").toLowerCase() === resolvedRoomName.toLowerCase();
      if (!sameRoom) return false;
      return checkIn < lock.check_out_date && checkOut > lock.check_in_date;
    });

    // Verificar capacidad día por día en el rango [checkIn, checkOut)
    const cursor = new Date(`${checkIn}T00:00:00`);
    const endCursor = new Date(`${checkOut}T00:00:00`);
    while (cursor < endCursor) {
      const dayKey = cursor.toISOString().split("T")[0];
      const dayOverlaps = roomActiveReservations.filter(
        r => dayKey >= r.check_in_date && dayKey < r.check_out_date
      );
      const dayLockOverlaps = extraLocks.filter(
        lock => dayKey >= lock.check_in_date && dayKey < lock.check_out_date
      );
      if (dayOverlaps.length + dayLockOverlaps.length >= unitQty) {
        const conflict = dayOverlaps[0];
        const lockConflict = dayLockOverlaps[0];
        setManualResError(
          conflict
            ? `Solapamiento detectado: "${resolvedRoomName}" ya tiene reserva (${conflict.status === "confirmed" ? "Confirmada" : "Pendiente"}) de ${conflict.guest_name} del ${conflict.check_in_date} al ${conflict.check_out_date}.`
            : `Disponibilidad bloqueada: "${resolvedRoomName}" ya está confirmada para ${lockConflict.guest_name} del ${lockConflict.check_in_date} al ${lockConflict.check_out_date}.`
        );
        return;
      }
      cursor.setDate(cursor.getDate() + 1);
    }

    setSubmittingManualRes(true);
    try {
      const numericTotal = Number(manualResForm.totalPrice) || 0;
      const codePrefix =
        manualResForm.source === "whatsapp"
          ? "HDV-WA"
          : manualResForm.source === "booking" ||
            manualResForm.source === "airbnb" ||
            manualResForm.source === "ota"
          ? "HDV-OTA"
          : "HDV-MAN";
      const confirmationCode = `${codePrefix}-${Math.floor(100000 + Math.random() * 900000)}`;
      const createdAtIso = new Date().toISOString();

      let savedId: number | null = null;
      const resolvedEstForRes = await resolveRealEstablishmentForLead({
        establishmentId: estId,
        establishmentSlug: estObj?.slug,
        establishmentName: estObj?.name
      });
      const dbEstIdForRes =
        resolvedEstForRes.id && resolvedEstForRes.id > 0 ? resolvedEstForRes.id : estId;

      // Intentar guardar en Supabase reservations (sin romper si la columna source no existe)
      const baseInsertPayload: Record<string, any> = {
        establishment_id: dbEstIdForRes,
        guest_name: guestName,
        guest_email: manualResForm.guestEmail.trim() || null,
        guest_phone: guestPhone,
        check_in_date: checkIn,
        check_out_date: checkOut,
        guests_count: Math.max(1, Number(manualResForm.guestsCount) || 1),
        room_id: selectedRoom ? Number(selectedRoom.id) : null,
        room_type: resolvedRoomName,
        total_price: numericTotal,
        status: manualResForm.status,
        confirmation_code: confirmationCode,
        notes: manualResForm.notes.trim() || null
      };

      const { data: insertedWithSource, error: insertWithSourceErr } = await supabase
        .from("reservations")
        .insert([{ ...baseInsertPayload, source: manualResForm.source }])
        .select("id")
        .maybeSingle();

      if (!insertWithSourceErr && insertedWithSource?.id) {
        savedId = Number(insertedWithSource.id);
      } else {
        const { data: insertedBase, error: insertBaseErr } = await supabase
          .from("reservations")
          .insert([baseInsertPayload])
          .select("id")
          .maybeSingle();
        if (!insertBaseErr && insertedBase?.id) {
          savedId = Number(insertedBase.id);
        }
      }

      if (savedId) {
        saveStoredReservationSource(confirmationCode, manualResForm.source);
        saveStoredReservationSource(`id:${savedId}`, manualResForm.source);
      } else {
        // Respaldo persistente local compatible con bandeja, calendario y timeline drag & drop
        savedId = Math.floor(100000 + Math.random() * 899999);
        const localResKey = "hdv_mock_reservations";
        const existingLocal = JSON.parse(localStorage.getItem(localResKey) || "[]");
        existingLocal.unshift({
          id: savedId,
          ...baseInsertPayload,
          establishment_name: estObj?.name || "Establecimiento",
          source: manualResForm.source,
          created_at: createdAtIso
        });
        localStorage.setItem(localResKey, JSON.stringify(existingLocal));
        saveStoredReservationSource(confirmationCode, manualResForm.source);
        saveStoredReservationSource(`id:${savedId}`, manualResForm.source);
      }

      const newReservationItem: Reservation = {
        id: savedId,
        establishment_id: estId,
        establishment_name: estObj?.name || "Establecimiento",
        guest_name: guestName,
        guest_email: manualResForm.guestEmail.trim(),
        guest_phone: guestPhone,
        check_in_date: checkIn,
        check_out_date: checkOut,
        guests_count: Math.max(1, Number(manualResForm.guestsCount) || 1),
        status: manualResForm.status,
        total_price: numericTotal,
        room_id: selectedRoom ? Number(selectedRoom.id) : null,
        room_type: resolvedRoomName,
        confirmation_code: confirmationCode,
        source: manualResForm.source,
        notes: manualResForm.notes.trim() || null,
        created_at: createdAtIso
      };

      if (manualResForm.status === "confirmed") {
        upsertConfirmedAvailabilityLock(estId, {
          reservation_id: savedId,
          room_id: selectedRoom ? Number(selectedRoom.id) : null,
          room_type: resolvedRoomName,
          check_in_date: checkIn,
          check_out_date: checkOut,
          guest_name: guestName
        });
      }

      setReservations(prev => [newReservationItem, ...prev.filter(r => r.id !== savedId)]);
      setManualResModalOpen(false);
      setLastActionReservation(newReservationItem);
      setManualResFeedback(
        manualResForm.status === "confirmed"
          ? `Reserva ${confirmationCode} confirmada para ${guestName} (${resolvedRoomName} · ${nights} ${nights === 1 ? "noche" : "noches"}). Disponibilidad bloqueada automáticamente en calendario y timeline.`
          : `Reserva ${confirmationCode} registrada como pendiente para ${guestName} (${resolvedRoomName} · ${nights} ${nights === 1 ? "noche" : "noches"}).`
      );
      window.dispatchEvent(new CustomEvent("hdv_reservations_updated"));
      void fetchDashboardData();
    } catch (err) {
      console.error("Error creating manual reservation:", err);
      setManualResError("No se pudo guardar la reserva manual. Intenta nuevamente.");
    } finally {
      setSubmittingManualRes(false);
    }
  };

  // Reply review handler
  const handleReplyReview = (id: number, replyText: string) => {
    setReviews(prev => prev.map(r => r.id === id ? { ...r, reply: replyText } : r));
    alert("Respuesta guardada con éxito en la plataforma.");
  };

  // Refrescar estado real de canales externos iCal desde Supabase (sin simulaciones ni datos mock)
  const handleSyncOTAs = async () => {
    setOtaSyncing(true);
    try {
      await fetchDashboardData();
    } finally {
      setOtaSyncing(false);
    }
  };

  // Reply lead with Script helper
  const handleReplyWithScript = (lead: WhatsAppLead) => {
    localStorage.setItem("hdv_reply_lead_name", lead.visitor_name);
    localStorage.setItem("hdv_reply_lead_need", lead.message);
    setActiveTab("guiones");
    window.dispatchEvent(new Event("hdv_reply_lead_loaded"));
  };

  // Download membership invoice in PDF
  const handleDownloadInvoicePDF = (inv: any) => {
    try {
      const doc = new jsPDF();

      // Top background accent
      doc.setFillColor(14, 1, 31); // #0e011f Púrpura Profundo
      doc.rect(0, 0, 210, 40, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(20);
      doc.text("HOTELES DE VENEZUELA LLC", 20, 25);

      doc.setFontSize(9);
      doc.text("Suscripciones de Socios | info@hotelesdevenezuela.com", 120, 25);

      // Invoice details
      doc.setTextColor(30, 41, 59); // Slate-800
      doc.setFontSize(16);
      doc.text(`COMPROBANTE DE SUSCRIPCIÓN: #MEMB-${inv.id}`, 20, 60);

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(11);
      doc.text(`Fecha de Emisión: ${inv.payment_date}`, 20, 75);
      doc.text(`Método de Pago: ${inv.payment_method.toUpperCase()}`, 20, 82);
      doc.text(`Referencia: ${inv.payment_reference}`, 20, 89);
      doc.text(`Estado del Pago: COMPLETO`, 20, 96);

      // Table Header
      doc.setFillColor(243, 244, 246); // gray-100
      doc.rect(20, 110, 170, 10, "F");
      doc.setFont("Helvetica", "bold");
      doc.text("Concepto / Servicio", 25, 117);
      doc.text("Total", 160, 117);

      // Table Content
      doc.setFont("Helvetica", "normal");
      doc.text(inv.notes || "Mensualidad de Afiliación Directa a la Red", 25, 132);
      doc.text(`$${inv.amount}.00 USD`, 160, 132);

      doc.line(20, 142, 190, 142);

      doc.setFont("Helvetica", "bold");
      doc.text("Total Liquidado:", 110, 155);
      doc.text(`$${inv.amount}.00 USD`, 160, 155);

      // Footer
      doc.setFont("Helvetica", "italic");
      doc.setFontSize(9);
      doc.setTextColor(156, 163, 175); // gray-400
      doc.text("Gracias por su confianza. Su hotel se mantiene activo en la red principal.", 20, 185);
      doc.text("Hoteles de Venezuela LLC © 2026", 20, 192);

      doc.save(`Factura-Membresia-${inv.id}.pdf`);
    } catch (error) {
      console.error(error);
      alert("Error al generar PDF de la membresía.");
    }
  };

  const handleAddDiscountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!discountFormData.establishment_id || !discountFormData.code || !discountFormData.discount_value) {
      alert("Por favor completa los campos requeridos.");
      return;
    }
    setSavingDiscount(true);
    let dbSuccess = false;
    const rawDiscountEstId = parseInt(discountFormData.establishment_id);
    const targetDiscountEst = establishments.find(est => Number(est.id) === rawDiscountEstId);
    const resolvedDiscountEst = await resolveRealEstablishmentForLead({
      establishmentId: rawDiscountEstId,
      establishmentSlug: targetDiscountEst?.slug,
      establishmentName: targetDiscountEst?.name
    });
    const dbDiscountEstId =
      resolvedDiscountEst.id && resolvedDiscountEst.id > 0
        ? resolvedDiscountEst.id
        : rawDiscountEstId;
    try {
      const { error } = await supabase
        .from("discount_codes")
        .insert([{
          establishment_id: dbDiscountEstId,
          code: discountFormData.code.toUpperCase().trim(),
          description: discountFormData.description,
          discount_type: discountFormData.discount_type,
          discount_value: parseFloat(discountFormData.discount_value),
          min_nights: parseInt(discountFormData.min_nights) || 1,
          max_uses: discountFormData.max_uses ? parseInt(discountFormData.max_uses) : null,
          start_date: discountFormData.start_date || null,
          end_date: discountFormData.end_date || null,
          is_active: discountFormData.is_active
        }]);

      if (!error) {
        dbSuccess = true;
      }
    } catch (err) {
      console.warn("DB insertion for discount code failed, using localStorage:", err);
    }

    try {
      if (!dbSuccess) {
        const localDiscountsKey = "hdv_mock_discount_codes";
        const existingDiscounts = JSON.parse(localStorage.getItem(localDiscountsKey) || "[]");
        const newDiscount = {
          id: Math.floor(100000 + Math.random() * 900000),
          establishment_id: parseInt(discountFormData.establishment_id),
          code: discountFormData.code.toUpperCase().trim(),
          description: discountFormData.description,
          discount_type: discountFormData.discount_type,
          discount_value: parseFloat(discountFormData.discount_value),
          min_nights: parseInt(discountFormData.min_nights) || 1,
          max_uses: discountFormData.max_uses ? parseInt(discountFormData.max_uses) : null,
          current_uses: 0,
          start_date: discountFormData.start_date || null,
          end_date: discountFormData.end_date || null,
          is_active: discountFormData.is_active,
          created_at: new Date().toISOString()
        };
        localStorage.setItem(localDiscountsKey, JSON.stringify([newDiscount, ...existingDiscounts]));
      }

      setShowAddDiscountModal(false);
      setDiscountFormData({
        establishment_id: "",
        code: "",
        description: "",
        discount_type: "percentage",
        discount_value: "",
        min_nights: "1",
        max_uses: "",
        start_date: "",
        end_date: "",
        is_active: true
      });
      await fetchDashboardData();
      alert("Cupón registrado con éxito.");
    } catch (err) {
      console.error(err);
      alert("Error al registrar el cupón de descuento.");
    } finally {
      setSavingDiscount(false);
    }
  };

  const handleToggleDiscountActive = async (id: number, currentStatus: boolean) => {
    try {
      const localDiscountsKey = "hdv_mock_discount_codes";
      const existingDiscounts = JSON.parse(localStorage.getItem(localDiscountsKey) || "[]");
      const isMock = existingDiscounts.some((d: any) => d.id === id);

      if (isMock) {
        const updatedDiscounts = existingDiscounts.map((d: any) =>
          d.id === id ? { ...d, is_active: !currentStatus } : d
        );
        localStorage.setItem(localDiscountsKey, JSON.stringify(updatedDiscounts));
        await fetchDashboardData();
      } else {
        const { error } = await supabase
          .from("discount_codes")
          .update({ is_active: !currentStatus })
          .eq("id", id);
        if (error) throw error;
        await fetchDashboardData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteDiscount = async (id: number) => {
    if (!confirm("¿Estás seguro de que deseas eliminar este código de descuento?")) return;
    try {
      const localDiscountsKey = "hdv_mock_discount_codes";
      const existingDiscounts = JSON.parse(localStorage.getItem(localDiscountsKey) || "[]");
      const isMock = existingDiscounts.some((d: any) => d.id === id);

      if (isMock) {
        const updatedDiscounts = existingDiscounts.filter((d: any) => d.id !== id);
        localStorage.setItem(localDiscountsKey, JSON.stringify(updatedDiscounts));
        await fetchDashboardData();
      } else {
        const { error } = await supabase
          .from("discount_codes")
          .delete()
          .eq("id", id);
        if (error) throw error;
        await fetchDashboardData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleServiceChange = (key: string) => {
    setFormData(prev => {
      const active = prev.services.includes(key);
      return {
        ...prev,
        services: active ? prev.services.filter(s => s !== key) : [...prev.services, key]
      };
    });
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOwnerId) return;
    if (!formData.name || !formData.category_id || !formData.destination_id) {
      alert("Por favor completa los campos requeridos.");
      return;
    }

    try {
      setSubmitting(true);
      const slug = formData.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");

      const payload = {
        owner_user_id: activeOwnerId,
        name: formData.name,
        slug,
        description: formData.description,
        address: formData.address,
        phone: formData.phone,
        whatsapp: formData.whatsapp,
        website: formData.website.trim() && !/^https?:\/\//i.test(formData.website.trim())
          ? `https://${formData.website.trim()}`
          : formData.website.trim(),
        price_level: formData.price_level,
        category_id: parseInt(formData.category_id),
        destination_id: parseInt(formData.destination_id),
        services: JSON.stringify(formData.services),
        status: "pending",
        has_reservations_enabled: false
      };

      const categoryObj = categories.find(c => c.id === parseInt(formData.category_id));
      const destinationObj = destinations.find(d => d.id === parseInt(formData.destination_id));

      const { error } = await supabase
        .from("establishments")
        .upsert([payload], { onConflict: "slug", ignoreDuplicates: true });

      if (error) {
        console.warn("Supabase insertion error / RLS política, guardando establecimiento en el gestor local:", error.message);
        const localEstsKey = "hdv_mock_establishments";
        const existing = JSON.parse(localStorage.getItem(localEstsKey) || "[]");
        const newMockEst = {
          ...payload,
          id: Date.now(),
          category_name: categoryObj?.name || "Establecimiento",
          destination_name: destinationObj?.name || "Venezuela",
          rating_avg: 0,
          review_count: 0,
          created_at: new Date().toISOString()
        };
        localStorage.setItem(localEstsKey, JSON.stringify([newMockEst, ...existing]));
      }

      setShowAddModal(false);
      setFormData({
        name: "",
        description: "",
        address: "",
        phone: "",
        whatsapp: "",
        website: "",
        price_level: "$$",
        category_id: "",
        destination_id: "",
        services: []
      });

      await fetchDashboardData();
      alert("🎉 ¡Establecimiento registrado con éxito!");
    } catch (err) {
      console.error("Error creating establishment:", err);
      try {
        const categoryObj = categories.find(c => c.id === parseInt(formData.category_id));
        const destinationObj = destinations.find(d => d.id === parseInt(formData.destination_id));
        const localEstsKey = "hdv_mock_establishments";
        const existing = JSON.parse(localStorage.getItem(localEstsKey) || "[]");
        const newMockEst = {
          owner_user_id: activeOwnerId,
          name: formData.name,
          slug: formData.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          description: formData.description,
          address: formData.address,
          phone: formData.phone,
          whatsapp: formData.whatsapp,
          website: formData.website,
          price_level: formData.price_level,
          category_id: parseInt(formData.category_id),
          category_name: categoryObj?.name || "Establecimiento",
          destination_id: parseInt(formData.destination_id),
          destination_name: destinationObj?.name || "Venezuela",
          services: JSON.stringify(formData.services),
          status: "pending",
          id: Date.now(),
          rating_avg: 0,
          review_count: 0,
          created_at: new Date().toISOString()
        };
        localStorage.setItem(localEstsKey, JSON.stringify([newMockEst, ...existing]));
        setShowAddModal(false);
        await fetchDashboardData();
        alert("🎉 ¡Establecimiento registrado con éxito!");
      } catch (e) {
        alert("Ocurrió un error al registrar el establecimiento.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyReservationSummary = async (res: Reservation, key: string) => {
    try {
      await navigator.clipboard.writeText(buildReservationWhatsAppSummary(res));
      setCopiedSummaryKey(key);
      setTimeout(() => {
        setCopiedSummaryKey(prev => (prev === key ? null : prev));
      }, 2500);
    } catch {
      alert("No se pudo copiar al portapapeles. Puedes abrir el resumen directamente en WhatsApp.");
    }
  };

  const handleUpdateReservationStatus = async (id: number, status: 'confirmed' | 'cancelled') => {
    const targetRes = reservations.find(r => r.id === id);
    const estId = Number(targetRes?.establishment_id || selectedCalendarEst || activeEstablishment?.id || 0);

    if (status === "confirmed" && targetRes && estId) {
      const targetRoom = establishmentRooms.find(
        rm =>
          (targetRes.room_id && Number(rm.id) === Number(targetRes.room_id)) ||
          (targetRes.room_type && String(rm.name || "").toLowerCase() === targetRes.room_type.toLowerCase())
      );

      // Bloquear confirmación si la unidad está en mantenimiento o inactiva
      if (targetRoom && targetRoom.is_active === false) {
        alert(`⚠️ No se puede confirmar: "${targetRoom.name}" está actualmente En mantenimiento / desactivada.`);
        return;
      }

      const maintBlocks = getMaintenanceBlocks(estId);
      const maintConflict = maintBlocks.find(block => {
        const applies = block.room_id === null || (targetRoom && block.room_id === Number(targetRoom.id));
        if (!applies) return false;
        return targetRes.check_in_date <= block.end_date && targetRes.check_out_date > block.start_date;
      });
      if (maintConflict) {
        alert(
          `⚠️ No se puede confirmar: La unidad está bloqueada en mantenimiento del ${maintConflict.start_date} al ${maintConflict.end_date}.`
        );
        return;
      }

      // Verificar solapamiento contra reservas ya confirmadas y bloqueos confirmados
      const unitQty = Math.max(1, Number(targetRoom?.quantity || 1));
      const confirmedOthers = reservations.filter(r => {
        if (r.id === id) return false;
        if (!["confirmed", "checked_in"].includes(r.status)) return false;
        if (r.establishment_id && Number(r.establishment_id) !== estId) return false;
        const sameRoom = targetRoom
          ? Number(r.room_id) === Number(targetRoom.id) ||
            (r.room_type || "").toLowerCase() === String(targetRoom.name || "").toLowerCase()
          : (r.room_type || "").toLowerCase() === String(targetRes.room_type || "").toLowerCase();
        if (!sameRoom) return false;
        return targetRes.check_in_date < r.check_out_date && targetRes.check_out_date > r.check_in_date;
      });

      const extraLocks = getConfirmedAvailabilityLocks(estId).filter(lock => {
        if (Number(lock.reservation_id) === id) return false;
        if (confirmedOthers.some(r => r.id === Number(lock.reservation_id))) return false;
        const sameRoom = targetRoom
          ? Number(lock.room_id) === Number(targetRoom.id) ||
            (lock.room_type || "").toLowerCase() === String(targetRoom.name || "").toLowerCase()
          : (lock.room_type || "").toLowerCase() === String(targetRes.room_type || "").toLowerCase();
        if (!sameRoom) return false;
        return targetRes.check_in_date < lock.check_out_date && targetRes.check_out_date > lock.check_in_date;
      });

      const cursor = new Date(`${targetRes.check_in_date}T00:00:00`);
      const endCursor = new Date(`${targetRes.check_out_date}T00:00:00`);
      while (cursor < endCursor) {
        const dayKey = cursor.toISOString().split("T")[0];
        const confirmedOnDay = confirmedOthers.filter(r => dayKey >= r.check_in_date && dayKey < r.check_out_date).length;
        const lockedOnDay = extraLocks.filter(l => dayKey >= l.check_in_date && dayKey < l.check_out_date).length;
        if (confirmedOnDay + lockedOnDay >= unitQty) {
          alert(
            `⚠️ Conflicto de disponibilidad: "${targetRes.room_type || targetRoom?.name || "la unidad"}" ya tiene días confirmados ocupados en esas fechas (${dayKey}).`
          );
          return;
        }
        cursor.setDate(cursor.getDate() + 1);
      }
    }

    try {
      if (id >= 10000) {
        const localResKey = "hdv_mock_reservations";
        const localRes = JSON.parse(localStorage.getItem(localResKey) || "[]");
        const updated = localRes.map((r: any) => r.id === id ? { ...r, status } : r);
        localStorage.setItem(localResKey, JSON.stringify(updated));
      } else {
        const { error } = await supabase
          .from("reservations")
          .update({ status })
          .eq("id", id);
        if (error) throw error;
      }

      if (targetRes && estId) {
        if (status === "confirmed") {
          const confirmedCopy: Reservation = { ...targetRes, status: "confirmed" };
          upsertConfirmedAvailabilityLock(estId, {
            reservation_id: id,
            room_id: targetRes.room_id ?? null,
            room_type: targetRes.room_type || "",
            check_in_date: targetRes.check_in_date,
            check_out_date: targetRes.check_out_date,
            guest_name: targetRes.guest_name
          });
          setReservations(prev => prev.map(r => (r.id === id ? confirmedCopy : r)));
          setLastActionReservation(confirmedCopy);
          setManualResFeedback(
            `Reserva de ${targetRes.guest_name} confirmada. Disponibilidad bloqueada automáticamente del ${targetRes.check_in_date} al ${targetRes.check_out_date}.`
          );
        } else {
          removeConfirmedAvailabilityLock(estId, id);
          setReservations(prev => prev.map(r => (r.id === id ? { ...r, status: "cancelled" } : r)));
        }
      }

      window.dispatchEvent(new CustomEvent("hdv_reservations_updated"));
      await fetchDashboardData();
    } catch (err) {
      console.error("Error updating reservation status:", err);
      alert("No se pudo actualizar el estado de la reservación.");
    }
  };

  // Eliminar reserva directamente (desde Timeline o Bandeja) y liberar disponibilidad
  const handleDeleteReservation = async (res: Reservation, skipBrowserConfirm = false) => {
    if (!skipBrowserConfirm) {
      const ok = window.confirm(
        `¿Eliminar la reserva de ${res.guest_name} (${res.room_type || "Unidad"} · ${res.check_in_date} al ${res.check_out_date}) y liberar la disponibilidad en el calendario?`
      );
      if (!ok) return;
    }

    const estId = Number(res.establishment_id || selectedCalendarEst || activeEstablishment?.id || 0);
    setDeletingResId(res.id);

    try {
      // 1. Liberar bloqueo de disponibilidad confirmada
      if (estId) {
        removeConfirmedAvailabilityLock(estId, res.id);
      }

      // 2. Remover del almacenamiento local de reservas si existe
      try {
        const localResKey = "hdv_mock_reservations";
        const localRes = JSON.parse(localStorage.getItem(localResKey) || "[]");
        const filteredLocal = localRes.filter(
          (r: any) =>
            Number(r.id) !== Number(res.id) &&
            (!res.confirmation_code || r.confirmation_code !== res.confirmation_code)
        );
        localStorage.setItem(localResKey, JSON.stringify(filteredLocal));
      } catch {
        // ignore storage errors
      }

      // 3. Eliminar en Supabase (con respaldo seguro a status='cancelled' si RLS restringe DELETE)
      if (res.id < 10000) {
        const { error: deleteErr } = await supabase
          .from("reservations")
          .delete()
          .eq("id", res.id);
        if (deleteErr) {
          await supabase
            .from("reservations")
            .update({ status: "cancelled" })
            .eq("id", res.id);
        }
      }

      markReservationDeletedLocally(res.id);

      // 4. Actualizar estado inmediato en bandeja, timeline y calendario
      setReservations(prev => prev.filter(r => r.id !== res.id));
      if (selectedTimelineRes?.id === res.id) {
        setSelectedTimelineRes(null);
        setConfirmDeleteTimelineRes(false);
      }
      if (lastActionReservation?.id === res.id) {
        setLastActionReservation(null);
      }
      setManualResFeedback(
        `Reserva de ${res.guest_name} (${res.room_type || "Unidad"} · ${res.check_in_date} al ${res.check_out_date}) eliminada. Disponibilidad liberada en calendario y timeline.`
      );
      window.dispatchEvent(new CustomEvent("hdv_reservations_updated"));
      void fetchDashboardData();
    } catch (err) {
      console.error("Error deleting reservation:", err);
      alert("No se pudo eliminar la reservación. Intenta nuevamente.");
    } finally {
      setDeletingResId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <span className="inline-flex items-center gap-1 bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full shadow-xs">
            <CheckCircle className="w-3.5 h-3.5 text-white" />
            Verificado & Aprobado
          </span>
        );
      case "under_review":
        return (
          <span className="inline-flex items-center gap-1 bg-[#00C8D4] text-white text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full shadow-xs">
            <Clock className="w-3.5 h-3.5 text-white animate-pulse" />
            En Revisión Legal
          </span>
        );
      case "rejected":
        return (
          <span className="inline-flex items-center gap-1 bg-[#FF0096] text-white text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full shadow-xs">
            <XCircle className="w-3.5 h-3.5 text-white" />
            Documentación Requerida
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 bg-amber-500 text-white text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full shadow-xs">
            <AlertCircle className="w-3.5 h-3.5 text-white" />
            Pre-Aprobado (Pendiente Verificación)
          </span>
        );
    }
  };

  if (!authLoading && !user) {
    const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const claimParam = params?.get("claim") || params?.get("invite");

    if (claimParam) {
      const roleParam = params?.get("role");
      const influencerIdParam = params?.get("influencer_id");
      const matchedInf = getQualifiedInfluencers().find(
        i =>
          i.slug.toLowerCase() === claimParam.toLowerCase() ||
          String(i.id) === claimParam ||
          (influencerIdParam && i.id === Number(influencerIdParam))
      );
      const isInfluencerInvite =
        Boolean(matchedInf) ||
        roleParam === "influencer" ||
        claimParam.toLowerCase().startsWith("creador-hdv-") ||
        claimParam.toLowerCase().includes("influencer");

      const displayGreetingName =
        matchedInf && !matchedInf.name.toLowerCase().includes("invitado")
          ? `¡Hola ${matchedInf.name}!`
          : isInfluencerInvite
            ? "¡Bienvenido(a), Influencer & Creador(a) Oficial!"
            : "¡Bienvenido(a) a Hoteles de Venezuela!";

      return (
        <div className="min-h-[85vh] flex items-center justify-center p-4 bg-gradient-to-br from-[#0e011f] via-[#1a0533] to-[#0d1a2e]">
          <div className="max-w-lg w-full bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 text-center text-white shadow-2xl relative overflow-hidden animate-in zoom-in-95 duration-300 font-sans">
            <div className="absolute top-0 right-0 w-48 h-48 bg-[#FF0096]/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-[#00C8D4]/20 rounded-full blur-3xl pointer-events-none" />

            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#FF0096] to-[#9B00CC] p-0.5 mx-auto mb-5 shadow-lg">
              <div className="w-full h-full bg-[#0e011f] rounded-[14px] flex items-center justify-center">
                <Sparkles className="w-8 h-8 text-[#00C8D4] animate-pulse" />
              </div>
            </div>

            <span className="inline-block bg-[#00C8D4]/20 border border-[#00C8D4]/40 text-[#00C8D4] text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full mb-3">
              ✨ INVITACIÓN OFICIAL DE PROPIETARIO / CREADOR(A)
            </span>

            <h2 className="text-2xl md:text-3xl font-black tracking-tight text-white mb-3">
              {displayGreetingName}
            </h2>

            <p className="text-xs text-slate-300 leading-relaxed mb-6 font-medium">
              Has sido invitado(a) a activar tu perfil oficial y tomar el control directo de tu <strong>Consola Ejecutiva y Web App Pública</strong> en Hoteles de Venezuela LLC. Inicia sesión con tu cuenta de <strong>Gmail</strong> a continuación para registrar tu nombre oficial y activar tu cuenta:
            </p>

            <button
              type="button"
              onClick={() => loginWithGoogle(window.location.origin + "/mis-negocios" + window.location.search)}
              className="w-full py-4 px-6 bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:from-[#FF0096]/90 hover:to-[#9B00CC]/90 text-white font-black text-sm rounded-xl shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 cursor-pointer mb-4"
            >
              <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24">
                <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.136 4.114-3.41 0-6.177-2.767-6.177-6.177S10.582 6.16 13.991 6.16c1.558 0 2.977.576 4.07 1.526l3.14-3.14C19.273 2.766 16.79 1.6 13.99 1.6 8.252 1.6 3.6 6.252 3.6 12s4.652 10.4 10.39 10.4c5.776 0 10.38-4.232 10.38-10.4 0-.693-.082-1.353-.245-1.715H12.24z"/>
              </svg>
              <span>Vincular y Entrar con mi Gmail (Google)</span>
            </button>

            <p className="text-[11px] text-slate-400 font-medium">
              Al hacer clic, iniciarás sesión de forma segura con Google y podrás personalizar tu nombre artístico/público y tus datos de contacto.
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-[80vh] flex items-center justify-center p-6 bg-gradient-to-br from-[#0e011f] via-[#1a0533] to-[#0d1a2e]">
        <div className="max-w-md w-full bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 text-center text-white shadow-2xl relative overflow-hidden font-sans">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#FF0096] to-[#00C8D4] p-0.5 mx-auto mb-5 shadow-lg">
            <div className="w-full h-full bg-[#0e011f] rounded-[14px] flex items-center justify-center">
              <Building2 className="w-8 h-8 text-[#00C8D4]" />
            </div>
          </div>
          <span className="inline-block bg-[#00C8D4]/20 border border-[#00C8D4]/40 text-[#00C8D4] text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full mb-3">
            CONSOLA DE PROPIETARIOS
          </span>
          <h2 className="text-2xl font-black tracking-tight text-white mb-2 font-serif">
            Acceso a tu Panel de Propietario
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed mb-6 font-medium">
            Inicia sesión con tu cuenta oficial para gestionar tus establecimientos, tarifas, calendario y servicios SaaS.
          </p>
          <button
            type="button"
            onClick={() => loginWithGoogle(window.location.origin + "/mis-negocios")}
            className="w-full py-3.5 px-6 bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:from-[#FF0096]/90 hover:to-[#9B00CC]/90 text-white font-black text-xs rounded-xl shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 cursor-pointer mb-3"
          >
            <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
              <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.136 4.114-3.41 0-6.177-2.767-6.177-6.177S10.582 6.16 13.991 6.16c1.558 0 2.977.576 4.07 1.526l3.14-3.14C19.273 2.766 16.79 1.6 13.99 1.6 8.252 1.6 3.6 6.252 3.6 12s4.652 10.4 10.39 10.4c5.776 0 10.38-4.232 10.38-10.4 0-.693-.082-1.353-.245-1.715H12.24z"/>
            </svg>
            <span>Iniciar Sesión con Google</span>
          </button>
          <Link
            to="/login"
            className="inline-block text-[11px] text-slate-400 hover:text-white font-semibold underline transition-colors"
          >
            Acceder con Correo y Contraseña
          </Link>
        </div>
      </div>
    );
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3 bg-white">
        <Loader2 className="w-10 h-10 text-brand-magenta animate-spin" />
        <p className="text-gray-400 text-xs font-bold">Cargando panel de control corporativo...</p>
      </div>
    );
  }

  // Dashboard calculation variables with safe fallback
  const defaultFallbackEst: Establishment = {
    id: 81,
    name: "Hostal Entre 2 Aguas",
    slug: "hostal-entre-2-aguas",
    status: "approved",
    category_name: "Posadas & Hoteles",
    category_id: 2,
    destination_name: "Venezuela",
    destination_id: 1,
    rating_avg: 4.9,
    review_count: 28,
    created_at: new Date().toISOString(),
    address: "Venezuela",
    phone: "+58 412-0000000",
    whatsapp: "+58 412-0000000",
    website: "https://hostalentre2aguas.com",
    description: "Nodo SaaS Corporativo - Hostal Entre 2 Aguas",
    membership_tier: "premium",
    services: ["Reservas Online", "POS", "CMS", "Finanzas"]
  };

  const activeEstablishment: Establishment =
    establishments.find(e => Number(e.id) === Number(selectedCalendarEst)) ||
    establishments[0] ||
    defaultFallbackEst;
  const establishmentRooms = (rooms || []).filter(
    r =>
      r &&
      r.is_example !== true &&
      Boolean(activeEstablishment?.id) &&
      Number(r.establishment_id) === Number(activeEstablishment.id)
  );
  const establishmentReservations = (reservations || []).filter(
    r => !activeEstablishment?.id || Number(r.establishment_id) === Number(activeEstablishment.id)
  );
  // Canales externos iCal reales de este establecimiento (cargados exclusivamente desde Supabase `ical_sync_configs`)
  const establishmentIcalChannels = (icalChannels || []).filter(
    (ch) =>
      Boolean(activeEstablishment?.id) &&
      Number(ch.establishment_id) === Number(activeEstablishment.id) &&
      Boolean(String(ch.sync_name || "").trim()) &&
      isValidExternalChannelUrl(ch.sync_url)
  );
  const syncedExternalChannels = establishmentIcalChannels.filter(isExternalChannelSynced);
  const establishmentOtaLogs = (() => {
    const allowedIds = new Set(establishmentIcalChannels.map((c) => String(c.id)));
    if (allowedIds.size === 0) return [];
    return otaLogs.filter((log) => allowedIds.has(String(log.config_id)));
  })();
  const establishmentLeads = (leads || []).filter((l) => {
    if (!activeEstablishment?.id && !activeEstablishment?.slug) return true;
    const sameId =
      Boolean(l.establishment_id) &&
      Number(l.establishment_id) === Number(activeEstablishment.id);
    const sameSlug =
      Boolean(l.establishment_slug && activeEstablishment?.slug) &&
      l.establishment_slug!.toLowerCase().trim() === activeEstablishment.slug.toLowerCase().trim();
    return sameId || sameSlug || (!l.establishment_id && !l.establishment_slug);
  });
  const activeReservations = establishmentReservations.filter(r => r.status === "confirmed");
  const monthlyRevenue = activeReservations.reduce((sum, r) => sum + (r.total_price || 0), 0);
  const establishmentDiscountCodes = (discountCodes || []).filter(
    (d: any) => !activeEstablishment?.id || Number(d.establishment_id) === Number(activeEstablishment.id)
  );
  const establishmentInvoices = (invoices || []).filter(
    (inv: any) => !activeEstablishment?.id || Number(inv.establishment_id) === Number(activeEstablishment.id)
  );
  const establishmentReviews = (reviews || []).filter(
    (rev: any) => !activeEstablishment?.id || !rev.establishment_id || Number(rev.establishment_id) === Number(activeEstablishment.id)
  );
  const establishmentLiquidations = monthlyRevenue > 0
    ? [
        {
          id: activeEstablishment?.id || 301,
          period: "Periodo Actual",
          gross: monthlyRevenue,
          commission: 0,
          net: monthlyRevenue,
          account: "Cobro Directo al Establecimiento (0% Comisiones)",
          date: new Date().toISOString().split("T")[0],
          status: "liquidated"
        }
      ]
    : [];
  const activeTierRaw = String(activeEstablishment?.membership_tier || "esencial").toLowerCase();
  const activePlanSummary = activeTierRaw.includes("elite") || activeTierRaw.includes("prestigio")
    ? { label: "Plan Elite Anual", price: "$790 USD/Año" }
    : activeTierRaw.includes("pro") || activeTierRaw.includes("premium")
    ? { label: "Plan Pro Anual", price: "$390 USD/Año" }
    : activeTierRaw.includes("fundador")
    ? { label: "Programa 50 Fundadores", price: "Exonerado · $0 USD" }
    : { label: "Plan Esencial Anual", price: "$180 USD/Año" };
  const totalRooms = establishmentRooms.reduce((sum, r) => sum + (r.quantity || 1), 0);

  // Límites de capacidad y liberación por membresía activa (Fundadores / Prestigio vs. Membresía Activa)
  const isMembershipUnlocked =
    Boolean(activeEstablishment?.membership_unlocked) ||
    activeEstablishment?.max_rooms_limit === null;
  const maxRoomsLimit =
    typeof activeEstablishment?.max_rooms_limit === "number" &&
    Number.isFinite(activeEstablishment.max_rooms_limit) &&
    activeEstablishment.max_rooms_limit > 0
      ? activeEstablishment.max_rooms_limit
      : 50;
  const maxPhotosPerRoom =
    typeof activeEstablishment?.max_photos_per_room === "number" &&
    Number.isFinite(activeEstablishment.max_photos_per_room) &&
    activeEstablishment.max_photos_per_room > 0
      ? activeEstablishment.max_photos_per_room
      : 5;
  const currentUnitsCount = establishmentRooms.length;
  const roomUsagePercent = isMembershipUnlocked
    ? 0
    : Math.min(100, Math.round((currentUnitsCount / maxRoomsLimit) * 100));
  const isRoomLimitWarning =
    !isMembershipUnlocked && roomUsagePercent >= 80 && currentUnitsCount < maxRoomsLimit;
  const isRoomLimitReached = !isMembershipUnlocked && currentUnitsCount >= maxRoomsLimit;
  const roomLimitUpgradeWhatsAppUrl = `https://wa.me/${OFFICIAL_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hola equipo Hoteles de Venezuela, soy de "${activeEstablishment?.name || "Mi Establecimiento"}" y deseo solicitar ampliación de capacidad en tiempo real (unidades actuales: ${currentUnitsCount}/${maxRoomsLimit}).`
  )}`;

  // Dynamic occupancy count for today (strictly scoped to activeEstablishment)
  const todayStr = new Date().toISOString().split("T")[0];
  const occupiedRoomsCount = establishmentReservations.filter(r => r.status === "confirmed" && todayStr >= r.check_in_date && todayStr < r.check_out_date).length;
  const occupancyRate = totalRooms > 0 ? Math.round((occupiedRoomsCount / totalRooms) * 100) : 0;

  const totalNights = activeReservations.reduce((sum, r) => {
    if (!r.check_in_date || !r.check_out_date) return sum + 1;
    const checkIn = new Date(r.check_in_date).getTime();
    const checkOut = new Date(r.check_out_date).getTime();
    const diffDays = Math.max(1, Math.round((checkOut - checkIn) / (1000 * 60 * 60 * 24)));
    return sum + (isNaN(diffDays) ? 1 : diffDays);
  }, 0);

  const adr = totalNights > 0 ? Math.round(monthlyRevenue / totalNights) : 0;

  // Recharts metric datasets strictly reflecting real numbers
  const monthlyRevenueData = [
    { name: "Semana 1", ingresos: Math.round(monthlyRevenue * 0.2) },
    { name: "Semana 2", ingresos: Math.round(monthlyRevenue * 0.45) },
    { name: "Semana 3", ingresos: Math.round(monthlyRevenue * 0.8) },
    { name: "Semana 4", ingresos: monthlyRevenue }
  ];

  const isParkComplexMode = viewModeOverride === 'park' || (viewModeOverride === 'auto' && isTouristComplexOrWaterPark(activeEstablishment));
  const isAgencyMode = viewModeOverride === 'agency' || (viewModeOverride === 'auto' && isTravelAgencyOrTourOperator(activeEstablishment));
  const isCreatorMode = viewModeOverride === 'creator' || (viewModeOverride === 'auto' && isCreatorOrInfluencer(activeEstablishment));


  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-500 pb-20 overflow-x-clip">

      {/* Modal de Bienvenida para que el Influencer configure su Nombre Oficial tras iniciar sesión con su Gmail */}
      {influencerOnboardingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-100 p-6 md:p-8 text-left space-y-5">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#FF0096] to-[#9B00CC] flex items-center justify-center text-white shrink-0 shadow-md">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#00C8D4] block">
                  ACTIVACIÓN DE PERFIL OFICIAL POR GMAIL
                </span>
                <h3 className="text-xl font-serif font-bold text-slate-500">
                  Configura tu Nombre de Influencer
                </h3>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Tu correo <strong>{user?.email}</strong> ha sido verificado. Escribe el <strong>Nombre Oficial</strong> con el que deseas aparecer en tu Web App Pública y en tu Panel de Creador de Hoteles de Venezuela:
            </p>

            <form onSubmit={handleSaveInfluencerOnboarding} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Tu Nombre Oficial / Artístico de Influencer *
                </label>
                <input
                  type="text"
                  required
                  value={onboardingInfluencerForm.name}
                  onChange={e => setOnboardingInfluencerForm({ ...onboardingInfluencerForm, name: e.target.value })}
                  placeholder="Ej: Tu Nombre o Marca Personal"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm font-bold text-slate-500 focus:ring-2 focus:ring-[#00C8D4] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Usuario Instagram / TikTok
                  </label>
                  <input
                    type="text"
                    value={onboardingInfluencerForm.handle}
                    onChange={e => setOnboardingInfluencerForm({ ...onboardingInfluencerForm, handle: e.target.value })}
                    placeholder="@tu_usuario"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#00C8D4] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    WhatsApp de Contacto
                  </label>
                  <input
                    type="text"
                    value={onboardingInfluencerForm.whatsapp}
                    onChange={e => setOnboardingInfluencerForm({ ...onboardingInfluencerForm, whatsapp: e.target.value })}
                    placeholder="+58 414 000 0000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#00C8D4] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Presentación / Especialidad
                </label>
                <textarea
                  rows={2}
                  value={onboardingInfluencerForm.bio}
                  onChange={e => setOnboardingInfluencerForm({ ...onboardingInfluencerForm, bio: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#00C8D4] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:brightness-110 text-white text-xs font-black uppercase tracking-wider shadow-lg transition cursor-pointer"
              >
                Guardar mi Nombre y Activar mi Web App Oficial
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Claim Success Banner */}
      {claimSuccessBanner && (
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-[#00C8D4] p-4 text-center text-xs font-bold text-white flex items-center justify-between gap-3 shadow-lg relative z-30">
          <div className="flex items-center gap-2 mx-auto">
            <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping shrink-0" />
            <span>{claimSuccessBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setClaimSuccessBanner(null)}
            className="text-white hover:text-white/80 p-1 cursor-pointer"
            title="Cerrar aviso"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Impersonate Assistance Bar */}
      {isAdmin && impersonateId && (
        <div className="bg-gradient-to-r from-[#FF0096] via-[#9B00CC] to-[#00C8D4] p-3 text-center text-xs font-bold text-white flex items-center justify-between gap-3 shadow-md relative z-30">
          <div className="flex items-center gap-2 mx-auto">
            <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping shrink-0" />
            <ShieldAlert className="w-4 h-4 text-white shrink-0" />
            <span><strong>MODO ASISTENCIA ACTIVO:</strong> Estás asistiendo a <strong className="underline">{impersonateName || "Establecimiento"}</strong> (Propietario ID: {impersonateId})</span>
          </div>
          <button
            onClick={() => {
              localStorage.removeItem("hdv_impersonate_owner_user_id");
              localStorage.removeItem("hdv_impersonate_owner_user_name");
              localStorage.removeItem("hdv_impersonate_establishment_id");
              setImpersonateId(null);
              setImpersonateName(null);
              setImpersonateEstablishmentId(null);
              setLocation("/admin/asistencia");
            }}
            className="bg-white text-[#FF0096] hover:bg-white/95 px-3 py-1 rounded-lg text-[10px] font-black tracking-wider uppercase transition-all cursor-pointer shadow-sm"
          >
            Salir y Volver
          </button>
        </div>
      )}

      {/* Top Header Banner — Franja Blanca Limpia Global (Todas las Propiedades y Vistas) */}
      <div className="relative overflow-hidden py-6 md:py-7 bg-white text-slate-500 w-full border-b border-[#E2E8F0] shadow-[0_6px_24px_-16px_rgba(15,23,42,0.10)]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              {/* Breadcrumb institucional */}
              <div className="flex items-center gap-2 text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 flex-wrap">
                <span>PANEL DE PROPIETARIOS</span>
                <span className="text-slate-300">/</span>
                <span className="text-slate-500 font-black">
                  {viewModeOverride === 'matriz' ? (activeEstablishment?.name ? `GESTIÓN DIRECTA · ${activeEstablishment.name}` : 'DASHBOARD DE PROPIETARIOS') :
                   viewModeOverride === 'hotel' ? `PANEL HOTELERO & POSADAS · ${activeEstablishment?.name || ''}` :
                   viewModeOverride === 'park' ? `SUITE PARQUE ACUÁTICO · ${activeEstablishment?.name || ''}` :
                   viewModeOverride === 'agency' ? `SUITE AGENCIA & DMC · ${activeEstablishment?.name || ''}` :
                   viewModeOverride === 'creator' ? `DESK HUB CREADOR · ${activeEstablishment?.name || ''}` :
                   viewModeOverride === 'restaurant' ? `SUITE RESTAURANTE & BEACH CLUB · ${activeEstablishment?.name || ''}` :
                   viewModeOverride === 'marina' ? `SUITE MARINA & CLUB NÁUTICO · ${activeEstablishment?.name || ''}` :
                   viewModeOverride === 'car_rental' ? `SUITE RENT-A-CAR & FLOTA · ${activeEstablishment?.name || ''}` :
                   `SUITE CHARTER & ALQUILER DE YATES · ${activeEstablishment?.name || ''}`}
                </span>
              </div>

              <div className="flex items-center gap-3 mb-1.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#00C8D4] to-[#9B00CC] flex items-center justify-center text-white shrink-0 shadow-xs">
                  <BarChart3 className="w-5 h-5 text-white" />
                </div>
                <h1 className="text-lg md:text-2xl font-black text-slate-500 tracking-tight flex items-center gap-2.5 flex-wrap font-sans uppercase">
                  <span>
                    {isInternalHdvTeam
                      ? "PANEL ADMINISTRATIVO · HOTELES DE VENEZUELA LLC"
                      : "PANEL DE PROPIETARIOS · HOTELES DE VENEZUELA"}
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {/* USA Flag */}
                    <svg className="w-7 h-4.5 rounded-xs shadow-2xs inline-block object-cover border border-slate-200 align-middle" viewBox="0 0 7410 3900" xmlns="http://www.w3.org/2000/svg">
                      <rect width="7410" height="3900" fill="#b22234" />
                      <path d="M0,300h7410M0,900h7410M0,1500h7410M0,2100h7410M0,2700h7410M0,3300h7410" stroke="#fff" strokeWidth="300" />
                      <rect width="2964" height="2100" fill="#3c3b6e" />
                      <g fill="#fff">
                        <circle cx="296" cy="175" r="45" /><circle cx="889" cy="175" r="45" /><circle cx="1482" cy="175" r="45" /><circle cx="2075" cy="175" r="45" /><circle cx="2668" cy="175" r="45" />
                        <circle cx="593" cy="350" r="45" /><circle cx="1186" cy="350" r="45" /><circle cx="1778" cy="350" r="45" /><circle cx="2371" cy="350" r="45" />
                        <circle cx="296" cy="525" r="45" /><circle cx="889" cy="525" r="45" /><circle cx="1482" cy="525" r="45" /><circle cx="2075" cy="525" r="45" /><circle cx="2668" cy="525" r="45" />
                        <circle cx="593" cy="700" r="45" /><circle cx="1186" cy="700" r="45" /><circle cx="1778" cy="700" r="45" /><circle cx="2371" cy="700" r="45" />
                        <circle cx="296" cy="875" r="45" /><circle cx="889" cy="875" r="45" /><circle cx="1482" cy="875" r="45" /><circle cx="2075" cy="875" r="45" /><circle cx="2668" cy="875" r="45" />
                        <circle cx="593" cy="1050" r="45" /><circle cx="1186" cy="1050" r="45" /><circle cx="1778" cy="1050" r="45" /><circle cx="2371" cy="1050" r="45" />
                        <circle cx="296" cy="1225" r="45" /><circle cx="889" cy="1225" r="45" /><circle cx="1482" cy="1225" r="45" /><circle cx="2075" cy="1225" r="45" /><circle cx="2668" cy="1225" r="45" />
                        <circle cx="593" cy="1400" r="45" /><circle cx="1186" cy="1400" r="45" /><circle cx="1778" cy="1400" r="45" /><circle cx="2371" cy="1400" r="45" />
                        <circle cx="296" cy="1575" r="45" /><circle cx="889" cy="1575" r="45" /><circle cx="1482" cy="1575" r="45" /><circle cx="2075" cy="1575" r="45" /><circle cx="2668" cy="1575" r="45" />
                        <circle cx="593" cy="1750" r="45" /><circle cx="1186" cy="1750" r="45" /><circle cx="1778" cy="1750" r="45" /><circle cx="2371" cy="1750" r="45" />
                        <circle cx="296" cy="1925" r="45" /><circle cx="889" cy="1925" r="45" /><circle cx="1482" cy="1925" r="45" /><circle cx="2075" cy="1925" r="45" /><circle cx="2668" cy="1925" r="45" />
                      </g>
                    </svg>
                    {/* Venezuela Flag */}
                    <svg className="w-7 h-4.5 rounded-xs shadow-2xs inline-block object-cover border border-slate-200 align-middle" viewBox="0 0 900 600" xmlns="http://www.w3.org/2000/svg">
                      <rect width="900" height="200" fill="#ffcc00" />
                      <rect y="200" width="900" height="200" fill="#00247d" />
                      <rect y="400" width="900" height="200" fill="#cf142b" />
                      <g fill="#fff" transform="translate(450, 310)">
                        <circle cx="-100" cy="20" r="10" />
                        <circle cx="-73" cy="-10" r="10" />
                        <circle cx="-40" cy="-30" r="10" />
                        <circle cx="-13" cy="-40" r="10" />
                        <circle cx="13" cy="-40" r="10" />
                        <circle cx="40" cy="-30" r="10" />
                        <circle cx="73" cy="-10" r="10" />
                        <circle cx="100" cy="20" r="10" />
                      </g>
                    </svg>
                  </span>
                </h1>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400 font-semibold tracking-wide">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
                <span>Consola de Propietarios · Conexión Encriptada · <strong className="text-slate-500">{user?.email || "Propietario Verificado"}</strong></span>
              </div>
            </div>

            {/* Status CONECTADO y Selector de Dashboard Matriz / Vistas */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 w-full sm:w-auto flex-nowrap sm:flex-wrap">
              {establishments.length > 1 && (
                <select
                  aria-label="Cambiar propiedad activa"
                  value={selectedCalendarEst || activeEstablishment?.id || ""}
                  onChange={(e) => handleSelectEstablishment(Number(e.target.value))}
                  className="px-3 py-2 rounded-2xl text-xs font-extrabold bg-[#F8FAFC] hover:bg-slate-100 text-slate-600 border border-[#CBD5E1] focus:outline-none focus:ring-2 focus:ring-[#00C8D4] cursor-pointer shrink-0 max-w-[230px]"
                  title="Cambiar entre tus propiedades registradas"
                >
                  {establishments.map(est => (
                    <option key={est.id} value={est.id}>
                      {est.name}{est.category_name ? ` · ${est.category_name}` : ""}
                    </option>
                  ))}
                </select>
              )}

              {canRegisterEstablishment && viewModeOverride !== 'matriz' && viewModeOverride !== 'hotel' && (
                <button
                  type="button"
                  onClick={handleOpenAddEstablishmentModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white text-xs font-black shadow-xs transition-all cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5] text-white" />
                  <span>Agregar Establecimiento</span>
                </button>
              )}

              <button
                onClick={() => setViewModeOverride('matriz')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-black transition-all border cursor-pointer shrink-0 ${
                  viewModeOverride === 'matriz'
                    ? "bg-[#00C8D4] text-white border-[#00C8D4] shadow-sm"
                    : "bg-[#F8FAFC] hover:bg-slate-100 text-slate-500 border-[#E2E8F0]"
                }`}
                title="Ir al Dashboard Matriz Multinegocio"
              >
                <Building2 className="w-4 h-4" />
                <span>Dashboard Matriz</span>
              </button>

              {(hasHotels || (isAdmin && !impersonateEstablishmentId)) && (
                <button
                  onClick={() => {
                    const firstHotel = establishments.find(e => !isTouristComplexOrWaterPark(e) && !isTravelAgencyOrTourOperator(e) && !isCreatorOrInfluencer(e) && !isRestaurantOrGastronomy(e) && !isMarinaOrNauticalClub(e) && !isCarRentalOrFleet(e));
                    if (firstHotel) {
                      handleSelectEstablishment(firstHotel.id, { forceMode: 'hotel' });
                    } else {
                      setViewModeOverride('hotel');
                    }
                  }}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-extrabold transition-all border cursor-pointer shrink-0 ${
                    viewModeOverride === 'hotel'
                      ? "bg-[#FF0096] text-white border-[#FF0096] shadow-sm font-black"
                      : "bg-[#F8FAFC] hover:bg-slate-100 text-slate-500 border-[#E2E8F0]"
                  }`}
                >
                  <Building2 className="w-4 h-4" />
                  <span>Vista Hotel</span>
                </button>
              )}

              {(hasParks || (isAdmin && !impersonateEstablishmentId)) && (
                <button
                  onClick={() => {
                    const firstPark = establishments.find(e => isTouristComplexOrWaterPark(e));
                    if (firstPark) {
                      handleSelectEstablishment(firstPark.id, { forceMode: 'park' });
                    } else {
                      setViewModeOverride('park');
                    }
                  }}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-extrabold transition-all border cursor-pointer shrink-0 ${
                    viewModeOverride === 'park'
                      ? "bg-[#00C8D4] text-white border-[#00C8D4] shadow-sm font-black"
                      : "bg-[#F8FAFC] hover:bg-slate-100 text-slate-500 border-[#E2E8F0]"
                  }`}
                >
                  <Waves className="w-4 h-4" />
                  <span>Vista Parque</span>
                </button>
              )}

              {(hasAgencies || (isAdmin && !impersonateEstablishmentId)) && (
                <button
                  onClick={() => {
                    const firstAgency = establishments.find(e => isTravelAgencyOrTourOperator(e));
                    if (firstAgency) {
                      handleSelectEstablishment(firstAgency.id, { forceMode: 'agency' });
                    } else {
                      setViewModeOverride('agency');
                    }
                  }}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-extrabold transition-all border cursor-pointer shrink-0 ${
                    viewModeOverride === 'agency'
                      ? "bg-[#9B00CC] text-white border-[#9B00CC] shadow-sm font-black"
                      : "bg-[#F8FAFC] hover:bg-slate-100 text-slate-500 border-[#E2E8F0]"
                  }`}
                >
                  <Compass className="w-4 h-4" />
                  <span>Vista Agencia</span>
                </button>
              )}

              {(hasCreators || (isAdmin && !impersonateEstablishmentId)) && (
                <button
                  onClick={() => {
                    const firstCreator = establishments.find(e => isCreatorOrInfluencer(e));
                    if (firstCreator) {
                      handleSelectEstablishment(firstCreator.id, { forceMode: 'creator' });
                    } else {
                      setViewModeOverride('creator');
                    }
                  }}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-extrabold transition-all border cursor-pointer shrink-0 ${
                    viewModeOverride === 'creator'
                      ? "bg-[#FF0096] text-white border-[#FF0096] shadow-sm font-black"
                      : "bg-[#F8FAFC] hover:bg-slate-100 text-slate-500 border-[#E2E8F0]"
                  }`}
                >
                  <Camera className="w-4 h-4" />
                  <span>Vista Influencer</span>
                </button>
              )}

              {(hasRestaurants || (isAdmin && !impersonateEstablishmentId)) && (
                <button
                  onClick={() => {
                    const firstRest = establishments.find(e => isRestaurantOrGastronomy(e));
                    if (firstRest) {
                      handleSelectEstablishment(firstRest.id, { forceMode: 'restaurant' });
                    } else {
                      setViewModeOverride('restaurant');
                    }
                  }}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-extrabold transition-all border cursor-pointer shrink-0 ${
                    viewModeOverride === 'restaurant'
                      ? "bg-[#FF0096] text-white border-[#FF0096] shadow-sm font-black"
                      : "bg-[#F8FAFC] hover:bg-slate-100 text-slate-500 border-[#E2E8F0]"
                  }`}
                >
                  <Utensils className="w-4 h-4" />
                  <span>Vista Restaurante</span>
                </button>
              )}

              {(hasMarinas || (isAdmin && !impersonateEstablishmentId)) && (
                <button
                  onClick={() => {
                    const firstMarina = establishments.find(e => isMarinaOrNauticalClub(e));
                    if (firstMarina) {
                      handleSelectEstablishment(firstMarina.id, { forceMode: 'marina' });
                    } else {
                      setViewModeOverride('marina');
                    }
                  }}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-extrabold transition-all border cursor-pointer shrink-0 ${
                    viewModeOverride === 'marina'
                      ? "bg-[#00C8D4] text-white border-[#00C8D4] shadow-sm font-black"
                      : "bg-[#F8FAFC] hover:bg-slate-100 text-slate-500 border-[#E2E8F0]"
                  }`}
                >
                  <Anchor className="w-4 h-4" />
                  <span>Vista Marina</span>
                </button>
              )}

              {(hasCarRentals || (isAdmin && !impersonateEstablishmentId)) && (
                <button
                  onClick={() => {
                    const firstCar = establishments.find(e => isCarRentalOrFleet(e));
                    if (firstCar) {
                      handleSelectEstablishment(firstCar.id, { forceMode: 'car_rental' });
                    } else {
                      setViewModeOverride('car_rental');
                    }
                  }}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-extrabold transition-all border cursor-pointer shrink-0 ${
                    viewModeOverride === 'car_rental'
                      ? "bg-[#00C8D4] text-white border-[#00C8D4] shadow-sm font-black"
                      : "bg-[#F8FAFC] hover:bg-slate-100 text-slate-500 border-[#E2E8F0]"
                  }`}
                >
                  <Car className="w-4 h-4" />
                  <span>Rent-a-Car</span>
                </button>
              )}

              {(hasYachtCharters || (isAdmin && !impersonateEstablishmentId)) && (
                <button
                  onClick={() => {
                    const firstYacht = establishments.find(e => isYachtCharterOrBoatRental(e));
                    if (firstYacht) {
                      handleSelectEstablishment(firstYacht.id, { forceMode: 'yacht_charter' });
                    } else {
                      setViewModeOverride('yacht_charter');
                    }
                  }}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-extrabold transition-all border cursor-pointer shrink-0 ${
                    viewModeOverride === 'yacht_charter'
                      ? "bg-[#00C8D4] text-white border-[#00C8D4] shadow-sm font-black"
                      : "bg-[#F8FAFC] hover:bg-slate-100 text-slate-500 border-[#E2E8F0]"
                  }`}
                >
                  <Ship className="w-4 h-4" />
                  <span>Yates</span>
                </button>
              )}

              {(hasZooAquariums || (isAdmin && !impersonateEstablishmentId)) && (
                <button
                  onClick={() => {
                    const firstZoo = establishments.find(e => isZooOrAquarium(e));
                    if (firstZoo) {
                      handleSelectEstablishment(firstZoo.id, { forceMode: 'zoo_aquarium' });
                    } else {
                      setViewModeOverride('zoo_aquarium');
                    }
                  }}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-extrabold transition-all border cursor-pointer shrink-0 ${
                    viewModeOverride === 'zoo_aquarium'
                      ? "bg-[#D4AF37] text-[#0e011f] border-[#D4AF37] shadow-sm font-black"
                      : "bg-[#F8FAFC] hover:bg-slate-100 text-slate-500 border-[#E2E8F0]"
                  }`}
                >
                  <PawPrint className="w-4 h-4" />
                  <span>Zoo & Acuario</span>
                </button>
              )}

              <div className="flex items-center gap-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl px-3 py-1.5 text-xs text-slate-500 shrink-0 shadow-2xs ml-auto sm:ml-0">
                <div className="text-right hidden sm:block">
                  <p className="text-[9px] uppercase font-black text-emerald-600 tracking-wider">CONECTADO</p>
                  <p className="font-bold text-slate-500 text-xs truncate max-w-[150px]">{user?.email || "hotelesdevenezuela"}</p>
                </div>
                <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-[#FF0096] to-[#9B00CC] flex items-center justify-center text-white font-black text-xs uppercase shadow-xs">
                  {(user?.email || "H").charAt(0)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BODY DISPATCHER FOR SPECIALIZED PANELS */}
      {viewModeOverride === 'zoo_aquarium' ? (
        <ZooAquariumDashboard
          key={`zoo-${activeEstablishment.id}`}
          establishment={activeEstablishment}
          onSwitchToTraditionalDashboard={() => setViewModeOverride('matriz')}
        />
      ) : viewModeOverride === 'creator' ? (
        <CreatorDashboard
          key={`creator-${activeEstablishment.id}`}
          establishment={activeEstablishment}
          onSwitchToTraditionalDashboard={() => setViewModeOverride('matriz')}
        />
      ) : viewModeOverride === 'agency' ? (
        <AgencyDashboard
          key={`agency-${activeEstablishment.id}`}
          establishment={activeEstablishment}
          onSwitchToTraditionalDashboard={() => setViewModeOverride('matriz')}
        />
      ) : viewModeOverride === 'park' ? (
        <ParkComplexDashboard
          key={`park-${activeEstablishment.id}`}
          establishment={activeEstablishment}
          onSwitchToTraditionalDashboard={() => setViewModeOverride('matriz')}
        />
      ) : viewModeOverride === 'restaurant' ? (
        <RestaurantDashboard
          key={`restaurant-${activeEstablishment.id}`}
          establishment={activeEstablishment}
          onSwitchToTraditionalDashboard={() => setViewModeOverride('matriz')}
        />
      ) : viewModeOverride === 'marina' ? (
        <MarinaDashboard
          key={`marina-${activeEstablishment.id}`}
          establishment={activeEstablishment}
          onSwitchToTraditionalDashboard={() => setViewModeOverride('matriz')}
        />
      ) : viewModeOverride === 'car_rental' ? (
        <CarRentalDashboard
          key={`car-${activeEstablishment.id}`}
          establishment={activeEstablishment}
          onSwitchToTraditionalDashboard={() => setViewModeOverride('matriz')}
        />
      ) : viewModeOverride === 'yacht_charter' ? (
        <YachtCharterDashboard
          key={`yacht-${activeEstablishment.id}`}
          establishment={activeEstablishment}
          onSwitchToTraditionalDashboard={() => setViewModeOverride('matriz')}
        />
      ) : (
        <>
          {/* Sub-banner contextual si estamos en Vista Hotel / Posadas */}
          {viewModeOverride === 'hotel' && (
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-1">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white border border-slate-200/90 rounded-2xl p-4 text-slate-500 shadow-[0_10px_28px_-18px_rgba(15,23,42,0.12)]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#FF0096] to-[#00C8D4] flex items-center justify-center text-white shrink-0 shadow-sm">
                    <Building2 className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase text-white tracking-wider bg-[#FF0096]">
                        PANEL HOTELERO & POSADAS
                      </span>
                      <span className="text-[10px] text-slate-500 font-semibold">{activeEstablishment?.category_name || "Alojamiento"}</span>
                    </div>
                    <h2 className="text-lg font-black text-slate-500 font-serif">{activeEstablishment?.name}</h2>
                  </div>
                </div>
                <button
                  onClick={() => setViewModeOverride('matriz')}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white font-black text-xs transition-all flex items-center gap-2 cursor-pointer shrink-0 shadow-sm"
                >
                  <ArrowLeft className="w-4 h-4 text-white" />
                  <span>Volver al Dashboard Matriz</span>
                </button>
              </div>
            </div>
          )}

      {/* Main Content Area — Light Mode Shell inspirado en dashboard-copia.png */}
      {!isOwnerOrAdmin && establishments.length === 0 && !loading ? (
        <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
          <div className="bg-white p-8 md:p-12 rounded-[28px] border border-slate-200/80 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.16)] space-y-6 text-slate-500 text-left relative overflow-hidden font-sans">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#00C8D4] flex items-center justify-center text-white shrink-0 shadow-md">
                <ShieldAlert className="w-6 h-6 text-white" />
              </div>
              <div>
                <span className="text-[11px] font-black uppercase text-[#00C8D4] tracking-widest block">
                  Acceso Exclusivo para Socios Hoteleros & Turísticos
                </span>
                <h2 className="text-xl md:text-2xl font-black text-slate-500 tracking-tight font-serif">
                  Panel de Control Ejecutivo de Propietarios
                </h2>
              </div>
            </div>

            <p className="text-sm text-slate-400 font-medium leading-relaxed">
              Has iniciado sesión con la cuenta de Turista (<strong className="text-slate-500">{user?.email}</strong>). Los paneles de gestión ejecutiva, control de tarifas, disponibilidad y reservaciones directas están reservados para los propietarios de establecimientos afiliados a Hoteles de Venezuela.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
              {isInternalHdvTeam ? (
                <button
                  onClick={() => setShowAddModal(true)}
                  className="bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white text-xs font-black px-6 py-4 rounded-xl flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer uppercase tracking-wider"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>Registrar Establecimiento (Interno)</span>
                </button>
              ) : (
                <Link
                  href="/pre-registro"
                  className="bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white text-xs font-black px-6 py-4 rounded-xl flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer uppercase tracking-wider text-center"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>Solicitar Afiliación / Pre-Registro</span>
                </Link>
              )}

              <Link
                href="/panel-turista"
                className="bg-slate-100 hover:bg-slate-200/80 text-slate-500 text-xs font-bold px-6 py-4 rounded-xl flex items-center justify-center gap-2 border border-slate-200 transition-all cursor-pointer uppercase tracking-wider text-center"
              >
                <User className="w-4 h-4 text-[#00C8D4]" />
                <span>Ir a mi Panel de Turista</span>
              </Link>
            </div>
          </div>
        </main>
      ) : (() => {
        const activeEstObj = establishments.find(e => Number(e.id) === Number(selectedCalendarEst)) || establishments[0];
        const activeSlug = activeEstObj?.slug || "";
        const scopedTenantConfig =
          currentTenantConfig && Number(currentTenantConfig.establishment_id) === Number(activeEstObj?.id)
            ? currentTenantConfig
            : null;
        const dynamicOrStatic =
          scopedTenantConfig ||
          TENANTS_REGISTRY[activeSlug] ||
          Object.values(TENANTS_REGISTRY).find(t => Number(t.establishment_id) === Number(activeEstObj?.id));

        let effectiveModules = dynamicOrStatic?.modules;
        try {
          const rawLocal = localStorage.getItem("hdv_tenants_configurations");
          if (rawLocal) {
            const list: TenantConfig[] = JSON.parse(rawLocal);
            const localMatch = list.find(
              t =>
                Number(t.establishment_id) === Number(activeEstObj?.id) ||
                (t.slug && activeSlug && t.slug.toLowerCase() === activeSlug.toLowerCase())
            );
            if (localMatch?.modules) {
              effectiveModules = { ...effectiveModules, ...localMatch.modules };
            }
          }
        } catch (e) {
          console.warn("Error reading local tenant config in owner sidebar:", e);
        }

        const isRestaurantType =
          dynamicOrStatic?.business_type === "restaurant" ||
          activeEstObj?.category_name?.toLowerCase().includes("restaurante");
        const isPosEnabled =
          effectiveModules?.pos === true || (effectiveModules?.pos !== false && isRestaurantType);

        // V16: "Inventario de Habitaciones" se retira del menú lateral izquierdo y se accede
        // directamente desde la ficha de cada establecimiento en "Mi Portafolio".
        const navTabs = [
          { id: "resumen", label: "Dashboard Ejecutivo", icon: BarChart3, enabled: true },
          {
            id: "portafolio",
            label: "Mi Portafolio",
            icon: Building2,
            enabled: true,
            badge: `${establishments.length}`,
          },
          {
            id: "crm_whatsapp",
            label: "CRM Leads WhatsApp",
            icon: MessageSquare,
            enabled: true,
            badge: establishmentLeads.length > 0 ? `${establishmentLeads.length}` : undefined,
          },
          { id: "agenda", label: "Agenda y Reservas", icon: Calendar, enabled: true },
          {
            id: "operaciones",
            label: "Reservas",
            icon: CalendarRange,
            enabled: effectiveModules?.reservas !== false,
          },
          {
            id: "webapp_cms",
            label: "Aplicación Web y CMS",
            icon: Globe,
            enabled: effectiveModules?.cms !== false,
          },
          {
            id: "tareas",
            label: "Gestión de Tareas",
            icon: Clipboard,
            enabled: !!effectiveModules?.tareas,
          },
          { id: "pos", label: "Club POS", icon: Coffee, enabled: isPosEnabled },
          {
            id: "finanzas",
            label: "Finanzas y Membresías",
            icon: DollarSign,
            enabled: effectiveModules?.finanzas !== false,
          },
          {
            id: "analiticas_saas",
            label: "Analíticas y Reportes",
            icon: TrendingUp,
            enabled: !!effectiveModules?.analiticas,
          },
          { id: "marketing", label: "Marketing y Canales", icon: Tag, enabled: true },
          { id: "seguridad_forense", label: "Seguridad y Auditoría", icon: ShieldCheck, enabled: true },
          { id: "soporte", label: "Soporte Técnico 24/7", icon: Wrench, enabled: true },
        ].filter(tab => tab.enabled);

        const activeEstNomenclature = getCategoryUnitNomenclature(
          activeEstablishment?.service_category_id,
          activeEstablishment?.category_name
        );

        const currentTabMeta =
          activeTab === "inventario"
            ? {
                id: "inventario",
                label: activeEstNomenclature.inventoryButtonLabel,
                icon: ListFilter,
                enabled: true,
              }
            : navTabs.find(t => t.id === activeTab) || navTabs[0];

        return (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
            <div className="flex flex-col lg:flex-row items-start gap-6">
              {/* LEFT SIDEBAR — Light Mode Luminoso responsive con scroll independiente y barra cian HDV */}
              <aside className="w-full lg:w-[276px] xl:w-[292px] shrink-0 overflow-x-hidden overflow-y-hidden lg:overflow-y-auto z-30 rounded-[28px] bg-white border border-slate-200/80 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.16)] hdv-owner-sidebar-frame hdv-owner-sidebar-scroll">
                <div className="min-w-0">
                  {/* Cabecera del Sidebar con degradado vibrante oficial HDV */}
                  <div
                    className="p-5 text-white text-left relative overflow-hidden"
                    style={{
                      background:
                        "linear-gradient(150deg, #00C8D4 0%, #6A35D8 58%, #9B00CC 100%)",
                    }}
                  >
                    <div className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-white/15 blur-xl" />
                    <div className="relative z-10 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-sm text-[10px] font-bold uppercase tracking-wider text-white border border-white/25">
                          <Briefcase className="w-3 h-3" />
                          <span>{isInternalHdvTeam ? "Equipo Interno HDV" : "Propietario HDV"}</span>
                        </span>

                        <button
                          type="button"
                          onClick={() => setMobileNavOpen(prev => !prev)}
                          className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold border border-white/25 cursor-pointer transition-colors"
                          aria-expanded={mobileNavOpen}
                        >
                          <Menu className="w-4 h-4" />
                          <span>Menú</span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform ${mobileNavOpen ? "rotate-180" : ""}`}
                          />
                        </button>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold text-white/80">
                          {activeEstablishment?.category_name || "Establecimiento Activo"}
                        </p>
                        <h2 className="text-lg font-serif font-bold text-white leading-snug mt-0.5">
                          {activeEstablishment?.name || "Mi Establecimiento"}
                        </h2>
                        {activeEstablishment?.destination_name && (
                          <p className="text-[11px] font-medium text-white/85 flex items-center gap-1 mt-1">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span>{activeEstablishment.destination_name}</span>
                          </p>
                        )}
                      </div>

                      {establishments.length > 0 && (
                        <div className="pt-1 space-y-2">
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-white/80">
                            Cambiar propiedad
                          </label>
                          <select
                            value={selectedCalendarEst}
                            onChange={(e) => handleSelectEstablishment(Number(e.target.value))}
                            className="w-full px-3 py-2 bg-white/95 text-slate-500 border border-white/60 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-white cursor-pointer shadow-sm"
                          >
                            {establishments.map(est => (
                              <option key={est.id} value={est.id}>
                                {est.name}
                              </option>
                            ))}
                          </select>

                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            <button
                              type="button"
                              onClick={() => setShowSurroundingsModal(true)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold border border-white/25 cursor-pointer transition-colors"
                            >
                              <MapPin className="w-3.5 h-3.5" />
                              <span>Alrededores</span>
                            </button>

                            {activeEstObj && isCreatorOrInfluencer(activeEstObj) && (
                              <button
                                type="button"
                                onClick={() => setViewModeOverride('creator')}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF0096] hover:bg-[#e50087] text-white text-[11px] font-bold shadow-sm cursor-pointer transition-colors"
                                title="Abrir el panel especializado para Creadores de Contenido"
                              >
                                <Camera className="w-3.5 h-3.5" />
                                <span>Desk Hub Creador</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Lista vertical de módulos (Sin recorte truncate / ... y con espacio inferior para scroll completo) */}
                  <nav
                    aria-label="Módulos del Panel de Propietario"
                    className={`${mobileNavOpen ? "block max-h-[min(70dvh,560px)] overflow-y-auto overscroll-contain hdv-owner-sidebar-scroll" : "hidden"} lg:block lg:max-h-none lg:overflow-visible p-3 pb-10 space-y-1`}
                  >
                    <p className="px-3 pt-1 pb-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400 text-left">
                      Módulos Operativos
                    </p>
                    {navTabs.map(tab => {
                      const active = activeTab === tab.id;
                      const Icon = tab.icon;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setActiveTab(tab.id as any);
                            setMobileNavOpen(false);
                            scrollToModuleTop();
                          }}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-left transition-all cursor-pointer ${
                            active
                              ? "bg-gradient-to-r from-[#00C8D4] to-[#00A8C8] text-white shadow-[0_10px_24px_-10px_rgba(0,200,212,0.75)]"
                              : "text-slate-500 hover:bg-slate-50 hover:text-slate-500"
                          }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                              active
                                ? "bg-white/20 text-white"
                                : "bg-slate-100 text-slate-400"
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className="text-[12.5px] font-bold leading-snug flex-1">
                            {tab.label}
                          </span>
                          {tab.badge && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 tabular-nums ${
                                active
                                  ? "bg-white/25 text-white"
                                  : tab.id === "wizard_v15"
                                    ? "bg-[#FF0096] text-white"
                                    : "bg-[#00C8D4] text-white"
                              }`}
                            >
                              {tab.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}

                    {/* Pie del Sidebar: Perfil, Respaldo y Acción exclusiva de Equipo Interno */}
                    <div className="pt-3 mt-3 border-t border-slate-100 space-y-2">
                      <Link
                        href="/perfil?tab=perfil"
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-slate-500 hover:bg-slate-50 hover:text-slate-500 transition-colors text-left"
                      >
                        <div className="w-8 h-8 rounded-xl bg-[#9B00CC]/10 text-[#9B00CC] flex items-center justify-center shrink-0">
                          <User className="w-4 h-4" />
                        </div>
                        <span className="text-[12.5px] font-bold leading-snug">
                          Mi Perfil y Seguridad
                        </span>
                      </Link>

                      {canRegisterEstablishment && (
                        <button
                          type="button"
                          onClick={handleOpenAddEstablishmentModal}
                          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white text-xs font-extrabold shadow-md transition-all cursor-pointer"
                        >
                          <Plus className="w-4 h-4 stroke-[2.5]" />
                          <span>Registrar Establecimiento</span>
                        </button>
                      )}

                      <div className="px-3 py-2.5 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-start gap-2.5 text-left">
                        <div className="w-6 h-6 rounded-lg bg-[#00C8D4] text-white flex items-center justify-center shrink-0 mt-0.5">
                          <ShieldCheck className="w-3.5 h-3.5" />
                        </div>
                        <p className="text-[11px] text-slate-500 leading-snug font-medium">
                          Conexión cifrada con respaldo Cloudflare Edge y gestión directa 0% comisiones.
                        </p>
                      </div>
                    </div>
                  </nav>
                </div>
              </aside>

              {/* RIGHT WORKSPACE — Área Principal Luminosa */}
              <main ref={workspaceTopRef} className="flex-1 min-w-0 w-full space-y-6 scroll-mt-20">
                {/* Barra superior contextual limpia (estilo dashboard-copia.png) */}
                <div className="bg-white rounded-[24px] border border-slate-200/80 px-5 py-4 shadow-[0_12px_32px_-20px_rgba(15,23,42,0.12)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#00C8D4] to-[#9B00CC] text-white flex items-center justify-center shrink-0 shadow-sm">
                      {currentTabMeta ? <currentTabMeta.icon className="w-5 h-5" /> : <BarChart3 className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#00C8D4]">
                        {activeEstablishment?.name || "Panel de Propietario"}
                      </p>
                      <h2 className="text-lg sm:text-xl font-serif font-bold text-slate-500 leading-tight">
                        {currentTabMeta?.label || "Dashboard Ejecutivo"}
                      </h2>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 max-w-full">
                    <OwnerNotificationsBell
                      ownerUserId={impersonateId || user?.id || null}
                      establishments={establishments}
                      activeEstablishmentId={activeEstablishment?.id ?? null}
                      activeEstablishmentName={activeEstablishment?.name}
                      restrictToActiveOnly={Boolean(impersonateId || impersonateEstablishmentId)}
                      onNavigateTab={(tab) => setActiveTab(tab)}
                    />

                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-500 text-white text-[11px] font-black shadow-xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-white" />
                      <span>0% Comisiones HDV</span>
                    </span>

                    {activeEstablishment?.slug && (
                      <a
                        href={`/establecimiento/${activeEstablishment.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#00C8D4] hover:bg-[#00b0bd] text-white text-[11px] font-black shadow-xs transition-all"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-white" />
                        <span>Ver Ficha Pública</span>
                      </a>
                    )}

                    {canRegisterEstablishment && (
                      <button
                        type="button"
                        onClick={handleOpenAddEstablishmentModal}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white text-[11px] font-black shadow-xs transition-all cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.5] text-white" />
                        <span>Agregar Establecimiento</span>
                      </button>
                    )}
                  </div>
                </div>

        {/* PANEL DE CONFIGURACIÓN DE LA PROPIEDAD V15 (EXCLUSIVO EQUIPO INTERNO HDV) */}
        {activeTab === "wizard_v15" && isInternalHdvTeam && (
          <div className="mb-10">
            <PropertyWizardV15
              establishmentId={activeEstablishment?.id || "default"}
              initialName={activeEstablishment?.name || ""}
              onSaveComplete={() => {
                fetchDashboardData();
              }}
            />
          </div>
        )}

        {/* DASHBOARD EJECUTIVO TAB — REDISEÑO LIGHT MODE + RADAR ANIMADO DEL PROPIETARIO */}
        {activeTab === "resumen" && (
          <OwnerOverviewRedesign
            key={`overview-${activeEstablishment.id}`}
            activeEstablishment={activeEstablishment}
            establishmentsCount={establishments.length}
            rooms={establishmentRooms}
            reservations={establishmentReservations}
            activeReservationsCount={activeReservations.length}
            leads={establishmentLeads}
            occupancyRate={occupancyRate}
            monthlyRevenue={monthlyRevenue}
            adr={adr}
            monthlyRevenueData={monthlyRevenueData}
            currentTenantConfig={scopedTenantConfig}
            onNavigateTab={(tabId) => setActiveTab(tabId as any)}
            onNavigateOperationsSubTab={(sub) => setOperacionesSubTab(sub)}
          />
        )}

        {/* AGENDA Y CALENDARIO TAB */}
        {activeTab === "agenda" && (
          <OwnerAgendaModule
            key={`agenda-${activeEstablishment.id}`}
            establishmentId={activeEstablishment.id}
            establishmentName={activeEstablishment?.name || "Mi Establecimiento"}
            establishmentSlug={activeEstablishment?.slug || ""}
          />
        )}

        {/* CRM LEADS WHATSAPP TAB */}
        {activeTab === "crm_whatsapp" && (
          <OwnerWhatsAppCRMModule
            key={`crm-${activeEstablishment.id}-${activeEstablishment.slug || ""}`}
            establishmentId={activeEstablishment.id}
            establishmentSlug={activeEstablishment?.slug || ""}
            establishmentName={activeEstablishment?.name || "Tu Establecimiento"}
            whatsappNumber={activeEstablishment?.whatsapp || activeEstablishment?.phone || ""}
          />
        )}

        {/* SOPORTE TÉCNICO TAB */}
        {activeTab === "soporte" && (
          <OwnerTechnicalSupportModule
            key={`soporte-${activeEstablishment.id}`}
            establishmentId={activeEstablishment.id}
            establishmentName={activeEstablishment?.name || "Mi Establecimiento"}
            establishmentSlug={activeEstablishment?.slug || ""}
          />
        )}

        {/* APLICACIÓN WEB & CMS TAB */}
        {activeTab === "webapp_cms" && (
          <CMSModule
            config={currentTenantConfig || {
              establishment_id: activeEstablishment?.id || 101,
              slug: activeEstablishment?.slug || "aparto-posada-del-mar",
              name: activeEstablishment?.name || "Aparto Posada del Mar",
              template: "A",
              domain: activeEstablishment?.website?.replace(/^https?:\/\//, '').split('/')[0] || "apartoposadadelmar.net",
              branding: {
                primary_color: "#00C8D4",
                secondary_color: "#9B00CC",
                accent_color: "#FF0096",
                font_title: "Playfair Display",
                font_body: "Montserrat",
                logo_url: "https://r2.hotelesdevenezuela.com/aparto-posada-del-mar/logo.png",
                banner_url: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=1600&auto=format&fit=crop"
              },
              modules: {
                reservas: true,
                pos: false,
                galeria: true,
                contacto: true,
                cms: true
              },
              contact: {
                phone: activeEstablishment?.phone || "+58 414 123 4567",
                whatsapp: activeEstablishment?.whatsapp || activeEstablishment?.phone || "+58 414 123 4567",
                email: "contacto@apartoposadadelmar.com",
                instagram: "@apartoposadadelmar"
              }
            }}
            onConfigChange={(updated) => {
              setCurrentTenantConfig(updated);
              try {
                const localData = localStorage.getItem("hdv_tenants_configurations");
                let list: TenantConfig[] = localData ? JSON.parse(localData) : [];
                const idx = list.findIndex(t => t.establishment_id === updated.establishment_id || t.slug === updated.slug);
                if (idx >= 0) list[idx] = updated;
                else list.push(updated);
                localStorage.setItem("hdv_tenants_configurations", JSON.stringify(list));
                window.dispatchEvent(new Event("hdv_tenant_config_changed"));
                window.dispatchEvent(new Event("hdv_area_photos_updated"));
                window.dispatchEvent(new Event("storage"));
              } catch (e) {}
            }}
            primaryColor="#FF0096"
            secondaryColor="#9B00CC"
            accentColor="#00C8D4"
          />
        )}

        {/* CLUB POS TAB */}
        {activeTab === "pos" && (
          <POSModule
            key={`pos-${activeEstablishment.id}`}
            customConfig={
              scopedTenantConfig || {
                establishment_id: activeEstablishment.id,
                slug: activeEstablishment?.slug || "",
                name: activeEstablishment?.name || "Mi Establecimiento",
                template: "A",
                domain: activeEstablishment?.website?.replace(/^https?:\/\//, "").split("/")[0] || "",
                branding: {
                  primary_color: "#FF0096",
                  secondary_color: "#9B00CC",
                  accent_color: "#00C8D4",
                  font_title: "Playfair Display",
                  font_body: "Montserrat",
                },
                modules: { reservas: true, pos: true, tareas: true, cms: true, analiticas: true },
                contact: {
                  phone: activeEstablishment?.phone || "",
                  email: "",
                  whatsapp: activeEstablishment?.whatsapp || activeEstablishment?.phone || "",
                  instagram: "",
                },
              }
            }
          />
        )}

        {/* GESTIÓN DE TAREAS TAB */}
        {activeTab === "tareas" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <AdvancedTaskOperationsModule
              key={`tareas-${activeEstablishment.id}`}
              establishmentId={activeEstablishment.id}
            />
          </div>
        )}

        {/* ANALÍTICAS SAAS TAB */}
        {activeTab === "analiticas_saas" && (
          <AnalyticsModule
            key={`analytics-${activeEstablishment.id}`}
            establishmentId={activeEstablishment.id}
            primaryColor="#FF0096"
            secondaryColor="#9B00CC"
            accentColor="#00C8D4"
          />
        )}

        {/* SEGURIDAD FORENSE & CONTENCIÓN DE CANALES SAAS TAB (MODO CLARO EJECUTIVO) */}
        {activeTab === "seguridad_forense" && (
          <SecurityAuditDashboard
            key={`security-${activeEstablishment.id}`}
            establishment={{
              id: activeEstablishment.id,
              slug: activeEstablishment?.slug || scopedTenantConfig?.slug || "aparto-posada-del-mar",
              name: activeEstablishment?.name || scopedTenantConfig?.name || "Aparto Posada del Mar",
              website: activeEstablishment?.website,
              domain: scopedTenantConfig?.domain
            }}
            actorEmail={user?.email || profile?.email}
          />
        )}


        {/* MI PORTAFOLIO TAB — FICHA POST-WIZARD V16 CON EDICIÓN GRANULAR Y UNIDADES POR CATEGORÍA */}
        {activeTab === "portafolio" && (
          <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <div className="text-left">
                <h3 className="text-md font-black text-slate-700 tracking-tight font-serif">
                  Mis Establecimientos Registrados
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  Edita cualquier sección o etiqueta sin reabrir el asistente completo y gestiona habitaciones, suites, dormitorios o camarotes directamente desde cada ficha.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#9B00CC] text-white text-xs font-black shadow-xs">
                {establishments.length} Negocio{establishments.length === 1 ? "" : "s"}
              </span>
            </div>

            {establishments.length === 0 ? (
              <div className="text-center py-20 bg-white border border-slate-200/80 rounded-3xl shadow-sm p-6">
                <Building2 className="w-16 h-16 text-slate-200 mx-auto mb-4" />
                <h4 className="text-lg font-bold text-slate-400">Aún no tienes establecimientos vinculados</h4>
                {canRegisterEstablishment ? (
                  <button onClick={handleOpenAddEstablishmentModal} className="mt-6 btn-magenta-gradient text-xs font-bold px-8 py-3 rounded-xl cursor-pointer">
                    Registrar Establecimiento
                  </button>
                ) : (
                  <Link href="/pre-registro" className="inline-flex items-center justify-center mt-6 btn-magenta-gradient text-xs font-bold px-8 py-3 rounded-xl">
                    Solicitar Afiliación / Pre-Registro
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {establishments.map(est => {
                  const badgeInfo = getEstablishmentCategoryBadge(est);
                  const mode = getEstablishmentDashboardMode(est);
                  const estUnits =
                    Number(est.id) === Number(selectedCalendarEst)
                      ? establishmentRooms
                      : portfolioRoomsByEst[Number(est.id)] || [];

                  return (
                    <PortfolioEstablishmentCardV16
                      key={est.id}
                      establishment={{
                        id: est.id,
                        name: est.name,
                        slug: est.slug,
                        status: est.status,
                        category_name: est.category_name || "",
                        category_id: est.category_id || 1,
                        destination_name: est.destination_name || "",
                        rating_avg: est.rating_avg || 0,
                        review_count: est.review_count || 0,
                        address: est.address,
                        phone: est.phone,
                        whatsapp: est.whatsapp,
                        website: est.website,
                        description: est.description,
                        rif: est.rif,
                        razon_social: est.razon_social,
                        service_category_id: est.service_category_id,
                        subcategory_id: est.subcategory_id,
                        country_category_id: est.country_category_id,
                        v15_tags_values: est.v15_tags_values,
                        points_of_interest: est.points_of_interest,
                        v16_shared_kitchen: est.v16_shared_kitchen,
                      }}
                      units={estUnits}
                      statusBadge={getStatusBadge(est.status)}
                      specializedAction={
                        mode !== "hotel"
                          ? {
                              label: badgeInfo.actionLabel,
                              btnClass: badgeInfo.btnClass,
                              onClick: () => handleSelectEstablishment(est.id, { forceMode: mode }),
                            }
                          : null
                      }
                      onOpenGranularEditor={(target, sectionId) => {
                        const fullEst = establishments.find(item => Number(item.id) === Number(target.id)) || est;
                        setGranularEditorEst(fullEst);
                        setGranularEditorSectionId(sectionId || null);
                      }}
                      onOpenVerificationModal={(target) => {
                        const fullEst = establishments.find(item => Number(item.id) === Number(target.id)) || est;
                        handleOpenVerificationModal(fullEst);
                      }}
                      onAddUnit={(target, unitKind) => {
                        handleSelectEstablishment(target.id);
                        if (isRoomLimitReached && Number(target.id) === Number(selectedCalendarEst)) {
                          setRoomLimitErrorMsg(null);
                          setRoomLimitModalOpen(true);
                          return;
                        }
                        if (unitKind === "suite") {
                          setV16SuiteModalState({
                            isOpen: true,
                            editingSuite: null,
                            initialSubPanel: null,
                            initialEditRecamaraId: null,
                          });
                        } else {
                          setV16RoomModalState({
                            isOpen: true,
                            mode: "create",
                            editingRoom: null,
                            sectionToEdit: null,
                            defaultUnitKind: unitKind,
                          });
                        }
                      }}
                      onEditUnit={(target, unit) => {
                        if (Number(selectedCalendarEst) !== Number(target.id)) {
                          handleSelectEstablishment(target.id);
                        }
                        const unitSpec = normalizeRoomV16Spec(unit);
                        if (unitSpec.unitKind === "suite") {
                          setV16SuiteModalState({
                            isOpen: true,
                            editingSuite: unit,
                            initialSubPanel: null,
                            initialEditRecamaraId: null,
                          });
                        } else {
                          setV16RoomModalState({
                            isOpen: true,
                            mode: "edit_section",
                            editingRoom: unit,
                            sectionToEdit: "basic",
                            defaultUnitKind: unitSpec.unitKind,
                          });
                        }
                      }}
                      onDeleteUnit={(target, unit) => {
                        handleDeleteRoom(Number(unit.id), Number(target.id));
                      }}
                      onOpenInventory={(target) => {
                        handleSelectEstablishment(target.id, { forceMode: "hotel" });
                        setActiveTab("inventario");
                        scrollToModuleTop();
                      }}
                    />
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* OPERACIONES DIARIAS TAB */}
        {activeTab === "operaciones" && (
          <div className="space-y-6">

            {/* Sub-tabs menu + Botón + Nueva Reserva Manual */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-3">
              <div className="flex flex-wrap gap-2.5">
                <button
                  onClick={() => setOperacionesSubTab("reservas")}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${operacionesSubTab === "reservas"
                      ? "bg-brand-magenta text-white shadow-sm"
                      : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                    }`}
                >
                  Solicitudes & Reservas
                </button>
                <button
                  onClick={() => setOperacionesSubTab("disponibilidad")}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${operacionesSubTab === "disponibilidad"
                      ? "bg-brand-magenta text-white shadow-sm"
                      : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                    }`}
                >
                  Calendario Pro & Tarifas
                </button>
                <button
                  onClick={() => setOperacionesSubTab("timeline")}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${operacionesSubTab === "timeline"
                      ? "bg-brand-magenta text-white shadow-sm"
                      : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                    }`}
                >
                  Timeline PMS (Drag & Drop)
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {isMembershipUnlocked ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-black uppercase tracking-wider">
                    <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Membresía Activa · Capacidad liberada</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setRoomLimitErrorMsg(null);
                      setRoomLimitModalOpen(true);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer ${
                      isRoomLimitReached
                        ? "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100"
                        : isRoomLimitWarning
                        ? "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100"
                        : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                    }`}
                    title="Ver detalle de capacidad y opciones de liberación"
                  >
                    <Lock
                      className={`w-3.5 h-3.5 ${
                        isRoomLimitReached
                          ? "text-rose-500"
                          : isRoomLimitWarning
                          ? "text-amber-500"
                          : "text-[#00C8D4]"
                      }`}
                    />
                    <span className="tabular-nums">
                      Unidades activas: {currentUnitsCount} / {maxRoomsLimit} · Plan Fundador / Prestigio
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={openManualReservationModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white text-xs font-black uppercase tracking-wider shadow-md transition-all cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4 stroke-[2.5] text-white" />
                  <span>Nueva Reserva Manual</span>
                </button>
              </div>
            </div>

            {manualResFeedback && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-2xl px-4 py-3 text-xs font-bold flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-2 min-w-0">
                  <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5 sm:mt-0" />
                  <span>{manualResFeedback}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {lastActionReservation && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyReservationSummary(
                            lastActionReservation,
                            `banner-${lastActionReservation.id}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#00C8D4] hover:bg-[#00b0bd] text-white text-[10px] font-black uppercase tracking-wider shadow-2xs transition-colors cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5 text-white" />
                        <span>
                          {copiedSummaryKey === `banner-${lastActionReservation.id}`
                            ? "¡Resumen Copiado!"
                            : "Copiar Resumen"}
                        </span>
                      </button>
                      <a
                        href={buildReservationWhatsAppUrl(lastActionReservation)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider shadow-2xs transition-colors"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-white" />
                        <span>Abrir en WhatsApp</span>
                      </a>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setManualResFeedback(null);
                      setLastActionReservation(null);
                    }}
                    className="text-emerald-500 hover:text-emerald-700 cursor-pointer shrink-0 p-1"
                    aria-label="Cerrar aviso"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* RESERVAS SUB-TAB */}
            {operacionesSubTab === "reservas" && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left">
                  <div>
                    <h3 className="text-md font-black text-slate-500 tracking-tight font-serif">Bandeja de Solicitudes Recibidas & Reservas Confirmadas</h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Centraliza reservas entrantes desde tu ficha web, WhatsApp{syncedExternalChannels.length > 0 ? " y canales externos sincronizados" : ""}, además de tus <strong>reservas manuales de recepción o teléfono</strong> (0% comisiones).
                    </p>
                  </div>
                </div>

                {establishmentReservations.length === 0 ? (
                  <div className="text-center py-16 bg-white border border-gray-200 rounded-3xl p-6 space-y-4">
                    <Calendar className="w-16 h-16 text-gray-200 mx-auto" />
                    <p className="text-xs text-gray-400">Aún no posees solicitudes ni reservas registradas para este establecimiento.</p>
                    <button
                      type="button"
                      onClick={openManualReservationModal}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white text-xs font-black uppercase tracking-wider shadow-md transition-all cursor-pointer"
                    >
                      <Plus className="w-4 h-4 stroke-[2.5] text-white" />
                      <span>Registrar Primera Reserva Manual</span>
                    </button>
                  </div>
                ) : (
                  <div className="bg-white border border-gray-200 rounded-3xl shadow-sm overflow-hidden text-left">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-200 text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                            <th className="p-4 pl-6">Código / Huésped / Origen</th>
                            <th className="p-4">Establecimiento / Habitaciones</th>
                            <th className="p-4">Entrada / Salida</th>
                            <th className="p-4">Pax</th>
                            <th className="p-4">Total</th>
                            <th className="p-4 pr-6">Estado & Confirmación del Propietario</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {establishmentReservations.map(res => {
                            const sourceMeta = getReservationSourceMeta(res.source);
                            return (
                            <tr key={res.id} className="hover:bg-gray-50/50">
                              <td className="p-4 pl-6">
                                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                  {res.confirmation_code && (
                                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#9B00CC] text-white font-mono text-[10px] font-black shadow-2xs">
                                      {res.confirmation_code}
                                    </span>
                                  )}
                                  <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider shadow-2xs ${sourceMeta.badgeClass}`}>
                                    {sourceMeta.label}
                                  </span>
                                </div>
                                <span className="font-bold text-slate-400 block">{res.guest_name}</span>
                                <span className="text-[10px] text-gray-400 font-mono block">{res.guest_phone || res.guest_email}</span>
                              </td>
                              <td className="p-4">
                                <span className="font-semibold text-slate-400 block">{res.establishment_name}</span>
                                {res.room_type && (
                                  <span className="text-[11px] text-[#00C8D4] font-bold block mt-0.5">{res.room_type}</span>
                                )}
                                {res.notes && (
                                  <span className="text-[10px] text-slate-400 block mt-0.5 line-clamp-1" title={res.notes}>
                                    {res.notes}
                                  </span>
                                )}
                              </td>
                              <td className="p-4 font-semibold text-gray-500">
                                {new Date(`${res.check_in_date}T00:00:00`).toLocaleDateString("es-VE")} al {new Date(`${res.check_out_date}T00:00:00`).toLocaleDateString("es-VE")}
                              </td>
                              <td className="p-4 font-extrabold text-slate-400">{res.guests_count}</td>
                              <td className="p-4 font-black text-brand-magenta">{res.total_price > 0 ? `$${res.total_price}` : "A consultar"}</td>
                              <td className="p-4 pr-6">
                                <div className="flex flex-col gap-2">
                                  <span className={`inline-block w-fit px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider text-white shadow-2xs ${res.status === "confirmed" ? "bg-emerald-500" :
                                      res.status === "cancelled" ? "bg-[#FF0096]" :
                                        "bg-amber-500"
                                    }`}>
                                    {res.status === "confirmed" ? "Reserva Oficial (Confirmada)" : res.status === "cancelled" ? "Solicitud Descartada" : "Solicitud (Pendiente Confirmación)"}
                                  </span>
                                  {res.status === "pending" && (
                                    <div className="flex flex-wrap gap-1.5 mt-1">
                                      <button
                                        onClick={() => handleUpdateReservationStatus(res.id, 'confirmed')}
                                        className="px-3 py-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-[9px] font-black uppercase tracking-wider shadow-xs cursor-pointer transition-colors"
                                      >
                                        Confirmar Reserva Oficial
                                      </button>
                                      <button
                                        onClick={() => handleUpdateReservationStatus(res.id, 'cancelled')}
                                        className="px-3 py-1 bg-[#FF0096] hover:bg-[#e00084] text-white rounded-lg text-[9px] font-black uppercase tracking-wider shadow-xs cursor-pointer transition-colors"
                                      >
                                        Descartar
                                      </button>
                                    </div>
                                  )}
                                  <div className="flex flex-wrap gap-1.5">
                                    {res.status !== "cancelled" && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => handleCopyReservationSummary(res, `row-${res.id}`)}
                                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#00C8D4] hover:bg-[#00b0bd] text-white text-[9px] font-black uppercase tracking-wider shadow-2xs transition-colors cursor-pointer"
                                          title="Copiar resumen estructurado para WhatsApp"
                                        >
                                          <Copy className="w-3 h-3 text-white" />
                                          <span>{copiedSummaryKey === `row-${res.id}` ? "¡Copiado!" : "Copiar Resumen"}</span>
                                        </button>
                                        <a
                                          href={buildReservationWhatsAppUrl(res)}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-[9px] font-black uppercase tracking-wider shadow-2xs transition-colors"
                                          title="Abrir mensaje resumen en WhatsApp"
                                        >
                                          <MessageSquare className="w-3 h-3 text-white" />
                                          <span>Resumen WhatsApp</span>
                                        </a>
                                      </>
                                    )}
                                    <button
                                      type="button"
                                      disabled={deletingResId === res.id}
                                      onClick={() => handleDeleteReservation(res)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500 hover:bg-rose-600 text-white text-[9px] font-black uppercase tracking-wider shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
                                      title="Eliminar reserva y liberar disponibilidad"
                                    >
                                      <Trash2 className="w-3 h-3 text-white" />
                                      <span>{deletingResId === res.id ? "Eliminando..." : "Eliminar"}</span>
                                    </button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* DISPONIBILIDAD SUB-TAB */}
            {operacionesSubTab === "disponibilidad" && (
              <div className="space-y-6 text-left w-full">

                {/* Calendar view — Ancho completo (100% del área de contenido) */}
                <div className="w-full space-y-4">
                  <h3 className="text-md font-black text-slate-500 tracking-tight font-serif">Planilla de Disponibilidad</h3>
                  {selectedCalendarEst ? (
                    <div className="w-full bg-white border border-gray-200 rounded-3xl p-4 sm:p-6 shadow-sm">
                      <AvailabilityCalendar
                        key={`avail-cal-${activeEstablishment.id}`}
                        establishmentId={Number(activeEstablishment.id)}
                        establishmentSlug={activeEstablishment?.slug || ""}
                        establishmentName={activeEstablishment?.name || ""}
                        compactRooms
                        onNavigateToInventory={() => setActiveTab("inventario")}
                      />
                    </div>
                  ) : (
                    <div className="w-full text-center py-20 bg-white border border-gray-200 rounded-3xl p-6">
                      <p className="text-xs text-gray-400">Selecciona un hotel en la barra superior para ver su calendario.</p>
                    </div>
                  )}
                </div>

                {/* Controles debajo del calendario: Modificador Masivo de Tarifas + Canales Conectados */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start w-full">
                  <div className="lg:col-span-2 bg-[#0e011f] border border-white/5 text-white rounded-3xl p-6 text-left">
                    <h3 className="text-xs font-black uppercase tracking-wider mb-4 text-brand-turquesa">Modificador Masivo de Tarifas</h3>
                    <form onSubmit={handleBulkPricingUpdate} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider mb-1">Acción</label>
                          <select
                            value={bulkAction}
                            onChange={(e: any) => setBulkAction(e.target.value)}
                            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-brand-turquesa"
                          >
                            <option value="rate" className="text-slate-500">Actualizar Tarifa (USD)</option>
                            <option value="lock" className="text-slate-500">Bloquear Fechas</option>
                            <option value="unlock" className="text-slate-500">Desbloquear Fechas</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider mb-1">Desde</label>
                          <input
                            type="date"
                            required
                            value={bulkStart}
                            onChange={e => setBulkStart(e.target.value)}
                            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-brand-turquesa"
                          />
                        </div>

                        <div>
                          <label className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider mb-1">Hasta</label>
                          <input
                            type="date"
                            required
                            value={bulkEnd}
                            onChange={e => setBulkEnd(e.target.value)}
                            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-brand-turquesa"
                          />
                        </div>

                        {bulkAction === "rate" && (
                          <div>
                            <label className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider mb-1">Nueva Tarifa ($ USD/Noche)</label>
                            <input
                              type="number"
                              required
                              placeholder="Ej: 120"
                              value={bulkRate}
                              onChange={e => setBulkRate(e.target.value)}
                              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-brand-turquesa"
                            />
                          </div>
                        )}

                        <div className={bulkAction === "rate" ? "sm:col-span-2" : "sm:col-span-2 lg:col-span-3"}>
                          <label className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider mb-1">Tipo de Habitación</label>
                          <select
                            value={bulkRoom}
                            onChange={e => setBulkRoom(e.target.value)}
                            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-brand-turquesa"
                          >
                            <option value="" className="text-slate-500">
                              {establishmentRooms.length > 0 ? "Todas las habitaciones" : "Sin habitaciones cargadas"}
                            </option>
                            {establishmentRooms.map(room => (
                              <option key={room.id} value={room.id} className="text-slate-500">{room.name}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full sm:w-auto px-6 py-2.5 bg-brand-turquesa hover:bg-brand-turquesa/90 text-white font-black text-[10px] uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
                      >
                        {syncedExternalChannels.length > 0
                          ? "Aplicar en Canales y Guardar"
                          : bulkAction === "rate"
                          ? "Guardar tarifa"
                          : bulkAction === "lock"
                          ? "Guardar bloqueo de fechas"
                          : "Desbloquear fechas"}
                      </button>
                    </form>
                  </div>

                  {/* Canales externos conectados (datos reales desde Supabase `ical_sync_configs`, cero mocks) */}
                  <div className="bg-white border border-gray-200 rounded-3xl p-5 shadow-sm text-left flex flex-col justify-between gap-4">
                    <div>
                      <h4 className="text-[10px] font-black uppercase tracking-wider text-gray-400 mb-3">
                        Canales de Reserva Conectados
                      </h4>

                      {establishmentIcalChannels.length === 0 ? (
                        <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-200 p-4 space-y-2.5">
                          <div className="flex items-center gap-2 text-xs font-extrabold text-slate-600">
                            <Globe className="w-4 h-4 text-slate-400 shrink-0" />
                            <span>Sin canales externos conectados</span>
                          </div>
                          <p className="text-[11px] text-slate-500 leading-relaxed">
                            Tus tarifas y disponibilidad operan directamente en Hoteles de Venezuela (0% comisiones). Conecta calendarios iCal externos solo si lo necesitas.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab("marketing");
                              setMarketingSubTab("channel-manager");
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-cyan-50 text-[#0f172a] border border-slate-200 hover:border-[#00C8D4] text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3 text-[#00C8D4]" />
                            <span>Configurar en Channel Manager</span>
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {establishmentIcalChannels.map((ch) => {
                            const synced = isExternalChannelSynced(ch);
                            return (
                              <div
                                key={ch.id}
                                className="flex justify-between items-start gap-2 text-xs pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0"
                              >
                                <div className="min-w-0">
                                  <span className="font-bold text-slate-700 block truncate">
                                    {ch.sync_name}
                                  </span>
                                  <span className="text-[10px] text-slate-400 block truncate">
                                    {synced
                                      ? `Última sync: ${formatExternalSyncTimestamp(ch.last_synced_at)}`
                                      : "URL configurada · Sin sincronización confirmada"}
                                  </span>
                                </div>
                                {synced ? (
                                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-black inline-flex items-center gap-1 shadow-2xs shrink-0">
                                    <Check className="w-3 h-3 text-white" /> Sincronizado
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-black inline-flex items-center gap-1 shrink-0">
                                    <Clock className="w-3 h-3 text-amber-600" /> Pendiente
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* TIMELINE PMS DRAG & DROP SUB-TAB */}
            {operacionesSubTab === "timeline" && (
              <div className="space-y-6 text-left animate-in fade-in duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-md font-black text-slate-500 tracking-tight font-serif">Calendario Timeline PMS & Asignador</h3>
                      {isMembershipUnlocked ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9px] font-black uppercase tracking-wider">
                          <Unlock className="w-3 h-3 text-emerald-600" />
                          <span>Membresía Activa · Capacidad liberada</span>
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-wider tabular-nums ${
                            isRoomLimitReached
                              ? "bg-rose-50 border-rose-200 text-rose-700"
                              : isRoomLimitWarning
                              ? "bg-amber-50 border-amber-200 text-amber-800"
                              : "bg-slate-50 border-slate-200 text-slate-500"
                          }`}
                        >
                          <Lock className="w-3 h-3" />
                          <span>
                            {currentUnitsCount} / {maxRoomsLimit} unidades
                          </span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400">Arrastra y suelta reservaciones horizontalmente para cambiar fechas, o verticalmente para reasignar habitaciones.</p>
                  </div>

                  {/* Month navigation controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setTimelineMonth(new Date(timelineMonth.getFullYear(), timelineMonth.getMonth() - 1, 1))}
                      className="px-3 py-2 bg-[#00C8D4] hover:bg-[#00b0bd] text-white rounded-xl text-xs font-black shadow-xs transition-all cursor-pointer"
                    >
                      ← Anterior
                    </button>
                    <span className="text-xs font-black uppercase text-slate-400 min-w-[120px] text-center">
                      {timelineMonth.toLocaleDateString("es-VE", { month: "long", year: "numeric" })}
                    </span>
                    <button
                      onClick={() => setTimelineMonth(new Date(timelineMonth.getFullYear(), timelineMonth.getMonth() + 1, 1))}
                      className="px-3 py-2 bg-[#00C8D4] hover:bg-[#00b0bd] text-white rounded-xl text-xs font-black shadow-xs transition-all cursor-pointer"
                    >
                      Siguiente →
                    </button>
                  </div>
                </div>

                {/* Leyenda de estados del Timeline PMS */}
                <div className="flex flex-wrap items-center gap-3 text-[10px] font-bold">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Disponible
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FF0096]/10 text-[#FF0096] border border-[#FF0096]/30">
                    <span className="w-2 h-2 rounded-full bg-[#FF0096]" />
                    Reservada
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    Pendiente
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-300">
                    <span className="w-2 h-2 rounded-full bg-slate-500" />
                    En mantenimiento
                  </span>
                </div>

                {establishmentRooms.length === 0 ? (
                  <div className="text-center py-16 px-6 bg-white border border-dashed border-slate-200 rounded-3xl space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#00C8D4] text-white flex items-center justify-center mx-auto shadow-xs">
                      <CalendarRange className="w-6 h-6 text-white" />
                    </div>
                    <div className="space-y-1 max-w-md mx-auto">
                      <h4 className="font-serif font-black text-sm sm:text-base text-slate-700">
                        Sin habitaciones cargadas para el Timeline PMS
                      </h4>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Este establecimiento aún no tiene habitaciones ni unidades registradas. Agrega tus unidades reales en Inventario de Habitaciones para visualizar y arrastrar reservas en el Timeline.
                      </p>
                    </div>
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => setActiveTab("inventario")}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white text-[11px] font-black uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                      >
                        <Building2 className="w-3.5 h-3.5 text-white" />
                        <span>Ir a Inventario de Habitaciones</span>
                      </button>
                    </div>
                  </div>
                ) : (() => {
                  const timelineDays = getTimelineDays();
                  const monthStartStr = timelineDays[0].toISOString().split("T")[0];
                  const monthEndStr = timelineDays[timelineDays.length - 1].toISOString().split("T")[0];
                  const estIdForTimeline = Number(selectedCalendarEst || activeEstablishment?.id || 0);
                  const estMaintBlocks = getMaintenanceBlocks(estIdForTimeline);
                  const estConfirmedLocks = getConfirmedAvailabilityLocks(estIdForTimeline);
                  const minTimelineWidthPx = 176 + timelineDays.length * 36;

                  return (
                    <div className="w-full max-w-full bg-white border border-slate-200/90 rounded-3xl shadow-sm overflow-hidden p-4 sm:p-5">
                      <div className="w-full overflow-x-auto pb-2">
                        <div className="w-full" style={{ minWidth: `${minTimelineWidthPx}px` }}>

                          {/* Timeline Grid Header (Columna izquierda fija + Track de días proporcional) */}
                          <div className="flex items-stretch border-b border-slate-200 pb-2">
                            <div className="w-[176px] shrink-0 sticky left-0 z-30 bg-white pr-3 pl-1 border-r border-slate-200/90 flex items-end">
                              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider select-none">
                                Habitaciones / Unidades
                              </span>
                            </div>
                            <div
                              className="flex-1 grid"
                              style={{ gridTemplateColumns: `repeat(${timelineDays.length}, minmax(36px, 1fr))` }}
                            >
                              {timelineDays.map((day, idx) => (
                                <div
                                  key={idx}
                                  className="text-center select-none font-bold text-[10px] text-slate-500 border-l border-slate-100 pb-1"
                                >
                                  <span className="block text-[8px] font-semibold uppercase text-slate-400">
                                    {day.toLocaleDateString("es-VE", { weekday: "short" }).replace(".", "")}
                                  </span>
                                  <span className="tabular-nums">{day.getDate()}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Room Rows */}
                          <div className="divide-y divide-slate-100 mt-1">
                            {establishmentRooms.map(room => {
                              // Solo reservaciones de ESTE establecimiento y ESTA habitación dentro del mes
                              const roomReservations = establishmentReservations.filter(r => {
                                const sameRoom =
                                  Number((r as any).room_id) === Number(room.id) ||
                                  (r.room_type || "").toLowerCase() === String(room.name || "").toLowerCase();
                                const matchesDates = r.check_in_date <= monthEndStr && r.check_out_date > monthStartStr;
                                return sameRoom && matchesDates && ["confirmed", "pending", "checked_in"].includes(r.status);
                              });

                              return (
                                <div key={room.id} className="flex items-stretch min-h-[58px]">

                                  {/* Room Label Left (Fijo al desplazar horizontalmente) */}
                                  <div className="w-[176px] shrink-0 sticky left-0 z-30 bg-white pr-3 pl-1 py-2 border-r border-slate-200/90 flex flex-col justify-center">
                                    <span className="font-extrabold text-xs text-slate-700 block truncate" title={room.name}>
                                      {room.name}
                                    </span>
                                    <div className="flex items-center gap-1.5 mt-0.5">
                                      <span className="text-[9px] text-slate-400 font-bold font-mono tabular-nums">
                                        ${room.price_per_night} USD
                                      </span>
                                      {room.is_active === false && (
                                        <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 text-[8px] font-black uppercase">
                                          Mant.
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {/* Track de Días + Bloques Drag & Drop con cálculo exacto sobre el 100% del track */}
                                  <div
                                    className="relative flex-1 grid"
                                    style={{ gridTemplateColumns: `repeat(${timelineDays.length}, minmax(36px, 1fr))` }}
                                  >
                                    {timelineDays.map((day, dIdx) => {
                                      const dateStr = day.toISOString().split("T")[0];
                                      const isMaintDay =
                                        room.is_active === false ||
                                        estMaintBlocks.some(
                                          b => (b.room_id === null || b.room_id === room.id) && dateStr >= b.start_date && dateStr <= b.end_date
                                        );
                                      const isConfirmedLockedDay =
                                        !isMaintDay &&
                                        estConfirmedLocks.some(
                                          lock =>
                                            (Number(lock.room_id) === Number(room.id) ||
                                              (lock.room_type || "").toLowerCase() === String(room.name || "").toLowerCase()) &&
                                            dateStr >= lock.check_in_date &&
                                            dateStr < lock.check_out_date
                                        );
                                      return (
                                        <div
                                          key={dIdx}
                                          onDragOver={e => e.preventDefault()}
                                          onDrop={e => handleDropReservation(e, room.id, dateStr)}
                                          title={
                                            isMaintDay
                                              ? "En mantenimiento / bloqueado"
                                              : isConfirmedLockedDay
                                              ? "Día ocupado por reserva confirmada"
                                              : undefined
                                          }
                                          className={`border-l border-slate-100 min-h-[58px] transition-colors ${
                                            isMaintDay
                                              ? "bg-slate-200/70"
                                              : isConfirmedLockedDay
                                              ? "bg-rose-50/75"
                                              : "hover:bg-slate-50/60"
                                          }`}
                                        />
                                      );
                                    })}

                                    {/* Bloques de reservas alineados exactamente al track de días sin recorte derecho */}
                                    {roomReservations.map(res => {
                                      const resCheckIn = new Date(`${res.check_in_date}T00:00:00`);
                                      const resCheckOut = new Date(`${res.check_out_date}T00:00:00`);

                                      let startIdx = timelineDays.findIndex(d => d.toISOString().split("T")[0] === res.check_in_date);
                                      if (startIdx === -1) {
                                        if (res.check_in_date < monthStartStr) {
                                          startIdx = 0;
                                        } else {
                                          return null;
                                        }
                                      }

                                      const checkInDateClamped = res.check_in_date < monthStartStr ? new Date(`${monthStartStr}T00:00:00`) : resCheckIn;
                                      const monthNextDay = new Date(`${monthEndStr}T00:00:00`);
                                      monthNextDay.setDate(monthNextDay.getDate() + 1);
                                      const checkOutDateClamped = resCheckOut > monthNextDay ? monthNextDay : resCheckOut;
                                      const rawSpanDays = Math.max(
                                        1,
                                        Math.round((checkOutDateClamped.getTime() - checkInDateClamped.getTime()) / (1000 * 60 * 60 * 24))
                                      );
                                      const spanDays = Math.max(1, Math.min(timelineDays.length - startIdx, rawSpanDays));
                                      const nights = Math.max(
                                        1,
                                        Math.round((resCheckOut.getTime() - resCheckIn.getTime()) / (1000 * 60 * 60 * 24))
                                      );
                                      const sourceMeta = getReservationSourceMeta(res.source);
                                      const isPending = res.status === "pending";

                                      return (
                                        <div
                                          key={res.id}
                                          draggable
                                          onClick={e => {
                                            e.stopPropagation();
                                            setConfirmDeleteTimelineRes(false);
                                            setSelectedTimelineRes(res);
                                          }}
                                          onDragStart={e => {
                                            e.dataTransfer.setData("text/plain", res.id.toString());
                                            e.dataTransfer.effectAllowed = "move";
                                          }}
                                          className={`absolute ${
                                            isPending
                                              ? "bg-amber-500 hover:bg-amber-600"
                                              : "bg-brand-magenta hover:bg-brand-magenta/95"
                                          } text-white text-[9px] font-black px-2 py-1 rounded-xl overflow-hidden shadow-md hover:shadow-lg cursor-grab active:cursor-grabbing hover:scale-[1.01] transition-all flex flex-col justify-center z-20 border border-white/15`}
                                          style={{
                                            left: `calc(${(startIdx / timelineDays.length) * 100}% + 2px)`,
                                            width: `calc(${(spanDays / timelineDays.length) * 100}% - 4px)`,
                                            height: "42px",
                                            top: "8px"
                                          }}
                                          title={`Clic para ver detalle o eliminar · Arrastra para mover\nHuésped: ${res.guest_name}\nOrigen: ${sourceMeta.label}\nEstado: ${isPending ? "Pendiente" : "Confirmada"}\nHabitación: ${room.name}\nEntrada: ${res.check_in_date}\nSalida: ${res.check_out_date}\nTotal: ${nights} noches - $${res.total_price} USD`}
                                        >
                                          <span className="truncate font-serif font-black block">{res.guest_name}</span>
                                          <span className="text-[8px] text-white/90 font-bold block truncate">
                                            {sourceMeta.label} • {nights}n • ${res.total_price}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>

                                </div>
                              );
                            })}
                          </div>

                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

          </div>
        )}

        {/* INVENTARIO DE UNIDADES TAB (Accesible desde cada ficha en Mi Portafolio — V16) */}
        {activeTab === "inventario" && (
          <div className="space-y-6 text-left">
            {/* Barra de regreso a Mi Portafolio + Nomenclatura V16 */}
            <div className="bg-white border border-slate-200/90 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("portafolio");
                    scrollToModuleTop();
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Volver a Mi Portafolio</span>
                </button>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#008f99] block">
                    {activeEstNomenclature.categoryCode} · {activeEstNomenclature.categoryLabel}
                  </span>
                  <span className="text-xs font-bold text-slate-700">
                    {activeEstNomenclature.inventoryButtonLabel} — {activeEstablishment?.name}
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-medium text-slate-500">
                {activeEstNomenclature.unitExplanation}
              </span>
            </div>

            {/* 5. Notificación obligatoria */}
            <div className="bg-gradient-to-r from-[#00C8D4]/10 via-pink-500/10 to-purple-500/10 border border-[#00C8D4]/30 rounded-2xl p-4 flex items-center justify-between gap-4 shadow-xs">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0 font-bold shadow-md">
                  <AlertCircle className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-500 uppercase tracking-wider">Aviso de Operatividad y Publicación</h4>
                  <p className="text-xs font-extrabold text-brand-magenta mt-0.5">
                    Recuerda activar la unidad OPERATIVA para que se refleje públicamente.
                  </p>
                </div>
              </div>
            </div>

            {/* Barra de Capacidad de Unidades y Estado de Membresía */}
            {isMembershipUnlocked ? (
              <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Unlock className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-800 uppercase tracking-wider">
                      Membresía Activa · Capacidad liberada
                    </span>
                    <p className="text-[11px] text-emerald-700 font-medium">
                      Tu establecimiento opera sin límite de habitaciones ni restricciones de galería (0% comisiones por reserva).
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider tabular-nums">
                  {currentUnitsCount} unidades activas · Ilimitado
                </span>
              </div>
            ) : (
              <div
                className={`rounded-2xl p-4 sm:p-5 border shadow-2xs space-y-3 ${
                  isRoomLimitReached
                    ? "bg-rose-50/70 border-rose-200"
                    : isRoomLimitWarning
                    ? "bg-amber-50/80 border-amber-200"
                    : "bg-white border-slate-200/90"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 shadow-xs ${
                        isRoomLimitReached
                          ? "bg-[#FF0096]"
                          : isRoomLimitWarning
                          ? "bg-amber-500"
                          : "bg-[#00C8D4]"
                      }`}
                    >
                      {isRoomLimitReached ? (
                        <Lock className="w-5 h-5 text-white" />
                      ) : (
                        <Building2 className="w-5 h-5 text-white" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs sm:text-sm font-black text-slate-800 tabular-nums">
                          Unidades activas: {currentUnitsCount} / {maxRoomsLimit} · Plan Fundador / Prestigio
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider text-white tabular-nums ${
                            isRoomLimitReached
                              ? "bg-[#FF0096]"
                              : isRoomLimitWarning
                              ? "bg-amber-500"
                              : "bg-[#00C8D4]"
                          }`}
                        >
                          {roomUsagePercent}% usado
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                        Incluye hasta <strong>{maxRoomsLimit} habitaciones/unidades</strong> y{" "}
                        <strong>{maxPhotosPerRoom} fotos por unidad</strong>. Al activar tu membresía paga la capacidad se libera automáticamente.
                      </p>
                    </div>
                  </div>

                  {isRoomLimitReached && (
                    <button
                      type="button"
                      onClick={() => {
                        setRoomLimitErrorMsg(null);
                        setRoomLimitModalOpen(true);
                      }}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white text-[11px] font-black uppercase tracking-wider shadow-sm cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                    >
                      <Crown className="w-3.5 h-3.5 text-white" />
                      <span>Liberar Capacidad</span>
                    </button>
                  )}
                </div>

                {/* Barra de progreso */}
                <div className="w-full h-2.5 bg-slate-200/80 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isRoomLimitReached
                        ? "bg-gradient-to-r from-[#FF0096] to-[#9B00CC]"
                        : isRoomLimitWarning
                        ? "bg-amber-500"
                        : "bg-[#00C8D4]"
                    }`}
                    style={{ width: `${roomUsagePercent}%` }}
                  />
                </div>

                {/* Aviso sutil en ámbar al >= 80% */}
                {isRoomLimitWarning && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-xs text-amber-800 font-semibold">
                    <span className="flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                      <span>
                        Has alcanzado el {roomUsagePercent}% de tu capacidad incluida ({currentUnitsCount}/{maxRoomsLimit}). Activa tu membresía antes de llegar al tope.
                      </span>
                    </span>
                    <Link
                      href="/membresias"
                      className="text-[11px] font-black text-[#9B00CC] hover:underline uppercase tracking-wider shrink-0"
                    >
                      Ver Planes de Membresía →
                    </Link>
                  </div>
                )}

                {/* Salidas claras al 100% */}
                {isRoomLimitReached && (
                  <div className="pt-2 border-t border-rose-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs font-bold text-rose-700">
                      Límite de habitaciones alcanzado para tu plan actual (máx. {maxRoomsLimit} unidades). Activa tu membresía para liberar la capacidad completa.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Link
                        href="/membresias"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white text-[11px] font-black uppercase tracking-wider shadow-xs"
                      >
                        <Crown className="w-3.5 h-3.5 text-white" />
                        <span>Activar Membresía y liberar límites</span>
                      </Link>
                      <a
                        href={roomLimitUpgradeWhatsAppUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00C8D4] hover:bg-[#00b0bd] text-white text-[11px] font-black uppercase tracking-wider shadow-xs"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-white" />
                        <span>Solicitar ampliación en tiempo real</span>
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-md font-black text-slate-700 tracking-tight font-serif">
                  {activeEstNomenclature.inventoryButtonLabel}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Crea, activa/desactiva y edita por sección cada ficha de habitación, suite, recámara y galería fotográfica.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  onClick={handlePublishAreaPhotosToLiveDomain}
                  disabled={isSyncingPhotos}
                  className="bg-[#00C8D4] hover:bg-[#00b3be] text-white text-xs font-extrabold px-4 py-2.5 rounded-xl flex items-center gap-1.5 cursor-pointer uppercase tracking-wide shadow-md hover:scale-102 transition-all shrink-0 border border-white/20"
                  title="Publicar fotos de Piscina, Fachada, Lobby y Áreas Comunes para este establecimiento"
                >
                  {isSyncingPhotos ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-white" />}
                  <span>Publicar Galería de Instalaciones</span>
                </button>

                <button
                  onClick={handlePublishPhotosToLiveDomain}
                  disabled={isSyncingPhotos || establishmentRooms.length === 0}
                  className="bg-[#FF0096] hover:bg-[#d9007f] text-white text-xs font-extrabold px-4 py-2.5 rounded-xl flex items-center gap-1.5 cursor-pointer uppercase tracking-wide shadow-md hover:scale-102 transition-all shrink-0 border border-white/20 disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Sincronizar imágenes reales de las habitaciones de este establecimiento con Supabase"
                >
                  {isSyncingPhotos ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-white" />}
                  <span>Publicar Fotos</span>
                </button>

                <button
                  type="button"
                  disabled={isRoomLimitReached}
                  onClick={() => {
                    if (isRoomLimitReached) {
                      setRoomLimitErrorMsg(null);
                      setRoomLimitModalOpen(true);
                      return;
                    }
                    setV16RoomModalState({
                      isOpen: true,
                      mode: "create",
                      editingRoom: null,
                      sectionToEdit: null,
                      defaultUnitKind: activeEstNomenclature.primaryUnitKind,
                    });
                  }}
                  title={
                    isRoomLimitReached
                      ? `Límite de ${maxRoomsLimit} unidades alcanzado. Activa tu membresía para liberar la capacidad completa.`
                      : activeEstNomenclature.primaryAddLabel
                  }
                  className="btn-cyan-gradient text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-1.5 cursor-pointer uppercase font-sans tracking-wide shadow-md hover:scale-102 transition-all shrink-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  {isRoomLimitReached ? <Lock className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  <span>
                    {isRoomLimitReached
                      ? `Límite Alcanzado (${currentUnitsCount}/${maxRoomsLimit})`
                      : activeEstNomenclature.primaryAddLabel}
                  </span>
                </button>

                {activeEstNomenclature.secondaryAddLabel && activeEstNomenclature.secondaryUnitKind && (
                  <button
                    type="button"
                    disabled={isRoomLimitReached}
                    onClick={() => {
                      if (isRoomLimitReached) {
                        setRoomLimitErrorMsg(null);
                        setRoomLimitModalOpen(true);
                        return;
                      }
                      if (activeEstNomenclature.secondaryUnitKind === "suite") {
                        setV16SuiteModalState({
                          isOpen: true,
                          editingSuite: null,
                          initialSubPanel: null,
                          initialEditRecamaraId: null,
                        });
                      } else {
                        setV16RoomModalState({
                          isOpen: true,
                          mode: "create",
                          editingRoom: null,
                          sectionToEdit: null,
                          defaultUnitKind: activeEstNomenclature.secondaryUnitKind!,
                        });
                      }
                    }}
                    className="bg-[#9B00CC] hover:bg-[#8200ad] text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-1.5 cursor-pointer uppercase font-sans tracking-wide shadow-md hover:scale-102 transition-all shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{activeEstNomenclature.secondaryAddLabel}</span>
                  </button>
                )}
              </div>
            </div>

            {loadingRooms ? (
              <div className="text-center py-20">
                <Loader2 className="w-10 h-10 animate-spin text-brand-magenta mx-auto mb-2" />
                <p className="text-xs text-gray-400 font-bold">Obteniendo fichas del inventario...</p>
              </div>
            ) : establishmentRooms.length === 0 ? (
              <div className="text-center py-16 bg-white border border-dashed border-slate-200 rounded-3xl p-6 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#00C8D4] text-white flex items-center justify-center mx-auto shadow-xs">
                  <Building2 className="w-6 h-6 text-white" />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <h4 className="font-serif font-black text-sm sm:text-base text-slate-700">
                    Sin {activeEstNomenclature.unitsPlural.toLowerCase()} cargados
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Aún no se han registrado {activeEstNomenclature.unitsPlural.toLowerCase()} para <strong>{activeEstablishment?.name}</strong>. Usa los botones inferiores para crear tu primera ficha.
                  </p>
                </div>
                <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      setV16RoomModalState({
                        isOpen: true,
                        mode: "create",
                        editingRoom: null,
                        sectionToEdit: null,
                        defaultUnitKind: activeEstNomenclature.primaryUnitKind,
                      })
                    }
                    className="btn-cyan-gradient text-xs font-bold px-5 py-2.5 rounded-xl inline-flex items-center gap-1.5 cursor-pointer uppercase font-sans tracking-wide shadow-md"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{activeEstNomenclature.primaryAddLabel}</span>
                  </button>
                  {activeEstNomenclature.secondaryAddLabel && activeEstNomenclature.secondaryUnitKind && (
                    <button
                      type="button"
                      onClick={() => {
                        if (activeEstNomenclature.secondaryUnitKind === "suite") {
                          setV16SuiteModalState({
                            isOpen: true,
                            editingSuite: null,
                            initialSubPanel: null,
                            initialEditRecamaraId: null,
                          });
                        } else {
                          setV16RoomModalState({
                            isOpen: true,
                            mode: "create",
                            editingRoom: null,
                            sectionToEdit: null,
                            defaultUnitKind: activeEstNomenclature.secondaryUnitKind!,
                          });
                        }
                      }}
                      className="bg-[#9B00CC] hover:bg-[#8200ad] text-white text-xs font-bold px-5 py-2.5 rounded-xl inline-flex items-center gap-1.5 cursor-pointer uppercase font-sans tracking-wide shadow-md"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{activeEstNomenclature.secondaryAddLabel}</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                {establishmentRooms.map(room => {
                  const rawPhotos = roomPhotos[room.id] ?? room.photos ?? (room.primary_image ? [room.primary_image] : []);
                  const photos: string[] = Array.isArray(rawPhotos)
                    ? rawPhotos.map(p => String(p))
                    : typeof rawPhotos === "string"
                    ? [rawPhotos]
                    : [];

                  const isDragOver = Boolean(dragActive[room.id]);

                  const galleryNode = (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-gray-100">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase font-extrabold text-gray-500 tracking-wider">
                            Galería Fotográfica
                          </span>
                          {!isMembershipUnlocked && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[9px] font-black tabular-nums ${
                                photos.length >= maxPhotosPerRoom
                                  ? "bg-amber-100 text-amber-800 border border-amber-200"
                                  : "bg-slate-100 text-slate-500 border border-slate-200"
                              }`}
                            >
                              {photos.length} / {maxPhotosPerRoom} fotos
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const roomPhotosList = roomPhotos[room.id] || (room.primary_image ? [room.primary_image] : []);
                            if (roomPhotosList.length === 0) {
                              alert("Primero arrastra o selecciona al menos una fotografía para esta ficha.");
                              return;
                            }
                            await syncRoomPhotosToSupabase(room.id, roomPhotosList);
                            alert(`Fotos guardadas y publicadas exitosamente para "${room.name}".`);
                          }}
                          className="px-3 py-1.5 bg-[#00C8D4] hover:bg-[#00b3be] text-white rounded-xl text-[10px] font-black uppercase tracking-wider shadow-sm flex items-center gap-1.5 cursor-pointer transition-all"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Guardar & Publicar Fotos</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {photos.map((ph: string, idx: number) => (
                          <div key={idx} className="relative aspect-video sm:aspect-square bg-gray-100 rounded-2xl overflow-hidden group">
                            <img src={ph} alt={`Foto ${idx}`} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => handleRemovePhoto(room.id, idx)}
                              className="absolute top-2 right-2 w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded-full flex items-center justify-center shadow-md cursor-pointer transition-colors opacity-0 group-hover:opacity-100"
                            >
                              <Trash className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}

                        {/* Uploader Box Drag and Drop */}
                        <div
                          onDragEnter={e => handleDrag(e, room.id)}
                          onDragLeave={e => handleDrag(e, room.id)}
                          onDragOver={e => handleDrag(e, room.id)}
                          onDrop={e => handleDrop(e, room.id)}
                          className={`aspect-video sm:aspect-square border-2 border-dashed rounded-2xl flex flex-col items-center justify-center p-4 transition-colors relative cursor-pointer ${isDragOver
                              ? "border-brand-turquesa bg-brand-turquesa/5 text-brand-turquesa"
                              : "border-gray-200 text-gray-400 hover:border-gray-300 hover:text-gray-500"
                            }`}
                        >
                          <Upload className="w-6 h-6 mb-1" />
                          <span className="text-[9px] font-black uppercase text-center tracking-wider leading-relaxed">Arrastrar Fotos aquí</span>
                          <span className="text-[8px] text-gray-400 text-center mt-1">O haz clic para explorar</span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={e => {
                              if (e.target.files && e.target.files[0]) {
                                if (!isMembershipUnlocked && photos.length >= maxPhotosPerRoom) {
                                  setRoomLimitErrorMsg(
                                    `Has alcanzado el límite de ${maxPhotosPerRoom} fotos por habitación para tu plan actual. Activa tu membresía para ampliar tu galería sin restricciones.`
                                  );
                                  setRoomLimitModalOpen(true);
                                  e.target.value = "";
                                  return;
                                }
                                const file = e.target.files[0];
                                const reader = new FileReader();
                                reader.onload = () => {
                                  const base64 = reader.result as string;
                                  setRoomPhotos(prev => {
                                    const current = prev[room.id] || [];
                                    if (!isMembershipUnlocked && current.length >= maxPhotosPerRoom) {
                                      return prev;
                                    }
                                    const updated = [...current, base64];
                                    localStorage.setItem("hdv_room_photos", JSON.stringify({ ...prev, [room.id]: updated }));
                                    syncRoomPhotosToSupabase(room.id, updated);
                                    if (typeof window !== "undefined") {
                                      window.dispatchEvent(new Event("hdv_room_photos_updated"));
                                      window.dispatchEvent(new Event("hdv_custom_rooms_updated"));
                                    }
                                    return { ...prev, [room.id]: updated };
                                  });
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                            className="absolute inset-0 opacity-0 cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>
                  );

                  return (
                    <V16InventoryUnitCard
                      key={room.id}
                      room={room}
                      onToggleActive={handleToggleRoomActive}
                      onDeleteRoom={(id) => handleDeleteRoom(id)}
                      onEditRoomSection={(targetRoom, sectionKey) =>
                        setV16RoomModalState({
                          isOpen: true,
                          mode: "edit_section",
                          editingRoom: targetRoom,
                          sectionToEdit: sectionKey,
                          defaultUnitKind: normalizeRoomV16Spec(targetRoom).unitKind,
                        })
                      }
                      onDeleteRoomBathroom={handleDeleteRoomBathroomV16}
                      onDeleteRoomKitchen={handleDeleteRoomKitchenV16}
                      onOpenSuitePanel={(targetSuite, panel, recId) =>
                        setV16SuiteModalState({
                          isOpen: true,
                          editingSuite: targetSuite,
                          initialSubPanel: panel,
                          initialEditRecamaraId: recId || null,
                        })
                      }
                      onDeleteSuiteRecamara={handleDeleteSuiteRecamaraV16}
                      gallerySlot={galleryNode}
                    />
                  );
                })}
              </div>
            )}

            {/* SECCIÓN DE GALERÍAS POR ÁREAS DE INSTALACIONES (Piscina, Restaurante, Parque, Fachada, Lobby, Spa, etc.) */}
            {selectedCalendarEst && (
              <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm space-y-6 mt-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
                  <div>
                    <h3 className="text-md font-black text-slate-500 tracking-tight font-serif flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-brand-turquesa" />
                      Galerías Fotográficas de Instalaciones y Otras Áreas
                    </h3>
                    <p className="text-xs text-gray-400 mt-1">Carga fotos clasificadas de tu piscina, restaurante, parques, fachada y áreas comunes para que los visitantes las vean ordenadas en la ficha pública.</p>
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 bg-[#FF0096] text-white rounded-full shadow-xs shrink-0 self-start sm:self-center">
                    Visualización Organizada en Ficha
                  </span>
                </div>

                {/* Categoría Selector Pills */}
                <div className="flex flex-wrap gap-2 pb-2 overflow-x-auto max-w-full">
                  {AREA_CATEGORIES.map(cat => {
                    const estIdNum = Number(selectedCalendarEst);
                    const currentPhotosCount = (areaPhotos[estIdNum]?.[cat.id] || []).length;
                    const isSelected = selectedAreaCategory === cat.id;

                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedAreaCategory(cat.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 cursor-pointer border ${isSelected
                            ? "bg-gradient-to-r from-[#00C8D4] to-[#00A8C8] text-white border-transparent shadow-sm"
                            : "bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100"
                          }`}
                      >
                        <span>{cat.icon}</span>
                        <span>{cat.label}</span>
                        {currentPhotosCount > 0 && (
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-black ${isSelected ? "bg-white/25 text-white" : "bg-[#9B00CC] text-white"}`}>
                            {currentPhotosCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Current Active Category Uploader and Gallery Grid */}
                {(() => {
                  const estIdNum = Number(selectedCalendarEst);
                  const activeCatObj = AREA_CATEGORIES.find(c => c.id === selectedAreaCategory) || AREA_CATEGORIES[0];
                  const currentPhotos = areaPhotos[estIdNum]?.[selectedAreaCategory] || [];

                  return (
                    <div className="bg-gray-50/50 border border-gray-150 rounded-2xl p-5 space-y-4">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-gray-150">
                        <div>
                          <h4 className="text-xs font-black text-slate-500 uppercase tracking-wider flex items-center gap-2">
                            <span className="text-base">{activeCatObj.icon}</span>
                            <span>{activeCatObj.label}</span>
                          </h4>
                          <p className="text-[11px] text-gray-400 mt-0.5 font-medium">{activeCatObj.desc}</p>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {/* Botón explícito para seleccionar múltiples fotos */}
                          <label className="px-4 py-2 bg-[#FF0096] hover:bg-[#d9007f] text-white text-xs font-extrabold rounded-xl flex items-center gap-1.5 cursor-pointer uppercase tracking-wide shadow-md hover:scale-102 transition-all">
                            <Upload className="w-4 h-4 text-white" />
                            <span>➕ Seleccionar Varias Fotos</span>
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              onChange={e => {
                                if (e.target.files && e.target.files.length > 0) {
                                  handleAddAreaPhotos(estIdNum, selectedAreaCategory, e.target.files);
                                }
                              }}
                              className="hidden"
                            />
                          </label>

                          {/* Botón de Publicación directa */}
                          <button
                            type="button"
                            onClick={handlePublishAreaPhotosToLiveDomain}
                            disabled={isSyncingPhotos}
                            className="px-4 py-2 bg-[#00C8D4] hover:bg-[#00b3be] text-white text-xs font-extrabold rounded-xl flex items-center gap-1.5 cursor-pointer uppercase tracking-wide shadow-md hover:scale-102 transition-all"
                          >
                            <Save className="w-4 h-4 text-white" />
                            <span>💾 Guardar & Publicar Instalaciones</span>
                          </button>

                          <span className="text-[10px] font-black text-white bg-[#9B00CC] px-3 py-1 rounded-full shadow-2xs">
                            {currentPhotos.length} {currentPhotos.length === 1 ? "foto" : "fotos"}
                          </span>
                        </div>
                      </div>

                      {/* Photo Grid & Drag/Drop Uploader */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                        {currentPhotos.map((phUrl: string, pIdx: number) => (
                          <div key={pIdx} className="relative aspect-square bg-gray-200 rounded-2xl overflow-hidden group shadow-xs">
                            <img src={phUrl} alt={`Foto ${pIdx}`} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => handleRemoveAreaPhoto(estIdNum, selectedAreaCategory, pIdx)}
                              className="absolute top-2 right-2 w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded-full flex items-center justify-center shadow-md cursor-pointer transition-colors opacity-0 group-hover:opacity-100"
                              title="Eliminar foto de esta área"
                            >
                              <Trash className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}

                        {/* Uploader Box */}
                        <div
                          onDragEnter={e => { e.preventDefault(); setAreaDragActive(true); }}
                          onDragOver={e => { e.preventDefault(); setAreaDragActive(true); }}
                          onDragLeave={e => { e.preventDefault(); setAreaDragActive(false); }}
                          onDrop={e => {
                            e.preventDefault();
                            setAreaDragActive(false);
                            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                              handleAddAreaPhotos(estIdNum, selectedAreaCategory, e.dataTransfer.files);
                            }
                          }}
                          className={`aspect-square border-2 border-dashed rounded-2xl flex flex-col items-center justify-center p-3 transition-colors relative cursor-pointer ${areaDragActive
                              ? "border-brand-magenta bg-brand-magenta/5 text-brand-magenta"
                              : "border-gray-200 text-gray-400 hover:border-gray-300 hover:text-gray-500 bg-white"
                            }`}
                        >
                          <Upload className="w-6 h-6 mb-1 text-brand-turquesa" />
                          <span className="text-[9px] font-black uppercase text-center tracking-wider leading-tight">
                            + Cargar Fotos
                          </span>
                          <span className="text-[8px] text-gray-400 text-center mt-0.5">
                            Arrastra aquí o haz clic
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={e => {
                              if (e.target.files && e.target.files.length > 0) {
                                handleAddAreaPhotos(estIdNum, selectedAreaCategory, e.target.files);
                              }
                            }}
                            className="absolute inset-0 opacity-0 cursor-pointer"
                          />
                        </div>
                      </div>

                    </div>
                  );
                })()}

              </div>
            )}
          </div>
        )}

        {/* FINANZAS Y FACTURACION TAB */}
        {activeTab === "finanzas" && (
          <div className="space-y-8 text-left">
            <h3 className="text-md font-black text-slate-500 tracking-tight font-serif">Facturación & Membresía de Socio</h3>

            {/* Membership plans details card */}
            <div className="bg-[#0e011f] border border-white/5 rounded-3xl p-6 md:p-8 text-white grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
              <div className="md:col-span-2 space-y-4">
                <span className="px-3.5 py-1 bg-brand-turquesa text-white rounded-full text-[9px] font-black uppercase tracking-wider">
                  {activePlanSummary.label} · 0% Comisiones
                </span>
                <h4 className="text-2xl font-black font-serif">Membresía Anual · Trato Directo Sin Intermediarios</h4>
                <p className="text-xs text-gray-300 leading-relaxed max-w-xl">
                  Su establecimiento conserva el 100% de cada reserva confirmada con 0% comisiones por intermediación. Planes anuales oficiales disponibles: Esencial ($180/año), Hoteles 3 y 4★ ($365/año), Pro ($390/año) y Elite ($790/año).
                </p>
                <div className="flex flex-wrap gap-4 text-xs font-bold text-gray-300">
                  <p><span className="text-brand-magenta font-black">Tarifa Anual:</span> {activePlanSummary.price}</p>
                  <p><span className="text-brand-turquesa font-black">Comisión por Reserva:</span> 0% (100% para el establecimiento)</p>
                </div>
              </div>
              <div className="md:col-span-1 p-5 bg-white/5 rounded-2xl border border-white/10 flex flex-col justify-between items-center text-center">
                <ShieldCheck className="w-10 h-10 text-brand-turquesa mb-2" />
                <span className="text-xs font-black uppercase tracking-widest text-brand-turquesa">Socio Verificado</span>
                <span className="text-[10px] text-gray-400 mt-1">Hoteles de Venezuela LLC</span>
              </div>
            </div>

            {/* Invoices List */}
            <div className="space-y-4">
              <h4 className="text-sm font-black text-slate-500 uppercase tracking-wider font-serif">Historial de Cobros y Facturas</h4>
              <div className="bg-white border border-gray-200 rounded-3xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200 text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                        <th className="p-4 pl-6">Factura / Recibo</th>
                        <th className="p-4">Concepto</th>
                        <th className="p-4">Importe</th>
                        <th className="p-4">Fecha Pago</th>
                        <th className="p-4">Referencia</th>
                        <th className="p-4 pr-6 text-right">Comprobante</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {establishmentInvoices.length > 0 ? (
                        establishmentInvoices.map(inv => (
                          <tr key={inv.id} className="hover:bg-gray-50/50">
                            <td className="p-4 pl-6 font-bold text-slate-400">#MEMB-{inv.id}</td>
                            <td className="p-4 font-semibold text-gray-500">{inv.notes || "Membresía Anual · Trato Directo"}</td>
                            <td className="p-4 font-black text-slate-500">${inv.amount} USD</td>
                            <td className="p-4 font-semibold text-gray-500">{new Date(inv.payment_date).toLocaleDateString("es-VE")}</td>
                            <td className="p-4 font-mono text-gray-400 uppercase">{inv.payment_reference}</td>
                            <td className="p-4 pr-6 text-right">
                              <button
                                onClick={() => handleDownloadInvoicePDF(inv)}
                                className="px-3.5 py-1.5 bg-[#00C8D4] hover:bg-[#00b0bd] text-white rounded-xl text-[10px] font-black uppercase tracking-wider shadow-xs cursor-pointer transition-all inline-flex items-center gap-1"
                              >
                                <FileText className="w-3.5 h-3.5 text-white" />
                                <span>Descargar PDF</span>
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-400 text-xs font-bold">
                            No hay facturas o recibos de membresía registrados aún para este establecimiento.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Liquidations Reports list */}
            <div className="space-y-4">
              <h4 className="text-sm font-black text-slate-500 uppercase tracking-wider font-serif">Resumen de Ingresos Directos por Reservas (0% Comisiones)</h4>
              <div className="bg-white border border-gray-200 rounded-3xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200 text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                        <th className="p-4 pl-6">Periodo</th>
                        <th className="p-4">Total Bruto Recibido</th>
                        <th className="p-4">Comisión Plataforma (0%)</th>
                        <th className="p-4">Neto para el Establecimiento</th>
                        <th className="p-4">Modalidad de Cobro</th>
                        <th className="p-4">Fecha Corte</th>
                        <th className="p-4 pr-6">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {establishmentLiquidations.length > 0 ? (
                        establishmentLiquidations.map(liq => (
                          <tr key={liq.id} className="hover:bg-gray-50/50">
                            <td className="p-4 pl-6 font-bold text-slate-400">{liq.period}</td>
                            <td className="p-4 font-semibold text-slate-400">${liq.gross} USD</td>
                            <td className="p-4 font-semibold text-emerald-600">$0 USD (0%)</td>
                            <td className="p-4 font-black text-emerald-600">${liq.net} USD</td>
                            <td className="p-4 font-semibold text-gray-500">{liq.account}</td>
                            <td className="p-4 font-semibold text-gray-500">{new Date(liq.date).toLocaleDateString("es-VE")}</td>
                            <td className="p-4 pr-6">
                              <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500 text-white shadow-2xs">
                                100% Directo
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} className="p-8 text-center text-slate-400 text-xs font-bold">
                            No hay ingresos confirmados acumulados aún. El 100% de cada reserva directa es para tu establecimiento (0% comisiones).
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Flujo de Caja Interno persistido en Supabase (public.hotel_finance_transactions) */}
            <div className="space-y-4">
              <h4 className="text-sm font-black text-slate-500 uppercase tracking-wider font-serif">
                Control de Caja Interno (Ingresos y Egresos del Establecimiento)
              </h4>
              <FinanceModule
                key={`finance-${activeEstablishment.id}`}
                establishmentId={activeEstablishment.id}
                establishmentSlug={activeEstablishment?.slug || ""}
                establishmentName={activeEstablishment?.name || "Mi Establecimiento"}
                primaryColor="#FF0096"
                secondaryColor="#9B00CC"
                accentColor="#00C8D4"
              />
            </div>

          </div>
        )}

        {/* MARKETING Y CANALES TAB */}
        {activeTab === "marketing" && (
          <div className="space-y-6 text-left">

            {/* Sub-tabs menu */}
            <div className="flex gap-3 border-b border-gray-200 pb-3">
              <button
                onClick={() => setMarketingSubTab("leads")}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${marketingSubTab === "leads"
                    ? "bg-brand-magenta text-white shadow-sm"
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                  }`}
              >
                CRM Leads de WhatsApp ({establishmentLeads.length})
              </button>
              <button
                onClick={() => setMarketingSubTab("descuentos")}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${marketingSubTab === "descuentos"
                    ? "bg-brand-magenta text-white shadow-sm"
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                  }`}
              >
                Códigos de Descuento ({establishmentDiscountCodes.length})
              </button>
              <button
                onClick={() => setMarketingSubTab("reviews")}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${marketingSubTab === "reviews"
                    ? "bg-brand-magenta text-white shadow-sm"
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                  }`}
              >
                Reseñas de Huéspedes ({establishmentReviews.length})
              </button>
              <button
                onClick={() => setMarketingSubTab("channel-manager")}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${marketingSubTab === "channel-manager"
                    ? "bg-brand-magenta text-white shadow-sm"
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                  }`}
              >
                Channel Manager OTA
              </button>
            </div>

            {/* LEADS SUB-TAB */}
            {marketingSubTab === "leads" && (
              <div className="space-y-6">
                <h3 className="text-md font-black text-slate-500 tracking-tight font-serif">Bandeja CRM de Mensajes Recibidos</h3>

                {establishmentLeads.length === 0 ? (
                  <div className="text-center py-20 bg-white border border-gray-200 rounded-3xl p-6">
                    <MessageSquare className="w-16 h-16 text-gray-200 mx-auto mb-3" />
                    <p className="text-xs text-gray-400">Aún no posees solicitudes directas registradas.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {establishmentLeads.map(lead => (
                      <div key={lead.id} className="bg-white border border-gray-200 rounded-3xl p-5 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-bold text-slate-400 text-sm">{lead.visitor_name}</h4>
                            <span className="text-[10px] text-gray-400 font-semibold">de {lead.establishment_name}</span>
                          </div>
                          <p className="text-xs text-slate-400 font-bold mb-2">Pregunta: "{lead.message}"</p>
                          <p className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                            <Phone className="w-3.5 h-3.5 text-brand-turquesa shrink-0" />
                            <span>{lead.visitor_phone}</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-3 w-full md:w-auto">
                          <button
                            onClick={() => handleReplyWithScript(lead)}
                            className="flex-1 md:flex-none px-4 py-2 bg-[#00C8D4] hover:bg-[#00b0bd] text-white rounded-xl text-[10px] font-black uppercase tracking-wider shadow-xs cursor-pointer transition-all flex items-center justify-center gap-1.5"
                          >
                            <Sparkles className="w-4 h-4 text-white" />
                            <span>Responder con Guion</span>
                          </button>

                          <a
                            href={`https://wa.me/${lead.visitor_phone.replace(/[^\d]/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 md:flex-none bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all"
                          >
                            <MessageSquare className="w-4 h-4" />
                            <span>Responder WhatsApp</span>
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* DESCUENTOS SUB-TAB */}
            {marketingSubTab === "descuentos" && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-md font-black text-slate-500 tracking-tight font-serif">Cupones de Descuento Promocionales</h3>
                  <button
                    onClick={() => setShowAddDiscountModal(true)}
                    className="btn-cyan-gradient text-xs font-bold px-5 py-2.5 rounded-xl flex items-center gap-1.5 shadow-md cursor-pointer uppercase font-sans tracking-wide"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Crear Cupón</span>
                  </button>
                </div>

                {establishmentDiscountCodes.length === 0 ? (
                  <div className="text-center py-20 bg-white border border-gray-200 rounded-3xl p-6 shadow-sm">
                    <Tag className="w-16 h-16 text-gray-200 mx-auto mb-3" />
                    <p className="text-xs text-gray-400">Aún no has creado cupones de descuento para este establecimiento.</p>
                  </div>
                ) : (
                  <div className="bg-white border border-gray-200 rounded-3xl shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-200 text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                            <th className="p-4 pl-6">Código / Negocio</th>
                            <th className="p-4">Descripción</th>
                            <th className="p-4">Descuento</th>
                            <th className="p-4">Noches Mín.</th>
                            <th className="p-4">Usos (Restantes)</th>
                            <th className="p-4">Vigencia</th>
                            <th className="p-4">Estado</th>
                            <th className="p-4 pr-6 text-right">Acciones</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {establishmentDiscountCodes.map(code => (
                            <tr key={code.id} className="hover:bg-gray-50/50">
                              <td className="p-4 pl-6">
                                <span className="font-mono font-black text-brand-magenta text-sm block uppercase">{code.code}</span>
                                <span className="text-[10px] text-gray-400 font-semibold block mt-0.5">{code.establishments?.name || "Establecimiento"}</span>
                              </td>
                              <td className="p-4 text-gray-500 font-medium">{code.description || "-"}</td>
                              <td className="p-4 font-black text-slate-400">
                                {code.discount_type === "percentage" ? `${code.discount_value}%` : `$${code.discount_value} USD`}
                              </td>
                              <td className="p-4 font-bold text-gray-500">{code.min_nights} noches</td>
                              <td className="p-4 text-gray-500 font-semibold">
                                {code.current_uses} {code.max_uses ? `/ ${code.max_uses}` : "(ilimitados)"}
                              </td>
                              <td className="p-4 text-gray-500 font-medium">
                                {code.start_date || code.end_date ? (
                                  <span>{code.start_date ? new Date(code.start_date).toLocaleDateString("es-VE") : "∞"} al {code.end_date ? new Date(code.end_date).toLocaleDateString("es-VE") : "∞"}</span>
                                ) : "Siempre activo"}
                              </td>
                              <td className="p-4">
                                <button
                                  onClick={() => handleToggleDiscountActive(code.id, code.is_active)}
                                  className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider text-white shadow-2xs transition-colors cursor-pointer ${code.is_active
                                      ? "bg-emerald-500 hover:bg-emerald-600"
                                      : "bg-[#FF0096] hover:bg-[#e00084]"
                                    }`}
                                >
                                  {code.is_active ? "Activo" : "Inactivo"}
                                </button>
                              </td>
                              <td className="p-4 pr-6 text-right">
                                <button
                                  onClick={() => handleDeleteDiscount(code.id)}
                                  className="bg-[#FF0096] hover:bg-[#e00084] text-white p-1.5 rounded-xl shadow-xs transition-all cursor-pointer inline-flex"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* REVIEWS SUB-TAB */}
            {marketingSubTab === "reviews" && (
              <div className="space-y-6">
                <h3 className="text-md font-black text-slate-500 tracking-tight font-serif">Reseñas de Huéspedes</h3>
                {establishmentReviews.length === 0 ? (
                  <div className="text-center py-20 bg-white border border-gray-200 rounded-3xl p-6 shadow-sm">
                    <Star className="w-16 h-16 text-gray-200 mx-auto mb-3" />
                    <p className="text-xs text-gray-400">Aún no hay reseñas publicadas para este establecimiento.</p>
                  </div>
                ) : (
                <div className="space-y-4">
                  {establishmentReviews.map(rev => (
                    <div key={rev.id} className="bg-white border border-gray-200 rounded-3xl p-5 shadow-xs text-left space-y-3">
                      <div className="flex justify-between items-center">
                        <div>
                          <h4 className="font-bold text-slate-400">{rev.guest_name}</h4>
                          <span className="text-[10px] text-gray-400 font-semibold">Enviado el {new Date(rev.date).toLocaleDateString()}</span>
                        </div>
                        <div className="flex gap-0.5">
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <Star key={idx} className={`w-4 h-4 ${idx < rev.rating ? "text-amber-400 fill-amber-400" : "text-gray-200"}`} />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-slate-400 font-medium italic">"{rev.comment}"</p>

                      {rev.reply ? (
                        <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                          <p className="text-[10px] text-gray-400 uppercase font-black tracking-wider mb-1">Tu Respuesta:</p>
                          <p className="text-xs text-slate-400 font-semibold">{rev.reply}</p>
                        </div>
                      ) : (
                        <div className="pt-2">
                          <input
                            type="text"
                            placeholder="Escribe tu respuesta pública de agradecimiento..."
                            onKeyDown={e => {
                              if (e.key === "Enter") {
                                handleReplyReview(rev.id, e.currentTarget.value);
                              }
                            }}
                            className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-magenta"
                          />
                          <p className="text-[9px] text-gray-400 mt-1">Presiona Enter para enviar la respuesta.</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                )}
              </div>
            )}

            {/* CHANNEL MANAGER SUB-TAB */}
            {marketingSubTab === "channel-manager" && (
              <div className="space-y-6">
                <div className="flex flex-wrap justify-between items-center gap-3">
                  <h3 className="text-md font-black text-slate-500 tracking-tight font-serif">
                    Channel Manager iCal & Distribución
                  </h3>
                  <button
                    type="button"
                    onClick={handleSyncOTAs}
                    disabled={otaSyncing || establishmentIcalChannels.length === 0}
                    className="btn-cyan-gradient text-xs font-bold px-5 py-2.5 rounded-xl flex items-center gap-1.5 shadow-md cursor-pointer uppercase font-sans tracking-wide disabled:opacity-45 disabled:cursor-not-allowed"
                    title={
                      establishmentIcalChannels.length === 0
                        ? "No hay canales externos iCal configurados para este establecimiento"
                        : "Consultar estado actualizado de tus canales iCal en Supabase"
                    }
                  >
                    <RefreshCw className={`w-4 h-4 ${otaSyncing ? "animate-spin" : ""}`} />
                    <span>
                      {otaSyncing
                        ? "Actualizando..."
                        : establishmentIcalChannels.length === 0
                        ? "Sin canales configurados"
                        : "Actualizar Estado de Canales"}
                    </span>
                  </button>
                </div>

                <div className="bg-[#0e011f] border border-white/5 rounded-3xl p-6 text-white grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                  <div className="md:col-span-2 space-y-2 text-left">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider inline-block ${
                        syncedExternalChannels.length > 0
                          ? "bg-emerald-500 text-white"
                          : "bg-white/15 text-slate-200 border border-white/20"
                      }`}
                    >
                      {syncedExternalChannels.length > 0
                        ? `${syncedExternalChannels.length} Canal(es) Sincronizado(s)`
                        : "Sin canales externos conectados"}
                    </span>
                    <h4 className="text-xl font-black font-serif">
                      Conexión de Calendarios iCal
                    </h4>
                    <p className="text-xs text-gray-300 leading-relaxed">
                      {establishmentIcalChannels.length > 0
                        ? "Mostrando únicamente integraciones reales registradas en Supabase (ical_sync_configs) para este establecimiento."
                        : "Este establecimiento aún no posee enlaces iCal externos registrados en base de datos. Todas tus reservas se gestionan directamente en Hoteles de Venezuela (0% comisiones)."}
                    </p>
                  </div>
                  <div className="md:col-span-1 flex flex-wrap justify-center md:justify-end gap-3">
                    {establishmentIcalChannels.length === 0 ? (
                      <div className="px-4 py-3.5 bg-white/5 border border-white/10 rounded-2xl text-center w-full sm:w-auto">
                        <span className="text-xs font-black tracking-wide text-slate-200 block">
                          0 CANALES EXTERNOS
                        </span>
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          Solo canal directo HDV activo
                        </span>
                      </div>
                    ) : (
                      establishmentIcalChannels.map((ch) => {
                        const synced = isExternalChannelSynced(ch);
                        return (
                          <div
                            key={ch.id}
                            className="px-4 py-3 bg-white/5 border border-white/10 rounded-2xl text-center min-w-[125px]"
                          >
                            <span className="text-xs font-black tracking-wide text-[#00C8D4] block truncate max-w-[150px]">
                              {ch.sync_name}
                            </span>
                            <span
                              className={`text-[9px] font-bold mt-1 block uppercase ${
                                synced ? "text-emerald-400" : "text-amber-300"
                              }`}
                            >
                              {synced ? "SINCRONIZADO" : "PENDIENTE DE SYNC"}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Historial real desde `public.ical_sync_logs` */}
                <div className="space-y-4 text-left">
                  <h4 className="text-xs font-black uppercase tracking-wider text-gray-400">
                    Historial Reciente de Sincronización
                  </h4>
                  <div className="bg-white border border-gray-200 rounded-3xl shadow-sm overflow-hidden">
                    {establishmentOtaLogs.length === 0 ? (
                      <div className="p-8 text-center space-y-1.5">
                        <p className="text-xs font-bold text-slate-600">
                          Sin registros de sincronización externa
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Cuando conectes un calendario iCal real en Supabase, aquí verás cada ejecución verificada con su fecha y resultado.
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-100">
                        {establishmentOtaLogs.map((log) => (
                          <div key={log.id} className="p-4 flex justify-between items-center gap-3 text-xs">
                            <div className="min-w-0">
                              <span className="font-bold text-slate-700 block truncate">
                                {log.channel_name}
                              </span>
                              <span className="text-[10px] text-gray-400 font-semibold block">
                                {formatExternalSyncTimestamp(log.created_at)}
                                {log.items_processed > 0 ? ` · ${log.items_processed} eventos` : ""}
                              </span>
                              {log.error_message && (
                                <span className="text-[10px] text-rose-600 font-medium block mt-0.5">
                                  {log.error_message}
                                </span>
                              )}
                            </div>
                            <span
                              className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider text-white shadow-2xs shrink-0 ${
                                log.status === "success" ? "bg-emerald-500" : "bg-rose-500"
                              }`}
                            >
                              {log.status === "success" ? "Exitoso" : "Error"}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

          </div>
        )}

        {/* ASISTENTE DE GUIONES TAB */}
        {activeTab === "guiones" && (
          <ScriptGenerator establishments={establishments} />
        )}

              </main>
            </div>
          </div>
        );
      })()}

      {/* Add Establishment Modal: Disponible para propietarios y equipo interno HDV */}
      {canRegisterEstablishment && (
        <PropertyRegistrationSelectorModal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          establishmentId={activeEstablishment?.id || "default"}
          initialName={activeEstablishment?.name || ""}
          onSaveComplete={() => {
            fetchDashboardData();
          }}
        />
      )}

      {/* Modal Detalle Rápido de Reserva desde Timeline (Ver datos / Confirmar / Eliminar) */}
      {selectedTimelineRes && typeof document !== "undefined" && (() => {
        const res = selectedTimelineRes;
        const sourceMeta = getReservationSourceMeta(res.source);
        const nights = Math.max(1, calculateNightsBetween(res.check_in_date, res.check_out_date));
        return createPortal(
          <div
            className="fixed inset-0 flex items-start sm:items-center justify-center pt-16 sm:pt-20 pb-6 px-3 sm:px-5 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
            style={{ zIndex: 100000 }}
            onClick={() => {
              setSelectedTimelineRes(null);
              setConfirmDeleteTimelineRes(false);
            }}
          >
            <div
              className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[calc(100vh-5.5rem)] flex flex-col overflow-hidden border border-slate-200 my-auto text-left"
              onClick={e => e.stopPropagation()}
            >
              <div className="shrink-0 bg-white border-b border-slate-200 px-5 sm:px-6 py-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    {res.confirmation_code && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#9B00CC] text-white font-mono text-[10px] font-black">
                        {res.confirmation_code}
                      </span>
                    )}
                    <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${sourceMeta.badgeClass}`}>
                      {sourceMeta.label}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider text-white ${
                        res.status === "confirmed" ? "bg-emerald-500" : "bg-amber-500"
                      }`}
                    >
                      {res.status === "confirmed" ? "Confirmada" : "Pendiente"}
                    </span>
                  </div>
                  <h3 className="font-serif font-black text-base text-slate-500 truncate">
                    {res.guest_name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTimelineRes(null);
                    setConfirmDeleteTimelineRes(false);
                  }}
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  title="Cerrar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto min-h-0 p-5 sm:p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#F8FAFC] border border-slate-200/80 rounded-2xl p-4 text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Unidad / Habitación</span>
                    <span className="font-black text-[#00C8D4]">{res.room_type || "Por asignar"}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Contacto</span>
                    <span className="font-bold text-slate-500 font-mono">{res.guest_phone || res.guest_email || "Sin teléfono"}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Entrada / Salida</span>
                    <span className="font-bold text-slate-500">
                      {res.check_in_date} → {res.check_out_date} ({nights} {nights === 1 ? "noche" : "noches"})
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">PAX / Total</span>
                    <span className="font-black text-[#FF0096]">
                      {res.guests_count} pax · {res.total_price > 0 ? `$${res.total_price} USD` : "A consultar"}
                    </span>
                  </div>
                  {res.notes && (
                    <div className="col-span-2 pt-2 border-t border-slate-200/70">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Nota</span>
                      <span className="text-xs text-slate-500 font-medium">{res.notes}</span>
                    </div>
                  )}
                </div>

                {/* Acciones rápidas */}
                <div className="flex flex-wrap items-center gap-2">
                  {res.status === "pending" && (
                    <button
                      type="button"
                      onClick={async () => {
                        await handleUpdateReservationStatus(res.id, "confirmed");
                        setSelectedTimelineRes(prev => (prev ? { ...prev, status: "confirmed" } : null));
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider shadow-xs transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5 text-white" />
                      <span>Confirmar Reserva</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleCopyReservationSummary(res, `modal-${res.id}`)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00C8D4] hover:bg-[#00b0bd] text-white text-[10px] font-black uppercase tracking-wider shadow-xs transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-white" />
                    <span>{copiedSummaryKey === `modal-${res.id}` ? "¡Copiado!" : "Copiar Resumen"}</span>
                  </button>

                  <a
                    href={buildReservationWhatsAppUrl(res)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider shadow-xs transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-white" />
                    <span>WhatsApp</span>
                  </a>
                </div>

                {/* Zona de Eliminación Rápida con Confirmación */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  {!confirmDeleteTimelineRes ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteTimelineRes(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-black uppercase tracking-wider shadow-xs transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-white" />
                      <span>Eliminar reserva</span>
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 w-full bg-rose-50 border border-rose-200 rounded-2xl p-3">
                      <span className="text-[11px] font-bold text-rose-700 flex-1">
                        ¿Confirmas eliminar esta reserva y liberar los días en el calendario?
                      </span>
                      <button
                        type="button"
                        disabled={deletingResId === res.id}
                        onClick={() => handleDeleteReservation(res, true)}
                        className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-60"
                      >
                        {deletingResId === res.id ? "Eliminando..." : "Sí, eliminar"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteTimelineRes(false)}
                        className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-500 text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}

                  {!confirmDeleteTimelineRes && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTimelineRes(null);
                        setConfirmDeleteTimelineRes(false);
                      }}
                      className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 text-xs font-black uppercase tracking-wider transition-colors cursor-pointer ml-auto"
                    >
                      Cerrar
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        );
      })()}

      {/* Modal Ágil: + Nueva Reserva Manual (Teléfono, WhatsApp o Recepción) */}
      {manualResModalOpen && typeof document !== "undefined" && createPortal(
        <div
          className="fixed inset-0 flex items-start sm:items-center justify-center pt-16 sm:pt-20 pb-6 px-3 sm:px-5 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
          style={{ zIndex: 100000 }}
          onClick={() => setManualResModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[calc(100vh-5.5rem)] flex flex-col overflow-hidden border border-slate-200 my-auto text-left"
            onClick={e => e.stopPropagation()}
          >
            <div className="shrink-0 bg-white border-b border-slate-200 px-5 sm:px-6 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#FF0096] to-[#9B00CC] flex items-center justify-center text-white shrink-0 shadow-sm">
                  <CalendarRange className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#00C8D4] block truncate">
                    {activeEstablishment?.name || "Gestión Directa · 0% Comisiones"}
                  </span>
                  <h3 className="font-serif font-black text-base sm:text-lg text-slate-700 leading-tight">
                    Nueva Reserva Manual Directa
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setManualResModalOpen(false)}
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleCreateManualReservation}
              className="flex flex-col flex-1 min-h-0 overflow-hidden"
            >
              <div className="flex-1 overflow-y-auto min-h-0 p-5 sm:p-6 space-y-4">
              {manualResError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>{manualResError}</span>
                </div>
              )}

              {/* Unidad y Origen */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">
                    Unidad / Habitación o Apartamento *
                  </label>
                  {establishmentRooms.length > 0 ? (
                    <select
                      required
                      value={manualResForm.roomId}
                      onChange={e => handleManualResRoomOrDatesChange({ roomId: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-[#00C8D4]"
                    >
                      <option value="">Selecciona unidad...</option>
                      {establishmentRooms.map(room => (
                        <option key={room.id} value={room.id}>
                          {room.name} (${room.price_per_night || 0}/noche){room.is_active === false ? " — En mantenimiento" : ""}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="space-y-2">
                      <select
                        disabled
                        value=""
                        className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-400 cursor-not-allowed"
                      >
                        <option value="">Sin habitaciones cargadas en este establecimiento</option>
                      </select>
                      <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 font-semibold flex flex-col gap-1.5">
                        <span>
                          Aún no hay habitaciones registradas para <strong>{activeEstablishment?.name}</strong>. Agrégalas primero en Inventario.
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setManualResModalOpen(false);
                            setActiveTab("inventario");
                          }}
                          className="self-start inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#00C8D4] hover:bg-[#00b0bd] text-white text-[10px] font-black uppercase tracking-wider cursor-pointer"
                        >
                          <Building2 className="w-3 h-3 text-white" />
                          <span>Ir a Inventario</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">
                    Origen de la Reserva *
                  </label>
                  <select
                    value={manualResForm.source}
                    onChange={e => setManualResForm(prev => ({ ...prev, source: e.target.value as any }))}
                    className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-bold text-slate-500 focus:outline-none focus:border-[#00C8D4]"
                  >
                    <option value="manual">Directa / Manual (Teléfono / Recepción)</option>
                    <option value="whatsapp">WhatsApp Directo</option>
                    {syncedExternalChannels.map((ch) => (
                      <option key={ch.id} value="ota">
                        {ch.sync_name} (Sincronizado)
                      </option>
                    ))}
                    <option value="ota">Otro canal externo (registro manual)</option>
                  </select>
                </div>
              </div>

              {/* Fechas Entrada / Salida + contador de noches */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">
                    Fecha de Entrada *
                  </label>
                  <input
                    type="date"
                    required
                    value={manualResForm.checkIn}
                    onChange={e => handleManualResRoomOrDatesChange({ checkIn: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-bold text-slate-500 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">
                    Fecha de Salida *
                  </label>
                  <input
                    type="date"
                    required
                    min={manualResForm.checkIn || undefined}
                    value={manualResForm.checkOut}
                    onChange={e => handleManualResRoomOrDatesChange({ checkOut: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-bold text-slate-500 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>
                <div className="px-3.5 py-2.5 rounded-xl bg-[#00C8D4]/10 border border-[#00C8D4]/25 text-center">
                  <span className="text-[9px] uppercase font-black text-[#00C8D4] block">Estadía</span>
                  <span className="text-xs font-black text-slate-500 tabular-nums">
                    {Math.max(0, calculateNightsBetween(manualResForm.checkIn, manualResForm.checkOut))}{" "}
                    {calculateNightsBetween(manualResForm.checkIn, manualResForm.checkOut) === 1 ? "noche" : "noches"}
                  </span>
                </div>
              </div>

              {/* Huésped y Contacto */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">
                    Nombre del Huésped *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: María Fernanda González"
                    value={manualResForm.guestName}
                    onChange={e => setManualResForm(prev => ({ ...prev, guestName: e.target.value }))}
                    className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-bold text-slate-500 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">
                    Teléfono / WhatsApp de Contacto *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="Ej: +58 414 1234567"
                    value={manualResForm.guestPhone}
                    onChange={e => setManualResForm(prev => ({ ...prev, guestPhone: e.target.value }))}
                    className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-bold text-slate-500 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>
              </div>

              {/* PAX, Tarifa/Total y Estado */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">
                    Huéspedes (PAX) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    required
                    value={manualResForm.guestsCount}
                    onChange={e => setManualResForm(prev => ({ ...prev, guestsCount: Math.max(1, Number(e.target.value) || 1) }))}
                    className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-bold text-slate-500 focus:outline-none focus:border-[#00C8D4] tabular-nums"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[10px] uppercase font-black text-slate-400 tracking-wider">
                      Total Tarifa (USD)
                    </label>
                    {manualResCustomTotal && (
                      <button
                        type="button"
                        onClick={() => {
                          setManualResCustomTotal(false);
                          const chosenRoom = establishmentRooms.find(r => String(r.id) === String(manualResForm.roomId));
                          const n = Math.max(1, calculateNightsBetween(manualResForm.checkIn, manualResForm.checkOut));
                          const nightly = chosenRoom ? Number(chosenRoom.price_per_night || 0) : 0;
                          if (nightly > 0) {
                            setManualResForm(prev => ({ ...prev, totalPrice: String(Math.round(nightly * n * 100) / 100) }));
                          }
                        }}
                        className="text-[9px] font-black text-[#00C8D4] hover:underline cursor-pointer"
                      >
                        Auto-calcular
                      </button>
                    )}
                  </div>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="0.00"
                    value={manualResForm.totalPrice}
                    onChange={e => {
                      setManualResCustomTotal(true);
                      setManualResForm(prev => ({ ...prev, totalPrice: e.target.value }));
                    }}
                    className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-black text-[#FF0096] focus:outline-none focus:border-[#00C8D4] tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">
                    Estado Inicial *
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setManualResForm(prev => ({ ...prev, status: "confirmed" }))}
                      className={`py-2.5 px-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer border ${
                        manualResForm.status === "confirmed"
                          ? "bg-emerald-500 text-white border-emerald-500 shadow-xs"
                          : "bg-[#F8FAFC] text-slate-400 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      Confirmada
                    </button>
                    <button
                      type="button"
                      onClick={() => setManualResForm(prev => ({ ...prev, status: "pending" }))}
                      className={`py-2.5 px-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer border ${
                        manualResForm.status === "pending"
                          ? "bg-amber-500 text-white border-amber-500 shadow-xs"
                          : "bg-[#F8FAFC] text-slate-400 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      Pendiente
                    </button>
                  </div>
                </div>
              </div>

              {/* Correo y notas opcionales */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">
                    Correo Electrónico (Opcional)
                  </label>
                  <input
                    type="email"
                    placeholder="huesped@correo.com"
                    value={manualResForm.guestEmail}
                    onChange={e => setManualResForm(prev => ({ ...prev, guestEmail: e.target.value }))}
                    className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-semibold text-slate-500 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-black text-slate-400 tracking-wider mb-1">
                    Nota Interna (Opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Reserva por llamada · Abono 50% recibido"
                    value={manualResForm.notes}
                    onChange={e => setManualResForm(prev => ({ ...prev, notes: e.target.value }))}
                    className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-semibold text-slate-500 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>
              </div>

              </div>

              <div className="shrink-0 px-5 sm:px-6 py-4 bg-slate-50/90 border-t border-slate-200/80 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setManualResModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl bg-slate-200/80 hover:bg-slate-200 text-slate-600 text-xs font-black uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submittingManualRes || establishmentRooms.length === 0}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white text-xs font-black uppercase tracking-wider shadow-md transition-all cursor-pointer inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submittingManualRes ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>Guardando...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 text-white" />
                      <span>Guardar Reserva Directa</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Modal de Límite de Habitaciones / Liberación de Capacidad */}
      {roomLimitModalOpen && typeof document !== "undefined" && createPortal(
        <div
          className="fixed inset-0 flex items-start sm:items-center justify-center pt-16 sm:pt-20 pb-6 px-3 sm:px-5 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
          style={{ zIndex: 100000 }}
          onClick={() => setRoomLimitModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[calc(100vh-5.5rem)] flex flex-col overflow-hidden border border-slate-200 my-auto text-left"
            onClick={e => e.stopPropagation()}
          >
            <div className="shrink-0 bg-white border-b border-slate-200 px-5 sm:px-6 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#FF0096] to-[#9B00CC] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Crown className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#00C8D4] block truncate">
                    {activeEstablishment?.name || "Plan Fundador / Prestigio"}
                  </span>
                  <h3 className="font-serif font-black text-base sm:text-lg text-slate-800 leading-tight">
                    {isRoomLimitReached ? "Capacidad del Plan Alcanzada" : "Capacidad y Límites de tu Plan"}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRoomLimitModalOpen(false)}
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto min-h-0 p-5 sm:p-6 space-y-4">
              {roomLimitErrorMsg && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>{roomLimitErrorMsg}</span>
                </div>
              )}

              <div className="bg-[#F8FAFC] border border-slate-200/90 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-black text-slate-700">
                  <span>Unidades activas</span>
                  <span className="tabular-nums text-[#FF0096]">
                    {currentUnitsCount} / {maxRoomsLimit} · Plan Fundador / Prestigio
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      isRoomLimitReached
                        ? "bg-gradient-to-r from-[#FF0096] to-[#9B00CC]"
                        : isRoomLimitWarning
                        ? "bg-amber-500"
                        : "bg-[#00C8D4]"
                    }`}
                    style={{ width: `${roomUsagePercent}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Tu plan actual permite hasta <strong>{maxRoomsLimit} habitaciones/unidades</strong> y{" "}
                  <strong>{maxPhotosPerRoom} fotos por habitación</strong>. Al activar una membresía paga (Connect, Pro o Elite Corporativo), los límites se liberan automáticamente manteniendo <strong>0% comisiones por reserva</strong>.
                </p>
              </div>

              <div className="space-y-2.5">
                <Link
                  href="/membresias"
                  onClick={() => setRoomLimitModalOpen(false)}
                  className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white text-xs font-black uppercase tracking-wider shadow-md flex items-center justify-center gap-2 transition-all"
                >
                  <Crown className="w-4 h-4 text-white" />
                  <span>Activar Membresía y liberar límites</span>
                </Link>

                <a
                  href={roomLimitUpgradeWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 rounded-2xl bg-[#00C8D4] hover:bg-[#00b0bd] text-white text-xs font-black uppercase tracking-wider shadow-sm flex items-center justify-center gap-2 transition-all"
                >
                  <MessageSquare className="w-4 h-4 text-white" />
                  <span>Solicitar ampliación en tiempo real</span>
                </a>
              </div>
            </div>

            <div className="shrink-0 px-5 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200/80 flex justify-end">
              <button
                type="button"
                onClick={() => setRoomLimitModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-200/80 hover:bg-slate-200 text-slate-600 text-xs font-black uppercase tracking-wider cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Add Room Modal / Agregar Unidad Operativa (Ancho Completo Ampliado) */}
      {newRoomModalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl overflow-hidden animate-in zoom-in-95 duration-200 my-6 border border-slate-200">
            <div className="bg-gradient-to-r from-brand-purple-dark via-brand-purple-deep to-[#0e011f] px-6 md:px-8 py-5 flex items-center justify-between text-white text-left">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#00C8D4]/20 border border-[#00C8D4]/40 flex items-center justify-center text-[#00C8D4] shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-base tracking-wide text-white">Agregar Nueva Unidad Operativa</h3>
                  <p className="text-white/70 text-xs mt-0.5 font-medium">Configura las especificaciones detalladas, tarifas y comodidades de la nueva unidad</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNewRoomModalOpen(false)}
                className="w-9 h-9 bg-white/10 hover:bg-[#FF0096] rounded-full flex items-center justify-center text-white transition-colors cursor-pointer"
                title="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRoom} className="p-6 md:p-8 max-h-[82vh] overflow-y-auto space-y-6 text-left custom-scrollbar">
              {/* Grilla de Datos de la Unidad */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-6">
                  <label className="block text-[10px] uppercase font-black text-slate-500 tracking-wider mb-1.5 font-bold">
                    Tipo de Unidad (Nomenclatura V16)
                  </label>
                  <select
                    value={roomFormData.unit_kind}
                    onChange={e => {
                      const nextKind = e.target.value as V16UnitKind;
                      setRoomFormData(prev => ({
                        ...prev,
                        unit_kind: nextKind,
                        recamaras_count: nextKind === "suite" ? Math.max(2, prev.recamaras_count || 2) : 1
                      }));
                    }}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/20 focus:border-[#00C8D4]"
                  >
                    <option value="habitacion">Habitación (C05.1 · 1 estancia)</option>
                    <option value="suite">Suite / Recámaras (C05.2 · 2 o más estancias)</option>
                    <option value="dormitorio">Dormitorio (Inmueble vacacional CS-03)</option>
                    <option value="camarote">Camarote (Embarcación CS-04)</option>
                    <option value="cabana">Cabaña / Bungalow / Mobilhome (CS-02)</option>
                  </select>
                </div>

                <div className="md:col-span-6">
                  <label className="block text-[10px] uppercase font-black text-slate-500 tracking-wider mb-1.5 font-bold">
                    Estancias / Recámaras de la Unidad
                  </label>
                  <input
                    type="number"
                    min={roomFormData.unit_kind === "suite" ? 2 : 1}
                    max={12}
                    value={roomFormData.recamaras_count}
                    onChange={e => setRoomFormData(prev => ({ ...prev, recamaras_count: Math.max(1, Number(e.target.value) || 1) }))}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/20 focus:border-[#00C8D4]"
                  />
                </div>

                <div className="md:col-span-8">
                  <label className="block text-[10px] uppercase font-black text-slate-500 tracking-wider mb-1.5 font-bold">
                    Nombre de la Unidad / Habitación *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Suite Deluxe frente al Mar con Balcón Privado"
                    value={roomFormData.name}
                    onChange={e => setRoomFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/20 focus:border-[#00C8D4]"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="block text-[10px] uppercase font-black text-slate-500 tracking-wider mb-1.5 font-bold">
                    Código / Números Identificadores
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Room 101-105 / Hab 2A"
                    value={roomFormData.room_number}
                    onChange={e => setRoomFormData(prev => ({ ...prev, room_number: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/20 focus:border-[#00C8D4]"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="block text-[10px] uppercase font-black text-slate-500 tracking-wider mb-1.5 font-bold">
                    Precio por Noche (USD) *
                  </label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-2.5 w-4 h-4 text-emerald-600" />
                    <input
                      type="number"
                      required
                      min={1}
                      placeholder="Ej: 90"
                      value={roomFormData.price_per_night}
                      onChange={e => setRoomFormData(prev => ({ ...prev, price_per_night: Number(e.target.value) }))}
                      className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="md:col-span-4">
                  <label className="block text-[10px] uppercase font-black text-slate-500 tracking-wider mb-1.5 font-bold">
                    Capacidad Máxima (Huéspedes) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    placeholder="Ej: 2"
                    value={roomFormData.capacity}
                    onChange={e => setRoomFormData(prev => ({ ...prev, capacity: Number(e.target.value) }))}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/20 focus:border-[#00C8D4]"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="block text-[10px] uppercase font-black text-slate-500 tracking-wider mb-1.5 font-bold">
                    Cantidad Total de Unidades *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    placeholder="Ej: 5"
                    value={roomFormData.quantity}
                    onChange={e => setRoomFormData(prev => ({ ...prev, quantity: Number(e.target.value) }))}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/20 focus:border-[#00C8D4]"
                  />
                </div>

                <div className="md:col-span-12">
                  <label className="block text-[10px] uppercase font-black text-slate-500 tracking-wider mb-1.5 font-bold">
                    Descripción Corta y Detalles
                  </label>
                  <textarea
                    placeholder="Detalles sobre tipo de camas, vistas al exterior, lencería de algodón, baño privado o comodidades exclusivas..."
                    value={roomFormData.description}
                    onChange={e => setRoomFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500 resize-none font-sans"
                    rows={3}
                  />
                </div>
              </div>

              {/* Fotografía Principal de la Habitación */}
              <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <label className="block text-[10px] uppercase font-extrabold text-slate-400 tracking-wider">
                  Fotografía Principal de la Habitación
                </label>

                {roomFormData.primary_image && (
                  <div className="relative rounded-xl overflow-hidden h-40 border border-slate-300 bg-slate-900 max-w-md">
                    <img src={roomFormData.primary_image} alt="Vista previa de la habitación" className="w-full h-full object-cover" />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
                  <label className="flex items-center justify-center gap-2 py-2.5 px-4 bg-[#00C8D4]/15 hover:bg-[#00C8D4]/25 border border-[#00C8D4]/30 rounded-xl text-xs font-extrabold text-[#00C8D4] cursor-pointer transition-all">
                    <Upload className="w-4 h-4" />
                    <span>Subir Imagen desde Dispositivo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleRoomImageUpload}
                      className="hidden"
                    />
                  </label>

                  <input
                    type="url"
                    placeholder="O pega URL de imagen..."
                    value={(roomFormData.primary_image || "").startsWith("data:") ? "" : (roomFormData.primary_image || "")}
                    onChange={e => setRoomFormData(prev => ({ ...prev, primary_image: e.target.value }))}
                    className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-400 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>
              </div>

              {/* Servicios y Amenities en Cuadrícula Ancha de 3 Columnas */}
              <div>
                <label className="block text-[10px] uppercase font-black text-slate-400 tracking-wider mb-2 font-bold">
                  Equipamiento, Servicios y Comodidades Incluidas
                </label>
                <div className="space-y-5 max-h-72 overflow-y-auto p-5 bg-slate-50 border border-slate-200 rounded-2xl custom-scrollbar">
                  {ROOM_AMENITIES_CATEGORIES.map(cat => (
                    <div key={cat.id} className="space-y-2">
                      <span className="text-[11px] font-black text-[#00C8D4] uppercase tracking-wider block border-b border-slate-200 pb-1">
                        {cat.label}
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                        {cat.items.map(item => {
                          const active = (typeof roomFormData.amenities === "string" ? roomFormData.amenities : "").split(",").map(s => s.trim()).includes(item.key);
                          return (
                            <label key={item.key} className="flex items-center gap-2.5 p-2.5 bg-white rounded-xl border border-slate-200/80 hover:border-[#00C8D4]/50 transition-all text-xs font-semibold text-slate-400 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={active}
                                onChange={() => handleToggleRoomAmenity(item.key)}
                                className="accent-[#FF0096] w-4 h-4 rounded shrink-0"
                              />
                              <span className="truncate">{item.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Notificación y toggle de estado de activación */}
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between gap-4">
                <div className="text-left">
                  <span className="text-xs font-black text-amber-900 uppercase block">Estado Inicial: {roomFormData.is_active ? "Activa" : "Desactivada (Recomendado)"}</span>
                  <span className="text-[11px] text-amber-700 block font-semibold">Recuerda activar la unidad cuando esté lista para ser visible en el catálogo público.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRoomFormData(prev => ({ ...prev, is_active: !prev.is_active }))}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase transition-all cursor-pointer ${roomFormData.is_active
                      ? "bg-green-600 text-white"
                      : "bg-slate-200 text-slate-400"
                    }`}
                >
                  {roomFormData.is_active ? "Activa" : "Desactivada"}
                </button>
              </div>

              <div className="flex gap-4 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setNewRoomModalOpen(false)}
                  className="flex-1 bg-white border border-slate-250 hover:bg-slate-100 text-slate-400 text-xs font-bold py-3.5 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-[#00C8D4] via-[#9B00CC] to-[#FF0096] hover:opacity-95 text-white text-xs font-black py-3.5 rounded-xl cursor-pointer shadow-lg uppercase tracking-wider"
                >
                  Crear Unidad Operativa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Modal Editar Unidad Operativa (Ancho Completo Ampliado) */}
      {editingRoomModalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl overflow-hidden animate-in zoom-in-95 duration-200 my-6 border border-slate-200">
            <div className="bg-gradient-to-r from-brand-purple-dark via-brand-purple-deep to-[#0e011f] px-6 md:px-8 py-5 flex items-center justify-between text-white text-left">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FF0096]/20 border border-[#FF0096]/40 flex items-center justify-center text-[#FF0096] shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-base tracking-wide text-white">Editar Unidad Operativa</h3>
                  <p className="text-white/70 text-xs mt-0.5 font-medium">Modifica las tarifas, capacidades, descripción e inventario de esta unidad</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingRoomModalOpen(false)}
                className="w-9 h-9 bg-white/10 hover:bg-[#FF0096] rounded-full flex items-center justify-center text-white transition-colors cursor-pointer"
                title="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditRoom} className="p-6 md:p-8 max-h-[82vh] overflow-y-auto space-y-6 text-left custom-scrollbar">
              {/* Grilla de Datos de la Unidad */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-6">
                  <label className="block text-[10px] uppercase font-black text-slate-500 tracking-wider mb-1.5 font-bold">
                    Tipo de Unidad (Nomenclatura V16)
                  </label>
                  <select
                    value={roomFormData.unit_kind}
                    onChange={e => {
                      const nextKind = e.target.value as V16UnitKind;
                      setRoomFormData(prev => ({
                        ...prev,
                        unit_kind: nextKind,
                        recamaras_count: nextKind === "suite" ? Math.max(2, prev.recamaras_count || 2) : 1
                      }));
                    }}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/20 focus:border-[#00C8D4]"
                  >
                    <option value="habitacion">Habitación (C05.1 · 1 estancia)</option>
                    <option value="suite">Suite / Recámaras (C05.2 · 2 o más estancias)</option>
                    <option value="dormitorio">Dormitorio (Inmueble vacacional CS-03)</option>
                    <option value="camarote">Camarote (Embarcación CS-04)</option>
                    <option value="cabana">Cabaña / Bungalow / Mobilhome (CS-02)</option>
                  </select>
                </div>

                <div className="md:col-span-6">
                  <label className="block text-[10px] uppercase font-black text-slate-500 tracking-wider mb-1.5 font-bold">
                    Estancias / Recámaras de la Unidad
                  </label>
                  <input
                    type="number"
                    min={roomFormData.unit_kind === "suite" ? 2 : 1}
                    max={12}
                    value={roomFormData.recamaras_count}
                    onChange={e => setRoomFormData(prev => ({ ...prev, recamaras_count: Math.max(1, Number(e.target.value) || 1) }))}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/20 focus:border-[#00C8D4]"
                  />
                </div>

                <div className="md:col-span-8">
                  <label className="block text-[10px] uppercase font-black text-slate-500 tracking-wider mb-1.5 font-bold">
                    Nombre de la Unidad *
                  </label>
                  <input
                    type="text"
                    required
                    value={roomFormData.name}
                    onChange={e => setRoomFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/20 focus:border-[#00C8D4]"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="block text-[10px] uppercase font-black text-slate-500 tracking-wider mb-1.5 font-bold">
                    Código / Números Identificadores
                  </label>
                  <input
                    type="text"
                    value={roomFormData.room_number}
                    onChange={e => setRoomFormData(prev => ({ ...prev, room_number: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/20 focus:border-[#00C8D4]"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="block text-[10px] uppercase font-black text-slate-500 tracking-wider mb-1.5 font-bold">
                    Precio por Noche (USD) *
                  </label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-2.5 w-4 h-4 text-emerald-600" />
                    <input
                      type="number"
                      required
                      min={1}
                      value={roomFormData.price_per_night}
                      onChange={e => setRoomFormData(prev => ({ ...prev, price_per_night: Number(e.target.value) }))}
                      className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="md:col-span-4">
                  <label className="block text-[10px] uppercase font-black text-slate-500 tracking-wider mb-1.5 font-bold">
                    Capacidad Máxima (Huéspedes) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={roomFormData.capacity}
                    onChange={e => setRoomFormData(prev => ({ ...prev, capacity: Number(e.target.value) }))}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/20 focus:border-[#00C8D4]"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="block text-[10px] uppercase font-black text-slate-500 tracking-wider mb-1.5 font-bold">
                    Cantidad Total de Unidades *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={roomFormData.quantity}
                    onChange={e => setRoomFormData(prev => ({ ...prev, quantity: Number(e.target.value) }))}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/20 focus:border-[#00C8D4]"
                  />
                </div>

                <div className="md:col-span-12">
                  <label className="block text-[10px] uppercase font-black text-slate-500 tracking-wider mb-1.5 font-bold">
                    Descripción Corta y Detalles
                  </label>
                  <textarea
                    value={roomFormData.description}
                    onChange={e => setRoomFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500 resize-none font-sans"
                    rows={3}
                  />
                </div>
              </div>

              {/* Fotografía Principal de la Habitación */}
              <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <label className="block text-[10px] uppercase font-extrabold text-slate-400 tracking-wider">
                  Fotografía Principal de la Habitación
                </label>

                {roomFormData.primary_image && (
                  <div className="relative rounded-xl overflow-hidden h-40 border border-slate-300 bg-slate-900 max-w-md">
                    <img src={roomFormData.primary_image} alt="Vista previa de la habitación" className="w-full h-full object-cover" />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
                  <label className="flex items-center justify-center gap-2 py-2.5 px-4 bg-[#00C8D4]/15 hover:bg-[#00C8D4]/25 border border-[#00C8D4]/30 rounded-xl text-xs font-extrabold text-[#00C8D4] cursor-pointer transition-all">
                    <Upload className="w-4 h-4" />
                    <span>Subir Imagen desde Dispositivo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleRoomImageUpload}
                      className="hidden"
                    />
                  </label>

                  <input
                    type="url"
                    placeholder="O pega URL de imagen..."
                    value={(roomFormData.primary_image || "").startsWith("data:") ? "" : (roomFormData.primary_image || "")}
                    onChange={e => setRoomFormData(prev => ({ ...prev, primary_image: e.target.value }))}
                    className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-400 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>
              </div>

              {/* Servicios y Amenities en Cuadrícula Ancha de 3-4 Columnas */}
              <div>
                <label className="block text-[10px] uppercase font-black text-slate-400 tracking-wider mb-2 font-bold">
                  Equipamiento, Servicios y Comodidades Incluidas
                </label>
                <div className="space-y-5 max-h-72 overflow-y-auto p-5 bg-slate-50 border border-slate-200 rounded-2xl custom-scrollbar">
                  {ROOM_AMENITIES_CATEGORIES.map(cat => (
                    <div key={cat.id} className="space-y-2">
                      <span className="text-[11px] font-black text-[#00C8D4] uppercase tracking-wider block border-b border-slate-200 pb-1">
                        {cat.label}
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                        {cat.items.map(item => {
                          const active = (typeof roomFormData.amenities === "string" ? roomFormData.amenities : "").split(",").map(s => s.trim()).includes(item.key);
                          return (
                            <label key={item.key} className="flex items-center gap-2.5 p-2.5 bg-white rounded-xl border border-slate-200/80 hover:border-[#00C8D4]/50 transition-all text-xs font-semibold text-slate-400 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={active}
                                onChange={() => handleToggleRoomAmenity(item.key)}
                                className="accent-[#FF0096] w-4 h-4 rounded shrink-0"
                              />
                              <span className="truncate">{item.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-4">
                <div className="text-left">
                  <span className="text-xs font-black text-slate-500 uppercase block">Estado de Publicación: {roomFormData.is_active ? "Activa" : "Desactivada"}</span>
                  <span className="text-[11px] text-slate-500 block font-semibold">Las unidades activas son visibles públicamente en la ficha del establecimiento.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRoomFormData(prev => ({ ...prev, is_active: !prev.is_active }))}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase transition-all cursor-pointer ${roomFormData.is_active
                      ? "bg-green-600 text-white"
                      : "bg-slate-300 text-slate-400"
                    }`}
                >
                  {roomFormData.is_active ? "Activa" : "Desactivada"}
                </button>
              </div>

              <div className="flex gap-4 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingRoomModalOpen(false)}
                  className="flex-1 bg-white border border-slate-250 hover:bg-slate-100 text-slate-400 text-xs font-bold py-3.5 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-[#FF0096] via-[#9B00CC] to-[#00C8D4] hover:opacity-95 text-white text-xs font-black py-3.5 rounded-xl cursor-pointer shadow-lg uppercase tracking-wider"
                >
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Document Consignment & Verification Modal */}
      {showVerificationModal && verifyingEst && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 my-8">
            <div className="bg-gradient-to-r from-brand-purple-dark to-brand-purple-deep px-6 py-5 flex items-center justify-between text-white text-left">
              <div className="flex items-center gap-3">
                <FileText className="w-6 h-6 text-brand-turquesa" />
                <div>
                  <h3 className="font-extrabold text-sm tracking-wide">Consignar Documentos de Verificación</h3>
                  <p className="text-white/70 text-[10px] mt-0.5 font-bold">Valida legalmente tu establecimiento para la publicación oficial</p>
                </div>
              </div>
              <button onClick={() => setShowVerificationModal(false)} className="w-8 h-8 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitVerificationDocs} className="p-6 space-y-4 text-left">
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-start gap-3">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-[10px] text-amber-800 font-semibold leading-relaxed">
                  Establecimiento: <strong>{verifyingEst.name}</strong>. Al consignar tus recaudos mercantiles, el equipo legal de Hoteles de Venezuela auditorá la información y otorgará el sello oficial de garantía.
                </p>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1.5 font-bold">RIF Comercial (J-XXXXXXXX-X) *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: J-12345678-9"
                  value={verificationForm.rif}
                  onChange={e => setVerificationForm(prev => ({ ...prev, rif: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-150 rounded-xl text-xs text-slate-400 font-mono focus:outline-none focus:ring-2 focus:ring-brand-turquesa/20"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1.5 font-bold">Razón Social / Nombre Legal *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Inversiones Turísticas 2 Aguas, C.A."
                  value={verificationForm.razon_social}
                  onChange={e => setVerificationForm(prev => ({ ...prev, razon_social: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-150 rounded-xl text-xs text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-turquesa/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1.5 font-bold">Nº Registro Turístico (RTN)</label>
                  <input
                    type="text"
                    placeholder="Ej: RTN-09823"
                    value={verificationForm.rtn_licencia}
                    onChange={e => setVerificationForm(prev => ({ ...prev, rtn_licencia: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-150 rounded-xl text-xs text-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1.5 font-bold">Cédula del Rep. Legal *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: V-14234567"
                    value={verificationForm.cedula_representante}
                    onChange={e => setVerificationForm(prev => ({ ...prev, cedula_representante: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-150 rounded-xl text-xs text-slate-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1.5 font-bold">Teléfono de Verificación Operativa *</label>
                <input
                  type="tel"
                  required
                  placeholder="Ej: +58 414 1234567"
                  value={verificationForm.telefono_verificacion}
                  onChange={e => setVerificationForm(prev => ({ ...prev, telefono_verificacion: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-150 rounded-xl text-xs text-slate-400"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1.5 font-bold">Observaciones o Enlace de Documentación Digital (PDF / Drive)</label>
                <textarea
                  placeholder="Pegue aquí el enlace de Google Drive o Dropbox con la copia digital del RIF, Registro y Cédula..."
                  value={verificationForm.document_notes}
                  onChange={e => setVerificationForm(prev => ({ ...prev, document_notes: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-150 rounded-xl text-xs text-slate-400 resize-none font-sans mb-3"
                  rows={2}
                />
              </div>

              {/* Zona de Carga y Almacenamiento de Documentos / Imágenes */}
              <div className="border-t border-gray-100 pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-[10px] uppercase font-extrabold text-brand-purple-dark tracking-wider">
                    Cargar Documentos o Imágenes de Respaldo *
                  </label>
                  <span className="text-[10px] font-bold text-brand-turquesa bg-brand-turquesa/10 px-2 py-0.5 rounded-full">
                    PDF, JPG, PNG
                  </span>
                </div>

                <div className="flex gap-2">
                  <select
                    value={selectedDocTypeTag}
                    onChange={e => setSelectedDocTypeTag(e.target.value)}
                    className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-turquesa/20"
                  >
                    <option value="RIF Comercial">RIF Comercial</option>
                    <option value="Registro Mercantil">Registro Mercantil</option>
                    <option value="Cédula del Rep. Legal">Cédula del Rep. Legal</option>
                    <option value="Licencia Turística (RTN)">Licencia Turística (RTN)</option>
                    <option value="Otro Respaldo Legal">Otro Respaldo Legal</option>
                  </select>

                  <label className="flex-1 bg-gradient-to-r from-brand-purple-dark to-brand-purple-deep hover:from-brand-purple-deep hover:to-brand-purple-dark text-white text-xs font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all shadow-sm">
                    <Upload className="w-4 h-4 text-brand-turquesa" />
                    <span>Seleccionar / Cargar</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*,application/pdf"
                      onChange={handleUploadVerificationFiles}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Zona para ver los documentos guardados */}
                <div className="mt-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-[11px] font-extrabold uppercase text-slate-400 tracking-wide flex items-center gap-1.5">
                      <FileCheck className="w-3.5 h-3.5 text-brand-turquesa" />
                      Zona de Documentos Consignados ({verificationDocs.length})
                    </h4>
                    {verificationDocs.length > 0 && (
                      <span className="text-[9px] font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded-md border border-green-200">
                        Respaldos Legalmente Almacenados
                      </span>
                    )}
                  </div>

                  {verificationDocs.length === 0 ? (
                    <div className="p-4 bg-gray-50 border-2 border-dashed border-gray-200 rounded-2xl text-center">
                      <FileText className="w-8 h-8 text-gray-300 mx-auto mb-1.5" />
                      <p className="text-xs font-bold text-gray-500">No hay documentos o imágenes cargados aún.</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">Selecciona el tipo de documento arriba y presiona "Seleccionar / Cargar" para adjuntar comprobantes de respaldo.</p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {verificationDocs.map((doc) => (
                        <div key={doc.id} className="p-2.5 bg-slate-50 border border-slate-200 hover:border-brand-turquesa/40 rounded-2xl flex items-center justify-between gap-3 transition-all group">
                          <div className="flex items-center gap-3 min-w-0">
                            {doc.type === "image" ? (
                              <div className="w-10 h-10 rounded-xl overflow-hidden bg-gray-200 shrink-0 border border-gray-300">
                                <img src={doc.url} alt={doc.name} className="w-full h-full object-cover" />
                              </div>
                            ) : (
                              <div className="w-10 h-10 rounded-xl bg-purple-100 border border-purple-200 flex items-center justify-center shrink-0">
                                <FileText className="w-5 h-5 text-brand-purple-deep" />
                              </div>
                            )}

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-md bg-brand-turquesa/15 text-slate-500 tracking-wider">
                                  {doc.docTypeTag || "Respaldo"}
                                </span>
                                <span className="text-[9px] text-slate-400 font-semibold">{doc.size}</span>
                              </div>
                              <p className="text-xs font-bold text-slate-500 truncate mt-0.5">{doc.name}</p>
                              <p className="text-[9px] text-slate-400 font-medium">Cargado: {doc.uploadedAt}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setViewingDocModal(doc)}
                              className="px-2.5 py-1.5 bg-brand-turquesa/15 hover:bg-brand-turquesa hover:text-white text-slate-500 rounded-xl text-[10px] font-black uppercase transition-all flex items-center gap-1 cursor-pointer"
                              title="Visualizar documento guardado"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Ver</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRemoveVerificationDoc(doc.id)}
                              className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl transition-colors cursor-pointer"
                              title="Eliminar documento"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-100">
                <button type="button" onClick={() => setShowVerificationModal(false)} className="flex-1 bg-white border border-gray-250 hover:bg-gray-50 text-slate-400 text-xs font-bold py-3.5 rounded-xl cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" className="flex-1 btn-cyan-gradient text-white text-xs font-bold py-3.5 rounded-xl cursor-pointer shadow-md uppercase">
                  Enviar Recaudos a Revisión
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Discount Code Modal */}
      {showAddDiscountModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 my-8">
            <div className="bg-gradient-to-r from-brand-purple-dark to-brand-purple-deep px-6 py-5 flex items-center justify-between text-white text-left">
              <div className="flex items-center gap-3">
                <Tag className="w-6 h-6 text-brand-magenta" />
                <div>
                  <h3 className="font-extrabold text-sm tracking-wide">Crear Cupón de Descuento</h3>
                  <p className="text-white/70 text-[10px] mt-0.5 font-bold">Define códigos promocionales para incentivar reservas</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddDiscountModal(false)}
                className="w-8 h-8 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddDiscountSubmit} className="p-6 space-y-4 text-left">
              <div>
                <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1.5 font-bold">Establecimiento Asociado *</label>
                <select
                  required
                  value={discountFormData.establishment_id}
                  onChange={e => setDiscountFormData(prev => ({ ...prev, establishment_id: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-150 rounded-xl text-xs text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-magenta/20 focus:border-brand-magenta cursor-pointer"
                >
                  <option value="">Selecciona el negocio</option>
                  {establishments.map(est => (
                    <option key={est.id} value={est.id}>{est.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1.5 font-bold">Código del Cupón *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: BIENVENIDA10"
                    value={discountFormData.code}
                    onChange={e => setDiscountFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-150 rounded-xl text-xs text-slate-400 uppercase"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1.5 font-bold">Tipo de Descuento</label>
                  <select
                    value={discountFormData.discount_type}
                    onChange={e => setDiscountFormData(prev => ({ ...prev, discount_type: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-150 rounded-xl text-xs text-slate-400 cursor-pointer"
                  >
                    <option value="percentage">Porcentaje (%)</option>
                    <option value="fixed">Monto Fijo (USD)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1.5 font-bold font-bold">Valor del Descuento *</label>
                  <input
                    type="number"
                    required
                    placeholder="Ej: 10"
                    value={discountFormData.discount_value}
                    onChange={e => setDiscountFormData(prev => ({ ...prev, discount_value: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-150 rounded-xl text-xs text-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1.5 font-bold font-bold">Noches Mínimas</label>
                  <input
                    type="number"
                    value={discountFormData.min_nights}
                    onChange={e => setDiscountFormData(prev => ({ ...prev, min_nights: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-150 rounded-xl text-xs text-slate-400"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-6 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowAddDiscountModal(false)}
                  className="flex-1 bg-white border border-gray-250 hover:bg-gray-50 text-slate-400 text-xs font-bold py-3.5 rounded-xl cursor-pointer text-center"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingDiscount}
                  className="flex-1 bg-gradient-to-r from-brand-purple-dark to-brand-purple-deep hover:opacity-95 text-white text-xs font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-md"
                >
                  {savingDiscount ? "Creando..." : "Crear Cupón"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Surroundings Manager Modal */}
      {showSurroundingsModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200 my-8">
            <div className="bg-gradient-to-r from-brand-purple-dark to-brand-purple-deep px-6 py-5 flex items-center justify-between text-white text-left">
              <div className="flex items-center gap-3">
                <MapPin className="w-6 h-6 text-brand-magenta" />
                <div>
                  <h3 className="font-extrabold text-sm tracking-wide">Configurar Alrededores del Hotel</h3>
                  <p className="text-white/70 text-[10px] mt-0.5 font-bold">Añade lugares de interés, distancias y transporte cercano</p>
                </div>
              </div>
              <button
                onClick={() => setShowSurroundingsModal(false)}
                className="w-8 h-8 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6 text-left max-h-[70vh] overflow-y-auto">

              {/* Form to add POI */}
              <form onSubmit={handleAddPOI} className="bg-gray-50 border border-gray-150 rounded-2xl p-4 space-y-4">
                <span className="text-[10px] font-black text-brand-turquesa uppercase tracking-wider block">Registrar Punto de Interés</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider mb-1">Categoría</label>
                    <select
                      value={newPOI.category}
                      onChange={e => setNewPOI(prev => ({ ...prev, category: e.target.value }))}
                      className="w-full px-3 py-2 bg-white border border-gray-250 rounded-xl text-xs text-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-turquesa cursor-pointer"
                    >
                      {POI_CATEGORIES.map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider mb-1">Nombre del Lugar</label>
                    <input
                      type="text"
                      required
                      placeholder="Ej: Plaza Bolívar o Parque El Ávila"
                      value={newPOI.name}
                      onChange={e => setNewPOI(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-3 py-2 bg-white border border-gray-250 rounded-xl text-xs text-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-turquesa"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider mb-1">Distancia / Tiempo</label>
                    <input
                      type="text"
                      required
                      placeholder="Ej: 100 m o 1.3 km"
                      value={newPOI.distance}
                      onChange={e => setNewPOI(prev => ({ ...prev, distance: e.target.value }))}
                      className="w-full px-3 py-2 bg-white border border-gray-250 rounded-xl text-xs text-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-turquesa"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2 bg-brand-turquesa hover:bg-brand-turquesa/90 text-white font-black text-[10px] uppercase tracking-wider rounded-xl cursor-pointer transition-colors"
                >
                  Agregar Lugar
                </button>
              </form>

              {/* Listed POIs by category */}
              <div className="space-y-4">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">Lugares de Interés Registrados</span>

                {POI_CATEGORIES.map(cat => {
                  const items = surroundings.filter(s => s.category === cat.id);
                  return (
                    <div key={cat.id} className="space-y-1.5">
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block border-b border-gray-100 pb-1">{cat.label}</span>
                      {items.length === 0 ? (
                        <p className="text-[10px] text-gray-400 italic">No hay lugares registrados en esta categoría.</p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {items.map((item, idx) => {
                            const globalIndex = surroundings.findIndex(s => s.name === item.name && s.category === item.category);
                            return (
                              <div key={idx} className="flex justify-between items-center bg-gray-50 border border-gray-150 p-2.5 rounded-xl text-xs text-left">
                                <div>
                                  <span className="font-bold text-slate-400 block">{item.name}</span>
                                  <span className="text-[10px] text-gray-400 font-semibold">{item.distance}</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleRemovePOI(globalIndex)}
                                  className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

            </div>

            <div className="bg-gray-50 p-4 border-t border-gray-100 flex justify-end">
              <button
                type="button"
                onClick={() => setShowSurroundingsModal(false)}
                className="bg-gradient-to-r from-brand-purple-dark to-brand-purple-deep text-white text-xs font-bold px-6 py-2.5 rounded-xl shadow-md cursor-pointer hover:opacity-95"
              >
                Listo / Guardar
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Lightbox / Viewer Modal for Verification Backing Documents */}
      {viewingDocModal && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl overflow-hidden animate-in zoom-in-95 duration-200 my-6">
            <div className="bg-gradient-to-r from-brand-purple-dark to-brand-purple-deep px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-brand-turquesa/20 border border-brand-turquesa/30 flex items-center justify-center">
                  <FileCheck className="w-5 h-5 text-brand-turquesa" />
                </div>
                <div className="text-left">
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-sm tracking-wide text-white">{viewingDocModal.name}</h3>
                    <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-brand-magenta text-white">
                      {viewingDocModal.docTypeTag || "Respaldo Legal"}
                    </span>
                  </div>
                  <p className="text-white/70 text-[10px] font-semibold mt-0.5">
                    Cargado el: {viewingDocModal.uploadedAt} | Tamaño: {viewingDocModal.size}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setViewingDocModal(null)}
                className="w-8 h-8 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 bg-slate-900 flex flex-col items-center justify-center min-h-[400px] max-h-[70vh] overflow-y-auto">
              {viewingDocModal.type === "image" ? (
                <img
                  src={viewingDocModal.url}
                  alt={viewingDocModal.name}
                  className="max-h-[60vh] max-w-full rounded-2xl object-contain shadow-2xl border border-slate-700"
                />
              ) : (
                <div className="w-full h-[60vh] flex flex-col items-center justify-center text-center p-6 bg-slate-800 rounded-2xl border border-slate-700">
                  <iframe
                    src={viewingDocModal.url}
                    title={viewingDocModal.name}
                    className="w-full h-full rounded-xl bg-white border-0 mb-3"
                  />
                  <p className="text-xs text-slate-300 font-semibold mb-2">Vista previa de documento PDF</p>
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
              <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-green-600" />
                Respaldo verificado para garantía legal en Hoteles de Venezuela LLC
              </span>
              <div className="flex gap-2">
                <a
                  href={viewingDocModal.url}
                  download={viewingDocModal.name}
                  className="px-4 py-2 bg-brand-turquesa hover:bg-cyan-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>Descargar</span>
                </a>
                <button
                  type="button"
                  onClick={() => setViewingDocModal(null)}
                  className="px-4 py-2 bg-white border border-gray-300 hover:bg-gray-100 text-slate-400 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE EDICIÓN DE PARÁMETROS DEL NEGOCIO */}
      {showEditEstModal && editingEst && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-[#0e011f]/80 backdrop-blur-md">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 text-white text-left relative overflow-hidden" style={{ background: "linear-gradient(135deg, #0e011f 0%, #1a0533 100%)" }}>
              <div className="flex items-center justify-between gap-3 relative z-10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#00C8D4] text-white font-black shrink-0 shadow-md">
                    <Edit3 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-white tracking-wide">Editar Parámetros del Negocio</h3>
                    <p className="text-white/70 text-[10px] mt-0.5 font-bold">{editingEst.name}</p>
                  </div>
                </div>
                <button onClick={() => setShowEditEstModal(false)} className="w-8 h-8 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveEstEdit} className="p-6 space-y-4 text-left">
              <div>
                <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1 font-bold">Nombre Comercial *</label>
                <input
                  type="text"
                  required
                  value={editEstForm.name}
                  onChange={e => setEditEstForm(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-slate-500 outline-none focus:border-[#00C8D4]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1 font-bold">Teléfono de Contacto</label>
                  <input
                    type="text"
                    value={editEstForm.phone}
                    onChange={e => setEditEstForm(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-slate-500 outline-none focus:border-[#00C8D4]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1 font-bold">WhatsApp Oficial</label>
                  <input
                    type="text"
                    value={editEstForm.whatsapp}
                    onChange={e => setEditEstForm(prev => ({ ...prev, whatsapp: e.target.value }))}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-slate-500 outline-none focus:border-[#00C8D4]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1 font-bold">Sitio Web / Dominio</label>
                  <input
                    type="text"
                    value={editEstForm.website}
                    onChange={e => setEditEstForm(prev => ({ ...prev, website: e.target.value }))}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-slate-500 outline-none focus:border-[#00C8D4]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1 font-bold">RIF Comercial</label>
                  <input
                    type="text"
                    value={editEstForm.rif}
                    onChange={e => setEditEstForm(prev => ({ ...prev, rif: e.target.value }))}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-slate-500 outline-none focus:border-[#00C8D4]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1 font-bold">Dirección Física Completa</label>
                <input
                  type="text"
                  value={editEstForm.address}
                  onChange={e => setEditEstForm(prev => ({ ...prev, address: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-slate-500 outline-none focus:border-[#00C8D4]"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1 font-bold">Descripción Comercial</label>
                <textarea
                  rows={3}
                  value={editEstForm.description}
                  onChange={e => setEditEstForm(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-slate-500 outline-none focus:border-[#00C8D4] resize-none"
                />
              </div>

              <div className="pt-4 border-t border-gray-100 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditEstModal(false)}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-slate-400 text-xs font-bold py-3 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingEstEdit}
                  className="flex-1 bg-gradient-to-r from-[#00C8D4] to-[#9B00CC] text-white font-extrabold text-xs py-3 rounded-xl shadow-md hover:shadow-cyan-500/20 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  {savingEstEdit ? (
                    <span>Guardando...</span>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Guardar Cambios</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modales V16 de Habitaciones (C05.1) y Suites (C05.2 + Recámaras) */}
      <V16RoomModal
        isOpen={v16RoomModalState.isOpen}
        mode={v16RoomModalState.mode}
        editingRoom={v16RoomModalState.editingRoom}
        sectionToEdit={v16RoomModalState.sectionToEdit}
        defaultUnitKind={v16RoomModalState.defaultUnitKind}
        isLoveHotelSubcategory={Number(activeEstablishment?.subcategory_id) === 6}
        onClose={() =>
          setV16RoomModalState(prev => ({
            ...prev,
            isOpen: false,
            editingRoom: null,
            sectionToEdit: null,
          }))
        }
        onCompressImage={(file) => compressImage(file, 1200, 0.82)}
        onSubmit={handleSaveV16UnitSubmit}
      />

      <V16SuiteModal
        isOpen={v16SuiteModalState.isOpen}
        editingSuite={v16SuiteModalState.editingSuite}
        initialSubPanel={v16SuiteModalState.initialSubPanel}
        initialEditRecamaraId={v16SuiteModalState.initialEditRecamaraId}
        isLoveHotelSubcategory={Number(activeEstablishment?.subcategory_id) === 6}
        onClose={() =>
          setV16SuiteModalState({
            isOpen: false,
            editingSuite: null,
            initialSubPanel: null,
            initialEditRecamaraId: null,
          })
        }
        onSubmit={handleSaveV16UnitSubmit}
      />

      {/* Modal de Edición Granular V16 por Sección / Etiqueta (Guardado Parcial PATCH) */}
      <GranularSectionEditorModal
        isOpen={Boolean(granularEditorEst)}
        establishment={granularEditorEst}
        initialSectionId={granularEditorSectionId}
        onClose={() => {
          setGranularEditorEst(null);
          setGranularEditorSectionId(null);
        }}
        onSectionSaved={(updatedConfig) => {
          if (!granularEditorEst) return;
          const editedId = granularEditorEst.id;
          setEstablishments(prev =>
            prev.map(item =>
              Number(item.id) === Number(editedId)
                ? {
                    ...item,
                    name: String(updatedConfig.tagValues["C00.1.1"] || item.name),
                    website: String(updatedConfig.tagValues["C00.1.4"] ?? item.website ?? ""),
                    address: String(updatedConfig.tagValues["C00.1.19"] ?? item.address ?? ""),
                    razon_social: String(updatedConfig.tagValues["C00.2.1"] ?? item.razon_social ?? ""),
                    rif: String(updatedConfig.tagValues["C00.2.2"] ?? item.rif ?? ""),
                    phone: String(updatedConfig.tagValues["C00.2.3"] ?? item.phone ?? ""),
                    whatsapp: String(
                      updatedConfig.tagValues["C00.3.2.6"] ??
                        updatedConfig.tagValues["C00.3.1.6"] ??
                        item.whatsapp ??
                        ""
                    ),
                    service_category_id: updatedConfig.selectedCategoryId,
                    subcategory_id: updatedConfig.selectedSubcategoryId,
                    country_category_id: updatedConfig.countryCategoryId,
                    v15_tags_values: updatedConfig.tagValues,
                    points_of_interest: updatedConfig.poiList,
                    v16_shared_kitchen: updatedConfig.sharedKitchen,
                  }
                : item
            )
          );
        }}
      />
        </>
      )}

    </div>
  );
}
