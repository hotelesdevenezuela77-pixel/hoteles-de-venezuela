import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  AlertCircle,
  Award,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  FileSignature,
  FileText,
  History,
  Loader2,
  Lock,
  Mail,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { getAuthenticatedUserEmail } from "@/config/adminAccess";
import { supabase } from "@/lib/supabase";
import {
  getSalesReceipts,
  syncSalesStateFromSupabase,
} from "@/lib/salesDepartmentStore";
import {
  buildContractPrivateLink,
  canUserEditContracts,
  cleanResidualInternalValue,
  type ContractClause,
  type ContractFormData,
  type ContractStatus,
  type ContractTemplateRecord,
  DEFAULT_CONTRACT_TEMPLATES,
  deleteIssuedContract,
  fetchContractTemplates,
  fetchIssuedContracts,
  generateContractCode,
  interpolateContractText,
  type IssuedContractRecord,
  openPrintableContractPdf,
  resolveSigningEntityProfile,
  saveMasterContractTemplate,
  SIGNING_ENTITY_PROFILES,
  type SigningEntityKey,
  stageContractEmailHandoff,
  updateIssuedContractStatus,
  upsertIssuedContract,
} from "@/lib/contractsService";

interface AutocompleteCandidate {
  id: string;
  source: "preregistro" | "establecimiento";
  folio: string;
  financialCorrelative: string;
  establishmentId?: string;
  establishmentName: string;
  rif: string;
  contactName: string;
  contactRole: string;
  contactEmail: string;
  contactWhatsapp: string;
  cityDestination: string;
  modalityLabel: string;
}

function getTodayFormatted(): string {
  try {
    return new Intl.DateTimeFormat("es-VE", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function formatDateTimeShort(iso?: string | null): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("es-VE", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

const STATUS_BADGE_MAP: Record<
  ContractStatus,
  { label: string; className: string }
> = {
  borrador: {
    label: "Borrador",
    className: "bg-slate-100 text-slate-700 border-slate-300",
  },
  enviado: {
    label: "Enviado",
    className: "bg-cyan-50 text-cyan-800 border-cyan-300",
  },
  firmado: {
    label: "Firmado",
    className: "bg-purple-50 text-purple-800 border-purple-300",
  },
  aprobado: {
    label: "Aprobado",
    className: "bg-emerald-50 text-emerald-800 border-emerald-300",
  },
};

export function AdminContratos() {
  const { user, profile } = useAuth();
  const [, setLocation] = useLocation();

  const actorEmail = useMemo(
    () => getAuthenticatedUserEmail(user, profile),
    [user, profile]
  );

  // Control estricto de edición: ÚNICAMENTE hotelesdevenezuela77@gmail.com y webmasterpro177@gmail.com
  const canEditMaster = useMemo(
    () => canUserEditContracts(user, profile),
    [user, profile]
  );

  // Datos remotos / locales
  const [templates, setTemplates] = useState<ContractTemplateRecord[]>(
    DEFAULT_CONTRACT_TEMPLATES
  );
  const [templatesSource, setTemplatesSource] = useState<"supabase" | "local">("local");
  const [issuedContracts, setIssuedContracts] = useState<IssuedContractRecord[]>([]);
  const [contractsSource, setContractsSource] = useState<"supabase" | "local">("local");
  const [loadingData, setLoadingData] = useState<boolean>(true);

  // Autocompletado de establecimientos / pre-registros
  const [candidates, setCandidates] = useState<AutocompleteCandidate[]>([]);
  const [remoteSearchCandidates, setRemoteSearchCandidates] = useState<AutocompleteCandidate[]>([]);
  const [searchingRemote, setSearchingRemote] = useState<boolean>(false);
  const [candidateSearch, setCandidateSearch] = useState<string>("");
  const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const sanitizeContactField = (raw?: string | null): string => {
    const val = String(raw || "").trim();
    if (!val) return "";
    if (
      /^webmasterpro(?:\d*@.*)?$/i.test(val) ||
      /^hotelesdevenezuela77@gmail\.com$/i.test(val) ||
      /agente\s+de\s+ventas/i.test(val) ||
      /\bAG-(?:\d+|HDV|CUSTOM)\b/i.test(val)
    ) {
      return "";
    }
    return val.replace(/^Propietario\s*\/\s*Gerente:\s*/i, "").trim();
  };

  const normalizeSearchText = (val?: string | null): string =>
    String(val || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();

  // Estado del borrador activo
  const [editingContractId, setEditingContractId] = useState<string | null>(null);
  const [activeContractCode, setActiveContractCode] = useState<string>(() =>
    generateContractCode(0)
  );
  const [selectedTemplateSlug, setSelectedTemplateSlug] = useState<string>(
    DEFAULT_CONTRACT_TEMPLATES[0].slug
  );
  const [form, setForm] = useState<ContractFormData>(() => ({
    signingEntity: "webmasterpro_ve",
    establishmentName: "",
    rif: "",
    contactName: "",
    contactRole: "Propietario / Gerente General",
    contactEmail: "",
    contactWhatsapp: "",
    cityDestination: "",
    folio: "",
    financialCorrelative: "",
    planOrQuota:
      DEFAULT_CONTRACT_TEMPLATES[0].default_metadata.plan_or_quota ||
      "Alianza Top 50 Fundadores / Prestigio 2027 (Exoneración Base $0.00)",
    capacityLimit:
      DEFAULT_CONTRACT_TEMPLATES[0].default_metadata.capacity_limit ||
      "Hasta 50 unidades/habitaciones y 5 fotos por unidad",
    issueDate: getTodayFormatted(),
  }));

  // Cláusulas activas del contrato (solo editables por correos autorizados)
  const [activeClauses, setActiveClauses] = useState<ContractClause[]>(
    DEFAULT_CONTRACT_TEMPLATES[0].clauses_json
  );
  const [clausesWereEdited, setClausesWereEdited] = useState<boolean>(false);
  const [editingClausesMode, setEditingClausesMode] = useState<boolean>(false);

  // Modal de edición de plantilla maestra (solo correos autorizados)
  const [masterTemplateModalOpen, setMasterTemplateModalOpen] = useState<boolean>(false);
  const [masterDraft, setMasterDraft] = useState<ContractTemplateRecord | null>(null);
  const [savingMaster, setSavingMaster] = useState<boolean>(false);

  // Filtros de historial
  const [historySearch, setHistorySearch] = useState<string>("");
  const [historyStatusFilter, setHistoryStatusFilter] = useState<string>("all");

  // Feedback de acciones
  const [savingContract, setSavingContract] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [toast, setToast] = useState<{
    type: "success" | "warning" | "error";
    text: string;
  } | null>(null);

  const showToast = (type: "success" | "warning" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  };

  const activeTemplate = useMemo(
    () =>
      templates.find((t) => t.slug === selectedTemplateSlug) ||
      templates[0] ||
      DEFAULT_CONTRACT_TEMPLATES[0],
    [templates, selectedTemplateSlug]
  );

  const mapEstablishmentRowToCandidate = (row: any): AutocompleteCandidate => {
    const destObj = Array.isArray(row?.destinations) ? row.destinations[0] : row?.destinations;
    const cityParts = Array.from(
      new Set(
        [row?.city, destObj?.name, row?.state || destObj?.state]
          .map((v) => String(v || "").trim())
          .filter(Boolean)
      )
    );
    return {
      id: `est:${row.id}`,
      source: "establecimiento",
      folio: "",
      financialCorrelative: "",
      establishmentId: String(row.id),
      establishmentName: String(row.name || "").trim(),
      rif: String(row.rif || "").trim(),
      contactName: sanitizeContactField(row.contact_name || row.owner_name || ""),
      contactRole: "Representante Legal",
      contactEmail: sanitizeContactField(row.email),
      contactWhatsapp: String(row.whatsapp || row.phone || "").trim(),
      cityDestination: cityParts.join(", "),
      modalityLabel: "",
    };
  };

  // Carga inicial de plantillas, contratos emitidos y catálogo de autocompletado
  const loadAll = async () => {
    setLoadingData(true);
    try {
      const [tplRes, ctrRes, syncedSales, estQuery] = await Promise.all([
        fetchContractTemplates(),
        fetchIssuedContracts(),
        syncSalesStateFromSupabase().catch(() => null),
        supabase
          .from("establishments")
          .select("id, name, slug, email, whatsapp, phone, city, state, address, destinations(name, state)")
          .order("created_at", { ascending: false })
          .limit(300),
      ]);

      setTemplates(tplRes.templates);
      setTemplatesSource(tplRes.source);
      setIssuedContracts(ctrRes.contracts);
      setContractsSource(ctrRes.source);
      if (!editingContractId) {
        const existingCodes = ctrRes.contracts.map((c) => c.contract_code);
        setActiveContractCode(generateContractCode(ctrRes.contracts.length, existingCodes));
      }

      const receipts =
        syncedSales && Array.isArray(syncedSales.receipts) && syncedSales.receipts.length > 0
          ? syncedSales.receipts
          : getSalesReceipts();

      const estBySlug = new Map<string, any>();
      const estByName = new Map<string, any>();
      if (!estQuery.error && Array.isArray(estQuery.data)) {
        for (const row of estQuery.data as any[]) {
          if (row.slug) estBySlug.set(String(row.slug).toLowerCase().trim(), row);
          if (row.name) estByName.set(normalizeSearchText(row.name), row);
        }
      }

      const candidateList: AutocompleteCandidate[] = [];
      const seenKeys = new Set<string>();

      for (const rawReceipt of (receipts || []) as any[]) {
        const cleanFolio = String(rawReceipt.folio || "").trim().toUpperCase();
        const name = String(
          rawReceipt.establishmentTitle || rawReceipt.establishmentName || ""
        ).trim();
        if (!name && !cleanFolio) continue;
        const key = `pr:${cleanFolio || name.toLowerCase()}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);

        const slugLower = String(rawReceipt.establishmentSlug || "").toLowerCase().trim();
        const matchedEst =
          (slugLower ? estBySlug.get(slugLower) : null) ||
          (name ? estByName.get(normalizeSearchText(name)) : null);

        const cityParts = Array.from(
          new Set(
            [
              rawReceipt.destinationName || rawReceipt.destination,
              rawReceipt.city,
              rawReceipt.state,
            ]
              .map((v) => String(v || "").trim())
              .filter(Boolean)
          )
        );

        const rawContact =
          sanitizeContactField(rawReceipt.contactPersonName) ||
          (rawReceipt.origin !== "agente_ventas"
            ? sanitizeContactField(rawReceipt.registrantName)
            : "");

        const modality = String(
          rawReceipt.modality || rawReceipt.membershipModality || ""
        ).toLowerCase();
        const isTop50Modality =
          modality === "fundadores_50" ||
          modality === "fundador_50" ||
          modality === "exclusivo_prestigio";

        candidateList.push({
          id: key,
          source: "preregistro",
          folio: cleanFolio,
          financialCorrelative: String(
            rawReceipt.financialCorrelative || rawReceipt.financialFolio || ""
          )
            .trim()
            .toUpperCase(),
          establishmentId: rawReceipt.establishmentId
            ? String(rawReceipt.establishmentId)
            : matchedEst?.id
              ? String(matchedEst.id)
              : undefined,
          establishmentName: name,
          rif: String(rawReceipt.rif || matchedEst?.rif || "").trim(),
          contactName: rawContact,
          contactRole: "Propietario / Gerente General",
          contactEmail:
            sanitizeContactField(rawReceipt.officialEmail) ||
            sanitizeContactField(matchedEst?.email),
          contactWhatsapp: String(
            rawReceipt.whatsappNumber ||
              rawReceipt.whatsapp ||
              matchedEst?.whatsapp ||
              matchedEst?.phone ||
              ""
          ).trim(),
          cityDestination: cityParts.join(", "),
          modalityLabel: isTop50Modality
            ? "Alianza Top 50 Fundadores / Prestigio 2027 (Exoneración Base $0.00)"
            : String(
                rawReceipt.planName ||
                  rawReceipt.membershipPlanName ||
                  "Plan SaaS Hoteles de Venezuela"
              ),
        });
      }

      if (!estQuery.error && Array.isArray(estQuery.data)) {
        for (const row of estQuery.data as any[]) {
          const name = String(row.name || "").trim();
          if (!name) continue;
          const key = `est:${row.id}`;
          if (seenKeys.has(key)) continue;
          seenKeys.add(key);
          candidateList.push(mapEstablishmentRowToCandidate(row));
        }
      }

      setCandidates(candidateList);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, []);

  // Búsqueda remota en vivo con ilike en Supabase (establecimientos) cuando el usuario escribe
  useEffect(() => {
    const raw = candidateSearch.trim();
    if (raw.length < 2) {
      setRemoteSearchCandidates([]);
      setSearchingRemote(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearchingRemote(true);
      try {
        const safe = raw.replace(/[%_,()]/g, "").trim();
        if (!safe) {
          if (!cancelled) setRemoteSearchCandidates([]);
          return;
        }
        const pattern = `%${safe}%`;
        const { data, error } = await supabase
          .from("establishments")
          .select("id, name, slug, email, whatsapp, phone, city, state, address, destinations(name, state)")
          .or(
            `name.ilike.${pattern},slug.ilike.${pattern},city.ilike.${pattern},state.ilike.${pattern},email.ilike.${pattern}`
          )
          .limit(20);

        if (!cancelled && !error && Array.isArray(data)) {
          setRemoteSearchCandidates(data.map(mapEstablishmentRowToCandidate));
        }
      } catch {
        // fallback silencioso al catálogo ya sincronizado
      } finally {
        if (!cancelled) setSearchingRemote(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [candidateSearch]);

  const filteredCandidates = useMemo(() => {
    const q = normalizeSearchText(candidateSearch);
    const mergedMap = new Map<string, AutocompleteCandidate>();
    for (const c of candidates) {
      mergedMap.set(c.id, c);
    }
    for (const r of remoteSearchCandidates) {
      if (!mergedMap.has(r.id)) {
        mergedMap.set(r.id, r);
      }
    }
    const all = Array.from(mergedMap.values());
    if (!q) return all.slice(0, 16);
    return all
      .filter((c) => {
        const haystack = normalizeSearchText(
          `${c.folio} ${c.financialCorrelative} ${c.establishmentName} ${c.rif} ${c.cityDestination} ${c.contactEmail}`
        );
        return haystack.includes(q);
      })
      .slice(0, 20);
  }, [candidates, remoteSearchCandidates, candidateSearch]);

  const generateFreshUniqueCode = (extraExclude: string[] = []): string => {
    const used = [
      ...issuedContracts.map((c) => c.contract_code),
      activeContractCode,
      ...extraExclude,
    ].filter(Boolean);
    return generateContractCode(issuedContracts.length, used);
  };

  const handleSelectTemplate = (slug: string) => {
    const tpl = templates.find((t) => t.slug === slug);
    if (!tpl) return;
    const isSwitchingTemplate = tpl.slug !== selectedTemplateSlug;
    setSelectedTemplateSlug(tpl.slug);
    setActiveClauses(tpl.clauses_json.map((c) => ({ ...c })));
    setClausesWereEdited(false);
    setEditingClausesMode(false);
    if (isSwitchingTemplate) {
      // Garantía estricta de unicidad: cambiar de plantilla siempre emite un código único nuevo
      setEditingContractId(null);
      setActiveContractCode(generateFreshUniqueCode());
    }
    setForm((prev) => {
      const isPaidSaas = tpl.category === "servicios_saas";
      const cleanPrevCorr = cleanResidualInternalValue(prev.financialCorrelative).toUpperCase();
      return {
        ...prev,
        financialCorrelative:
          isPaidSaas && /^HDV-EXO-/i.test(cleanPrevCorr) ? "" : prev.financialCorrelative,
        planOrQuota: tpl.default_metadata.plan_or_quota || prev.planOrQuota,
        capacityLimit: tpl.default_metadata.capacity_limit || prev.capacityLimit,
      };
    });
  };

  const handleApplyCandidate = (item: AutocompleteCandidate) => {
    const isDifferentEst =
      normalizeSearchText(item.establishmentName) !== normalizeSearchText(form.establishmentName);
    if (editingContractId || isDifferentEst) {
      setEditingContractId(null);
      setActiveContractCode(generateFreshUniqueCode());
    }
    const isPaidSaas = activeTemplate.category === "servicios_saas";
    const incomingCorr = String(item.financialCorrelative || "").trim().toUpperCase();
    const safeCorrForTemplate =
      isPaidSaas && /^HDV-EXO-/i.test(incomingCorr) ? "" : incomingCorr;
    const incomingModalityIsExo = /exoneraci[oó]n|top\s*50|fundadores/i.test(
      item.modalityLabel || ""
    );

    setForm((prev) => ({
      ...prev,
      establishmentId: item.establishmentId || undefined,
      establishmentName: item.establishmentName,
      rif: sanitizeContactField(item.rif),
      contactName: sanitizeContactField(item.contactName),
      contactRole: item.contactRole || "Propietario / Gerente General",
      contactEmail: sanitizeContactField(item.contactEmail),
      contactWhatsapp: item.contactWhatsapp || "",
      cityDestination: item.cityDestination || "",
      folio: item.folio || "",
      financialCorrelative: safeCorrForTemplate,
      planOrQuota:
        isPaidSaas && incomingModalityIsExo
          ? activeTemplate.default_metadata.plan_or_quota || prev.planOrQuota
          : item.modalityLabel ||
            activeTemplate.default_metadata.plan_or_quota ||
            prev.planOrQuota,
    }));
    setCandidateSearch(
      item.folio ? `${item.folio} — ${item.establishmentName}` : item.establishmentName
    );
    setDropdownOpen(false);
    showToast(
      "success",
      `Datos cargados desde ${item.source === "preregistro" ? "Pre-Registro" : "Establecimiento"}: ${item.establishmentName}`
    );
  };

  const handleResetNewDraft = () => {
    setEditingContractId(null);
    setActiveContractCode(generateFreshUniqueCode());
    setCandidateSearch("");
    setActiveClauses(activeTemplate.clauses_json.map((c) => ({ ...c })));
    setClausesWereEdited(false);
    setEditingClausesMode(false);
    setForm({
      signingEntity: activeTemplate.default_metadata.signing_entity || "webmasterpro_ve",
      establishmentName: "",
      rif: "",
      contactName: "",
      contactRole: "Propietario / Gerente General",
      contactEmail: "",
      contactWhatsapp: "",
      cityDestination: "",
      folio: "",
      financialCorrelative: "",
      planOrQuota: activeTemplate.default_metadata.plan_or_quota || "",
      capacityLimit: activeTemplate.default_metadata.capacity_limit || "",
      issueDate: getTodayFormatted(),
    });
  };

  const handleSaveContract = async (
    targetStatus: ContractStatus = "borrador"
  ): Promise<IssuedContractRecord | null> => {
    if (!form.establishmentName.trim()) {
      showToast("error", "Ingresa la Razón Social o selecciona un establecimiento antes de guardar.");
      return null;
    }

    setSavingContract(true);
    try {
      const result = await upsertIssuedContract({
        existingId: editingContractId,
        contractCode: activeContractCode,
        template: activeTemplate,
        form,
        clauses: activeClauses,
        status: targetStatus,
        actorEmail,
        clausesWereEdited,
        sentAt: targetStatus === "enviado" ? new Date().toISOString() : null,
      });

      setEditingContractId(result.saved.id);
      setActiveContractCode(result.saved.contract_code);
      setIssuedContracts((prev) => [
        result.saved,
        ...prev.filter((c) => c.id !== result.saved.id),
      ]);
      setClausesWereEdited(false);

      if (result.persistedToSupabase) {
        setContractsSource("supabase");
        showToast(
          "success",
          `Contrato ${result.saved.contract_code} (v${result.saved.version}) guardado en Supabase.`
        );
      } else {
        showToast(
          "warning",
          `Contrato ${result.saved.contract_code} guardado localmente. Ejecuta la migración SQL de contratos en Supabase para sincronización global.`
        );
      }
      return result.saved;
    } catch (err: any) {
      showToast("error", err?.message || "No se pudo guardar el contrato.");
      return null;
    } finally {
      setSavingContract(false);
    }
  };

  const handlePreviewPdf = () => {
    openPrintableContractPdf({
      contractCode: activeContractCode,
      templateName: activeTemplate.name,
      effectivePeriod: activeTemplate.effective_period,
      form,
      clauses: activeClauses,
      version:
        editingContractId
          ? issuedContracts.find((c) => c.id === editingContractId)?.version || 1
          : 1,
    });
  };

  const handleCopyPrivateLink = async () => {
    const link = buildContractPrivateLink(activeTemplate, form, undefined, activeContractCode);
    try {
      await navigator.clipboard.writeText(link);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
      showToast("success", "Enlace privado del contrato copiado al portapapeles.");
    } catch {
      showToast("error", "No se pudo copiar el enlace al portapapeles.");
    }
  };

  const handleSendViaCommercialEmail = async (contractOverride?: IssuedContractRecord) => {
    let record = contractOverride || null;
    if (!record) {
      record = await handleSaveContract("enviado");
      if (!record) return;
    } else if (record.status === "borrador") {
      await updateIssuedContractStatus(record.id, "enviado", actorEmail);
      setIssuedContracts((prev) =>
        prev.map((c) => (c.id === record!.id ? { ...c, status: "enviado" } : c))
      );
    }

    const link =
      record.private_link ||
      buildContractPrivateLink(
        {
          public_route:
            record.template_slug === "contrato_general_servicios_2026_2027"
              ? "/contrato"
              : "/contrato-alianzas",
          category:
            record.template_slug === "contrato_general_servicios_2026_2027"
              ? "servicios_saas"
              : "alianza_top50",
        },
        record.data_snapshot,
        undefined,
        record.contract_code
      );

    const subject = `${record.template_name} — ${record.establishment_name}${
      record.folio ? ` (${record.folio})` : ""
    }`;

    const body = [
      `Estimado/a ${record.contact_name || "equipo de Gerencia y Dirección"} de ${record.establishment_name},`,
      "",
      `Les saludamos cordialmente desde el Departamento de Ventas y Alianzas de Hoteles de Venezuela (Webmasterpro Entertainment Corporation, C.A. & Hoteles de Venezuela LLC).`,
      "",
      `Adjuntamos el enlace privado de su ${record.template_name} (Código ${record.contract_code}${
        record.folio ? ` · Folio ${record.folio}` : ""
      }), correspondiente a la vigencia oficial 2026–2027 bajo nuestro modelo de 0% comisiones por intermediación y trato directo por WhatsApp:`,
      "",
      link,
      "",
      `Resumen de condiciones acordadas:`,
      `• Plan / Cupo: ${record.plan_or_quota}`,
      `• Capacidad / Límite: ${record.capacity_limit}`,
      `• Valoración pública: "Valoración de Google" verificada y actualizada exclusivamente por Hoteles de Venezuela.`,
      "",
      `Pueden revisar el documento completo e imprimirlo o guardarlo en PDF directamente desde el enlace. Quedamos atentos por esta vía o por WhatsApp directo para su confirmación.`,
      "",
      `Reciban un cordial saludo,`,
    ].join("\n");

    stageContractEmailHandoff({
      contractCode: record.contract_code,
      contractId: record.id,
      toEmail: record.contact_email || "",
      folio: record.folio || "",
      subject,
      body,
      privateLink: link,
      establishmentName: record.establishment_name,
      templateName: record.template_name,
      createdAt: new Date().toISOString(),
    });

    setLocation("/admin/correo-comercial");
  };

  const handleLoadFromHistory = (record: IssuedContractRecord) => {
    setEditingContractId(record.id);
    setActiveContractCode(record.contract_code);
    setSelectedTemplateSlug(record.template_slug);
    setForm({
      signingEntity: record.data_snapshot?.signingEntity || "webmasterpro_ve",
      establishmentId: record.establishment_id || undefined,
      establishmentName: record.establishment_name,
      rif: record.rif,
      contactName: record.contact_name,
      contactRole: record.contact_role,
      contactEmail: record.contact_email,
      contactWhatsapp: record.contact_whatsapp,
      cityDestination: record.city_destination,
      folio: record.folio,
      financialCorrelative: record.financial_correlative,
      planOrQuota: record.plan_or_quota,
      capacityLimit: record.capacity_limit,
      issueDate: record.issue_date,
    });
    setActiveClauses(
      Array.isArray(record.clauses_snapshot) && record.clauses_snapshot.length > 0
        ? record.clauses_snapshot.map((c) => ({ ...c }))
        : activeTemplate.clauses_json.map((c) => ({ ...c }))
    );
    setClausesWereEdited(false);
    setEditingClausesMode(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast("success", `Contrato ${record.contract_code} cargado en el editor.`);
  };

  const handleUpdateClause = (
    idx: number,
    field: keyof ContractClause,
    value: string
  ) => {
    if (!canEditMaster) return;
    setActiveClauses((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, [field]: value } : c))
    );
    setClausesWereEdited(true);
  };

  const handleAddClause = () => {
    if (!canEditMaster) return;
    setActiveClauses((prev) => [
      ...prev,
      {
        number: `CLÁUSULA ${prev.length + 1}`,
        title: "Cláusula Adicional Especial",
        body: "",
      },
    ]);
    setClausesWereEdited(true);
  };

  const handleRemoveClause = (idx: number) => {
    if (!canEditMaster) return;
    setActiveClauses((prev) => prev.filter((_, i) => i !== idx));
    setClausesWereEdited(true);
  };

  const handleOpenMasterTemplateEditor = () => {
    if (!canEditMaster) return;
    setMasterDraft({
      ...activeTemplate,
      clauses_json: activeTemplate.clauses_json.map((c) => ({ ...c })),
      default_metadata: { ...activeTemplate.default_metadata },
    });
    setMasterTemplateModalOpen(true);
  };

  const handleSaveMasterTemplate = async () => {
    if (!canEditMaster || !masterDraft) return;
    setSavingMaster(true);
    try {
      const res = await saveMasterContractTemplate(masterDraft, actorEmail);
      setTemplates((prev) =>
        prev.map((t) => (t.slug === res.saved.slug ? res.saved : t))
      );
      if (selectedTemplateSlug === res.saved.slug) {
        setActiveClauses(res.saved.clauses_json.map((c) => ({ ...c })));
      }
      setMasterTemplateModalOpen(false);
      showToast(
        res.persistedToSupabase ? "success" : "warning",
        res.persistedToSupabase
          ? `Plantilla maestra "${res.saved.name}" actualizada a v${res.saved.version} en Supabase.`
          : `Plantilla maestra guardada localmente (v${res.saved.version}). Ejecuta la migración SQL en Supabase para sincronizarla.`
      );
    } catch (err: any) {
      showToast("error", err?.message || "No se pudo guardar la plantilla maestra.");
    } finally {
      setSavingMaster(false);
    }
  };

  const handleStatusChange = async (id: string, nextStatus: ContractStatus) => {
    await updateIssuedContractStatus(id, nextStatus, actorEmail);
    setIssuedContracts((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              status: nextStatus,
              last_edited_by_email: actorEmail,
              last_edited_at: new Date().toISOString(),
            }
          : c
      )
    );
    showToast("success", `Estado actualizado a "${STATUS_BADGE_MAP[nextStatus].label}".`);
  };

  const handleDeleteContract = async (record: IssuedContractRecord) => {
    if (!canEditMaster) return;
    if (
      !window.confirm(
        `¿Eliminar el contrato ${record.contract_code} (${record.establishment_name})? Esta acción solo está permitida para correos autorizados.`
      )
    ) {
      return;
    }
    try {
      await deleteIssuedContract(record.id, actorEmail);
      setIssuedContracts((prev) => prev.filter((c) => c.id !== record.id));
      if (editingContractId === record.id) {
        handleResetNewDraft();
      }
      showToast("success", `Contrato ${record.contract_code} eliminado.`);
    } catch (err: any) {
      showToast("error", err?.message || "No se pudo eliminar el contrato.");
    }
  };

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return issuedContracts.filter((c) => {
      const matchesStatus =
        historyStatusFilter === "all" || c.status === historyStatusFilter;
      const matchesQuery =
        !q ||
        c.contract_code.toLowerCase().includes(q) ||
        c.establishment_name.toLowerCase().includes(q) ||
        (c.folio || "").toLowerCase().includes(q) ||
        (c.rif || "").toLowerCase().includes(q) ||
        (c.created_by_email || "").toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [issuedContracts, historySearch, historyStatusFilter]);

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6 text-left">
      {/* Cabecera Ejecutiva */}
      <div className="bg-gradient-to-r from-[#0e011f] via-[#1a0533] to-[#0e011f] border border-[#00C8D4]/30 rounded-3xl p-6 sm:p-8 text-white shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-gradient-to-r from-[#FF0096] to-[#9B00CC] text-white">
                Módulo de Contratos · Vigencia 2026–2027
              </span>
              <span
                className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 border ${
                  canEditMaster
                    ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
                    : "bg-slate-800 border-slate-600 text-slate-300"
                }`}
              >
                {canEditMaster ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-slate-300" />
                )}
                <span>
                  {canEditMaster
                    ? `Edición Maestra Autorizada (${actorEmail})`
                    : "Modo Comercial Estándar (Cláusulas Protegidas)"}
                </span>
              </span>
            </div>

            <h1
              className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-3"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              <span className="w-10 h-10 rounded-2xl bg-[#00C8D4] flex items-center justify-center shrink-0 shadow-md">
                <FileSignature className="w-5 h-5 text-white" />
              </span>
              <span>Emisión, Plantillas y Trazabilidad de Contratos HDV</span>
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              Flujo guiado para el equipo comercial: selecciona plantilla, autocompleta por folio o
              establecimiento, genera PDF limpio, copia enlace privado y envía directo por{" "}
              <strong className="text-[#00C8D4]">Correo Comercial</strong>. Operado por{" "}
              <strong className="text-white">
                Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5)
              </strong>{" "}
              y <strong className="text-white">Hoteles de Venezuela LLC</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/contrato-alianzas"
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white flex items-center gap-1.5 transition-colors"
            >
              <Award className="w-4 h-4 text-[#FF0096]" />
              <span>Vista /contrato-alianzas</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-300" />
            </Link>
            <Link
              href="/contrato"
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white flex items-center gap-1.5 transition-colors"
            >
              <FileText className="w-4 h-4 text-[#00C8D4]" />
              <span>Vista /contrato</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-300" />
            </Link>
            <button
              type="button"
              onClick={loadAll}
              disabled={loadingData}
              className="px-3.5 py-2.5 rounded-xl bg-[#00C8D4] hover:opacity-95 text-[#0e011f] text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? "animate-spin" : ""}`} />
              <span>Actualizar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Notificación Toast */}
      {toast && (
        <div
          className={`p-4 rounded-2xl border text-xs font-bold flex items-center justify-between gap-3 ${
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : toast.type === "warning"
              ? "bg-amber-50 border-amber-200 text-amber-900"
              : "bg-red-50 border-red-200 text-red-900"
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Grid Principal: Izquierda (Constructor Guiado) / Derecha (Vista Previa y Cláusulas) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* COLUMNA IZQUIERDA: Selector de Plantilla + Autocompletado + Formulario */}
        <div className="xl:col-span-6 space-y-6">
          {/* Paso 1: Selector de Plantilla */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-[#9B00CC] flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4 text-white" />
                </span>
                <div>
                  <h2 className="text-sm font-black text-[#0f172a]">
                    1. Selecciona la Plantilla Oficial
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Origen: {templatesSource === "supabase" ? "Supabase (sincronizado)" : "Catálogo base 2026–2027"}
                  </p>
                </div>
              </div>

              {canEditMaster && (
                <button
                  type="button"
                  onClick={handleOpenMasterTemplateEditor}
                  className="px-3 py-1.5 rounded-xl bg-[#0e011f] hover:bg-[#1a0533] text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#00C8D4]" />
                  <span>Editar Plantilla Maestra</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {templates.map((tpl) => {
                const selected = tpl.slug === activeTemplate.slug;
                return (
                  <button
                    key={tpl.slug}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl.slug)}
                    className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                      selected
                        ? "border-[#00C8D4] bg-cyan-50/50 shadow-sm"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                          tpl.category === "alianza_top50"
                            ? "bg-[#FF0096] text-white"
                            : "bg-[#0e011f] text-white"
                        }`}
                      >
                        {tpl.category === "alianza_top50" ? "Top 50 · $0.00 Base" : "SaaS 2026–2027"}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-slate-400">
                        v{tpl.version}
                      </span>
                    </div>
                    <h3 className="text-xs sm:text-sm font-black text-[#0f172a] leading-snug">
                      {tpl.name}
                    </h3>
                    <p className="text-[11px] text-slate-600 mt-1 line-clamp-3 leading-relaxed">
                      {tpl.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Paso 2: Autocompletado y Datos del Establecimiento */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-[#00C8D4] flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4 text-white" />
                </span>
                <div>
                  <h2 className="text-sm font-black text-[#0f172a]">
                    2. Datos del Establecimiento (Autocompletado por Folio o Nombre)
                  </h2>
                  <p className="text-[11px] text-slate-500 font-mono flex flex-wrap items-center gap-2">
                    <span>
                      Código único: <strong className="text-[#0e011f]">{activeContractCode}</strong>{" "}
                      {editingContractId ? "(Editando existente)" : "(Nuevo)"}
                    </span>
                    {!editingContractId && (
                      <button
                        type="button"
                        onClick={() => setActiveContractCode(generateFreshUniqueCode())}
                        className="text-[10px] font-sans font-bold text-[#008f99] hover:underline cursor-pointer"
                        title="Generar un nuevo código correlativo único"
                      >
                        Regenerar código
                      </button>
                    )}
                  </p>
                </div>
              </div>

              {editingContractId && (
                <button
                  type="button"
                  onClick={handleResetNewDraft}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nuevo Borrador</span>
                </button>
              )}
            </div>

            {/* Buscador inteligente de Pre-Registros / Establecimientos */}
            <div ref={dropdownRef} className="relative">
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                Buscar Pre-Registro (ej. HDV-PR-2026-0021) o Establecimiento existente
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  name="hdv_contract_candidate_lookup"
                  autoComplete="off"
                  value={candidateSearch}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(e) => {
                    setCandidateSearch(e.target.value);
                    setDropdownOpen(true);
                  }}
                  placeholder="Escribe folio (HDV-PR-...), nombre del hotel, RIF o ciudad..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs font-semibold text-[#0f172a] outline-none focus:border-[#00C8D4] focus:bg-white"
                />
              </div>

              {dropdownOpen && (
                <div className="absolute z-30 mt-1.5 w-full max-h-64 overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-xl divide-y divide-slate-100">
                  {searchingRemote && filteredCandidates.length === 0 ? (
                    <div className="p-3 text-xs text-slate-500 text-center flex items-center justify-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00C8D4]" />
                      <span>Buscando en establecimientos y pre-registros...</span>
                    </div>
                  ) : filteredCandidates.length === 0 ? (
                    <div className="p-3 text-xs text-slate-500 text-center">
                      Sin coincidencias. Puedes llenar los campos manualmente abajo.
                    </div>
                  ) : (
                    filteredCandidates.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleApplyCandidate(item)}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-cyan-50/70 transition-colors cursor-pointer flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#0f172a] truncate">
                            {item.establishmentName}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {item.folio ? `${item.folio} · ` : ""}
                            {item.cityDestination || "Venezuela"}
                            {item.rif ? ` · RIF: ${item.rif}` : ""}
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase shrink-0 ${
                            item.source === "preregistro"
                              ? "bg-[#FF0096]/10 text-[#FF0096]"
                              : "bg-[#00C8D4]/15 text-[#0e011f]"
                          }`}
                        >
                          {item.source === "preregistro" ? "Pre-Registro" : "Directorio"}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Entidad Suscriptora / Responsable Principal (Deslinde societario expreso) */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <label className="space-y-1 block">
                <span className="font-black uppercase tracking-wider text-[10px] text-[#9B00CC] block">
                  Entidad Suscriptora / Responsable Principal *
                </span>
                <select
                  value={form.signingEntity || "webmasterpro_ve"}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      signingEntity: e.target.value as SigningEntityKey,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#0f172a] outline-none focus:border-[#00C8D4] cursor-pointer"
                >
                  <option value="webmasterpro_ve">
                    Webmasterpro Entertainment Corporation, C.A. (RIF: J-40505778-5 · Venezuela)
                  </option>
                  <option value="hdv_llc_us">
                    Hoteles de Venezuela LLC (Olathe, KS · EE. UU.)
                  </option>
                </select>
              </label>
              <p className="text-[11px] text-slate-500 leading-snug">
                Alcance directo:{" "}
                <strong className="text-slate-700">
                  {resolveSigningEntityProfile(form.signingEntity).operationalScope}
                </strong>
                . Ambas entidades operan como personas jurídicas independientes sin solidaridad pasiva automática.
              </p>
            </div>

            {/* Formulario estructurado */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1 sm:col-span-2">
                <span className="font-bold text-slate-700 block">
                  Razón Social / Nombre del Establecimiento *
                </span>
                <input
                  type="text"
                  name="hdv_contract_establishment_name"
                  autoComplete="off"
                  value={form.establishmentName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, establishmentName: e.target.value }))
                  }
                  placeholder="Ej. Hotel Jirahara Barquisimeto, C.A."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0f172a] outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-700 block">RIF / ID Fiscal</span>
                <input
                  type="text"
                  name="hdv_contract_rif"
                  autoComplete="off"
                  value={form.rif}
                  onChange={(e) => setForm((p) => ({ ...p, rif: e.target.value }))}
                  placeholder="Ej. J-30123456-7"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0f172a] font-mono outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-700 block">Folio de Pre-Registro</span>
                <input
                  type="text"
                  name="hdv_contract_folio"
                  autoComplete="off"
                  value={form.folio}
                  onChange={(e) => setForm((p) => ({ ...p, folio: e.target.value }))}
                  placeholder="HDV-PR-2026-0021"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0f172a] font-mono outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-700 block">Persona de Contacto</span>
                <input
                  type="text"
                  name="hdv_contract_contact_person"
                  autoComplete="off"
                  value={form.contactName}
                  onChange={(e) => setForm((p) => ({ ...p, contactName: e.target.value }))}
                  placeholder="Nombre y Apellido"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0f172a] outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-700 block">Cargo</span>
                <input
                  type="text"
                  value={form.contactRole}
                  onChange={(e) => setForm((p) => ({ ...p, contactRole: e.target.value }))}
                  placeholder="Propietario / Gerente General"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0f172a] outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-700 block">Correo del Destinatario</span>
                <input
                  type="email"
                  name="hdv_contract_recipient_email"
                  autoComplete="off"
                  value={form.contactEmail}
                  onChange={(e) => setForm((p) => ({ ...p, contactEmail: e.target.value }))}
                  placeholder="gerencia@hotel.com"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0f172a] outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-700 block">WhatsApp / Teléfono</span>
                <input
                  type="text"
                  value={form.contactWhatsapp}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, contactWhatsapp: e.target.value }))
                  }
                  placeholder="+58 414-..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0f172a] outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-700 block">Ciudad / Destino</span>
                <input
                  type="text"
                  value={form.cityDestination}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, cityDestination: e.target.value }))
                  }
                  placeholder="Ej. Barquisimeto, Lara"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0f172a] outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-700 block">Fecha del Contrato</span>
                <input
                  type="text"
                  value={form.issueDate}
                  onChange={(e) => setForm((p) => ({ ...p, issueDate: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0f172a] outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-bold text-slate-700 block">Plan o Cupo Asignado</span>
                <input
                  type="text"
                  value={form.planOrQuota}
                  onChange={(e) => setForm((p) => ({ ...p, planOrQuota: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0f172a] outline-none focus:border-[#00C8D4]"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-bold text-slate-700 block">Capacidad / Límite Acordado</span>
                <input
                  type="text"
                  value={form.capacityLimit}
                  onChange={(e) => setForm((p) => ({ ...p, capacityLimit: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0f172a] outline-none focus:border-[#00C8D4]"
                />
              </label>
            </div>

            {/* Verificación de Completitud Probatoria para PDF / Firmas */}
            {(() => {
              const checks = [
                { label: "Razón Social", ok: Boolean(cleanResidualInternalValue(form.establishmentName)) },
                { label: "RIF", ok: Boolean(cleanResidualInternalValue(form.rif)) },
                { label: "Representante", ok: Boolean(cleanResidualInternalValue(form.contactName)) },
                { label: "Cargo", ok: Boolean(cleanResidualInternalValue(form.contactRole)) },
                {
                  label: "Folio",
                  ok:
                    Boolean(cleanResidualInternalValue(form.folio)) ||
                    activeTemplate.category === "servicios_saas",
                },
              ];
              const missing = checks.filter((c) => !c.ok);
              return (
                <div
                  className={`rounded-2xl border px-3.5 py-2.5 text-[11px] flex flex-wrap items-center justify-between gap-2 ${
                    missing.length === 0
                      ? "bg-emerald-50/70 border-emerald-200 text-emerald-900"
                      : "bg-amber-50/70 border-amber-200 text-amber-900"
                  }`}
                >
                  <span className="font-bold">
                    {missing.length === 0
                      ? "Completitud probatoria lista para PDF y firmas"
                      : `Completa para firma óptima: ${missing.map((m) => m.label).join(", ")}`}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {checks.map((c) => (
                      <span
                        key={c.label}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          c.ok
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {c.ok ? "✓" : "•"} {c.label}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Acciones en 1 Clic */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleSaveContract("borrador")}
                disabled={savingContract}
                className="px-4 py-2.5 rounded-xl bg-[#0e011f] hover:bg-[#1a0533] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {savingContract ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#00C8D4]" />
                ) : (
                  <Save className="w-4 h-4 text-[#00C8D4]" />
                )}
                <span>{editingContractId ? "Guardar Cambios" : "Guardar Borrador"}</span>
              </button>

              <button
                type="button"
                onClick={handlePreviewPdf}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0f172a] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#9B00CC]" />
                <span>Vista Previa / Imprimir PDF</span>
              </button>

              <button
                type="button"
                onClick={handleCopyPrivateLink}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0f172a] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {copiedLink ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4 text-[#00C8D4]" />
                )}
                <span>{copiedLink ? "Enlace Copiado" : "Copiar Enlace Privado"}</span>
              </button>

              <button
                type="button"
                onClick={() => handleSendViaCommercialEmail()}
                disabled={savingContract}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-60"
              >
                <Send className="w-4 h-4 text-white" />
                <span>Enviar por Correo Comercial</span>
              </button>
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA: Vista Previa de Cláusulas (+ Edición Estricta por Correo Autorizado) */}
        <div className="xl:col-span-6 bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-[#FF0096] flex items-center justify-center shrink-0">
                <FileSignature className="w-4 h-4 text-white" />
              </span>
              <div>
                <h2 className="text-sm font-black text-[#0f172a]">
                  3. Vista Previa de Cláusulas ({activeTemplate.name})
                </h2>
                <p className="text-[11px] text-slate-500">
                  {clausesWereEdited
                    ? "Cláusulas personalizadas pendientes de guardar"
                    : `Basado en plantilla v${activeTemplate.version} · Vigencia ${activeTemplate.effective_period}`}
                </p>
              </div>
            </div>

            {canEditMaster ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingClausesMode((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    editingClausesMode
                      ? "bg-[#FF0096] text-white"
                      : "bg-slate-100 hover:bg-slate-200 text-[#0f172a]"
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{editingClausesMode ? "Ver Vista Previa" : "Editar Cláusulas"}</span>
                </button>

                {clausesWereEdited && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveClauses(activeTemplate.clauses_json.map((c) => ({ ...c })));
                      setClausesWereEdited(false);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    title="Restaurar cláusulas desde la plantilla maestra"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ) : (
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 text-[10px] font-bold flex items-center gap-1">
                <Lock className="w-3 h-3" /> Solo lectura legal
              </span>
            )}
          </div>

          {/* Encabezado Compacto del Documento en Vivo (sin etiquetas residuales) */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-black text-[#0f172a]">
                {cleanResidualInternalValue(form.establishmentName) || "Establecimiento Aliado"}
              </span>
              {cleanResidualInternalValue(form.folio) && (
                <span className="font-mono font-bold text-[#9B00CC]">
                  {cleanResidualInternalValue(form.folio).toUpperCase()}
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-600 leading-relaxed">
              Entidad Suscriptora:{" "}
              <strong>
                {SIGNING_ENTITY_PROFILES[form.signingEntity || "webmasterpro_ve"].legalName}
              </strong>
              {cleanResidualInternalValue(form.rif) ? (
                <>
                  {" "}· RIF: <strong className="font-mono">{cleanResidualInternalValue(form.rif)}</strong>
                </>
              ) : null}
              {cleanResidualInternalValue(form.contactName) ? (
                <>
                  {" "}· Representante: <strong>{cleanResidualInternalValue(form.contactName)}</strong>
                  {cleanResidualInternalValue(form.contactRole)
                    ? ` (${cleanResidualInternalValue(form.contactRole)})`
                    : ""}
                </>
              ) : null}
              {form.issueDate ? <> · {form.issueDate}</> : null}
            </div>
          </div>

          {/* Cláusulas en modo lectura o modo edición (strict admin only) */}
          <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
            {activeClauses.map((clause, idx) =>
              canEditMaster && editingClausesMode ? (
                <div
                  key={`${clause.number}-${idx}`}
                  className="p-3.5 rounded-2xl border border-[#00C8D4]/50 bg-cyan-50/30 space-y-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={clause.number}
                      onChange={(e) => handleUpdateClause(idx, "number", e.target.value)}
                      className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-black text-[#0e011f] text-[11px]"
                    />
                    <input
                      type="text"
                      value={clause.title}
                      onChange={(e) => handleUpdateClause(idx, "title", e.target.value)}
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-bold text-[#0f172a] text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveClause(idx)}
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                      title="Eliminar cláusula"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={clause.body}
                    onChange={(e) => handleUpdateClause(idx, "body", e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] text-slate-700 leading-relaxed outline-none focus:border-[#00C8D4]"
                  />
                </div>
              ) : (
                <div
                  key={`${clause.number}-${idx}`}
                  className="p-4 rounded-2xl border border-slate-200/80 bg-white space-y-1.5"
                >
                  <h3
                    className="text-xs sm:text-sm font-bold text-[#0f172a]"
                    style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                  >
                    {clause.number}: {clause.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                    {interpolateContractText(clause.body, form)}
                  </p>
                </div>
              )
            )}

            {canEditMaster && editingClausesMode && (
              <button
                type="button"
                onClick={handleAddClause}
                className="w-full py-2.5 rounded-xl border-2 border-dashed border-[#00C8D4] text-[#0e011f] text-xs font-bold hover:bg-cyan-50/60 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#00C8D4]" />
                <span>Agregar Cláusula Adicional a Este Contrato</span>
              </button>
            )}

            {/* Vista previa del Bloque de Firmas y Trazabilidad */}
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <span>Bloque de Firmas y Trazabilidad Probatoria</span>
                <span className="font-mono text-[#0e011f]">{activeContractCode}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
                <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-0.5">
                  <span className="text-[9px] font-black uppercase text-[#9B00CC] block">
                    Por La Entidad Suscriptora Principal
                  </span>
                  <p className="font-bold text-[#0f172a]">
                    {SIGNING_ENTITY_PROFILES[form.signingEntity || "webmasterpro_ve"].legalName}
                  </p>
                  <p className="font-mono text-[10px] text-slate-500">
                    {SIGNING_ENTITY_PROFILES[form.signingEntity || "webmasterpro_ve"].taxIdLabel}:{" "}
                    {SIGNING_ENTITY_PROFILES[form.signingEntity || "webmasterpro_ve"].taxIdValue}
                  </p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-0.5">
                  <span className="text-[9px] font-black uppercase text-[#008f99] block">
                    Por El Establecimiento
                  </span>
                  <p className="font-bold text-[#0f172a]">
                    {cleanResidualInternalValue(form.establishmentName) || "Por consignar por el Establecimiento"}
                  </p>
                  <p className="text-[10px] text-slate-600">
                    RIF / ID Fiscal:{" "}
                    <span className="font-mono font-semibold text-[#0f172a] whitespace-nowrap">
                      {cleanResidualInternalValue(form.rif) || "Por consignar al suscribir"}
                    </span>
                  </p>
                  <p className="text-[10px] text-slate-600">
                    Folio de Pre-Registro:{" "}
                    <span className="font-mono font-semibold text-[#0f172a] whitespace-nowrap">
                      {cleanResidualInternalValue(form.folio).toUpperCase() ||
                        (activeTemplate.category === "servicios_saas"
                          ? "Emisión directa SaaS"
                          : "Pendiente de asignación")}
                    </span>
                  </p>
                  <p className="text-[10px] text-slate-600">
                    Representante:{" "}
                    <strong>
                      {cleanResidualInternalValue(form.contactName) ||
                        "Titular / Representante Legal Autorizado"}
                    </strong>{" "}
                    ({cleanResidualInternalValue(form.contactRole) || "Representante Legal"})
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Historial de Contratos Emitidos */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#0e011f] flex items-center justify-center shrink-0">
              <History className="w-4 h-4 text-[#00C8D4]" />
            </span>
            <div>
              <h2 className="text-base font-black text-[#0f172a]">
                Historial de Contratos Emitidos ({filteredHistory.length})
              </h2>
              <p className="text-[11px] text-slate-500">
                Trazabilidad de versión, autor, última edición y estado ({contractsSource === "supabase" ? "Supabase" : "Respaldo local"}).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Buscar código, folio, hotel o autor..."
                className="bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs font-semibold text-[#0f172a] outline-none focus:border-[#00C8D4]"
              />
            </div>

            <select
              value={historyStatusFilter}
              onChange={(e) => setHistoryStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 outline-none focus:border-[#00C8D4] cursor-pointer"
            >
              <option value="all">Todos los estados</option>
              <option value="borrador">Borrador</option>
              <option value="enviado">Enviado</option>
              <option value="firmado">Firmado</option>
              <option value="aprobado">Aprobado</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-black text-slate-500 tracking-wider">
                <th className="p-3">Código / Versión</th>
                <th className="p-3">Establecimiento & Folio</th>
                <th className="p-3">Plantilla</th>
                <th className="p-3">Estado</th>
                <th className="p-3">Autor / Última Edición</th>
                <th className="p-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400 text-xs">
                    Aún no hay contratos emitidos con los filtros actuales. Completa el formulario
                    superior y guarda o envía tu primer contrato.
                  </td>
                </tr>
              ) : (
                filteredHistory.map((item) => {
                  const badge = STATUS_BADGE_MAP[item.status] || STATUS_BADGE_MAP.borrador;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-3 font-mono">
                        <span className="font-black text-[#0e011f] block">
                          {item.contract_code}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          v{item.version} · {item.issue_date}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className="font-bold text-[#0f172a] block">
                          {item.establishment_name}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {item.folio || "Sin folio"} {item.rif ? `· RIF: ${item.rif}` : ""}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className="font-semibold text-slate-800 block">
                          {item.template_name}
                        </span>
                        <span className="text-[10px] text-slate-400 truncate max-w-[200px] block">
                          {item.plan_or_quota}
                        </span>
                      </td>
                      <td className="p-3">
                        <select
                          value={item.status}
                          onChange={(e) =>
                            handleStatusChange(item.id, e.target.value as ContractStatus)
                          }
                          className={`text-[10px] font-black uppercase rounded-lg px-2 py-1 border outline-none cursor-pointer ${badge.className}`}
                        >
                          <option value="borrador">Borrador</option>
                          <option value="enviado">Enviado</option>
                          <option value="firmado">Firmado</option>
                          <option value="aprobado">Aprobado</option>
                        </select>
                      </td>
                      <td className="p-3">
                        <span className="text-[11px] font-semibold text-slate-700 block">
                          {item.created_by_email || "—"}
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          Editado: {formatDateTimeShort(item.last_edited_at)}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleLoadFromHistory(item)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                            title="Cargar en formulario"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              openPrintableContractPdf({
                                contractCode: item.contract_code,
                                templateName: item.template_name,
                                form: item.data_snapshot,
                                clauses: item.clauses_snapshot,
                                version: item.version,
                              })
                            }
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#9B00CC] cursor-pointer"
                            title="Vista previa / Imprimir PDF"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await navigator.clipboard.writeText(item.private_link);
                              showToast("success", `Enlace de ${item.contract_code} copiado.`);
                            }}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#00C8D4] cursor-pointer"
                            title="Copiar enlace privado"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSendViaCommercialEmail(item)}
                            className="p-1.5 rounded-lg bg-[#FF0096]/10 hover:bg-[#FF0096]/20 text-[#FF0096] cursor-pointer"
                            title="Enviar por Correo Comercial"
                          >
                            <Mail className="w-3.5 h-3.5" />
                          </button>
                          {canEditMaster && (
                            <button
                              type="button"
                              onClick={() => handleDeleteContract(item)}
                              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                              title="Eliminar contrato (solo correos autorizados)"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Edición de Plantilla Maestra (ESTRICTO: solo correos autorizados) */}
      {canEditMaster && masterTemplateModalOpen && masterDraft && (
        <div className="fixed inset-0 z-50 bg-[#0e011f]/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#9B00CC]">
                  Edición de Plantilla Maestra · Autorizado ({actorEmail})
                </span>
                <h3 className="text-lg font-black text-[#0f172a] mt-0.5">
                  {masterDraft.name} (v{masterDraft.version})
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Variables soportadas: {"{{RAZON_SOCIAL}}"}, {"{{RIF}}"}, {"{{CONTACTO}}"},{" "}
                  {"{{CARGO}}"}, {"{{CIUDAD}}"}, {"{{FOLIO}}"}, {"{{CORRELATIVO}}"},{" "}
                  {"{{PLAN_CUPO}}"}, {"{{CAPACIDAD_LIMITE}}"}, {"{{FECHA}}"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMasterTemplateModalOpen(false)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="space-y-1 block">
                <span className="font-bold text-slate-700">Nombre de la Plantilla</span>
                <input
                  type="text"
                  value={masterDraft.name}
                  onChange={(e) =>
                    setMasterDraft((prev) => (prev ? { ...prev, name: e.target.value } : prev))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0f172a]"
                />
              </label>

              <label className="space-y-1 block">
                <span className="font-bold text-slate-700">Resumen Descriptivo</span>
                <textarea
                  rows={2}
                  value={masterDraft.summary}
                  onChange={(e) =>
                    setMasterDraft((prev) =>
                      prev ? { ...prev, summary: e.target.value } : prev
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0f172a]"
                />
              </label>

              <div className="space-y-2.5 pt-2">
                <span className="font-black text-[#0e011f] uppercase tracking-wider text-[11px] block">
                  Cláusulas Maestras ({masterDraft.clauses_json.length})
                </span>
                {masterDraft.clauses_json.map((clause, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={clause.number}
                        onChange={(e) =>
                          setMasterDraft((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  clauses_json: prev.clauses_json.map((c, i) =>
                                    i === idx ? { ...c, number: e.target.value } : c
                                  ),
                                }
                              : prev
                          )
                        }
                        className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-black text-[11px]"
                      />
                      <input
                        type="text"
                        value={clause.title}
                        onChange={(e) =>
                          setMasterDraft((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  clauses_json: prev.clauses_json.map((c, i) =>
                                    i === idx ? { ...c, title: e.target.value } : c
                                  ),
                                }
                              : prev
                          )
                        }
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-bold text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setMasterDraft((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  clauses_json: prev.clauses_json.filter((_, i) => i !== idx),
                                }
                              : prev
                          )
                        }
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      value={clause.body}
                      onChange={(e) =>
                        setMasterDraft((prev) =>
                          prev
                            ? {
                                ...prev,
                                clauses_json: prev.clauses_json.map((c, i) =>
                                  i === idx ? { ...c, body: e.target.value } : c
                                ),
                              }
                            : prev
                        )
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] leading-relaxed"
                    />
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() =>
                    setMasterDraft((prev) =>
                      prev
                        ? {
                            ...prev,
                            clauses_json: [
                              ...prev.clauses_json,
                              {
                                number: `CLÁUSULA ${prev.clauses_json.length + 1}`,
                                title: "Nueva Cláusula Maestra",
                                body: "",
                              },
                            ],
                          }
                        : prev
                    )
                  }
                  className="w-full py-2 rounded-xl border border-dashed border-[#00C8D4] text-[#0e011f] text-xs font-bold hover:bg-cyan-50/50 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#00C8D4]" />
                  <span>Agregar Cláusula a la Plantilla Maestra</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setMasterTemplateModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveMasterTemplate}
                disabled={savingMaster}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#00C8D4] to-[#9B00CC] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {savingMaster ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>Guardar Nueva Versión Maestra</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
