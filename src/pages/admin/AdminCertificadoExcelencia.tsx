import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Award,
  Building2,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Pencil,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import {
  syncSalesStateFromSupabase,
  type SalesPreRegistrationReceipt,
} from "@/lib/salesDepartmentStore";
import {
  awardExcellenceSeal,
  EXCELLENCE_SEAL_DEFAULT_EDITION,
  EXCELLENCE_SEAL_IMAGE_URL,
  fetchExcellenceSeals,
  generateNextAwardCode,
  getExcellenceSealAward,
  resolveCanonicalExcellenceSlug,
  revokeExcellenceSeal,
  type ExcellenceSealAward,
  type ExcellenceSealsConfig,
} from "@/lib/excellenceSealStore";

interface UnifiedEstablishmentCandidate {
  key: string;
  slug: string;
  id: number | null;
  name: string;
  destination: string;
  category: string;
  rating: number;
  photoUrl: string;
  hasVerifiedSeal: boolean;
  isPublicPreReg: boolean;
  folio?: string;
}

type FilterMode = "all" | "awarded" | "verified" | "pending";

function isReceiptPubliclyActive(r: SalesPreRegistrationReceipt): boolean {
  if (!r || !r.establishmentSlug || !r.establishmentTitle) return false;
  if (
    r.isSuspendedForDelinquency === true ||
    r.financialStatus === "moroso_suspendido" ||
    r.auditStatus === "SUSPENDIDA POR MOROSIDAD"
  ) {
    return false;
  }
  if (r.publishedDirectly === false || r.auditStatus === "PRE-REGISTRO AGENTE") {
    return false;
  }
  return true;
}

export function AdminCertificadoExcelencia() {
  const { user, profile } = useAuth();
  const adminEmail = user?.email || profile?.email || "Dirección Editorial · Hoteles de Venezuela";

  const [config, setConfig] = useState<ExcellenceSealsConfig | null>(null);
  const [candidates, setCandidates] = useState<UnifiedEstablishmentCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingSlug, setSavingSlug] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Estado del modal de adjudicación / edición de mención
  const [modalTarget, setModalTarget] = useState<UnifiedEstablishmentCandidate | null>(null);
  const [modalEdition, setModalEdition] = useState(EXCELLENCE_SEAL_DEFAULT_EDITION);
  const [modalAwardCode, setModalAwardCode] = useState("");
  const [modalCitation, setModalCitation] = useState("");

  const showToast = useCallback((type: "success" | "error", message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sealsCfg, salesState, estRes] = await Promise.all([
        fetchExcellenceSeals(true),
        syncSalesStateFromSupabase().catch(() => null),
        supabase
          .from("establishments")
          .select(
            "id, slug, name, rating_avg, has_hdv_seal, main_image, city, state, status, categories(name), destinations(name), establishment_images(image_url, is_primary)"
          )
          .eq("status", "approved")
          .order("name", { ascending: true }),
      ]);

      setConfig(sealsCfg);

      const mapByCanonSlug = new Map<string, UnifiedEstablishmentCandidate>();

      // 1. Prioridad a Pre-Registros Públicos Activos (incluye Posada La Ardileña, Aparto Posada del Mar, Jirahara, etc.)
      const receipts = Array.isArray(salesState?.receipts) ? salesState.receipts : [];
      for (const r of receipts) {
        if (!isReceiptPubliclyActive(r)) continue;
        const canonSlug = resolveCanonicalExcellenceSlug(r.establishmentSlug, r.establishmentTitle);
        if (!canonSlug || canonSlug === "hoteles-de-venezuela") continue;
        if (mapByCanonSlug.has(canonSlug)) continue;

        const rawAny = r as any;
        const rawPhoto =
          r.primaryImage ||
          rawAny.coverPhotoDataUrl ||
          rawAny.photoUrl ||
          (Array.isArray(r.galleryImages) ? r.galleryImages[0] : "") ||
          "";
        const photoUrl = typeof rawPhoto === "string" && rawPhoto.trim() ? rawPhoto.trim() : "";
        const hasVerified =
          rawAny.hasHdvSeal === true ||
          r.badges?.has_hdv_seal === true ||
          r.termsAccepted === true ||
          r.publishedDirectly === true;

        const parsedEstId =
          typeof r.establishmentId === "number"
            ? r.establishmentId
            : typeof r.establishmentId === "string" && /^\d+$/.test(r.establishmentId)
              ? parseInt(r.establishmentId, 10)
              : null;

        mapByCanonSlug.set(canonSlug, {
          key: canonSlug,
          slug: canonSlug,
          id: parsedEstId,
          name: r.establishmentTitle.trim(),
          destination: r.destinationName || rawAny.destination || r.city || r.state || "Venezuela",
          category: r.categoryName || "Alojamiento",
          rating: Number(r.ratingAvg || rawAny.googleRating || 0),
          photoUrl,
          hasVerifiedSeal: hasVerified,
          isPublicPreReg: true,
          folio: r.folio,
        });
      }

      // 2. Complementar con establecimientos aprobados en DB (enriqueciendo ID/foto o agregando si no estaban)
      const dbRows = Array.isArray(estRes.data) ? estRes.data : [];
      for (const row of dbRows as any[]) {
        if (!row?.name || !row?.slug) continue;
        const canonSlug = resolveCanonicalExcellenceSlug(row.slug, row.name);
        if (!canonSlug || canonSlug === "hoteles-de-venezuela") continue;

        const images = Array.isArray(row.establishment_images) ? row.establishment_images : [];
        const primaryPhoto =
          images.find((i: any) => i?.is_primary)?.image_url ||
          images[0]?.image_url ||
          row.main_image ||
          "";

        const existing = mapByCanonSlug.get(canonSlug);
        if (existing) {
          if (!existing.id && typeof row.id === "number") existing.id = row.id;
          if (!existing.photoUrl && primaryPhoto) existing.photoUrl = primaryPhoto;
          if (row.has_hdv_seal === true) existing.hasVerifiedSeal = true;
          if (!existing.rating && Number(row.rating_avg) > 0) existing.rating = Number(row.rating_avg);
        } else {
          mapByCanonSlug.set(canonSlug, {
            key: canonSlug,
            slug: canonSlug,
            id: typeof row.id === "number" ? row.id : null,
            name: String(row.name).trim(),
            destination: row.destinations?.name || row.city || row.state || "Venezuela",
            category: row.categories?.name || "Alojamiento",
            rating: Number(row.rating_avg || 0),
            photoUrl: primaryPhoto,
            hasVerifiedSeal: row.has_hdv_seal === true,
            isPublicPreReg: false,
          });
        }
      }

      const unified = Array.from(mapByCanonSlug.values()).sort((a, b) => {
        const aAward = Boolean(getExcellenceSealAward(a, sealsCfg));
        const bAward = Boolean(getExcellenceSealAward(b, sealsCfg));
        if (aAward !== bAward) return aAward ? -1 : 1;
        if (a.isPublicPreReg !== b.isPublicPreReg) return a.isPublicPreReg ? -1 : 1;
        return a.name.localeCompare(b.name, "es");
      });

      setCandidates(unified);
    } catch (err) {
      console.error("Error cargando módulo de Certificado de Excelencia:", err);
      showToast("error", "No se pudo cargar el listado de establecimientos.");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const awardedList = useMemo<ExcellenceSealAward[]>(() => {
    if (!config) return [];
    return Object.values(config.bySlug).sort((a, b) =>
      String(b.awardedAt || "").localeCompare(String(a.awardedAt || ""))
    );
  }, [config]);

  const filteredCandidates = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return candidates.filter((c) => {
      const award = getExcellenceSealAward(c, config);
      if (filterMode === "awarded" && !award) return false;
      if (filterMode === "verified" && !c.hasVerifiedSeal) return false;
      if (filterMode === "pending" && award) return false;

      if (!q) return true;
      const haystack = `${c.name} ${c.slug} ${c.destination} ${c.category} ${c.folio || ""} ${award?.awardCode || ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [candidates, config, filterMode, searchTerm]);

  const openAwardModal = (candidate: UnifiedEstablishmentCandidate) => {
    const existing = getExcellenceSealAward(candidate, config);
    const edition = existing?.edition || EXCELLENCE_SEAL_DEFAULT_EDITION;
    setModalTarget(candidate);
    setModalEdition(edition);
    setModalAwardCode(
      existing?.awardCode ||
        generateNextAwardCode(config?.bySlug || {}, edition)
    );
    setModalCitation(
      existing?.citation ||
        `Establecimiento de alto perfil en ${candidate.destination} distinguido por Hoteles de Venezuela por su hospitalidad, estándares de calidad y experiencia fuera de serie.`
    );
  };

  const handleConfirmAward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalTarget) return;
    setSavingSlug(modalTarget.slug);
    try {
      const res = await awardExcellenceSeal({
        slug: modalTarget.slug,
        id: modalTarget.id,
        name: modalTarget.name,
        edition: modalEdition,
        awardCode: modalAwardCode,
        citation: modalCitation,
        destination: modalTarget.destination,
        category: modalTarget.category,
        awardedBy: adminEmail,
      });

      setConfig(res.config);
      if (res.ok) {
        showToast(
          "success",
          `Certificado de Excelencia ${modalEdition} adjudicado a ${modalTarget.name} (${res.award?.awardCode}).`
        );
        setModalTarget(null);
      } else {
        showToast("error", res.error || "Guardado localmente, pero falló la sincronización en Supabase.");
      }
    } finally {
      setSavingSlug(null);
    }
  };

  const handleRevoke = async (candidate: UnifiedEstablishmentCandidate) => {
    const confirmed = window.confirm(
      `¿Deseas retirar el Certificado de Excelencia de "${candidate.name}"? Podrás volver a adjudicarlo en cualquier momento.`
    );
    if (!confirmed) return;

    setSavingSlug(candidate.slug);
    try {
      const res = await revokeExcellenceSeal({
        slug: candidate.slug,
        name: candidate.name,
        id: candidate.id,
      });
      setConfig(res.config);
      if (res.ok) {
        showToast("success", `Certificado de Excelencia retirado de ${candidate.name}.`);
      } else {
        showToast("error", res.error || "Error retirando el certificado en Supabase.");
      }
    } finally {
      setSavingSlug(null);
    }
  };

  const totalVerified = useMemo(
    () => candidates.filter((c) => c.hasVerifiedSeal).length,
    [candidates]
  );

  return (
    <div className="space-y-6 pb-16">
      {/* Banner / Cabecera Corporativa */}
      <div
        className="rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-[#9B00CC]/30 relative overflow-hidden"
        style={{
          background: "linear-gradient(135deg, #0e011f 0%, #1a0533 55%, #2b0a4d 100%)",
        }}
      >
        <div className="flex flex-col lg:flex-row items-center gap-6 justify-between relative z-10">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-white p-2 shadow-2xl border-2 border-amber-300/80 shrink-0 flex items-center justify-center">
              <img
                src={EXCELLENCE_SEAL_IMAGE_URL}
                alt="Certificado de Excelencia 2027 — Premio a la Excelencia Hoteles de Venezuela"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF0096]/25 border border-[#FF0096]/50 text-[11px] font-extrabold uppercase tracking-widest text-white">
                <Award className="w-3.5 h-3.5 text-[#00C8D4]" />
                Distinción Editorial Exclusiva · Edición {EXCELLENCE_SEAL_DEFAULT_EDITION}
              </div>
              <h1
                className="text-2xl sm:text-3xl font-bold text-white leading-tight"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                Adjudicación del Certificado de Excelencia 2027
              </h1>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                Otorga el <strong className="text-white">Premio a la Excelencia</strong> a establecimientos
                fuera de serie y de alto perfil. Este reconocimiento es curatorial e independiente del{" "}
                <strong className="text-[#00C8D4]">Sello de Verificado HDV</strong>: ambos pueden coexistir
                en una misma ficha y tarjetas públicas.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold transition-all cursor-pointer shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Actualizar Listado
          </button>
        </div>
      </div>

      {/* Toast Feedback */}
      {toast && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold flex items-center justify-between gap-3 border shadow-sm ${
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                toast.type === "success" ? "bg-emerald-600" : "bg-rose-600"
              }`}
            >
              <CheckCircle2 className="w-4 h-4 text-white" />
            </span>
            <span>{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-1 rounded-lg hover:bg-slate-200/50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs flex items-center gap-4">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm"
            style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
          >
            <Award className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Galardonados Excelencia 2027
            </p>
            <p className="text-2xl font-black text-[#0f172a] tabular-nums">
              {awardedList.length}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#00C8D4] flex items-center justify-center shrink-0 shadow-sm">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Con Sello de Verificado HDV
            </p>
            <p className="text-2xl font-black text-[#0f172a] tabular-nums">
              {totalVerified}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#1a0533] flex items-center justify-center shrink-0 shadow-sm">
            <Building2 className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Establecimientos Evaluables
            </p>
            <p className="text-2xl font-black text-[#0f172a] tabular-nums">
              {candidates.length}
            </p>
          </div>
        </div>
      </div>

      {/* Comparativa rápida de los 2 sellos oficiales */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center gap-4">
          <img
            src="/images/sello-hdv.png"
            alt="Sello de Verificado HDV"
            className="w-14 h-14 object-contain shrink-0"
          />
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-[#00C8D4]">
              Sello de Verificado HDV
            </p>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              Activado para propiedades validadas en pre-registro y directorio oficial (ej. Aparto Posada del Mar). Certifica existencia real y trato directo 0% comisiones.
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-r from-amber-50/70 to-fuchsia-50/50 border border-amber-200 p-4 flex items-center gap-4">
          <img
            src={EXCELLENCE_SEAL_IMAGE_URL}
            alt="Certificado de Excelencia 2027"
            className="w-14 h-14 object-contain shrink-0 bg-white rounded-xl p-1 border border-amber-200"
          />
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-[#FF0096]">
              Certificado de Excelencia 2027 (Este Módulo)
            </p>
            <p className="text-xs text-slate-700 mt-0.5 leading-relaxed">
              Galardón selecto adjudicado por dirección a establecimientos fuera de serie (ej. Posada La Ardileña). Se exhibe en tarjetas, portada y ficha oficial.
            </p>
          </div>
        </div>
      </div>

      {/* Barra de Búsqueda y Filtros */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar establecimiento, destino, categoría o código HDV-EXC-2027..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "all", label: "Todos" },
              { id: "awarded", label: `Galardonados (${awardedList.length})` },
              { id: "verified", label: "Verificados HDV" },
              { id: "pending", label: "Sin Excelencia" },
            ] as { id: FilterMode; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterMode === tab.id
                  ? "bg-[#00C8D4] text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Listado de Establecimientos */}
      {loading ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center">
          <RefreshCw className="w-8 h-8 text-[#00C8D4] animate-spin mx-auto mb-3" />
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            Cargando catálogo de establecimientos...
          </p>
        </div>
      ) : filteredCandidates.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center">
          <Award className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-bold text-slate-700">
            No se encontraron establecimientos con ese criterio.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredCandidates.map((est) => {
            const award = getExcellenceSealAward(est, config);
            const isSaving = savingSlug === est.slug;

            return (
              <div
                key={est.key}
                className={`rounded-2xl border p-4 sm:p-5 transition-all flex flex-col justify-between gap-4 ${
                  award
                    ? "bg-gradient-to-br from-white via-amber-50/40 to-fuchsia-50/30 border-amber-300 shadow-md"
                    : "bg-white border-slate-200 hover:border-slate-300 shadow-xs"
                }`}
              >
                <div className="flex items-start gap-4">
                  {/* Foto del establecimiento */}
                  <div className="w-20 h-20 rounded-2xl overflow-hidden bg-slate-100 shrink-0 relative border border-slate-200">
                    {est.photoUrl ? (
                      <img
                        src={est.photoUrl}
                        alt={est.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[#1a0533]/10 text-[#1a0533]">
                        <Building2 className="w-7 h-7" />
                      </div>
                    )}
                    {award && (
                      <img
                        src={EXCELLENCE_SEAL_IMAGE_URL}
                        alt="Certificado de Excelencia"
                        className="w-9 h-9 object-contain bg-white rounded-full p-0.5 absolute -bottom-1 -right-1 shadow-md border border-amber-300"
                      />
                    )}
                  </div>

                  {/* Información */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#00C8D4]">
                        {est.category}
                      </span>
                      {est.hasVerifiedSeal && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                          <ShieldCheck className="w-3 h-3" />
                          Verificado HDV
                        </span>
                      )}
                      {award && (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-white text-[10px] font-black"
                          style={{
                            background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)",
                          }}
                        >
                          <Award className="w-3 h-3" />
                          Excelencia {award.edition}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-black text-[#0f172a] truncate">
                      {est.name}
                    </h3>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#FF0096]" />
                        {est.destination}
                      </span>
                      {est.rating > 0 && (
                        <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                          {est.rating.toFixed(1)} Google
                        </span>
                      )}
                      {est.folio && (
                        <span className="text-[10px] font-mono text-slate-400">
                          {est.folio}
                        </span>
                      )}
                    </div>

                    {award && (
                      <div className="mt-2.5 p-2.5 rounded-xl bg-white/90 border border-amber-200/80 text-xs text-slate-700">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-mono text-[10px] font-bold text-[#9B00CC]">
                            {award.awardCode}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            Edición {award.edition}
                          </span>
                        </div>
                        {award.citation && (
                          <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                            {award.citation}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Acciones */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <a
                    href={`/establecimiento/${est.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#00C8D4] transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Ver Ficha Pública
                  </a>

                  <div className="flex items-center gap-2">
                    {award ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openAwardModal(est)}
                          disabled={isSaving}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Editar Mención
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRevoke(est)}
                          disabled={isSaving}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Retirar Sello
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openAwardModal(est)}
                        disabled={isSaving}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-extrabold shadow-md hover:opacity-95 transition-all cursor-pointer disabled:opacity-50"
                        style={{
                          background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)",
                        }}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Adjudicar Certificado
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Adjudicación / Edición */}
      {modalTarget && (
        <div className="fixed inset-0 z-[9999] bg-[#0e011f]/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden my-auto">
            <div
              className="p-6 text-white flex items-center justify-between gap-4"
              style={{
                background: "linear-gradient(135deg, #0e011f 0%, #1a0533 65%, #9B00CC 100%)",
              }}
            >
              <div className="flex items-center gap-3">
                <img
                  src={EXCELLENCE_SEAL_IMAGE_URL}
                  alt="Certificado de Excelencia 2027"
                  className="w-12 h-12 object-contain bg-white rounded-xl p-1 shrink-0"
                />
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#00C8D4]">
                    Premio a la Excelencia · Hoteles de Venezuela
                  </p>
                  <h2
                    className="text-lg font-bold text-white"
                    style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                  >
                    {modalTarget.name}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalTarget(null)}
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmAward} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Edición del Galardón
                  </label>
                  <input
                    type="text"
                    value={modalEdition}
                    onChange={(e) => setModalEdition(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Código de Certificado
                  </label>
                  <input
                    type="text"
                    value={modalAwardCode}
                    onChange={(e) => setModalAwardCode(e.target.value.toUpperCase())}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono font-bold text-[#9B00CC] focus:outline-none focus:ring-2 focus:ring-[#00C8D4]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Mención Curatorial (visible en la ficha pública)
                </label>
                <textarea
                  rows={3}
                  value={modalCitation}
                  onChange={(e) => setModalCitation(e.target.value)}
                  placeholder="Describe por qué este establecimiento es fuera de serie..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]"
                />
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 flex items-center gap-3 text-xs text-slate-600">
                <div className="w-9 h-9 rounded-xl bg-[#00C8D4] flex items-center justify-center shrink-0">
                  <Award className="w-4 h-4 text-white" />
                </div>
                <span>
                  Al guardar, el sello oficial <strong className="text-slate-900">Certificado de Excelencia {modalEdition}</strong> aparecerá de inmediato en portada, catálogo y ficha pública de <strong className="text-slate-900">{modalTarget.name}</strong>.
                </span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalTarget(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingSlug === modalTarget.slug}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-extrabold shadow-md hover:opacity-95 cursor-pointer disabled:opacity-50"
                  style={{
                    background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)",
                  }}
                >
                  <Award className="w-4 h-4" />
                  {savingSlug === modalTarget.slug ? "Guardando..." : "Confirmar y Publicar Sello"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
