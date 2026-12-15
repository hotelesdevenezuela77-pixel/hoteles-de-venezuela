import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  Home as HomeIcon,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { isStrictAdminUser } from "@/config/adminAccess";
import { supabase } from "@/lib/supabase";
import { AdminTabBar } from "@/components/admin/AdminTabBar";
import type { Establishment } from "@/components/layout/EstablishmentCard";
import {
  consolidateAndDeduplicateEstablishments,
  getPreRegistrationInventoryStatus,
  isReceiptPubliclyListed,
  mapPublishedReceiptToPublicEstablishment,
  syncSalesStateFromSupabase,
} from "@/lib/salesDepartmentStore";
import {
  buildInitialConfigFromLegacyEstablishments,
  classifyEstablishmentBlock,
  createDefaultReportajesSeats,
  fetchHomePriorityConfig,
  HOME_PRIORITIES_SETTING_KEY,
  HOME_PRIORITY_BLOCKS_META,
  HOME_PRIORITY_SEATS_PER_BLOCK,
  HOME_PRIORITY_TOTAL_SEATS,
  type HomeBlockMeta,
  type HomePriorityBlockKey,
  type HomePrioritySeatEntry,
  type HomePrioritySeatsConfig,
  saveHomePriorityConfig,
} from "@/lib/homePrioritiesStore";
import { formatSafeBlogDate } from "@/lib/blogDate";

interface AdminCatalogEntry {
  id: number;
  slug: string;
  name: string;
  categoryName: string;
  categorySlug: string;
  destinationName: string;
  state: string;
  primaryImage: string;
  status: string;
  homepagePriority: number | null;
  blockKey: HomePriorityBlockKey;
  source: "catalogo" | "pre_registro" | "reportaje";
  inPreRegInventory: boolean;
  isPubliclyEnabledByPreReg: boolean;
  preRegFolio: string | null;
  readingTime?: number | null;
  formattedDate?: string | null;
  excerpt?: string | null;
}

interface SelectorModalState {
  blockKey: HomePriorityBlockKey;
  seatIndex: number; // 0..8
}

function getBlockIcon(blockKey: HomePriorityBlockKey) {
  if (blockKey === "hoteles") return Building2;
  if (blockKey === "posadas") return HomeIcon;
  if (blockKey === "reportajes") return BookOpen;
  return Compass;
}

export function AdminPrioridades() {
  const { user, profile, loading: authLoading } = useAuth();
  const [, nav] = useLocation();
  const qc = useQueryClient();

  const [activeBlockTab, setActiveBlockTab] = useState<"all" | HomePriorityBlockKey>("all");
  const [selectorModal, setSelectorModal] = useState<SelectorModalState | null>(null);
  const [modalSearch, setModalSearch] = useState("");
  const [confirmClearBlock, setConfirmClearBlock] = useState<HomePriorityBlockKey | null>(null);
  const [saveToast, setSaveToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!authLoading && !isStrictAdminUser(user, profile)) {
      nav("/hdv-acceso-llc2027");
    }
  }, [user, profile, authLoading, nav]);

  // 1. Cargar catálogo consolidado (establishments aprobados + Pre-Registros públicos + reportajes publicados)
  const { data: catalogData, isLoading: loadingCatalog } = useQuery<{
    entries: AdminCatalogEntry[];
    dbRows: Array<{ id: number; slug: string; homepagePriority: number | null }>;
  }>({
    queryKey: ["admin-priorities-catalog-v3"],
    queryFn: async () => {
      const [salesState, estRes, destRes, catRes, blogRes] = await Promise.all([
        syncSalesStateFromSupabase().catch(() => null),
        supabase
          .from("establishments")
          .select(
            `
            id, name, slug, status, is_featured, homepage_priority, city, state,
            categories (id, name, slug),
            destinations (id, name, slug, state),
            establishment_images (image_url, is_primary)
          `
          )
          .eq("status", "approved")
          .order("name", { ascending: true }),
        supabase.from("destinations").select("id, slug, name, state"),
        supabase.from("categories").select("id, slug, name"),
        supabase
          .from("blog_posts")
          .select("id, title, slug, excerpt, featured_image, published_at, created_at, updated_at, reading_time, status")
          .eq("status", "published")
          .order("id", { ascending: false }),
      ]);

      if (estRes.error) throw estRes.error;

      const destRows = (destRes.data || []) as Array<{
        id: number;
        slug: string;
        name: string;
        state: string;
      }>;
      const catRows = (catRes.data || []) as Array<{
        id: number;
        slug: string;
        name: string;
      }>;

      const dbRows: Array<{ id: number; slug: string; homepagePriority: number | null }> = [];
      const mappedDb: Establishment[] = (estRes.data || []).map((item: any) => {
        const primaryImg =
          item.establishment_images?.find((img: any) => img.is_primary)?.image_url ||
          item.establishment_images?.[0]?.image_url ||
          "";
        dbRows.push({
          id: item.id,
          slug: item.slug,
          homepagePriority: item.homepage_priority ?? null,
        });
        return {
          id: item.id,
          slug: item.slug,
          name: item.name,
          description: "",
          address: "",
          phone: "",
          whatsapp: "",
          website: "",
          category_name: item.categories?.name || "Otros",
          category_slug: item.categories?.slug || "",
          destination_name: item.destinations?.name || item.city || item.state || "Venezuela",
          destination_slug: item.destinations?.slug || "",
          primary_image: primaryImg,
          rating_avg: 0,
          review_count: 0,
          price_level: "",
          is_featured: Boolean(item.is_featured),
          homepage_priority: item.homepage_priority ?? null,
          services: "[]",
        } as Establishment;
      });

      const syncedReceipts = Array.isArray(salesState?.receipts) ? salesState.receipts : [];
      const mappedPreRegs: Establishment[] = syncedReceipts
        .filter(isReceiptPubliclyListed)
        .map((r) => mapPublishedReceiptToPublicEstablishment(r, destRows, catRows) as Establishment);

      const preRegSlugSet = new Set(mappedPreRegs.map((p) => p.slug));
      const consolidated = consolidateAndDeduplicateEstablishments([
        ...mappedDb,
        ...mappedPreRegs,
      ]);

      const establishmentEntries: AdminCatalogEntry[] = consolidated
        .map((est) => {
          const matchedDest = destRows.find(
            (d) =>
              d.slug === est.destination_slug ||
              d.name.toLowerCase() === (est.destination_name || "").toLowerCase()
          );
          const blockKey = classifyEstablishmentBlock(est);
          const preRegStatus = getPreRegistrationInventoryStatus(est, syncedReceipts);
          return {
            id: est.id,
            slug: est.slug,
            name: est.name,
            categoryName: est.category_name || "Establecimiento",
            categorySlug: est.category_slug || "",
            destinationName: est.destination_name || matchedDest?.name || "Venezuela",
            state: matchedDest?.state || est.destination_name || "Venezuela",
            primaryImage: est.primary_image || "",
            status: "approved",
            homepagePriority: est.homepage_priority ?? null,
            blockKey,
            source: (preRegSlugSet.has(est.slug) ? "pre_registro" : "catalogo") as "catalogo" | "pre_registro",
            inPreRegInventory: preRegStatus.inInventory,
            isPubliclyEnabledByPreReg: preRegStatus.isPubliclyEnabled,
            preRegFolio: preRegStatus.folio,
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name, "es"));

      const blogEntries: AdminCatalogEntry[] = ((blogRes.data || []) as any[])
        .filter((post) => Boolean(post?.slug && post?.title))
        .map((post) => {
          const safeDate = formatSafeBlogDate(post.published_at, post.created_at, post.updated_at);
          const readingMins = Number(post.reading_time) > 0 ? Number(post.reading_time) : 6;
          return {
            id: Number(post.id),
            slug: String(post.slug).trim(),
            name: String(post.title).trim(),
            categoryName: "Reportaje & Guía",
            categorySlug: "reportajes",
            destinationName: safeDate ? `${readingMins} min · ${safeDate}` : `${readingMins} min de lectura`,
            state: "Blog Editorial",
            primaryImage: String(post.featured_image || "").trim(),
            status: "published",
            homepagePriority: null,
            blockKey: "reportajes" as const,
            source: "reportaje" as const,
            inPreRegInventory: true,
            isPubliclyEnabledByPreReg: true,
            preRegFolio: null,
            readingTime: readingMins,
            formattedDate: safeDate,
            excerpt: String(post.excerpt || "").trim(),
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name, "es"));

      return { entries: [...establishmentEntries, ...blogEntries], dbRows };
    },
  });

  // 2. Cargar configuración 3×9 desde site_settings (con migración automática desde legacy)
  const { data: remoteSeatResult, isLoading: loadingSeats } = useQuery<{
    config: HomePrioritySeatsConfig;
    persistedInSettings: boolean;
  }>({
    queryKey: ["admin-home-priority-seats-v1", catalogData?.entries.length ?? 0],
    enabled: Boolean(catalogData),
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const existing = await fetchHomePriorityConfig();
      if (existing) {
        return { config: existing, persistedInSettings: true };
      }
      return {
        config: buildInitialConfigFromLegacyEstablishments(catalogData?.entries || []),
        persistedInSettings: false,
      };
    },
  });

  const [seatConfig, setSeatConfig] = useState<HomePrioritySeatsConfig | null>(null);
  const [hasPendingPublish, setHasPendingPublish] = useState<boolean>(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [bottomPublishStatus, setBottomPublishStatus] = useState<"idle" | "saved" | "error">("idle");
  const hasHydratedRef = useRef(false);
  const saveToastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (remoteSeatResult && !hasHydratedRef.current) {
      hasHydratedRef.current = true;
      setSeatConfig(remoteSeatResult.config);
      setHasPendingPublish(!remoteSeatResult.persistedInSettings);
      if (remoteSeatResult.persistedInSettings && remoteSeatResult.config.updatedAt) {
        setLastSavedAt(remoteSeatResult.config.updatedAt);
      }
    }
  }, [remoteSeatResult]);

  useEffect(() => {
    return () => {
      if (saveToastTimerRef.current) {
        window.clearTimeout(saveToastTimerRef.current);
      }
    };
  }, []);

  const entriesByBlockAndSlug = useMemo(() => {
    const map = new Map<string, AdminCatalogEntry>();
    for (const entry of catalogData?.entries || []) {
      map.set(`${entry.blockKey}:${entry.slug}`, entry);
    }
    return map;
  }, [catalogData?.entries]);

  const entriesByBlockAndId = useMemo(() => {
    const map = new Map<string, AdminCatalogEntry>();
    for (const entry of catalogData?.entries || []) {
      map.set(`${entry.blockKey}:${entry.id}`, entry);
    }
    return map;
  }, [catalogData?.entries]);

  const entriesBySlug = useMemo(() => {
    const map = new Map<string, AdminCatalogEntry>();
    for (const entry of catalogData?.entries || []) {
      if (!map.has(entry.slug)) map.set(entry.slug, entry);
    }
    return map;
  }, [catalogData?.entries]);

  const resolveSeatEntry = (
    blockKey: HomePriorityBlockKey,
    seat: HomePrioritySeatEntry | null
  ): AdminCatalogEntry | undefined => {
    if (!seat) return undefined;
    return (
      entriesByBlockAndSlug.get(`${blockKey}:${seat.slug}`) ||
      (typeof seat.id === "number" ? entriesByBlockAndId.get(`${blockKey}:${seat.id}`) : undefined) ||
      entriesBySlug.get(seat.slug)
    );
  };

  const persistMutation = useMutation({
    mutationFn: async ({
      nextConfig,
      mode,
    }: {
      nextConfig: HomePrioritySeatsConfig;
      mode: "auto" | "manual";
    }) => {
      const res = await saveHomePriorityConfig(nextConfig, catalogData?.dbRows);
      if (!res.ok) {
        throw new Error(res.error || "No se pudo guardar el mapa de puestos.");
      }
      return { savedConfig: { ...nextConfig, updatedAt: new Date().toISOString() }, mode };
    },
    onSuccess: ({ savedConfig, mode }) => {
      qc.setQueryData(
        ["admin-home-priority-seats-v1", catalogData?.entries.length ?? 0],
        { config: savedConfig, persistedInSettings: true }
      );
      qc.invalidateQueries({ queryKey: ["admin-establishments-all"] });
      setHasPendingPublish(false);
      setLastSavedAt(savedConfig.updatedAt);
      setBottomPublishStatus("saved");
      setSaveToast({
        type: "success",
        text:
          mode === "manual"
            ? "Orden guardado y publicado en el Home público correctamente."
            : "Cambio sincronizado en el mapa de puestos del Home público.",
      });
      if (saveToastTimerRef.current) window.clearTimeout(saveToastTimerRef.current);
      saveToastTimerRef.current = window.setTimeout(() => setSaveToast(null), 4500);
    },
    onError: (err: Error) => {
      setHasPendingPublish(true);
      setBottomPublishStatus("error");
      setSaveToast({
        type: "error",
        text: err.message || "Error guardando los puestos en Supabase.",
      });
    },
  });

  const commitConfigChange = (updater: (prev: HomePrioritySeatsConfig) => HomePrioritySeatsConfig) => {
    if (!seatConfig) return;
    const next = updater(seatConfig);
    setSeatConfig(next);
    setHasPendingPublish(true);
    setBottomPublishStatus("idle");
    persistMutation.mutate({ nextConfig: next, mode: "auto" });
  };

  const handleExplicitPublishToHome = () => {
    if (!seatConfig) return;
    const configToPublish: HomePrioritySeatsConfig = {
      ...seatConfig,
      updatedAt: new Date().toISOString(),
      blockConfigured: {
        hoteles:
          seatConfig.blockConfigured.hoteles || seatConfig.blocks.hoteles.some(Boolean),
        posadas:
          seatConfig.blockConfigured.posadas || seatConfig.blocks.posadas.some(Boolean),
        complejos_servicios:
          seatConfig.blockConfigured.complejos_servicios ||
          seatConfig.blocks.complejos_servicios.some(Boolean),
        reportajes:
          seatConfig.blockConfigured.reportajes || seatConfig.blocks.reportajes.some(Boolean),
      },
    };
    setSeatConfig(configToPublish);
    setBottomPublishStatus("idle");
    persistMutation.mutate({ nextConfig: configToPublish, mode: "manual" });
  };

  const handleAssignSeat = (
    blockKey: HomePriorityBlockKey,
    seatIndex: number,
    entry: AdminCatalogEntry
  ) => {
    if (blockKey !== "reportajes" && !entry.isPubliclyEnabledByPreReg) {
      setSaveToast({
        type: "error",
        text: `"${entry.name}" no está habilitado en el inventario de Pre-Registro y no puede publicarse en la portada.`,
      });
      return;
    }
    commitConfigChange((prev) => {
      const nextBlock = [...prev.blocks[blockKey]];
      // Garantizar sin duplicados dentro del mismo bloque
      const existingIdx = nextBlock.findIndex((s) => s?.slug === entry.slug);
      if (existingIdx !== -1 && existingIdx !== seatIndex) {
        return prev;
      }
      const seatEntry: HomePrioritySeatEntry = {
        slug: entry.slug,
        id: entry.id,
        name: entry.name,
        categorySlug: entry.categorySlug,
        categoryName: entry.categoryName,
      };
      nextBlock[seatIndex] = seatEntry;
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        blockConfigured: {
          ...prev.blockConfigured,
          [blockKey]: true,
        },
        blocks: {
          ...prev.blocks,
          [blockKey]: nextBlock,
        },
      };
    });
    setSelectorModal(null);
    setModalSearch("");
  };

  const handleReleaseSeat = (blockKey: HomePriorityBlockKey, seatIndex: number) => {
    commitConfigChange((prev) => {
      const nextBlock = [...prev.blocks[blockKey]];
      nextBlock[seatIndex] = null;
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        blockConfigured: {
          ...prev.blockConfigured,
          [blockKey]: true,
        },
        blocks: {
          ...prev.blocks,
          [blockKey]: nextBlock,
        },
      };
    });
  };

  const handleSwapSeat = (
    blockKey: HomePriorityBlockKey,
    seatIndex: number,
    direction: -1 | 1
  ) => {
    const targetIndex = seatIndex + direction;
    if (targetIndex < 0 || targetIndex >= HOME_PRIORITY_SEATS_PER_BLOCK) return;
    commitConfigChange((prev) => {
      const nextBlock = [...prev.blocks[blockKey]];
      const temp = nextBlock[seatIndex];
      nextBlock[seatIndex] = nextBlock[targetIndex];
      nextBlock[targetIndex] = temp;
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        blockConfigured: {
          ...prev.blockConfigured,
          [blockKey]: true,
        },
        blocks: {
          ...prev.blocks,
          [blockKey]: nextBlock,
        },
      };
    });
  };

  const handleClearBlock = (blockKey: HomePriorityBlockKey) => {
    commitConfigChange((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      blockConfigured: {
        ...prev.blockConfigured,
        [blockKey]: true,
      },
      blocks: {
        ...prev.blocks,
        [blockKey]: Array.from({ length: HOME_PRIORITY_SEATS_PER_BLOCK }, () => null),
      },
    }));
    setConfirmClearBlock(null);
  };

  const handleRestoreDefaultReportajes = () => {
    commitConfigChange((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      blockConfigured: {
        ...prev.blockConfigured,
        reportajes: true,
      },
      blocks: {
        ...prev.blocks,
        reportajes: createDefaultReportajesSeats(),
      },
    }));
  };

  // Estadísticas de ocupación (X / 36 puestos ocupados)
  const occupancyStats = useMemo(() => {
    const countValidInBlock = (blockKey: HomePriorityBlockKey) => {
      const seats = seatConfig?.blocks[blockKey] || [];
      return seats.filter((s) => Boolean(resolveSeatEntry(blockKey, s))).length;
    };
    const hoteles = countValidInBlock("hoteles");
    const posadas = countValidInBlock("posadas");
    const complejos_servicios = countValidInBlock("complejos_servicios");
    const reportajes = countValidInBlock("reportajes");
    return {
      hoteles,
      posadas,
      complejos_servicios,
      reportajes,
      total: hoteles + posadas + complejos_servicios + reportajes,
    };
  }, [seatConfig, entriesByBlockAndSlug, entriesByBlockAndId, entriesBySlug]);

  const availablePoolCounts = useMemo(() => {
    const counts: Record<HomePriorityBlockKey, number> = {
      hoteles: 0,
      posadas: 0,
      complejos_servicios: 0,
      reportajes: 0,
    };
    for (const e of catalogData?.entries || []) {
      if (e.blockKey === "reportajes" || e.isPubliclyEnabledByPreReg) {
        counts[e.blockKey]++;
      }
    }
    return counts;
  }, [catalogData?.entries]);

  const modalBlockMeta = useMemo(
    () =>
      selectorModal
        ? HOME_PRIORITY_BLOCKS_META.find((b) => b.key === selectorModal.blockKey) || null
        : null,
    [selectorModal]
  );

  const modalCandidates = useMemo(() => {
    if (!selectorModal) return [];
    const q = modalSearch.trim().toLowerCase();
    return (catalogData?.entries || [])
      .filter((entry) => {
        if (entry.blockKey !== selectorModal.blockKey) return false;
        if (!q) return true;
        return (
          entry.name.toLowerCase().includes(q) ||
          entry.slug.toLowerCase().includes(q) ||
          entry.destinationName.toLowerCase().includes(q) ||
          entry.state.toLowerCase().includes(q) ||
          entry.categoryName.toLowerCase().includes(q) ||
          (entry.excerpt && entry.excerpt.toLowerCase().includes(q)) ||
          (entry.preRegFolio && entry.preRegFolio.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (a.isPubliclyEnabledByPreReg !== b.isPubliclyEnabledByPreReg) {
          return a.isPubliclyEnabledByPreReg ? -1 : 1;
        }
        return a.name.localeCompare(b.name, "es");
      });
  }, [selectorModal, modalSearch, catalogData?.entries]);

  const visibleBlocks = useMemo(
    () =>
      activeBlockTab === "all"
        ? HOME_PRIORITY_BLOCKS_META
        : HOME_PRIORITY_BLOCKS_META.filter((b) => b.key === activeBlockTab),
    [activeBlockTab]
  );

  const loading = loadingCatalog || loadingSeats || !seatConfig;

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-10 h-10 text-[#FF0096] animate-spin" />
        <p className="text-slate-500 text-xs font-bold">Verificando credenciales de seguridad...</p>
      </div>
    );
  }

  return (
    <div className="w-full bg-slate-50 text-[#1e293b] pb-16">
      {/* Cabecera Corporativa HDV */}
      <div
        className="relative overflow-hidden py-8"
        style={{ background: "linear-gradient(135deg, #0e011f 0%, #1a0533 100%)" }}
      >
        <div
          className="absolute top-0 right-0 w-72 h-72 rounded-full blur-3xl opacity-15 pointer-events-none"
          style={{ background: "#FF0096" }}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-lg"
              style={{ backgroundColor: "#FF0096" }}
            >
              <ArrowUpDown className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#00C8D4]">
                Mapa de Puestos del Home · 4 Bloques × 9 Puestos
              </p>
              <h1 className="text-2xl font-extrabold text-white tracking-tight">
                Prioridades de Carga en Portada
              </h1>
              <p className="text-slate-300 text-xs mt-0.5">
                Selecciona, ordena o libera los puestos exactos (#1 al #9) de cada bloque del Home público.
              </p>
            </div>
          </div>

          {/* Resumen Superior de Ocupación (X / 27 puestos ocupados) */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="px-4 py-2.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm flex items-center gap-3">
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: "#00C8D4" }}
              >
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-base font-black text-white leading-none">
                  {occupancyStats.total} / {HOME_PRIORITY_TOTAL_SEATS}
                </p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300 mt-0.5">
                  Puestos ocupados
                </p>
              </div>
            </div>

            {persistMutation.isPending && (
              <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#00C8D4]/20 border border-[#00C8D4]/40 text-xs font-bold text-[#00C8D4]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Guardando...
              </span>
            )}
          </div>
        </div>
      </div>

      <AdminTabBar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-6">
        {/* Toast de confirmación / error */}
        {saveToast && (
          <div
            className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 text-xs font-bold shadow-xs ${
              saveToast.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-rose-50 border-rose-200 text-rose-900"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div
                className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: saveToast.type === "success" ? "#10B981" : "#FF0096",
                }}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-white" />
              </div>
              <span>{saveToast.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setSaveToast(null)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Resumen interactivo de los 4 bloques y filtro de vista */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <button
            type="button"
            onClick={() => setActiveBlockTab("all")}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
              activeBlockTab === "all"
                ? "bg-[#0e011f] text-white border-[#0e011f] shadow-md"
                : "bg-white text-[#1e293b] border-slate-200 hover:border-slate-300"
            }`}
          >
            <div>
              <p
                className={`text-[10px] font-black uppercase tracking-wider ${
                  activeBlockTab === "all" ? "text-[#00C8D4]" : "text-slate-400"
                }`}
              >
                Vista Completa
              </p>
              <p className="text-sm font-black mt-0.5">Los 4 Bloques</p>
              <p
                className={`text-[11px] font-semibold mt-1 ${
                  activeBlockTab === "all" ? "text-slate-300" : "text-slate-500"
                }`}
              >
                {occupancyStats.total} de {HOME_PRIORITY_TOTAL_SEATS} ocupados
              </p>
            </div>
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: "#00C8D4" }}
            >
              <Sparkles className="w-4 h-4 text-white" />
            </div>
          </button>

          {HOME_PRIORITY_BLOCKS_META.map((block) => {
            const IconComp = getBlockIcon(block.key);
            const occupied = occupancyStats[block.key];
            const isSelected = activeBlockTab === block.key;
            return (
              <button
                key={block.key}
                type="button"
                onClick={() => setActiveBlockTab(block.key)}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                  isSelected
                    ? "bg-[#0e011f] text-white border-[#0e011f] shadow-md"
                    : "bg-white text-[#1e293b] border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="min-w-0 pr-2">
                  <p
                    className={`text-[10px] font-black uppercase tracking-wider ${
                      isSelected ? "text-[#00C8D4]" : "text-slate-400"
                    }`}
                  >
                    Bloque {block.number}
                  </p>
                  <p className="text-sm font-black truncate mt-0.5">{block.shortTitle}</p>
                  <p
                    className={`text-[11px] font-semibold mt-1 ${
                      isSelected ? "text-slate-300" : "text-slate-500"
                    }`}
                  >
                    {occupied} / 9 puestos · {availablePoolCounts[block.key]} disp.
                  </p>
                </div>
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: block.accentHex }}
                >
                  <IconComp className="w-4 h-4 text-white" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Mapa Visual de los 3 Bloques × 9 Puestos */}
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-3xl py-14 text-center shadow-xs">
            <Loader2 className="w-10 h-10 animate-spin text-[#FF0096] mx-auto mb-3" />
            <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">
              Cargando mapa de puestos y establecimientos...
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {visibleBlocks.map((block: HomeBlockMeta) => {
              const IconComp = getBlockIcon(block.key);
              const seats = seatConfig.blocks[block.key];
              const occupiedCount = occupancyStats[block.key];

              return (
                <section
                  key={block.key}
                  className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden flex flex-col h-auto"
                >
                  {/* Barra superior del Bloque */}
                  <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70 shrink-0">
                    <div className="flex items-start sm:items-center gap-3.5">
                      <div
                        className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-xs"
                        style={{ backgroundColor: block.accentHex }}
                      >
                        <IconComp className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full text-white"
                            style={{ backgroundColor: block.accentHex }}
                          >
                            Bloque {block.number}
                          </span>
                          <span className="text-[11px] font-bold text-slate-600 bg-white border border-slate-200 px-2.5 py-0.5 rounded-full">
                            {occupiedCount} / {HOME_PRIORITY_SEATS_PER_BLOCK} puestos ocupados
                          </span>
                        </div>
                        <h2 className="text-lg font-black text-[#0e011f] mt-1">
                          {block.title}
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {block.allowedDescription}. En el Home se renderizan únicamente los puestos ocupados (sin tarjetas vacías).
                        </p>
                      </div>
                    </div>

                    {/* Botón discreto para vaciar el bloque (y restaurar sugeridos en Reportajes) */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {block.key === "reportajes" && (
                        <button
                          type="button"
                          disabled={persistMutation.isPending}
                          onClick={handleRestoreDefaultReportajes}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-300/60 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          title="Precargar los 9 reportajes recomendados con fotografía turística"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                          Precargar 9 sugeridos
                        </button>
                      )}
                      {confirmClearBlock === block.key ? (
                        <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-xl">
                          <span className="text-[11px] font-bold text-rose-800">
                            ¿Vaciar los 9 puestos?
                          </span>
                          <button
                            type="button"
                            onClick={() => handleClearBlock(block.key)}
                            className="px-2.5 py-1 rounded-lg bg-[#FF0096] text-white text-[11px] font-black cursor-pointer hover:opacity-90"
                          >
                            Sí, vaciar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmClearBlock(null)}
                            className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 text-[11px] font-bold cursor-pointer hover:bg-slate-50"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={occupiedCount === 0 || persistMutation.isPending}
                          onClick={() => setConfirmClearBlock(block.key)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-xs font-bold text-slate-500 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Vaciar bloque
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Grilla 3×3 estilo Mapa de Puestos de Avión (#1 al #9) */}
                  <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch content-start auto-rows-max">
                    {seats.map((seat, idx) => {
                      const seatNumber = idx + 1;
                      const isReportajeBlock = block.key === "reportajes";
                      const resolved = resolveSeatEntry(block.key, seat);

                      if (!seat || !resolved) {
                        return (
                          <button
                            key={`${block.key}-seat-${seatNumber}`}
                            type="button"
                            onClick={() => {
                              setModalSearch("");
                              setSelectorModal({ blockKey: block.key, seatIndex: idx });
                            }}
                            className="group min-h-[168px] rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 hover:bg-cyan-50/40 hover:border-[#00C8D4] p-4 flex flex-col justify-between text-left transition-all cursor-pointer"
                          >
                            <div className="flex items-center justify-between w-full">
                              <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-black text-[#0e011f] font-mono">
                                Puesto #{seatNumber}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-full bg-slate-200/70 text-slate-600 text-[10px] font-black uppercase tracking-wider">
                                Disponible
                              </span>
                            </div>

                            <div className="my-3 flex flex-col items-center justify-center text-center">
                              <div
                                className="w-10 h-10 rounded-xl flex items-center justify-center mb-2 transition-transform group-hover:scale-105"
                                style={{ backgroundColor: isReportajeBlock ? "#D4AF37" : "#00C8D4" }}
                              >
                                <Plus className="w-5 h-5 text-white" />
                              </div>
                              <p className="text-xs font-bold text-[#0e011f]">
                                {isReportajeBlock ? "Asignar reportaje" : "Asignar establecimiento"}
                              </p>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                Clic para elegir en Bloque {block.number}
                              </p>
                            </div>
                          </button>
                        );
                      }

                      return (
                        <div
                          key={`${block.key}-seat-${seatNumber}`}
                          className="min-h-[168px] rounded-2xl border border-slate-200 bg-white shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
                        >
                          {/* Franja superior de color del bloque */}
                          <div
                            className="h-1.5 w-full"
                            style={{ backgroundColor: block.accentHex }}
                          />

                          <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                            {/* Cabecera del puesto */}
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="px-2.5 py-1 rounded-lg text-xs font-black text-white font-mono shadow-xs"
                                style={{ backgroundColor: "#0e011f" }}
                              >
                                Puesto #{seatNumber}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold truncate max-w-[140px]">
                                {resolved.categoryName}
                              </span>
                            </div>

                            {isReportajeBlock ? (
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200/80 text-amber-900 text-[10px] font-black w-fit">
                                <CheckCircle2 className="w-3 h-3 text-[#D4AF37] shrink-0" />
                                <span>
                                  Reportaje Publicado{resolved.readingTime ? ` · ${resolved.readingTime} min` : ""}
                                </span>
                              </div>
                            ) : resolved.isPubliclyEnabledByPreReg ? (
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-black w-fit">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                                <span>
                                  En Pre-Registro{resolved.preRegFolio ? ` · ${resolved.preRegFolio}` : ""}
                                </span>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-black w-fit">
                                <AlertCircle className="w-3 h-3 text-rose-600 shrink-0" />
                                <span>Sin Pre-Registro · No visible en Home</span>
                              </div>
                            )}

                            {/* Contenido: Miniatura + Nombre + Ciudad / Fecha */}
                            <div className="flex items-center gap-3">
                              <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center">
                                {resolved.primaryImage ? (
                                  <img
                                    src={resolved.primaryImage}
                                    alt={resolved.name}
                                    className="w-full h-full object-cover"
                                    loading="lazy"
                                  />
                                ) : (
                                  <div
                                    className="w-full h-full flex items-center justify-center"
                                    style={{ backgroundColor: block.accentHex }}
                                  >
                                    <IconComp className="w-5 h-5 text-white" />
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-black text-[#0e011f] leading-snug line-clamp-2">
                                  {resolved.name}
                                </p>
                                <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1 mt-1 truncate">
                                  {isReportajeBlock ? (
                                    <Calendar className="w-3 h-3 text-[#D4AF37] shrink-0" />
                                  ) : (
                                    <MapPin className="w-3 h-3 text-[#00C8D4] shrink-0" />
                                  )}
                                  <span className="truncate">
                                    {isReportajeBlock
                                      ? resolved.formattedDate || `${resolved.readingTime || 6} min de lectura`
                                      : resolved.destinationName}
                                  </span>
                                </p>
                              </div>
                            </div>

                            {/* Controles rápidos: Mover, Cambiar, Liberar */}
                            <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-1.5">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0 || persistMutation.isPending}
                                  onClick={() => handleSwapSeat(block.key, idx, -1)}
                                  className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                                  title="Mover al puesto anterior"
                                  aria-label={`Mover ${resolved.name} al puesto anterior`}
                                >
                                  <ArrowLeft className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    idx === HOME_PRIORITY_SEATS_PER_BLOCK - 1 ||
                                    persistMutation.isPending
                                  }
                                  onClick={() => handleSwapSeat(block.key, idx, 1)}
                                  className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                                  title="Mover al puesto siguiente"
                                  aria-label={`Mover ${resolved.name} al puesto siguiente`}
                                >
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={persistMutation.isPending}
                                  onClick={() => {
                                    setModalSearch("");
                                    setSelectorModal({ blockKey: block.key, seatIndex: idx });
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-white cursor-pointer hover:opacity-90 transition-opacity"
                                  style={{ backgroundColor: "#00C8D4" }}
                                >
                                  <RefreshCw className="w-3 h-3" />
                                  Cambiar
                                </button>
                                <button
                                  type="button"
                                  disabled={persistMutation.isPending}
                                  onClick={() => handleReleaseSeat(block.key, idx)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer transition-colors"
                                  title="Liberar puesto"
                                >
                                  <X className="w-3 h-3" />
                                  Liberar
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}

            {/* BARRA FINAL DE CONFIRMACIÓN Y PUBLICACIÓN EXPLÍCITA EN EL HOME */}
            <div
              className="rounded-3xl p-5 sm:p-6 shadow-lg border border-white/10 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              style={{
                background: "linear-gradient(135deg, #0e011f 0%, #1a0533 100%)",
              }}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-md"
                  style={{
                    backgroundColor:
                      bottomPublishStatus === "error"
                        ? "#FF0096"
                        : bottomPublishStatus === "saved" && !hasPendingPublish
                          ? "#10B981"
                          : "#00C8D4",
                  }}
                >
                  {persistMutation.isPending ? (
                    <Loader2 className="w-5 h-5 text-white animate-spin" />
                  ) : bottomPublishStatus === "error" ? (
                    <AlertCircle className="w-5 h-5 text-white" />
                  ) : bottomPublishStatus === "saved" && !hasPendingPublish ? (
                    <CheckCircle2 className="w-5 h-5 text-white" />
                  ) : (
                    <Save className="w-5 h-5 text-white" />
                  )}
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-black text-white">
                      Guardar y Aplicar Orden en Home
                    </h3>
                    {persistMutation.isPending ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#00C8D4]/20 text-[#00C8D4] border border-[#00C8D4]/40">
                        Sincronizando...
                      </span>
                    ) : bottomPublishStatus === "error" ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#FF0096]/20 text-[#FF0096] border border-[#FF0096]/40">
                        Error al guardar
                      </span>
                    ) : hasPendingPublish ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400/20 text-amber-300 border border-amber-400/40">
                        Pendiente de publicar
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                        Aplicado en Home
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    Bloque 1 (Hoteles): <strong className="text-white">{occupancyStats.hoteles}/9</strong> ·{" "}
                    Bloque 2 (Posadas): <strong className="text-white">{occupancyStats.posadas}/9</strong> ·{" "}
                    Bloque 3 (Complejos): <strong className="text-white">{occupancyStats.complejos_servicios}/9</strong> ·{" "}
                    Bloque 4 (Reportajes): <strong className="text-[#D4AF37]">{occupancyStats.reportajes}/9</strong>
                  </p>

                  <p className="text-[11px] text-slate-400">
                    Clave Supabase:{" "}
                    <code className="text-[#00C8D4] font-mono">{HOME_PRIORITIES_SETTING_KEY}</code>
                    {lastSavedAt
                      ? ` · Última publicación: ${new Date(lastSavedAt).toLocaleTimeString("es-VE", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}`
                      : " · Pulsa el botón para publicar este mapa en hotelesdevenezuela.com"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#00C8D4]" />
                  Ver Home en Vivo
                </a>

                <button
                  type="button"
                  disabled={persistMutation.isPending || !seatConfig}
                  onClick={handleExplicitPublishToHome}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-black text-white shadow-lg hover:opacity-95 disabled:opacity-60 cursor-pointer transition-all"
                  style={{
                    background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)",
                  }}
                >
                  {persistMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>Guardando Orden...</span>
                    </>
                  ) : bottomPublishStatus === "saved" && !hasPendingPublish ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-white" />
                      <span>Guardar Orden / Publicar en Home</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 text-white" />
                      <span>Guardar Orden / Publicar en Home</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL SELECTOR DE ESTABLECIMIENTO POR BLOQUE (FILTRADO Y SIN DUPLICADOS) */}
      {selectorModal && modalBlockMeta && seatConfig && (
        <div
          className="fixed inset-0 z-50 bg-[#0e011f]/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectorModal(null)}
        >
          <div
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header del selector */}
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: modalBlockMeta.accentHex }}
                >
                  {(() => {
                    const IconComp = getBlockIcon(modalBlockMeta.key);
                    return <IconComp className="w-5 h-5 text-white" />;
                  })()}
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Bloque {modalBlockMeta.number} · {modalBlockMeta.shortTitle}
                  </p>
                  <h3 className="text-base font-black text-[#0e011f] truncate">
                    Seleccionar Puesto #{selectorModal.seatIndex + 1}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectorModal(null)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
                aria-label="Cerrar selector"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Buscador interno */}
            <div className="p-4 border-b border-slate-100 bg-white">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={modalSearch}
                  onChange={(e) => setModalSearch(e.target.value)}
                  placeholder={
                    modalBlockMeta.key === "reportajes"
                      ? "Buscar reportaje publicado por título, extracto o slug..."
                      : `Buscar en ${modalBlockMeta.shortTitle} por nombre, destino o categoría...`
                  }
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm text-[#0f172a] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/40 focus:border-[#00C8D4]"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                {modalBlockMeta.allowedDescription}. Los elementos ya asignados en otro puesto de este bloque aparecen bloqueados para evitar duplicados.
              </p>
            </div>

            {/* Lista filtrada */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {modalCandidates.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm font-bold text-[#0e011f]">
                    {modalBlockMeta.key === "reportajes"
                      ? "No se encontraron reportajes publicados con ese filtro"
                      : "No se encontraron establecimientos disponibles para este bloque"}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {modalBlockMeta.key === "reportajes"
                      ? "Prueba con otro término de búsqueda o verifica que el artículo esté publicado."
                      : "Prueba con otro término de búsqueda o verifica la categoría del establecimiento."}
                  </p>
                </div>
              ) : (
                modalCandidates.map((candidate) => {
                  const isReportajeCandidate = modalBlockMeta.key === "reportajes";
                  const blockSeats = seatConfig.blocks[selectorModal.blockKey];
                  const existingSeatIndex = blockSeats.findIndex(
                    (s) => s?.slug === candidate.slug
                  );
                  const isCurrentSeat = existingSeatIndex === selectorModal.seatIndex;
                  const isAlreadyInOtherSeat =
                    existingSeatIndex !== -1 && existingSeatIndex !== selectorModal.seatIndex;
                  const isBlockedNoPreReg = !isReportajeCandidate && !candidate.isPubliclyEnabledByPreReg;

                  return (
                    <button
                      key={`${candidate.blockKey}-${candidate.slug}`}
                      type="button"
                      disabled={isAlreadyInOtherSeat || isBlockedNoPreReg}
                      onClick={() =>
                        handleAssignSeat(
                          selectorModal.blockKey,
                          selectorModal.seatIndex,
                          candidate
                        )
                      }
                      className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between gap-3 transition-all ${
                        isCurrentSeat
                          ? "border-[#00C8D4] bg-cyan-50/60"
                          : isBlockedNoPreReg
                            ? "border-rose-100 bg-rose-50/40 opacity-65 cursor-not-allowed"
                            : isAlreadyInOtherSeat
                              ? "border-slate-100 bg-slate-50 opacity-55 cursor-not-allowed"
                              : "border-slate-200 bg-white hover:border-[#FF0096] hover:bg-pink-50/30 cursor-pointer"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center">
                          {candidate.primaryImage ? (
                            <img
                              src={candidate.primaryImage}
                              alt={candidate.name}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          ) : isReportajeCandidate ? (
                            <BookOpen className="w-5 h-5 text-[#D4AF37]" />
                          ) : (
                            <Building2 className="w-5 h-5 text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-black text-[#0e011f] line-clamp-1">
                              {candidate.name}
                            </p>
                            {isReportajeCandidate ? (
                              <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[9px] font-black">
                                Publicado
                              </span>
                            ) : candidate.isPubliclyEnabledByPreReg ? (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9px] font-black">
                                Pre-Registro{candidate.preRegFolio ? ` · ${candidate.preRegFolio}` : ""}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[9px] font-black">
                                Sin Pre-Registro
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-slate-500 font-semibold">
                            <span className="inline-flex items-center gap-1">
                              {isReportajeCandidate ? (
                                <Clock className="w-3 h-3 text-[#D4AF37]" />
                              ) : (
                                <MapPin className="w-3 h-3 text-[#00C8D4]" />
                              )}
                              {candidate.destinationName}
                            </span>
                            <span>·</span>
                            <span>{candidate.categoryName}</span>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isBlockedNoPreReg ? (
                          <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black uppercase">
                            Bloqueado
                          </span>
                        ) : isCurrentSeat ? (
                          <span className="px-2.5 py-1 rounded-full bg-[#00C8D4] text-white text-[10px] font-black uppercase">
                            Actual
                          </span>
                        ) : isAlreadyInOtherSeat ? (
                          <span className="px-2.5 py-1 rounded-full bg-slate-200 text-slate-600 text-[10px] font-black uppercase font-mono">
                            En Puesto #{existingSeatIndex + 1}
                          </span>
                        ) : (
                          <span
                            className="px-3 py-1.5 rounded-xl text-white text-xs font-black"
                            style={{ backgroundColor: modalBlockMeta.accentHex }}
                          >
                            Asignar
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
