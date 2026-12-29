import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Save,
  Search,
  CheckCircle2,
  AlertCircle,
  Utensils,
  MapPin,
  Plus,
  Trash2,
  SlidersHorizontal,
  Layers,
  Check,
  Sparkles,
} from "lucide-react";
import {
  COUNTRY_CATEGORIES_V15,
  ESTADOS_VENEZUELA_V15,
  MASTER_TAGS_V15,
  SERVICE_SUBCATEGORIES_V15,
  TAG_GROUPS_V15,
  TIPOS_DE_VIA_V15,
  TIPO_VIA_OTRO_VALUE,
  resolveTipoViaSelectionV16,
  getWizardStepsForSubcategoryV15,
  isTagAllowedForSubcategoryAndCountry,
  type CountryCodeV15,
  type MasterTagV15,
} from "@/lib/v15MasterCatalog";
import {
  V16_SHARED_KITCHEN_AMENITY_CODES,
  V16_SHARED_KITCHEN_TOGGLE_CODE,
  composeSegmentedPostalAddress,
  getServiceCategoryMetaV16,
  isEstablishmentSharedKitchenEnabledV16,
  patchEstablishmentV16Section,
  readV16EstablishmentConfigLocal,
  type V16StoredEstablishmentConfig,
} from "@/lib/v16PortfolioService";
import type { PoiEntryV15 } from "./PropertyWizardV15";

const POI_TYPES_V16 = [
  { code: "C00.6.1.1", label: "Restaurantes, Bares y Cafeterías" },
  { code: "C00.6.1.2", label: "Servicios (Centros comerciales, mercados, farmacias)" },
  { code: "C00.6.1.3", label: "Playas y Cayos" },
  { code: "C00.6.1.4", label: "Aeropuerto, Terminal o Puerto Marítimo" },
  { code: "C00.6.1.5", label: "Patrimonio Histórico y Museos" },
  { code: "C00.6.1.6", label: "Parques Nacionales y Reservas Naturales" },
  { code: "C00.6.1.7", label: "Atracciones Turísticas y Recreativas" },
  { code: "C00.6.1.8", label: "Hospitales y Clínicas" },
  { code: "C00.6.1.9", label: "Estación de Policía / Seguridad" },
];

export interface GranularEditableEstablishment {
  id: number;
  name: string;
  slug?: string;
  address?: string;
  phone?: string;
  whatsapp?: string;
  website?: string;
  description?: string;
  rif?: string;
  razon_social?: string;
  service_category_id?: number | null;
  subcategory_id?: number | null;
  country_category_id?: number | null;
  v15_tags_values?: Record<string, any> | null;
  points_of_interest?: PoiEntryV15[] | null;
  v16_shared_kitchen?: { enabled?: boolean; amenities?: string[] } | null;
}

interface GranularSectionEditorModalProps {
  isOpen: boolean;
  establishment: GranularEditableEstablishment | null;
  initialSectionId?: string | null;
  onClose: () => void;
  onSectionSaved?: (updatedConfig: V16StoredEstablishmentConfig) => void;
}

export function GranularSectionEditorModal({
  isOpen,
  establishment,
  initialSectionId,
  onClose,
  onSectionSaved,
}: GranularSectionEditorModalProps) {
  const [countryIso, setCountryIso] = useState<CountryCodeV15>("VE");
  const [serviceCategoryId, setServiceCategoryId] = useState<number>(1);
  const [subcategoryId, setSubcategoryId] = useState<number>(1);
  const [tagValues, setTagValues] = useState<Record<string, any>>({});
  const [touchedCodes, setTouchedCodes] = useState<Set<string>>(new Set());
  const [poiList, setPoiList] = useState<PoiEntryV15[]>([]);
  const [poiTouched, setPoiTouched] = useState(false);

  const [newPoiType, setNewPoiType] = useState(POI_TYPES_V16[0].code);
  const [newPoiName, setNewPoiName] = useState("");
  const [newPoiDistance, setNewPoiDistance] = useState("");

  const [activeSectionId, setActiveSectionId] = useState<string>("paso-1");
  const [quickSearch, setQuickSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: "success" | "warning" | "error";
    text: string;
  } | null>(null);

  // Hydrate initial state whenever the target establishment opens
  useEffect(() => {
    if (!isOpen || !establishment) return;

    const localCfg = readV16EstablishmentConfigLocal(establishment.id);
    const dbTags =
      establishment.v15_tags_values && typeof establishment.v15_tags_values === "object"
        ? establishment.v15_tags_values
        : {};
    const mergedInitialTags: Record<string, any> = {
      ...(localCfg?.tagValues || {}),
      ...dbTags,
    };

    // Hydrate visible defaults from establishment columns if tag not set yet
    if (!mergedInitialTags["C00.1.1"] && establishment.name) {
      mergedInitialTags["C00.1.1"] = establishment.name;
    }
    if (!mergedInitialTags["C00.1.4"] && establishment.website) {
      mergedInitialTags["C00.1.4"] = establishment.website;
    }
    if (!mergedInitialTags["C00.1.9"] && establishment.description) {
      mergedInitialTags["C00.1.9"] = establishment.description;
    }
    if (!mergedInitialTags["C00.1.19"] && establishment.address) {
      mergedInitialTags["C00.1.19"] = establishment.address;
    }
    if (!mergedInitialTags["C00.2.1"] && establishment.razon_social) {
      mergedInitialTags["C00.2.1"] = establishment.razon_social;
    }
    if (!mergedInitialTags["C00.2.2"] && establishment.rif) {
      mergedInitialTags["C00.2.2"] = establishment.rif;
    }
    if (!mergedInitialTags["C00.2.3"] && establishment.phone) {
      mergedInitialTags["C00.2.3"] = establishment.phone;
    }
    if (!mergedInitialTags["C00.3.1.6"] && establishment.whatsapp) {
      mergedInitialTags["C00.3.1.6"] = establishment.whatsapp;
    }
    if (!mergedInitialTags["C00.3.2.6"] && establishment.whatsapp) {
      mergedInitialTags["C00.3.2.6"] = establishment.whatsapp;
    }
    if (
      establishment.v16_shared_kitchen?.enabled !== undefined &&
      mergedInitialTags[V16_SHARED_KITCHEN_TOGGLE_CODE] === undefined
    ) {
      mergedInitialTags[V16_SHARED_KITCHEN_TOGGLE_CODE] = Boolean(
        establishment.v16_shared_kitchen.enabled
      );
      if (Array.isArray(establishment.v16_shared_kitchen.amenities)) {
        for (const code of establishment.v16_shared_kitchen.amenities) {
          mergedInitialTags[code] = true;
        }
      }
    }

    const catId =
      Number(establishment.service_category_id || localCfg?.selectedCategoryId || 1) || 1;
    const subId =
      Number(establishment.subcategory_id || localCfg?.selectedSubcategoryId || 1) || 1;
    const cIso: CountryCodeV15 =
      establishment.country_category_id === 2 || localCfg?.countryIso === "ES" ? "ES" : "VE";

    const initialPois =
      Array.isArray(establishment.points_of_interest) && establishment.points_of_interest.length > 0
        ? establishment.points_of_interest
        : Array.isArray(localCfg?.poiList)
          ? localCfg.poiList
          : [];

    setCountryIso(cIso);
    setServiceCategoryId(catId);
    setSubcategoryId(subId);
    setTagValues(mergedInitialTags);
    setPoiList(initialPois);
    setTouchedCodes(new Set());
    setPoiTouched(false);
    setQuickSearch("");
    setStatusBanner(null);

    const steps = getWizardStepsForSubcategoryV15(catId, subId);
    if (initialSectionId && (initialSectionId === "etiquetas" || steps.some((s) => s.id === initialSectionId))) {
      setActiveSectionId(initialSectionId);
    } else {
      setActiveSectionId(steps[0]?.id || "paso-1");
    }
  }, [isOpen, establishment, initialSectionId]);

  const wizardSteps = useMemo(
    () => getWizardStepsForSubcategoryV15(serviceCategoryId, subcategoryId),
    [serviceCategoryId, subcategoryId]
  );

  const activeStep = useMemo(
    () => wizardSteps.find((s) => s.id === activeSectionId) || null,
    [wizardSteps, activeSectionId]
  );

  const allowedSubcategories = useMemo(
    () =>
      SERVICE_SUBCATEGORIES_V15.filter(
        (s) => s.serviceCategoryId === serviceCategoryId && s.isParent
      ),
    [serviceCategoryId]
  );

  const categoryMeta = useMemo(
    () => getServiceCategoryMetaV16(serviceCategoryId, subcategoryId),
    [serviceCategoryId, subcategoryId]
  );

  const sharedKitchenTags = useMemo(
    () =>
      V16_SHARED_KITCHEN_AMENITY_CODES.map((code) =>
        MASTER_TAGS_V15.find((t) => t.code === code)
      ).filter(Boolean) as MasterTagV15[],
    []
  );

  const allAllowedTagsForSearch = useMemo(() => {
    const q = quickSearch.trim().toLowerCase();
    return MASTER_TAGS_V15.filter((t) => {
      if (!isTagAllowedForSubcategoryAndCountry(t, subcategoryId, countryIso)) return false;
      if (!q) return true;
      return (
        t.code.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        (t.placeholder || "").toLowerCase().includes(q)
      );
    }).slice(0, 60);
  }, [quickSearch, subcategoryId, countryIso]);

  if (!isOpen || !establishment || typeof document === "undefined") return null;

  const markTouched = (codes: string[]) => {
    setTouchedCodes((prev) => {
      const next = new Set(prev);
      for (const c of codes) next.add(c);
      return next;
    });
  };

  const handleTagChange = (code: string, value: any) => {
    setStatusBanner(null);
    setTagValues((prev) => {
      const next: Record<string, any> = { ...prev, [code]: value };
      const extraTouched: string[] = [code];

      if (code.startsWith("C00.1.18.")) {
        const composed = composeSegmentedPostalAddress(next, countryIso, prev["C00.1.19"]);
        if (composed) {
          next["C00.1.19"] = composed;
          extraTouched.push("C00.1.19");
        }
      }

      if (code === V16_SHARED_KITCHEN_TOGGLE_CODE && !value) {
        for (const kCode of V16_SHARED_KITCHEN_AMENITY_CODES) {
          next[kCode] = false;
          extraTouched.push(kCode);
        }
      }

      markTouched(extraTouched);
      return next;
    });
  };

  const handleAddPoi = () => {
    if (!newPoiName.trim()) return;
    const foundType = POI_TYPES_V16.find((p) => p.code === newPoiType) || POI_TYPES_V16[0];
    setPoiList((prev) => [
      ...prev,
      {
        id: `poi_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        typeCode: foundType.code,
        typeLabel: foundType.label,
        name: newPoiName.trim(),
        distanceLabel: newPoiDistance.trim() || "A pocos minutos",
      },
    ]);
    setPoiTouched(true);
    setNewPoiName("");
    setNewPoiDistance("");
    setStatusBanner(null);
  };

  const handleRemovePoi = (id: string) => {
    setPoiList((prev) => prev.filter((p) => p.id !== id));
    setPoiTouched(true);
    setStatusBanner(null);
  };

  const handleSaveCurrentSection = async () => {
    setSaving(true);
    setStatusBanner(null);

    try {
      // Construir únicamente el delta parcial de esta sección (PATCH acotado)
      const partialTagValues: Record<string, any> = {};

      if (activeStep) {
        const stepTags = MASTER_TAGS_V15.filter(
          (t) =>
            activeStep.tagGroupIds.includes(t.tagGroupId) &&
            isTagAllowedForSubcategoryAndCountry(t, subcategoryId, countryIso)
        );
        for (const t of stepTags) {
          if (t.code in tagValues) {
            partialTagValues[t.code] = tagValues[t.code];
          }
        }
        if (activeStep.includesSharedKitchen) {
          partialTagValues[V16_SHARED_KITCHEN_TOGGLE_CODE] = Boolean(
            tagValues[V16_SHARED_KITCHEN_TOGGLE_CODE]
          );
          for (const kCode of V16_SHARED_KITCHEN_AMENITY_CODES) {
            partialTagValues[kCode] = Boolean(tagValues[V16_SHARED_KITCHEN_TOGGLE_CODE])
              ? Boolean(tagValues[kCode])
              : false;
          }
        }
      }

      // Incluir cualquier clave tocada explícitamente (ej. desde búsqueda rápida de etiquetas)
      for (const code of Array.from(touchedCodes)) {
        partialTagValues[code] = tagValues[code];
      }

      const result = await patchEstablishmentV16Section({
        establishmentId: establishment.id,
        dbEstablishmentId: establishment.id,
        existingState: {
          countryIso,
          countryCategoryId: countryIso === "VE" ? 1 : 2,
          selectedCategoryId: serviceCategoryId,
          selectedSubcategoryId: subcategoryId,
          tagValues,
          poiList,
        },
        patch: {
          sectionId: activeSectionId,
          partialTagValues,
          poiList: activeStep?.includesPoiBuilder || poiTouched ? poiList : undefined,
          serviceCategoryId,
          subcategoryId,
          countryIso,
        },
      });

      setTouchedCodes(new Set());
      setPoiTouched(false);
      onSectionSaved?.(result.mergedConfig);

      if (result.persistedInSupabase) {
        setStatusBanner({
          type: "success",
          text: "Sección guardada con PATCH parcial en Supabase sin alterar el resto de pasos ni la valoración de Google.",
        });
      } else {
        setStatusBanner({
          type: "warning",
          text: result.error
            ? `Guardado parcial local aplicado (sincronización diferida: ${result.error}).`
            : "Guardado parcial aplicado en el perfil local del establecimiento.",
        });
      }
    } catch (err: any) {
      setStatusBanner({
        type: "error",
        text: err?.message || "No se pudo guardar el cambio parcial.",
      });
    } finally {
      setSaving(false);
    }
  };

  const renderField = (tag: MasterTagV15) => {
    const val = tagValues[tag.code];

    if (tag.dataType === "boolean") {
      const checked = Boolean(val);
      return (
        <label
          key={tag.code}
          className={`flex items-start gap-2.5 p-3 rounded-2xl border transition-all cursor-pointer select-none ${
            checked
              ? "bg-[#00C8D4]/10 border-[#00C8D4] text-slate-800"
              : "bg-white border-slate-200 hover:border-slate-300 text-slate-600"
          }`}
        >
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => handleTagChange(tag.code, e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[#FF0096] rounded shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-black font-mono text-[#008f99] bg-[#00C8D4]/15 px-1.5 py-0.5 rounded">
                {tag.code}
              </span>
              <span className="text-xs font-bold leading-snug text-slate-700">{tag.name}</span>
            </div>
          </div>
        </label>
      );
    }

    if (tag.code === "C00.1.18.1") {
      const viaState = resolveTipoViaSelectionV16(String(val ?? ""));
      const customText =
        String(val ?? "") === TIPO_VIA_OTRO_VALUE
          ? String(tagValues["C00.1.18.1_custom"] ?? "")
          : viaState.customValue;
      return (
        <div key={tag.code} className="space-y-1.5">
          <label className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-600">
            <span className="font-mono text-[10px] text-[#9B00CC] bg-[#9B00CC]/10 px-1.5 py-0.5 rounded">
              {tag.code}
            </span>
            <span>{tag.name}</span>
            {tag.isRequired && <span className="text-[#FF0096]">*</span>}
          </label>
          <select
            value={viaState.selectValue}
            onChange={(e) => {
              const picked = e.target.value;
              if (picked === TIPO_VIA_OTRO_VALUE) {
                handleTagChange(tag.code, TIPO_VIA_OTRO_VALUE);
              } else {
                handleTagChange("C00.1.18.1_custom", "");
                handleTagChange(tag.code, picked);
              }
            }}
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30 focus:border-[#00C8D4]"
          >
            <option value="">Seleccionar...</option>
            {TIPOS_DE_VIA_V15.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          {viaState.isCustom && (
            <input
              type="text"
              value={customText}
              placeholder="Escribe el tipo de vía manualmente..."
              onChange={(e) => {
                const typed = e.target.value;
                handleTagChange("C00.1.18.1_custom", typed);
                handleTagChange(
                  tag.code,
                  typed.trim() ? typed : TIPO_VIA_OTRO_VALUE
                );
              }}
              className="w-full px-3.5 py-2 bg-cyan-50/50 border border-[#00C8D4] rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30"
            />
          )}
        </div>
      );
    }

    if (tag.code === "C00.1.18.12") {
      return (
        <div key={tag.code} className="space-y-1">
          <label className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-600">
            <span className="font-mono text-[10px] text-[#9B00CC] bg-[#9B00CC]/10 px-1.5 py-0.5 rounded">
              {tag.code}
            </span>
            <span>{tag.name}</span>
            {tag.isRequired && <span className="text-[#FF0096]">*</span>}
          </label>
          <select
            value={String(val ?? "")}
            onChange={(e) => handleTagChange(tag.code, e.target.value)}
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30 focus:border-[#00C8D4]"
          >
            <option value="">Seleccionar...</option>
            {ESTADOS_VENEZUELA_V15.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      );
    }

    if (
      tag.code === "C00.1.9" ||
      tag.code === "C00.1.19" ||
      tag.code === "C00.2.4" ||
      tag.code === "C00.2.5" ||
      tag.code === "C00.2.6"
    ) {
      return (
        <div key={tag.code} className="space-y-1 sm:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-600">
              <span className="font-mono text-[10px] text-[#9B00CC] bg-[#9B00CC]/10 px-1.5 py-0.5 rounded">
                {tag.code}
              </span>
              <span>{tag.name}</span>
              {tag.isRequired && <span className="text-[#FF0096]">*</span>}
            </label>
            {(tag.code === "C00.2.4" || tag.code === "C00.2.5" || tag.code === "C00.2.6") &&
              tagValues["C00.1.19"] && (
                <button
                  type="button"
                  onClick={() => handleTagChange(tag.code, tagValues["C00.1.19"])}
                  className="text-[10px] font-black text-[#008f99] hover:underline cursor-pointer"
                >
                  Usar misma dirección postal (C00.1.19)
                </button>
              )}
          </div>
          <textarea
            rows={2}
            value={String(val ?? "")}
            placeholder={tag.placeholder || ""}
            onChange={(e) => handleTagChange(tag.code, e.target.value)}
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30 focus:border-[#00C8D4]"
          />
        </div>
      );
    }

    const inputType =
      tag.dataType === "integer"
        ? "number"
        : tag.code.includes(".6") && tag.name.toLowerCase().includes("correo")
          ? "email"
          : tag.name.toLowerCase().includes("enlace") || tag.name.toLowerCase().includes("web")
            ? "url"
            : tag.name.toLowerCase().includes("teléfono") || tag.name.toLowerCase().includes("whatsapp")
              ? "tel"
              : "text";

    return (
      <div key={tag.code} className="space-y-1">
        <label className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-600">
          <span className="font-mono text-[10px] text-[#9B00CC] bg-[#9B00CC]/10 px-1.5 py-0.5 rounded">
            {tag.code}
          </span>
          <span>{tag.name}</span>
          {tag.isRequired && <span className="text-[#FF0096]">*</span>}
        </label>
        <input
          type={inputType}
          value={String(val ?? "")}
          placeholder={tag.placeholder || ""}
          onChange={(e) => handleTagChange(tag.code, e.target.value)}
          className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30 focus:border-[#00C8D4]"
        />
      </div>
    );
  };

  const sharedKitchenEnabled = isEstablishmentSharedKitchenEnabledV16(
    tagValues,
    establishment.v16_shared_kitchen
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-[#0e011f]/70 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Edición granular V16 — ${establishment.name}`}
    >
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 my-auto">
        {/* Cabecera */}
        <div
          className="px-5 sm:px-7 py-5 text-white flex items-start sm:items-center justify-between gap-4 shrink-0"
          style={{
            background: "linear-gradient(135deg, #0e011f 0%, #1a0533 55%, #9B00CC 100%)",
          }}
        >
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0 shadow-md">
              <SlidersHorizontal className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0 text-left">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#FF0096] text-white">
                  Edición Granular V16 · PATCH Parcial
                </span>
                <span className="text-[11px] font-bold text-[#00C8D4]">
                  {categoryMeta.categoryCode} · {categoryMeta.subcategoryName}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-serif font-bold text-white leading-tight truncate">
                {establishment.name}
              </h3>
              <p className="text-[11px] text-white/80 mt-0.5">
                Edita cualquier paso o etiqueta puntual sin reiniciar el asistente completo. Solo se actualiza la sección guardada.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-[#FF0096] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Cerrar editor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barra de País + Subcategoría + Pestañas de Secciones */}
        <div className="px-5 sm:px-7 py-3.5 bg-slate-50 border-b border-slate-200 space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {COUNTRY_CATEGORIES_V15.map((c) => (
                <button
                  key={c.iso}
                  type="button"
                  onClick={() => setCountryIso(c.iso)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition-all cursor-pointer ${
                    countryIso === c.iso
                      ? "bg-[#00C8D4] text-white shadow-xs"
                      : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"
                  }`}
                >
                  {c.name}
                </button>
              ))}

              {allowedSubcategories.length > 1 && (
                <select
                  value={subcategoryId}
                  onChange={(e) => setSubcategoryId(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[11px] font-extrabold text-slate-700 focus:outline-none focus:border-[#00C8D4]"
                  title="Subcategoría de Servicio"
                >
                  {allowedSubcategories.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.code} — {sub.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <span className="text-[11px] font-bold text-slate-500">
              {touchedCodes.size > 0 || poiTouched
                ? `${touchedCodes.size + (poiTouched ? 1 : 0)} cambio(s) listos para guardar`
                : "Sin cambios pendientes en esta sección"}
            </span>
          </div>

          {/* Selector de secciones independientes */}
          <div className="flex flex-wrap gap-1.5">
            {wizardSteps.map((step) => {
              const isSelected = activeSectionId === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => {
                    setActiveSectionId(step.id);
                    setStatusBanner(null);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? "bg-gradient-to-r from-[#FF0096] to-[#9B00CC] text-white shadow-xs"
                      : "bg-white border border-slate-200 text-slate-600 hover:border-[#00C8D4]"
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>
                    {step.title.replace(/^Paso \d+\s*·\s*/, `Paso ${step.stepNumber}: `).slice(0, 32)}
                    {step.title.length > 36 ? "…" : ""}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setActiveSectionId("etiquetas");
                setStatusBanner(null);
              }}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeSectionId === "etiquetas"
                  ? "bg-[#00C8D4] text-white shadow-xs"
                  : "bg-white border border-slate-200 text-slate-600 hover:border-[#00C8D4]"
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Buscar Etiqueta Puntual</span>
            </button>
          </div>
        </div>

        {/* Cuerpo Scrollable */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6 bg-white text-left">
          {statusBanner && (
            <div
              className={`p-3.5 rounded-2xl border flex items-start gap-2.5 text-xs font-bold ${
                statusBanner.type === "success"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : statusBanner.type === "warning"
                    ? "bg-amber-50 border-amber-200 text-amber-800"
                    : "bg-rose-50 border-rose-200 text-rose-700"
              }`}
            >
              {statusBanner.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{statusBanner.text}</span>
            </div>
          )}

          {activeSectionId === "etiquetas" ? (
            <div className="space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder="Busca por código o nombre (ej: C05.19, C01.1, Wifi, Piscina, Mascotas, C00.1.19)..."
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/30 focus:border-[#00C8D4]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {allAllowedTagsForSearch.map((tag) => renderField(tag))}
              </div>
              {allAllowedTagsForSearch.length === 0 && (
                <p className="text-center text-xs text-slate-400 py-8">
                  No se encontraron etiquetas para "{quickSearch}" en esta subcategoría.
                </p>
              )}
            </div>
          ) : activeStep ? (
            <div className="space-y-6">
              <div>
                <h4 className="text-base font-serif font-bold text-slate-800">
                  Paso {activeStep.stepNumber} — {activeStep.title}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">{activeStep.subtitle}</p>
              </div>

              {/* Grupos de etiquetas del paso activo */}
              {activeStep.tagGroupIds.map((groupId) => {
                const groupMeta = TAG_GROUPS_V15.find((g) => g.id === groupId);
                const tagsInGroup = MASTER_TAGS_V15.filter(
                  (t) =>
                    t.tagGroupId === groupId &&
                    isTagAllowedForSubcategoryAndCountry(t, subcategoryId, countryIso)
                );
                if (tagsInGroup.length === 0) return null;

                return (
                  <div
                    key={groupId}
                    className="p-4 sm:p-5 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                      <div>
                        <span className="text-[10px] font-black font-mono uppercase tracking-wider text-[#008f99]">
                          {groupMeta?.code || `G-${groupId}`}
                        </span>
                        <h5 className="text-xs font-black uppercase tracking-wider text-slate-700">
                          {groupMeta?.name || `Grupo ${groupId}`}
                        </h5>
                      </div>
                      <span className="text-[10px] font-bold text-slate-400">
                        {tagsInGroup.length} campos
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {tagsInGroup.map((tag) => renderField(tag))}
                    </div>
                  </div>
                );
              })}

              {/* Bloque Condicional V16: Cocina Compartida (C05.19 -> C06.3.3.1..C06.3.3.14) en Paso 3 */}
              {activeStep.includesSharedKitchen && (
                <div className="p-5 rounded-2xl bg-gradient-to-br from-[#00C8D4]/5 via-white to-[#9B00CC]/5 border-2 border-[#00C8D4]/40 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0 shadow-xs">
                        <Utensils className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded bg-[#00C8D4] text-white text-[10px] font-black font-mono">
                            {V16_SHARED_KITCHEN_TOGGLE_CODE}
                          </span>
                          <h5 className="text-sm font-serif font-bold text-slate-800">
                            Cocina compartida con otros huéspedes
                          </h5>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Si activas esta opción, podrás marcar los 14 equipamientos oficiales (C06.3.3.1 – C06.3.3.14).
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleTagChange(V16_SHARED_KITCHEN_TOGGLE_CODE, true)}
                        className={`px-4 py-2 rounded-xl text-xs font-black uppercase transition-all cursor-pointer flex items-center gap-1.5 ${
                          sharedKitchenEnabled
                            ? "bg-[#00C8D4] text-white shadow-sm"
                            : "bg-white border border-slate-200 text-slate-500 hover:border-[#00C8D4]"
                        }`}
                      >
                        {sharedKitchenEnabled && <Check className="w-3.5 h-3.5" />}
                        <span>Sí dispone</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTagChange(V16_SHARED_KITCHEN_TOGGLE_CODE, false)}
                        className={`px-4 py-2 rounded-xl text-xs font-black uppercase transition-all cursor-pointer ${
                          !sharedKitchenEnabled
                            ? "bg-[#0e011f] text-white shadow-sm"
                            : "bg-white border border-slate-200 text-slate-500 hover:border-slate-300"
                        }`}
                      >
                        No dispone
                      </button>
                    </div>
                  </div>

                  {sharedKitchenEnabled && (
                    <div className="pt-3 border-t border-slate-200/80">
                      <p className="text-[11px] font-black uppercase tracking-wider text-[#9B00CC] mb-2.5 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Equipamiento de Cocina Compartida (C06.3.3.1 – C06.3.3.14)</span>
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {sharedKitchenTags.map((kTag) => renderField(kTag))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Sistema Dinámico de Alrededores C00.6 en Paso 2 */}
              {activeStep.includesPoiBuilder && (
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#FF0096] text-white flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <span className="text-[10px] font-black font-mono text-[#FF0096] uppercase">
                        C00.6 · C00.6.1 – C00.6.3
                      </span>
                      <h5 className="text-sm font-serif font-bold text-slate-800">
                        Puntos de Interés y Alrededores
                      </h5>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <select
                      value={newPoiType}
                      onChange={(e) => setNewPoiType(e.target.value)}
                      className="sm:col-span-4 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
                    >
                      {POI_TYPES_V16.map((pt) => (
                        <option key={pt.code} value={pt.code}>
                          {pt.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Nombre del lugar (ej: Playa El Yaque)"
                      value={newPoiName}
                      onChange={(e) => setNewPoiName(e.target.value)}
                      className="sm:col-span-4 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
                    />
                    <input
                      type="text"
                      placeholder="Distancia (ej: 300 m / 5 min)"
                      value={newPoiDistance}
                      onChange={(e) => setNewPoiDistance(e.target.value)}
                      className="sm:col-span-2 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
                    />
                    <button
                      type="button"
                      onClick={handleAddPoi}
                      className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#00C8D4] hover:bg-[#00b0bd] text-white text-xs font-black flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Añadir</span>
                    </button>
                  </div>

                  {poiList.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {poiList.map((poi) => (
                        <div
                          key={poi.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 bg-white rounded-xl border border-slate-200 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold text-[#008f99] block truncate">
                              {poi.typeLabel}
                            </span>
                            <span className="font-bold text-slate-700 block truncate">
                              {poi.name} · <span className="text-slate-500">{poi.distanceLabel}</span>
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemovePoi(poi.id)}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer shrink-0"
                            title="Eliminar punto de interés"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Pie de acciones */}
        <div className="px-5 sm:px-7 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-slate-500 font-medium text-center sm:text-left">
            Guardado seguro con aislamiento multi-tenant (RLS). La Valoración de Google permanece protegida en modo solo lectura.
          </p>
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-bold cursor-pointer"
            >
              Cerrar
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveCurrentSection}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white text-xs font-black uppercase tracking-wider shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4 text-white" />
              <span>{saving ? "Guardando sección..." : "Guardar esta sección"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
