import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Anchor,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  Link2,
  Loader2,
  MapPin,
  Mic,
  Plus,
  Route as RouteIcon,
  Save,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import {
  compressFieldPhoto,
  createOrReuseCustomTag,
  ensureUniqueGuideSlug,
  fetchExpeditionTagCatalog,
  getPendingSyncSummary,
} from "@/lib/expeditionGuidesService";
import { getQuickPinCategoryIcon } from "@/components/guides/quickPinIcons";
import {
  DEFAULT_INTEGRITY_DISCLAIMER,
  ENVIRONMENT_OPTIONS,
  formatExpeditionDateTime,
  formatExpeditionDuration,
  getQuickPinCategoryMeta,
  MARINA_DOCK_TYPE_OPTIONS,
  PAYMENT_METHOD_OPTIONS,
  QUICK_PIN_CATEGORIES,
  ROAD_SURFACE_OPTIONS,
  slugifyGuideText,
  VEHICLE_RECOMMENDATION_OPTIONS,
  type ExpeditionCustomTag,
  type ExpeditionEnvironmentType,
  type ExpeditionGuideRecord,
  type ExpeditionGuideStatus,
  type ExpeditionMarinaBlock,
  type ExpeditionQuickPin,
  type ExpeditionRoadAccess,
  type ExpeditionStopItem,
  type ExpeditionTagGroupKey,
  type QuickPinCategory,
  type RecommendedVehicleType,
  type RoadSurfaceType,
} from "@/types/expeditionGuide";

interface DestinationOption {
  slug: string;
  name: string;
  state?: string | null;
}

interface ExpeditionDebriefModalProps {
  open: boolean;
  initialGuide: ExpeditionGuideRecord;
  existingSlugs: string[];
  destinations: DestinationOption[];
  currentUserId?: string | null;
  onClose: () => void;
  onSave: (guide: ExpeditionGuideRecord) => Promise<void>;
}

const TAG_GROUPS: ReadonlyArray<{ key: ExpeditionTagGroupKey; label: string }> = [
  { key: "vialidad", label: "Vialidad" },
  { key: "experiencia", label: "Experiencia" },
  { key: "gastronomia", label: "Gastronomía" },
  { key: "logistica", label: "Logística" },
  { key: "nautico", label: "Náutico" },
  { key: "servicios", label: "Servicios" },
  { key: "general", label: "General" },
];

function toDateTimeLocalValue(iso: string): string {
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return "";
  }
}

export function ExpeditionDebriefModal({
  open,
  initialGuide,
  existingSlugs,
  destinations,
  currentUserId,
  onClose,
  onSave,
}: ExpeditionDebriefModalProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [saving, setSaving] = useState(false);
  const [slugChecking, setSlugChecking] = useState(false);

  // Paso 1: Identidad, fecha/hora y URL única
  const [title, setTitle] = useState(initialGuide.title);
  const [slug, setSlug] = useState(initialGuide.slug);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [oneLineSummary, setOneLineSummary] = useState(initialGuide.one_line_summary);
  const [destinationSlug, setDestinationSlug] = useState(initialGuide.destination_slug || "");
  const [destinationName, setDestinationName] = useState(initialGuide.destination_name || "");
  const [stateName, setStateName] = useState(initialGuide.state_name || "");
  const [environmentType, setEnvironmentType] = useState<ExpeditionEnvironmentType>(
    initialGuide.environment_type || "montana"
  );
  const [recordedAtLocal, setRecordedAtLocal] = useState(
    toDateTimeLocalValue(initialGuide.expedition_recorded_at)
  );
  const [markFieldUpdateNow, setMarkFieldUpdateNow] = useState(false);

  // Paso 2: Pines capturados (cierre guiado pin por pin)
  const [pins, setPins] = useState<ExpeditionQuickPin[]>(
    initialGuide.route_data?.quick_pins || []
  );
  const [activePinIndex, setActivePinIndex] = useState(0);

  // Paso 3: Vialidad, Marina condicional, Advertencia, Logística y Etiquetas
  const initialRoad: ExpeditionRoadAccess = initialGuide.guide_data?.road_access || {
    surface_types: ["asfalto"],
    road_notes: "",
    recommended_vehicle: "sedan",
    vehicle_note: "",
  };
  const [surfaceTypes, setSurfaceTypes] = useState<RoadSurfaceType[]>(initialRoad.surface_types || []);
  const [recommendedVehicle, setRecommendedVehicle] = useState<RecommendedVehicleType>(
    initialRoad.recommended_vehicle || "sedan"
  );
  const [roadNotes, setRoadNotes] = useState(initialRoad.road_notes || "");
  const [vehicleNote, setVehicleNote] = useState(initialRoad.vehicle_note || "");

  const hasInitialMarina = Boolean(
    initialGuide.guide_data?.marina_access ||
      (initialGuide.route_data?.quick_pins || []).some((p) => p.category === "marina_muelle")
  );
  const [includeMarina, setIncludeMarina] = useState(hasInitialMarina);
  const [marinaDockType, setMarinaDockType] = useState<ExpeditionMarinaBlock["dock_type"]>(
    initialGuide.guide_data?.marina_access?.dock_type || "muelle"
  );
  const [marinaDockLabel, setMarinaDockLabel] = useState(
    initialGuide.guide_data?.marina_access?.dock_label || ""
  );
  const [marinaParking, setMarinaParking] = useState(
    initialGuide.guide_data?.marina_access?.parking_info || ""
  );
  const [marinaServicesText, setMarinaServicesText] = useState(
    (initialGuide.guide_data?.marina_access?.services || []).join(", ")
  );
  const [marinaScheduleNotes, setMarinaScheduleNotes] = useState(
    initialGuide.guide_data?.marina_access?.departure_return_notes || ""
  );
  const [marinaPrecautions, setMarinaPrecautions] = useState(
    initialGuide.guide_data?.marina_access?.navigation_precautions || ""
  );

  const [practicalWarning, setPracticalWarning] = useState(
    initialGuide.guide_data?.practical_warning || ""
  );
  const [fieldComment, setFieldComment] = useState(
    initialGuide.guide_data?.field_comment || ""
  );
  const [mobileSignal, setMobileSignal] = useState(
    initialGuide.guide_data?.logistics?.mobile_signal || ""
  );
  const [paymentMethods, setPaymentMethods] = useState<string[]>(
    initialGuide.guide_data?.logistics?.payment_methods || []
  );
  const [fuelNote, setFuelNote] = useState(
    initialGuide.guide_data?.logistics?.fuel_note || ""
  );
  const [bestTimeHint, setBestTimeHint] = useState(
    initialGuide.guide_data?.logistics?.best_time_hint || ""
  );

  // Etiquetas persistentes
  const [tagCatalog, setTagCatalog] = useState<ExpeditionCustomTag[]>([]);
  const [selectedTags, setSelectedTags] = useState<ExpeditionCustomTag[]>(
    initialGuide.guide_data?.tags || []
  );
  const [newTagLabel, setNewTagLabel] = useState("");
  const [newTagGroup, setNewTagGroup] = useState<ExpeditionTagGroupKey>("general");
  const [creatingTag, setCreatingTag] = useState(false);
  const [tagFeedback, setTagFeedback] = useState<string | null>(null);

  // Paso 4: Estado de publicación
  const [status, setStatus] = useState<ExpeditionGuideStatus>(initialGuide.status || "draft");

  useEffect(() => {
    if (!open) return;
    fetchExpeditionTagCatalog().then(setTagCatalog);
  }, [open]);

  // Autogenerar slug cuando cambia el título (si no fue editado manualmente)
  useEffect(() => {
    if (slugManuallyEdited) return;
    const auto = slugifyGuideText(title);
    if (auto) setSlug(auto);
  }, [title, slugManuallyEdited]);

  const activePin = pins[activePinIndex] || null;

  const toggleSurface = (key: RoadSurfaceType) => {
    setSurfaceTypes((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const togglePayment = (key: string) => {
    setPaymentMethods((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const toggleTag = (tag: ExpeditionCustomTag) => {
    setSelectedTags((prev) =>
      prev.some((t) => t.slug === tag.slug)
        ? prev.filter((t) => t.slug !== tag.slug)
        : [...prev, tag]
    );
  };

  const handleAddCustomTag = async () => {
    const clean = newTagLabel.trim();
    if (!clean) return;
    setCreatingTag(true);
    setTagFeedback(null);
    try {
      const created = await createOrReuseCustomTag({
        label: clean,
        group_key: newTagGroup,
        environment: environmentType,
        created_by: currentUserId || null,
      });
      setTagCatalog((prev) =>
        prev.some((t) => t.slug === created.slug) ? prev : [created, ...prev]
      );
      setSelectedTags((prev) =>
        prev.some((t) => t.slug === created.slug) ? prev : [...prev, created]
      );
      setNewTagLabel("");
      const isQueued = getPendingSyncSummary().pendingTagSlugs.includes(created.slug);
      setTagFeedback(
        isQueued
          ? `Etiqueta "${created.label}" guardada en cola local (se sincronizará con Supabase al conectar).`
          : `Etiqueta "${created.label}" guardada en Supabase y lista para reutilizar.`
      );
    } finally {
      setCreatingTag(false);
    }
  };

  const updateActivePin = (patch: Partial<ExpeditionQuickPin>) => {
    setPins((prev) =>
      prev.map((p, idx) =>
        idx === activePinIndex ? { ...p, ...patch, reviewed_in_debrief: true } : p
      )
    );
  };

  const handleAddManualPin = () => {
    const lastCoord = initialGuide.route_data?.end_coord || initialGuide.route_data?.start_coord;
    const newPin: ExpeditionQuickPin = {
      id: `pin_${Date.now().toString(36)}`,
      category: "sitio_turistico",
      label: `Parada ${pins.length + 1}`,
      lat: lastCoord?.lat || 10.4806,
      lng: lastCoord?.lng || -66.9036,
      captured_at: new Date().toISOString(),
      route_km: 0,
      cost_reference: "",
      field_note: "",
      reviewed_in_debrief: true,
    };
    const next = [...pins, newPin];
    setPins(next);
    setActivePinIndex(next.length - 1);
  };

  const handleDeleteActivePin = () => {
    if (!activePin) return;
    const next = pins.filter((_, idx) => idx !== activePinIndex);
    setPins(next);
    setActivePinIndex(Math.max(0, activePinIndex - 1));
  };

  const handlePinPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activePin) return;
    try {
      const compressed = await compressFieldPhoto(file);
      updateActivePin({ photo_url: compressed });
    } catch {
      alert("No se pudo procesar la foto seleccionada.");
    }
  };

  const handleValidateUniqueSlug = async () => {
    setSlugChecking(true);
    try {
      const unique = await ensureUniqueGuideSlug(
        slug || title,
        initialGuide.id,
        existingSlugs
      );
      setSlug(unique);
      setSlugManuallyEdited(true);
    } finally {
      setSlugChecking(false);
    }
  };

  const handleDestinationSelect = (selectedSlug: string) => {
    setDestinationSlug(selectedSlug);
    const found = destinations.find((d) => d.slug === selectedSlug);
    if (found) {
      setDestinationName(found.name);
      if (found.state && !stateName) setStateName(found.state);
    }
  };

  const stopsPreview: ExpeditionStopItem[] = useMemo(
    () =>
      pins
        .filter((p) => p.label.trim().length > 0)
        .map((p) => ({
          pin_id: p.id,
          category: p.category,
          title: p.label.trim(),
          detail: p.field_note?.trim() || undefined,
          cost_note: p.cost_reference?.trim() || undefined,
          route_km: p.route_km,
          photo_url: p.photo_url || null,
        })),
    [pins]
  );

  const handleSubmitGuide = async () => {
    if (!title.trim()) {
      alert("Indica un título claro para la ficha de ruta.");
      setStep(1);
      return;
    }

    setSaving(true);
    try {
      const finalSlug = await ensureUniqueGuideSlug(
        slug || title,
        initialGuide.id,
        existingSlugs
      );

      const recordedIso = recordedAtLocal
        ? new Date(recordedAtLocal).toISOString()
        : initialGuide.expedition_recorded_at || new Date().toISOString();

      const marinaBlock: ExpeditionMarinaBlock | null = includeMarina
        ? {
            dock_type: marinaDockType,
            dock_label: marinaDockLabel.trim() || undefined,
            parking_info: marinaParking.trim() || undefined,
            services: marinaServicesText
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
            departure_return_notes: marinaScheduleNotes.trim() || undefined,
            navigation_precautions: marinaPrecautions.trim() || undefined,
          }
        : null;

      const hasRoadData =
        surfaceTypes.length > 0 || roadNotes.trim().length > 0 || vehicleNote.trim().length > 0;

      const hasLogisticsData =
        mobileSignal.trim().length > 0 ||
        paymentMethods.length > 0 ||
        fuelNote.trim().length > 0 ||
        bestTimeHint.trim().length > 0;

      const updatedGuide: ExpeditionGuideRecord = {
        ...initialGuide,
        slug: finalSlug,
        title: title.trim(),
        one_line_summary: oneLineSummary.trim(),
        status,
        destination_slug: destinationSlug || null,
        destination_name: destinationName.trim() || null,
        state_name: stateName.trim() || null,
        environment_type: environmentType,
        expedition_recorded_at: recordedIso,
        field_updated_at: markFieldUpdateNow
          ? new Date().toISOString()
          : initialGuide.field_updated_at || null,
        route_data: {
          ...initialGuide.route_data,
          quick_pins: pins,
        },
        guide_data: {
          road_access: hasRoadData
            ? {
                surface_types: surfaceTypes,
                road_notes: roadNotes.trim(),
                recommended_vehicle: recommendedVehicle,
                vehicle_note: vehicleNote.trim() || undefined,
              }
            : null,
          marina_access: marinaBlock,
          stops_and_costs: stopsPreview,
          practical_warning: practicalWarning.trim() || null,
          field_comment: fieldComment.trim() || null,
          logistics: hasLogisticsData
            ? {
                mobile_signal: mobileSignal.trim() || undefined,
                payment_methods: paymentMethods,
                fuel_note: fuelNote.trim() || undefined,
                best_time_hint: bestTimeHint.trim() || undefined,
              }
            : null,
          tags: selectedTags,
          internal_links: {
            destination_slug: destinationSlug || null,
            directory_query: destinationSlug ? `destination=${destinationSlug}` : null,
            related_guide_slugs: initialGuide.guide_data?.internal_links?.related_guide_slugs || [],
          },
          integrity_disclaimer:
            initialGuide.guide_data?.integrity_disclaimer || DEFAULT_INTEGRITY_DISCLAIMER,
        },
        created_by: initialGuide.created_by || currentUserId || null,
      };

      await onSave(updatedGuide);
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  const stepsMeta = [
    { num: 1 as const, label: "Identidad y URL" },
    { num: 2 as const, label: `Pines (${pins.length})` },
    { num: 3 as const, label: "Vialidad, Marina y Etiquetas" },
    { num: 4 as const, label: "Revisión y Estado" },
  ];

  return (
    <div className="fixed inset-0 z-[1000] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-slate-600">
        {/* Cabecera limpia en tono cian HDV */}
        <div className="px-5 py-4 bg-[#00C8D4] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold leading-tight truncate">
                Cierre Guiado de Expedición · Ficha Corta
              </h2>
              <p className="text-xs text-white/90 truncate">
                Completa los pines capturados y genera la URL única /guia/{slug || "..."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer shrink-0"
            aria-label="Cerrar cierre guiado"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barra de pasos */}
        <div className="px-5 py-3 bg-[#F8FAFC] border-b border-slate-200 flex flex-wrap items-center gap-2">
          {stepsMeta.map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                step === s.num
                  ? "bg-[#FF0096] text-white shadow-xs"
                  : "bg-white border border-slate-200 text-slate-500 hover:text-slate-700"
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  step === s.num ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
                }`}
              >
                {s.num}
              </span>
              {s.label}
            </button>
          ))}
        </div>

        {/* Cuerpo desplazable */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* PASO 1: IDENTIDAD, FECHA/HORA Y URL */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Título de la ficha / ruta *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ej. Ruta Barquisimeto – Cubiro y Lomas de Cubiro"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30 focus:border-[#00C8D4]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Resumen práctico en 1 línea (<span className="font-normal text-slate-400">lectura rápida</span>)
                  </label>
                  <input
                    type="text"
                    maxLength={180}
                    value={oneLineSummary}
                    onChange={(e) => setOneLineSummary(e.target.value)}
                    placeholder="Ej. Subida asfaltada de montaña con paradas gastronómicas, miradores frescos y acceso a las lomas."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30 focus:border-[#00C8D4]"
                  />
                </div>

                {/* URL / Slug editable */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    URL única de la ficha (editable antes de publicar)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="flex-1 flex items-center rounded-xl border border-slate-200 bg-slate-50 overflow-hidden focus-within:ring-2 focus-within:ring-[#00C8D4]/30 focus-within:border-[#00C8D4]">
                      <span className="px-3 py-2.5 text-xs font-mono text-slate-400 border-r border-slate-200 shrink-0">
                        /guia/
                      </span>
                      <input
                        type="text"
                        value={slug}
                        onChange={(e) => {
                          setSlugManuallyEdited(true);
                          setSlug(slugifyGuideText(e.target.value));
                        }}
                        placeholder="ruta-barquisimeto-cubiro"
                        className="w-full px-3 py-2.5 bg-white text-xs font-mono text-slate-700 focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleValidateUniqueSlug}
                      disabled={slugChecking}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-xs font-semibold text-slate-600 cursor-pointer shrink-0"
                    >
                      {slugChecking ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Link2 className="w-3.5 h-3.5 text-[#00C8D4]" />
                      )}
                      Verificar disponibilidad
                    </button>
                  </div>
                </div>

                {/* Destino y Estado */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Destino principal (enlace al directorio)
                  </label>
                  <select
                    value={destinationSlug}
                    onChange={(e) => handleDestinationSelect(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30"
                  >
                    <option value="">Seleccionar destino del directorio (opcional)</option>
                    {destinations.map((d) => (
                      <option key={d.slug} value={d.slug}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Nombre visible del lugar / zona
                  </label>
                  <input
                    type="text"
                    value={destinationName}
                    onChange={(e) => setDestinationName(e.target.value)}
                    placeholder="Ej. Cubiro / Morrocoy / Sierra Nevada"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Estado
                  </label>
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="Ej. Lara, Falcón, Mérida, Bolívar..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Entorno principal
                  </label>
                  <select
                    value={environmentType}
                    onChange={(e) => {
                      const val = e.target.value as ExpeditionEnvironmentType;
                      setEnvironmentType(val);
                      if (val === "costa" || val === "cayos") {
                        setIncludeMarina(true);
                      }
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30"
                  >
                    {ENVIRONMENT_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Fecha y hora visibles de la expedición */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Fecha y hora de expedición (visibles públicamente)
                  </label>
                  <input
                    type="datetime-local"
                    value={recordedAtLocal}
                    onChange={(e) => setRecordedAtLocal(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30"
                  />
                </div>

                <div className="flex items-end">
                  <label className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={markFieldUpdateNow}
                      onChange={(e) => setMarkFieldUpdateNow(e.target.checked)}
                      className="rounded border-slate-300 text-[#00C8D4] focus:ring-[#00C8D4]"
                    />
                    <span>Registrar fecha/hora actual como actualización de campo</span>
                  </label>
                </div>
              </div>

              {/* Resumen GPS del recorrido */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                <span className="tabular-nums">
                  <strong className="text-slate-700">Distancia:</strong>{" "}
                  {initialGuide.distance_km.toFixed(2)} km
                </span>
                <span className="tabular-nums">
                  <strong className="text-slate-700">Duración:</strong>{" "}
                  {formatExpeditionDuration(initialGuide.duration_sec)}
                </span>
                <span className="tabular-nums">
                  <strong className="text-slate-700">Puntos GPS trazados:</strong>{" "}
                  {initialGuide.route_data?.coords?.length || 0}
                </span>
              </div>
            </div>
          )}

          {/* PASO 2: CIERRE GUIADO PIN POR PIN */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-700">
                    Revisión guiada pin por pin
                  </h3>
                  <p className="text-xs text-slate-500">
                    Completa nombre, detalle práctico y costo referencial apoyándote en la hora, foto y nota de voz de cada parada.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddManualPin}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#00C8D4] text-white text-xs font-semibold hover:opacity-95 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Agregar parada manual
                </button>
              </div>

              {pins.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center space-y-3">
                  <MapPin className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-semibold text-slate-600">
                    No se marcaron pines rápidos durante este recorrido
                  </p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Puedes continuar al paso 3 para completar vialidad y logística, o agregar paradas manualmente aquí.
                  </p>
                </div>
              ) : (
                <>
                  {/* Selector horizontal de pines */}
                  <div className="flex flex-wrap gap-1.5">
                    {pins.map((p, idx) => {
                      const cat = getQuickPinCategoryMeta(p.category);
                      const PinIcon = getQuickPinCategoryIcon(p.category);
                      const isActive = idx === activePinIndex;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setActivePinIndex(idx)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${
                            isActive
                              ? "bg-slate-700 text-white border-slate-700"
                              : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded flex items-center justify-center text-white shrink-0"
                            style={{ backgroundColor: cat.accentColor }}
                          >
                            <PinIcon className="w-2.5 h-2.5" />
                          </span>
                          <span>
                            #{idx + 1} {cat.shortLabel}
                          </span>
                          {p.reviewed_in_debrief && (
                            <Check className="w-3 h-3 text-emerald-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Tarjeta de edición del pin activo */}
                  {activePin && (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          <span className="font-bold text-slate-700">
                            Pin {activePinIndex + 1} de {pins.length}
                          </span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="w-3.5 h-3.5 text-[#00C8D4]" />
                            {formatExpeditionDateTime(activePin.captured_at)}
                          </span>
                          <span className="tabular-nums">
                            Km {Number(activePin.route_km || 0).toFixed(1)}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400">
                            {activePin.lat.toFixed(5)}, {activePin.lng.toFixed(5)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleDeleteActivePin}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Quitar pin
                        </button>
                      </div>

                      {/* Evidencias capturadas en campo (foto + nota de voz) */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="rounded-xl bg-white border border-slate-200 p-3 flex items-center gap-3">
                          {activePin.photo_url ? (
                            <img
                              src={activePin.photo_url}
                              alt={activePin.label}
                              className="w-16 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                              <Camera className="w-5 h-5" />
                            </div>
                          )}
                          <div className="space-y-1 min-w-0">
                            <p className="text-xs font-semibold text-slate-600">
                              Foto real del punto
                            </p>
                            <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200/80 text-[11px] font-semibold text-slate-600 cursor-pointer">
                              <Camera className="w-3 h-3" />
                              {activePin.photo_url ? "Cambiar foto" : "Adjuntar foto"}
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handlePinPhotoUpload}
                                className="hidden"
                              />
                            </label>
                          </div>
                        </div>

                        <div className="rounded-xl bg-white border border-slate-200 p-3 flex flex-col justify-center gap-1.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                            <Mic className="w-3.5 h-3.5 text-[#FF0096]" />
                            Nota de voz capturada
                          </span>
                          {activePin.voice_note_url ? (
                            <audio
                              controls
                              src={activePin.voice_note_url}
                              className="w-full h-8"
                            />
                          ) : (
                            <p className="text-[11px] text-slate-400">
                              Sin nota de voz grabada en este punto.
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Campos del pin */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Categoría del pin
                          </label>
                          <select
                            value={activePin.category}
                            onChange={(e) =>
                              updateActivePin({ category: e.target.value as QuickPinCategory })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700"
                          >
                            {QUICK_PIN_CATEGORIES.map((c) => (
                              <option key={c.key} value={c.key}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Nombre o referencia del lugar *
                          </label>
                          <input
                            type="text"
                            value={activePin.label}
                            onChange={(e) => updateActivePin({ label: e.target.value })}
                            placeholder="Ej. Parada de fresas con crema y cachapas"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Detalle práctico para el viajero
                          </label>
                          <textarea
                            rows={2}
                            value={activePin.field_note || ""}
                            onChange={(e) => updateActivePin({ field_note: e.target.value })}
                            placeholder="Ej. Puesto junto a la curva del mirador; abre temprano los fines de semana."
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Costo referencial (opcional — nunca inventar tarifas no confirmadas)
                          </label>
                          <input
                            type="text"
                            value={activePin.cost_reference || ""}
                            onChange={(e) => updateActivePin({ cost_reference: e.target.value })}
                            placeholder="Ej. Pauta referencial sujeta a temporada y verificación en sitio"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
                          />
                        </div>
                      </div>

                      {/* Navegación entre pines */}
                      <div className="flex items-center justify-between pt-2">
                        <button
                          type="button"
                          disabled={activePinIndex === 0}
                          onClick={() => setActivePinIndex((i) => Math.max(0, i - 1))}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          Pin anterior
                        </button>
                        <button
                          type="button"
                          disabled={activePinIndex >= pins.length - 1}
                          onClick={() => setActivePinIndex((i) => Math.min(pins.length - 1, i + 1))}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#00C8D4] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                        >
                          Siguiente pin
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* PASO 3: VIALIDAD, MARINA CONDICIONAL, ADVERTENCIA, LOGÍSTICA Y ETIQUETAS */}
          {step === 3 && (
            <div className="space-y-5">
              {/* Vialidad */}
              <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <RouteIcon className="w-4 h-4 text-[#00C8D4]" />
                  <h3 className="text-sm font-bold text-slate-700">Vialidad y vehículo recomendado</h3>
                </div>

                <div className="flex flex-wrap gap-2">
                  {ROAD_SURFACE_OPTIONS.map((opt) => {
                    const active = surfaceTypes.includes(opt.key);
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => toggleSurface(opt.key)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? "bg-[#00C8D4] text-white border-[#00C8D4]"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Vehículo recomendado
                    </label>
                    <select
                      value={recommendedVehicle}
                      onChange={(e) =>
                        setRecommendedVehicle(e.target.value as RecommendedVehicleType)
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700"
                    >
                      {VEHICLE_RECOMMENDATION_OPTIONS.map((v) => (
                        <option key={v.key} value={v.key}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Nota sobre el vehículo (opcional)
                    </label>
                    <input
                      type="text"
                      value={vehicleNote}
                      onChange={(e) => setVehicleNote(e.target.value)}
                      placeholder="Ej. Sedán llega al pueblo; carro alto para miradores en tierra"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Descripción breve de vialidad y acceso
                  </label>
                  <textarea
                    rows={2}
                    value={roadNotes}
                    onChange={(e) => setRoadNotes(e.target.value)}
                    placeholder="Ej. Carretera asfaltada con tramos de curvas; verificar condiciones si ha llovido."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
                  />
                </div>
              </div>

              {/* Bloque condicional: Marina / Embarcadero / Zarpe */}
              <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="flex items-center gap-2">
                    <Anchor className="w-4 h-4 text-[#9B00CC]" />
                    <span className="text-sm font-bold text-slate-700">
                      Bloque de Marina / Embarcadero / Zarpe (solo si aplica)
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={includeMarina}
                    onChange={(e) => setIncludeMarina(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-[#9B00CC] focus:ring-[#9B00CC]"
                  />
                </label>

                {includeMarina && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Tipo de embarque
                      </label>
                      <select
                        value={marinaDockType}
                        onChange={(e) =>
                          setMarinaDockType(e.target.value as ExpeditionMarinaBlock["dock_type"])
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
                      >
                        {MARINA_DOCK_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.key} value={opt.key}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Nombre de marina o embarcadero
                      </label>
                      <input
                        type="text"
                        value={marinaDockLabel}
                        onChange={(e) => setMarinaDockLabel(e.target.value)}
                        placeholder="Ej. Embarcadero principal de Tucacas"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Estacionamiento
                      </label>
                      <input
                        type="text"
                        value={marinaParking}
                        onChange={(e) => setMarinaParking(e.target.value)}
                        placeholder="Ej. Estacionamiento privado junto al muelle (verificar tarifa vigente)"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Servicios (separados por coma)
                      </label>
                      <input
                        type="text"
                        value={marinaServicesText}
                        onChange={(e) => setMarinaServicesText(e.target.value)}
                        placeholder="Ej. Baños, venta de hielo, chalecos salvavidas"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Pautas de salida / retorno
                      </label>
                      <input
                        type="text"
                        value={marinaScheduleNotes}
                        onChange={(e) => setMarinaScheduleNotes(e.target.value)}
                        placeholder="Ej. Salidas recomendadas en la mañana; confirmar hora de retorno con lanchero"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Precauciones de navegación
                      </label>
                      <input
                        type="text"
                        value={marinaPrecautions}
                        onChange={(e) => setMarinaPrecautions(e.target.value)}
                        placeholder="Ej. Oleaje suele subir en la tarde; proteger equipos del salitre"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Advertencia práctica + Comentario de campo + Logística */}
              <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Dato que ayuda / Advertencia práctica
                  </label>
                  <textarea
                    rows={2}
                    value={practicalWarning}
                    onChange={(e) => setPracticalWarning(e.target.value)}
                    placeholder="Ej. Neblina frecuente después de las 4 pm; algunos puestos gastronómicos cierran temprano al agotarse."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Comentario de campo (observaciones reales del recorrido)
                  </label>
                  <textarea
                    rows={3}
                    value={fieldComment}
                    onChange={(e) => setFieldComment(e.target.value)}
                    placeholder="Observaciones directas del equipo de campo sin relleno promocional..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Señal móvil observada
                    </label>
                    <input
                      type="text"
                      value={mobileSignal}
                      onChange={(e) => setMobileSignal(e.target.value)}
                      placeholder="Ej. Intermitente en zonas altas según operadora"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Combustible / logística previa
                    </label>
                    <input
                      type="text"
                      value={fuelNote}
                      onChange={(e) => setFuelNote(e.target.value)}
                      placeholder="Ej. Surtir antes de salir de la ciudad principal"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Medios de pago habituales en la ruta
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {PAYMENT_METHOD_OPTIONS.map((pm) => {
                        const active = paymentMethods.includes(pm.key);
                        return (
                          <button
                            key={pm.key}
                            type="button"
                            onClick={() => togglePayment(pm.key)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                              active
                                ? "bg-[#9B00CC] text-white border-[#9B00CC]"
                                : "bg-slate-50 text-slate-600 border-slate-200"
                            }`}
                          >
                            {pm.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Horario práctico sugerido (pauta general)
                    </label>
                    <input
                      type="text"
                      value={bestTimeHint}
                      onChange={(e) => setBestTimeHint(e.target.value)}
                      placeholder="Ej. Salir temprano en la mañana para mejor visibilidad y menor tráfico"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
                    />
                  </div>
                </div>
              </div>

              {/* Etiquetas y amenidades personalizadas persistentes */}
              <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Tag className="w-4 h-4 text-[#FF0096]" />
                      <h3 className="text-sm font-bold text-slate-700">
                        Etiquetas y amenidades persistentes ({selectedTags.length} seleccionadas)
                      </h3>
                    </div>
                  </div>

                  {tagFeedback && (
                    <p className="text-[11px] font-medium text-[#00C8D4]">{tagFeedback}</p>
                  )}

                {/* Crear nueva etiqueta persistente */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newTagLabel}
                    onChange={(e) => setNewTagLabel(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void handleAddCustomTag();
                      }
                    }}
                    placeholder="Crear nueva etiqueta (ej. Puente angosto, Posadas con planta, Muelle de arena)..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
                  />
                  <select
                    value={newTagGroup}
                    onChange={(e) => setNewTagGroup(e.target.value as ExpeditionTagGroupKey)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-600"
                  >
                    {TAG_GROUPS.map((g) => (
                      <option key={g.key} value={g.key}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleAddCustomTag()}
                    disabled={creatingTag || !newTagLabel.trim()}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF0096] text-white text-xs font-semibold hover:opacity-95 disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    {creatingTag ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    Guardar etiqueta
                  </button>
                </div>

                {/* Catálogo reutilizable */}
                <div className="flex flex-wrap gap-1.5 pt-1 max-h-40 overflow-y-auto">
                  {tagCatalog.map((tag) => {
                    const active = selectedTags.some((t) => t.slug === tag.slug);
                    return (
                      <button
                        key={tag.slug}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? "bg-[#00C8D4] text-white border-[#00C8D4]"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        {tag.label}
                        {tag.is_custom && (
                          <span className={`ml-1 text-[10px] ${active ? "text-white/80" : "text-slate-400"}`}>
                            · nueva
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* PASO 4: REVISIÓN Y ESTADO DE PUBLICACIÓN */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Resumen de la ficha a generar
                </p>
                <h3 className="text-base font-bold text-slate-700">{title || "(Sin título)"}</h3>
                <p className="text-xs text-slate-500">{oneLineSummary || "(Sin resumen en 1 línea)"}</p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1">
                  <span className="font-mono text-[#00C8D4] font-semibold">
                    https://hotelesdevenezuela.com/guia/{slug || "..."}
                  </span>
                  <span>·</span>
                  <span>
                    Expedición:{" "}
                    {formatExpeditionDateTime(
                      recordedAtLocal
                        ? new Date(recordedAtLocal).toISOString()
                        : initialGuide.expedition_recorded_at
                    )}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 pt-2 text-[11px]">
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600">
                    Paradas: {stopsPreview.length}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600">
                    Marina/Muelle: {includeMarina ? "Incluido" : "Oculto (no aplica)"}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600">
                    Etiquetas: {selectedTags.length}
                  </span>
                </div>
              </div>

              {/* Estado de la ficha */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-600">
                  Estado de publicación (por defecto Borrador hasta revisión)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      {
                        key: "draft",
                        title: "Borrador",
                        desc: "Solo visible para administradores; no indexado.",
                      },
                      {
                        key: "review",
                        title: "En revisión",
                        desc: "Listo para control editorial antes de salir al aire.",
                      },
                      {
                        key: "published",
                        title: "Publicada",
                        desc: "Activa públicamente en /guia/:slug e indexable.",
                      },
                    ] as const
                  ).map((opt) => {
                    const active = status === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setStatus(opt.key)}
                        className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                          active
                            ? "border-[#00C8D4] bg-cyan-50/60 shadow-2xs"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-700">{opt.title}</span>
                          {active && <CheckCircle2 className="w-4 h-4 text-[#00C8D4]" />}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1 leading-snug">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 flex items-start gap-2.5 text-xs text-slate-600">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <p>
                  Recuerda: la ficha incluirá automáticamente la fecha/hora de la expedición y el aviso de pautas referenciales sujetas a clima, temporada y verificación previa.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Pie con navegación y guardado */}
        <div className="px-5 py-3.5 bg-[#F8FAFC] border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Anterior
              </button>
            )}
            {initialGuide.slug && (
              <a
                href={`/guia/${slug || initialGuide.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-[#00C8D4] hover:underline"
              >
                Vista previa
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          <div className="flex items-center gap-2">
            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00C8D4] text-white text-xs font-semibold hover:opacity-95 cursor-pointer"
              >
                Siguiente paso
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSubmitGuide()}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#FF0096] text-white text-xs font-bold hover:opacity-95 disabled:opacity-60 cursor-pointer shadow-xs"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Guardar Ficha y URL
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
