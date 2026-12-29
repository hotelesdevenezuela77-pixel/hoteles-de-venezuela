import React, { useMemo } from "react";
import { Link } from "wouter";
import {
  Building2,
  CheckCircle,
  Clock,
  AlertCircle,
  Star,
  FileText,
  ExternalLink,
  Edit3,
  Plus,
  Trash2,
  ListFilter,
  BedDouble,
  Home,
  Anchor,
  Tent,
  Utensils,
  MapPin,
  Phone,
  Mail,
  Globe,
  UserCheck,
  MessageSquare,
} from "lucide-react";
import {
  V16_SHARED_KITCHEN_AMENITY_CODES,
  V16_SHARED_KITCHEN_TOGGLE_CODE,
  composeSegmentedPostalAddress,
  getCategoryUnitNomenclature,
  getServiceCategoryMetaV16,
  readV16EstablishmentConfigLocal,
  type V16UnitKind,
} from "@/lib/v16PortfolioService";

export interface PortfolioEstV16 {
  id: number;
  name: string;
  slug: string;
  status: string;
  category_name: string;
  category_id: number;
  destination_name: string;
  rating_avg: number;
  review_count: number;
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
  points_of_interest?: any[] | null;
  v16_shared_kitchen?: { enabled?: boolean; amenities?: string[] } | null;
}

interface PortfolioEstablishmentCardV16Props {
  establishment: PortfolioEstV16;
  units: any[];
  statusBadge: React.ReactNode;
  specializedAction?: {
    label: string;
    btnClass: string;
    onClick: () => void;
  } | null;
  onOpenGranularEditor: (est: PortfolioEstV16, initialSectionId?: string) => void;
  onOpenVerificationModal: (est: PortfolioEstV16) => void;
  onAddUnit: (est: PortfolioEstV16, unitKind: V16UnitKind) => void;
  onEditUnit: (est: PortfolioEstV16, unit: any) => void;
  onDeleteUnit: (est: PortfolioEstV16, unit: any) => void;
  onOpenInventory: (est: PortfolioEstV16) => void;
}

function getUnitKindBadge(unit: any, fallbackPlural: string): { label: string; colorClass: string } {
  const kind = String(unit?.unit_kind || "").toLowerCase();
  const nameLower = String(unit?.name || "").toLowerCase();

  if (kind === "suite" || (!kind && nameLower.includes("suite"))) {
    return { label: "Suite · C05.2", colorClass: "bg-[#9B00CC] text-white" };
  }
  if (kind === "dormitorio" || fallbackPlural === "Dormitorios") {
    return { label: "Dormitorio", colorClass: "bg-[#00C8D4] text-white" };
  }
  if (kind === "camarote" || fallbackPlural === "Camarotes") {
    return { label: "Camarote", colorClass: "bg-[#1a0533] text-white" };
  }
  if (kind === "cabana" || nameLower.includes("cabaña") || nameLower.includes("bungalow")) {
    return { label: "Cabaña / Bungalow", colorClass: "bg-emerald-600 text-white" };
  }
  return { label: "Habitación · C05.1", colorClass: "bg-[#00C8D4] text-white" };
}

export function PortfolioEstablishmentCardV16({
  establishment,
  units,
  statusBadge,
  specializedAction,
  onOpenGranularEditor,
  onOpenVerificationModal,
  onAddUnit,
  onEditUnit,
  onDeleteUnit,
  onOpenInventory,
}: PortfolioEstablishmentCardV16Props) {
  const localCfg = useMemo(
    () => readV16EstablishmentConfigLocal(establishment.id),
    [establishment.id, establishment.v15_tags_values]
  );

  const tags: Record<string, any> = useMemo(
    () => ({
      ...(localCfg?.tagValues || {}),
      ...(establishment.v15_tags_values && typeof establishment.v15_tags_values === "object"
        ? establishment.v15_tags_values
        : {}),
    }),
    [localCfg, establishment.v15_tags_values]
  );

  const effectiveServiceCategoryId =
    Number(establishment.service_category_id || localCfg?.selectedCategoryId || 0) || undefined;
  const effectiveSubcategoryId =
    Number(establishment.subcategory_id || localCfg?.selectedSubcategoryId || 0) || undefined;
  const countryIso =
    establishment.country_category_id === 2 || localCfg?.countryIso === "ES" ? "ES" : "VE";

  const nomenclature = useMemo(
    () => getCategoryUnitNomenclature(effectiveServiceCategoryId, establishment.category_name),
    [effectiveServiceCategoryId, establishment.category_name]
  );

  const meta = useMemo(
    () => getServiceCategoryMetaV16(nomenclature.serviceCategoryId, effectiveSubcategoryId),
    [nomenclature.serviceCategoryId, effectiveSubcategoryId]
  );

  // Campos 1..11 de la Ficha Post-Wizard V16 (PDF págs. 16-18)
  const displayName = String(tags["C00.1.1"] || establishment.name || "").trim();
  const displayWeb = String(tags["C00.1.4"] || establishment.website || "").trim();
  const displayAddress = composeSegmentedPostalAddress(tags, countryIso, establishment.address || "");
  const displayRazonSocial = String(tags["C00.2.1"] || establishment.razon_social || "").trim();
  const displayRif = String(tags["C00.2.2"] || establishment.rif || "").trim();
  const displayAdminPhone = String(tags["C00.2.3"] || establishment.phone || "").trim();
  const displayAdminEmail = String(tags["C00.2.6"] || "").trim();
  const displayCommercialContact = String(tags["C00.3.1.3"] || "").trim();
  const displayCommercialWhatsApp = String(
    tags["C00.3.1.6"] || tags["C00.3.2.6"] || establishment.whatsapp || ""
  ).trim();

  const sharedKitchenEnabled = Boolean(
    tags[V16_SHARED_KITCHEN_TOGGLE_CODE] ?? establishment.v16_shared_kitchen?.enabled
  );
  const sharedKitchenCount = sharedKitchenEnabled
    ? V16_SHARED_KITCHEN_AMENITY_CODES.filter((c) => Boolean(tags[c])).length
    : 0;
  const poiCount = Array.isArray(establishment.points_of_interest)
    ? establishment.points_of_interest.length
    : Array.isArray(localCfg?.poiList)
      ? localCfg.poiList.length
      : 0;

  const CategoryIcon =
    nomenclature.serviceCategoryId === 4
      ? Anchor
      : nomenclature.serviceCategoryId === 3
        ? Home
        : nomenclature.serviceCategoryId === 2
          ? Tent
          : Building2;

  return (
    <div className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-[0_14px_34px_-22px_rgba(15,23,42,0.18)] flex flex-col justify-between text-left hover:border-[#00C8D4]/60 transition-all space-y-5">
      <div className="space-y-4">
        {/* Cabecera: 1. Nombre + 2. Categoría + 3. Subcategoría + 12. Estado de Verificación */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-sm"
              style={{ background: "linear-gradient(135deg, #00C8D4 0%, #9B00CC 100%)" }}
            >
              <CategoryIcon className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h4 className="font-serif font-bold text-slate-800 text-lg leading-tight break-words">
                {displayName}
              </h4>
              <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#00C8D4] text-white">
                  {meta.categoryCode} · {meta.categoryName}
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#9B00CC]/10 text-[#9B00CC] border border-[#9B00CC]/20">
                  {meta.subcategoryCode} · {meta.subcategoryName}
                </span>
                {establishment.destination_name && (
                  <span className="text-[10.5px] font-bold text-slate-500">
                    · {establishment.destination_name}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="shrink-0">{statusBadge}</div>
        </div>

        {/* Grilla estructurada de Campos 4..11 de Ficha Post-Wizard V16 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3.5 rounded-2xl bg-slate-50/90 border border-slate-200/80 text-xs">
          <div className="sm:col-span-2 flex items-start gap-2 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-[#00C8D4] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 block">
                Dirección Postal (C00.1.19)
              </span>
              <span className="text-slate-700 font-semibold break-words">
                {displayAddress || "Pendiente por completar"}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2 min-w-0">
            <Globe className="w-3.5 h-3.5 text-[#9B00CC] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 block">
                Sitio Web (C00.1.4)
              </span>
              {displayWeb ? (
                <a
                  href={displayWeb.startsWith("http") ? displayWeb : `https://${displayWeb}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#008f99] font-bold underline break-all"
                >
                  {displayWeb}
                </a>
              ) : (
                <span className="text-slate-400 font-medium">Sin sitio web</span>
              )}
            </div>
          </div>

          <div className="flex items-start gap-2 min-w-0">
            <FileText className="w-3.5 h-3.5 text-[#FF0096] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 block">
                Razón Social / RIF (C00.2.1 · C00.2.2)
              </span>
              <span className="text-slate-700 font-semibold break-words">
                {displayRazonSocial || displayRif
                  ? [displayRazonSocial, displayRif].filter(Boolean).join(" · ")
                  : "Pendiente por consignar"}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2 min-w-0">
            <Phone className="w-3.5 h-3.5 text-[#00C8D4] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 block">
                Teléfono Admin (C00.2.3)
              </span>
              <span className="text-slate-700 font-semibold break-words">
                {displayAdminPhone || "No registrado"}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2 min-w-0">
            <Mail className="w-3.5 h-3.5 text-[#9B00CC] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 block">
                Correo Admin (C00.2.6)
              </span>
              <span className="text-slate-700 font-semibold break-all">
                {displayAdminEmail || "No registrado"}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2 min-w-0">
            <UserCheck className="w-3.5 h-3.5 text-[#FF0096] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 block">
                Encargado Comercial (C00.3.1.3)
              </span>
              <span className="text-slate-700 font-semibold break-words">
                {displayCommercialContact || "No asignado"}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2 min-w-0">
            <MessageSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 block">
                WhatsApp Comercial (C00.3.1.6)
              </span>
              <span className="text-slate-700 font-semibold break-words">
                {displayCommercialWhatsApp || "No registrado"}
              </span>
            </div>
          </div>
        </div>

        {/* Badges de atributos V16 configurados (Cocina Compartida C05.19 + Alrededores C00.6) */}
        {(sharedKitchenEnabled || poiCount > 0) && (
          <div className="flex flex-wrap items-center gap-2">
            {sharedKitchenEnabled && (
              <button
                type="button"
                onClick={() => onOpenGranularEditor(establishment, "paso-3-infraestructura")}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#00C8D4]/12 border border-[#00C8D4]/30 text-[#008f99] text-[10.5px] font-extrabold cursor-pointer hover:bg-[#00C8D4]/20"
              >
                <Utensils className="w-3 h-3" />
                <span>Cocina Compartida (C05.19): {sharedKitchenCount}/14 equipamientos</span>
              </button>
            )}
            {poiCount > 0 && (
              <button
                type="button"
                onClick={() => onOpenGranularEditor(establishment, "paso-2-fiscales-contacto-poi")}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#9B00CC]/10 border border-[#9B00CC]/25 text-[#9B00CC] text-[10.5px] font-extrabold cursor-pointer hover:bg-[#9B00CC]/15"
              >
                <MapPin className="w-3 h-3" />
                <span>{poiCount} punto(s) de interés (C00.6)</span>
              </button>
            )}
          </div>
        )}

        {/* Valoración de Google (Solo Lectura Blindada) */}
        {Number(establishment.rating_avg) > 0 && (
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-600 block">
                Valoración de Google
              </span>
              <span className="text-[10px] text-slate-500 font-medium block mt-0.5 leading-snug">
                Verificada y actualizada únicamente por Hoteles de Venezuela
              </span>
            </div>
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 shrink-0">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span className="text-xs font-black tabular-nums">
                {Number(establishment.rating_avg).toFixed(1)}
              </span>
              {Number(establishment.review_count) > 0 && (
                <span className="text-[10px] font-bold text-amber-700/80 tabular-nums">
                  ({establishment.review_count})
                </span>
              )}
            </div>
          </div>
        )}

        {/* 12. Estado de Verificación + 13. Consignación de Documentos + 14. Ficha Pública */}
        <div
          className={`rounded-2xl p-3.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            establishment.status === "approved"
              ? "bg-emerald-50/80 border-emerald-200"
              : establishment.status === "under_review"
                ? "bg-sky-50/80 border-sky-200"
                : "bg-amber-50/80 border-amber-200"
          }`}
        >
          <div className="min-w-0">
            <span
              className={`text-[10.5px] font-black uppercase flex items-center gap-1.5 ${
                establishment.status === "approved"
                  ? "text-emerald-900"
                  : establishment.status === "under_review"
                    ? "text-sky-900"
                    : "text-amber-900"
              }`}
            >
              {establishment.status === "approved" ? (
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : establishment.status === "under_review" ? (
                <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              )}
              <span>
                {establishment.status === "approved"
                  ? "Verificación Comercial Oficial Activa"
                  : establishment.status === "under_review"
                    ? "Documentos en Auditoría Legal"
                    : "Pre-Aprobado · Pendiente Consignación"}
              </span>
            </span>
            <p className="text-[10px] text-slate-600 font-medium mt-0.5">
              {establishment.status === "approved"
                ? "Sello comercial activo y visible en el directorio sin comisiones."
                : "Consigna RIF y Registro Mercantil para validación oficial."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* 13. Consignación de Documentos */}
            <button
              type="button"
              onClick={() => onOpenVerificationModal(establishment)}
              className="px-3 py-1.5 rounded-xl bg-[#FF0096] hover:bg-[#e00084] text-white text-[10.5px] font-black flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
            >
              <FileText className="w-3.5 h-3.5 text-white" />
              <span>Consignación de documentos</span>
            </button>

            {/* 14. Ficha Pública */}
            {establishment.slug && (
              <Link
                href={`/establecimiento/${establishment.slug}`}
                className="px-3 py-1.5 rounded-xl bg-[#9B00CC] hover:bg-[#8200ad] text-white text-[10.5px] font-black inline-flex items-center gap-1.5 transition-colors shadow-2xs"
              >
                <ExternalLink className="w-3.5 h-3.5 text-white" />
                <span>Ficha Pública</span>
              </Link>
            )}
          </div>
        </div>

        {/* Lista Integrada de Unidades Registradas (Habitaciones/Suites, Dormitorios o Camarotes) */}
        <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#00C8D4] text-white flex items-center justify-center shrink-0">
                <BedDouble className="w-4 h-4 text-white" />
              </div>
              <div>
                <h5 className="text-xs font-black text-slate-700 leading-tight">
                  {nomenclature.unitsPlural} Registrados ({units.length})
                </h5>
                <p className="text-[10px] text-slate-500 leading-tight">
                  {nomenclature.unitExplanation}
                </p>
              </div>
            </div>
          </div>

          {units.length === 0 ? (
            <div className="py-3.5 px-3 rounded-xl bg-white border border-dashed border-slate-200 text-center">
              <p className="text-[11px] font-semibold text-slate-500">
                Aún no hay {nomenclature.unitsPlural.toLowerCase()} cargados para{" "}
                <strong>{displayName}</strong>. Usa los botones inferiores para añadirlos.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
              {units.map((unit) => {
                const kindBadge = getUnitKindBadge(unit, nomenclature.unitsPlural);
                return (
                  <div
                    key={unit.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2 bg-white rounded-xl border border-slate-200/90 hover:border-[#00C8D4]/50 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${kindBadge.colorClass}`}
                        >
                          {kindBadge.label}
                        </span>
                        <span className="text-xs font-extrabold text-slate-800 truncate">
                          {unit.name}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                            unit.is_active
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {unit.is_active ? "Activa" : "Inactiva"}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-slate-500 font-medium mt-0.5">
                        ${Number(unit.price_per_night || 0)} USD/noche · Capacidad:{" "}
                        {Number(unit.capacity || 2)} pers. · Cant.: {Number(unit.quantity || 1)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditUnit(establishment, unit)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#00C8D4] hover:bg-[#00b0bd] text-white text-[10px] font-black flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Edit3 className="w-3 h-3 text-white" />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteUnit(establishment, unit)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#FF0096] hover:bg-[#e00084] text-white text-[10px] font-black flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3 h-3 text-white" />
                        <span>Eliminar</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Barra Inferior V16: 15. EDITAR (Granular), 16. AÑADIR HABITACIÓN/DORMITORIO/CAMAROTE, 17. AÑADIR SUITE/CABAÑA, 18. INVENTARIO */}
      <div className="pt-4 border-t border-slate-100 space-y-2.5">
        {specializedAction && (
          <button
            type="button"
            onClick={specializedAction.onClick}
            className={`w-full ${specializedAction.btnClass} font-black text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all`}
          >
            <span>{specializedAction.label}</span>
          </button>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {/* 15. EDITAR (Sección / Etiquetas sin reabrir el wizard completo) */}
          <button
            type="button"
            onClick={() => onOpenGranularEditor(establishment)}
            className="px-3.5 py-2.5 rounded-xl bg-[#0e011f] hover:bg-[#1a0533] text-white text-[11px] font-black uppercase tracking-wide flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#00C8D4]" />
            <span>Editar Ficha / Secciones</span>
          </button>

          {/* 18. INVENTARIO DE HABITACIONES Y SUITES (Reubicado desde el menú lateral) */}
          <button
            type="button"
            onClick={() => onOpenInventory(establishment)}
            className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#00C8D4] to-[#00A8C8] hover:opacity-95 text-white text-[11px] font-black uppercase tracking-wide flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-xs"
          >
            <ListFilter className="w-3.5 h-3.5 text-white" />
            <span className="truncate">{nomenclature.inventoryButtonLabel}</span>
          </button>

          {/* 16. AÑADIR HABITACIÓN / DORMITORIO / CAMAROTE */}
          <button
            type="button"
            onClick={() => onAddUnit(establishment, nomenclature.primaryUnitKind)}
            className={`px-3.5 py-2.5 rounded-xl bg-[#FF0096] hover:bg-[#e00084] text-white text-[11px] font-black uppercase tracking-wide flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs ${
              !nomenclature.secondaryAddLabel ? "sm:col-span-2" : ""
            }`}
          >
            <Plus className="w-3.5 h-3.5 text-white" />
            <span>{nomenclature.primaryAddLabel}</span>
          </button>

          {/* 17. AÑADIR SUITE (CS-01) / AÑADIR CABAÑA (CS-02) */}
          {nomenclature.secondaryAddLabel && nomenclature.secondaryUnitKind && (
            <button
              type="button"
              onClick={() => onAddUnit(establishment, nomenclature.secondaryUnitKind!)}
              className="px-3.5 py-2.5 rounded-xl bg-[#9B00CC] hover:bg-[#8200ad] text-white text-[11px] font-black uppercase tracking-wide flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs"
            >
              <Plus className="w-3.5 h-3.5 text-white" />
              <span>{nomenclature.secondaryAddLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
