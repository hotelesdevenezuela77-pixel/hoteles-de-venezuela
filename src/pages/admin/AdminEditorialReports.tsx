import React, { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Cloud,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { EditorialReportTemplate } from "@/components/editorial/EditorialReportTemplate";
import {
  buildAvesSeedReportRecord,
  buildEditorialReportPreset,
  deleteEditorialReport,
  duplicateEditorialReportDraft,
  fetchAdminEditorialReports,
  saveEditorialReport,
  slugifyEditorialText,
  uploadEditorialReportImageToR2,
  type Top10PresetKey,
} from "@/lib/editorialReportsService";
import {
  resolveEditorialItemImageUrl,
  type EditorialReportItem,
  type EditorialReportRecord,
  type EditorialReportStatus,
} from "@/types/editorialReport";

type EditorTab = "general" | "items" | "blocks";

const PRESET_OPTIONS: Array<{ key: Top10PresetKey; label: string }> = [
  { key: "top_10_destinos", label: "Top 10 Destinos" },
  { key: "top_10_posadas", label: "Top 10 Posadas" },
  { key: "top_10_hoteles", label: "Top 10 Hoteles" },
  { key: "top_10_acuaticos", label: "Top 10 Animales Acuáticos Autóctonos" },
  { key: "blank", label: "Plantilla Top 10 en Blanco" },
];

function formatKb(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 KB";
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function AdminEditorialReports() {
  const qc = useQueryClient();

  const {
    data: queryResult,
    isLoading,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["admin-editorial-reports"],
    queryFn: fetchAdminEditorialReports,
    staleTime: 0,
    refetchOnMount: "always",
  });

  const reports = queryResult?.reports || [buildAvesSeedReportRecord()];
  const tableReady = queryResult?.tableReady ?? true;
  const loadError = queryResult?.error;

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | EditorialReportStatus>("all");
  const [activeReport, setActiveReport] = useState<EditorialReportRecord>(() =>
    buildAvesSeedReportRecord()
  );
  const [selectedItemIdx, setSelectedItemIdx] = useState<number>(0);
  const [editorTab, setEditorTab] = useState<EditorTab>("items");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<{
    target: string;
    phase: "validating" | "optimizing" | "uploading" | "saving_db" | "success" | "error";
    progressPct: number;
    message: string;
    detail?: string;
  } | null>(null);
  const itemFileInputRef = useRef<HTMLInputElement | null>(null);
  const ogFileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [presetMenuOpen, setPresetMenuOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "warning" | "error";
    title: string;
    detail: string;
  } | null>(null);

  // Sincronizar selección inicial cuando llegan datos reales de Supabase
  useEffect(() => {
    if (!queryResult?.reports?.length) return;
    setActiveReport((prev) => {
      if (prev.id) {
        const refreshed = queryResult.reports.find((r) => r.id === prev.id);
        return refreshed || prev;
      }
      const bySlug = queryResult.reports.find((r) => r.slug === prev.slug);
      return bySlug || queryResult.reports[0];
    });
  }, [queryResult?.reports]);

  const filteredReports = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return reports.filter((rep) => {
      if (statusFilter !== "all" && rep.status !== statusFilter) return false;
      if (!q) return true;
      return (
        rep.title.toLowerCase().includes(q) ||
        rep.slug.toLowerCase().includes(q) ||
        rep.canonical_path.toLowerCase().includes(q)
      );
    });
  }, [reports, searchTerm, statusFilter]);

  const activeItem: EditorialReportItem | null =
    activeReport.items[selectedItemIdx] || activeReport.items[0] || null;

  const updateReportField = <K extends keyof EditorialReportRecord>(
    field: K,
    value: EditorialReportRecord[K]
  ) => {
    setActiveReport((prev) => ({ ...prev, [field]: value }));
  };

  const updateItemAt = (
    idx: number,
    updater: (prev: EditorialReportItem) => EditorialReportItem
  ) => {
    setActiveReport((prev) => {
      const nextItems = prev.items.map((it, i) => (i === idx ? updater(it) : it));
      const derivedGroups = Array.from(
        new Set(nextItems.map((it) => it.filter_group.trim()).filter(Boolean))
      );
      return {
        ...prev,
        items: nextItems,
        filter_groups: derivedGroups.length > 0 ? derivedGroups : prev.filter_groups,
      };
    });
  };

  const moveItem = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= activeReport.items.length) return;
    setActiveReport((prev) => {
      const cloned = [...prev.items];
      const [moved] = cloned.splice(idx, 1);
      cloned.splice(target, 0, moved);
      return {
        ...prev,
        items: cloned.map((it, i) => ({ ...it, order: i + 1 })),
      };
    });
    setSelectedItemIdx(target);
  };

  const addNewItem = () => {
    const nextOrder = activeReport.items.length + 1;
    const defaultGroup = activeReport.filter_groups[0] || "General";
    const newItem: EditorialReportItem = {
      id: `item-${Date.now().toString(36)}`,
      slug: `elemento-${nextOrder}`,
      order: nextOrder,
      title: `Nuevo Elemento #${nextOrder}`,
      subtitle: "",
      filter_group: defaultGroup,
      location_label: "Venezuela",
      habitat_or_context: "",
      status_badge: "Verificado HDV",
      highlights: ["Rasgo destacado #1."],
      best_time_label: "Todo el año",
      field_tip: "",
      image_key: null,
      image_url: null,
      fallback_image_path: "/images/placeholder-hdv.svg",
      image_alt: `Elemento #${nextOrder} — ${activeReport.title}`,
      accent_hex: "#00C8D4",
      links: {
        primary_label: "Explorar destinos",
        primary_href: "/destinos",
        lodging_label: "Ver alojamientos cercanos (0% comisiones)",
        lodging_href: "/establecimientos",
      },
    };
    setActiveReport((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
    }));
    setSelectedItemIdx(activeReport.items.length);
  };

  const removeItemAt = (idx: number) => {
    if (activeReport.items.length <= 1) return;
    setActiveReport((prev) => ({
      ...prev,
      items: prev.items
        .filter((_, i) => i !== idx)
        .map((it, i) => ({ ...it, order: i + 1 })),
    }));
    setSelectedItemIdx((prev) => Math.max(0, Math.min(prev, activeReport.items.length - 2)));
  };

  const syncSavedReportIntoListCache = (saved: EditorialReportRecord) => {
    qc.setQueryData<{
      reports: EditorialReportRecord[];
      tableReady: boolean;
      error?: string;
    }>(["admin-editorial-reports"], (prev) => {
      if (!prev) return prev;
      const exists = prev.reports.some(
        (r) => (saved.id && r.id === saved.id) || r.slug === saved.slug
      );
      const nextReports = exists
        ? prev.reports.map((r) =>
            (saved.id && r.id === saved.id) || r.slug === saved.slug ? saved : r
          )
        : [saved, ...prev.reports];
      return {
        ...prev,
        tableReady: true,
        reports: nextReports,
      };
    });
    void qc.invalidateQueries({ queryKey: ["editorial-report-canonical"] });
    void qc.invalidateQueries({ queryKey: ["editorial-report-slug"] });
    void qc.invalidateQueries({ queryKey: ["published-editorial-reports-block"] });
  };

  const handleSave = async (targetStatus?: EditorialReportStatus) => {
    setFeedback(null);
    setSaving(true);
    try {
      const toSave: EditorialReportRecord = {
        ...activeReport,
        status: targetStatus || activeReport.status,
      };
      const saved = await saveEditorialReport(toSave);
      setActiveReport(saved);
      syncSavedReportIntoListCache(saved);
      await qc.invalidateQueries({ queryKey: ["admin-editorial-reports"] });
      void qc.refetchQueries({ queryKey: ["admin-editorial-reports"] });
      await qc.invalidateQueries({ queryKey: ["editorial-report-canonical"] });
      await qc.invalidateQueries({ queryKey: ["editorial-report-slug"] });
      setFeedback({
        type: "success",
        title:
          saved.status === "published"
            ? "Reportaje publicado y disponible en vivo"
            : "Borrador guardado en Supabase (public.editorial_reports)",
        detail: `Ruta canónica: ${saved.canonical_path} · ${saved.items.length} ítems guardados. Al regenerar el sitemap o visitar /sitemap.xml se incluirá automáticamente si está publicado.`,
      });
    } catch (err: any) {
      setFeedback({
        type: "error",
        title: "No se pudo guardar el reportaje",
        detail:
          err?.message ||
          "Verifica que la migración supabase/migrations/20261219_editorial_reports_rls_and_seed.sql haya sido ejecutada en Supabase.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteReport = async () => {
    if (!activeReport.id) return;
    if (activeReport.slug === "aves-de-venezuela-por-zona") {
      setFeedback({
        type: "warning",
        title: "Reportaje canónico protegido",
        detail:
          "El reportaje canónico de Aves de Venezuela por Zona no debe eliminarse para preservar su autoridad SEO; puedes editarlo o cambiar su estado.",
      });
      return;
    }
    const ok = window.confirm(
      `¿Eliminar permanentemente el reportaje "${activeReport.title}"?`
    );
    if (!ok) return;

    setDeleting(true);
    try {
      await deleteEditorialReport(activeReport.id);
      await qc.invalidateQueries({ queryKey: ["admin-editorial-reports"] });
      const next = reports.find((r) => r.id !== activeReport.id) || buildAvesSeedReportRecord();
      setActiveReport(next);
      setSelectedItemIdx(0);
      setFeedback({
        type: "success",
        title: "Reportaje eliminado",
        detail: `Se eliminó "${activeReport.title}" de public.editorial_reports.`,
      });
    } catch (err: any) {
      setFeedback({
        type: "error",
        title: "Error al eliminar",
        detail: err?.message || "No se pudo eliminar el reportaje.",
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleCreatePreset = (preset: Top10PresetKey) => {
    const draft = buildEditorialReportPreset(preset);
    setActiveReport(draft);
    setSelectedItemIdx(0);
    setEditorTab("general");
    setPresetMenuOpen(false);
    setFeedback({
      type: "success",
      title: `Plantilla "${draft.title}" preparada como borrador`,
      detail:
        "Personaliza el slug, los 10 ítems y sube sus fotos optimizadas a Cloudflare R2 antes de publicar.",
    });
  };

  const handleDuplicateActive = () => {
    const copy = duplicateEditorialReportDraft(activeReport);
    setActiveReport(copy);
    setSelectedItemIdx(0);
    setEditorTab("general");
    setFeedback({
      type: "success",
      title: "Reportaje duplicado en modo borrador",
      detail: `Nueva ruta sugerida: ${copy.canonical_path}. Ajusta título, slug e ítems y guarda en Supabase.`,
    });
  };

  const handleUploadItemImage = async (
    idx: number,
    file: File | null | undefined,
    inputEl?: HTMLInputElement | null
  ) => {
    const targetKey = `item-${idx}`;
    if (!file) {
      if (inputEl) inputEl.value = "";
      return;
    }
    const item = activeReport.items[idx];
    if (!item) {
      if (inputEl) inputEl.value = "";
      return;
    }

    setUploadingKey(targetKey);
    setFeedback(null);
    setUploadStatus({
      target: targetKey,
      phase: "validating",
      progressPct: 8,
      message: `Preparando ${file.name} (${formatKb(file.size)})...`,
    });

    try {
      const uploaded = await uploadEditorialReportImageToR2({
        file,
        reportSlug: activeReport.slug || "reportaje",
        itemSlug: item.slug || `item-${idx + 1}`,
        onProgress: (ev) => {
          setUploadStatus({
            target: targetKey,
            phase: ev.phase,
            progressPct: ev.progressPct,
            message: ev.label,
          });
        },
      });

      const nextItems = activeReport.items.map((it, i) =>
        i === idx
          ? {
              ...it,
              image_key: uploaded.image_key,
              image_url: uploaded.image_url,
            }
          : it
      );
      const nextReport: EditorialReportRecord = {
        ...activeReport,
        items: nextItems,
      };
      setActiveReport(nextReport);

      setUploadStatus({
        target: targetKey,
        phase: "saving_db",
        progressPct: 96,
        message: "Guardando image_key e image_url en public.editorial_reports...",
      });

      let persistedInDb = false;
      let dbSaveErrMsg: string | null = null;
      try {
        const saved = await saveEditorialReport(nextReport);
        setActiveReport(saved);
        syncSavedReportIntoListCache(saved);
        persistedInDb = true;
        await qc.invalidateQueries({ queryKey: ["admin-editorial-reports"] });
        void qc.refetchQueries({ queryKey: ["admin-editorial-reports"] });
        await qc.invalidateQueries({ queryKey: ["editorial-report-canonical"] });
        await qc.invalidateQueries({ queryKey: ["editorial-report-slug"] });
      } catch (dbErr: any) {
        dbSaveErrMsg = String(dbErr?.message || "No se pudo guardar en Supabase");
      }

      const sizeSummary = `${formatKb(uploaded.original_bytes)} → ${formatKb(uploaded.size_bytes)}${uploaded.converted_to_webp ? " (.webp)" : ""}`;
      const detailText = persistedInDb
        ? `Subida a R2 (${uploaded.image_key}) y guardada en editorial_reports (${sizeSummary}).`
        : `Imagen subida a R2 (${uploaded.image_key}, ${sizeSummary}), pero no se pudo actualizar editorial_reports todavía: ${dbSaveErrMsg}`;

      setUploadStatus({
        target: targetKey,
        phase: "success",
        progressPct: 100,
        message: persistedInDb
          ? "Imagen subida a Cloudflare R2 y guardada en Supabase"
          : "Imagen subida a Cloudflare R2 (pendiente guardar en BD)",
        detail: detailText,
      });

      setFeedback({
        type: persistedInDb ? "success" : "warning",
        title: persistedInDb
          ? "Imagen optimizada en Cloudflare R2 y persistida en editorial_reports"
          : "Imagen subida a R2, pero pendiente persistir en editorial_reports",
        detail: detailText,
      });
    } catch (err: any) {
      const errorMsg = String(
        err?.message || "Error inesperado al subir la imagen a Cloudflare R2."
      );
      console.error("[AdminEditorialReports] Error subiendo imagen a R2:", err);
      setUploadStatus({
        target: targetKey,
        phase: "error",
        progressPct: 0,
        message: "Falló la subida a Cloudflare R2",
        detail: errorMsg,
      });
      setFeedback({
        type: "error",
        title: "No se pudo subir la imagen a Cloudflare R2",
        detail: errorMsg,
      });
    } finally {
      setUploadingKey(null);
      if (inputEl) {
        inputEl.value = "";
      }
      if (itemFileInputRef.current) {
        itemFileInputRef.current.value = "";
      }
    }
  };

  const handleUploadOgImage = async (
    file: File | null | undefined,
    inputEl?: HTMLInputElement | null
  ) => {
    const targetKey = "og-cover";
    if (!file) {
      if (inputEl) inputEl.value = "";
      return;
    }

    setUploadingKey(targetKey);
    setFeedback(null);
    setUploadStatus({
      target: targetKey,
      phase: "validating",
      progressPct: 10,
      message: `Preparando portada ${file.name}...`,
    });

    try {
      const uploaded = await uploadEditorialReportImageToR2({
        file,
        reportSlug: activeReport.slug || "reportaje",
        itemSlug: "og-cover",
        onProgress: (ev) => {
          setUploadStatus({
            target: targetKey,
            phase: ev.phase,
            progressPct: ev.progressPct,
            message: ev.label,
          });
        },
      });
      const nextReport: EditorialReportRecord = {
        ...activeReport,
        og_image_url: uploaded.image_url,
      };
      setActiveReport(nextReport);
      try {
        const saved = await saveEditorialReport(nextReport);
        setActiveReport(saved);
        await qc.invalidateQueries({ queryKey: ["admin-editorial-reports"] });
      } catch {
        // se puede guardar manualmente luego si la tabla aún no está lista
      }

      setUploadStatus({
        target: targetKey,
        phase: "success",
        progressPct: 100,
        message: "Portada Open Graph subida a Cloudflare R2",
        detail: `${uploaded.image_url} (${formatKb(uploaded.size_bytes)})`,
      });
      setFeedback({
        type: "success",
        title: "Portada Open Graph subida a Cloudflare R2",
        detail: `URL pública: ${uploaded.image_url} (${formatKb(uploaded.size_bytes)}).`,
      });
    } catch (err: any) {
      const errorMsg = String(
        err?.message || "Error al subir portada OG a Cloudflare R2."
      );
      console.error("[AdminEditorialReports] Error subiendo portada OG a R2:", err);
      setUploadStatus({
        target: targetKey,
        phase: "error",
        progressPct: 0,
        message: "Falló la subida de portada OG a R2",
        detail: errorMsg,
      });
      setFeedback({
        type: "error",
        title: "Error subiendo portada OG a R2",
        detail: errorMsg,
      });
    } finally {
      setUploadingKey(null);
      if (inputEl) {
        inputEl.value = "";
      }
      if (ogFileInputRef.current) {
        ogFileInputRef.current.value = "";
      }
    }
  };

  return (
    <div className="min-h-full bg-slate-50 text-[#1e293b] p-4 sm:p-6 lg:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Cabecera principal */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span
              className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm"
              style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
            >
              <Layers className="w-6 h-6 text-white" />
            </span>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#00C8D4]">
                CMS MARKETING & SEO · CLOUDFLARE R2 + SUPABASE JSONB
              </p>
              <h1
                className="text-2xl sm:text-3xl font-bold text-[#0f172a]"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                Reportajes Top-10
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Crea, duplica y publica guías Top-10 reutilizables con imágenes optimizadas en Cloudflare R2 y publicación automática en <code className="font-mono text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">/sitemap.xml</code>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`} />
              Actualizar
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setPresetMenuOpen((v) => !v)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs font-extrabold shadow-sm cursor-pointer"
                style={{ background: "linear-gradient(135deg, #00C8D4 0%, #0284c7 100%)" }}
              >
                <Plus className="w-4 h-4" />
                Nuevo Reportaje Top-10
              </button>

              {presetMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl border border-slate-200 shadow-2xl p-2 z-30">
                  <p className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Elige una plantilla inicial
                  </p>
                  {PRESET_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handleCreatePreset(opt.key)}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-cyan-50 text-xs font-bold text-[#0f172a] flex items-center gap-2 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#FF0096] shrink-0" />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleDuplicateActive}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-[#9B00CC]" />
              Duplicar activo
            </button>
          </div>
        </div>

        {/* Alerta de migración pendiente */}
        {!tableReady && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 space-y-1">
              <p className="font-black">
                Tabla `public.editorial_reports` pendiente de aplicar en Supabase
              </p>
              <p>
                Ejecuta{" "}
                <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-amber-200">
                  supabase/migrations/20261219_editorial_reports_rls_and_seed.sql
                </code>{" "}
                en el SQL Editor de Supabase para habilitar guardado y publicación persistente.{" "}
                {loadError ? `(${loadError})` : ""}
              </p>
            </div>
          </div>
        )}

        {/* Feedback de acciones */}
        {feedback && (
          <div
            className={`rounded-2xl border p-4 flex items-start justify-between gap-3 ${
              feedback.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : feedback.type === "warning"
                  ? "bg-amber-50 border-amber-200 text-amber-900"
                  : "bg-rose-50 border-rose-200 text-rose-900"
            }`}
          >
            <div className="flex items-start gap-2.5 text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-black">{feedback.title}</p>
                <p className="mt-0.5 opacity-90">{feedback.detail}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Grid principal: Lista izquierda + Editor derecha */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Columna izquierda: Catálogo de Reportajes */}
          <aside className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar reportaje o slug..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-[#0f172a] focus:outline-none focus:bg-white focus:border-[#00C8D4]"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { key: "all", label: "Todos" },
                    { key: "published", label: "Publicados" },
                    { key: "draft", label: "Borradores" },
                    { key: "archived", label: "Archivados" },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setStatusFilter(st.key)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      statusFilter === st.key
                        ? "bg-[#0e011f] text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100 max-h-[620px] overflow-y-auto">
              {isLoading ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#00C8D4]" />
                  Cargando reportajes...
                </div>
              ) : filteredReports.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  Sin reportajes para este filtro.
                </div>
              ) : (
                filteredReports.map((rep) => {
                  const isCurrent =
                    (activeReport.id && rep.id === activeReport.id) ||
                    rep.slug === activeReport.slug;
                  const effectiveRep = isCurrent ? activeReport : rep;
                  const r2Count = effectiveRep.items.filter((i) =>
                    Boolean(i.image_url && String(i.image_url).trim().length > 0)
                  ).length;
                  return (
                    <button
                      key={rep.id || rep.slug}
                      type="button"
                      onClick={() => {
                        setActiveReport(rep);
                        setSelectedItemIdx(0);
                        setUploadStatus(null);
                        setFeedback(null);
                      }}
                      className={`w-full text-left p-4 transition-colors cursor-pointer ${
                        isCurrent ? "bg-cyan-50/70 border-l-4 border-l-[#00C8D4]" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            effectiveRep.status === "published"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : effectiveRep.status === "archived"
                                ? "bg-slate-100 text-slate-600 border border-slate-200"
                                : "bg-amber-50 text-amber-800 border border-amber-200"
                          }`}
                        >
                          {effectiveRep.status === "published"
                            ? "Publicado"
                            : effectiveRep.status === "archived"
                              ? "Archivado"
                              : "Borrador"}
                        </span>
                        <span
                          className={`text-[10px] font-bold ${
                            r2Count > 0 ? "text-emerald-700" : "text-slate-400"
                          }`}
                          title={`${r2Count} de ${effectiveRep.items.length} ítems de este reportaje tienen foto real hospedada en Cloudflare R2`}
                        >
                          {effectiveRep.items.length} ítems · {r2Count} R2
                        </span>
                      </div>
                      <p className="text-sm font-black text-[#0f172a] mt-1.5 line-clamp-1">
                        {effectiveRep.title}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 mt-0.5 truncate">
                        {effectiveRep.canonical_path}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Columna derecha: Editor Completo */}
          <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            {/* Barra superior del editor */}
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {(
                  [
                    { key: "items", label: `Ítems Top-10 (${activeReport.items.length})`, icon: ImageIcon },
                    { key: "general", label: "General y SEO", icon: Globe },
                    { key: "blocks", label: "Métricas, Consejos y CTA", icon: FileText },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setEditorTab(tab.key)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                        editorTab === tab.key
                          ? "bg-[#0e011f] text-white shadow-xs"
                          : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-[#00C8D4]" />
                  Vista Previa
                </button>
                {activeReport.status === "published" && (
                  <a
                    href={activeReport.canonical_path}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 text-xs font-bold text-cyan-800"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Ver en Vivo
                  </a>
                )}
              </div>
            </div>

            {/* PESTAÑA 1: GENERAL Y SEO */}
            {editorTab === "general" && (
              <div className="p-5 sm:p-6 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                      Título principal (H1)
                    </label>
                    <input
                      type="text"
                      value={activeReport.title}
                      onChange={(e) => updateReportField("title", e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-[#0f172a] focus:outline-none focus:border-[#00C8D4]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                      Slug único
                    </label>
                    <input
                      type="text"
                      value={activeReport.slug}
                      onChange={(e) => {
                        const nextSlug = slugifyEditorialText(e.target.value);
                        updateReportField("slug", nextSlug);
                        if (activeReport.canonical_path.startsWith("/reportajes/")) {
                          updateReportField("canonical_path", `/reportajes/${nextSlug}`);
                        }
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs text-[#0f172a] focus:outline-none focus:border-[#00C8D4]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                      Ruta canónica (`canonical_path`)
                    </label>
                    <input
                      type="text"
                      value={activeReport.canonical_path}
                      onChange={(e) => updateReportField("canonical_path", e.target.value)}
                      placeholder="/reportajes/top-10-posadas"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs text-[#0f172a] focus:outline-none focus:border-[#00C8D4]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                      Kicker superior (mayúsculas)
                    </label>
                    <input
                      type="text"
                      value={activeReport.category_kicker}
                      onChange={(e) => updateReportField("category_kicker", e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-[#0f172a]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                      Estado de publicación
                    </label>
                    <select
                      value={activeReport.status}
                      onChange={(e) =>
                        updateReportField("status", e.target.value as EditorialReportStatus)
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-[#0f172a] bg-white"
                    >
                      <option value="draft">Borrador (solo visible en CMS)</option>
                      <option value="published">Publicado (visible + en sitemap.xml)</option>
                      <option value="archived">Archivado (oculto del público)</option>
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                      Subtítulo / Introducción del Hero
                    </label>
                    <textarea
                      rows={3}
                      value={activeReport.subtitle}
                      onChange={(e) => updateReportField("subtitle", e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-[#0f172a]"
                    />
                  </div>
                </div>

                {/* Bloque SEO y Open Graph */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#9B00CC]">
                    Metadatos SEO, Sitemap y Portada Open Graph (R2)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Meta Title (`&lt;title&gt;`)
                      </label>
                      <input
                        type="text"
                        value={activeReport.seo_title}
                        onChange={(e) => updateReportField("seo_title", e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Meta Description
                      </label>
                      <textarea
                        rows={2}
                        value={activeReport.seo_description}
                        onChange={(e) => updateReportField("seo_description", e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Imagen Open Graph / Portada R2
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={activeReport.og_image_url || ""}
                          onChange={(e) => updateReportField("og_image_url", e.target.value)}
                          className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono text-xs"
                        />
                        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00C8D4] hover:opacity-95 text-white text-xs font-extrabold cursor-pointer">
                          {uploadingKey === "og-cover" ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>Subir OG a R2</span>
                          <input
                            ref={ogFileInputRef}
                            type="file"
                            accept=".webp,.jpg,.jpeg,.png,image/webp,image/jpeg,image/png"
                            className="hidden"
                            disabled={uploadingKey !== null}
                            onChange={(e) => {
                              const inputEl = e.currentTarget;
                              const selected = inputEl.files?.[0] ?? null;
                              void handleUploadOgImage(selected, inputEl);
                            }}
                          />
                        </label>
                      </div>
                      {uploadStatus && uploadStatus.target === "og-cover" && (
                        <div
                          className={`mt-2 p-2.5 rounded-xl border text-[11px] ${
                            uploadStatus.phase === "error"
                              ? "bg-rose-50 border-rose-200 text-rose-800"
                              : uploadStatus.phase === "success"
                                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                                : "bg-cyan-50 border-cyan-200 text-cyan-900"
                          }`}
                        >
                          <p className="font-extrabold">{uploadStatus.message}</p>
                          {uploadStatus.detail && (
                            <p className="mt-0.5 break-words">{uploadStatus.detail}</p>
                          )}
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Prioridad Sitemap
                      </label>
                      <select
                        value={activeReport.sitemap_priority}
                        onChange={(e) => updateReportField("sitemap_priority", e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                      >
                        <option value="0.9">0.9 (Alta)</option>
                        <option value="0.8">0.8 (Estándar Editorial)</option>
                        <option value="0.7">0.7 (Secundaria)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Frecuencia Sitemap (`changefreq`)
                      </label>
                      <select
                        value={activeReport.sitemap_changefreq}
                        onChange={(e) => updateReportField("sitemap_changefreq", e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                      >
                        <option value="weekly">weekly</option>
                        <option value="monthly">monthly</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* PESTAÑA 2: EDITOR DE LOS 10 ÍTEMS + SUBIDA CLOUDFLARE R2 */}
            {editorTab === "items" && (
              <div className="p-5 sm:p-6 space-y-5">
                {/* Selector horizontal de ítems 1..10 */}
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex flex-wrap gap-1.5">
                    {activeReport.items.map((item, idx) => {
                      const hasR2 = Boolean(item.image_url);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedItemIdx(idx)}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer flex items-center gap-1.5 ${
                            selectedItemIdx === idx
                              ? "bg-[#00C8D4] text-white border-[#00C8D4] shadow-xs"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#00C8D4]"
                          }`}
                        >
                          <span className="tabular-nums">#{idx + 1}</span>
                          <span className="max-w-[110px] truncate">{item.title}</span>
                          {hasR2 && (
                            <Cloud
                              className={`w-3 h-3 shrink-0 ${
                                selectedItemIdx === idx ? "text-white" : "text-emerald-600"
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={addNewItem}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0f172a] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#FF0096]" />
                    Agregar ítem
                  </button>
                </div>

                {activeItem && (
                  <div className="border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-5 bg-slate-50/40">
                    {/* Controles de orden y borrado */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/80">
                      <h3 className="text-sm font-black text-[#0f172a]">
                        Editando Puesto #{selectedItemIdx + 1}: {activeItem.title}
                      </h3>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={selectedItemIdx === 0}
                          onClick={() => moveItem(selectedItemIdx, -1)}
                          className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                          title="Subir puesto"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={selectedItemIdx >= activeReport.items.length - 1}
                          onClick={() => moveItem(selectedItemIdx, 1)}
                          className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                          title="Bajar puesto"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={activeReport.items.length <= 1}
                          onClick={() => removeItemAt(selectedItemIdx)}
                          className="p-1.5 rounded-lg bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                          title="Eliminar ítem"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Zona de imagen + Subida directa a Cloudflare R2 (.webp) */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start bg-white p-4 rounded-2xl border border-slate-200">
                      <div className="md:col-span-5">
                        <div className="aspect-[800/520] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                          <img
                            src={resolveEditorialItemImageUrl(activeItem)}
                            alt={activeItem.image_alt}
                            width={800}
                            height={520}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                      <div className="md:col-span-7 space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {activeItem.image_url ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-extrabold text-emerald-700">
                              <Cloud className="w-3.5 h-3.5" />
                              Hospedada en Cloudflare R2
                            </span>
                          ) : activeItem.image_key ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-extrabold text-amber-800">
                              <ImageIcon className="w-3.5 h-3.5" />
                              Slot R2 reservado · Fallback SVG activo
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-extrabold text-amber-800">
                              <ImageIcon className="w-3.5 h-3.5" />
                              Fallback SVG local activo (sube foto real a R2)
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            ref={itemFileInputRef}
                            type="file"
                            accept=".webp,.jpg,.jpeg,.png,image/webp,image/jpeg,image/png"
                            className="hidden"
                            disabled={uploadingKey !== null}
                            onChange={(e) => {
                              const inputEl = e.currentTarget;
                              const selected = inputEl.files?.[0] ?? null;
                              void handleUploadItemImage(selectedItemIdx, selected, inputEl);
                            }}
                          />
                          <button
                            type="button"
                            disabled={uploadingKey !== null}
                            onClick={() => itemFileInputRef.current?.click()}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs font-extrabold cursor-pointer shadow-xs disabled:opacity-60"
                            style={{
                              background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)",
                            }}
                          >
                            {uploadingKey === `item-${selectedItemIdx}` ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Optimizando y subiendo a R2...</span>
                              </>
                            ) : (
                              <>
                                <Upload className="w-4 h-4" />
                                <span>Subir imagen a Cloudflare R2 (.webp)</span>
                              </>
                            )}
                          </button>

                          {activeItem.image_url && (
                            <button
                              type="button"
                              onClick={() =>
                                updateItemAt(selectedItemIdx, (prev) => ({
                                  ...prev,
                                  image_url: null,
                                }))
                              }
                              className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-600 cursor-pointer"
                            >
                              Usar fallback SVG
                            </button>
                          )}
                        </div>

                        {/* Feedback visible en línea (progreso, éxito o error HTTP/CORS exacto) */}
                        {uploadStatus && uploadStatus.target === `item-${selectedItemIdx}` && (
                          <div
                            role={uploadStatus.phase === "error" ? "alert" : "status"}
                            className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                              uploadStatus.phase === "error"
                                ? "bg-rose-50 border-rose-300 text-rose-900"
                                : uploadStatus.phase === "success"
                                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                                  : "bg-cyan-50 border-cyan-200 text-cyan-950"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-extrabold flex items-center gap-1.5">
                                {uploadStatus.phase === "error" ? (
                                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                                ) : uploadStatus.phase === "success" ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                ) : (
                                  <Loader2 className="w-4 h-4 animate-spin text-[#00C8D4] shrink-0" />
                                )}
                                <span>{uploadStatus.message}</span>
                              </span>
                              {uploadStatus.phase !== "error" && (
                                <span className="text-[11px] font-black tabular-nums">
                                  {uploadStatus.progressPct}%
                                </span>
                              )}
                            </div>

                            {uploadStatus.phase !== "error" && (
                              <div className="w-full h-1.5 rounded-full bg-white/80 overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-200"
                                  style={{
                                    width: `${uploadStatus.progressPct}%`,
                                    background:
                                      uploadStatus.phase === "success"
                                        ? "#10b981"
                                        : "linear-gradient(90deg, #FF0096 0%, #00C8D4 100%)",
                                  }}
                                />
                              </div>
                            )}

                            {uploadStatus.detail && (
                              <p className="text-[11px] leading-snug break-words opacity-95">
                                {uploadStatus.detail}
                              </p>
                            )}
                          </div>
                        )}

                        {activeItem.image_key && (
                          <p className="text-[11px] font-mono text-slate-500 break-all">
                            <strong>R2 Key:</strong> {activeItem.image_key}
                          </p>
                        )}
                        {activeItem.image_url && (
                          <p className="text-[11px] font-mono text-cyan-700 break-all">
                            <strong>URL Pública:</strong> {activeItem.image_url}
                          </p>
                        )}

                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Atributo ALT SEO (nombre + científico/detalle + región)
                          </label>
                          <input
                            type="text"
                            value={activeItem.image_alt}
                            onChange={(e) =>
                              updateItemAt(selectedItemIdx, (prev) => ({
                                ...prev,
                                image_alt: e.target.value,
                              }))
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Campos de ficha técnica */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Nombre / Título
                        </label>
                        <input
                          type="text"
                          value={activeItem.title}
                          onChange={(e) =>
                            updateItemAt(selectedItemIdx, (prev) => ({
                              ...prev,
                              title: e.target.value,
                              slug: slugifyEditorialText(e.target.value || prev.slug),
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Subtítulo / Nombre científico (cursiva)
                        </label>
                        <input
                          type="text"
                          value={activeItem.subtitle}
                          onChange={(e) =>
                            updateItemAt(selectedItemIdx, (prev) => ({
                              ...prev,
                              subtitle: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs italic"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Grupo de filtro (chip)
                        </label>
                        <input
                          type="text"
                          value={activeItem.filter_group}
                          onChange={(e) =>
                            updateItemAt(selectedItemIdx, (prev) => ({
                              ...prev,
                              filter_group: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Distinción / Etiqueta superior
                        </label>
                        <input
                          type="text"
                          value={activeItem.badge || ""}
                          onChange={(e) =>
                            updateItemAt(selectedItemIdx, (prev) => ({
                              ...prev,
                              badge: e.target.value || undefined,
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Zona / Región en Venezuela
                        </label>
                        <input
                          type="text"
                          value={activeItem.location_label}
                          onChange={(e) =>
                            updateItemAt(selectedItemIdx, (prev) => ({
                              ...prev,
                              location_label: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Estado / Categoría de conservación o verificación
                        </label>
                        <input
                          type="text"
                          value={activeItem.status_badge}
                          onChange={(e) =>
                            updateItemAt(selectedItemIdx, (prev) => ({
                              ...prev,
                              status_badge: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Hábitat / Parque Nacional / Entorno
                        </label>
                        <textarea
                          rows={2}
                          value={activeItem.habitat_or_context}
                          onChange={(e) =>
                            updateItemAt(selectedItemIdx, (prev) => ({
                              ...prev,
                              habitat_or_context: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Mejor época y hora de avistamiento / visita
                        </label>
                        <input
                          type="text"
                          value={activeItem.best_time_label}
                          onChange={(e) =>
                            updateItemAt(selectedItemIdx, (prev) => ({
                              ...prev,
                              best_time_label: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Rasgos clave / Destacados (una línea por viñeta)
                        </label>
                        <textarea
                          rows={4}
                          value={activeItem.highlights.join("\n")}
                          onChange={(e) =>
                            updateItemAt(selectedItemIdx, (prev) => ({
                              ...prev,
                              highlights: e.target.value
                                .split("\n")
                                .map((l) => l.trim())
                                .filter(Boolean),
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Consejo de campo
                        </label>
                        <textarea
                          rows={2}
                          value={activeItem.field_tip}
                          onChange={(e) =>
                            updateItemAt(selectedItemIdx, (prev) => ({
                              ...prev,
                              field_tip: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>

                      {/* Enlaces internos SEO */}
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Enlace destino (etiqueta)
                        </label>
                        <input
                          type="text"
                          value={activeItem.links.primary_label}
                          onChange={(e) =>
                            updateItemAt(selectedItemIdx, (prev) => ({
                              ...prev,
                              links: { ...prev.links, primary_label: e.target.value },
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Enlace destino (URL interna)
                        </label>
                        <input
                          type="text"
                          value={activeItem.links.primary_href}
                          onChange={(e) =>
                            updateItemAt(selectedItemIdx, (prev) => ({
                              ...prev,
                              links: { ...prev.links, primary_href: e.target.value },
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Enlace alojamientos (etiqueta)
                        </label>
                        <input
                          type="text"
                          value={activeItem.links.lodging_label}
                          onChange={(e) =>
                            updateItemAt(selectedItemIdx, (prev) => ({
                              ...prev,
                              links: { ...prev.links, lodging_label: e.target.value },
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Enlace alojamientos (URL interna)
                        </label>
                        <input
                          type="text"
                          value={activeItem.links.lodging_href}
                          onChange={(e) =>
                            updateItemAt(selectedItemIdx, (prev) => ({
                              ...prev,
                              links: { ...prev.links, lodging_href: e.target.value },
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono text-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* PESTAÑA 3: MÉTRICAS, CONSEJOS Y CTA */}
            {editorTab === "blocks" && (
              <div className="p-5 sm:p-6 space-y-5">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#00C8D4]">
                    4 Tarjetas Métricas del Hero
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeReport.hero_metrics.map((metric, mIdx) => (
                      <div key={mIdx} className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                        <input
                          type="text"
                          value={metric.label}
                          onChange={(e) =>
                            updateReportField(
                              "hero_metrics",
                              activeReport.hero_metrics.map((m, i) =>
                                i === mIdx ? { ...m, label: e.target.value } : m
                              )
                            )
                          }
                          placeholder="Etiqueta"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                        />
                        <input
                          type="text"
                          value={metric.value}
                          onChange={(e) =>
                            updateReportField(
                              "hero_metrics",
                              activeReport.hero_metrics.map((m, i) =>
                                i === mIdx ? { ...m, value: e.target.value } : m
                              )
                            )
                          }
                          placeholder="Valor"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#FF0096]">
                    Sección de Cierre CTA (0% Comisiones)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Título del bloque CTA
                      </label>
                      <input
                        type="text"
                        value={activeReport.cta_section.title}
                        onChange={(e) =>
                          updateReportField("cta_section", {
                            ...activeReport.cta_section,
                            title: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Descripción del CTA
                      </label>
                      <textarea
                        rows={2}
                        value={activeReport.cta_section.body}
                        onChange={(e) =>
                          updateReportField("cta_section", {
                            ...activeReport.cta_section,
                            body: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Botón principal (texto)
                      </label>
                      <input
                        type="text"
                        value={activeReport.cta_section.primary_label}
                        onChange={(e) =>
                          updateReportField("cta_section", {
                            ...activeReport.cta_section,
                            primary_label: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Botón principal (ruta)
                      </label>
                      <input
                        type="text"
                        value={activeReport.cta_section.primary_href}
                        onChange={(e) =>
                          updateReportField("cta_section", {
                            ...activeReport.cta_section,
                            primary_href: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Pie de acciones Guardar / Publicar / Eliminar */}
            <div className="px-5 py-4 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
              <div>
                {activeReport.id && activeReport.slug !== "aves-de-venezuela-por-zona" && (
                  <button
                    type="button"
                    disabled={deleting || saving}
                    onClick={handleDeleteReport}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {deleting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                    Eliminar reportaje
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave("draft")}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-xs font-extrabold text-[#0f172a] cursor-pointer disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#00C8D4]" />
                  ) : (
                    <Save className="w-4 h-4 text-[#00C8D4]" />
                  )}
                  Guardar Borrador
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave("published")}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-extrabold shadow-sm cursor-pointer disabled:opacity-50"
                  style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Globe className="w-4 h-4" />
                  )}
                  Publicar Reportaje
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de Vista Previa en Vivo */}
      {previewOpen && (
        <div className="fixed inset-0 z-[9995] bg-[#0e011f]/75 backdrop-blur-xs flex flex-col">
          <div className="px-4 py-3 bg-[#0e011f] border-b border-white/15 flex items-center justify-between text-white shrink-0">
            <div className="flex items-center gap-2 text-xs font-bold">
              <Eye className="w-4 h-4 text-[#00C8D4]" />
              <span>Vista Previa Editorial — {activeReport.canonical_path}</span>
            </div>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
            >
              <X className="w-4 h-4" />
              Cerrar Vista Previa
            </button>
          </div>
          <div className="flex-1 overflow-y-auto bg-white">
            <EditorialReportTemplate report={activeReport} isPreviewMode />
          </div>
        </div>
      )}
    </div>
  );
}
