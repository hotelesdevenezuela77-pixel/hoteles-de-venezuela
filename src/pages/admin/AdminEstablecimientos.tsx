import { useAuth } from "@/lib/auth";
import { Link, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { AdminTabBar } from "@/components/admin/AdminTabBar";
import { PropertyRegistrationSelectorModal } from "@/components/admin/PropertyRegistrationSelectorModal";
import {
  PlusCircle, Search, Building2, Eye, Edit2, Trash2,
  Star, Award, Calendar, Megaphone, MessageSquare,
  CheckCircle, Clock, XCircle, MapPin, Mail, Loader2, Sparkles, ShieldCheck, ShieldAlert
} from "lucide-react";
import {
  FEATURED_CARD_MIN_RATING,
  type FeaturedCardExceptionsConfig,
  fetchFeaturedCardExceptions,
  getNormalizedEstablishmentRating,
  hasExplicitFeaturedCardException,
  shouldRenderFeaturedCardStyle,
  toggleFeaturedCardException,
} from "@/lib/featuredCardPolicy";
import {
  getPreRegistrationInventoryStatus,
  getSalesReceipts,
  isReceiptPubliclyListed,
  isReceiptSuspendedForDelinquency,
  republishEstablishmentAfterPayment,
  resolveClientWorkflowStatus,
  resolveConsistentEstablishmentSlug,
  suspendEstablishmentForDelinquency,
  syncSalesStateFromSupabase,
} from "@/lib/salesDepartmentStore";

type EstLifecycleState = "verificado" | "en_preregistro" | "sin_preregistro";

interface AdminEst {
  id: number;
  rowKey: string;
  isPreRegOnly: boolean;
  name: string;
  slug: string;
  status: string;
  isFeatured: boolean | null;
  hasHdvSeal: boolean | null;
  hasReservationsEnabled: boolean | null;
  isAdsEnabled: boolean | null;
  membershipTier: string | null;
  city: string | null;
  state: string | null;
  phone: string | null;
  whatsapp: string | null;
  ownerEmail: string;
  ratingAvg: number | null;
  reviewCount: number | null;
  createdAt: string | null;
  categoryName: string | null;
  destinationName: string | null;
  inPreRegInventory: boolean;
  isPubliclyEnabledByPreReg: boolean;
  isSuspendedForDelinquency: boolean;
  preRegFolio: string | null;
  preRegWorkflowStatus: string | null;
  lifecycleState: EstLifecycleState;
}

const C = { fucsia: "#FF0096" };

const STATUS_NEXT: Record<string, string> = {
  approved: "pending",
  pending: "rejected",
  rejected: "approved",
  suspended_morosidad: "approved",
};

const STATUS_STYLE: Record<string, { bg: string; color: string; border: string; label: string; Icon: typeof CheckCircle }> = {
  approved:            { bg: "#F0FDF4", color: "#16A34A", border: "#BBF7D0", label: "Aprobado",                  Icon: CheckCircle },
  pending:             { bg: "#FFFBEB", color: "#D97706", border: "#FDE68A", label: "Pendiente",                 Icon: Clock       },
  rejected:            { bg: "#FEF2F2", color: "#DC2626", border: "#FECACA", label: "Rechazado",                 Icon: XCircle     },
  suspended_morosidad: { bg: "#FFF1F2", color: "#BE123C", border: "#FECDD3", label: "Fuera del Aire · Morosidad", Icon: ShieldAlert },
};

const STATUS_TABS = [
  { id: "",                    label: "Todos"                      },
  { id: "pending",             label: "Pendientes"                 },
  { id: "approved",            label: "Aprobados"                  },
  { id: "suspended_morosidad", label: "Morosidad / Fuera del Aire" },
  { id: "rejected",            label: "Rechazados"                 },
];

function FeaturePill({
  active, activeColor, activeBg, icon: Icon, label, onClick, disabled,
}: {
  active: boolean; activeColor: string; activeBg: string;
  icon: typeof Star; label: string; onClick: () => void; disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all hover:scale-101 border cursor-pointer disabled:opacity-40"
      style={{
        background: active ? activeBg : "#F1F5F9",
        color: active ? activeColor : "#94A3B8",
        borderColor: active ? activeColor + "30" : "#E2E8F0",
      }}
    >
      <Icon className="w-3.5 h-3.5" />
      <span>{label}</span>
    </button>
  );
}

export function AdminEstablecimientos() {
  const { user, profile, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [statusTab, setStatusTab] = useState("");
  const [preRegFilter, setPreRegFilter] = useState<"all" | "with_prereg" | "without_prereg">("all");
  const [showSelectorModal, setShowSelectorModal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const qc = useQueryClient();

  useEffect(() => {
    if (!authLoading && (!user || (profile?.role !== "admin" && user?.email?.toLowerCase() !== "hotelesdevenezuela77@gmail.com"))) {
      setLocation("/hdv-acceso-llc2027");
    }
  }, [user, profile, authLoading]);

  const { data: allEsts = [], isLoading } = useQuery<AdminEst[]>({
    queryKey: ["admin-establishments"],
    queryFn: async () => {
      const [salesState, estJoinRes, profilesRes] = await Promise.all([
        syncSalesStateFromSupabase().catch(() => null),
        supabase
          .from("establishments")
          .select(`
            *,
            categories (name),
            destinations (name)
          `)
          .order("created_at", { ascending: false }),
        supabase
          .from("user_profiles")
          .select("user_id, email"),
      ]);

      let estData: any[] = [];
      if (!estJoinRes.error && Array.isArray(estJoinRes.data)) {
        estData = estJoinRes.data;
      } else {
        // Respaldo seguro si falla el join relacional o alguna columna opcional en PostgREST
        const fallbackRes = await supabase
          .from("establishments")
          .select("*")
          .order("created_at", { ascending: false });
        if (!fallbackRes.error && Array.isArray(fallbackRes.data)) {
          estData = fallbackRes.data;
        } else {
          console.warn(
            "[AdminEstablecimientos] No se pudo consultar establishments en Supabase; mostrando respaldo local y pre-registros:",
            estJoinRes.error?.message || fallbackRes.error?.message
          );
        }
      }

      const profilesData = profilesRes.data || [];
      const syncedReceipts =
        Array.isArray(salesState?.receipts) && salesState.receipts.length > 0
          ? salesState.receipts
          : getSalesReceipts();

      const emailMap = new Map(profilesData.map(p => [p.user_id, p.email]));
      const matchedReceiptFolios = new Set<string>();
      const matchedSlugs = new Set<string>();

      const mappedDb: AdminEst[] = estData.map(est => {
        const catName = est.categories ? (est.categories as any).name : (est.category_name || null);
        const destName = est.destinations ? (est.destinations as any).name : (est.destination_name || null);
        const preRegStatus = getPreRegistrationInventoryStatus(
          { id: est.id, slug: est.slug, name: est.name, status: est.status, features: (est as any).features },
          syncedReceipts
        );

        if (preRegStatus.folio) {
          matchedReceiptFolios.add(preRegStatus.folio.toUpperCase());
        }
        if (est.slug) {
          matchedSlugs.add(String(est.slug).trim().toLowerCase());
        }

        const isVerified =
          preRegStatus.inInventory &&
          (preRegStatus.workflowStatus === "VERIFICADO" || Boolean(est.has_hdv_seal));
        const lifecycleState: EstLifecycleState = !preRegStatus.inInventory
          ? "sin_preregistro"
          : isVerified
          ? "verificado"
          : "en_preregistro";

        return {
          id: est.id,
          rowKey: `db-${est.id}`,
          isPreRegOnly: false,
          name: est.name,
          slug: est.slug,
          status: preRegStatus.isSuspendedForDelinquency ? "suspended_morosidad" : est.status,
          isFeatured: est.is_featured ?? false,
          hasHdvSeal: est.has_hdv_seal ?? false,
          hasReservationsEnabled: est.has_reservations_enabled ?? false,
          isAdsEnabled: est.is_ads_enabled ?? false,
          membershipTier: est.membership_tier ?? null,
          city: est.city || destName,
          state: est.state ?? null,
          phone: est.phone ?? null,
          whatsapp: est.whatsapp ?? null,
          ownerEmail: emailMap.get(est.owner_user_id) || est.owner_user_id || "Propietario",
          ratingAvg: est.rating_avg ?? null,
          reviewCount: est.review_count ?? null,
          createdAt: est.created_at ?? null,
          categoryName: catName,
          destinationName: destName,
          inPreRegInventory: preRegStatus.inInventory,
          isPubliclyEnabledByPreReg: preRegStatus.isPubliclyEnabled,
          isSuspendedForDelinquency: preRegStatus.isSuspendedForDelinquency,
          preRegFolio: preRegStatus.folio,
          preRegWorkflowStatus: preRegStatus.workflowStatus,
          lifecycleState,
        };
      });

      // Respaldo adicional: establecimientos locales pendientes (hdv_mock_establishments) no duplicados por slug
      const localPendingEntries: AdminEst[] = [];
      try {
        const rawLocal = localStorage.getItem("hdv_mock_establishments");
        const parsedLocal = rawLocal ? JSON.parse(rawLocal) : [];
        if (Array.isArray(parsedLocal)) {
          parsedLocal.forEach((localEst: any, idx: number) => {
            if (!localEst || !localEst.name) return;
            const localSlug = String(
              localEst.slug ||
                String(localEst.name)
                  .toLowerCase()
                  .normalize("NFD")
                  .replace(/[\u0300-\u036f]/g, "")
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/(^-|-$)+/g, "")
            )
              .trim()
              .toLowerCase();
            if (!localSlug || matchedSlugs.has(localSlug)) return;
            matchedSlugs.add(localSlug);

            const preRegStatus = getPreRegistrationInventoryStatus(
              { id: localEst.id, slug: localSlug, name: localEst.name, status: localEst.status, features: localEst.features },
              syncedReceipts
            );
            if (preRegStatus.folio) {
              matchedReceiptFolios.add(preRegStatus.folio.toUpperCase());
            }
            const isVerified =
              preRegStatus.inInventory &&
              (preRegStatus.workflowStatus === "VERIFICADO" || Boolean(localEst.has_hdv_seal));
            const lifecycleState: EstLifecycleState = !preRegStatus.inInventory
              ? "sin_preregistro"
              : isVerified
              ? "verificado"
              : "en_preregistro";

            localPendingEntries.push({
              id: -(10000 + idx),
              rowKey: `local-${localSlug}-${idx}`,
              isPreRegOnly: true,
              name: localEst.name,
              slug: localSlug,
              status: preRegStatus.isSuspendedForDelinquency ? "suspended_morosidad" : localEst.status || "pending",
              isFeatured: Boolean(localEst.is_featured),
              hasHdvSeal: Boolean(localEst.has_hdv_seal),
              hasReservationsEnabled: Boolean(localEst.has_reservations_enabled),
              isAdsEnabled: Boolean(localEst.is_ads_enabled),
              membershipTier: localEst.membership_tier || null,
              city: localEst.city || localEst.destination_name || null,
              state: localEst.state || null,
              phone: localEst.phone || null,
              whatsapp: localEst.whatsapp || null,
              ownerEmail: emailMap.get(localEst.owner_user_id) || localEst.owner_user_id || "Propietario",
              ratingAvg: typeof localEst.rating_avg === "number" ? localEst.rating_avg : null,
              reviewCount: typeof localEst.review_count === "number" ? localEst.review_count : 0,
              createdAt: localEst.created_at || null,
              categoryName: localEst.category_name || null,
              destinationName: localEst.destination_name || null,
              inPreRegInventory: preRegStatus.inInventory,
              isPubliclyEnabledByPreReg: preRegStatus.isPubliclyEnabled,
              isSuspendedForDelinquency: preRegStatus.isSuspendedForDelinquency,
              preRegFolio: preRegStatus.folio,
              preRegWorkflowStatus: preRegStatus.workflowStatus,
              lifecycleState,
            });
          });
        }
      } catch {
        // ignore localStorage parse errors
      }

      // Incluir también establecimientos registrados en /pre-registro que aún no tengan fila sincronizada en `establishments`
      const preRegOnlyEntries: AdminEst[] = [];
      syncedReceipts.forEach((r, idx) => {
        if (!r || !r.folio || !r.establishmentTitle) return;
        const folioUpper = r.folio.toUpperCase();
        const safeSlug = resolveConsistentEstablishmentSlug(
          r.establishmentSlug,
          r.establishmentTitle,
          r.folio
        );
        if (
          matchedReceiptFolios.has(folioUpper) ||
          matchedSlugs.has(safeSlug.toLowerCase()) ||
          (r.establishmentSlug && matchedSlugs.has(r.establishmentSlug.trim().toLowerCase()))
        ) {
          return;
        }
        matchedReceiptFolios.add(folioUpper);
        matchedSlugs.add(safeSlug.toLowerCase());

        const suspended = isReceiptSuspendedForDelinquency(r);
        const workflow = resolveClientWorkflowStatus(r);
        const hasSeal = Boolean(r.hasHdvSeal || r.badges?.has_hdv_seal);
        const isPublic = !suspended && isReceiptPubliclyListed(r);
        const lifecycleState: EstLifecycleState =
          workflow === "VERIFICADO" || hasSeal ? "verificado" : "en_preregistro";

        preRegOnlyEntries.push({
          id: -(idx + 1),
          rowKey: `prereg-${r.folio}`,
          isPreRegOnly: true,
          name: r.establishmentTitle,
          slug: safeSlug,
          status: suspended ? "suspended_morosidad" : isPublic ? "approved" : "pending",
          isFeatured: false,
          hasHdvSeal: hasSeal,
          hasReservationsEnabled: true,
          isAdsEnabled: false,
          membershipTier: r.planName || null,
          city: r.city || r.destinationName || null,
          state: r.state || null,
          phone: r.whatsappNumber || null,
          whatsapp: r.whatsappNumber || null,
          ownerEmail: r.officialEmail || r.contactPersonName || r.registrantName || "Pre-Registro",
          ratingAvg: typeof r.ratingAvg === "number" ? r.ratingAvg : null,
          reviewCount: 0,
          createdAt: r.createdAtIso || null,
          categoryName: r.categoryName || null,
          destinationName: r.destinationName || null,
          inPreRegInventory: true,
          isPubliclyEnabledByPreReg: isPublic,
          isSuspendedForDelinquency: suspended,
          preRegFolio: r.folio,
          preRegWorkflowStatus: workflow,
          lifecycleState,
        });
      });

      const merged = [...mappedDb, ...localPendingEntries, ...preRegOnlyEntries];
      merged.sort((a, b) => {
        const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tB - tA;
      });
      return merged;
    }
  });

  // Filtrado reactivo en memoria (conservando conteos globales intactos)
  const ests = allEsts.filter((e) => {
    if (statusTab && e.status !== statusTab) return false;
    if (preRegFilter === "with_prereg" && !e.inPreRegInventory) return false;
    if (preRegFilter === "without_prereg" && e.inPreRegInventory) return false;
    if (search.trim()) {
      const lower = search.trim().toLowerCase();
      const match =
        e.name.toLowerCase().includes(lower) ||
        (e.categoryName && e.categoryName.toLowerCase().includes(lower)) ||
        (e.preRegFolio && e.preRegFolio.toLowerCase().includes(lower)) ||
        (e.city && e.city.toLowerCase().includes(lower)) ||
        e.ownerEmail.toLowerCase().includes(lower);
      if (!match) return false;
    }
    return true;
  });

  const { data: featuredExceptions } = useQuery<FeaturedCardExceptionsConfig>({
    queryKey: ["admin-featured-card-exceptions"],
    queryFn: () => fetchFeaturedCardExceptions(true),
  });

  const toggleExceptionMut = useMutation({
    mutationFn: async (payload: {
      id: number;
      slug: string;
      name: string;
      enabled: boolean;
    }) => {
      const res = await toggleFeaturedCardException(payload);
      if (!res.ok) {
        throw new Error(res.error || "No se pudo guardar la excepción de ficha destacada.");
      }
      return res.config;
    },
    onSuccess: (nextConfig) => {
      qc.setQueryData(["admin-featured-card-exceptions"], nextConfig);
    },
  });

  const patchMut = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Record<string, any> }) => {
      const mappedData: Record<string, any> = {};
      if ("status" in data) {
        mappedData.status = data.status;
        if (data.status !== "approved") {
          mappedData.homepage_priority = null;
          mappedData.is_featured = false;
        }
      }
      if ("isFeatured" in data) mappedData.is_featured = data.isFeatured;
      if ("hasHdvSeal" in data) mappedData.has_hdv_seal = data.hasHdvSeal;
      if ("hasReservationsEnabled" in data) mappedData.has_reservations_enabled = data.hasReservationsEnabled;
      if ("isAdsEnabled" in data) mappedData.is_ads_enabled = data.isAdsEnabled;

      const { error } = await supabase
        .from("establishments")
        .update(mappedData)
        .eq("id", id);
      if (error) throw error;
      return { success: true };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-establishments"] });
    }
  });

  const delinquencyMut = useMutation({
    mutationFn: async (payload: {
      action: "suspend" | "republish";
      est: AdminEst;
    }) => {
      if (payload.action === "suspend") {
        return suspendEstablishmentForDelinquency({
          folio: payload.est.preRegFolio,
          establishmentId: payload.est.id > 0 ? payload.est.id : undefined,
          slug: payload.est.slug,
          name: payload.est.name,
          adminEmail: user?.email || "administracion@hotelesdevenezuela.com",
        });
      }
      return republishEstablishmentAfterPayment({
        folio: payload.est.preRegFolio,
        establishmentId: payload.est.id > 0 ? payload.est.id : undefined,
        slug: payload.est.slug,
        name: payload.est.name,
        adminEmail: user?.email || "administracion@hotelesdevenezuela.com",
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-establishments"] });
    },
  });

  const deleteMut = useMutation({
    mutationFn: async (id: number) => {
      const { error } = await supabase
        .from("establishments")
        .delete()
        .eq("id", id);
      if (error) throw error;
      return { success: true };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-establishments"] });
    }
  });

  const pending = allEsts.filter((e) => e.status === "pending").length;
  const delinquencyCount = allEsts.filter((e) => e.isSuspendedForDelinquency).length;
  const verifiedCount = allEsts.filter((e) => e.lifecycleState === "verificado").length;
  const inPreRegOnlyCount = allEsts.filter((e) => e.lifecycleState === "en_preregistro").length;
  const withPreRegTotalCount = allEsts.filter((e) => e.inPreRegInventory).length;
  const withoutPreRegCount = allEsts.filter((e) => !e.inPreRegInventory).length;

  const patch = (id: number, fields: Record<string, any>) =>
    patchMut.mutate({ id, data: fields });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-10 h-10 text-brand-magenta animate-spin" />
        <p className="text-gray-500 text-xs font-bold">Verificando credenciales de seguridad...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-gray-800 pb-24">
      <div className="relative overflow-hidden py-8" style={{ background: "linear-gradient(135deg, #0e0120, #1a0533)" }}>
        <div className="absolute top-0 right-0 w-64 h-64 rounded-full blur-3xl opacity-10" style={{ background: "#FF0096" }} />
        <div className="max-w-7xl mx-auto px-6 relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-brand-magenta/20">
              <Building2 className="w-4 h-4 text-brand-magenta" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">Establecimientos</h1>
              <p className="text-white/65 text-xs font-semibold">
                {allEsts.length} registrados ({ests.length} visibles) · {verifiedCount} verificados · {inPreRegOnlyCount} en pre-registro · {withoutPreRegCount} sin pre-registro · {pending} pendientes{delinquencyCount > 0 ? ` · ${delinquencyCount} en morosidad` : ""}
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowSelectorModal(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold border border-pink-700 cursor-pointer transition-transform hover:scale-102"
            style={{ background: "linear-gradient(90deg, #FF0096, #9B00CC)" }}
          >
            <PlusCircle className="w-4 h-4" /> Agregar Establecimiento
          </button>
        </div>
      </div>

      <AdminTabBar />

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex flex-col gap-3 mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-2 flex-wrap">
              {STATUS_TABS.map((t) => {
                const active = statusTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setStatusTab(t.id)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer"
                    style={{
                      background: active ? `linear-gradient(135deg, ${C.fucsia}, #D80073)` : "white",
                      color: active ? "white" : "#64748b",
                      borderColor: active ? C.fucsia : "#e2e8f0"
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                placeholder="Buscar por nombre, folio HDV-PR, categoría..."
                className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2 text-xs focus:outline-none focus:border-purple-400 font-semibold"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl px-4 py-2.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                Inventario de Pre-Registro:
              </span>
              {[
                { id: "all" as const, label: `Todos (${allEsts.length})` },
                { id: "with_prereg" as const, label: `En Pre-Registro (${withPreRegTotalCount})` },
                { id: "without_prereg" as const, label: `Sin Pre-Registro (${withoutPreRegCount})` },
              ].map((opt) => {
                const active = preRegFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPreRegFilter(opt.id)}
                    className={`px-3 py-1 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      active
                        ? "bg-[#0e011f] text-[#00C8D4] border-[#0e011f]"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              Regla global activa: solo establecimientos habilitados en <strong>/pre-registro</strong> se publican en Home, catálogo y buscadores.
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array(4).fill(0).map((_, i) => (
              <div key={i} className="h-24 w-full bg-white border border-gray-200 animate-pulse rounded-2xl" />
            ))}
          </div>
        ) : ests.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-16 text-center shadow-xs">
            <Building2 className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p className="text-gray-500 font-bold text-sm">Sin resultados</p>
            <p className="text-gray-400 text-xs mt-1">No se encontraron establecimientos con los criterios seleccionados</p>
          </div>
        ) : (
          <div className="space-y-3">
            {ests.map((est) => {
              const st = STATUS_STYLE[est.status] ?? STATUS_STYLE.pending;
              const StatusIcon = st.Icon;
              const busy = patchMut.isPending || toggleExceptionMut.isPending || delinquencyMut.isPending;
              const deleting = confirmDelete === est.id;
              const normalizedRating = getNormalizedEstablishmentRating({
                rating_avg: est.ratingAvg,
              });
              const hasException = hasExplicitFeaturedCardException(
                { id: est.id, slug: est.slug },
                featuredExceptions
              );
              const rendersFeatured = shouldRenderFeaturedCardStyle(
                {
                  id: est.id,
                  slug: est.slug,
                  rating_avg: est.ratingAvg,
                  is_featured: est.isFeatured,
                  has_hdv_seal: est.hasHdvSeal,
                  membership_tier: est.membershipTier,
                },
                { exceptions: featuredExceptions }
              );
              const isBelowFeaturedThreshold = normalizedRating < FEATURED_CARD_MIN_RATING;

              return (
                <div
                  key={est.rowKey}
                  className="bg-white rounded-2xl p-5 border shadow-xs transition-shadow hover:shadow-sm"
                  style={{ borderColor: deleting ? "#FECACA" : "#E2E8F0" }}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border"
                      style={{ background: `${st.color}15`, borderColor: `${st.color}30` }}
                    >
                      <Building2 className="w-5 h-5" style={{ color: st.color }} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div>
                          <div className="font-bold text-gray-900 text-base leading-tight">{est.name}</div>
                          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                            {/* Etiqueta principal clara: Verificado / En pre-registro / Sin pre-registro */}
                            {est.lifecycleState === "verificado" ? (
                              <span
                                className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500 text-white font-black inline-flex items-center gap-1 shadow-2xs"
                                title="Establecimiento verificado y aprobado en el inventario oficial de Hoteles de Venezuela"
                              >
                                <ShieldCheck className="w-3 h-3 text-white" />
                                Verificado{est.preRegFolio ? ` · ${est.preRegFolio}` : ""}
                              </span>
                            ) : est.lifecycleState === "en_preregistro" ? (
                              <span
                                className="text-[10px] px-2.5 py-0.5 rounded-full bg-[#00C8D4] text-white font-black inline-flex items-center gap-1 shadow-2xs"
                                title="Registrado en el inventario de /pre-registro y pendiente de verificación final"
                              >
                                <Clock className="w-3 h-3 text-white" />
                                En pre-registro{est.preRegFolio ? ` · ${est.preRegFolio}` : ""}
                              </span>
                            ) : (
                              <span
                                className="text-[10px] px-2.5 py-0.5 rounded-full bg-slate-600 text-white font-black inline-flex items-center gap-1 shadow-2xs"
                                title="Cargado antes o fuera de /pre-registro: oculto en vistas públicas hasta ingresar al pre-registro"
                              >
                                <ShieldAlert className="w-3 h-3 text-white" />
                                Sin pre-registro
                              </span>
                            )}

                            {/* Etiqueta de visibilidad / estado comercial-operativo */}
                            {est.isSuspendedForDelinquency ? (
                              <span
                                className="text-[10px] px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 font-black border border-rose-300 inline-flex items-center gap-1"
                                title="Ficha sacada del aire temporalmente por morosidad (oculta en público sin borrar datos)"
                              >
                                <ShieldAlert className="w-3 h-3 text-rose-600" />
                                Morosidad · Fuera del aire
                              </span>
                            ) : est.isPubliclyEnabledByPreReg ? (
                              <span
                                className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200 inline-flex items-center gap-1"
                                title="Habilitado para mostrarse públicamente en Home, catálogo y buscadores"
                              >
                                <CheckCircle className="w-3 h-3 text-emerald-600" />
                                Público al aire
                              </span>
                            ) : est.inPreRegInventory ? (
                              <span
                                className="text-[10px] px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold border border-amber-200 inline-flex items-center gap-1"
                                title="En pre-registro (borrador / pendiente de publicación pública)"
                              >
                                <Clock className="w-3 h-3 text-amber-600" />
                                Borrador · Oculto
                              </span>
                            ) : (
                              <span
                                className="text-[10px] px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold border border-rose-200 inline-flex items-center gap-1"
                                title="Bloqueado en vistas públicas hasta completar el pre-registro"
                              >
                                <ShieldAlert className="w-3 h-3 text-rose-500" />
                                Oculto en público
                              </span>
                            )}
                            {est.categoryName && (
                              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold border border-slate-200">
                                {est.categoryName}
                              </span>
                            )}
                            <span
                              className={`text-[10px] px-2.5 py-0.5 rounded-full font-black border inline-flex items-center gap-1 ${
                                normalizedRating >= FEATURED_CARD_MIN_RATING
                                  ? "bg-amber-50 text-amber-800 border-amber-200"
                                  : "bg-slate-100 text-slate-600 border-slate-200"
                              }`}
                              title={
                                normalizedRating >= FEATURED_CARD_MIN_RATING
                                  ? "Cumple mínimo 4.5 para ficha destacada"
                                  : "Valoración <= 4.4: ficha normal/blanca por defecto salvo excepción explícita"
                              }
                            >
                              <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                              {normalizedRating > 0 ? normalizedRating.toFixed(1) : "Sin nota"}
                            </span>
                            {hasException ? (
                              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-purple-50 text-[#9B00CC] font-black border border-purple-200">
                                Excepción Destacada
                              </span>
                            ) : rendersFeatured ? (
                              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-[#0e011f] text-[#00C8D4] font-black">
                                Ficha Destacada
                              </span>
                            ) : (
                              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-white text-slate-500 font-bold border border-slate-200">
                                Ficha Normal (Blanca)
                              </span>
                            )}
                            {(est.city || est.state) && (
                              <span className="text-[11px] text-gray-500 font-semibold flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                {[est.city, est.state].filter(Boolean).join(", ")}
                              </span>
                            )}
                            <span className="text-[11px] text-gray-500 font-semibold flex items-center gap-1">
                              <Mail className="w-3.5 h-3.5 text-slate-400" />
                              {est.ownerEmail}
                            </span>
                            {est.createdAt && (
                              <span className="text-[10px] text-slate-400 font-semibold">
                                {new Date(est.createdAt).toLocaleDateString("es-VE")}
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            if (est.isPreRegOnly) {
                              setLocation("/admin/pre-registros");
                              return;
                            }
                            patch(est.id, { status: STATUS_NEXT[est.status] ?? "pending" });
                          }}
                          disabled={busy}
                          title={est.isPreRegOnly ? "Gestionar desde Auditoría de Pre-Registros" : "Click para cambiar estado"}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all hover:scale-102 border cursor-pointer disabled:opacity-50 shrink-0"
                          style={{ background: st.bg, color: st.color, borderColor: st.border }}
                        >
                          <StatusIcon className="w-3.5 h-3.5" />
                          <span>{st.label}</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2 mt-4 flex-wrap border-t border-slate-100 pt-3">
                        {!est.isPreRegOnly && (
                          <>
                            <FeaturePill
                              active={!!est.isFeatured} activeColor="#D97706" activeBg="#FEF3C7"
                              icon={Star} label="Destacado"
                              onClick={() => patch(est.id, { isFeatured: !est.isFeatured })}
                              disabled={busy}
                            />
                            {(isBelowFeaturedThreshold || hasException) && (
                              <FeaturePill
                                active={hasException}
                                activeColor="#9B00CC"
                                activeBg="#F5F3FF"
                                icon={Sparkles}
                                label={hasException ? "Excepción Activa" : "Excepción Destacada"}
                                onClick={() =>
                                  toggleExceptionMut.mutate({
                                    id: est.id,
                                    slug: est.slug,
                                    name: est.name,
                                    enabled: !hasException,
                                  })
                                }
                                disabled={busy}
                              />
                            )}
                            <FeaturePill
                              active={!!est.hasHdvSeal} activeColor="#FF0096" activeBg="#FCE7F3"
                              icon={Award} label="Sello HDV"
                              onClick={() => patch(est.id, { hasHdvSeal: !est.hasHdvSeal })}
                              disabled={busy}
                            />
                            <FeaturePill
                              active={!!est.hasReservationsEnabled} activeColor="#00A3C4" activeBg="#E0FDFE"
                              icon={Calendar} label="Reservas"
                              onClick={() => patch(est.id, { hasReservationsEnabled: !est.hasReservationsEnabled })}
                              disabled={busy}
                            />
                            <FeaturePill
                              active={!!est.isAdsEnabled} activeColor="#7C3AED" activeBg="#F5F3FF"
                              icon={Megaphone} label="Ads"
                              onClick={() => patch(est.id, { isAdsEnabled: !est.isAdsEnabled })}
                              disabled={busy}
                            />
                          </>
                        )}
                        {est.isSuspendedForDelinquency ? (
                          <FeaturePill
                            active={true}
                            activeColor="#15803D"
                            activeBg="#DCFCE7"
                            icon={CheckCircle}
                            label="Registrar Pago y Republicar"
                            onClick={() => delinquencyMut.mutate({ action: "republish", est })}
                            disabled={busy}
                          />
                        ) : (
                          <FeaturePill
                            active={false}
                            activeColor="#BE123C"
                            activeBg="#FFE4E6"
                            icon={ShieldAlert}
                            label="Sacar del Aire (Morosidad)"
                            onClick={() => {
                              const ok = window.confirm(
                                `¿Sacar del aire por morosidad a "${est.name}"?\n\nLa ficha quedará oculta en todo el portal público SIN borrar ningún dato ni historial, y podrás republicarla al registrar el pago.`
                              );
                              if (ok) {
                                delinquencyMut.mutate({ action: "suspend", est });
                              }
                            }}
                            disabled={busy}
                          />
                        )}

                        <div className="flex-grow" />

                        <div className="flex items-center gap-1.5 self-end mt-2 sm:mt-0">
                          <Link href={`/establecimiento/${est.slug}`}>
                            <button
                              className="w-8 h-8 rounded-xl flex items-center justify-center bg-gray-50 border border-gray-200 hover:bg-slate-100 cursor-pointer"
                              title="Ver establecimiento en vivo"
                            >
                              <Eye className="w-4 h-4 text-gray-500" />
                            </button>
                          </Link>

                          {(est.whatsapp || est.phone) && (
                            <a
                              href={`https://wa.me/${(est.whatsapp || est.phone)?.replace(/\D/g, "")}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <button
                                className="w-8 h-8 rounded-xl flex items-center justify-center bg-gray-50 border border-gray-200 hover:bg-emerald-50 cursor-pointer"
                                title="Chat WhatsApp"
                              >
                                <MessageSquare className="w-4 h-4 text-gray-500 hover:text-emerald-600" />
                              </button>
                            </a>
                          )}

                          <Link href={est.isPreRegOnly ? "/admin/pre-registros" : `/admin/establecimientos/${est.id}/editar`}>
                            <button
                              className="w-8 h-8 rounded-xl flex items-center justify-center bg-gray-50 border border-gray-200 hover:bg-amber-50 cursor-pointer"
                              title={est.isPreRegOnly ? "Editar en Auditoría de Pre-Registros" : "Editar"}
                            >
                              <Edit2 className="w-3.5 h-3.5 text-gray-500 hover:text-amber-600" />
                            </button>
                          </Link>

                          {!est.isPreRegOnly && (!deleting ? (
                            <button
                              className="w-8 h-8 rounded-xl flex items-center justify-center bg-gray-50 border border-gray-200 hover:bg-red-50 cursor-pointer"
                              title="Eliminar"
                              onClick={() => setConfirmDelete(est.id)}
                            >
                              <Trash2 className="w-4 h-4 text-gray-500 hover:text-red-600" />
                            </button>
                          ) : (
                            <div className="flex items-center gap-1 bg-red-50 border border-red-200 p-0.5 rounded-lg">
                              <button
                                className="px-2 py-1 rounded bg-red-600 text-white text-[10px] font-bold cursor-pointer"
                                onClick={() => { deleteMut.mutate(est.id); setConfirmDelete(null); }}
                                disabled={deleteMut.isPending}
                              >
                                Sí
                              </button>
                              <button
                                className="px-2 py-1 rounded bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer"
                                onClick={() => setConfirmDelete(null)}
                              >
                                No
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <PropertyRegistrationSelectorModal
        isOpen={showSelectorModal}
        onClose={() => setShowSelectorModal(false)}
      />
    </div>
  );
}