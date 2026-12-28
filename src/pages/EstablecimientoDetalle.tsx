import { useEffect, useState } from "react";
import { Link, useParams } from "wouter";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { isStrictAdminUser } from "../config/adminAccess";
import { ESTABLISHMENTS_MOCK } from "../lib/establishmentsMock";
import { TENANTS_REGISTRY } from "../tenants/tenantContext";
import { TrackedWhatsAppButton, trackEvent } from "../components/layout/TrackedWhatsAppButton";
import { isOfficialPriceEnabled } from "../components/layout/EstablishmentCard";
import { AvailabilityCalendar } from "../components/AvailabilityCalendar";
import { BookingWidget } from "../components/BookingWidget";
import { getQualifiedInfluencers } from "../lib/qualifiedInfluencersRegistry";
import {
  MapPin, Phone, Globe, Mail, Clock, Star,
  ChevronLeft, ChevronRight, Share2, Heart,
  ArrowLeft, DollarSign, Navigation, Loader2, AlertTriangle, Sparkles,
  Coffee, Compass, Utensils, Plane, Car, Building2,
  Bed, Users, CheckCircle, Maximize2, X, Camera, MessageCircle, Layers,
  Wine, ChefHat, ShoppingBag, ShieldCheck, Zap, Droplets, Dog, Info, Calendar, CheckCircle2, Award, Video, Wallet
} from "lucide-react";

import { parseServicesList, getAmenityLabel, getAmenityInfo, getRealEstablishmentBadgesAndTags, CERTIFICATIONS_DOCUMENT77 } from "../lib/amenitiesList";
import {
  MAX_KEY_SERVICE_PILLS,
  getPreRegistrationInventoryStatus,
  getSalesReceipts,
  hasValidatedPreRegistration,
  getValidatedPreRegistrationForEstablishment,
  isEstablishmentPubliclyEnabledByPreRegistration,
  isReceiptPubliclyListed,
  mapPublishedReceiptToPublicEstablishment,
  syncSalesStateFromSupabase
} from "../lib/salesDepartmentStore";
import {
  isEstablishmentAllowedForRestrictedOwner,
  isRestrictedSandboxOwnerEmail
} from "../lib/ownerAccessPolicy";
import { SeoHead } from "@/components/seo/SeoHead";
import { useEstablishmentSeals, VERIFIED_HDV_SEAL_IMAGE_URL } from "@/lib/establishmentSeals";
import {
  ExcellenceSealBadge,
  EstablishmentSealsPills,
} from "@/components/shared/ExcellenceSealBadge";
import {
  LocationMapBlock,
  resolveFirstValidCoordinates,
} from "@/components/shared/LocationMapBlock";
import { findMatchingGuiaEntityForEstablishment } from "@/lib/guiaEntitiesService";
import { ClusterAuthorityCtaBlock, buildClusterSchemas } from "@/components/seo/ClusterAuthorityCtaBlock";
import { EstablishmentV15DetailSections } from "@/components/establishment/EstablishmentV15DetailSections";
import {
  extractSaaSSyncProfile,
  HDV_SAAS_SYNC_UPDATED_EVENT,
  isSaaSAccount,
  resolveTenantRoomsStrictly,
} from "../lib/saasTenantSync";
import { DirectWhatsAppReservationSection } from "@/components/establishment/DirectWhatsAppReservationSection";
import { ZooAquariumPublicSection } from "@/components/zoo/ZooAquariumPublicSection";
import {
  extractThemeParkZooMetadata,
  getSchemaOrgTypeForSubtipo,
  hasVerifiedDirectContact,
  isThemeParkOrZoo,
  THEME_PARK_ZOO_CATEGORY_NAME,
  THEME_PARK_ZOO_CATEGORY_SLUG,
  THEME_PARK_ZOO_ESTADO_META,
  THEME_PARK_ZOO_SUBTIPO_LABELS,
} from "@/types/zooAquarium";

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

function getRoomAmenityText(key: string) {
  const norm = key.toLowerCase().trim();
  return ROOM_AMENITIES_MAP[norm] || key.charAt(0).toUpperCase() + key.slice(1);
}

const AREA_CATEGORY_INFO: Record<string, { label: string; icon: string }> = {
  piscina: { label: "Piscina & Solárium", icon: "🏊‍♂️" },
  restaurante: { label: "Restaurante & Bar", icon: "🍽️" },
  parque: { label: "Parque & Exteriores", icon: "🌳" },
  fachada: { label: "Fachada & Entorno", icon: "🏛️" },
  lobby: { label: "Lobby & Recepción", icon: "🛋️" },
  spa: { label: "Spa & Bienestar", icon: "💆‍♀️" },
  eventos: { label: "Salón de Eventos", icon: "🎭" },
  deportes: { label: "Gimnasio & Deportes", icon: "🏋️" },
  playa: { label: "Playa & Marina", icon: "🏖️" },
};

interface EstablishmentDetail {
  id: number;
  slug: string;
  name: string;
  description: string;
  address: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  website: string;
  category_name: string;
  category_slug: string;
  destination_name: string;
  destination_slug: string;
  primary_image: string;
  rating_avg: number;
  review_count: number;
  price_level: string;
  is_featured: boolean;
  services: string;
  membership_tier: string;
  has_hdv_seal?: boolean;
  has_power_plant?: boolean;
  has_water_247?: boolean;
  has_starlink?: boolean;
  is_pet_friendly?: boolean;
  key_service_pills?: string[];
  badges?: any;
  features?: any;
  images: string[];
  latitude?: number;
  longitude?: number;
  hours?: string;
  whatsapp?: string;
  has_reservations_enabled?: boolean;
  status?: string;
  category_metadata?: unknown;
}

export function EstablecimientoDetalle(props?: { tenantSlug?: string;[key: string]: any }) {
  const tenantSlug = props?.tenantSlug;
  const { slug: routeSlug } = useParams() as any;
  const urlParamSlug = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("tenant") : null;
  const slug = tenantSlug || routeSlug || urlParamSlug || "aparto-posada-del-mar";
  const { user, profile } = useAuth();
  const [establishment, setEstablishment] = useState<EstablishmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [hasTrackedView, setHasTrackedView] = useState(false);
  const [surroundings, setSurroundings] = useState<any[]>([]);
  const { isVerifiedHdv, excellenceAward } = useEstablishmentSeals(establishment);

  // Room Inventory & Area Photo Galleries States
  const [rooms, setRooms] = useState<any[]>([]);
  const [roomPhotos, setRoomPhotos] = useState<Record<number, string[]>>({});
  const [areaPhotos, setAreaPhotos] = useState<Record<string, string[]>>({});
  const [selectedRoomImageIndex, setSelectedRoomImageIndex] = useState<Record<number, number>>({});
  const [selectedGalleryCategory, setSelectedGalleryCategory] = useState<string>("todas");
  const [showAllMainThumbnails, setShowAllMainThumbnails] = useState<boolean>(false);
  const [showAllAreaPhotos, setShowAllAreaPhotos] = useState<boolean>(false);
  const [activeLightbox, setActiveLightbox] = useState<{ url: string; title: string; category?: string; index?: number } | null>(null);
  const [preselectedCreatorService, setPreselectedCreatorService] = useState<string>("cobertura-4k-reels");
  const [preselectedRoomIdForOrder, setPreselectedRoomIdForOrder] = useState<string | number | null>(null);

  // Estado para la Ficha Técnica Detallada Inmersiva (Habitación o Área Gastronómica)
  const [activeDetailModal, setActiveDetailModal] = useState<{
    type: "room" | "area" | "menu";
    title: string;
    description: string;
    image: string;
    gallery: string[];
    price?: number | string;
    specs: { label: string; value: string; icon?: string }[];
    amenities: string[];
    whatsappCustomMsg: string;
  } | null>(null);

  const [tableReservationModalOpen, setTableReservationModalOpen] = useState(false);
  const [tableReservationData, setTableReservationData] = useState({
    date: new Date().toISOString().split("T")[0],
    time: "20:00",
    pax: 2,
    tablePreference: "Junto a la ventana",
    notes: ""
  });

  // Listener para cerrar modales con la tecla Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveDetailModal(null);
        setActiveLightbox(null);
        setTableReservationModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (establishment?.id) {
      const key = `hdv_surroundings_${establishment.id}`;
      const saved = localStorage.getItem(key);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setSurroundings(Array.isArray(parsed) ? parsed : []);
        } catch {
          setSurroundings([]);
        }
      } else {
        // Sin puntos de interés ficticios por defecto
        setSurroundings([]);
      }
    }
  }, [establishment]);

  // Track profile view when loaded
  useEffect(() => {
    if (establishment && !hasTrackedView) {
      trackEvent("profile_view", establishment.id);
      setHasTrackedView(true);
    }
  }, [establishment, hasTrackedView]);

  // Fetch establishment data
  useEffect(() => {
    async function fetchDetail() {
      try {
        setLoading(true);
        setError(false);

        // 0. Sincronizar comprobantes auditados de Pre-Registro (Gatekeeper HDV-PR-2026-...)
        await syncSalesStateFromSupabase();

        // 0b. Regla de prioridad estricta: si existe un Pre-Registro público activo cuyo slug canónico
        // coincide con el `:slug` solicitado (ej. "sabbia-by-ld-hoteles"), prevalece sobre cualquier copia
        // antigua o colisionada en la tabla `establishments`.
        let dbData: any = null;
        if (slug) {
          const cleanDetailSlug = slug.toLowerCase().trim();
          const matchedPriorityReceipt = getSalesReceipts().find((r) => {
            if (!isReceiptPubliclyListed(r)) return false;
            const mappedCandidate = mapPublishedReceiptToPublicEstablishment(r);
            const canonicalSlug = (mappedCandidate.slug || "").toLowerCase().trim();
            const rTitleSlug = (r.establishmentTitle || "")
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-+|-+$/g, "");
            return canonicalSlug === cleanDetailSlug || rTitleSlug === cleanDetailSlug;
          });
          if (matchedPriorityReceipt) {
            const mappedPub = mapPublishedReceiptToPublicEstablishment(matchedPriorityReceipt);
            dbData = {
              ...mappedPub,
              email: matchedPriorityReceipt.officialEmail || "",
              website: matchedPriorityReceipt.officialWebsite || "",
              latitude: matchedPriorityReceipt.latitude ? parseFloat(matchedPriorityReceipt.latitude) : null,
              longitude: matchedPriorityReceipt.longitude ? parseFloat(matchedPriorityReceipt.longitude) : null,
              categories: { name: mappedPub.category_name, slug: mappedPub.category_slug },
              destinations: { name: mappedPub.destination_name, slug: mappedPub.destination_slug }
            };
          }
        }

        // 1. Try Supabase DB lookup by exact slug or alias (solo si no prevaleció un Pre-Registro activo)
        if (!dbData) try {
          const { data, error: dbErr } = await supabase
            .from("establishments")
            .select(`
              *,
              categories (name, slug),
              destinations (name, slug),
              establishment_images (image_url, is_primary)
            `)
            .eq("slug", slug)
            .maybeSingle();

          if (!dbErr && data) {
            dbData = data;
          } else {
            const altSlug = slug.includes("-dos-")
              ? slug.replace("-dos-", "-2-")
              : slug.includes("-2-")
                ? slug.replace("-2-", "-dos-")
                : slug;

            if (altSlug !== slug) {
              const { data: altData } = await supabase
                .from("establishments")
                .select(`
                  *,
                  categories (name, slug),
                  destinations (name, slug),
                  establishment_images (image_url, is_primary)
                `)
                .eq("slug", altSlug)
                .maybeSingle();

              if (altData) dbData = altData;
            }
          }
        } catch (e) {
          console.warn("Error querying Supabase for detail:", e);
        }

        // 1b. Perfiles dinámicos de Influencers Calificados + Perfiles Especiales (El Mundo De Los Niños, Agencia Global Travel DMC)
        if (!dbData) {
          const qualifiedInfluencerProfiles = getQualifiedInfluencers().map(inf => ({
            id: inf.id,
            name: inf.name,
            slug: inf.slug,
            description: inf.bio || "Viajero(a) y creador(a) de contenido audiovisual, expediciones por Venezuela, cobertura 4K con Drone y alianzas estratégicas con hoteles, posadas y marcas.",
            address: inf.destination_focus || "Coberturas Nacionales (Venezuela)",
            city: "Caracas",
            state: "Distrito Capital",
            phone: inf.phone || inf.whatsapp || "",
            whatsapp: inf.whatsapp || inf.phone || "",
            email: inf.claimed_by_email || inf.email || "",
            website: inf.handle ? `https://instagram.com/${inf.handle.replace(/^@/, "")}` : "https://hotelesdevenezuela.com",
            category_name: "Creadores de Contenido / Influencers",
            category_slug: "influencers",
            categories: { name: "Creadores de Contenido / Influencers", slug: "influencers" },
            destination_name: inf.destination_focus || "Venezuela",
            destination_slug: "los-roques",
            destinations: { name: inf.destination_focus || "Venezuela", slug: "los-roques" },
            primary_image: inf.avatar_url || "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80",
            rating_avg: 5.0,
            review_count: 24,
            price_level: "$$$",
            is_featured: true,
            services: JSON.stringify(["Cobertura 4K & Drone", "Reels & TikTok Virales", "Reseñas de Hoteles & Posadas", "Expediciones Guiadas", "Embajadora de Marca"]),
            membership_tier: "diamante",
            has_hdv_seal: true,
            has_reservations_enabled: true,
            establishment_images: [
              { image_url: inf.banner_url || "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80", is_primary: true },
              { image_url: inf.avatar_url || "https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=1600&q=80", is_primary: false }
            ]
          }));

          const demoProfiles = [
            ...qualifiedInfluencerProfiles,
            {
              id: 99902,
              name: "El Mundo De Los Niños Barquisimeto",
              slug: "el-mundo-de-los-ninos-barquisimeto",
              description: "Parque acuático y centro de recreación familiar en Barquisimeto con piscinas temáticas, toboganes y áreas VIP.",
              address: "Av. Ribereña, Barquisimeto, Lara",
              city: "Barquisimeto",
              state: "Lara",
              phone: "+58 251 000 0000",
              whatsapp: "+58 414 000 0000",
              email: "contacto@elmundodelosninos.com",
              website: "https://elmundodelosninos.com",
              category_name: "Complejos Turísticos y Parques Acuáticos",
              category_slug: "parques-acuaticos",
              categories: { name: "Complejos Turísticos y Parques Acuáticos", slug: "parques-acuaticos" },
              destination_name: "Barquisimeto",
              destination_slug: "barquisimeto",
              destinations: { name: "Barquisimeto", slug: "barquisimeto" },
              primary_image: "https://images.unsplash.com/photo-1582650625119-3a31f8418b7d?auto=format&fit=crop&w=1600&q=80",
              rating_avg: 4.9,
              review_count: 124,
              price_level: "$$",
              is_featured: true,
              services: JSON.stringify(["Piscinas", "Toboganes", "FastPass", "Puntos POS", "Zonas VIP"]),
              membership_tier: "diamante",
              has_hdv_seal: true,
              has_reservations_enabled: true,
              establishment_images: [
                { image_url: "https://images.unsplash.com/photo-1582650625119-3a31f8418b7d?auto=format&fit=crop&w=1600&q=80", is_primary: true }
              ]
            },
            {
              id: 99903,
              name: "Agencia Global Travel & Tours DMC",
              slug: "agencia-global-travel-tours-dmc",
              description: "Agencia de viajes integradora y receptivo DMC especializado en paquetes multidestino, traslados privados y cotizaciones B2B.",
              address: "Av. Francisco de Miranda, Caracas",
              city: "Caracas",
              state: "Distrito Capital",
              phone: "+58 212 000 0000",
              whatsapp: "+58 412 000 0000",
              email: "operaciones@globaltraveldmc.com",
              website: "https://globaltraveldmc.com",
              category_name: "Agencias de Viajes y Tour Operadores",
              category_slug: "agencias-de-viajes",
              categories: { name: "Agencias de Viajes y Tour Operadores", slug: "agencias-de-viajes" },
              destination_name: "Caracas / Multidestino",
              destination_slug: "caracas",
              destinations: { name: "Caracas / Multidestino", slug: "caracas" },
              primary_image: "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1600&q=80",
              rating_avg: 4.8,
              review_count: 89,
              price_level: "$$$",
              is_featured: true,
              services: JSON.stringify(["Cotizador B2B", "Lotes de Cupos", "Gestión de Guías", "Vouchers PDF"]),
              membership_tier: "diamante",
              has_hdv_seal: true,
              has_reservations_enabled: true,
              establishment_images: [
                { image_url: "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1600&q=80", is_primary: true }
              ]
            }
          ];

          const slugLower = slug.toLowerCase();
          const matchedDemo = demoProfiles.find(d =>
            d.slug === slug ||
            String(d.id) === slug ||
            slug === `influencer-${d.id}` ||
            slugLower.includes(String(d.id)) ||
            (slugLower.includes("mundo") && d.id === 99902) ||
            (slugLower.includes("global") && d.id === 99903)
          );

          if (matchedDemo) {
            let customProfile: any = null;
            try {
              const saved =
                localStorage.getItem(`hdv_creator_profile_info_${matchedDemo.id}`) ||
                localStorage.getItem(`hdv_creator_profile_${matchedDemo.id}`);
              if (saved) customProfile = JSON.parse(saved);
            } catch (e) { }

            dbData = {
              ...matchedDemo,
              name: customProfile?.name || matchedDemo.name,
              description: customProfile?.bio || matchedDemo.description,
              primary_image: customProfile?.avatar_url || matchedDemo.primary_image,
              phone: customProfile?.phone || matchedDemo.phone,
              whatsapp: customProfile?.phone || matchedDemo.whatsapp,
              establishment_images: [
                { image_url: customProfile?.banner_url || matchedDemo.establishment_images[0]?.image_url || matchedDemo.primary_image, is_primary: true },
                { image_url: customProfile?.avatar_url || matchedDemo.establishment_images[1]?.image_url, is_primary: false },
                { image_url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80", is_primary: false }
              ]
            };
          }
        }

        // 2. Fallback to localStorage mock establishments or pre-registrations if not found in DB
        if (!dbData) {
          const localEstsKey = "hdv_mock_establishments";
          const localEsts = JSON.parse(localStorage.getItem(localEstsKey) || "[]");
          const foundLocal = localEsts.find((e: any) =>
            e.slug === slug ||
            e.name?.toLowerCase().replace(/[^a-z0-9]+/g, "-") === slug
          );
          if (foundLocal) {
            const localGallery = Array.isArray(foundLocal.establishment_images) && foundLocal.establishment_images.length > 0
              ? foundLocal.establishment_images
              : Array.isArray(foundLocal.images) && foundLocal.images.length > 0
                ? foundLocal.images.map((u: string, idx: number) => ({ image_url: u, is_primary: idx === 0 }))
                : foundLocal.primary_image
                  ? [{ image_url: foundLocal.primary_image, is_primary: true }]
                  : [];
            dbData = {
              ...foundLocal,
              categories: { name: foundLocal.category_name || "Posadas", slug: "posadas" },
              destinations: { name: foundLocal.destination_name || "Venezuela", slug: "venezuela" },
              establishment_images: localGallery
            };
          } else {
            try {
              const preregRaw = localStorage.getItem(`hdv_prereg_${slug}`);
              if (preregRaw) {
                const prereg = JSON.parse(preregRaw);
                const galleryArr: string[] = Array.isArray(prereg.gallery_images) && prereg.gallery_images.length > 0
                  ? prereg.gallery_images
                  : prereg.primary_image
                    ? [prereg.primary_image]
                    : [];
                dbData = {
                  id: Date.now(),
                  slug: prereg.slug || slug,
                  name: prereg.title || "Establecimiento",
                  description: prereg.short_description || "",
                  address: prereg.destination_name || "Venezuela",
                  city: prereg.city || "Venezuela",
                  state: prereg.state || "Venezuela",
                  phone: prereg.whatsapp_number || "",
                  whatsapp: prereg.whatsapp_number || "",
                  email: "",
                  website: "",
                  category_name: prereg.category_name || "Posadas",
                  category_slug: "posadas",
                  categories: { name: prereg.category_name || "Posadas", slug: "posadas" },
                  destination_name: prereg.destination_name || "Venezuela",
                  destination_slug: "venezuela",
                  destinations: { name: prereg.destination_name || "Venezuela", slug: "venezuela" },
                  primary_image: prereg.primary_image || galleryArr[0] || "",
                  rating_avg: prereg.rating_avg || 5.0,
                  review_count: 1,
                  price_level: "$$",
                  is_featured: true,
                  services: JSON.stringify(prereg.key_service_pills || []),
                  membership_tier: "basic",
                  has_hdv_seal: prereg.badges?.has_hdv_seal ?? false,
                  establishment_images: galleryArr.map((u: string, idx: number) => ({ image_url: u, is_primary: idx === 0 }))
                };
              }
            } catch { }
          }
        }

        // 2b. Fallback a Pre-Registros publicados desde Supabase site_settings (ej. CARGADO POR AGENTE en vitrina pública)
        if (!dbData && slug) {
          const cleanDetailSlug = slug.toLowerCase().trim();
          const matchedPublishedReceipt = getSalesReceipts().find((r) => {
            if (!isReceiptPubliclyListed(r)) return false;
            const rSlug = (r.establishmentSlug || "").toLowerCase().trim();
            const rTitleSlug = (r.establishmentTitle || "")
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-+|-+$/g, "");
            return rSlug === cleanDetailSlug || rTitleSlug === cleanDetailSlug;
          });
          if (matchedPublishedReceipt) {
            const mappedPub = mapPublishedReceiptToPublicEstablishment(matchedPublishedReceipt);
            dbData = {
              ...mappedPub,
              email: matchedPublishedReceipt.officialEmail || "",
              website: matchedPublishedReceipt.officialWebsite || "",
              latitude: matchedPublishedReceipt.latitude ? parseFloat(matchedPublishedReceipt.latitude) : null,
              longitude: matchedPublishedReceipt.longitude ? parseFloat(matchedPublishedReceipt.longitude) : null,
              categories: { name: mappedPub.category_name, slug: mappedPub.category_slug },
              destinations: { name: mappedPub.destination_name, slug: mappedPub.destination_slug }
            };
          }
        }

        // 3. Fallback to static ESTABLISHMENTS_MOCK
        if (!dbData) {
          const staticFound = ESTABLISHMENTS_MOCK.find((e: any) => e.slug === slug);
          if (staticFound) {
            const sf = staticFound as any;
            dbData = {
              ...sf,
              categories: { name: sf.category || sf.category_name || "Posadas", slug: (sf.category || "posadas").toLowerCase() },
              destinations: { name: sf.destination || sf.destination_name || "Venezuela", slug: (sf.destination || "venezuela").toLowerCase() },
              establishment_images: [{ image_url: sf.image || sf.primary_image || "", is_primary: true }]
            };
          }
        }

        // 3.5. Fallback a TENANTS_REGISTRY o hdv_tenants_configurations para nodos SaaS
        if (!dbData) {
          let foundTenant: any = null;
          try {
            const savedTenants = localStorage.getItem("hdv_tenants_configurations");
            if (savedTenants) {
              const list: any[] = JSON.parse(savedTenants);
              foundTenant = list.find((t: any) => t.slug === slug || (t.slug && slug && (t.slug.includes(slug) || slug.includes(t.slug))));
            }
          } catch (e) { }

          if (!foundTenant) {
            foundTenant = TENANTS_REGISTRY[slug] || Object.values(TENANTS_REGISTRY).find((t: any) => t.slug === slug);
          }

          if (foundTenant) {
            dbData = {
              id: foundTenant.establishment_id || 101,
              slug: foundTenant.slug,
              name: foundTenant.name,
              description: `¡Escápate al paraíso caribeño que siempre soñaste en la ${foundTenant.name}!`,
              address: "Av. Silva, Diagonal a Plaza el Ancla, Tucacas 2055, Falcón",
              city: "Tucacas",
              state: "Falcón",
              phone: foundTenant.contact?.phone || "+58 414 123 4567",
              email: foundTenant.contact?.email || "contacto@apartoposadadelmar.com",
              website: foundTenant.domain || `${foundTenant.slug}.net`,
              categories: { name: "Posadas", slug: "posadas" },
              destinations: { name: "Tucacas", slug: "tucacas" },
              category_name: "Posadas",
              destination_name: "Tucacas",
              primary_image: foundTenant.branding?.banner_url || "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=1600&auto=format&fit=crop",
              rating_avg: 4.8,
              review_count: 12,
              price_level: "$$",
              is_featured: true,
              services: "[\"wifi\", \"piscina\", \"restaurante\", \"estacionamiento\"]",
              membership_tier: "diamante",
              has_hdv_seal: true,
              has_reservations_enabled: true,
              establishment_images: [
                { image_url: foundTenant.branding?.banner_url || "", is_primary: true },
                { image_url: foundTenant.branding?.logo_url || "", is_primary: false }
              ]
            };
          }
        }

        // 4. Buscar si existe una configuración de Tenant (CMS) personalizada en localStorage para este establecimiento
        let tenantConfigOverride: any = null;
        try {
          const savedTenants = localStorage.getItem("hdv_tenants_configurations");
          if (savedTenants) {
            const tenantList: any[] = JSON.parse(savedTenants);
            tenantConfigOverride = tenantList.find((t: any) =>
              t.slug === slug ||
              String(t.establishment_id) === String(dbData?.id) ||
              (t.slug && slug && (t.slug.includes(slug) || slug.includes(t.slug)))
            );
          }
        } catch (e) { }

        if (dbData) {
          const tenantBranding = tenantConfigOverride?.branding;
          const tenantContact = tenantConfigOverride?.contact;
          const saasSync = extractSaaSSyncProfile(dbData, getSalesReceipts());

          const primaryImg =
            saasSync?.primary_image ||
            tenantBranding?.banner_url ||
            dbData.primary_image ||
            dbData.establishment_images?.find((img: any) => img.is_primary)?.image_url ||
            dbData.establishment_images?.[0]?.image_url ||
            dbData.image ||
            "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80";

          let allImages: string[] = [
            ...(saasSync?.gallery_images || []),
            ...(dbData.establishment_images?.map((img: any) => img?.image_url) || [])
          ].filter(Boolean);
          if (tenantBranding?.banner_url && !allImages.includes(tenantBranding.banner_url)) {
            allImages.unshift(tenantBranding.banner_url);
          }
          if (tenantBranding?.logo_url && !allImages.includes(tenantBranding.logo_url)) {
            allImages.push(tenantBranding.logo_url);
          }
          if (allImages.length === 0 && primaryImg) {
            allImages.push(primaryImg);
          }
          // Deduplicar URLs de imágenes manteniendo el orden curado
          allImages = Array.from(new Set(allImages.map((u) => String(u).trim()).filter(Boolean)));

          // Verificar si existe actualización local o comprobante oficial de pre-registro para sincronizar datos reales
          let preregOverride: any = null;
          try {
            const rawPrereg = localStorage.getItem(`hdv_prereg_${dbData.slug || slug}`);
            if (rawPrereg) preregOverride = JSON.parse(rawPrereg);
          } catch { }

          const validatedReceipt = getValidatedPreRegistrationForEstablishment({
            id: dbData.id,
            slug: dbData.slug || slug,
            name: saasSync?.name || tenantConfigOverride?.name || dbData.name,
            whatsapp: saasSync?.whatsapp || tenantContact?.whatsapp || dbData.whatsapp || dbData.phone
          });

          const matchedGuiaForCoords = findMatchingGuiaEntityForEstablishment(
            dbData.slug || slug,
            dbData.destinations?.slug || dbData.destination_slug,
            saasSync?.destination_name || validatedReceipt?.destinationName || dbData.destinations?.name || dbData.destination_name
          );
          const resolvedCoords = resolveFirstValidCoordinates(
            saasSync,
            dbData,
            preregOverride,
            validatedReceipt,
            dbData.category_metadata,
            matchedGuiaForCoords
          );

          const resolvedBasePrice =
            saasSync && saasSync.base_price_from > 0
              ? saasSync.base_price_from
              : preregOverride?.base_price_from || validatedReceipt?.basePriceFrom || dbData.base_price || dbData.price_min || undefined;

          const mapped: EstablishmentDetail = {
            id: dbData.id,
            slug: dbData.slug,
            name: saasSync?.name || validatedReceipt?.establishmentTitle || tenantConfigOverride?.name || dbData.name,
            description: saasSync?.short_description || preregOverride?.short_description || validatedReceipt?.shortDescription || dbData.description || "",
            address: saasSync?.address || dbData.address || "",
            city: saasSync?.city || validatedReceipt?.city || dbData.city || "",
            state: saasSync?.state || validatedReceipt?.state || dbData.state || "",
            phone: saasSync?.phone || validatedReceipt?.whatsappNumber || tenantContact?.phone || dbData.phone || "",
            email: saasSync?.official_email || preregOverride?.official_email || validatedReceipt?.officialEmail || tenantContact?.email || dbData.email || "",
            website: saasSync?.official_website || preregOverride?.official_website || validatedReceipt?.officialWebsite || tenantConfigOverride?.domain || dbData.website || "",
            category_name: saasSync?.category_name || validatedReceipt?.categoryName || dbData.categories?.name || dbData.category_name || "Establecimiento",
            category_slug: dbData.categories?.slug || "posadas",
            destination_name: saasSync?.destination_name || validatedReceipt?.destinationName || dbData.destinations?.name || dbData.destination_name || "Venezuela",
            destination_slug: dbData.destinations?.slug || "venezuela",
            primary_image: primaryImg,
            rating_avg:
              (typeof dbData.rating_avg === "number" &&
                Number.isFinite(dbData.rating_avg) &&
                dbData.rating_avg > 0
                ? dbData.rating_avg
                : undefined) ??
              (typeof validatedReceipt?.ratingAvg === "number" &&
                Number.isFinite(validatedReceipt.ratingAvg) &&
                validatedReceipt.ratingAvg > 0
                ? validatedReceipt.ratingAvg
                : undefined) ??
              (typeof preregOverride?.rating_avg === "number" &&
                Number.isFinite(preregOverride.rating_avg) &&
                preregOverride.rating_avg > 0
                ? preregOverride.rating_avg
                : 0),
            review_count: dbData.review_count || 0,
            price_level: dbData.price_level || "$$",
            price_min: resolvedBasePrice,
            base_price: resolvedBasePrice,
            is_featured: dbData.is_featured || false,
            services:
              saasSync && saasSync.services.length > 0
                ? JSON.stringify(saasSync.services)
                : preregOverride?.key_service_pills
                  ? JSON.stringify(preregOverride.key_service_pills)
                  : validatedReceipt?.keyServicePills
                    ? JSON.stringify(validatedReceipt.keyServicePills)
                    : dbData.services || "[]",
            membership_tier:
              String(dbData.slug || slug || "").toLowerCase().includes("waku-lodge") ||
                validatedReceipt?.modality === "exclusivo_prestigio"
                ? "de prestigio"
                : validatedReceipt?.modality === "fundadores_50"
                  ? "fundador"
                  : saasSync?.membership_tier || dbData.membership_tier || "basic",
            has_hdv_seal:
              typeof dbData.has_hdv_seal === "boolean"
                ? dbData.has_hdv_seal
                : validatedReceipt?.hasHdvSeal ??
                validatedReceipt?.badges?.has_hdv_seal ??
                saasSync?.badges?.has_hdv_seal ??
                preregOverride?.badges?.has_hdv_seal ??
                false,
            has_power_plant:
              saasSync?.badges?.has_power_plant ??
              preregOverride?.badges?.has_power_plant ??
              validatedReceipt?.badges?.has_power_plant ??
              dbData.has_power_plant,
            has_water_247:
              saasSync?.badges?.has_water_247 ??
              preregOverride?.badges?.has_water_247 ??
              validatedReceipt?.badges?.has_water_247 ??
              dbData.has_water_247,
            has_starlink:
              saasSync?.badges?.has_starlink ??
              preregOverride?.badges?.has_starlink ??
              validatedReceipt?.badges?.has_starlink ??
              dbData.has_starlink,
            is_pet_friendly:
              saasSync?.badges?.is_pet_friendly ??
              preregOverride?.badges?.is_pet_friendly ??
              validatedReceipt?.badges?.is_pet_friendly ??
              dbData.is_pet_friendly,
            key_service_pills:
              (saasSync && saasSync.key_service_pills.length > 0 ? saasSync.key_service_pills : null) ||
              preregOverride?.key_service_pills ||
              validatedReceipt?.keyServicePills ||
              dbData.key_service_pills,
            badges:
              saasSync?.badges ||
              preregOverride?.badges ||
              validatedReceipt?.badges ||
              dbData.badges,
            features: dbData.features,
            has_reservations_enabled: Boolean(saasSync?.is_saas || dbData.has_reservations_enabled),
            images: allImages,
            latitude: resolvedCoords?.lat ?? undefined,
            longitude: resolvedCoords?.lng ?? undefined,
            hours: dbData.hours,
            whatsapp: saasSync?.whatsapp || validatedReceipt?.whatsappNumber || tenantContact?.whatsapp || dbData.whatsapp,
            status: dbData.status || "approved",
            category_metadata: dbData.category_metadata || null,
            ...(saasSync ? { saas_profile: saasSync, is_saas: saasSync.is_saas, folio: saasSync.folio, tenant_id: saasSync.tenant_id } : {})
          } as EstablishmentDetail;

          setEstablishment(mapped);
          document.title = `${mapped.name} | Hoteles de Venezuela`;
        } else {
          setError(true);
        }
      } catch (err) {
        console.error("Error fetching detail:", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    }

    if (slug) {
      fetchDetail();
    }

    const handleCMSLiveUpdate = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.slug && slug && String(detail.slug).toLowerCase() !== String(slug).toLowerCase()) {
        return; // Aislamiento multi-tenant estricto: ignorar actualizaciones de otros tenants
      }
      fetchDetail();
    };
    if (typeof window !== "undefined") {
      window.addEventListener("hdv_tenant_config_updated", handleCMSLiveUpdate);
      window.addEventListener(HDV_SAAS_SYNC_UPDATED_EVENT, handleCMSLiveUpdate);
      return () => {
        window.removeEventListener("hdv_tenant_config_updated", handleCMSLiveUpdate);
        window.removeEventListener(HDV_SAAS_SYNC_UPDATED_EVENT, handleCMSLiveUpdate);
      };
    }
  }, [slug]);

  // Load Rooms, Room Photos, and Categorized Area Photos ONLY for Pre-Registered or Active SaaS Establishments
  useEffect(() => {
    if (!establishment?.id) return;

    async function fetchRoomsAndGalleries() {
      const estAny = establishment as any;
      // REGLA GATEKEEPER: Si el establecimiento aún NO ha pasado por /pre-registro NI es cuenta SaaS activa,
      // no cargar ni inyectar habitaciones de ejemplo.
      if (!hasValidatedPreRegistration(establishment) && !isSaaSAccount(estAny)) {
        setRooms([]);
        setRoomPhotos({});
        setAreaPhotos({});
        return;
      }

      const validatedReceipt = getValidatedPreRegistrationForEstablishment(establishment);
      const strictlyIsolatedRooms = await resolveTenantRoomsStrictly({
        establishmentId: establishment.id,
        slug: establishment.slug,
        saasProfile: estAny?.saas_profile || null,
        validatedReceipt
      });
      setRooms(strictlyIsolatedRooms.slice(0, 50));

      // Load Room Photos (deduplicated and capped at 8 curated photos per room)
      const savedRoomPhotos = localStorage.getItem("hdv_room_photos");
      let roomPhotosMap: Record<number, string[]> = {};
      if (savedRoomPhotos) {
        try {
          const rawMap = JSON.parse(savedRoomPhotos);
          if (rawMap && typeof rawMap === "object") {
            Object.keys(rawMap).forEach((k) => {
              const arr = Array.isArray(rawMap[k]) ? rawMap[k] : [];
              roomPhotosMap[Number(k)] = Array.from(new Set(arr.map((u: any) => String(u).trim()).filter(Boolean))).slice(0, 8);
            });
          }
        } catch (e) { }
      }
      setRoomPhotos(roomPhotosMap);

      // Load Area Photos (ONLY if explicitly matched to this establishment ID or slug — never fallback to another hotel's photos)
      const savedAreaPhotos = localStorage.getItem("hdv_area_photos");
      let areaPhotosMap: Record<string, string[]> = {};
      if (savedAreaPhotos) {
        try {
          const parsed = JSON.parse(savedAreaPhotos);
          const matched =
            parsed[establishment.id] ||
            parsed[String(establishment.id)] ||
            parsed[establishment.slug];
          if (matched && typeof matched === "object") {
            Object.keys(matched).forEach((catKey) => {
              const arr = Array.isArray(matched[catKey]) ? matched[catKey] : [];
              const uniqueUrls = Array.from(new Set(arr.map((u: any) => String(u).trim()).filter(Boolean))).slice(0, 8);
              if (uniqueUrls.length > 0) {
                areaPhotosMap[catKey] = uniqueUrls;
              }
            });
          }
        } catch (e) { }
      }
      setAreaPhotos(areaPhotosMap);
    }

    fetchRoomsAndGalleries();
  }, [establishment]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white pt-24 pb-12 flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-[#FF0096] animate-spin" />
        <p className="text-slate-500 text-xs font-bold mt-4">Abriendo bitácora del establecimiento...</p>
      </div>
    );
  }

  if (error || !establishment) {
    return (
      <div className="min-h-screen bg-white pt-24 pb-12">
        <SeoHead
          title="404 — Establecimiento no encontrado | Hoteles de Venezuela"
          description="El hotel o posada solicitado no se encuentra publicado actualmente en Hoteles de Venezuela."
          noIndex
        />
        <div className="max-w-4xl mx-auto px-6 text-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm">
          <AlertTriangle className="w-16 h-16 text-[#FF0096] mx-auto mb-4" />
          <h1 className="text-2xl font-black text-slate-900">Establecimiento No Encontrado</h1>
          <p className="text-slate-500 text-xs mt-2 mb-8 leading-relaxed max-w-md mx-auto">
            El hotel o posada solicitado no existe o no se encuentra publicado en el inventario oficial de pre-registro actualmente.
          </p>
          <Link href="/establecimientos">
            <button className="btn-magenta-gradient px-8 py-3 rounded-full text-xs font-bold hover:scale-102 transition-all cursor-pointer shadow-md">
              Volver al Buscador
            </button>
          </Link>
        </div>
      </div>
    );
  }

  const viewerEmail = (user?.email || "").toLowerCase().trim();
  const isRestrictedOwnerViewer = isRestrictedSandboxOwnerEmail(viewerEmail);
  const isAdminViewer = !isRestrictedOwnerViewer && isStrictAdminUser(user, profile);
  const isOwnEstablishmentViewer = Boolean(
    user &&
    (((establishment as any).owner_user_id && String((establishment as any).owner_user_id) === String(user.id)) ||
      (isRestrictedOwnerViewer &&
        isEstablishmentAllowedForRestrictedOwner(establishment, viewerEmail)))
  );

  const isZooAquariumCategory = isThemeParkOrZoo(establishment);
  const zooMeta = isZooAquariumCategory ? extractThemeParkZooMetadata(establishment) : null;
  const hasDirectContact = hasVerifiedDirectContact(establishment);
  const isApprovedZooAquariumPublic =
    isZooAquariumCategory && (establishment.status === "approved" || !establishment.status);

  const preRegStatus = getPreRegistrationInventoryStatus(establishment);
  const isPubliclyEnabledByPreReg =
    preRegStatus.isPubliclyEnabled && !preRegStatus.isSuspendedForDelinquency;

  if (
    !isPubliclyEnabledByPreReg &&
    !isApprovedZooAquariumPublic &&
    !isAdminViewer &&
    !isOwnEstablishmentViewer &&
    !tenantSlug
  ) {
    const isDelinquencySuspended = preRegStatus.isSuspendedForDelinquency;
    return (
      <div className="min-h-screen bg-white pt-24 pb-12">
        <SeoHead
          title="Ficha no disponible públicamente | Hoteles de Venezuela"
          description="Este establecimiento no se encuentra disponible públicamente en este momento. Explora hoteles y posadas verificados en Venezuela."
          noIndex
        />
        <div className="max-w-4xl mx-auto px-6 text-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm">
          <AlertTriangle className="w-16 h-16 text-[#FF0096] mx-auto mb-4" />
          <h1 className="text-2xl font-black text-slate-900">
            {isDelinquencySuspended
              ? "Ficha Temporalmente Fuera del Aire"
              : "Ficha No Disponible Públicamente"}
          </h1>
          <p className="text-slate-500 text-xs mt-2 mb-8 leading-relaxed max-w-md mx-auto">
            {isDelinquencySuspended
              ? "Este establecimiento se encuentra temporalmente fuera del aire mientras regulariza su estatus administrativo en Hoteles de Venezuela."
              : "Este establecimiento aún no forma parte del inventario público habilitado de pre-registro en Hoteles de Venezuela."}
          </p>
          <Link href="/establecimientos">
            <button className="btn-magenta-gradient px-8 py-3 rounded-full text-xs font-bold hover:scale-102 transition-all cursor-pointer shadow-md">
              Explorar Catálogo Oficial
            </button>
          </Link>
        </div>
      </div>
    );
  }

  const nextImage = () => setCurrentImageIndex((prev) => (prev + 1) % establishment.images.length);
  const prevImage = () => setCurrentImageIndex((prev) => (prev - 1 + establishment.images.length) % establishment.images.length);

  const isPreRegVerified = hasValidatedPreRegistration(establishment);
  const realTags = getRealEstablishmentBadgesAndTags(establishment);
  const servicesList = realTags.rawServices;

  const tierColors: Record<string, string> = {
    "de prestigio": "from-[#FF0096] via-[#9B00CC] to-[#0e011f] text-white",
    prestigio: "from-[#FF0096] via-[#9B00CC] to-[#0e011f] text-white",
    fundador: "from-[#00C8D4] via-[#FF0096] to-[#9B00CC] text-white",
    diamante: "from-purple-600 via-pink-600 to-purple-800 text-white",
    oro: "from-amber-500 via-yellow-500 to-amber-700 text-white",
    plata: "from-slate-400 via-slate-500 to-slate-700 text-white",
    bronce: "from-orange-600 via-amber-700 to-orange-900 text-white",
    basico: "from-slate-700 via-slate-800 to-slate-900 text-white",
    básico: "from-slate-700 via-slate-800 to-slate-900 text-white",
    basic: "from-slate-700 via-slate-800 to-slate-900 text-white",
  };

  const isGastronomyCategory = (establishment.category_slug || establishment.category_name || "").toLowerCase().match(/(restaurante|bar|gastronomia|comida|market|cafeteria|lounge)/);
  const isCreatorCategory = (establishment.category_slug || establishment.category_name || establishment.slug || "").toLowerCase().match(/(creador|influencer|viajera|creadora|aura-croce)/);

  return (
    <div className="min-h-screen bg-white text-slate-800 pb-24 font-sans">

      {/* Notice Banner si el establecimiento está fuera del aire por morosidad o en revisión */}
      {(preRegStatus.isSuspendedForDelinquency || establishment.status !== "approved") && (
        <div className="max-w-7xl mx-auto px-6 pt-4 mb-2">
          <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-[#FF0096] text-white p-4 rounded-2xl shadow-md flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-white shrink-0" />
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider">
                  {preRegStatus.isSuspendedForDelinquency
                    ? "Ficha Fuera del Aire por Morosidad (Datos Conservados)"
                    : `Vista Previa de Ficha Pública — Estado: ${establishment.status?.toUpperCase() || "PRE-APROBADO / EN REVISIÓN"}`}
                </h4>
                <p className="text-[11px] text-white/90 font-semibold mt-0.5">
                  {preRegStatus.isSuspendedForDelinquency
                    ? "Esta ficha se encuentra oculta para los turistas por morosidad sin pérdida de datos. Al registrar el pago volverá a publicarse automáticamente."
                    : "Esta Ficha se encuentra en proceso de auditoría por el equipo de Hoteles de Venezuela LLC. Solo tú y el equipo administrativo pueden visualizar esta vista previa."}
                </p>
              </div>
            </div>
            {(() => {
              const backTarget = isAdminViewer ? "/admin/establecimientos" : "/mis-negocios";
              return (
                <Link href={backTarget}>
                  <button className="px-4 py-2 bg-white text-slate-900 font-bold text-xs rounded-xl shadow-xs hover:bg-slate-100 transition-all shrink-0 cursor-pointer">
                    {isAdminViewer ? "Gestionar en Admin" : "Volver a Mi Panel"}
                  </button>
                </Link>
              );
            })()}
          </div>
        </div>
      )}

      {/* ── 1. BANNER DE PORTADA FULL-BLEED CON FOTO 100% ANCHO Y CAJA TRANSLÚCIDA (ESTILO SAAS APARTO POSADA DEL MAR) ── */}
      {isZooAquariumCategory && zooMeta ? (
        <SeoHead
          title={`${establishment.name} (${THEME_PARK_ZOO_SUBTIPO_LABELS[zooMeta.subtipo]}) en ${establishment.destination_name || establishment.city || "Venezuela"} | Hoteles de Venezuela`}
          description={
            (establishment.description || "").slice(0, 160) ||
            `${establishment.name} en ${establishment.destination_name || establishment.city || "Venezuela"}. Estado: ${THEME_PARK_ZOO_ESTADO_META[zooMeta.estado_operativo].shortLabel}. Destacados, insignias y dónde hospedarte cerca con 0% comisiones.`
          }
          canonicalUrl={`https://hotelesdevenezuela.com/establecimiento/${establishment.slug}`}
          ogImage={establishment.primary_image || undefined}
          ogType="place"
          schemas={[
            {
              "@context": "https://schema.org",
              "@type": getSchemaOrgTypeForSubtipo(zooMeta.subtipo),
              name: establishment.name,
              description:
                establishment.description ||
                `${THEME_PARK_ZOO_SUBTIPO_LABELS[zooMeta.subtipo]} en ${establishment.destination_name || establishment.city || "Venezuela"}.`,
              url: `https://hotelesdevenezuela.com/establecimiento/${establishment.slug}`,
              image: establishment.primary_image || undefined,
              ...(hasDirectContact
                ? { telephone: establishment.whatsapp || establishment.phone || undefined }
                : {}),
              address: {
                "@type": "PostalAddress",
                streetAddress: establishment.address || undefined,
                addressLocality: establishment.destination_name || establishment.city || undefined,
                addressRegion: establishment.state || undefined,
                addressCountry: "VE",
              },
              ...(establishment.latitude && establishment.longitude
                ? {
                  geo: {
                    "@type": "GeoCoordinates",
                    latitude: establishment.latitude,
                    longitude: establishment.longitude,
                  },
                }
                : {}),
              additionalProperty: [
                {
                  "@type": "PropertyValue",
                  name: "Subtipo de Recinto",
                  value: THEME_PARK_ZOO_SUBTIPO_LABELS[zooMeta.subtipo],
                },
                {
                  "@type": "PropertyValue",
                  name: "Estado Operativo",
                  value: THEME_PARK_ZOO_ESTADO_META[zooMeta.estado_operativo].label,
                },
                ...(zooMeta.destacados_clave.length > 0
                  ? [
                    {
                      "@type": "PropertyValue",
                      name: "Destacados Clave",
                      value: zooMeta.destacados_clave.join(", "),
                    },
                  ]
                  : []),
              ],
            },
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Inicio", item: "https://hotelesdevenezuela.com/" },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: THEME_PARK_ZOO_CATEGORY_NAME,
                  item: `https://hotelesdevenezuela.com/${THEME_PARK_ZOO_CATEGORY_SLUG}`,
                },
                {
                  "@type": "ListItem",
                  position: 3,
                  name: establishment.name,
                  item: `https://hotelesdevenezuela.com/establecimiento/${establishment.slug}`,
                },
              ],
            },
          ]}
        />
      ) : (
        <SeoHead
          title={`${establishment.name} (${establishment.destination_name || establishment.city}) | Hoteles en Venezuela`}
          description={
            (establishment.description || "").slice(0, 160) ||
            `Reserva directa en ${establishment.name} (${establishment.destination_name || establishment.city}) sin comisiones en Hoteles de Venezuela.`
          }
          canonicalUrl={`https://hotelesdevenezuela.com/establecimiento/${establishment.slug}`}
          ogImage={establishment.primary_image || undefined}
          ogType="place"
          schemas={buildClusterSchemas({
            contentType: "establecimiento",
            slug: establishment.slug,
            title: establishment.name,
            description:
              establishment.description ||
              `Reserva directa en ${establishment.name} (${establishment.destination_name || establishment.city}) en Hoteles de Venezuela.`,
            imageUrl: establishment.primary_image,
            stateOrRegion: establishment.destination_name || establishment.state || establishment.city,
            categoryName: establishment.category_name,
            address: establishment.address,
            telephone: establishment.whatsapp || establishment.phone,
            priceRange: establishment.price_level || "$$",
            ratingValue: establishment.rating_avg || 5.0,
            reviewCount: Number(establishment.review_count) || 0,
            latitude: establishment.latitude,
            longitude: establishment.longitude,
          })}
        />
      )}
      <div className="w-full relative h-[420px] sm:h-[480px] md:h-[540px] overflow-hidden flex items-center justify-center bg-slate-100">
        {/* Foto de portada 100% full ancho (absolute inset-0) */}
        <img
          src={establishment.primary_image}
          alt={establishment.name}
          className="absolute inset-0 w-full h-full object-cover scale-[1.08] transition-transform duration-1000"
        />
        {/* Velo sutil para realzar la foto y la ventana translúcida */}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-900/20 via-transparent to-white/30 pointer-events-none" />
        {/* Degradado blanco inferior obligatorio que se funde con el fondo blanco de la página */}
        <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-white via-white/60 to-transparent pointer-events-none" />

        {/* Ventana / Caja Translúcida tipo Glassmorphism (al estilo Aparto Posada del Mar) */}
        <div className="relative z-10 max-w-3xl w-full mx-4 sm:mx-6 px-6 py-7 sm:px-10 sm:py-9 rounded-3xl bg-white/75 backdrop-blur-md border border-white/85 shadow-[0_20px_50px_rgba(15,23,42,0.18)] text-center flex flex-col items-center justify-center">
          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-3">
            <span className="text-[#009fb0] text-[10px] sm:text-xs font-extrabold tracking-[0.28em] uppercase">
              EL PARAÍSO TE ESPERA
            </span>
            <span className="text-slate-400">•</span>
            <span className="bg-[#FF0096] text-white text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full shadow-sm">
              {establishment.category_name}
            </span>
            {establishment.membership_tier && (
              <span className={`bg-gradient-to-r ${tierColors[establishment.membership_tier?.toLowerCase()] || "from-slate-700 to-slate-800"} text-white font-black text-[10px] uppercase tracking-widest px-3 py-1 rounded-full border border-white/40 shadow-sm flex items-center gap-1.5`}>
                <span className="w-1.5 h-1.5 rounded-full bg-[#00C8D4] animate-pulse" />
                {establishment.slug?.toLowerCase().includes("waku-lodge") ||
                  establishment.membership_tier?.toLowerCase() === "de prestigio" ||
                  establishment.membership_tier?.toLowerCase() === "prestigio"
                  ? "SOCIO DE PRESTIGIO"
                  : `Socio ${establishment.membership_tier}`}
              </span>
            )}
          </div>

          <h1
            className="text-3xl sm:text-5xl md:text-6xl font-bold text-[#0f172a] leading-tight max-w-3xl"
            style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700 }}
          >
            {establishment.name}
          </h1>

          <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-2.5 px-5 py-2 rounded-full bg-white/90 border border-slate-200/80 text-slate-800 text-xs font-bold shadow-sm">
            <div className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#00C8D4]" />
              <span>{establishment.destination_name || establishment.city}, Venezuela</span>
            </div>
            {establishment.rating_avg > 0 && (
              <>
                <span className="text-slate-300">|</span>
                <div className="flex items-center gap-1.5" title="Valoración de Google verificada por Hoteles de Venezuela">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400 shrink-0" />
                  <span className="font-extrabold text-slate-900 tabular-nums">{establishment.rating_avg.toFixed(1)}</span>
                  <span className="text-[11px] font-bold text-slate-600">Valoración de Google</span>
                  {Number(establishment.review_count) > 0 && (
                    <span className="text-slate-500 font-semibold">({establishment.review_count} reseñas)</span>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── 1B. NAVEGACIÓN RÁPIDA Y SECCIÓN EDITORIAL + TARJETA TURQUESA (#00C8D4) ── */}
      <section className="max-w-6xl mx-auto px-6 pt-2 pb-12 bg-white relative z-20">
        {/* Barra superior de retorno */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-4 border-b border-slate-100">
          <Link href="/establecimientos">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-[#00C8D4] transition-colors cursor-pointer">
              <ArrowLeft className="w-4 h-4" />
              <span>Inicio / Explorar Establecimientos</span>
            </span>
          </Link>

          <Link href="/panel-propietario" rel="nofollow">
            <button
              type="button"
              className="px-4 py-2 bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:from-[#9B00CC] hover:to-[#FF0096] text-white text-[11px] font-black uppercase tracking-wider rounded-xl shadow-md transition-all hover:scale-105 cursor-pointer flex items-center gap-2"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-white" />
              <span>Regresar al Panel de Propietarios</span>
            </button>
          </Link>
        </div>

        {/* Bloque de 2 Columnas al estilo del Segundo Print (Texto Editorial + Tarjeta Sólida Turquesa #00C8D4) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Columna Izquierda (7 cols): Presentación Editorial */}
          <div className="lg:col-span-7 space-y-5 text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#00C8D4]/10 border border-[#00C8D4]/25 text-[#00C8D4] text-[10px] font-black uppercase tracking-[0.2em]">
              <Sparkles className="w-3.5 h-3.5 text-[#00C8D4]" />
              <span>
                {isZooAquariumCategory && zooMeta
                  ? `${THEME_PARK_ZOO_SUBTIPO_LABELS[zooMeta.subtipo].toUpperCase()} · RECREACIÓN Y CONSERVACIÓN`
                  : isGastronomyCategory
                    ? "GASTRONOMÍA & ESPACIOS EXCLUSIVOS"
                    : isCreatorCategory
                      ? "CREADOR DE CONTENIDO & EXPEDICIONES VIP"
                      : "HOSPEDAJE DE EXCELENCIA & DISTINCIÓN"}
              </span>
            </div>

            <h2
              className="text-3xl sm:text-4xl font-bold text-slate-900 leading-tight"
              style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700 }}
            >
              {isZooAquariumCategory ? (
                <>Guía Oficial de <span className="italic text-[#00C8D4]">Visita y Recreación</span> en Venezuela</>
              ) : isCreatorCategory ? (
                <>Portafolio de <span className="italic text-[#00C8D4]">Coberturas 4K</span> y Alianzas</>
              ) : isGastronomyCategory ? (
                <>Experiencia <span className="italic text-[#00C8D4]">Gastronómica</span> de Selección</>
              ) : (
                <>Reserva <span className="italic text-[#00C8D4]">Directa</span> con su Anfitrión Oficial</>
              )}
            </h2>

            <p className="text-slate-600 text-sm sm:text-base leading-relaxed font-normal">
              {establishment.description ||
                "Disfruta de una estadía inolvidable con atención personalizada, instalaciones verificadas y contacto directo por WhatsApp sin comisiones ni intermediarios en la plataforma oficial Hoteles de Venezuela."}
            </p>

            {/* Fila de Puntuación, Sellos Oficiales y Dirección */}
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600 pt-1">
              <EstablishmentSealsPills
                isVerifiedHdv={isVerifiedHdv}
                excellenceAward={excellenceAward}
                verifiedLabel="VERIFICADO HDV"
              />
              {establishment.rating_avg > 0 && (
                <div
                  className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/80 px-3 py-1.5 rounded-xl"
                  title="Valoración de Google verificada por Hoteles de Venezuela"
                >
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400 shrink-0" />
                  <span className="text-slate-900 font-bold tabular-nums">
                    {establishment.rating_avg.toFixed(1)}
                  </span>
                  <span className="text-slate-600 font-bold text-[11px]">Valoración de Google</span>
                  {Number(establishment.review_count) > 0 && (
                    <span className="text-slate-400">({establishment.review_count} reseñas)</span>
                  )}
                </div>
              )}

              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/80 px-3 py-1.5 rounded-xl">
                <MapPin className="w-4 h-4 text-[#00C8D4]" />
                <span className="text-slate-700">
                  {establishment.address || `${establishment.destination_name || establishment.city}, Venezuela`}
                </span>
              </div>
            </div>

            {/* Insignias Operativas y Etiquetas Reales del Establecimiento */}
            {isZooAquariumCategory && zooMeta ? (
              zooMeta.insignias_destacadas.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {zooMeta.insignias_destacadas.map((badgeLabel) => (
                    <span
                      key={badgeLabel}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-black bg-cyan-50 text-cyan-800 border border-cyan-200"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#00C8D4] shrink-0" />
                      <span>{badgeLabel}</span>
                    </span>
                  ))}
                </div>
              )
            ) : (realTags.hasPowerPlant ||
              realTags.hasWater247 ||
              realTags.hasStarlink ||
              realTags.isPetFriendly ||
              realTags.displayPills.length > 0) && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {realTags.hasPowerPlant && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-black bg-amber-50 text-amber-800 border border-amber-200">
                    <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
                    <span>Planta Eléctrica</span>
                  </span>
                )}
                {realTags.hasWater247 && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-black bg-cyan-50 text-cyan-800 border border-cyan-200">
                    <Droplets className="w-3.5 h-3.5 text-[#00C8D4] fill-cyan-400 shrink-0" />
                    <span>Agua 24/7</span>
                  </span>
                )}
                {realTags.hasStarlink && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-black bg-emerald-50 text-emerald-800 border border-emerald-200">
                    < Globe className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Starlink</span>
                  </span>
                )}
                {realTags.isPetFriendly && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-black bg-pink-50 text-pink-800 border border-pink-200">
                    <Dog className="w-3.5 h-3.5 text-[#FF0096] shrink-0" />
                    <span>Pet Friendly</span>
                  </span>
                )}
                {realTags.displayPills.slice(0, MAX_KEY_SERVICE_PILLS).map((pill) => (
                  <span
                    key={pill}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200"
                  >
                    <Sparkles className="w-3 h-3 text-[#FF0096] shrink-0" />
                    <span>{pill}</span>
                  </span>
                ))}
              </div>
            )}

            {/* Botones de Acción Principales */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              {isGastronomyCategory ? (
                <button
                  type="button"
                  onClick={() => setTableReservationModalOpen(true)}
                  className="px-6 py-3.5 bg-[#00C8D4] hover:bg-[#00b2bd] text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-2"
                >
                  <Utensils className="w-4 h-4 text-white" />
                  <span>Reservar Mesa en Línea</span>
                </button>
              ) : isZooAquariumCategory ? (
                <div className="flex flex-wrap items-center gap-3">
                  {hasDirectContact && (
                    <div className="w-full sm:w-auto min-w-[230px]">
                      <TrackedWhatsAppButton
                        whatsappNumber={establishment.whatsapp || establishment.phone}
                        establishmentId={establishment.id}
                        establishmentName={establishment.name}
                        establishmentSlug={establishment.slug}
                        buttonLocation="whatsapp_establecimiento_detalle_superior"
                        isPriority={true}
                        customMessage={`Hola! Vi la ficha de ${establishment.name} en Hoteles de Venezuela y me gustaría confirmar horarios de visita y detalles de acceso.`}
                        className="!py-3.5 !px-6 !rounded-xl !text-xs !font-black uppercase tracking-wider"
                      >
                        Consultar horarios por WhatsApp
                      </TrackedWhatsAppButton>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      document.getElementById("donde-hospedarte-cerca")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="px-6 py-3.5 bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-2"
                  >
                    <Bed className="w-4 h-4 text-white" />
                    <span>Dónde hospedarte cerca (0% Comisión)</span>
                  </button>
                </div>
              ) : (
                <div className="w-full sm:w-auto min-w-[230px]">
                  <TrackedWhatsAppButton
                    whatsappNumber={establishment.whatsapp || establishment.phone}
                    establishmentId={establishment.id}
                    establishmentName={establishment.name}
                    establishmentSlug={establishment.slug}
                    buttonLocation="whatsapp_establecimiento_detalle_superior"
                    isPriority={true}
                    customMessage={`Hola! Vi la ficha de ${establishment.name} en Hoteles de Venezuela y me gustaría consultar precio y disponibilidad directa.`}
                    className="!py-3.5 !px-6 !rounded-xl !text-xs !font-black uppercase tracking-wider"
                  >
                    Consultar precio por WhatsApp
                  </TrackedWhatsAppButton>
                </div>
              )}

              {!isZooAquariumCategory && (isCreatorCategory || isGastronomyCategory || (isPreRegVerified && rooms.length > 0)) && (
                <button
                  type="button"
                  onClick={() => {
                    const targetId = isCreatorCategory ? "calendario-reservas-publico" : "seccion-catalogo";
                    const el = document.getElementById(targetId) || document.getElementById("v15-info-precios");
                    el?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="px-6 py-3.5 bg-white hover:bg-slate-50 text-slate-800 font-bold rounded-xl transition-all text-xs cursor-pointer border border-slate-200 shadow-2xs flex items-center gap-2"
                >
                  {isCreatorCategory ? (
                    <Calendar className="w-4 h-4 text-[#00C8D4]" />
                  ) : (
                    <Compass className="w-4 h-4 text-[#00C8D4]" />
                  )}
                  <span>{isGastronomyCategory ? "Ver Áreas & Menú" : isCreatorCategory ? "Agendar en Calendario" : "Ver Habitaciones"}</span>
                </button>
              )}
            </div>
          </div>

          {/* Columna Derecha (5 cols): Tarjeta Sólida Azul Turquesa (#00C8D4) idéntica al Segundo Print */}
          <div className="lg:col-span-5">
            <div className="bg-gradient-to-br from-[#00C8D4] to-[#009fb0] rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-[#00C8D4]/20 relative overflow-hidden">
              <div className="flex items-center justify-between gap-3 mb-6">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shrink-0">
                    <ShieldCheck className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="text-[10px] uppercase tracking-[0.2em] text-white/85 font-bold block">
                      {isZooAquariumCategory
                        ? "FICHA DE FAUNA Y CONSERVACIÓN HDV"
                        : isCreatorCategory
                          ? "PERFIL OFICIAL VERIFICADO HDV"
                          : "FICHA VERIFICADA HDV"}
                    </span>
                    <h3
                      className="text-lg sm:text-xl font-bold !text-white leading-tight"
                      style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700 }}
                    >
                      {isZooAquariumCategory
                        ? "Estado & Datos de Visita"
                        : isCreatorCategory
                          ? "Alcance & Estándares"
                          : "Garantía & Estándares"}
                    </h3>
                  </div>
                </div>
                {isVerifiedHdv && (
                  <div
                    className="w-14 h-14 rounded-full bg-white/95 p-1 shadow-lg ring-2 ring-white/80 shrink-0"
                    title="Establecimiento Verificado Oficial · Sello HDV"
                  >
                    <img
                      src={VERIFIED_HDV_SEAL_IMAGE_URL}
                      alt="Sello de Verificado Hoteles de Venezuela"
                      className="w-full h-full object-contain rounded-full"
                      loading="lazy"
                      width={56}
                      height={56}
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="bg-white/15 backdrop-blur-md rounded-2xl p-4 text-left border border-white/15">
                  <span
                    className="text-xl sm:text-2xl font-bold !text-white block truncate"
                    style={{ fontFamily: "'Playfair Display', serif" }}
                  >
                    {isZooAquariumCategory && zooMeta
                      ? THEME_PARK_ZOO_ESTADO_META[zooMeta.estado_operativo].shortLabel
                      : isGastronomyCategory
                        ? "4+ Áreas"
                        : isCreatorCategory
                          ? "4+ Servicios"
                          : isPreRegVerified && rooms.length > 0
                            ? `${rooms.length} ${rooms.length === 1 ? "Unidad" : "Unidades"}`
                            : "Verificado"}
                  </span>
                  <span className="text-[11px] font-semibold text-white/90 mt-1 block">
                    {isZooAquariumCategory
                      ? "Estado Operativo Actual"
                      : isGastronomyCategory
                        ? "Espacios Gastronómicos"
                        : isCreatorCategory
                          ? "Coberturas & Alianzas"
                          : isPreRegVerified && rooms.length > 0
                            ? "Unidades Registradas"
                            : "Ficha en Directorio HDV"}
                  </span>
                </div>

                <div className="bg-white/15 backdrop-blur-md rounded-2xl p-4 text-left border border-white/15">
                  <span
                    className="text-2xl sm:text-3xl font-bold !text-white block"
                    style={{ fontFamily: "'Playfair Display', serif" }}
                  >
                    {isZooAquariumCategory && zooMeta
                      ? `${zooMeta.destacados_clave.length || 3}+`
                      : establishment.rating_avg > 0
                        ? `${establishment.rating_avg.toFixed(1)}★`
                        : "Directo"}
                  </span>
                  <span className="text-[11px] font-semibold text-white/90 mt-1 block">
                    {isZooAquariumCategory
                      ? "Destacados Clave"
                      : isCreatorCategory
                        ? "Marcas & Hoteles"
                        : "Calificación Oficial"}
                  </span>
                </div>

                <div className="bg-white/15 backdrop-blur-md rounded-2xl p-4 text-left border border-white/15">
                  <span
                    className="text-2xl sm:text-3xl font-bold !text-white block"
                    style={{ fontFamily: "'Playfair Display', serif" }}
                  >
                    0%
                  </span>
                  <span className="text-[11px] font-semibold text-white/90 mt-1 block">
                    {isZooAquariumCategory
                      ? "Comisiones • Consulta Directa"
                      : isCreatorCategory
                        ? "Intermediarios • Trato Directo"
                        : "Comisiones OTA • Trato Directo"}
                  </span>
                </div>

                <div className="bg-white/15 backdrop-blur-md rounded-2xl p-4 text-left border border-white/15">
                  <span
                    className="text-xl sm:text-2xl font-bold !text-white block truncate"
                    style={{ fontFamily: "'Playfair Display', serif" }}
                  >
                    {isZooAquariumCategory && zooMeta
                      ? THEME_PARK_ZOO_SUBTIPO_LABELS[zooMeta.subtipo]
                      : isCreatorCategory
                        ? "4K Drone"
                        : realTags.hasStarlink
                          ? "Starlink"
                          : realTags.hasPowerPlant
                            ? "Planta 24/7"
                            : realTags.hasWater247
                              ? "Agua 24/7"
                              : "Directo"}
                  </span>
                  <span className="text-[11px] font-semibold text-white/90 mt-1 block truncate">
                    {isZooAquariumCategory
                      ? "Tipo de Recinto"
                      : isCreatorCategory
                        ? "Producción Audiovisual"
                        : realTags.hasStarlink
                          ? "Wi-Fi Satelital Activo"
                          : realTags.hasPowerPlant
                            ? "Respaldo Eléctrico Activo"
                            : realTags.hasWater247
                              ? "Suministro Continuo"
                              : realTags.displayPills[0] || "Atención con el Anfitrión"}
                  </span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-white/20 flex items-center gap-2 text-xs font-bold text-white/95">
                <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                <span>
                  {isZooAquariumCategory
                    ? "Información verificada y hospedajes cercanos con trato directo"
                    : isCreatorCategory
                      ? "Agenda fechas en línea o contacta directo por WhatsApp"
                      : "Atención directa por WhatsApp con el propietario"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Distinción Oficial: Certificado de Excelencia 2027 (si el establecimiento fue galardonado en /admin/certificado-excelencia) ── */}
      {excellenceAward && (
        <div className="max-w-7xl mx-auto px-6 relative z-20 mb-10">
          <ExcellenceSealBadge award={excellenceAward} variant="detail-showcase" />
        </div>
      )}

      {/* ── Showcase de Galería Fotográfica Modernizada (50% Visor Completo Izquierda / 50% Mosaico de Miniaturas Derecha) ── */}
      <div className="max-w-7xl mx-auto px-6 relative z-20 mb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Lado Izquierdo (50% ancho): Fotografía Principal Completa sin recortes (object-contain) */}
          <div className="lg:col-span-6">
            <div className="relative rounded-3xl overflow-hidden bg-slate-100 h-[320px] sm:h-[380px] md:h-[420px] shadow-lg group border border-slate-200/80 flex items-center justify-center">
              {establishment.images.length > 0 && establishment.images[currentImageIndex] ? (
                <>
                  {/* Fondo ambiental desenfocado de la misma foto para estética de lujo sin bordes vacíos */}
                  <img
                    src={establishment.images[currentImageIndex]}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-35 pointer-events-none"
                  />
                  {/* Fotografía completa sin recortar (object-contain) */}
                  <img
                    src={establishment.images[currentImageIndex]}
                    alt={establishment.name}
                    onClick={() =>
                      setActiveLightbox({
                        url: establishment.images[currentImageIndex],
                        title: `${establishment.name} — Foto ${currentImageIndex + 1}`,
                        category: "Galería Oficial",
                      })
                    }
                    className="relative z-10 w-full h-full object-contain p-2 sm:p-3 cursor-zoom-in transition-transform duration-500"
                  />
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100">
                  <MapPin className="w-16 h-16 text-slate-400 mb-2" />
                  <p className="text-slate-600 text-sm font-bold">{establishment.name}</p>
                </div>
              )}

              {/* Contador de foto activa arriba a la izquierda */}
              {establishment.images.length > 0 && (
                <div className="absolute top-4 left-4 z-20 px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-md border border-slate-200/80 text-slate-800 text-[11px] font-extrabold shadow-sm">
                  Foto {currentImageIndex + 1} de {establishment.images.length}
                </div>
              )}

              {/* Flechas de navegación sobre el visor izquierdo */}
              {establishment.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={prevImage}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-white/90 hover:bg-white text-slate-900 backdrop-blur-md rounded-full flex items-center justify-center shadow-md transition-all hover:scale-105 cursor-pointer"
                    title="Fotografía anterior"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={nextImage}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-white/90 hover:bg-white text-slate-900 backdrop-blur-md rounded-full flex items-center justify-center shadow-md transition-all hover:scale-105 cursor-pointer"
                    title="Siguiente fotografía"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              {/* Botones de Favorito y Pantalla Completa arriba a la derecha */}
              <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
                {establishment.images.length > 0 && establishment.images[currentImageIndex] && (
                  <button
                    type="button"
                    onClick={() =>
                      setActiveLightbox({
                        url: establishment.images[currentImageIndex],
                        title: `${establishment.name} — Foto ${currentImageIndex + 1}`,
                        category: "Galería Oficial",
                      })
                    }
                    className="w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-800 flex items-center justify-center backdrop-blur-md shadow-md transition-colors cursor-pointer"
                    title="Ampliar fotografía a pantalla completa"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsFavorite(!isFavorite)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center backdrop-blur-md shadow-md transition-colors cursor-pointer ${isFavorite ? "bg-[#FF0096] text-white" : "bg-white/90 hover:bg-white text-slate-800"
                    }`}
                  title="Guardar en favoritos"
                >
                  <Heart className={`w-5 h-5 ${isFavorite ? "fill-current" : ""}`} />
                </button>
              </div>
            </div>
          </div>

          {/* Lado Derecho (50% ancho): Cuadrícula Estándar Limpia de 8 Fotos Curadas (4x2 aspect-[4/3]) */}
          <div className="lg:col-span-6">
            {(() => {
              const STANDARD_GALLERY_LIMIT = 8;
              const totalPhotos = establishment.images.length;
              const visibleThumbnails = showAllMainThumbnails
                ? establishment.images
                : establishment.images.slice(0, STANDARD_GALLERY_LIMIT);
              const hiddenPhotosCount = Math.max(0, totalPhotos - STANDARD_GALLERY_LIMIT);

              return (
                <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-sm h-full flex flex-col justify-between space-y-4">
                  <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-3 text-left">
                      <div className="w-9 h-9 rounded-xl bg-[#00C8D4] flex items-center justify-center text-white shrink-0 shadow-xs">
                        <Camera className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <h3 className="text-base sm:text-lg font-serif font-bold text-slate-900 leading-tight">
                          Galería Fotográfica Oficial
                        </h3>
                        <p className="text-[11px] text-slate-500 font-medium">
                          Selección curada de hasta {Math.min(totalPhotos, STANDARD_GALLERY_LIMIT)} fotografías principales
                        </p>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#00C8D4]/10 text-[#00C8D4] border border-[#00C8D4]/20 text-[10px] font-black uppercase tracking-wider shrink-0">
                      {Math.min(totalPhotos, STANDARD_GALLERY_LIMIT)} / {totalPhotos} {totalPhotos === 1 ? "Foto" : "Fotos"}
                    </span>
                  </div>

                  {/* Cuadrícula limpia y espaciada: 4 columnas x 2 filas (8 fotos estándar) con aspect-[4/3] y gap-3 */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {visibleThumbnails.map((img, i) => {
                      const isSelected = i === currentImageIndex;
                      const isLastCuratedSlotWithMore =
                        !showAllMainThumbnails &&
                        i === STANDARD_GALLERY_LIMIT - 1 &&
                        hiddenPhotosCount > 0;

                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            setCurrentImageIndex(i);
                            if (isLastCuratedSlotWithMore) {
                              setActiveLightbox({
                                url: img,
                                title: `${establishment.name} — Foto ${i + 1} de ${totalPhotos}`,
                                category: "Galería Oficial Completa",
                                index: i
                              });
                            }
                          }}
                          className={`relative aspect-[4/3] rounded-2xl overflow-hidden border-2 cursor-pointer transition-all group ${isSelected
                              ? "border-[#FF0096] ring-2 ring-[#FF0096]/25 scale-[0.99] shadow-md"
                              : "border-slate-200/80 opacity-90 hover:opacity-100 hover:border-[#00C8D4]"
                            }`}
                        >
                          <img
                            src={img}
                            alt={`${establishment.name} miniatura ${i + 1}`}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />

                          {isLastCuratedSlotWithMore ? (
                            <div className="absolute inset-0 bg-[#0e011f]/75 backdrop-blur-[2px] flex flex-col items-center justify-center text-white p-1 transition-colors group-hover:bg-[#0e011f]/85">
                              <span className="text-sm sm:text-base font-black text-[#00C8D4]">
                                +{hiddenPhotosCount + 1}
                              </span>
                              <span className="text-[9px] font-extrabold uppercase tracking-wider text-white">
                                Ver todas
                              </span>
                            </div>
                          ) : (
                            <span
                              className={`absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md text-[9px] font-black ${isSelected ? "bg-[#FF0096] text-white" : "bg-slate-900/70 text-white"
                                }`}
                            >
                              {i + 1}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Pie de galería con controles limpios para ver en Lightbox o desplegar resto */}
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-500 font-semibold">
                        Foto activa: <strong className="text-slate-800">#{currentImageIndex + 1}</strong> de {totalPhotos}
                      </span>
                      {hiddenPhotosCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowAllMainThumbnails((prev) => !prev)}
                          className="text-[11px] font-black text-[#FF0096] hover:underline cursor-pointer ml-1"
                        >
                          {showAllMainThumbnails
                            ? "Mostrar 8 fotos estándar"
                            : `Ver las ${totalPhotos} miniaturas`}
                        </button>
                      )}
                    </div>

                    {establishment.images.length > 0 && establishment.images[currentImageIndex] && (
                      <button
                        type="button"
                        onClick={() =>
                          setActiveLightbox({
                            url: establishment.images[currentImageIndex],
                            title: `${establishment.name} — Foto ${currentImageIndex + 1}`,
                            category: "Galería Oficial",
                            index: currentImageIndex
                          })
                        }
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-[#00C8D4] text-slate-800 hover:text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>Abrir Galería en Pantalla Completa</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      {/* ── 2. SECCIÓN ESPECIALIZADA PARA ZOOLÓGICOS Y ACUARIOS (FAUNA, ESTADO OPERATIVO, CROSS-SELLING Y REPORTAJES) ── */}
      {isZooAquariumCategory ? (
        <section className="max-w-7xl mx-auto px-6 mb-12">
          <ZooAquariumPublicSection
            establishment={{
              id: establishment.id,
              slug: establishment.slug,
              name: establishment.name,
              destination_name: establishment.destination_name,
              city: establishment.city,
              state: establishment.state,
              hours: establishment.hours,
              category_metadata: establishment.category_metadata,
            }}
          />
        </section>
      ) : (
        <>
          {/* ── 2. SECCIÓN: PROPUESTA DE VALOR / PILARES (ESTILO LIGHT TARJETAS LIMPIAS) ── */}
          <section className="max-w-7xl mx-auto px-6 mb-12">
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 md:p-10 shadow-sm space-y-8">
              <div className="text-center max-w-3xl mx-auto">
                <span className="text-[10px] tracking-[0.25em] font-extrabold text-[#00C8D4] uppercase block mb-2">
                  {isCreatorCategory ? "COBERTURA MULTIMEDIA & EXPEDICIONES DE ALTO IMPACTO" : "CONCEBIDO PARA SU DESCANSO Y CONFORT"}
                </span>
                <h2 className="text-2xl md:text-3xl font-black font-serif text-slate-900">
                  {isCreatorCategory ? "Servicios Audiovisuales, Expediciones y Alianzas de Marca" : isGastronomyCategory ? "Más que una Gastronomía, una Experiencia Memorable" : "Beneficios de Reservar en Nuestro Establecimiento"}
                </h2>
                <p className="text-xs md:text-sm text-slate-500 mt-2 leading-relaxed">
                  {establishment.description || "Un refugio pensado para quienes valoran la privacidad, el confort impecable y el trato personalizado. Cada espacio ha sido acondicionado para garantizar recuerdos inolvidables."}
                </p>
              </div>

              {/* Grid de 4 pilares con iconos unicolor en cajas sólidas de color */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-2xs hover:shadow-md transition-shadow text-left space-y-3">
                  <div className="w-11 h-11 rounded-xl bg-[#00C8D4] flex items-center justify-center text-white shrink-0 shadow-xs">
                    <MapPin className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {isCreatorCategory ? "Rutas & Destinos VIP" : "Ubicación Privilegiada"}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      {isCreatorCategory ? "Cobertura en los destinos turísticos más emblemáticos y exclusivos de Venezuela." : "Acceso inmediato a los atractivos turísticos y costeros más deseados."}
                    </p>
                  </div>
                </div>

                <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-2xs hover:shadow-md transition-shadow text-left space-y-3">
                  <div className="w-11 h-11 rounded-xl bg-[#FF0096] flex items-center justify-center text-white shrink-0 shadow-xs">
                    <ShieldCheck className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {isCreatorCategory ? "Reseñas & Posicionamiento" : "Seguridad & Privacidad"}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      {isCreatorCategory ? "Storytelling auténtico para posicionar hoteles, posadas y experiencias turísticas." : "Instalaciones verificadas, atención dedicada y tranquilidad garantizada."}
                    </p>
                  </div>
                </div>

                <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-2xs hover:shadow-md transition-shadow text-left space-y-3">
                  <div className="w-11 h-11 rounded-xl bg-[#9B00CC] flex items-center justify-center text-white shrink-0 shadow-xs">
                    {isCreatorCategory ? <Video className="w-5 h-5 text-white" /> : isGastronomyCategory ? <Wine className="w-5 h-5 text-white" /> : <Coffee className="w-5 h-5 text-white" />}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {isCreatorCategory ? "Producción 4K & Reels" : isGastronomyCategory ? "Gastronomía Exclusiva" : "Áreas Recreativas"}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      {isCreatorCategory ? "Fotografía aérea con Drone, micro-documentales y piezas virales de alta conversión." : isGastronomyCategory ? "Chef ejecutivo y maridajes seleccionados de alta gama." : "Piscina, solárium y zonas diseñadas para el esparcimiento."}
                    </p>
                  </div>
                </div>

                <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-2xs hover:shadow-md transition-shadow text-left space-y-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500 flex items-center justify-center text-white shrink-0 shadow-xs">
                    {isCreatorCategory ? <Calendar className="w-5 h-5 text-white" /> : <Zap className="w-5 h-5 text-white" />}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {isCreatorCategory ? "Agenda & Reserva Online" : "Wi-Fi & Respaldo"}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      {isCreatorCategory ? "Selecciona fechas libres en el calendario público para reservar servicios o campañas." : "Conectividad de alta velocidad y respaldo operativo continuo."}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ── 2B. BLOQUE DE CONTRASTE OSCURO (#0e011f a #1a0533): "¿CÓMO FUNCIONA TU RESERVA DIRECTA?" (IGUAL AL SEGUNDO PRINT) ── */}
          <section className="max-w-7xl mx-auto px-6 mb-12">
            <div
              className="rounded-3xl p-8 md:p-12 text-white shadow-xl text-center space-y-8"
              style={{ background: "linear-gradient(135deg, #0e011f 0%, #1a0533 100%)" }}
            >
              <div className="max-w-2xl mx-auto space-y-2">
                <h2
                  className="text-2xl md:text-3xl font-bold !text-white"
                  style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700 }}
                >
                  {isCreatorCategory ? "¿Cómo Agendar un Servicio o Cobertura?" : "¿Cómo Funciona tu Reserva Directa?"}
                </h2>
                <p className="text-xs sm:text-sm text-white/75">
                  {isCreatorCategory
                    ? `Reserva fechas disponibles directamente en la Web App pública de ${establishment.name} sin intermediarios`
                    : `Sin intermediarios ni sobrecargos ocultos: conectamos tu viaje directamente con la recepción de ${establishment.name}`}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-2">
                {(isCreatorCategory
                  ? [
                    {
                      step: "1",
                      title: "Elige el Servicio",
                      desc: "Revisa los paquetes de cobertura 4K, reseña de hospedaje, expedición o campaña de marca."
                    },
                    {
                      step: "2",
                      title: "Selecciona tus Fechas",
                      desc: "Haz clic sobre los días disponibles en verde dentro del Calendario de Disponibilidad."
                    },
                    {
                      step: "3",
                      title: "Envía tu Reserva",
                      desc: "Completa los datos de tu marca, hotel o proyecto para bloquear la solicitud en su agenda."
                    },
                    {
                      step: "4",
                      title: "Confirmación Directa",
                      desc: "El creador recibe y aprueba tu reserva desde su panel, coordinando detalles por WhatsApp."
                    }
                  ]
                  : [
                    {
                      step: "1",
                      title: "Explora la Ficha",
                      desc: "Revisa las habitaciones, áreas sociales, fotos verificadas y servicios incluidos."
                    },
                    {
                      step: "2",
                      title: "Cotiza por WhatsApp",
                      desc: "Haz clic en el botón de WhatsApp directo para consultar fechas y disponibilidad real."
                    },
                    {
                      step: "3",
                      title: "Trato con el Anfitrión",
                      desc: "Coordina tu llegada y método de pago directamente con el propietario del establecimiento."
                    },
                    {
                      step: "4",
                      title: "Disfruta sin Comisiones",
                      desc: "Obtén la mejor tarifa directa garantizada con 0% de recargos por plataforma."
                    }
                  ]
                ).map((item) => (
                  <div key={item.step} className="flex flex-col items-center text-center space-y-2.5 px-2">
                    <div className="w-11 h-11 rounded-full bg-[#00C8D4] text-white font-black text-sm flex items-center justify-center shadow-lg shadow-[#00C8D4]/30">
                      {item.step}
                    </div>
                    <h4 className="text-sm font-bold !text-white">{item.title}</h4>
                    <p className="text-xs text-white/70 leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}

      {/* ── MAIN CONTENT GRID (2 COLUMNAS) ── */}
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">

          {(isCreatorCategory || isGastronomyCategory || (isPreRegVerified && rooms.length > 0)) && (
            <div className="lg:col-span-8 space-y-10">

              {/* ── 3. SECCIÓN: CATÁLOGO DE RUTAS / ÁREAS / HABITACIONES REALES (GATEKEEPER: SOLO SI TIENE PRE-REGISTRO Y UNIDADES REALES) ── */}
              {(isCreatorCategory || isGastronomyCategory || (isPreRegVerified && rooms.length > 0)) && (
                <div id="seccion-catalogo" className="bg-white rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-sm space-y-6 text-left">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-xl font-serif font-black text-slate-900 tracking-tight flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-[#FF0096] flex items-center justify-center text-white shrink-0 shadow-xs">
                          {isCreatorCategory ? <Compass className="w-4 h-4 text-white" /> : isGastronomyCategory ? <ChefHat className="w-4 h-4 text-white" /> : <Bed className="w-4 h-4 text-white" />}
                        </div>
                        {isCreatorCategory ? "Servicios Profesionales & Coberturas Disponibles" : isGastronomyCategory ? "Fichas de Áreas & Espacios Gastronómicos" : "Encuentre su Refugio Perfecto — Habitaciones"}
                      </h2>
                      <p className="text-xs text-slate-400 font-semibold mt-1">
                        {isCreatorCategory
                          ? "Selecciona el servicio que deseas contratar y agenda las fechas disponibles directamente en el calendario."
                          : isGastronomyCategory
                            ? "Conozca los distintos ambientes, aforos y cartas especiales para su reserva de mesa o evento."
                            : "Explore la distribución, equipamiento y tarifas de nuestras unidades de hospedaje."}
                      </p>
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 bg-[#00C8D4]/10 text-[#00C8D4] rounded-full border border-[#00C8D4]/20 shrink-0 self-start sm:self-center">
                      {isCreatorCategory ? "Reserva Online Activa" : isGastronomyCategory ? "4 Espacios Disponibles" : `${rooms.length} Opciones Disponibles`}
                    </span>
                  </div>

                  {/* RENDERIZADO PARA CREADORES DE CONTENIDO / INFLUENCERS */}
                  {isCreatorCategory ? (
                    <div className="space-y-6">
                      {[
                        {
                          id: "cobertura-4k-reels",
                          title: "Cobertura Audiovisual 4K & Reels Virales",
                          description: "Producción integral en locación para hoteles, posadas, restaurantes o marcas turísticas: tomas aéreas en Drone 4K, edición de Reels de alto impacto e historias con llamado a la acción.",
                          category: "Producción 4K & Drone",
                          badge: "Agenda Abierta",
                          image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80",
                          features: ["Tomas Aéreas Drone 4K", "Reels & TikTok Virales", "Fotografía Editorial HDR", "Entrega de Material"]
                        },
                        {
                          id: "visita-resena-hdv",
                          title: "Visita & Reseña Oficial para Hoteles y Posadas",
                          description: "Experiencia vivencial en tu propiedad mostrando habitaciones, gastronomía, atención y atractivos cercanos ante miles de viajeros potenciales.",
                          category: "Hospitalidad & Reseña",
                          badge: "Alta Demanda",
                          image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=80",
                          features: ["Recorrido de Instalaciones", "Storytelling de Experiencia", "Mención Destacada HDV", "Tráfico Directo al Anfitrión"]
                        },
                        {
                          id: "expedicion-ruta",
                          title: "Cobertura de Expedición, Tour o Ruta Turística",
                          description: "Documentación audiovisual de rutas 4x4, paseos náuticos en cayos, campamentos y excursiones guiadas con contenido inmersivo en primera persona.",
                          category: "Expedición & Aventura",
                          badge: "Disponible en Calendario",
                          image: "https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=1000&q=80",
                          features: ["Cobertura en Ruta", "Contenido de Aventura", "Guía para Viajeros", "Difusión Multicanal"]
                        },
                        {
                          id: "campana-embajadora",
                          title: "Campaña Publicitaria / Embajador(a) de Marca",
                          description: "Alianza comercial para lanzamientos de temporada, eventos especiales o presencia de marca con sesiones fotográficas y cápsulas promocionales.",
                          category: "Alianza Comercial",
                          badge: "Personalizable",
                          image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1000&q=80",
                          features: ["Imagen Comercial", "Set de Historias & Reels", "Exclusividad por Categoría", "Reporte de Alcance"]
                        }
                      ].map((item) => (
                        <div key={item.id} className="bg-slate-50/80 border border-slate-200/80 rounded-3xl p-5 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 hover:border-slate-300 transition-all">
                          <div className="lg:col-span-5 relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-200 group">
                            <img src={item.image} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                            <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#0e011f]/90 text-white text-[9px] font-black uppercase rounded-lg backdrop-blur">
                              {item.category}
                            </span>
                          </div>

                          <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
                            <div>
                              <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
                                <h3 className="text-lg font-serif font-black text-slate-900 leading-tight">{item.title}</h3>
                                <span className="text-[10px] font-black uppercase tracking-wider text-[#00C8D4] bg-[#00C8D4]/10 border border-[#00C8D4]/25 px-2.5 py-1 rounded-full">
                                  {item.badge}
                                </span>
                              </div>

                              <p className="text-xs text-slate-500 leading-relaxed mb-4">{item.description}</p>

                              <div className="flex flex-wrap gap-2 mb-3">
                                {item.features.map((feat) => (
                                  <span key={feat} className="inline-flex items-center gap-1 px-2.5 py-1 bg-white text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#00C8D4]" />
                                    {feat}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                              <button
                                type="button"
                                onClick={() => {
                                  setPreselectedCreatorService(item.id);
                                  const calEl = document.getElementById("calendario-reservas-publico");
                                  calEl?.scrollIntoView({ behavior: "smooth" });
                                }}
                                className="px-5 py-3 bg-[#00C8D4] hover:bg-[#00b2bd] text-white text-xs font-extrabold rounded-xl shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2"
                              >
                                <Calendar className="w-4 h-4 text-white" />
                                <span>Reservar Fechas en Calendario</span>
                              </button>

                              <TrackedWhatsAppButton
                                whatsappNumber={establishment.whatsapp || establishment.phone}
                                establishmentId={establishment.id}
                                establishmentName={establishment.name}
                                establishmentSlug={establishment.slug}
                                buttonLocation="whatsapp_establecimiento_detalle_central"
                                customMessage={`Hola ${establishment.name}! Quisiera consultar sobre el servicio: "${item.title}".`}
                              >
                                Consultar por WhatsApp
                              </TrackedWhatsAppButton>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : isGastronomyCategory ? (
                    <div className="space-y-6">
                      {[
                        {
                          id: "salon-principal",
                          title: "Salón Principal Climatizado",
                          description: "Elegante salón interior con aire acondicionado central, iluminación cálida y ambiente ideal para cenas románticas y reuniones de negocios.",
                          capacity: "Aforo: 60 comensales",
                          vibe: "Elegante & Ejecutivo",
                          dressCode: "Casual Elegante",
                          image: establishment.primary_image || "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80",
                          features: ["Climatización 22°C", "Música Ambiental", "Servicio Sommelier", "Reservado VIP"]
                        },
                        {
                          id: "terraza-outdoor",
                          title: "Terraza Panorámica Outdoor & Solárium",
                          description: "Espacio al aire libre con vista panorámica, brisa marina constante y DJ Sets durante el atardecer.",
                          capacity: "Aforo: 40 comensales",
                          vibe: "Relajado & Panorámico",
                          dressCode: "Casual de Playa",
                          image: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1000&q=80",
                          features: ["Vista Al Mar", "Coctelería de Autor", "Zona de Fume", "Parrilla en Vivo"]
                        },
                        {
                          id: "bar-lounge",
                          title: "Bar & Lounge VIP de Licores Premium",
                          description: "Barra exclusiva especializada en catas de ron venezolano, whiskies importados y mixología de autor.",
                          capacity: "Aforo: 30 personas",
                          vibe: "Noche & Mixología",
                          dressCode: "Chic Nocturno",
                          image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1000&q=80",
                          features: ["Carta de Rones", "Música Lounge", "Barman Certificado", "Tapas Gourmet"]
                        },
                        {
                          id: "cava-privada",
                          title: "Cava & Salón Privado de Eventos",
                          description: "Reservado exclusivo para celebraciones corporativas o privadas de hasta 20 personas con atención personalizada.",
                          capacity: "Aforo: 20 personas",
                          vibe: "Privado & Exclusivo",
                          dressCode: "Formal",
                          image: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1000&q=80",
                          features: ["Pantalla Presentaciones", "Atención Personalizada", "Menú a la Carta", "Acústica Privada"]
                        }
                      ].map((area) => (
                        <div key={area.id} className="bg-slate-50/80 border border-slate-200/80 rounded-3xl p-5 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 hover:border-slate-300 transition-all">
                          <div className="lg:col-span-5 relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-200 group">
                            <img src={area.image} alt={area.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                            <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#0e011f]/90 text-white text-[9px] font-black uppercase rounded-lg backdrop-blur">
                              {area.vibe}
                            </span>
                          </div>

                          <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
                            <div>
                              <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
                                <h3 className="text-lg font-serif font-black text-slate-900 leading-tight">{area.title}</h3>
                                <span className="text-xs font-bold text-[#FF0096] bg-[#FF0096]/10 px-2.5 py-1 rounded-lg">{area.capacity}</span>
                              </div>

                              <p className="text-xs text-slate-500 leading-relaxed mb-4">{area.description}</p>

                              <div className="flex flex-wrap gap-2 mb-3">
                                {area.features.map((feat) => (
                                  <span key={feat} className="inline-flex items-center gap-1 px-2.5 py-1 bg-white text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#00C8D4]" />
                                    {feat}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                              <button
                                type="button"
                                onClick={() => setActiveDetailModal({
                                  type: "area",
                                  title: area.title,
                                  description: area.description,
                                  image: area.image,
                                  gallery: [area.image, establishment.primary_image],
                                  specs: [
                                    { label: "Capacidad", value: area.capacity },
                                    { label: "Ambiente", value: area.vibe },
                                    { label: "Código de Vestimenta", value: area.dressCode }
                                  ],
                                  amenities: area.features,
                                  whatsappCustomMsg: `Hola! Me gustaría solicitar reserva de mesa para el área: "${area.title}" en ${establishment.name}.`
                                })}
                                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-all cursor-pointer w-full sm:w-auto"
                              >
                                Ver Ficha Técnica de Área
                              </button>

                              <TrackedWhatsAppButton
                                whatsappNumber={establishment.whatsapp || establishment.phone}
                                establishmentId={establishment.id}
                                establishmentName={establishment.name}
                                establishmentSlug={establishment.slug}
                                buttonLocation="whatsapp_establecimiento_detalle_central"
                                customMessage={`Hola! Me gustaría solicitar reserva de mesa para el área: "${area.title}" en ${establishment.name}.`}
                              >
                                Reservar en esta Área
                              </TrackedWhatsAppButton>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    /* RENDERIZADO PARA HOTELES: FICHA TÉCNICA DE HABITACIONES */
                    <div className="space-y-8">
                      {rooms.length === 0 ? (
                        <div className="bg-slate-50 border border-slate-200/80 rounded-3xl p-8 text-center space-y-4">
                          <div className="w-14 h-14 bg-[#00C8D4] rounded-2xl flex items-center justify-center mx-auto text-white shadow-sm">
                            <Bed className="w-7 h-7 text-white" />
                          </div>
                          <h3 className="text-lg font-serif font-black text-slate-800">Habitaciones & Tarifas Bajo Consulta Directa</h3>
                          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed font-medium">
                            Este establecimiento gestiona la asignación de sus unidades y tarifas de temporada directamente a través de su recepción sin intermediarios ni comisiones adicionales.
                          </p>
                          <div className="pt-2 flex justify-center max-w-xs mx-auto">
                            <TrackedWhatsAppButton
                              whatsappNumber={establishment.whatsapp || establishment.phone}
                              establishmentId={establishment.id}
                              establishmentName={establishment.name}
                              establishmentSlug={establishment.slug}
                              buttonLocation="whatsapp_establecimiento_detalle_central"
                              customMessage={`Hola! Quisiera consultar la disponibilidad y tarifas de habitación en ${establishment.name}.`}
                            >
                              Consultar Disponibilidad por WhatsApp
                            </TrackedWhatsAppButton>
                          </div>
                        </div>
                      ) : (
                        rooms.map((room) => {
                          const photos = roomPhotos[room.id] || [];
                          const activeImgIdx = selectedRoomImageIndex[room.id] || 0;
                          const mainPhoto = photos[activeImgIdx] || photos[0] || establishment.primary_image;

                          return (
                            <div key={room.id} className="bg-slate-50/70 border border-slate-200/80 rounded-3xl p-5 md:p-6 transition-all hover:border-slate-300 shadow-2xs grid grid-cols-1 lg:grid-cols-12 gap-6">

                              <div className="lg:col-span-5 space-y-3">
                                <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-200 group shadow-xs">
                                  <img
                                    src={mainPhoto}
                                    alt={room.name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                  />

                                  <button
                                    type="button"
                                    onClick={() => setActiveLightbox({ url: mainPhoto, title: room.name, category: "Habitación" })}
                                    className="absolute bottom-3 right-3 p-2 bg-black/60 hover:bg-black/80 backdrop-blur-md rounded-xl text-white transition-colors cursor-pointer shadow-md"
                                    title="Ampliar fotografía"
                                  >
                                    <Maximize2 className="w-4 h-4" />
                                  </button>

                                  <div className="absolute top-3 left-3 px-2.5 py-1 bg-slate-900/80 backdrop-blur-md text-white text-[9px] font-black uppercase rounded-lg shadow-xs">
                                    {room.room_number ? `Código: ${room.room_number}` : `Unidad #${room.id}`}
                                  </div>
                                </div>

                                {photos.length > 1 && (
                                  <div className="grid grid-cols-4 gap-2 pt-1">
                                    {photos.slice(0, 8).map((ph: string, pIdx: number) => (
                                      <button
                                        key={pIdx}
                                        type="button"
                                        onClick={() => setSelectedRoomImageIndex(prev => ({ ...prev, [room.id]: pIdx }))}
                                        className={`aspect-[4/3] rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${pIdx === activeImgIdx
                                            ? "border-[#FF0096] ring-1 ring-[#FF0096]/30 shadow-xs"
                                            : "border-slate-200/80 opacity-75 hover:opacity-100 hover:border-[#00C8D4]"
                                          }`}
                                      >
                                        <img src={ph} alt="" loading="lazy" className="w-full h-full object-cover" />
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
                                <div className="space-y-3">
                                  <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
                                    <h3 className="text-lg font-black text-slate-800 leading-tight font-serif">
                                      {room.name}
                                    </h3>
                                    {isOfficialPriceEnabled(establishment) && Number(room.price_per_night) > 0 && Number(room.price_per_night) !== 100 ? (
                                      <div className="text-right">
                                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Tarifa por Noche</span>
                                        <span className="text-xl font-black text-[#FF0096]">
                                          ${room.price_per_night} <span className="text-xs font-bold text-slate-500">USD</span>
                                        </span>
                                      </div>
                                    ) : (
                                      <div className="text-right">
                                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Modalidad Directa</span>
                                        <span className="text-xs font-black text-[#00C8D4] bg-[#00C8D4]/10 border border-[#00C8D4]/25 px-2.5 py-1 rounded-lg inline-block mt-0.5">
                                          Tarifa directa a consultar
                                        </span>
                                      </div>
                                    )}
                                  </div>

                                  <p className="text-xs text-slate-500 leading-relaxed mb-4">
                                    {room.description || "Habitación confortable equipada con todas las comodidades para una estancia placentera."}
                                  </p>

                                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 font-bold mb-4">
                                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-xl shadow-2xs">
                                      <Users className="w-4 h-4 text-[#00C8D4]" />
                                      <span>Capacidad: {room.capacity || 2} personas</span>
                                    </div>
                                    {room.quantity && (
                                      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-xl shadow-2xs">
                                        <Bed className="w-4 h-4 text-[#FF0096]" />
                                        <span>{room.quantity} unidades disponibles</span>
                                      </div>
                                    )}
                                  </div>

                                  {room.amenities && (
                                    <div className="space-y-1.5">
                                      <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider block">Equipamiento Incluido</span>
                                      <div className="flex flex-wrap gap-1.5">
                                        {room.amenities.split(",").map((am: string) => {
                                          const t = am.trim();
                                          if (!t) return null;
                                          return (
                                            <span key={t} className="inline-flex items-center gap-1 px-2.5 py-1 bg-white text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold shadow-2xs">
                                              <span className="w-1.5 h-1.5 rounded-full bg-[#00C8D4] shrink-0" />
                                              {getRoomAmenityText(t)}
                                            </span>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  )}
                                </div>

                                <div className="pt-4 border-t border-slate-200/70 flex flex-col sm:flex-row items-center justify-between gap-2.5 flex-wrap">
                                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                                    <button
                                      type="button"
                                      onClick={() => setActiveDetailModal({
                                        type: "room",
                                        title: room.name,
                                        description: room.description,
                                        image: mainPhoto,
                                        gallery: photos,
                                        price: isOfficialPriceEnabled(establishment) && Number(room.price_per_night) > 0 && Number(room.price_per_night) !== 100 ? room.price_per_night : undefined,
                                        specs: [
                                          ...(room.capacity ? [{ label: "Capacidad", value: `${room.capacity} Personas` }] : []),
                                          ...(Number(room.size_m2) > 0 ? [{ label: "Superficie", value: `${room.size_m2} m²` }] : []),
                                          ...(room.beds_summary ? [{ label: "Distribución de Camas", value: String(room.beds_summary) }] : []),
                                          ...(room.room_number ? [{ label: "Código / Unidad", value: String(room.room_number) }] : [])
                                        ],
                                        amenities: room.amenities
                                          ? String(room.amenities)
                                            .split(",")
                                            .map((a: string) => a.trim())
                                            .filter(Boolean)
                                            .map((a: string) => getRoomAmenityText(a))
                                          : [],
                                        whatsappCustomMsg: `Hola! Estoy consultando la disponibilidad para la unidad: "${room.name}" en ${establishment.name}.`
                                      })}
                                      className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-all cursor-pointer w-full sm:w-auto"
                                    >
                                      Ver Ficha Técnica Completa
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setPreselectedRoomIdForOrder(room.id);
                                        const targetEl = document.getElementById("reserva-directa-whatsapp");
                                        targetEl?.scrollIntoView({ behavior: "smooth", block: "start" });
                                      }}
                                      className="px-4 py-2.5 bg-[#00C8D4] hover:bg-[#00b2bd] text-white text-xs font-extrabold rounded-xl transition-all cursor-pointer w-full sm:w-auto shadow-xs flex items-center justify-center gap-1.5"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                                      <span>Seleccionar para Reserva Directa</span>
                                    </button>
                                  </div>

                                  <TrackedWhatsAppButton
                                    whatsappNumber={establishment.whatsapp || establishment.phone}
                                    establishmentId={establishment.id}
                                    establishmentName={establishment.name}
                                    establishmentSlug={establishment.slug}
                                    buttonLocation="whatsapp_establecimiento_detalle_central"
                                    customMessage={`Hola! Estoy viendo la ficha de ${establishment.name} en Hoteles de Venezuela y me gustaría consultar precio y disponibilidad para la unidad: "${room.name}".`}
                                  >
                                    Consultar precio por WhatsApp
                                  </TrackedWhatsAppButton>
                                </div>
                              </div>

                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ── 4. SECCIÓN: GALERÍAS DE ÁREAS E INSTALACIONES ── */}
              {(() => {
                const categoriesPresent = Object.keys(areaPhotos).filter(catKey => areaPhotos[catKey] && areaPhotos[catKey].length > 0);

                const allCategorizedPhotos: { url: string; category: string }[] = [];
                categoriesPresent.forEach(catKey => {
                  areaPhotos[catKey].forEach(url => {
                    allCategorizedPhotos.push({ url, category: catKey });
                  });
                });

                if (allCategorizedPhotos.length === 0 || isCreatorCategory) return null;

                const allDisplayPhotos = selectedGalleryCategory === "todas"
                  ? allCategorizedPhotos
                  : (areaPhotos[selectedGalleryCategory] || []).map(url => ({ url, category: selectedGalleryCategory }));

                const AREA_GALLERY_LIMIT = 8;
                const displayPhotos = showAllAreaPhotos
                  ? allDisplayPhotos
                  : allDisplayPhotos.slice(0, AREA_GALLERY_LIMIT);
                const hiddenAreaPhotosCount = Math.max(0, allDisplayPhotos.length - AREA_GALLERY_LIMIT);

                return (
                  <div className="bg-white rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-sm space-y-6 text-left">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                      <div>
                        <h2 className="text-xl font-serif font-black text-slate-900 tracking-tight flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-[#00C8D4] flex items-center justify-center text-white shrink-0 shadow-xs">
                            <Camera className="w-4 h-4 text-white" />
                          </div>
                          Instalaciones y Galerías de Áreas
                        </h2>
                        <p className="text-xs text-slate-400 font-semibold mt-1">
                          Recorre visualmente las distintas instalaciones, áreas de esparcimiento y espacios comunes.
                        </p>
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 bg-purple-50 text-[#9B00CC] rounded-full border border-purple-200 shrink-0 self-start sm:self-center">
                        {displayPhotos.length} de {allDisplayPhotos.length} {allDisplayPhotos.length === 1 ? "Fotografía" : "Fotografías"}
                      </span>
                    </div>

                    {/* Category Pills Filters */}
                    <div className="flex flex-wrap gap-2 pb-1">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedGalleryCategory("todas");
                          setShowAllAreaPhotos(false);
                        }}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 cursor-pointer border ${selectedGalleryCategory === "todas"
                          ? "bg-[#0e011f] text-white border-[#0e011f] shadow-xs"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                          }`}
                      >
                        <Layers className="w-3.5 h-3.5 text-[#00C8D4]" />
                        <span>Todas las Áreas</span>
                        <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-black ${selectedGalleryCategory === "todas" ? "bg-[#FF0096] text-white" : "bg-slate-200 text-slate-700"}`}>
                          {allCategorizedPhotos.length}
                        </span>
                      </button>

                      {categoriesPresent.map(catKey => {
                        const catInfo = AREA_CATEGORY_INFO[catKey] || { label: catKey.toUpperCase(), icon: "" };
                        const count = areaPhotos[catKey]?.length || 0;
                        const isSel = selectedGalleryCategory === catKey;

                        return (
                          <button
                            key={catKey}
                            type="button"
                            onClick={() => {
                              setSelectedGalleryCategory(catKey);
                              setShowAllAreaPhotos(false);
                            }}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 cursor-pointer border ${isSel
                              ? "bg-[#0e011f] text-white border-[#0e011f] shadow-xs"
                              : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                              }`}
                          >
                            <span>{catInfo.label}</span>
                            <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-black ${isSel ? "bg-[#FF0096] text-white" : "bg-slate-200 text-slate-700"}`}>
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Photos Grid: 4 columnas proporcionadas con aspect-[4/3] y gap-3 (Máximo 8 por defecto) */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {displayPhotos.map((item, idx) => {
                        const catInfo = AREA_CATEGORY_INFO[item.category] || { label: item.category.toUpperCase(), icon: "" };

                        return (
                          <div
                            key={idx}
                            onClick={() => setActiveLightbox({ url: item.url, title: `${establishment.name} — ${catInfo.label}`, category: catInfo.label })}
                            className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 group shadow-xs cursor-pointer border border-slate-200/70"
                          >
                            <img
                              src={item.url}
                              alt={catInfo.label}
                              loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-3">
                              <span className="self-end p-1.5 bg-black/60 backdrop-blur-md rounded-lg text-white">
                                <Maximize2 className="w-3.5 h-3.5" />
                              </span>
                              <span className="text-[10px] font-black text-white uppercase tracking-wider flex items-center gap-1">
                                <span>{catInfo.label}</span>
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {hiddenAreaPhotosCount > 0 && (
                      <div className="pt-2 flex justify-center">
                        <button
                          type="button"
                          onClick={() => setShowAllAreaPhotos((prev) => !prev)}
                          className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-[#0e011f] text-slate-800 hover:text-white text-xs font-extrabold transition-colors cursor-pointer"
                        >
                          {showAllAreaPhotos
                            ? "Mostrar selección estándar (8 fotos)"
                            : `Ver+${hiddenAreaPhotosCount} fotografías adicionales de áreas`}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Availability Calendar (Para Influencers o establecimientos con reservas online habilitadas) */}
              {(establishment.has_reservations_enabled || isCreatorCategory) && (
                <AvailabilityCalendar
                  establishmentId={establishment.id}
                  establishmentName={establishment.name}
                  isCreatorCategory={Boolean(isCreatorCategory)}
                  whatsapp={establishment.whatsapp || establishment.phone}
                  preselectedServiceId={preselectedCreatorService}
                />
              )}

            </div>
          )}

          {/* ── STICKY SIDEBAR: CONTACTO & RESERVAS ── */}
          <div className={(isCreatorCategory || isGastronomyCategory || (isPreRegVerified && rooms.length > 0)) ? "lg:col-span-4 space-y-6" : "lg:col-span-12 space-y-6"}>

            {isCreatorCategory ? (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-md space-y-4 text-left">
                <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                  <div className="w-10 h-10 rounded-xl bg-[#00C8D4] flex items-center justify-center text-white shrink-0 shadow-xs">
                    <Calendar className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#00C8D4] block">
                      AGENDA PÚBLICA EN LÍNEA
                    </span>
                    <h3 className="text-base font-serif font-bold text-slate-900 leading-tight">
                      Reservar Servicios o Fechas
                    </h3>
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  Consulta los días libres de <strong>{establishment.name}</strong> y agenda directamente tu cobertura audiovisual, visita a hotel/posada o campaña publicitaria.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    const calEl = document.getElementById("calendario-reservas-publico");
                    calEl?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="w-full py-3.5 px-5 bg-[#00C8D4] hover:bg-[#00b2bd] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Calendar className="w-4 h-4 text-white" />
                  <span>Seleccionar Días en el Calendario</span>
                </button>
              </div>
            ) : (
              establishment.has_reservations_enabled && (
                <BookingWidget
                  establishmentId={establishment.id}
                  establishmentName={establishment.name}
                  whatsapp={establishment.whatsapp}
                  categorySlug={establishment.category_slug}
                />
              )
            )}

            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-md sticky top-24 space-y-6 text-left">
              <h3 className="text-md font-black text-slate-900 tracking-tight pb-3 border-b border-slate-100 font-serif">
                Información de Contacto & GPS
              </h3>

              <div className="space-y-4">
                {establishment.address && (
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#FF0096] flex items-center justify-center text-white shrink-0 mt-0.5">
                      <MapPin className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <span className="block text-[9px] uppercase font-bold text-slate-400 tracking-wide">Dirección</span>
                      <p className="text-xs text-slate-700 leading-normal font-medium">{establishment.address}</p>
                    </div>
                  </div>
                )}

                {establishment.phone && (
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#00C8D4] flex items-center justify-center text-white shrink-0 mt-0.5">
                      <Phone className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <span className="block text-[9px] uppercase font-bold text-slate-400 tracking-wide">Teléfono Directo</span>
                      {establishment.id === 2 || establishment.slug === "aparto-posada-del-mar" || String(establishment.phone).replace(/\D/g, "").includes("4815321") ? (
                        <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 font-semibold leading-snug mt-0.5">
                          Contacto por WhatsApp temporalmente en pausa preventiva. Estará activo nuevamente tras la recuperación y verificación de la línea.
                        </p>
                      ) : (
                        <a href={`tel:${establishment.phone}`} className="text-xs text-slate-700 hover:text-[#FF0096] transition-colors font-bold">
                          {establishment.phone}
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {establishment.email && (
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#9B00CC] flex items-center justify-center text-white shrink-0 mt-0.5">
                      <Mail className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <span className="block text-[9px] uppercase font-bold text-slate-400 tracking-wide">Correo Electrónico</span>
                      <a href={`mailto:${establishment.email}`} className="text-xs text-slate-700 hover:text-[#FF0096] transition-colors font-bold break-all">
                        {establishment.email}
                      </a>
                    </div>
                  </div>
                )}

                {establishment.website && (
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#00C8D4] flex items-center justify-center text-white shrink-0 mt-0.5">
                      <Globe className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <span className="block text-[9px] uppercase font-bold text-slate-400 tracking-wide">Sitio Web Oficial</span>
                      <a
                        href={establishment.website.startsWith("http") ? establishment.website : `https://${establishment.website}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-slate-700 hover:text-[#FF0096] transition-colors font-bold break-all"
                      >
                        {establishment.website.replace(/^https?:\/\//, "")}
                      </a>
                    </div>
                  </div>
                )}

                {establishment.hours && (
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white shrink-0 mt-0.5">
                      <Clock className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <span className="block text-[9px] uppercase font-bold text-slate-400 tracking-wide">Horarios de Atención</span>
                      <p className="text-xs text-slate-700 font-medium whitespace-pre-line">{establishment.hours}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Mapa de ubicación en la zona (mismo bloque compartido con /guia/:slug) */}
              <LocationMapBlock
                title={establishment.name}
                latitud={establishment.latitude}
                longitud={establishment.longitude}
                heightClassName={
                  isCreatorCategory || isGastronomyCategory || (isPreRegVerified && rooms.length > 0)
                    ? "h-52 sm:h-56"
                    : "h-64 sm:h-72"
                }
                className="mt-4 pt-4 border-t border-slate-100"
              />

              {/* Action Buttons */}
              <div className="space-y-3 pt-4 border-t border-slate-100 mt-4">
                {(!isZooAquariumCategory || hasDirectContact) && (establishment.whatsapp || establishment.phone) && (
                  <TrackedWhatsAppButton
                    whatsappNumber={establishment.whatsapp || establishment.phone}
                    establishmentId={establishment.id}
                    establishmentName={establishment.name}
                    establishmentSlug={establishment.slug}
                    buttonLocation="whatsapp_establecimiento_detalle_lateral"
                    isPriority={true}
                  >
                    {isZooAquariumCategory ? "Consultar horarios por WhatsApp" : "Consultar precio por WhatsApp"}
                  </TrackedWhatsAppButton>
                )}

                {isZooAquariumCategory && (
                  <button
                    type="button"
                    onClick={() => {
                      document.getElementById("donde-hospedarte-cerca")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="w-full bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white text-xs font-black py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer uppercase tracking-wider shadow-sm"
                  >
                    <Bed className="w-4 h-4 text-white" />
                    <span>Ver Hospedajes Cercanos (0% Comisión)</span>
                  </button>
                )}
              </div>
            </div>

          </div>

        </div>

        {/* ── 7.4. SISTEMA DE RESERVA DIRECTA PRECARGADA POR WHATSAPP (EXCLUSIVAMENTE ESTABLECIMIENTOS DEL PRE-REGISTRO CON HABITACIONES REALES CONFIGURADAS) ── */}
        {!isZooAquariumCategory && !isCreatorCategory && !isGastronomyCategory && isPreRegVerified && rooms.length > 0 && (
          <div className="mt-10">
            <DirectWhatsAppReservationSection
              establishment={{
                id: establishment.id,
                slug: establishment.slug,
                name: establishment.name,
                destination_name: establishment.destination_name,
                city: establishment.city,
                state: establishment.state,
                whatsapp: establishment.whatsapp,
                phone: establishment.phone
              }}
              rawRooms={rooms}
              allowOfficialPrice={isOfficialPriceEnabled(establishment)}
              initialPreselectedRoomId={preselectedRoomIdForOrder}
            />
          </div>
        )}

        {/* ── 7.5. FICHA DE DETALLE DE LA PROPIEDAD V15 (VISTA GENERAL, INFO Y PRECIOS USD/VES, SERVICIOS, NORMAS DE LA CASA, INFORMACIÓN LEGAL DEPURADA SIN CADIVI/COVID, COMENTARIOS Y GUÍA DE LA ZONA) ── */}
        {!isZooAquariumCategory && !isCreatorCategory && !isGastronomyCategory && (
          <EstablishmentV15DetailSections
            establishment={{
              id: establishment.id,
              slug: establishment.slug,
              name: establishment.name,
              description: establishment.description,
              address: establishment.address,
              city: establishment.city,
              state: establishment.state,
              destination_name: establishment.destination_name,
              category_name: establishment.category_name,
              rating_avg: establishment.rating_avg,
              review_count: establishment.review_count,
              whatsapp: establishment.whatsapp,
              phone: establishment.phone,
              latitude: establishment.latitude,
              longitude: establishment.longitude,
              services: establishment.services,
              has_power_plant: establishment.has_power_plant,
              has_water_247: establishment.has_water_247,
              has_starlink: establishment.has_starlink,
              is_pet_friendly: establishment.is_pet_friendly,
              has_hdv_seal: establishment.has_hdv_seal,
              key_service_pills: establishment.key_service_pills,
              badges: establishment.badges,
              features: establishment.features
            }}
            rooms={rooms}
            surroundings={surroundings}
          />
        )}

        {/* ── 8. SECCIÓN DE CIERRE CTA (DIRECTRIZ AGENTS.MD #4: GRADIENTE MAGENTA/PÚRPURA CON BOTÓN BLANCO Y TEXTO MAGENTA) ── */}
        <div
          className="mt-16 rounded-3xl p-8 md:p-12 text-white text-center shadow-2xl relative overflow-hidden"
          style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
        >
          <div className="relative z-10 max-w-3xl mx-auto space-y-5">
            <span className="text-[10px] uppercase tracking-[0.3em] font-black bg-white/20 text-white px-4 py-1.5 rounded-full inline-block">
              {isZooAquariumCategory
                ? "GUÍA DE FAUNA & HOSPEDAJE DIRECTO"
                : isCreatorCategory
                  ? "COBERTURAS & ALIANZAS DIRECTAS"
                  : "RESERVA DIRECTA GARANTIZADA"}
            </span>
            <h2
              className="text-3xl md:text-5xl font-bold !text-white drop-shadow-md"
              style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700 }}
            >
              {isZooAquariumCategory
                ? "¿Planificando tu Visita al Recinto?"
                : isCreatorCategory
                  ? "¿Listo para Impulsar tu Marca o Agendar una Cobertura?"
                  : isGastronomyCategory
                    ? "¿Listo para tu Experiencia Gastronómica?"
                    : "¿Listo para tu Escapada Inolvidable?"}
            </h2>
            <p className="!text-white/95 text-sm md:text-base font-medium max-w-xl mx-auto leading-relaxed drop-shadow-sm">
              {isZooAquariumCategory
                ? `Confirma horarios y requisitos directamente con ${establishment.name}, y coordina tu hospedaje cercano con 0% comisiones en Hoteles de Venezuela.`
                : isCreatorCategory
                  ? `Reserva fechas disponibles en el calendario o conversa directamente con ${establishment.name} para coordinar tu próxima producción audiovisual o alianza comercial.`
                  : `Consulta disponibilidad en tiempo real directamente con el anfitrión de ${establishment.name} sin intermediarios ni comisiones adicionales.`}
            </p>

            <div className="pt-3 flex flex-col items-center justify-center gap-3">
              <div className="w-full sm:w-auto">
                {isZooAquariumCategory && !hasDirectContact ? (
                  <button
                    type="button"
                    onClick={() => {
                      document.getElementById("donde-hospedarte-cerca")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-[#FF0096] font-black text-xs sm:text-sm px-8 py-4 rounded-2xl shadow-xl hover:scale-105 transition-transform mx-auto cursor-pointer"
                  >
                    <Bed className="w-4 h-4 text-[#FF0096]" />
                    <span>Explorar Hoteles y Posadas Cercanos (0% Comisiones)</span>
                  </button>
                ) : (
                  <TrackedWhatsAppButton
                    whatsappNumber={establishment.whatsapp || establishment.phone}
                    establishmentId={establishment.id}
                    establishmentName={establishment.name}
                    establishmentSlug={establishment.slug}
                    buttonLocation="whatsapp_establecimiento_detalle_banner"
                    customMessage={
                      isZooAquariumCategory
                        ? `Hola! Vi la ficha de ${establishment.name} en Hoteles de Venezuela y quisiera confirmar horarios de visita.`
                        : isCreatorCategory
                          ? `Hola ${establishment.name}! Vi tu Web App en Hoteles de Venezuela y quisiera coordinar una cobertura o alianza.`
                          : `Hola! Quisiera coordinar una reserva directa en ${establishment.name}.`
                    }
                    className="!w-auto !bg-white hover:!bg-slate-50 !text-[#FF0096] !font-black !text-xs sm:!text-sm !px-8 !py-4 !rounded-2xl !shadow-xl hover:scale-105 transition-transform mx-auto"
                  >
                    {isZooAquariumCategory
                      ? "Consultar Horarios por WhatsApp"
                      : isCreatorCategory
                        ? "Agendar Cobertura por WhatsApp"
                        : isGastronomyCategory
                          ? "Solicitar Mesa por WhatsApp"
                          : "Contactar por WhatsApp"}
                  </TrackedWhatsAppButton>
                )}
              </div>
              <span className="text-[11px] text-white/80 font-semibold">
                {isZooAquariumCategory
                  ? "Guía oficial HDV • Hospedaje cercano con 0% comisiones"
                  : "Atención directa e inmediata • Sin costos ocultos"}
              </span>
            </div>
          </div>
        </div>

        {/* Back Links */}
        <div className="mt-10 text-left flex flex-wrap items-center justify-between gap-4">
          <Link href="/establecimientos">
            <button className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 hover:text-slate-900 transition-colors cursor-pointer bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-2xs">
              <ArrowLeft className="w-4 h-4 text-[#FF0096]" />
              <span>Volver al Catálogo General de Establecimientos</span>
            </button>
          </Link>

          <Link href="/panel-propietario" rel="nofollow">
            <button className="inline-flex items-center gap-2 text-xs font-extrabold text-white transition-colors cursor-pointer bg-gradient-to-r from-[#0e011f] to-[#1a0533] hover:from-[#FF0096] hover:to-[#9B00CC] border border-slate-700 rounded-xl px-5 py-2.5 shadow-md">
              <ArrowLeft className="w-4 h-4 text-[#00C8D4]" />
              <span>Regresar al Panel de Propietarios</span>
            </button>
          </Link>
        </div>

        {/* ── MODAL INMERSIVO DE FICHA TÉCNICA (HABITACIÓN O ÁREA GASTRONÓMICA) ── */}
        {activeDetailModal && (
          <div
            className="fixed inset-0 z-[99999] bg-[#0e011f]/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto animate-fade-in"
            onClick={() => setActiveDetailModal(null)}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveDetailModal(null);
              }}
              className="fixed top-4 right-4 sm:top-6 sm:right-6 z-[100000] p-3 rounded-full bg-white text-slate-800 hover:bg-[#FF0096] hover:text-white transition-all shadow-2xl cursor-pointer border border-slate-200 group"
              title="Cerrar ventana (Esc)"
              aria-label="Cerrar Ficha Técnica"
            >
              <X className="w-6 h-6 transition-transform group-hover:rotate-90" />
            </button>

            <div
              className="bg-white rounded-3xl max-w-3xl w-full p-6 md:p-8 space-y-6 text-left relative shadow-2xl my-auto max-h-[88vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 shrink-0">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="px-3 py-1 bg-[#FF0096]/10 text-[#FF0096] text-[10px] font-black uppercase rounded-full tracking-wider">
                      Ficha Técnica Detallada
                    </span>
                    {activeDetailModal.price ? (
                      <span className="text-xs sm:text-sm font-black text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                        Tarifa: ${activeDetailModal.price} USD / Noche
                      </span>
                    ) : (
                      <span className="text-xs font-black text-[#00C8D4] bg-[#00C8D4]/10 px-3 py-1 rounded-full border border-[#00C8D4]/25">
                        Tarifa directa a consultar
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl sm:text-2xl font-serif font-black text-slate-900">{activeDetailModal.title}</h3>
                  {activeDetailModal.description && (
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{activeDetailModal.description}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveDetailModal(null)}
                  className="p-2.5 rounded-full bg-slate-100 hover:bg-[#FF0096] hover:text-white text-slate-700 transition-colors cursor-pointer shrink-0"
                  title="Cerrar Ficha Técnica"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="overflow-y-auto space-y-6 pr-1 custom-scrollbar">
                <div className="aspect-[16/9] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                  <img src={activeDetailModal.image} alt={activeDetailModal.title} className="w-full h-full object-cover" />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {activeDetailModal.specs.map((sp, idx) => (
                    <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">{sp.label}</span>
                      <span className="text-xs font-black text-slate-800 block mt-0.5">{sp.value}</span>
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-black uppercase text-slate-800 block">Equipamiento e Infraestructura Incluida</span>
                  <div className="flex flex-wrap gap-2">
                    {activeDetailModal.amenities.map((am, idx) => (
                      <span key={idx} className="px-3 py-1.5 bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#00C8D4]" />
                        {am}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveDetailModal(null)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Cerrar Ventana
                </button>
                <TrackedWhatsAppButton
                  whatsappNumber={establishment.whatsapp || establishment.phone}
                  establishmentId={establishment.id}
                  establishmentName={establishment.name}
                  establishmentSlug={establishment.slug}
                  buttonLocation="whatsapp_establecimiento_detalle_central"
                  customMessage={activeDetailModal.whatsappCustomMsg}
                >
                  Consultar precio por WhatsApp
                </TrackedWhatsAppButton>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Reserva de Mesa para Restaurantes */}
        {tableReservationModalOpen && (
          <div
            className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-[#0e011f]/80 backdrop-blur-md"
            onClick={() => setTableReservationModalOpen(false)}
          >
            <div
              className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 text-white text-left relative overflow-hidden" style={{ background: "linear-gradient(135deg, #0e011f 0%, #1a0533 100%)" }}>
                <div className="flex items-center justify-between gap-3 relative z-10">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#FF0096] text-white shrink-0 shadow-md">
                      <Utensils className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-sm text-white tracking-wide">Reserva de Mesa en Línea</h3>
                      <p className="text-white/70 text-[10px] mt-0.5 font-bold">{establishment.name}</p>
                    </div>
                  </div>
                  <button onClick={() => setTableReservationModalOpen(false)} className="w-8 h-8 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-4 text-left">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1 font-bold">Fecha de Reserva *</label>
                    <input
                      type="date"
                      value={tableReservationData.date}
                      onChange={e => setTableReservationData(prev => ({ ...prev, date: e.target.value }))}
                      className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-800 outline-none focus:border-[#FF0096]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1 font-bold">Hora Estimada *</label>
                    <select
                      value={tableReservationData.time}
                      onChange={e => setTableReservationData(prev => ({ ...prev, time: e.target.value }))}
                      className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-800 outline-none focus:border-[#FF0096]"
                    >
                      <option value="12:30">12:30 PM (Almuerzo)</option>
                      <option value="13:30">01:30 PM (Almuerzo)</option>
                      <option value="14:30">02:30 PM (Almuerzo tardío)</option>
                      <option value="19:00">07:00 PM (Cena)</option>
                      <option value="20:00">08:00 PM (Cena)</option>
                      <option value="21:00">09:00 PM (Cena nocturna)</option>
                      <option value="22:00">10:00 PM (Cena tardía)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1 font-bold">Comensales (Pax) *</label>
                    <select
                      value={tableReservationData.pax}
                      onChange={e => setTableReservationData(prev => ({ ...prev, pax: Number(e.target.value) }))}
                      className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-800 outline-none focus:border-[#FF0096]"
                    >
                      <option value={1}>1 Persona (Individual)</option>
                      <option value={2}>2 Personas (Pareja)</option>
                      <option value={4}>4 Personas (Familia / Grupo)</option>
                      <option value={6}>6 Personas (Grupo)</option>
                      <option value={8}>8 Personas (Grupo grande)</option>
                      <option value={10}>10+ Personas (Mesa Imperial / Evento)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1 font-bold">Preferencia de Mesa</label>
                    <select
                      value={tableReservationData.tablePreference}
                      onChange={e => setTableReservationData(prev => ({ ...prev, tablePreference: e.target.value }))}
                      className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-800 outline-none focus:border-[#FF0096]"
                    >
                      <option value="Junto a la ventana">Junto a la ventana (C01.6.2.3)</option>
                      <option value="Terraza al aire libre">Terraza al aire libre</option>
                      <option value="Biombo / Alta privacidad">Biombo / Privacidad (C01.6.2.6)</option>
                      <option value="Salón VIP / Mesa del Chef">Salón VIP / Mesa del Chef</option>
                      <option value="Cabina tipo Diner (Booth)">Cabina tipo Diner (Booth)</option>
                      <option value="Indiferente">Indiferente / Sin preferencia</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1 font-bold">Notas Especiales / Alergias</label>
                  <textarea
                    rows={2}
                    placeholder="Ej: Aniversario, requerimos silla para bebé, alergia al marisco..."
                    value={tableReservationData.notes}
                    onChange={e => setTableReservationData(prev => ({ ...prev, notes: e.target.value }))}
                    className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 outline-none focus:border-[#FF0096] resize-none"
                  />
                </div>

                <div className="pt-3 border-t border-gray-100 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setTableReservationModalOpen(false)}
                    className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold py-3 rounded-xl cursor-pointer"
                  >
                    Cancelar
                  </button>

                  <div className="flex-1">
                    <TrackedWhatsAppButton
                      whatsappNumber={establishment.whatsapp || establishment.phone}
                      establishmentId={establishment.id}
                      establishmentName={establishment.name}
                      establishmentSlug={establishment.slug}
                      buttonLocation="whatsapp_establecimiento_detalle_central"
                      customMessage={`Hola! Quisiera solicitar una reserva de mesa en *${establishment.name}* para *${tableReservationData.pax} comensales* el día *${tableReservationData.date}* a las *${tableReservationData.time}*. Preferencia de mesa: *${tableReservationData.tablePreference}*.${tableReservationData.notes ? ` Notas: ${tableReservationData.notes}` : ''}`}
                    >
                      Confirmar por WhatsApp
                    </TrackedWhatsAppButton>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Fullscreen Lightbox Modal con Navegación de Galería Completa */}
        {activeLightbox && (
          <div
            className="fixed inset-0 z-[99999] bg-[#0e011f]/95 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setActiveLightbox(null)}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveLightbox(null);
              }}
              className="fixed top-4 right-4 sm:top-6 sm:right-6 z-[100000] w-12 h-12 rounded-full bg-white/20 hover:bg-[#FF0096] text-white flex items-center justify-center transition-colors shadow-2xl cursor-pointer"
              title="Cerrar (Esc)"
            >
              <X className="w-6 h-6 text-white" />
            </button>

            <div
              className="max-w-5xl w-full space-y-4 text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative max-h-[72vh] mx-auto rounded-3xl overflow-hidden shadow-2xl border border-white/10 bg-slate-950/60 flex items-center justify-center">
                {establishment.images.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const currIdx = establishment.images.indexOf(activeLightbox.url);
                      const nextIdx =
                        currIdx >= 0
                          ? (currIdx - 1 + establishment.images.length) % establishment.images.length
                          : 0;
                      setCurrentImageIndex(nextIdx);
                      setActiveLightbox({
                        ...activeLightbox,
                        url: establishment.images[nextIdx],
                        title: `${establishment.name} — Foto ${nextIdx + 1} de ${establishment.images.length}`,
                        index: nextIdx
                      });
                    }}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/20 hover:bg-[#00C8D4] text-white flex items-center justify-center backdrop-blur-md transition-colors cursor-pointer"
                    title="Anterior"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                )}

                <img
                  src={activeLightbox.url}
                  alt={activeLightbox.title}
                  className="w-full h-full max-h-[72vh] object-contain mx-auto"
                />

                {establishment.images.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const currIdx = establishment.images.indexOf(activeLightbox.url);
                      const nextIdx =
                        currIdx >= 0
                          ? (currIdx + 1) % establishment.images.length
                          : 0;
                      setCurrentImageIndex(nextIdx);
                      setActiveLightbox({
                        ...activeLightbox,
                        url: establishment.images[nextIdx],
                        title: `${establishment.name} — Foto ${nextIdx + 1} de ${establishment.images.length}`,
                        index: nextIdx
                      });
                    }}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/20 hover:bg-[#00C8D4] text-white flex items-center justify-center backdrop-blur-md transition-colors cursor-pointer"
                    title="Siguiente"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                )}
              </div>

              <div className="space-y-1">
                {activeLightbox.category && (
                  <span className="inline-block px-3 py-1 bg-[#FF0096] text-white text-[10px] font-black uppercase tracking-wider rounded-full">
                    {activeLightbox.category}
                  </span>
                )}
                <h4 className="text-white text-base md:text-lg font-serif font-black">{activeLightbox.title}</h4>
              </div>
            </div>
          </div>
        )}

        {/* Matriz de Enlazado Interno Contextual en Clúster (Topic Cluster Architecture -> /) */}
        <ClusterAuthorityCtaBlock
          slug={establishment.slug}
          title={establishment.name}
          contentType="establecimiento"
          destinationName={establishment.destination_name || establishment.city}
          categoryLabel={establishment.category_name || "Hospedaje Verificado"}
        />

      </div>

      {/* ── 9. STICKY FLOATING BOOKING BAR AL PIE DE PANTALLA (VERSIÓN LIGHT BLANCA) ── */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 py-3 px-6 shadow-2xl">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="hidden sm:flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
              <img src={establishment.primary_image} alt="" className="w-full h-full object-cover" />
            </div>
            <div className="text-left">
              <h4 className="text-xs font-black text-slate-900 truncate max-w-[240px]">{establishment.name}</h4>
              <span className="text-[10px] text-[#00C8D4] font-bold block">{establishment.destination_name || establishment.city}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <div className="text-right">
              <span className="text-[9px] uppercase font-bold text-slate-400 block">Tarifa directa a consultar</span>
              <span className="text-xs font-black text-emerald-600">0% Comisiones • Trato Directo</span>
            </div>

            <TrackedWhatsAppButton
              whatsappNumber={establishment.whatsapp || establishment.phone}
              establishmentId={establishment.id}
              establishmentName={establishment.name}
              establishmentSlug={establishment.slug}
              buttonLocation="whatsapp_establecimiento_detalle_banner"
              isPriority={true}
              customMessage={`Hola! Quisiera consultar precio y disponibilidad directa en ${establishment.name}.`}
            >
              {isGastronomyCategory ? "Reservar Mesa por WhatsApp" : "Consultar precio por WhatsApp"}
            </TrackedWhatsAppButton>
          </div>
        </div>
      </div>

    </div>
  );
}
