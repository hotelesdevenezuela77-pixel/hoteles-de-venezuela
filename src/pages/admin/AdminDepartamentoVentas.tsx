import React, { useState, useEffect, useMemo } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { isStrictAdminUser } from "@/config/adminAccess";
import { supabase } from "@/lib/supabase";
import {
  AlertCircle,
  AlertTriangle,
  Award,
  Building2,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  Copy,
  Dog,
  DollarSign,
  Droplets,
  Edit3,
  ExternalLink,
  FileText,
  Filter,
  Globe,
  Link2,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Upload,
  UserCheck,
  Users,
  Wifi,
  X,
  Zap
} from "lucide-react";
import { ESTABLISHMENTS_MOCK } from "@/lib/establishmentsMock";
import { getRealEstablishmentBadgesAndTags } from "@/lib/amenitiesList";
import {
  buildPreloadedClientReviewUrl,
  createOrUpdatePreloadedInvitation,
  deletePreRegistrationPermanently,
  ensureWakuLodgePreloadedInvitation,
  findLinkedEstablishmentForPreRegistration,
  getSalesCounters,
  getSalesReceipts,
  isReceiptSuspendedForDelinquency,
  MAX_FOUNDERS_QUOTA,
  MAX_KEY_SERVICE_PILLS,
  republishEstablishmentAfterPayment,
  resetAllSalesAndFinanceCountersToZero,
  resolveClientWorkflowStatus,
  resolveConsistentEstablishmentSlug,
  resolveReceiptAuditStatus,
  revertPreRegistrationToAgentPending,
  sanitizeKeyServicePills,
  suspendEstablishmentForDelinquency,
  syncSalesStateFromSupabase,
  togglePreRegistrationHdvSeal,
  updateReceiptFinancialStatus,
  updateSalesPreRegistrationReceipt,
  verifyPreRegistrationByAdmin,
  type ClientWorkflowStatus,
  type FinancialStatus,
  type LinkedEstablishmentSummary,
  type MembershipModality,
  type SalesCountersState,
  type SalesPreRegistrationReceipt
} from "@/lib/salesDepartmentStore";
import { UNIFIED_PLATFORM_CATEGORIES } from "@/pages/PreRegistro";
import {
  PreRegistrationReceiptModal,
  printOfficialPreRegistrationReceipt,
  resolveReceiptEstablishmentImage
} from "@/components/sales/PreRegistrationReceiptModal";

export function AdminDepartamentoVentas() {
  const { user, profile, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();

  const [counters, setCounters] = useState<SalesCountersState>(() => getSalesCounters());
  const [receipts, setReceipts] = useState<SalesPreRegistrationReceipt[]>(() => getSalesReceipts());
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedReceipt, setSelectedReceipt] = useState<SalesPreRegistrationReceipt | null>(null);

  // Filtros de búsqueda
  const [searchQuery, setSearchQuery] = useState("");
  const [modalityFilter, setModalityFilter] = useState<string>("all");
  const [originFilter, setOriginFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [consolidationFilter, setConsolidationFilter] = useState<string>("all");
  const [auditFilter, setAuditFilter] = useState<string>("all");
  const [workflowFilter, setWorkflowFilter] = useState<"all" | ClientWorkflowStatus>("all");
  const [busyActionFolio, setBusyActionFolio] = useState<string | null>(null);

  // Estados del Modal de Edición Rápida (No destructiva)
  const [editingReceipt, setEditingReceipt] = useState<SalesPreRegistrationReceipt | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editDestination, setEditDestination] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editState, setEditState] = useState("");
  const [editWhatsapp, setEditWhatsapp] = useState("");
  const [editRegistrant, setEditRegistrant] = useState("");
  const [editOfficialEmail, setEditOfficialEmail] = useState("");
  const [editOfficialWebsite, setEditOfficialWebsite] = useState("");
  const [editShortDescription, setEditShortDescription] = useState("");
  const [editBasePriceFrom, setEditBasePriceFrom] = useState<number>(0);
  const [editLatitude, setEditLatitude] = useState("");
  const [editLongitude, setEditLongitude] = useState("");
  const [editBadges, setEditBadges] = useState({
    has_power_plant: false,
    has_water_247: false,
    has_starlink: false,
    is_pet_friendly: false
  });
  const [editPills, setEditPills] = useState<string[]>([]);
  const [editCustomPillInput, setEditCustomPillInput] = useState("");
  const [editCustomPillSuggestions, setEditCustomPillSuggestions] = useState<string[]>([]);
  const [editPillErrorMsg, setEditPillErrorMsg] = useState<string | null>(null);
  const [editModality, setEditModality] = useState<MembershipModality>("fundadores_50");
  const [editNotes, setEditNotes] = useState("");
  const [editPrimaryImage, setEditPrimaryImage] = useState("");
  const [editRatingAvg, setEditRatingAvg] = useState<string>("");
  const [editGalleryImages, setEditGalleryImages] = useState<string[]>([]);
  const [editGalleryUrlInput, setEditGalleryUrlInput] = useState("");
  const [isUploadingEditPhoto, setIsUploadingEditPhoto] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editSyncToast, setEditSyncToast] = useState<string | null>(null);

  // Estados del Modal de Eliminación Definitiva con Doble Confirmación (Solo Admin Estricto)
  const canDeleteAsStrictAdmin = isStrictAdminUser(user, profile);
  const [deletingTarget, setDeletingTarget] = useState<SalesPreRegistrationReceipt | null>(null);
  const [deleteLinkedEstInfo, setDeleteLinkedEstInfo] = useState<LinkedEstablishmentSummary | null>(null);
  const [loadingLinkedEstInfo, setLoadingLinkedEstInfo] = useState(false);
  const [deleteAlsoEstablishment, setDeleteAlsoEstablishment] = useState(true);
  const [deleteConfirmFolioInput, setDeleteConfirmFolioInput] = useState("");
  const [deleteConfirmChecked, setDeleteConfirmChecked] = useState(false);
  const [isDeletingRecord, setIsDeletingRecord] = useState(false);
  const [deleteErrorMsg, setDeleteErrorMsg] = useState<string | null>(null);

  const EDIT_MAX_PILL_CHARS = 24;
  const DEFAULT_EDIT_PILL_SUGGESTIONS = [
    "Muelle privado",
    "Lanchas propias",
    "Gastronomía de mar",
    "Excursiones a Cayos",
    "Confort Premium",
    "Transporte VIP",
    "Planta eléctrica 24/7",
    "Piscina infinita",
    "Chef privado"
  ];

  // =========================================================================
  // GENERADOR UNIVERSAL DE PRE-REGISTRO PRECARGADO (MODO CLARO EJECUTIVO HDV)
  // =========================================================================
  const [selectedDirectorySlug, setSelectedDirectorySlug] = useState<string>("waku-lodge");
  const [preloadTitle, setPreloadTitle] = useState<string>("Wakü Lodge");
  const [preloadSlug, setPreloadSlug] = useState<string>("waku-lodge");
  const [preloadCategory, setPreloadCategory] = useState<string>("Hotel Boutique");
  const [preloadDestination, setPreloadDestination] = useState<string>("Canaima");
  const [preloadCity, setPreloadCity] = useState<string>("Laguna de Canaima");
  const [preloadState, setPreloadState] = useState<string>("Bolívar");
  const [preloadWhatsapp, setPreloadWhatsapp] = useState<string>("+58 414-8686659");
  const [preloadContactPerson, setPreloadContactPerson] = useState<string>("Lusbelys Castro");
  const [preloadWebsite, setPreloadWebsite] = useState<string>("wakulodge.com");
  const [preloadEmail, setPreloadEmail] = useState<string>("info@wakulodge.com");
  const [preloadDescription, setPreloadDescription] = useState<string>(
    "Ubicado a orillas de la Laguna de Canaima, Wakü Lodge es un boutique lodge con casi 50 años de trayectoria (desde 1978) que ofrece hospitalidad con propósito en plena selva. Integra descanso confortable, gastronomía gourmet, Wi-Fi satelital y expediciones guiadas al Salto Ángel y los saltos de la laguna, junto a una labor activa de rehabilitación de fauna rescatada para vivir Canaima de forma auténtica y segura."
  );
  const [preloadPrimaryImage, setPreloadPrimaryImage] = useState<string>(
    "https://ghgetcznlrilgocwigmj.supabase.co/storage/v1/object/public/establecimientos/prereg_cover_1795791827356_w7xyy.webp"
  );
  const [preloadLatitude, setPreloadLatitude] = useState<string>("6.241100");
  const [preloadLongitude, setPreloadLongitude] = useState<string>("-62.851900");
  const [preloadBenefitLevel, setPreloadBenefitLevel] = useState<
    "prestigio_top50" | "estandar_connect"
  >("prestigio_top50");
  const [isGeneratingPreload, setIsGeneratingPreload] = useState<boolean>(false);
  const [generatedPreloadReceipt, setGeneratedPreloadReceipt] =
    useState<SalesPreRegistrationReceipt | null>(null);
  const [copiedLinkFolio, setCopiedLinkFolio] = useState<string | null>(null);

  const handleSelectDirectoryEstablishment = (slugVal: string) => {
    setSelectedDirectorySlug(slugVal);
    if (slugVal === "__custom__") {
      setPreloadTitle("");
      setPreloadSlug("");
      setPreloadDestination("");
      setPreloadCity("");
      setPreloadState("");
      setPreloadWhatsapp("");
      setPreloadContactPerson("");
      setPreloadWebsite("");
      setPreloadEmail("");
      setPreloadDescription("");
      setPreloadLatitude("");
      setPreloadLongitude("");
      return;
    }

    const found = ESTABLISHMENTS_MOCK.find((item) => item.slug === slugVal);
    if (!found) return;

    const isWaku = found.slug === "waku-lodge" || found.slug === "waku-lodge-canaima";
    setPreloadTitle(found.name || "");
    setPreloadSlug(found.slug || "");
    setPreloadCategory(isWaku ? "Hotel Boutique" : found.category_name || "Posada Boutique");
    setPreloadDestination(found.destination_name || "");
    const addrParts = (found.address || "").split(",").map((s) => s.trim()).filter(Boolean);
    setPreloadCity(addrParts[0] || found.destination_name || "");
    setPreloadState(addrParts[addrParts.length - 1] || found.destination_name || "");
    setPreloadWhatsapp(found.whatsapp || found.phone || "");
    setPreloadContactPerson(isWaku ? "Lusbelys Castro" : "");
    setPreloadWebsite(found.website || "");
    setPreloadEmail(found.email || "");
    setPreloadDescription(found.description || "");
    setPreloadPrimaryImage(found.primary_image || "");
    setPreloadLatitude(isWaku ? "6.241100" : "");
    setPreloadLongitude(isWaku ? "-62.851900" : "");
  };

  const handleGeneratePreloadedLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!preloadTitle.trim()) return;
    setIsGeneratingPreload(true);
    try {
      const autoSlug =
        preloadSlug.trim() ||
        preloadTitle
          .toLowerCase()
          .trim()
          .replace(/[\s\W-]+/g, "-")
          .replace(/^-+|-+$/g, "");

      const receipt = await createOrUpdatePreloadedInvitation({
        establishmentTitle: preloadTitle.trim(),
        establishmentSlug: autoSlug,
        categoryName: preloadCategory.trim() || "Posada Boutique",
        destinationName: preloadDestination.trim() || "Venezuela",
        state: preloadState.trim() || preloadDestination.trim(),
        city: preloadCity.trim() || preloadDestination.trim(),
        whatsappNumber: preloadWhatsapp.trim(),
        officialEmail: preloadEmail.trim(),
        officialWebsite: preloadWebsite.trim(),
        shortDescription: preloadDescription.trim(),
        primaryImage: preloadPrimaryImage.trim(),
        galleryImages: preloadPrimaryImage.trim() ? [preloadPrimaryImage.trim()] : [],
        latitude: preloadLatitude.trim(),
        longitude: preloadLongitude.trim(),
        contactPersonName: preloadContactPerson.trim() || "Gerencia General",
        benefitLevel: preloadBenefitLevel,
        modality:
          preloadBenefitLevel === "estandar_connect"
            ? "comercial_estandar"
            : "exclusivo_prestigio",
        createdByEmail: user?.email || "operaciones@hotelesdevenezuela.com",
        createdByUserId: user?.id || null
      });

      setGeneratedPreloadReceipt(receipt);
      setCounters(getSalesCounters());
      setReceipts(getSalesReceipts());
    } finally {
      setIsGeneratingPreload(false);
    }
  };

  const buildSafeClientReviewUrlForReceipt = (
    receipt: SalesPreRegistrationReceipt,
    baseOrigin?: string
  ): string => {
    const resolvedSlug = resolveConsistentEstablishmentSlug(
      receipt.establishmentSlug,
      receipt.establishmentTitle,
      receipt.folio
    );

    const isAgentLabel = (val?: string | null) => {
      const s = String(val || "").trim();
      if (!s) return true;
      if (/agente\s+de\s+ventas/i.test(s)) return true;
      if (/\bAG-\d+/i.test(s) || /\bAG-HDV\b/i.test(s) || /\bAG-CUSTOM\b/i.test(s)) return true;
      if (receipt.salesAgentCode && s.toLowerCase().includes(receipt.salesAgentCode.toLowerCase())) return true;
      if (receipt.salesAgentName && s.toLowerCase().includes(receipt.salesAgentName.toLowerCase())) return true;
      return false;
    };

    const estFallbackContact = receipt.establishmentTitle?.trim() || "Gerencia / Propietario";
    let resolvedContact = estFallbackContact;

    if (receipt.origin === "agente_ventas") {
      // Nunca exponer nombre del Agente HDV ni código AG-001 en el parámetro contacto=
      resolvedContact =
        receipt.contactPersonName && !isAgentLabel(receipt.contactPersonName)
          ? receipt.contactPersonName.trim()
          : estFallbackContact;
    } else {
      const candidate = (
        receipt.contactPersonName ||
        (receipt.registrantName || "").replace(/^Propietario \/ Gerente:\s*/i, "")
      ).trim();
      resolvedContact = candidate && !isAgentLabel(candidate) ? candidate : estFallbackContact;
    }

    return buildPreloadedClientReviewUrl(
      {
        folio: receipt.folio,
        establishmentSlug: resolvedSlug,
        contactPersonName: resolvedContact,
        modality: receipt.modality
      },
      baseOrigin
    );
  };

  const handleCopyClientReviewUrl = async (receipt: SalesPreRegistrationReceipt) => {
    const url = buildSafeClientReviewUrlForReceipt(receipt);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLinkFolio(receipt.folio);
      setTimeout(() => setCopiedLinkFolio(null), 3500);
    } catch {
      window.prompt("Copia el enlace oficial de revisión para el cliente:", url);
    }
  };

  const toggleEditPill = (pill: string) => {
    setEditPillErrorMsg(null);
    if (editPills.some((p) => p.toLowerCase() === pill.toLowerCase())) {
      setEditPills((prev) => prev.filter((p) => p.toLowerCase() !== pill.toLowerCase()));
      return;
    }
    if (editPills.length >= MAX_KEY_SERVICE_PILLS) {
      setEditPillErrorMsg(
        `Ya seleccionaste el máximo de ${MAX_KEY_SERVICE_PILLS} etiquetas. Desmarca alguna para seleccionar o añadir otra.`
      );
      return;
    }
    setEditPills((prev) => [...prev, pill]);
  };

  const handleAddEditCustomPill = () => {
    setEditPillErrorMsg(null);
    const cleaned = editCustomPillInput
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, EDIT_MAX_PILL_CHARS);

    if (!cleaned) {
      setEditPillErrorMsg("Escribe el nombre de la etiqueta antes de pulsar Añadir Pill.");
      return;
    }

    const existingMatch = [
      ...DEFAULT_EDIT_PILL_SUGGESTIONS,
      ...editCustomPillSuggestions,
      ...editPills
    ].find((p) => p.toLowerCase() === cleaned.toLowerCase());
    const finalPill = existingMatch || cleaned;

    if (editPills.some((p) => p.toLowerCase() === finalPill.toLowerCase())) {
      setEditCustomPillInput("");
      setEditPillErrorMsg(`La etiqueta "${finalPill}" ya está seleccionada y activa.`);
      return;
    }

    if (editPills.length >= MAX_KEY_SERVICE_PILLS) {
      setEditPillErrorMsg(
        `Alcanzaste el límite máximo de ${MAX_KEY_SERVICE_PILLS} etiquetas activas. Desmarca alguna para añadir "${finalPill}".`
      );
      return;
    }

    if (
      !DEFAULT_EDIT_PILL_SUGGESTIONS.some((p) => p.toLowerCase() === finalPill.toLowerCase()) &&
      !editCustomPillSuggestions.some((p) => p.toLowerCase() === finalPill.toLowerCase())
    ) {
      setEditCustomPillSuggestions((prev) => [...prev, finalPill]);
    }

    setEditPills((prev) => [...prev, finalPill]);
    setEditCustomPillInput("");
  };

  const openEditModal = (r: SalesPreRegistrationReceipt) => {
    setEditingReceipt(r);
    setEditTitle(r.establishmentTitle || "");
    setEditCategory(r.categoryName || "Posada Boutique");
    setEditDestination(r.destinationName || "");
    setEditCity(r.city || "");
    setEditState(r.state || "");
    setEditWhatsapp(r.whatsappNumber || "");
    setEditRegistrant(r.registrantName || "");
    setEditOfficialEmail(r.officialEmail || "");
    setEditOfficialWebsite(r.officialWebsite || "");
    setEditShortDescription(r.shortDescription || "");
    setEditBasePriceFrom(
      typeof r.basePriceFrom === "number" && Number.isFinite(r.basePriceFrom) ? r.basePriceFrom : 0
    );
    setEditLatitude(r.latitude || "");
    setEditLongitude(r.longitude || "");
    setEditBadges({
      has_power_plant: Boolean(r.badges?.has_power_plant),
      has_water_247: Boolean(r.badges?.has_water_247),
      has_starlink: Boolean(r.badges?.has_starlink),
      is_pet_friendly: Boolean(r.badges?.is_pet_friendly)
    });
    const initialPills = sanitizeKeyServicePills(r.keyServicePills, MAX_KEY_SERVICE_PILLS);
    setEditPills(initialPills);
    setEditCustomPillSuggestions(
      initialPills.filter(
        (p) => !DEFAULT_EDIT_PILL_SUGGESTIONS.some((d) => d.toLowerCase() === p.toLowerCase())
      )
    );
    setEditCustomPillInput("");
    setEditPillErrorMsg(null);
    setEditModality(r.modality || "fundadores_50");
    setEditNotes(r.notes || "");
    const initialPrimary = (r.primaryImage || "").trim();
    setEditPrimaryImage(initialPrimary);
    setEditRatingAvg(
      typeof r.ratingAvg === "number" && Number.isFinite(r.ratingAvg) && r.ratingAvg > 0
        ? Number(Math.min(5, Math.max(1, r.ratingAvg)).toFixed(1)).toFixed(1)
        : ""
    );
    const initialGallery = Array.from(
      new Set(
        [initialPrimary, ...(Array.isArray(r.galleryImages) ? r.galleryImages : [])]
          .map((u) => (typeof u === "string" ? u.trim() : ""))
          .filter(Boolean)
      )
    );
    setEditGalleryImages(initialGallery);
    setEditGalleryUrlInput("");

    // Hidratar campos reales desde la ficha consolidada en Supabase si existe (solo columnas verificadas)
    if (r.establishmentSlug) {
      supabase
        .from("establishments")
        .select(
          "description, email, website, latitude, longitude, rating_avg, services, facility_photos, establishment_images (image_url, is_primary)"
        )
        .eq("slug", r.establishmentSlug)
        .maybeSingle()
        .then(
          ({ data }) => {
            if (!data) return;
            if (!r.shortDescription && typeof data.description === "string" && data.description.trim()) {
              setEditShortDescription(data.description.trim());
            }
            if (!r.officialEmail && typeof data.email === "string" && data.email.trim()) {
              setEditOfficialEmail(data.email.trim());
            }
            if (!r.officialWebsite && typeof data.website === "string" && data.website.trim()) {
              setEditOfficialWebsite(data.website.trim());
            }
            if (!r.basePriceFrom) {
              const dbPrice = Number((data as any)?.facility_photos?.saas_sync?.base_price_from ?? 0);
              if (Number.isFinite(dbPrice) && dbPrice > 0) {
                setEditBasePriceFrom(dbPrice);
              }
            }
            if (!r.latitude && typeof data.latitude === "number" && Number.isFinite(data.latitude)) {
              setEditLatitude(String(data.latitude));
            }
            if (!r.longitude && typeof data.longitude === "number" && Number.isFinite(data.longitude)) {
              setEditLongitude(String(data.longitude));
            }
            if (typeof data.rating_avg === "number" && Number.isFinite(data.rating_avg) && data.rating_avg > 0) {
              setEditRatingAvg(Number(Math.min(5, Math.max(1, data.rating_avg)).toFixed(1)).toFixed(1));
            }
            const realFromDb = getRealEstablishmentBadgesAndTags({
              slug: r.establishmentSlug,
              services: data.services,
              badges: r.badges,
              key_service_pills: r.keyServicePills
            });
            if (!r.badges) {
              setEditBadges({
                has_power_plant: realFromDb.hasPowerPlant,
                has_water_247: realFromDb.hasWater247,
                has_starlink: realFromDb.hasStarlink,
                is_pet_friendly: realFromDb.isPetFriendly
              });
            }
            if (initialPills.length === 0 && realFromDb.displayPills.length > 0) {
              const hydratedPills = sanitizeKeyServicePills(realFromDb.displayPills, MAX_KEY_SERVICE_PILLS);
              setEditPills(hydratedPills);
              setEditCustomPillSuggestions(
                hydratedPills.filter(
                  (p) => !DEFAULT_EDIT_PILL_SUGGESTIONS.some((d) => d.toLowerCase() === p.toLowerCase())
                )
              );
            }
            const dbImgs: string[] = Array.isArray((data as any).establishment_images)
              ? (data as any).establishment_images
                  .sort((a: any, b: any) => Number(Boolean(b?.is_primary)) - Number(Boolean(a?.is_primary)))
                  .map((img: any) => (typeof img?.image_url === "string" ? img.image_url.trim() : ""))
                  .filter(Boolean)
              : [];
            if (dbImgs.length > 0) {
              setEditGalleryImages((prev) => Array.from(new Set([...prev, ...dbImgs])));
              if (!initialPrimary) {
                setEditPrimaryImage(dbImgs[0]);
              }
            }
          },
          () => {}
        );
    }
  };

  const uploadEditImageToStorage = async (file: File, prefix: string): Promise<string> => {
    let uploadedUrl = "";
    const fileExt = file.name.split(".").pop() || "jpg";
    const fileName = `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${fileExt}`;
    try {
      const { data, error } = await supabase.storage
        .from("establecimientos")
        .upload(fileName, file, { contentType: file.type || "image/jpeg", upsert: true });
      if (!error && data) {
        const { data: publicUrlData } = supabase.storage
          .from("establecimientos")
          .getPublicUrl(fileName);
        if (publicUrlData?.publicUrl) {
          uploadedUrl = publicUrlData.publicUrl;
        }
      }
    } catch { }

    if (!uploadedUrl) {
      await new Promise<void>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === "string") uploadedUrl = reader.result;
          resolve();
        };
        reader.readAsDataURL(file);
      });
    }
    return uploadedUrl;
  };

  const handleUploadEditPrimaryPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingEditPhoto(true);
    try {
      const uploadedUrl = await uploadEditImageToStorage(file, "prereg_cover");
      if (uploadedUrl) {
        setEditPrimaryImage(uploadedUrl);
        setEditGalleryImages((prev) =>
          Array.from(new Set([uploadedUrl, ...prev.filter(Boolean)]))
        );
      }
    } finally {
      setIsUploadingEditPhoto(false);
      e.target.value = "";
    }
  };

  const handleUploadEditGalleryPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsUploadingEditPhoto(true);
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        const url = await uploadEditImageToStorage(file, "prereg_gallery");
        if (url) uploaded.push(url);
      }
      if (uploaded.length > 0) {
        setEditGalleryImages((prev) => Array.from(new Set([...prev.filter(Boolean), ...uploaded])));
        if (!editPrimaryImage.trim()) {
          setEditPrimaryImage(uploaded[0]);
        }
      }
    } finally {
      setIsUploadingEditPhoto(false);
      e.target.value = "";
    }
  };

  const handleAddEditGalleryUrl = () => {
    const cleanUrl = editGalleryUrlInput.trim();
    if (!cleanUrl) return;
    setEditGalleryImages((prev) => Array.from(new Set([...prev.filter(Boolean), cleanUrl])));
    if (!editPrimaryImage.trim()) {
      setEditPrimaryImage(cleanUrl);
    }
    setEditGalleryUrlInput("");
  };

  const handleRemoveEditGalleryPhoto = (urlToRemove: string) => {
    setEditGalleryImages((prev) => {
      const next = prev.filter((u) => u !== urlToRemove);
      if (editPrimaryImage.trim() === urlToRemove) {
        setEditPrimaryImage(next[0] || "");
      }
      return next;
    });
  };

  const handleSaveEditedReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReceipt || !editTitle.trim()) return;
    setIsSavingEdit(true);
    try {
      const cleanPrimary = editPrimaryImage.trim();
      const normalizedGallery = Array.from(
        new Set(
          [cleanPrimary, ...editGalleryImages]
            .map((u) => (typeof u === "string" ? u.trim() : ""))
            .filter(Boolean)
        )
      );
      const rawRatingText = editRatingAvg.trim();
      const parsedRating = rawRatingText === "" ? null : Number.parseFloat(rawRatingText);
      const clampedRating: number | null =
        parsedRating !== null && Number.isFinite(parsedRating) && parsedRating > 0
          ? Number(Math.min(5, Math.max(1, parsedRating)).toFixed(1))
          : null;
      const sanitizedEditPills = sanitizeKeyServicePills(editPills, MAX_KEY_SERVICE_PILLS);
      const updated = await updateSalesPreRegistrationReceipt({
        folio: editingReceipt.folio,
        establishmentTitle: editTitle.trim(),
        categoryName: editCategory.trim(),
        destinationName: editDestination.trim(),
        city: editCity.trim(),
        state: editState.trim(),
        whatsappNumber: editWhatsapp.trim(),
        registrantName: editRegistrant.trim(),
        officialEmail: editOfficialEmail.trim(),
        officialWebsite: editOfficialWebsite.trim(),
        shortDescription: editShortDescription.trim(),
        basePriceFrom: Math.max(0, Number(editBasePriceFrom) || 0),
        latitude: editLatitude.trim(),
        longitude: editLongitude.trim(),
        badges: editBadges,
        keyServicePills: sanitizedEditPills,
        modality: editModality,
        notes: editNotes.trim(),
        primaryImage: cleanPrimary,
        galleryImages: normalizedGallery,
        ratingAvg: clampedRating,
        updatedByEmail: user?.email || "admin@hotelesdevenezuela.com",
        updatedByUserId: user?.id || null
      });
      setReceipts(getSalesReceipts());
      if (updated && selectedReceipt?.folio === updated.folio) {
        setSelectedReceipt(updated);
      }
      setEditingReceipt(null);
      if (updated) {
        setEditSyncToast(
          `Cambios guardados y sincronizados para "${updated.establishmentTitle}" (${updated.folio}) — ${sanitizedEditPills.length} pills activas.`
        );
        window.setTimeout(() => setEditSyncToast(null), 5000);
      }
    } finally {
      setIsSavingEdit(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !isStrictAdminUser(user, profile)) {
      setLocation("/hdv-acceso-llc2027");
    }
  }, [user, profile, authLoading, setLocation]);

  const loadDepartmentData = async () => {
    setLoading(true);
    const synced = await syncSalesStateFromSupabase();
    // Asegurar que la invitación precargada del primer caso de prueba (Wakü Lodge — Lusbelys Castro) esté lista
    const wakuReceipt = await ensureWakuLodgePreloadedInvitation();
    setGeneratedPreloadReceipt((prev) => prev || wakuReceipt);
    setCounters(getSalesCounters());
    setReceipts(getSalesReceipts());
    setLoading(false);
  };

  useEffect(() => {
    loadDepartmentData();
    const handleUpdate = () => {
      setCounters(getSalesCounters());
      setReceipts(getSalesReceipts());
    };
    window.addEventListener("hdv_sales_v13_updated", handleUpdate);
    return () => window.removeEventListener("hdv_sales_v13_updated", handleUpdate);
  }, []);

  const handleResetCounters = async () => {
    const confirmed = window.confirm(
      "¿Confirmas reiniciar en CERO (0) todos los contadores de Pre-Registro, Cupos 50 Fundadores y Facturación Correlativa en Departamento de Ventas y Finanzas?"
    );
    if (!confirmed) return;
    const zero = await resetAllSalesAndFinanceCountersToZero();
    setCounters(zero);
    setReceipts([]);
  };

  const handleTogglePaymentStatus = async (
    receipt: SalesPreRegistrationReceipt,
    newStatus: FinancialStatus
  ) => {
    setBusyActionFolio(receipt.folio);
    try {
      await updateReceiptFinancialStatus(receipt.folio, newStatus, user?.email || null);
      setReceipts(getSalesReceipts());
    } finally {
      setBusyActionFolio(null);
    }
  };

  const handleSuspendForDelinquency = async (receipt: SalesPreRegistrationReceipt) => {
    const confirmed = window.confirm(
      `¿Sacar del aire por morosidad a "${receipt.establishmentTitle}" (${receipt.folio})?\n\nLa ficha se ocultará en todo el portal público SIN borrar ningún dato, foto, folio ni historial. Podrás volver a publicarla en un clic al registrar el pago.`
    );
    if (!confirmed) return;
    setBusyActionFolio(receipt.folio);
    try {
      const res = await suspendEstablishmentForDelinquency({
        folio: receipt.folio,
        establishmentId: typeof receipt.establishmentId === "number" ? receipt.establishmentId : null,
        slug: receipt.establishmentSlug,
        name: receipt.establishmentTitle,
        adminEmail: user?.email || "administracion@hotelesdevenezuela.com",
      });
      setReceipts(getSalesReceipts());
      if (res.receipt && selectedReceipt?.folio === res.receipt.folio) {
        setSelectedReceipt(res.receipt);
      }
    } finally {
      setBusyActionFolio(null);
    }
  };

  const handleRepublishAfterPayment = async (receipt: SalesPreRegistrationReceipt) => {
    setBusyActionFolio(receipt.folio);
    try {
      const res = await republishEstablishmentAfterPayment({
        folio: receipt.folio,
        establishmentId: typeof receipt.establishmentId === "number" ? receipt.establishmentId : null,
        slug: receipt.establishmentSlug,
        name: receipt.establishmentTitle,
        adminEmail: user?.email || "administracion@hotelesdevenezuela.com",
      });
      setReceipts(getSalesReceipts());
      if (res.receipt && selectedReceipt?.folio === res.receipt.folio) {
        setSelectedReceipt(res.receipt);
      }
    } finally {
      setBusyActionFolio(null);
    }
  };

  const openDeleteModal = (receipt: SalesPreRegistrationReceipt) => {
    if (!canDeleteAsStrictAdmin) return;
    setDeletingTarget(receipt);
    setDeleteLinkedEstInfo(null);
    setDeleteAlsoEstablishment(true);
    setDeleteConfirmFolioInput("");
    setDeleteConfirmChecked(false);
    setDeleteErrorMsg(null);
    setLoadingLinkedEstInfo(true);

    findLinkedEstablishmentForPreRegistration(receipt)
      .then((linked) => {
        setDeleteLinkedEstInfo(linked);
      })
      .catch(() => {
        setDeleteLinkedEstInfo(null);
      })
      .finally(() => {
        setLoadingLinkedEstInfo(false);
      });
  };

  const closeDeleteModal = () => {
    if (isDeletingRecord) return;
    setDeletingTarget(null);
    setDeleteLinkedEstInfo(null);
    setDeleteConfirmFolioInput("");
    setDeleteConfirmChecked(false);
    setDeleteErrorMsg(null);
  };

  const handleConfirmPermanentDelete = async () => {
    if (!deletingTarget || !canDeleteAsStrictAdmin) return;
    if (
      deleteConfirmFolioInput.trim().toUpperCase() !==
      deletingTarget.folio.trim().toUpperCase()
    ) {
      setDeleteErrorMsg(
        `Debes escribir exactamente el folio "${deletingTarget.folio}" para confirmar.`
      );
      return;
    }
    if (!deleteConfirmChecked) {
      setDeleteErrorMsg(
        "Debes marcar la casilla de confirmación irreversible antes de eliminar."
      );
      return;
    }

    setDeleteErrorMsg(null);
    setIsDeletingRecord(true);
    setBusyActionFolio(deletingTarget.folio);
    try {
      const result = await deletePreRegistrationPermanently({
        folio: deletingTarget.folio,
        deleteLinkedEstablishment: deleteAlsoEstablishment,
        adminEmail: user?.email || null,
      });

      setCounters(getSalesCounters());
      setReceipts(getSalesReceipts());
      if (selectedReceipt?.folio === deletingTarget.folio) {
        setSelectedReceipt(null);
      }
      if (editingReceipt?.folio === deletingTarget.folio) {
        setEditingReceipt(null);
      }

      const deletedLabel = result.deletedEstablishmentId
        ? `Pre-registro ${result.deletedFolio} y ficha vinculada #${result.deletedEstablishmentId} eliminados de Supabase.`
        : `Pre-registro ${result.deletedFolio} eliminado definitivamente de Supabase.`;
      const warningSuffix =
        result.warnings.length > 0
          ? ` (Avisos: ${result.warnings.join(" | ")})`
          : "";

      setDeletingTarget(null);
      setDeleteLinkedEstInfo(null);
      setDeleteConfirmFolioInput("");
      setDeleteConfirmChecked(false);
      setEditSyncToast(`${deletedLabel}${warningSuffix}`);
      window.setTimeout(() => setEditSyncToast(null), 6500);
    } catch (err: any) {
      setDeleteErrorMsg(
        String(
          err?.message ||
            "No se pudo completar la eliminación en Supabase. Revisa consola o permisos."
        )
      );
    } finally {
      setIsDeletingRecord(false);
      setBusyActionFolio(null);
    }
  };

  const handleVerifyByAdmin = async (receipt: SalesPreRegistrationReceipt) => {
    setBusyActionFolio(receipt.folio);
    try {
      const verified = await verifyPreRegistrationByAdmin({
        folio: receipt.folio,
        adminEmail: user?.email || "auditoria@hotelesdevenezuela.com",
        adminUserId: user?.id || null
      });
      setReceipts(getSalesReceipts());
      setCounters(getSalesCounters());
      if (verified && selectedReceipt?.folio === verified.folio) {
        setSelectedReceipt(verified);
      }
    } finally {
      setBusyActionFolio(null);
    }
  };

  const handleRevertToAgentPending = async (receipt: SalesPreRegistrationReceipt) => {
    const confirmed = window.confirm(
      `¿Revertir el folio ${receipt.folio} (${receipt.establishmentTitle}) a estado CARGADO POR AGENTE? Esto apagará su Sello HDV en el establecimiento y liberará su cupo en el contador de 50 cupos.`
    );
    if (!confirmed) return;
    setBusyActionFolio(receipt.folio);
    try {
      const reverted = await revertPreRegistrationToAgentPending({
        folio: receipt.folio,
        adminEmail: user?.email || "auditoria@hotelesdevenezuela.com",
        adminUserId: user?.id || null
      });
      setReceipts(getSalesReceipts());
      setCounters(getSalesCounters());
      if (reverted && selectedReceipt?.folio === reverted.folio) {
        setSelectedReceipt(reverted);
      }
    } finally {
      setBusyActionFolio(null);
    }
  };

  const handleToggleHdvSealFromPreReg = async (receipt: SalesPreRegistrationReceipt) => {
    const currentSeal = Boolean(receipt.hasHdvSeal ?? receipt.badges?.has_hdv_seal ?? true);
    setBusyActionFolio(receipt.folio);
    try {
      const updated = await togglePreRegistrationHdvSeal({
        folio: receipt.folio,
        nextValue: !currentSeal,
        adminEmail: user?.email || "admin@hotelesdevenezuela.com",
        adminUserId: user?.id || null
      });
      setReceipts(getSalesReceipts());
      if (updated && selectedReceipt?.folio === updated.folio) {
        setSelectedReceipt(updated);
      }
    } finally {
      setBusyActionFolio(null);
    }
  };

  const filteredReceipts = useMemo(() => {
    return receipts.filter((r) => {
      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase();
        const match =
          r.folio.toLowerCase().includes(q) ||
          r.financialCorrelative.toLowerCase().includes(q) ||
          r.establishmentTitle.toLowerCase().includes(q) ||
          r.destinationName.toLowerCase().includes(q) ||
          r.whatsappNumber.toLowerCase().includes(q) ||
          r.registrantName.toLowerCase().includes(q) ||
          r.clientIp.toLowerCase().includes(q);
        if (!match) return false;
      }

      if (modalityFilter !== "all" && r.modality !== modalityFilter) return false;
      if (originFilter !== "all" && r.origin !== originFilter) return false;
      if (statusFilter === "moroso_suspendido") {
        if (!isReceiptSuspendedForDelinquency(r)) return false;
      } else if (statusFilter !== "all" && r.financialStatus !== statusFilter) {
        return false;
      }
      if (consolidationFilter === "consolidated" && !r.wasConsolidatedExisting) return false;
      if (consolidationFilter === "new" && r.wasConsolidatedExisting) return false;
      if (auditFilter !== "all" && resolveReceiptAuditStatus(r) !== auditFilter) return false;
      if (workflowFilter !== "all" && resolveClientWorkflowStatus(r) !== workflowFilter) return false;

      return true;
    });
  }, [receipts, searchQuery, modalityFilter, originFilter, statusFilter, consolidationFilter, auditFilter, workflowFilter]);

  const countAgentLoaded = useMemo(
    () => receipts.filter((r) => resolveClientWorkflowStatus(r) === "CARGADO POR AGENTE").length,
    [receipts]
  );
  const countClientSent = useMemo(
    () => receipts.filter((r) => resolveClientWorkflowStatus(r) === "CLIENTE ENVIADO").length,
    [receipts]
  );
  const countVerified = useMemo(
    () => receipts.filter((r) => resolveClientWorkflowStatus(r) === "VERIFICADO").length,
    [receipts]
  );

  const confirmedReceiptsOnly = receipts.filter(
    (r) => resolveClientWorkflowStatus(r) === "VERIFICADO"
  );
  const foundersCount = confirmedReceiptsOnly.filter(
    (r) => r.modality === "fundadores_50" && (r.founderSlotNumber !== null || r.financialStatus === "exonerado")
  ).length;
  const prestigioCount = confirmedReceiptsOnly.filter(
    (r) => r.modality === "exclusivo_prestigio" && (r.founderSlotNumber !== null || r.financialStatus === "exonerado")
  ).length;
  const foundersOccupied = Math.min(
    MAX_FOUNDERS_QUOTA,
    receipts.length > 0 ? foundersCount + prestigioCount : Math.max(0, counters.foundersCounter)
  );
  const foundersRemaining = Math.max(0, MAX_FOUNDERS_QUOTA - foundersOccupied);
  const foundersPct = Math.min(100, Math.round((foundersOccupied / MAX_FOUNDERS_QUOTA) * 100));

  const totalExonerated = receipts.filter((r) => r.financialStatus === "exonerado").length;
  const totalConsolidated = receipts.filter((r) => r.wasConsolidatedExisting).length;
  const totalInvoices = receipts.filter((r) => r.invoiceNumber !== null).length;
  const totalBilledUsd = receipts
    .filter((r) => r.financialStatus !== "exonerado")
    .reduce((acc, r) => acc + (r.monthlyAmountUsd || 0), 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-20">
      {/* Cabecera Oficial Departamento de Ventas */}
      <div className="bg-gradient-to-r from-[#0e011f] via-[#15062c] to-[#1a0533] text-white py-10 px-6 border-b-4 border-[#00C8D4]">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-[#00C8D4]/40 text-[#00C8D4] text-[11px] font-black uppercase tracking-wider mb-3">
              <Sparkles className="w-3.5 h-3.5 text-[#FF0096]" />
              <span>Marketing y Ventas • Sincronizado con Finanzas y CRM</span>
            </div>
            <h1
              className="text-2xl sm:text-4xl font-black text-white tracking-tight"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              Departamento de Ventas & Control de Pre-Registros
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1.5 max-w-2xl">
              Trazabilidad de comprobantes con Código QR, auditoría de IP/dispositivo, control de
              cupos <strong>50 Fundadores ($0.00)</strong> y facturación correlativa automática{" "}
              <strong>HDV-FAC-2026-XXXX</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={loadDepartmentData}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer"
              title="Sincronizar historial completo desde Supabase sin pérdida de datos"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Sincronizar Historial</span>
            </button>

            <span className="px-3.5 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[11px] font-black flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Historial Protegido (Anti-Borrado)</span>
            </span>

            <Link
              href="/pre-registro"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Pre-Registro V13</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 mt-8 space-y-8">
        {/* Barra de Progreso Oficial: Cupo Global Unificado 50 Exoneraciones (Fundadores + Prestigio) */}
        <div className="rounded-3xl bg-gradient-to-br from-[#0e011f] to-[#1a0533] text-white p-6 sm:p-7 border border-[#00C8D4]/30 shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#FF0096] text-white flex items-center justify-center shrink-0 shadow-lg">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#00C8D4] block">
                  Contador Global Unificado • Alianza 50 Fundadores + Prestigio 2026
                </span>
                <h2
                  className="text-xl sm:text-2xl font-bold text-white"
                  style={{ fontFamily: "'Playfair Display', serif" }}
                >
                  Cupos de Exoneración: {foundersOccupied} / {MAX_FOUNDERS_QUOTA} Ocupados · {foundersRemaining} Disponibles
                </h2>
                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FF0096]/25 border border-[#FF0096]/50 text-pink-200 text-[10px] font-black uppercase">
                    Alianza 50 Fundadores: {foundersCount}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#9B00CC]/30 border border-[#9B00CC]/60 text-purple-200 text-[10px] font-black uppercase">
                    Prestigio / Exclusivos: {prestigioCount}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#00C8D4]/20 border border-[#00C8D4]/45 text-[#00C8D4] text-[10px] font-black uppercase">
                    Próximo Cupo Correlativo: #{Math.min(MAX_FOUNDERS_QUOTA, foundersOccupied + 1)} / {MAX_FOUNDERS_QUOTA}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="px-4 py-2 rounded-2xl bg-white/10 border border-white/15 text-right">
                <span className="block text-[10px] uppercase font-bold text-slate-300">
                  Estatus de Facturación Post-50
                </span>
                <span className="text-xs font-black text-[#00C8D4]">
                  {foundersOccupied < MAX_FOUNDERS_QUOTA
                    ? `Exoneración Activa ($0.00 USD • Restan ${foundersRemaining} cupos)`
                    : "50 Cupos Completados • Facturación Automática HDV-FAC Activa"}
                </span>
              </div>
            </div>
          </div>

          {/* Barra de Progreso Visual */}
          <div className="w-full h-4 bg-white/10 rounded-full overflow-hidden p-0.5 border border-white/15">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.max(2, foundersPct)}%`,
                background: "linear-gradient(90deg, #00C8D4 0%, #FF0096 100%)"
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-300 mt-2">
            <span>Desglose activo: {foundersCount} Fundadores + {prestigioCount} Prestigio</span>
            <span>Progreso unificado: {foundersPct}% ({foundersOccupied} / {MAX_FOUNDERS_QUOTA} ocupados)</span>
            <span>Meta Global 50 Cupos (Activación Facturación HDV-FAC)</span>
          </div>
        </div>

        {/* Tarjetas KPI de Operaciones Comerciales, Auditoría y Consolidación */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Total de Pre-Registros */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0 shadow-md">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                Total Pre-Registros
              </span>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {receipts.length}
              </p>
              <span className="text-[11px] font-bold text-[#008f99]">
                Último:{" "}
                {receipts[0]?.folio
                  ? receipts[0].folio
                  : counters.preRegCounter > 0
                    ? `HDV-PR-${new Date().getFullYear()}-${String(counters.preRegCounter).padStart(4, "0")}`
                    : "En Cero (0)"}
              </span>
            </div>
          </div>

          {/* 2. Cupos Utilizados Global 50 (Fundadores + Prestigio) */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FF0096] text-white flex items-center justify-center shrink-0 shadow-md">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                Cupo Unificado 50 (Fund. + Prest.)
              </span>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {foundersOccupied} <span className="text-sm text-slate-400">/ {MAX_FOUNDERS_QUOTA}</span>
              </p>
              <span className="text-[11px] font-bold text-[#FF0096] block">
                {foundersCount} Fundadores · {prestigioCount} Prestigio ({foundersRemaining} disp.)
              </span>
            </div>
          </div>

          {/* 3. Registros Exonerados ($0.00) & Facturación */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#9B00CC] text-white flex items-center justify-center shrink-0 shadow-md">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                Registros Exonerados ($0.00)
              </span>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {totalExonerated}
              </p>
              <span className="text-[11px] font-bold text-purple-700">
                Facturas HDV-FAC: {totalInvoices} (${totalBilledUsd.toFixed(0)} USD)
              </span>
            </div>
          </div>

          {/* 4. Fichas Consolidadas (Sin Duplicados) */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                Fichas Consolidadas
              </span>
              <p className="text-2xl font-black text-slate-900 font-mono">
                {totalConsolidated}
              </p>
              <span className="text-[11px] font-bold text-emerald-700">
                Upsert inteligente sin duplicados
              </span>
            </div>
          </div>
        </div>

        {/* Barra de Accesos Rápidos entre Módulos Vinculados y Formulario /pre-registro */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-1">
              Módulos Sincronizados:
            </span>
            <Link
              href="/admin/finanzas"
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-[#00C8D4] hover:text-slate-950 text-slate-700 text-[11px] font-extrabold transition-colors"
            >
              Libro de Finanzas
            </Link>
            <Link
              href="/admin/comercial"
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-[#FF0096] hover:text-white text-slate-700 text-[11px] font-extrabold transition-colors"
            >
              Pipeline CRM
            </Link>
            <Link
              href="/admin/clientes"
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-[#00C8D4] hover:text-slate-950 text-slate-700 text-[11px] font-extrabold transition-colors"
            >
              Base de Clientes
            </Link>
            <Link
              href="/admin/logs"
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-[#9B00CC] hover:text-white text-slate-700 text-[11px] font-extrabold transition-colors"
            >
              Auditoría de Logs (IP)
            </Link>
          </div>

          <Link
            href="/pre-registro"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0e011f] hover:bg-[#1a0533] text-[#00C8D4] text-xs font-black uppercase tracking-wider transition-colors shadow-sm"
          >
            <Plus className="w-3.5 h-3.5 text-[#FF0096]" />
            <span>Ir al Formulario /pre-registro (Crear o Consolidar)</span>
          </Link>
        </div>

        {/* ========================================================================
            GENERADOR UNIVERSAL DE PRE-REGISTRO PRECARGADO (MODO CLARO EJECUTIVO HDV)
        ======================================================================== */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-[#00C8D4]/40 shadow-md space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-5">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0 shadow-md">
                <Link2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#00C8D4]/15 text-[#008f99] border border-[#00C8D4]/30 text-[10px] font-black uppercase tracking-wider">
                    Módulo Comercial / Operaciones • Expediciones B2B
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                    0% Datos Inventados • Validación en 1 Clic
                  </span>
                </div>
                <h2
                  className="text-xl sm:text-2xl font-black text-slate-900"
                  style={{ fontFamily: "'Playfair Display', serif" }}
                >
                  Generador Universal de Pre-Registro Precargado
                </h2>
                <p className="text-xs text-slate-600 mt-1 max-w-3xl">
                  Genera un enlace único de revisión y activación (<code>?folio=HDV-PR-2026-...</code>) para cualquier establecimiento del directorio o prospecto visitado en expedición. Toma únicamente los datos reales verificados y deja en blanco habitaciones, tarifas o etiquetas no confirmadas.
                </p>
              </div>
            </div>

            <div className="px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-right shrink-0">
              <span className="block text-[10px] font-black uppercase tracking-wider text-slate-500">
                Cupo Unificado Top 50
              </span>
              <span className="text-sm font-mono font-black text-slate-900">
                {foundersOccupied} / {MAX_FOUNDERS_QUOTA} Asignados ({foundersRemaining} disponibles)
              </span>
            </div>
          </div>

          <form onSubmit={handleGeneratePreloadedLink} className="space-y-5">
            {/* Fila 1: Selector de Establecimiento del Directorio & Nivel de Beneficio */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-6">
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                  1. Seleccionar Establecimiento del Directorio o Prospecto B2B
                </label>
                <select
                  value={selectedDirectorySlug}
                  onChange={(e) => handleSelectDirectoryEstablishment(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl bg-white border-2 border-slate-200 focus:border-[#00C8D4] text-xs font-black text-slate-900 focus:outline-none cursor-pointer"
                >
                  <option value="waku-lodge">
                    ★ Wakü Lodge (Canaima, Bolívar — Contacto: Lusbelys Castro • Cupo #4/50)
                  </option>
                  {ESTABLISHMENTS_MOCK.filter(
                    (item) => item.slug !== "waku-lodge" && item.slug !== "waku-lodge-canaima"
                  ).map(
                    (est) => (
                      <option key={est.slug} value={est.slug}>
                        {est.name} ({est.destination_name} — {est.category_name})
                      </option>
                    )
                  )}
                  <option value="__custom__">
                    + Ingresar Nuevo Prospecto B2B / Establecimiento de Expedición
                  </option>
                </select>
              </div>

              <div className="lg:col-span-6">
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                  2. Nivel de Beneficio Asignado Antes de Generar el Enlace *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPreloadBenefitLevel("prestigio_top50")}
                    className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-2.5 ${preloadBenefitLevel === "prestigio_top50"
                      ? "bg-white border-[#FF0096] ring-2 ring-[#FF0096]/15 shadow-sm"
                      : "bg-white border-slate-200 hover:border-slate-300"
                      }`}
                  >
                    <div className="w-8 h-8 rounded-xl bg-[#FF0096] text-white flex items-center justify-center shrink-0">
                      <Award className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <span className="block text-xs font-black text-slate-900">
                        Cliente de Prestigio / Top 50
                      </span>
                      <span className="text-[10px] font-bold text-[#FF0096] block">
                        Exoneración Activa ($0.00) • 0% Comisiones
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreloadBenefitLevel("estandar_connect")}
                    className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-2.5 ${preloadBenefitLevel === "estandar_connect"
                      ? "bg-white border-[#00C8D4] ring-2 ring-[#00C8D4]/20 shadow-sm"
                      : "bg-white border-slate-200 hover:border-slate-300"
                      }`}
                  >
                    <div className="w-8 h-8 rounded-xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <span className="block text-xs font-black text-slate-900">
                        Plan Estándar / HDV Connect
                      </span>
                      <span className="text-[10px] font-bold text-[#008f99] block">
                        Trato Directo • 0% Comisiones
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Fila 2: Datos Reales Verificados que se Precargan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                  Nombre Oficial del Establecimiento *
                </label>
                <input
                  type="text"
                  required
                  value={preloadTitle}
                  onChange={(e) => setPreloadTitle(e.target.value)}
                  placeholder="Ej. Wakü Lodge Canaima"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                  Responsable / Contacto Directo *
                </label>
                <input
                  type="text"
                  required
                  value={preloadContactPerson}
                  onChange={(e) => setPreloadContactPerson(e.target.value)}
                  placeholder="Ej. Lusbelys Castro"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                  Categoría Verificada
                </label>
                <select
                  value={preloadCategory}
                  onChange={(e) => setPreloadCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4] cursor-pointer"
                >
                  {!UNIFIED_PLATFORM_CATEGORIES.some(
                    (c) => c.label.toLowerCase() === preloadCategory.toLowerCase()
                  ) && <option value={preloadCategory}>{preloadCategory}</option>}
                  {UNIFIED_PLATFORM_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.label}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                  {/zool|acuar|parque/i.test(preloadCategory) ? "Teléfono / WhatsApp (Opcional)" : "WhatsApp Oficial Verificado *"}
                </label>
                <input
                  type="text"
                  required={!/zool|acuar|parque/i.test(preloadCategory)}
                  value={preloadWhatsapp}
                  onChange={(e) => setPreloadWhatsapp(e.target.value)}
                  placeholder="+58 414 8882233"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                  Destino Turístico
                </label>
                <input
                  type="text"
                  value={preloadDestination}
                  onChange={(e) => setPreloadDestination(e.target.value)}
                  placeholder="Ej. Canaima"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                  Ciudad / Sector & Estado
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={preloadCity}
                    onChange={(e) => setPreloadCity(e.target.value)}
                    placeholder="Ciudad/Sector"
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                  />
                  <input
                    type="text"
                    value={preloadState}
                    onChange={(e) => setPreloadState(e.target.value)}
                    placeholder="Estado"
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                  Sitio Web / Instagram Real
                </label>
                <input
                  type="text"
                  value={preloadWebsite}
                  onChange={(e) => setPreloadWebsite(e.target.value)}
                  placeholder="https://wakulodge.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                  Coordenadas GPS (Lat / Lng)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={preloadLatitude}
                    onChange={(e) => setPreloadLatitude(e.target.value)}
                    placeholder="Latitud"
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                  />
                  <input
                    type="text"
                    value={preloadLongitude}
                    onChange={(e) => setPreloadLongitude(e.target.value)}
                    placeholder="Longitud"
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
              <p className="text-[11px] text-slate-600 font-semibold">
                Regla activa:{" "}
                <strong className="text-slate-900">
                  0 habitaciones genéricas • 0 etiquetas no confirmadas
                </strong>
                . El cliente podrá revisar, editar o cargar sus habitaciones reales y aceptar términos con 1 clic.
              </p>

              <button
                type="submit"
                disabled={isGeneratingPreload}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-md cursor-pointer shrink-0 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>
                  {isGeneratingPreload
                    ? "Generando Enlace..."
                    : "Generar / Actualizar Enlace Precargado"}
                </span>
              </button>
            </div>
          </form>

          {/* Recuadro de Enlace Directo Listo para Enviar al Cliente */}
          {generatedPreloadReceipt && (
            <div className="p-5 rounded-2xl bg-cyan-50/60 border-2 border-[#00C8D4] space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#0e011f] text-white font-mono text-[11px] font-black">
                      Folio: {generatedPreloadReceipt.folio}
                    </span>
                    {generatedPreloadReceipt.founderSlotNumber && (
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#FF0096] text-white text-[10px] font-black uppercase">
                        Cupo Prestigio / Top 50: #{generatedPreloadReceipt.founderSlotNumber} /{" "}
                        {MAX_FOUNDERS_QUOTA} (Exonerado $0.00)
                      </span>
                    )}
                    <span className="px-2.5 py-0.5 rounded-lg bg-white border border-slate-200 text-slate-800 text-[10px] font-black">
                      Contacto:{" "}
                      {generatedPreloadReceipt.contactPersonName ||
                        generatedPreloadReceipt.registrantName}
                    </span>
                  </div>
                  <p className="text-xs font-black text-slate-900">
                    Enlace Único de Revisión y Validación Oficial para{" "}
                    <span className="text-[#9B00CC]">
                      {generatedPreloadReceipt.establishmentTitle}
                    </span>
                    :
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyClientReviewUrl(generatedPreloadReceipt)}
                    className="px-4 py-2 rounded-xl bg-[#00C8D4] hover:bg-[#00b2bd] text-slate-950 text-xs font-black inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>
                      {copiedLinkFolio === generatedPreloadReceipt.folio
                        ? "¡Enlace Copiado!"
                        : "Copiar Enlace para Cliente"}
                    </span>
                  </button>

                  <a
                    href={buildSafeClientReviewUrlForReceipt(generatedPreloadReceipt, "")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 text-xs font-black inline-flex items-center gap-1.5 shadow-2xs"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#FF0096]" />
                    <span>Abrir Vista del Cliente</span>
                  </a>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white border border-slate-200 font-mono text-xs font-bold text-slate-800 break-all select-all">
                {buildSafeClientReviewUrlForReceipt(generatedPreloadReceipt)}
              </div>
            </div>
          )}
        </div>

        {/* Barra de Filtros y Buscador */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
          {/* Filtro Rápido de 3 Estados del Flujo del Cliente */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-1">
                Estado del Flujo del Cliente:
              </span>

              <button
                type="button"
                onClick={() => setWorkflowFilter("all")}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                  workflowFilter === "all"
                    ? "bg-[#0e011f] text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <span>Todos</span>
                <span className="px-1.5 py-0.5 rounded-md bg-white/15 text-[10px] font-mono">
                  {receipts.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setWorkflowFilter("CARGADO POR AGENTE")}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer inline-flex items-center gap-1.5 border ${
                  workflowFilter === "CARGADO POR AGENTE"
                    ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                    : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>CARGADO POR AGENTE</span>
                <span className="px-1.5 py-0.5 rounded-md bg-black/10 text-[10px] font-mono">
                  {countAgentLoaded}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setWorkflowFilter("CLIENTE ENVIADO")}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer inline-flex items-center gap-1.5 border ${
                  workflowFilter === "CLIENTE ENVIADO"
                    ? "bg-[#9B00CC] text-white border-[#9B00CC] shadow-sm"
                    : "bg-purple-50 text-[#9B00CC] border-[#9B00CC]/30 hover:bg-purple-100"
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>CLIENTE ENVIADO</span>
                <span className="px-1.5 py-0.5 rounded-md bg-black/10 text-[10px] font-mono">
                  {countClientSent}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setWorkflowFilter("VERIFICADO")}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer inline-flex items-center gap-1.5 border ${
                  workflowFilter === "VERIFICADO"
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                    : "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>VERIFICADO</span>
                <span className="px-1.5 py-0.5 rounded-md bg-black/10 text-[10px] font-mono">
                  {countVerified}
                </span>
              </button>
            </div>

            <span className="text-[10px] font-bold text-slate-400">
              Sello HDV se activa automáticamente solo en estado VERIFICADO
            </span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por Folio (HDV-PR-2026-0001), Factura (HDV-FAC), hotel, destino, agente o IP..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={modalityFilter}
                  onChange={(e) => setModalityFilter(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="all">Todas las Modalidades</option>
                  <option value="fundadores_50">Programa 50 Fundadores</option>
                  <option value="exclusivo_prestigio">Cliente Exclusivo / Prestigio 2027</option>
                  <option value="comercial_estandar">Membresía Comercial / Estándar</option>
                </select>
              </div>

              <select
                value={originFilter}
                onChange={(e) => setOriginFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="all">Todos los Orígenes</option>
                <option value="propietario">Propietario / Gerente</option>
                <option value="agente_ventas">Agente de Ventas HDV</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="all">Todos los Estatus Financieros</option>
                <option value="exonerado">Exonerado ($0.00)</option>
                <option value="pendiente_pago">Factura Pendiente de Pago</option>
                <option value="pagado">Factura Pagada</option>
                <option value="moroso_suspendido">Fuera del Aire · Morosidad</option>
              </select>

              <select
                value={consolidationFilter}
                onChange={(e) => setConsolidationFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="all">Todos los Tipos de Ficha</option>
                <option value="consolidated">Fichas Consolidadas (Existentes)</option>
                <option value="new">Fichas Nuevas</option>
              </select>

              <select
                value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="all">Todos los Estados de Auditoría</option>
                <option value="VERIFICADA POR TITULAR">Verificada por Titular</option>
                <option value="CLIENTE ENVIADO">Cliente Enviado</option>
                <option value="PUBLICADA — PENDIENTE DE ACEPTACIÓN DEL TITULAR">
                  Publicada — Pendiente de Aceptación
                </option>
                <option value="PRE-REGISTRO AGENTE">Pre-Registro Agente</option>
              </select>
            </div>
          </div>

          {/* Tabla de Comprobantes Emitidos */}
          {filteredReceipts.length === 0 ? (
            <div className="py-14 text-center space-y-3 border-2 border-dashed border-slate-200 rounded-2xl">
              <div className="w-12 h-12 rounded-2xl bg-[#00C8D4] text-white flex items-center justify-center mx-auto shadow-md">
                <QrCode className="w-6 h-6" />
              </div>
              <h3
                className="text-lg font-bold text-slate-900"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                Contadores en Cero (0) • Sin Comprobantes Emitidos Aún
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                El sistema está limpio y listo para iniciar la secuencia oficial desde el folio{" "}
                <strong>HDV-PR-2026-0001</strong> sincronizado con el Módulo de Finanzas.
              </p>
              <div className="pt-2">
                <Link
                  href="/pre-registro"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF0096] text-white text-xs font-black uppercase tracking-wider shadow-md"
                >
                  <Plus className="w-4 h-4" />
                  <span>Emitir Primer Pre-Registro (HDV-PR-2026-0001)</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-3">Folio & Finanzas</th>
                    <th className="py-3 px-3">Establecimiento, Categoría & Destino</th>
                    <th className="py-3 px-3">Modalidad / Cupo</th>
                    <th className="py-3 px-3">Originador & Términos Legales</th>
                    <th className="py-3 px-3">Fecha/Hora & IP</th>
                    <th className="py-3 px-3">Estatus Financiero</th>
                    <th className="py-3 px-3 text-right">Acciones Rápidas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredReceipts.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-3">
                        <span className="inline-block px-2.5 py-1 rounded-lg bg-[#0e011f] text-white font-mono font-black text-[11px]">
                          {r.folio}
                        </span>
                        <span className="block font-mono text-[10px] font-extrabold text-[#008f99] mt-1">
                          {r.financialCorrelative}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveReceiptEstablishmentImage(r)}
                            alt={r.establishmentTitle}
                            className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="font-black text-slate-900 truncate">{r.establishmentTitle}</p>
                              {r.wasConsolidatedExisting && (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[9px] font-black uppercase">
                                  Consolidada
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-500 font-semibold block">
                              {r.categoryName} • {r.destinationName} ({r.city}, {r.state})
                            </span>
                            <span className="text-[10px] text-emerald-700 font-bold">
                              WhatsApp: {r.whatsappNumber}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black ${r.modality === "fundadores_50"
                            ? "bg-pink-100 text-pink-700"
                            : r.modality === "exclusivo_prestigio"
                              ? "bg-purple-100 text-purple-700"
                              : "bg-cyan-100 text-cyan-800"
                            }`}
                        >
                          {r.modalityLabel}
                        </span>
                        {r.founderSlotNumber && (
                          <span
                            className={`block text-[10px] font-extrabold mt-1 ${r.modality === "exclusivo_prestigio" ? "text-[#9B00CC]" : "text-[#FF0096]"
                              }`}
                          >
                            Cupo #{r.founderSlotNumber} / {MAX_FOUNDERS_QUOTA} (
                            {r.modality === "exclusivo_prestigio" ? "Prestigio 2027" : "Fundador"})
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="font-bold text-slate-800 block">{r.registrantName}</span>
                        {(() => {
                          const workflowStatus = resolveClientWorkflowStatus(r);
                          const auditStatus = resolveReceiptAuditStatus(r);
                          const isSealActive = Boolean(
                            r.hasHdvSeal ??
                              (workflowStatus === "VERIFICADO"
                                ? r.badges?.has_hdv_seal ?? true
                                : false)
                          );
                          const isBusy = busyActionFolio === r.folio;

                          return (
                            <div className="mt-1 space-y-1.5">
                              {/* Insignia principal de los 3 estados del flujo del cliente */}
                              {workflowStatus === "VERIFICADO" ? (
                                <div className="space-y-0.5">
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-black uppercase">
                                    <ShieldCheck className="w-3 h-3 shrink-0" />
                                    <span>VERIFICADO</span>
                                  </span>
                                  <span className="block text-[10px] text-emerald-700 font-bold">
                                    {r.termsAccepted
                                      ? "Términos aceptados por titular"
                                      : `Validado por Gerencia (${r.adminVerifiedByEmail || "Auditoría"})`}
                                  </span>
                                </div>
                              ) : workflowStatus === "CLIENTE ENVIADO" ? (
                                <div className="space-y-0.5">
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-100 text-[#9B00CC] border border-[#9B00CC]/40 text-[10px] font-black uppercase">
                                    <Send className="w-3 h-3 shrink-0" />
                                    <span>CLIENTE ENVIADO</span>
                                  </span>
                                  <span className="block text-[10px] text-purple-800 font-bold">
                                    Formulario enviado por cliente • Pendiente validación final
                                  </span>
                                </div>
                              ) : (
                                <div className="space-y-0.5">
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black uppercase">
                                    <Clock className="w-3 h-3 shrink-0" />
                                    <span>CARGADO POR AGENTE</span>
                                  </span>
                                  <span className="block text-[10px] text-slate-500 font-bold">
                                    {auditStatus === "PUBLICADA — PENDIENTE DE ACEPTACIÓN DEL TITULAR"
                                      ? "Vitrina pública · Pendiente de aceptación legal por el titular"
                                      : "Pre-Registro borrador · Pendiente de aceptación legal por el titular"}
                                  </span>
                                </div>
                              )}

                              {/* Control / Estado del Sello HDV sincronizado */}
                              {workflowStatus === "VERIFICADO" ? (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleToggleHdvSealFromPreReg(r)}
                                  title="Activar o desactivar directamente el Sello HDV en el establecimiento vinculado"
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer border disabled:opacity-50 ${
                                    isSealActive
                                      ? "bg-[#FF0096] text-white border-[#FF0096] hover:bg-[#e00083]"
                                      : "bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200"
                                  }`}
                                >
                                  <ShieldCheck className="w-3 h-3 shrink-0" />
                                  <span>
                                    {isBusy
                                      ? "Sincronizando..."
                                      : isSealActive
                                        ? "Sello HDV: ACTIVO"
                                        : "Sello HDV: APAGADO"}
                                  </span>
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 border border-slate-200 text-[9px] font-bold uppercase">
                                  <Lock className="w-2.5 h-2.5" />
                                  <span>Sello HDV inactivo hasta verificar</span>
                                </span>
                              )}
                            </div>
                          );
                        })()}
                        {r.notes && (
                          <span className="block text-[10px] text-slate-500 font-medium mt-0.5 truncate max-w-[220px]" title={r.notes}>
                            Nota: {r.notes}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-3">
                        {(() => {
                          const wf = resolveClientWorkflowStatus(r);
                          if (wf === "VERIFICADO") {
                            return (
                              <>
                                <span className="font-bold text-slate-800 block">
                                  {r.confirmedAtFormatted || r.adminVerifiedAtFormatted || r.createdAtFormatted}
                                </span>
                                <span className="font-mono text-[10px] text-emerald-700 font-bold block">
                                  {r.confirmedByIp
                                    ? `IP Titular: ${r.confirmedByIp}`
                                    : r.adminVerifiedByEmail
                                      ? `Verif.: ${r.adminVerifiedByEmail}`
                                      : `IP: ${r.clientIp}`}
                                </span>
                              </>
                            );
                          }
                          if (wf === "CLIENTE ENVIADO") {
                            return (
                              <>
                                <span className="font-bold text-slate-800 block">
                                  {r.clientSubmittedAtFormatted || r.updatedAtFormatted || r.createdAtFormatted}
                                </span>
                                <span className="font-mono text-[10px] text-[#9B00CC] font-bold block">
                                  IP Envío Cliente: {r.clientSubmittedByIp || r.clientIp}
                                </span>
                              </>
                            );
                          }
                          return (
                            <>
                              <span className="font-bold text-slate-800 block">
                                {r.createdAtFormatted}
                              </span>
                              <span className="font-mono text-[10px] text-slate-500 block">
                                IP Carga Agente: {r.clientIp}
                              </span>
                            </>
                          );
                        })()}
                        {r.updatedAtFormatted && (
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-300 text-[9px] font-black uppercase">
                            Editado: {r.updatedAtFormatted}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-3">
                        {isReceiptSuspendedForDelinquency(r) ? (
                          <div className="space-y-1.5">
                            <span
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-black"
                              title={r.suspendedForDelinquencyReason || "Ficha oculta públicamente por morosidad sin borrar datos"}
                            >
                              <AlertTriangle className="w-3 h-3" />
                              <span>FUERA DEL AIRE · MOROSIDAD</span>
                            </span>
                            <div>
                              <button
                                type="button"
                                disabled={busyActionFolio === r.folio}
                                onClick={() => handleRepublishAfterPayment(r)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black inline-flex items-center gap-1 shadow-xs transition-all cursor-pointer disabled:opacity-50"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                <span>
                                  {busyActionFolio === r.folio ? "Reactivando..." : "Registrar Pago y Republicar"}
                                </span>
                              </button>
                            </div>
                          </div>
                        ) : r.financialStatus === "exonerado" ? (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-black">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>EXONERADO ($0.00)</span>
                            </span>
                            <div>
                              <button
                                type="button"
                                disabled={busyActionFolio === r.folio}
                                onClick={() => handleSuspendForDelinquency(r)}
                                className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer disabled:opacity-50"
                                title="Ocultar ficha del público temporalmente por morosidad sin borrar el registro"
                              >
                                Sacar del Aire (Morosidad)
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black ${r.financialStatus === "pagado"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                                }`}
                            >
                              {r.financialStatus === "pagado" ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <Clock className="w-3 h-3" />
                              )}
                              <span>
                                {r.financialStatus === "pagado" ? "PAGADO" : "PENDIENTE"} ($
                                {r.monthlyAmountUsd.toFixed(2)})
                              </span>
                            </span>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={busyActionFolio === r.folio}
                                onClick={() =>
                                  handleTogglePaymentStatus(
                                    r,
                                    r.financialStatus === "pagado" ? "pendiente_pago" : "pagado"
                                  )
                                }
                                className="text-[10px] font-extrabold text-[#008f99] hover:underline cursor-pointer disabled:opacity-50"
                              >
                                Cambiar a{" "}
                                {r.financialStatus === "pagado" ? "Pendiente" : "Pagado"}
                              </button>
                              <span className="text-slate-300">·</span>
                              <button
                                type="button"
                                disabled={busyActionFolio === r.folio}
                                onClick={() => handleSuspendForDelinquency(r)}
                                className="text-[10px] font-extrabold text-rose-600 hover:underline cursor-pointer disabled:opacity-50"
                                title="Ocultar ficha públicamente por morosidad sin borrar datos"
                              >
                                Sacar del Aire (Morosidad)
                              </button>
                            </div>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-3 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          {/* 1. Acción de Gerencia: Verificar (si está pendiente) o Pasar a Pendiente / Agente (si está VERIFICADO) */}
                          {resolveClientWorkflowStatus(r) !== "VERIFICADO" ? (
                            <button
                              type="button"
                              disabled={busyActionFolio === r.folio}
                              onClick={() => handleVerifyByAdmin(r)}
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black inline-flex items-center gap-1 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                              title="Confirmar validación final (pasa a VERIFICADO y activa automáticamente el Sello HDV)"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>
                                {busyActionFolio === r.folio ? "Verificando..." : "Verificar"}
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busyActionFolio === r.folio}
                              onClick={() => handleRevertToAgentPending(r)}
                              className="px-2.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-[10px] font-black inline-flex items-center gap-1 shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                              title="Revertir a CARGADO POR AGENTE, apagar Sello HDV y liberar cupo en contador de 50"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>
                                {busyActionFolio === r.folio
                                  ? "Revirtiendo..."
                                  : "Pasar a Pendiente / Agente"}
                              </span>
                            </button>
                          )}

                          {/* 2. Copiar Enlace Único de Revisión del Cliente (?folio=HDV-PR-2026-...) */}
                          <button
                            type="button"
                            onClick={() => handleCopyClientReviewUrl(r)}
                            className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-cyan-50 text-slate-900 border-2 border-[#00C8D4] text-[10px] font-black inline-flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                            title="Copiar enlace directo de Revisión y Validación para el propietario/gerente"
                          >
                            <Link2 className="w-3.5 h-3.5 text-[#008f99]" />
                            <span>
                              {copiedLinkFolio === r.folio ? "¡Copiado!" : "Enlace Cliente"}
                            </span>
                          </button>

                          {/* 3. Ver QR (Turquesa Cian #00C8D4 — incluye acceso al Certificado QR Público) */}
                          <button
                            type="button"
                            onClick={() => setSelectedReceipt(r)}
                            className="px-2.5 py-1.5 rounded-xl bg-[#00C8D4] hover:bg-[#00b2bd] text-slate-950 text-[10px] font-black inline-flex items-center gap-1 shadow-sm hover:shadow transition-all cursor-pointer"
                            title="Ver Credencial / Comprobante con Código QR"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>Ver QR</span>
                          </button>

                          {/* 4. Editar Registro Operativo (Magenta / Púrpura #FF0096) */}
                          <button
                            type="button"
                            onClick={() => openEditModal(r)}
                            className="px-2.5 py-1.5 rounded-xl bg-[#FF0096] hover:bg-[#e00083] text-white text-[10px] font-black inline-flex items-center gap-1 shadow-sm hover:shadow transition-all cursor-pointer"
                            title="Editar datos operativos del pre-registro y sincronizar ficha"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Editar</span>
                          </button>

                          {/* 5. Imprimir / PDF en 1 Hoja (Oscuro Corporativo #0e011f con texto Blanco y acento Cian) */}
                          <button
                            type="button"
                            onClick={() => printOfficialPreRegistrationReceipt(r)}
                            className="px-2.5 py-1.5 rounded-xl bg-[#0e011f] hover:bg-[#1a0533] text-white border border-[#00C8D4]/40 text-[10px] font-black inline-flex items-center gap-1 shadow-sm hover:shadow transition-all cursor-pointer"
                            title="Reimprimir Comprobante PDF en 1 Hoja"
                          >
                            <Printer className="w-3.5 h-3.5 text-[#00C8D4]" />
                            <span>PDF</span>
                          </button>

                          {/* 6. Abrir Ficha Pública del Establecimiento (Púrpura Profundo #9B00CC) */}
                          <a
                            href={`/establecimiento/${resolveConsistentEstablishmentSlug(
                              r.establishmentSlug,
                              r.establishmentTitle,
                              r.folio
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded-xl bg-[#9B00CC] hover:bg-[#8200ab] text-white text-[10px] font-black inline-flex items-center gap-1 shadow-sm hover:shadow transition-all"
                            title="Abrir Ficha Pública del Establecimiento"
                          >
                            <Building2 className="w-3.5 h-3.5" />
                            <span>Ficha</span>
                          </a>

                          {/* 7. Eliminar Pre-Registro Definitivamente (Solo Admin Estricto · Doble Confirmación) */}
                          {canDeleteAsStrictAdmin && (
                            <button
                              type="button"
                              disabled={busyActionFolio === r.folio}
                              onClick={() => openDeleteModal(r)}
                              className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-300 hover:border-rose-600 text-[10px] font-black inline-flex items-center gap-1 shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                              title="Eliminar este pre-registro definitivamente (Solo Admin Estricto · Doble confirmación)"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Eliminar</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Edición Rápida No Destructiva del Pre-Registro */}
      {editingReceipt && (
        <div
          className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 bg-[#0e011f]/85 backdrop-blur-md animate-fade-in overflow-y-auto"
          onClick={() => setEditingReceipt(null)}
        >
          <div
            className="relative w-full max-w-2xl max-h-[90vh] flex flex-col bg-white rounded-3xl shadow-2xl border-2 border-[#00C8D4]/50 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabecera Fija del Modal de Edición */}
            <div className="shrink-0 bg-gradient-to-r from-[#0e011f] via-[#15062c] to-[#1a0533] text-white p-5 sm:p-6 border-b-4 border-[#00C8D4] relative">
              <button
                type="button"
                onClick={() => setEditingReceipt(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                title="Cerrar ventana"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pr-8">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF0096] text-white text-[10px] font-black uppercase tracking-wider mb-2">
                    <Edit3 className="w-3 h-3" />
                    <span>Edición Rápida • Sincronizada con Ficha Consolidada</span>
                  </span>
                  <h2
                    className="text-xl sm:text-2xl font-black text-white"
                    style={{ fontFamily: "'Playfair Display', serif" }}
                  >
                    Editar Pre-Registro: {editingReceipt.establishmentTitle}
                  </h2>
                </div>

                <div className="sm:text-right shrink-0">
                  <span className="inline-block px-3 py-1 rounded-xl bg-white/10 border border-[#00C8D4]/40 text-[#00C8D4] font-mono font-black text-xs">
                    {editingReceipt.folio}
                  </span>
                  <span className="block text-[10px] font-mono text-slate-300 mt-1">
                    {editingReceipt.financialCorrelative}
                  </span>
                </div>
              </div>
            </div>

            {/* Formulario de Edición Operativa con Cuerpo Scrollable y Pie Fijo */}
            <form
              onSubmit={handleSaveEditedReceipt}
              className="flex flex-col flex-1 min-h-0 overflow-hidden text-slate-800"
            >
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* Bloque de Datos de Auditoría Protegidos (Inmutables) */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Trazabilidad y Auditoría Original Protegida (No Modificable)</span>
                  </span>
                  {editingReceipt.founderSlotNumber && (
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-white text-[10px] font-black ${editModality === "exclusivo_prestigio" ? "bg-[#9B00CC]" : "bg-[#FF0096]"
                        }`}
                    >
                      {editModality === "exclusivo_prestigio"
                        ? `Cupo Prestigio Protegido: #${editingReceipt.founderSlotNumber} / ${MAX_FOUNDERS_QUOTA}`
                        : `Cupo Fundador Protegido: #${editingReceipt.founderSlotNumber} / ${MAX_FOUNDERS_QUOTA}`}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-600 font-semibold pt-1">
                  <div>
                    <span className="text-slate-400 font-bold">Folio:</span>{" "}
                    <strong className="font-mono text-slate-900">{editingReceipt.folio}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold">Fecha Original:</span>{" "}
                    <strong className="text-slate-900">{editingReceipt.createdAtFormatted}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold">IP / Auditoría Legal:</span>{" "}
                    <strong className="font-mono text-slate-900">
                      {editingReceipt.confirmedByIp || editingReceipt.clientIp} (
                      {resolveReceiptAuditStatus(editingReceipt)})
                    </strong>
                  </div>
                </div>
              </div>

              {/* Campos Operativos Editables */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                    Nombre del Establecimiento *
                  </label>
                  <input
                    type="text"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                    Categoría Principal *
                  </label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4] cursor-pointer"
                  >
                    {!UNIFIED_PLATFORM_CATEGORIES.some(
                      (c) => c.label.toLowerCase() === editCategory.toLowerCase()
                    ) && <option value={editCategory}>{editCategory}</option>}
                    {UNIFIED_PLATFORM_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.label}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                    Destino Turístico *
                  </label>
                  <input
                    type="text"
                    required
                    value={editDestination}
                    onChange={(e) => setEditDestination(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                      Ciudad
                    </label>
                    <input
                      type="text"
                      value={editCity}
                      onChange={(e) => setEditCity(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                      Estado
                    </label>
                    <input
                      type="text"
                      value={editState}
                      onChange={(e) => setEditState(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                    {/zool|acuar|parque/i.test(editCategory) ? "Teléfono / WhatsApp (Opcional)" : "Número de WhatsApp Directo *"}
                  </label>
                  <input
                    type="text"
                    required={!/zool|acuar|parque/i.test(editCategory)}
                    value={editWhatsapp}
                    onChange={(e) => setEditWhatsapp(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                    Originador (Propietario / Gerente / Agente)
                  </label>
                  <input
                    type="text"
                    value={editRegistrant}
                    onChange={(e) => setEditRegistrant(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1 flex items-center gap-1">
                    <Mail className="w-3 h-3 text-[#00C8D4]" />
                    <span>Correo Oficial</span>
                  </label>
                  <input
                    type="email"
                    value={editOfficialEmail}
                    onChange={(e) => setEditOfficialEmail(e.target.value)}
                    placeholder="reservas@establecimiento.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1 flex items-center gap-1">
                    <Globe className="w-3 h-3 text-[#FF0096]" />
                    <span>Sitio Web / Instagram Oficial</span>
                  </label>
                  <input
                    type="text"
                    value={editOfficialWebsite}
                    onChange={(e) => setEditOfficialWebsite(e.target.value)}
                    placeholder="https://... o @instagram"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                    Modalidad de Membresía
                  </label>
                  <select
                    value={editModality}
                    onChange={(e) => setEditModality(e.target.value as MembershipModality)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4] cursor-pointer"
                  >
                    <option value="fundadores_50">
                      Programa 50 Fundadores (Exonerado{editingReceipt.founderSlotNumber ? ` • Cupo #${editingReceipt.founderSlotNumber}/50` : ""})
                    </option>
                    <option value="exclusivo_prestigio">
                      Cliente Exclusivo / Prestigio 2027 (Exonerado{editingReceipt.founderSlotNumber ? ` • Cupo #${editingReceipt.founderSlotNumber}/50` : ""})
                    </option>
                    <option value="comercial_estandar">Membresía Comercial / Estándar</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                    Valoración de Google (1.0 – 5.0 · vacío si no aplica)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      max="5"
                      step="0.1"
                      placeholder="Ej. 4.5 (opcional)"
                      value={editRatingAvg}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw === "") {
                          setEditRatingAvg("");
                          return;
                        }
                        const num = parseFloat(raw);
                        if (!Number.isFinite(num)) return;
                        if (num > 5) {
                          setEditRatingAvg("5.0");
                        } else if (num < 0) {
                          setEditRatingAvg("");
                        } else {
                          setEditRatingAvg(raw);
                        }
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                    />
                    {(() => {
                      const previewNum = parseFloat(editRatingAvg);
                      const hasValid = editRatingAvg.trim() !== "" && Number.isFinite(previewNum) && previewNum >= 1 && previewNum <= 5;
                      return hasValid ? (
                        <div className="flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-700 px-3 py-2.5 rounded-xl shrink-0 font-black text-xs tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          <span>{previewNum.toFixed(1)}</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 text-slate-500 px-3 py-2.5 rounded-xl shrink-0 font-bold text-[11px]">
                          <span>Pendiente</span>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1 flex items-center gap-1">
                    <DollarSign className="w-3 h-3 text-emerald-600" />
                    <span>Tarifa Base Referencial (USD / noche)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={editBasePriceFrom}
                    onChange={(e) => {
                      const raw = parseFloat(e.target.value);
                      setEditBasePriceFrom(Number.isFinite(raw) && raw >= 0 ? raw : 0);
                    }}
                    placeholder="0 = Tarifa directa a consultar"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1 flex items-center gap-1">
                      <Navigation className="w-3 h-3 text-[#00C8D4]" />
                      <span>Latitud GPS</span>
                    </label>
                    <input
                      type="text"
                      value={editLatitude}
                      onChange={(e) => setEditLatitude(e.target.value)}
                      placeholder="Ej. 6.241100"
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1 flex items-center gap-1">
                      <Navigation className="w-3 h-3 text-[#9B00CC]" />
                      <span>Longitud GPS</span>
                    </label>
                    <input
                      type="text"
                      value={editLongitude}
                      onChange={(e) => setEditLongitude(e.target.value)}
                      placeholder="Ej. -62.851900"
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                    URL de Imagen Principal (Opcional)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={editPrimaryImage}
                      onChange={(e) => setEditPrimaryImage(e.target.value)}
                      placeholder="https://..."
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                    />
                    <label className="px-3.5 py-2.5 rounded-xl bg-[#FF0096] hover:bg-[#e00083] text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors shadow-xs">
                      {isUploadingEditPhoto ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Camera className="w-3.5 h-3.5" />
                      )}
                      <span>Subir Portada</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isUploadingEditPhoto}
                        onChange={handleUploadEditPrimaryPhoto}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Garantías / Insignias Operativas Clave */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-700">
                  Garantías / Insignias Operativas (Visibles en Tarjeta y Ficha)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    {
                      key: "has_power_plant" as const,
                      label: "Planta Eléctrica",
                      Icon: Zap,
                      activeBg: "#F59E0B"
                    },
                    {
                      key: "has_water_247" as const,
                      label: "Agua 24/7",
                      Icon: Droplets,
                      activeBg: "#00C8D4"
                    },
                    {
                      key: "has_starlink" as const,
                      label: "WiFi Starlink",
                      Icon: Wifi,
                      activeBg: "#9B00CC"
                    },
                    {
                      key: "is_pet_friendly" as const,
                      label: "Pet Friendly",
                      Icon: Dog,
                      activeBg: "#10B981"
                    }
                  ].map(({ key, label, Icon, activeBg }) => {
                    const active = editBadges[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          setEditBadges((prev) => ({ ...prev, [key]: !prev[key] }))
                        }
                        className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                          active
                            ? "bg-[#0e011f] text-white border-[#0e011f] shadow-xs"
                            : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                          style={{ backgroundColor: active ? activeBg : "#E2E8F0" }}
                        >
                          <Icon className={`w-3.5 h-3.5 ${active ? "text-white" : "text-slate-500"}`} />
                        </span>
                        <span className="text-[11px] font-black leading-tight">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pills / Etiquetas Secundarias de Servicios Clave (Máx. 9) */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-700">
                    Pills / Etiquetas Secundarias de Servicios Clave (Máx {MAX_KEY_SERVICE_PILLS})
                  </label>
                  <span
                    className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                      editPills.length >= MAX_KEY_SERVICE_PILLS
                        ? "bg-amber-100 text-amber-800 border border-amber-300"
                        : "bg-white text-slate-600 border border-slate-200"
                    }`}
                  >
                    {editPills.length} / {MAX_KEY_SERVICE_PILLS} seleccionadas
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Activa o desmarca hasta {MAX_KEY_SERVICE_PILLS} etiquetas oficiales o añade etiquetas personalizadas (máx. {EDIT_MAX_PILL_CHARS} caracteres c/u). Se sincronizan en la ficha, `/establecimientos` y el Home.
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {Array.from(
                    new Set([
                      ...DEFAULT_EDIT_PILL_SUGGESTIONS,
                      ...editCustomPillSuggestions,
                      ...editPills
                    ])
                  ).map((pill) => {
                    const isSelected = editPills.some(
                      (p) => p.toLowerCase() === pill.toLowerCase()
                    );
                    return (
                      <button
                        key={pill}
                        type="button"
                        onClick={() => toggleEditPill(pill)}
                        title={pill}
                        className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1 max-w-[190px] ${
                          isSelected
                            ? "bg-[#FF0096] text-white shadow-xs"
                            : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <span className="shrink-0">{isSelected ? "✓" : "+"}</span>
                        <span className="truncate">{pill}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2 pt-1">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={editCustomPillInput}
                      maxLength={EDIT_MAX_PILL_CHARS}
                      onChange={(e) => {
                        setEditCustomPillInput(e.target.value.slice(0, EDIT_MAX_PILL_CHARS));
                        if (editPillErrorMsg) setEditPillErrorMsg(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddEditCustomPill();
                        }
                      }}
                      placeholder="Escribe una etiqueta personalizada (máx. 24 car.)..."
                      className="w-full bg-white border border-slate-200 rounded-xl pl-3 pr-14 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#00C8D4]"
                    />
                    <span className="absolute right-2.5 top-2.5 text-[10px] font-bold text-slate-400 select-none">
                      {editCustomPillInput.length}/{EDIT_MAX_PILL_CHARS}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddEditCustomPill}
                    className="px-4 py-2 bg-[#0e011f] hover:bg-[#1a0533] text-white rounded-xl text-xs font-bold cursor-pointer shrink-0 transition-colors"
                  >
                    Añadir Pill
                  </button>
                </div>

                {editPillErrorMsg && (
                  <p className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>{editPillErrorMsg}</span>
                  </p>
                )}
              </div>

              {/* Extracto / Descripción Comercial Pública */}
              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                  Extracto / Descripción Comercial (Visible en Ficha y Tarjeta Pública)
                </label>
                <textarea
                  rows={3}
                  value={editShortDescription}
                  onChange={(e) => setEditShortDescription(e.target.value)}
                  placeholder="Describe los diferenciadores del establecimiento, ubicación y experiencia directa..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                />
              </div>

              {/* Galería de Fotos del Establecimiento (URLs o Supabase Storage) */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-[#9B00CC]" />
                    <span>Galería de Fotos ({editGalleryImages.length})</span>
                  </span>
                  <label className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#9B00CC] to-[#00C8D4] hover:opacity-95 text-white text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer transition-opacity shadow-xs">
                    {isUploadingEditPhoto ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Subiendo...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5" />
                        <span>+ Subir Fotos</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={isUploadingEditPhoto}
                      onChange={handleUploadEditGalleryPhotos}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={editGalleryUrlInput}
                    onChange={(e) => setEditGalleryUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddEditGalleryUrl();
                      }
                    }}
                    placeholder="Agregar URL de foto adicional a la galería (https://...)"
                    className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                  />
                  <button
                    type="button"
                    onClick={handleAddEditGalleryUrl}
                    className="px-3 py-2 rounded-xl bg-[#0e011f] hover:bg-[#1a0533] text-white text-xs font-black shrink-0 cursor-pointer transition-colors"
                  >
                    + URL
                  </button>
                </div>

                {editGalleryImages.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-1">
                    {editGalleryImages.map((url, idx) => {
                      const isPrimary = editPrimaryImage.trim() === url;
                      return (
                        <div
                          key={`${url}-${idx}`}
                          className={`relative rounded-xl overflow-hidden border aspect-video group bg-slate-200 ${
                            isPrimary ? "ring-2 ring-[#00C8D4] border-[#00C8D4]" : "border-slate-200"
                          }`}
                        >
                          <img
                            src={url}
                            alt={`Foto ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-[#0e011f]/65 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1 p-1">
                            <button
                              type="button"
                              onClick={() => setEditPrimaryImage(url)}
                              className="px-1.5 py-0.5 rounded bg-[#00C8D4] text-slate-950 text-[9px] font-black uppercase cursor-pointer"
                            >
                              {isPrimary ? "Portada" : "Usar"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveEditGalleryPhoto(url)}
                              className="p-1 rounded bg-rose-600 text-white cursor-pointer"
                              title="Quitar foto"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          {isPrimary && (
                            <span className="absolute top-1 left-1 bg-[#00C8D4] text-slate-950 text-[8px] font-black uppercase px-1.5 py-0.5 rounded shadow">
                              Portada
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                  Notas u Observaciones Administrativas
                </label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Añade notas operativas o comentarios de seguimiento comercial..."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#00C8D4]"
                />
              </div>
              </div>

              {/* Pie Fijo con Botones de Acción */}
              <div className="shrink-0 px-6 py-4 border-t border-slate-200 bg-white flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingReceipt(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingEdit ? "Guardando..." : "Guardar Cambios y Sincronizar"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast de Confirmación de Sincronización de Edición */}
      {editSyncToast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md rounded-2xl bg-[#0e011f] text-white border border-[#00C8D4]/50 shadow-2xl px-4 py-3.5 flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-500 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4 text-white" />
          </div>
          <p className="text-xs font-bold leading-snug">{editSyncToast}</p>
          <button
            type="button"
            onClick={() => setEditSyncToast(null)}
            className="text-slate-400 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Modal de Eliminación Definitiva con Doble Confirmación (Solo Admin Estricto) */}
      {deletingTarget && canDeleteAsStrictAdmin && (
        <div
          className="fixed inset-0 z-[9999] flex items-start sm:items-center justify-center p-4 pt-16 sm:pt-6 bg-[#0e011f]/85 backdrop-blur-md overflow-y-auto"
          onClick={closeDeleteModal}
        >
          <div
            className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border-2 border-rose-300 overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabecera */}
            <div className="bg-gradient-to-r from-[#0e011f] via-[#1a0533] to-[#2b0926] text-white p-5 sm:p-6 border-b-4 border-rose-500 relative">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={isDeletingRecord}
                className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
                title="Cancelar y cerrar"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="pr-10">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600 text-white text-[10px] font-black uppercase tracking-wider mb-2">
                  <Trash2 className="w-3 h-3" />
                  <span>Eliminación Definitiva · Solo Admin Estricto</span>
                </span>
                <h2
                  className="text-xl font-bold text-white leading-snug"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                >
                  Confirmar eliminación de Pre-Registro
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  Doble confirmación obligatoria para proteger el historial real de pre-registros.
                </p>
              </div>
            </div>

            {/* Cuerpo */}
            <div className="p-5 sm:p-6 space-y-4">
              {/* Ficha resumen del registro objetivo */}
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1.5 text-left">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-black text-rose-700 bg-rose-100 border border-rose-200 px-2.5 py-0.5 rounded-lg">
                    {deletingTarget.folio}
                  </span>
                  <span className="text-[11px] font-bold text-slate-500">
                    {deletingTarget.destinationName || deletingTarget.city || "Venezuela"}
                  </span>
                </div>
                <p className="text-sm font-black text-[#0f172a]">
                  {deletingTarget.establishmentTitle}
                </p>
                <p className="text-[11px] font-mono text-slate-500">
                  Slug: {deletingTarget.establishmentSlug || "—"}
                </p>
              </div>

              {/* Detección de ficha vinculada en public.establishments y cleanup de llaves foráneas */}
              <div className="rounded-2xl bg-amber-50/90 border border-amber-200 p-4 space-y-2.5 text-left">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-950 leading-relaxed space-y-1">
                    {loadingLinkedEstInfo ? (
                      <p className="font-bold flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />
                        Verificando ficha vinculada en <code>public.establishments</code>...
                      </p>
                    ) : deleteLinkedEstInfo ? (
                      <>
                        <p className="font-extrabold">
                          Se detectó una ficha vinculada en <code>public.establishments</code>:
                        </p>
                        <p className="font-mono text-[11px] bg-white/80 border border-amber-200 rounded-lg px-2.5 py-1 text-slate-800">
                          ID #{deleteLinkedEstInfo.id} · {deleteLinkedEstInfo.name} ({deleteLinkedEstInfo.slug})
                        </p>
                      </>
                    ) : (
                      <p className="font-semibold">
                        No se encontró una fila adicional en <code>public.establishments</code> para este folio. Se eliminará el pre-registro de <code>site_settings</code> y sus referencias comerciales asociadas.
                      </p>
                    )}
                  </div>
                </div>

                {deleteLinkedEstInfo && (
                  <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={deleteAlsoEstablishment}
                      onChange={(e) => setDeleteAlsoEstablishment(e.target.checked)}
                      disabled={isDeletingRecord}
                      className="mt-0.5 w-4 h-4 rounded border-amber-400 text-rose-600 focus:ring-rose-500"
                    />
                    <span className="text-[11px] font-bold text-amber-950 leading-snug">
                      Eliminar también la ficha #{deleteLinkedEstInfo.id} en{" "}
                      <code>public.establishments</code> haciendo limpieza previa segura de tablas
                      hijas (<code>establishment_images</code>, <code>rooms</code>,{" "}
                      <code>bookings</code>, <code>reviews</code>, <code>whatsapp_leads</code>, etc.)
                      para evitar errores de llave foránea.
                    </span>
                  </label>
                )}
              </div>

              {/* Paso 1: Casilla de confirmación irreversible */}
              <label className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200 cursor-pointer select-none text-left">
                <input
                  type="checkbox"
                  checked={deleteConfirmChecked}
                  onChange={(e) => setDeleteConfirmChecked(e.target.checked)}
                  disabled={isDeletingRecord}
                  className="mt-0.5 w-4 h-4 rounded border-rose-400 text-rose-600 focus:ring-rose-500"
                />
                <span className="text-xs font-bold text-rose-900 leading-snug">
                  Paso 1: Entiendo que esta eliminación es permanente, removerá el folio del panel y
                  no afecta los registros forenses inmutables (<code>security_audit_logs</code>).
                </span>
              </label>

              {/* Paso 2: Escribir el folio exacto */}
              <div className="space-y-1.5 text-left">
                <label className="block text-xs font-extrabold text-[#0f172a]">
                  Paso 2: Escribe el folio exacto{" "}
                  <span className="font-mono text-rose-700 select-all">{deletingTarget.folio}</span>{" "}
                  para habilitar el borrado:
                </label>
                <input
                  type="text"
                  value={deleteConfirmFolioInput}
                  onChange={(e) => setDeleteConfirmFolioInput(e.target.value)}
                  disabled={isDeletingRecord}
                  placeholder={deletingTarget.folio}
                  autoComplete="off"
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 focus:border-rose-500 focus:outline-none font-mono text-sm font-bold text-[#0f172a] bg-white"
                />
              </div>

              {deleteErrorMsg && (
                <div className="rounded-xl bg-rose-100 border border-rose-300 px-3.5 py-2.5 text-xs font-bold text-rose-900 flex items-start gap-2 text-left">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{deleteErrorMsg}</span>
                </div>
              )}

              {/* Botones de acción */}
              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeDeleteModal}
                  disabled={isDeletingRecord}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmPermanentDelete}
                  disabled={
                    isDeletingRecord ||
                    !deleteConfirmChecked ||
                    deleteConfirmFolioInput.trim().toUpperCase() !==
                      deletingTarget.folio.trim().toUpperCase()
                  }
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase tracking-wider inline-flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  {isDeletingRecord ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Eliminando...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      <span>Eliminar Definitivamente</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Comprobante Oficial con QR */}
      <PreRegistrationReceiptModal
        receipt={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />
    </div>
  );
}
