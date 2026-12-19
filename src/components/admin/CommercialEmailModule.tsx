import React, { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Cloud,
  CloudOff,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  Link2,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { createClientUuid } from "@/lib/ownerPersistence";
import {
  CORPORATE_EMAIL_DIRECTORY,
  CORPORATE_EMAILS,
} from "@/config/corporateEmails";
import {
  adaptFreeformBodyForRole,
  buildCorporateEmailPreviewHtml,
  buildExecutiveSignatureHtml,
  buildExecutiveSignatureText,
  COMMERCIAL_EMAIL_TEMPLATES,
  type CommercialEmailTemplateContext,
  DEFAULT_COMMERCIAL_FROM_EMAIL,
  DEFAULT_RECIPIENT_ROLE,
  ensureFullPreRegistrationUrl,
  EXECUTIVE_SIGNATURE_ID,
  extractPreRegistrationUrlFromBody,
  insertPreRegistrationLinkIntoBody,
  isValidCommercialFolio,
  normalizeCommercialFolio,
  PRE_REGISTRATION_URL_REGEX,
  RECIPIENT_ROLE_OPTIONS,
  type RecipientRoleKey,
  resolveCommercialTemplateForRole,
} from "@/lib/commercialEmailTemplates";
import {
  buildPreloadedClientReviewUrl,
  getSalesReceipts,
  type MembershipModality,
  normalizeContactParam,
  syncSalesStateFromSupabase,
} from "@/lib/salesDepartmentStore";
import {
  checkResendEmailStatus,
  deleteCommercialEmailDraft,
  type EmailOutboundLog,
  fetchEmailOutboundLogs,
  isSentOrDeliveredStatus,
  normalizeEmailOutboundLog,
  type ResendEmailStatusResult,
  saveCommercialEmailDraft,
  sendCommercialEmail,
} from "@/lib/commercialEmailService";
import { consumeContractEmailHandoff } from "@/lib/contractsService";

type StatusFilter = "all" | "draft" | "sent" | "failed" | "queued";
const DEFAULT_BCC_BACKUP_EMAIL = "hotelesdevenezuela77@gmail.com";

function parseBccList(raw: string): string[] {
  return raw
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

interface PreRegistrationOption {
  folio: string;
  name: string;
  slug: string;
  destination: string;
  state: string;
  category: string;
  whatsapp: string;
  email: string;
  contactName: string;
  modality: MembershipModality;
  founderSlotNumber: number | null;
  url: string;
  correlativeSequence: number;
}

function formatDateTimeVE(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-VE", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function CommercialEmailModule() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const currentUserId = String(user?.id || "").trim() || null;

  // Estado del compositor
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [deletingDraftId, setDeletingDraftId] = useState<string | null>(null);
  const [draftSyncState, setDraftSyncState] = useState<
    "idle" | "saving" | "synced" | "local_unsynced"
  >("idle");
  const [draftSyncError, setDraftSyncError] = useState<string | null>(null);
  const [draftLastSavedAt, setDraftLastSavedAt] = useState<string | null>(null);
  const [toEmail, setToEmail] = useState("");
  const [fromEmail, setFromEmail] = useState("");
  const [includeBccBackup, setIncludeBccBackup] = useState(true);
  const [bccEmails, setBccEmails] = useState(DEFAULT_BCC_BACKUP_EMAIL);
  const [folio, setFolio] = useState("");
  const [folioWarning, setFolioWarning] = useState<string | null>(null);
  const [selectedTemplateKey, setSelectedTemplateKey] = useState("libre");
  const [recipientRole, setRecipientRole] = useState<RecipientRoleKey>(DEFAULT_RECIPIENT_ROLE);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [includeSignature, setIncludeSignature] = useState(true);
  const [signaturePreviewMode, setSignaturePreviewMode] = useState<"full" | "signature" | "text">("full");
  const [feedback, setFeedback] = useState<{
    type: "success" | "warning" | "error";
    title: string;
    detail: string;
    providerId?: string | null;
    fromUsed?: string | null;
    persisted?: boolean;
    recordId?: string | null;
    persistHint?: string | null;
    persistError?: string | null;
    missingEnv?: string[];
  } | null>(null);
  const [resendStatusLookup, setResendStatusLookup] = useState<ResendEmailStatusResult | null>(null);
  const [checkingResendId, setCheckingResendId] = useState<string | null>(null);
  const [copiedAliasEmail, setCopiedAliasEmail] = useState<string | null>(null);

  // Estado del selector / buscador de pre-registros existentes
  const [selectedPreReg, setSelectedPreReg] = useState<PreRegistrationOption | null>(null);
  const [preRegSearch, setPreRegSearch] = useState("");
  const [isPreRegDropdownOpen, setIsPreRegDropdownOpen] = useState(false);
  const [insertLinkFeedback, setInsertLinkFeedback] = useState<string | null>(null);
  const [copiedPreRegUrl, setCopiedPreRegUrl] = useState(false);
  const preRegDropdownRef = useRef<HTMLDivElement | null>(null);
  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const bodyCursorRef = useRef<{ start: number; end: number } | null>(null);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedSnapshotRef = useRef<string>("");
  const hasRestoredInitialDraftRef = useRef<boolean>(false);
  const hadContractHandoffRef = useRef<boolean>(false);

  const getActiveDraftStorageKey = () =>
    `hdv_commercial_active_draft_id_v1_${currentUserId || "admin"}`;

  const persistActiveDraftPointer = (draftId: string | null) => {
    if (typeof window === "undefined") return;
    try {
      const key = getActiveDraftStorageKey();
      if (draftId) {
        window.localStorage.setItem(key, draftId);
      } else {
        window.localStorage.removeItem(key);
      }
    } catch {
      // noop
    }
  };

  useEffect(() => {
    const handoff = consumeContractEmailHandoff();
    if (!handoff) return;
    hadContractHandoffRef.current = true;
    hasRestoredInitialDraftRef.current = true;
    setActiveDraftId(null);
    persistActiveDraftPointer(null);
    if (handoff.toEmail) setToEmail(handoff.toEmail);
    if (handoff.folio) {
      setFolio(handoff.folio);
      setFolioWarning(null);
    }
    setSelectedTemplateKey("libre");
    if (handoff.subject) setSubject(handoff.subject);
    if (handoff.body) setBody(handoff.body);
    setFeedback({
      type: "success",
      title: `Contrato ${handoff.contractCode} cargado en Correo Comercial`,
      detail: `Se prellenó el borrador para ${handoff.establishmentName} (${handoff.templateName}) con su enlace privado. Revisa el destinatario y pulsa "Enviar Correo" para enviarlo y registrarlo en el historial.`,
    });
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        preRegDropdownRef.current &&
        !preRegDropdownRef.current.contains(event.target as Node)
      ) {
        setIsPreRegDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const {
    data: preRegistrationOptions = [],
    isLoading: loadingPreRegs,
    isFetching: fetchingPreRegs,
    refetch: refetchPreRegs,
  } = useQuery<PreRegistrationOption[]>({
    queryKey: ["commercial-email-preregistrations"],
    queryFn: async () => {
      const synced = await syncSalesStateFromSupabase().catch(() => null);
      const receipts =
        synced && Array.isArray(synced.receipts) && synced.receipts.length > 0
          ? synced.receipts
          : getSalesReceipts();

      // Enriquecer con correos registrados en `establishments` si el recibo no lo trae
      const emailBySlug = new Map<string, string>();
      const emailById = new Map<string, string>();
      try {
        const { data: estRows } = await supabase
          .from("establishments")
          .select("id, slug, email")
          .not("email", "is", null)
          .limit(300);
        if (Array.isArray(estRows)) {
          for (const row of estRows as any[]) {
            const cleanEmail = String(row?.email || "").trim();
            if (!cleanEmail || !cleanEmail.includes("@")) continue;
            if (row.slug) emailBySlug.set(String(row.slug).toLowerCase().trim(), cleanEmail);
            if (row.id !== undefined && row.id !== null) emailById.set(String(row.id), cleanEmail);
          }
        }
      } catch {
        // Fallback silencioso si falla enriquecimiento
      }

      const byFolio = new Map<string, PreRegistrationOption>();
      for (const r of receipts || []) {
        const cleanFolio = normalizeCommercialFolio(r?.folio);
        if (!cleanFolio || byFolio.has(cleanFolio)) continue;

        const slug = String(r.establishmentSlug || "").trim();
        const rawContact = String(r.contactPersonName || r.registrantName || "").trim();
        const contactName = normalizeContactParam(rawContact, "Agente de Ventas HDV");
        const directEmail =
          String(r.officialEmail || "").trim() ||
          (slug ? emailBySlug.get(slug.toLowerCase()) || "" : "") ||
          (r.establishmentId ? emailById.get(String(r.establishmentId)) || "" : "");

        const url = buildPreloadedClientReviewUrl({
          folio: cleanFolio,
          establishmentSlug: slug || undefined,
        });

        byFolio.set(cleanFolio, {
          folio: cleanFolio,
          name: String(r.establishmentTitle || "Establecimiento").trim(),
          slug,
          destination: String(r.destinationName || r.city || r.state || "").trim(),
          state: String(r.state || "").trim(),
          category: String(r.categoryName || "Alojamiento").trim(),
          whatsapp: String(r.whatsappNumber || "").trim(),
          email: directEmail,
          contactName,
          modality: r.modality,
          founderSlotNumber: typeof r.founderSlotNumber === "number" ? r.founderSlotNumber : null,
          url,
          correlativeSequence: Number(r.correlativeSequence) || 0,
        });
      }

      return Array.from(byFolio.values()).sort((a, b) => {
        if (b.correlativeSequence !== a.correlativeSequence) {
          return b.correlativeSequence - a.correlativeSequence;
        }
        return b.folio.localeCompare(a.folio);
      });
    },
    staleTime: 60_000,
  });

  const filteredPreRegOptions = useMemo(() => {
    const q = preRegSearch
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
    if (!q) return preRegistrationOptions;
    return preRegistrationOptions.filter((opt) => {
      const hay = [opt.folio, opt.name, opt.destination, opt.state, opt.category, opt.email, opt.whatsapp]
        .join(" ")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [preRegistrationOptions, preRegSearch]);

  const buildTemplateContext = (
    overrideFolio?: string,
    overridePreReg?: PreRegistrationOption | null
  ): CommercialEmailTemplateContext => {
    const activePre = overridePreReg !== undefined ? overridePreReg : selectedPreReg;
    const rawFolio = overrideFolio !== undefined ? overrideFolio : folio;
    const safeFolio = isValidCommercialFolio(rawFolio)
      ? normalizeCommercialFolio(rawFolio)
      : activePre?.folio || "";
    return {
      folio: safeFolio,
      establishmentName: activePre?.name || "",
      destination: activePre?.destination || "",
      preRegistrationUrl: activePre?.url || "",
    };
  };

  const handleSelectPreRegistration = (opt: PreRegistrationOption) => {
    setSelectedPreReg(opt);
    setPreRegSearch(`${opt.folio} — ${opt.name}`);
    setIsPreRegDropdownOpen(false);
    setInsertLinkFeedback(null);

    // Completar automáticamente FOLIO DE REFERENCIA
    setFolio(opt.folio);
    setFolioWarning(null);

    // Autocompletar DESTINATARIO solo si está vacío y el registro tiene email
    if (!toEmail.trim() && opt.email) {
      setToEmail(opt.email);
    }

    // Si hay una plantilla de pre-registro / Prestigio 2026 activa, sincronizar sus variables limpiamente
    const tpl = COMMERCIAL_EMAIL_TEMPLATES.find((t) => t.key === selectedTemplateKey);
    const fullOptUrl = ensureFullPreRegistrationUrl(opt.url, opt.folio, opt.slug);
    if (
      tpl &&
      (tpl.key === "cliente_exclusivo_prestigio_2026" ||
        tpl.key === "validacion_ficha_preregistro")
    ) {
      const ctx = buildTemplateContext(opt.folio, { ...opt, url: fullOptUrl });
      const resolved = resolveCommercialTemplateForRole({
        template: tpl,
        role: recipientRole,
        folio: opt.folio,
        context: ctx,
        preserveInsertedUrl: fullOptUrl,
      });
      setSubject(resolved.subject);
      setBody(resolved.body);
    } else if (body.trim()) {
      // En otras plantillas o redacción libre: si ya había un enlace /pre-registro (genérico o previo),
      // actualizarlo sin borrar el texto redactado ni tocar DESTINATARIO.
      PRE_REGISTRATION_URL_REGEX.lastIndex = 0;
      if (PRE_REGISTRATION_URL_REGEX.test(body) || body.includes("{{ENLACE_PREREGISTRO}}")) {
        PRE_REGISTRATION_URL_REGEX.lastIndex = 0;
        const { nextBody } = insertPreRegistrationLinkIntoBody({
          currentBody: body,
          url: fullOptUrl,
          folio: opt.folio,
          establishmentName: opt.name,
          destination: opt.destination,
          recipientRole,
        });
        setBody(nextBody);
      }
    }
  };

  const handleClearSelectedPreReg = () => {
    setSelectedPreReg(null);
    setPreRegSearch("");
    setInsertLinkFeedback(null);
  };

  const handleInsertPreRegLinkIntoBody = () => {
    if (!selectedPreReg) return;

    const fullUrl = ensureFullPreRegistrationUrl(
      selectedPreReg.url,
      selectedPreReg.folio,
      selectedPreReg.slug
    );
    const cursor = bodyCursorRef.current;
    const { nextBody, mode } = insertPreRegistrationLinkIntoBody({
      currentBody: body,
      url: fullUrl,
      folio: selectedPreReg.folio,
      establishmentName: selectedPreReg.name,
      destination: selectedPreReg.destination,
      cursorStart: cursor?.start ?? null,
      cursorEnd: cursor?.end ?? null,
      recipientRole,
    });

    setBody(nextBody);

    // Actualizar el folio de referencia si había quedado distinto o vacío
    if (folio !== selectedPreReg.folio) {
      setFolio(selectedPreReg.folio);
      setFolioWarning(null);
    }

    // Sincronizar asunto si está vacío o si tenía un folio/marcador previo
    if (!subject.trim()) {
      setSubject(
        `Validación de ficha oficial — ${selectedPreReg.name} (${selectedPreReg.folio})`
      );
    } else if (
      subject.includes("{{FOLIO}}") ||
      subject.includes("{{ESTABLECIMIENTO}}") ||
      /\bHDV-PR-\d{4}-\d{3,6}\b/i.test(subject)
    ) {
      let nextSubject = subject
        .replace(/\{\{FOLIO\}\}/g, selectedPreReg.folio)
        .replace(/\{\{ESTABLECIMIENTO\}\}/g, selectedPreReg.name)
        .replace(/\bHDV-PR-\d{4}-\d{3,6}\b/gi, selectedPreReg.folio);
      setSubject(nextSubject);
    }

    const modeMsg =
      mode === "replaced_marker"
        ? `Marcador actualizado con el enlace real de ${selectedPreReg.name} (${selectedPreReg.folio}).`
        : mode === "replaced_url"
          ? `Enlace previo de /pre-registro reemplazado por el de ${selectedPreReg.name} (${selectedPreReg.folio}).`
          : mode === "inserted_cursor"
            ? `Enlace de ${selectedPreReg.name} insertado en la posición del cursor sin alterar tu texto.`
            : `Enlace de ${selectedPreReg.name} insertado en el bloque de validación sin borrar tu mensaje.`;

    setInsertLinkFeedback(modeMsg);
    setTimeout(() => {
      setInsertLinkFeedback((curr) => (curr === modeMsg ? null : curr));
    }, 5000);
  };

  const handleCopyPreRegUrl = async () => {
    if (!selectedPreReg?.url) return;
    try {
      await navigator.clipboard.writeText(selectedPreReg.url);
      setCopiedPreRegUrl(true);
      setTimeout(() => setCopiedPreRegUrl(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleCopyAlias = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedAliasEmail(email);
      setTimeout(() => setCopiedAliasEmail((curr) => (curr === email ? null : curr)), 1800);
    } catch {
      // Fallback silencioso si el navegador bloquea portapapeles
    }
  };

  // Estado del historial y filtros
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selectedLog, setSelectedLog] = useState<EmailOutboundLog | null>(null);

  const signatureHtml = useMemo(() => buildExecutiveSignatureHtml({ includeLegalFooter: true }), []);
  const signatureText = useMemo(() => buildExecutiveSignatureText(), []);
  const fullEmailPreviewHtml = useMemo(
    () =>
      buildCorporateEmailPreviewHtml({
        bodyText: body,
        includeSignature,
        folio,
      }),
    [body, includeSignature, folio]
  );

  const activePreRegTestUrl = useMemo(() => {
    const bodyUrl = extractPreRegistrationUrlFromBody(body);
    if (bodyUrl) {
      return ensureFullPreRegistrationUrl(
        bodyUrl,
        folio || selectedPreReg?.folio || null,
        selectedPreReg?.slug || null
      );
    }
    if (selectedPreReg?.url) {
      return ensureFullPreRegistrationUrl(
        selectedPreReg.url,
        selectedPreReg.folio,
        selectedPreReg.slug
      );
    }
    return null;
  }, [body, folio, selectedPreReg]);

  const {
    data: logs = [],
    isLoading: loadingLogs,
    isError: isLogsError,
    error: logsError,
    refetch: refetchLogs,
    isFetching: fetchingLogs,
  } = useQuery<EmailOutboundLog[], Error>({
    queryKey: ["email-outbound-logs"],
    queryFn: () => fetchEmailOutboundLogs(150),
    staleTime: 0,
    refetchOnMount: "always",
    retry: 1,
  });

  const handleTemplateChange = (nextKey: string) => {
    setSelectedTemplateKey(nextKey);
    const tpl = COMMERCIAL_EMAIL_TEMPLATES.find((t) => t.key === nextKey);
    if (!tpl) return;
    if (tpl.key === "libre") {
      return;
    }
    const safeFolio = isValidCommercialFolio(folio)
      ? normalizeCommercialFolio(folio)
      : selectedPreReg?.folio || "";
    const ctx = buildTemplateContext(safeFolio, selectedPreReg);
    const existingInsertedUrl = extractPreRegistrationUrlFromBody(body);
    const resolved = resolveCommercialTemplateForRole({
      template: tpl,
      role: recipientRole,
      folio: safeFolio,
      context: ctx,
      preserveInsertedUrl: existingInsertedUrl || selectedPreReg?.url || null,
    });
    setSubject(resolved.subject);
    setBody(resolved.body);
  };

  const handleRecipientRoleChange = (nextRole: RecipientRoleKey) => {
    if (nextRole === recipientRole) return;
    setRecipientRole(nextRole);

    const safeFolio = isValidCommercialFolio(folio)
      ? normalizeCommercialFolio(folio)
      : selectedPreReg?.folio || "";
    const ctx = buildTemplateContext(safeFolio, selectedPreReg);
    const existingInsertedUrl = extractPreRegistrationUrlFromBody(body);

    const tpl = COMMERCIAL_EMAIL_TEMPLATES.find((t) => t.key === selectedTemplateKey);
    if (!tpl || tpl.key === "libre") {
      const nextFreeformBody = adaptFreeformBodyForRole({
        currentBody: body,
        role: nextRole,
        context: {
          ...ctx,
          preRegistrationUrl: existingInsertedUrl || ctx.preRegistrationUrl,
        },
      });
      setBody(nextFreeformBody);
      return;
    }

    const resolved = resolveCommercialTemplateForRole({
      template: tpl,
      role: nextRole,
      folio: safeFolio,
      context: ctx,
      preserveInsertedUrl: existingInsertedUrl || null,
    });
    setSubject(resolved.subject);
    setBody(resolved.body);
  };

  const handleFolioChange = (rawValue: string) => {
    if (rawValue.includes("@")) {
      setFolioWarning(
        "No ingreses correos electrónicos en Folio: solo acepta códigos tipo HDV-PR-2026-0006 o puede quedar vacío."
      );
      return;
    }

    const sanitized = rawValue.replace(/[^a-zA-Z0-9-]/g, "").toUpperCase().slice(0, 40);
    setFolio(sanitized);

    if (!sanitized) {
      setFolioWarning(null);
    } else if (!isValidCommercialFolio(sanitized)) {
      setFolioWarning("Formato esperado: HDV-PR-2026-0006 (o déjalo vacío si no aplica).");
    } else {
      setFolioWarning(null);
    }

    const matchedByFolio =
      sanitized && isValidCommercialFolio(sanitized)
        ? preRegistrationOptions.find((p) => p.folio === sanitized) || null
        : null;
    if (matchedByFolio && matchedByFolio.folio !== selectedPreReg?.folio) {
      setSelectedPreReg(matchedByFolio);
      setPreRegSearch(`${matchedByFolio.folio} — ${matchedByFolio.name}`);
    }

    const tpl = COMMERCIAL_EMAIL_TEMPLATES.find((t) => t.key === selectedTemplateKey);
    if (
      tpl &&
      (tpl.key === "validacion_ficha_preregistro" ||
        tpl.key === "cliente_exclusivo_prestigio_2026")
    ) {
      const safeFolio = isValidCommercialFolio(sanitized) ? sanitized : "";
      const activePre = matchedByFolio || (selectedPreReg?.folio === safeFolio ? selectedPreReg : null);
      const ctx = buildTemplateContext(safeFolio, activePre);
      const existingInsertedUrl = extractPreRegistrationUrlFromBody(body);
      const resolved = resolveCommercialTemplateForRole({
        template: tpl,
        role: recipientRole,
        folio: safeFolio,
        context: ctx,
        preserveInsertedUrl: activePre?.url || existingInsertedUrl || null,
      });
      setSubject(resolved.subject);
      setBody(resolved.body);
    }
  };

  const handleFolioPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text") || "";
    if (pasted.includes("@")) {
      e.preventDefault();
      setFolioWarning(
        "Se bloqueó el pegado de un correo en Folio. Usa el campo Destinatario para correos y deja Folio solo para códigos HDV-..."
      );
    }
  };

  const handleCheckResendStatus = async (providerId: string) => {
    setCheckingResendId(providerId);
    setResendStatusLookup(null);
    try {
      const statusData = await checkResendEmailStatus(providerId);
      setResendStatusLookup(statusData);
    } catch (err: any) {
      setResendStatusLookup({
        ok: false,
        provider_id: providerId,
        error: err?.message || "No se pudo consultar el estado en Resend.",
      });
    } finally {
      setCheckingResendId(null);
    }
  };

  const buildCurrentDraftSnapshot = () =>
    JSON.stringify({
      toEmail: toEmail.trim(),
      fromEmail: fromEmail.trim(),
      includeBccBackup,
      bccEmails: bccEmails.trim(),
      folio: folio.trim(),
      selectedTemplateKey,
      recipientRole,
      subject: subject.trim(),
      body,
      includeSignature,
    });

  const buildCurrentDraftPayload = (draftIdOverride?: string | null) => {
    const activeTemplate = COMMERCIAL_EMAIL_TEMPLATES.find((t) => t.key === selectedTemplateKey);
    const activeRole = RECIPIENT_ROLE_OPTIONS.find((r) => r.key === recipientRole);
    const validFolio = isValidCommercialFolio(folio) ? normalizeCommercialFolio(folio) : null;
    const baseTemplateName = activeTemplate?.name || "Redacción libre";
    const parsedBcc = includeBccBackup ? parseBccList(bccEmails) : [];
    const derivedSlug =
      selectedPreReg?.slug ||
      (() => {
        const urlInBody = extractPreRegistrationUrlFromBody(body);
        if (!urlInBody) return null;
        try {
          return new URL(urlInBody).searchParams.get("slug");
        } catch {
          return null;
        }
      })();

    return {
      draft_id: draftIdOverride !== undefined ? draftIdOverride : activeDraftId,
      user_id: currentUserId,
      to_email: toEmail,
      from_email: fromEmail.trim() || DEFAULT_COMMERCIAL_FROM_EMAIL,
      bcc: parsedBcc,
      bcc_backup_enabled: includeBccBackup,
      subject,
      body,
      body_html: fullEmailPreviewHtml,
      folio: validFolio,
      slug: derivedSlug,
      include_signature: includeSignature,
      template_key: selectedTemplateKey,
      template_name: activeRole ? `${baseTemplateName} · ${activeRole.shortLabel}` : baseTemplateName,
      recipient_role: recipientRole,
    };
  };

  const upsertDraftInQueryCache = (draft: EmailOutboundLog) => {
    qc.setQueryData<EmailOutboundLog[]>(["email-outbound-logs"], (prev = []) => [
      draft,
      ...prev.filter((item) => item.id !== draft.id),
    ]);
  };

  const saveDraftMutation = useMutation({
    mutationFn: async () => {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }
      setDraftSyncState("saving");
      const draftId = activeDraftId || createClientUuid();
      if (!activeDraftId) {
        setActiveDraftId(draftId);
        persistActiveDraftPointer(draftId);
      }
      return saveCommercialEmailDraft(buildCurrentDraftPayload(draftId));
    },
    onSuccess: async (res) => {
      setActiveDraftId(res.draft.id);
      persistActiveDraftPointer(res.draft.id);
      lastSavedSnapshotRef.current = buildCurrentDraftSnapshot();
      setDraftSyncState(res.persistedToSupabase ? "synced" : "local_unsynced");
      setDraftSyncError(res.persistedToSupabase ? null : res.error || "Error de red/BD");
      setDraftLastSavedAt(res.draft.updated_at);
      upsertDraftInQueryCache(res.draft);
      setFeedback({
        type: res.persistedToSupabase ? "success" : "warning",
        title: res.persistedToSupabase
          ? "Borrador guardado en Supabase (email_outbound_drafts)"
          : "Guardado local / Sin sincronizar",
        detail: res.persistedToSupabase
          ? `Se guardó el borrador "${res.draft.subject}"${
              res.draft.recipient_email ? ` para ${res.draft.recipient_email}` : ""
            }. Puedes retomarlo en cualquier sesión desde Borradores.`
          : `Falló la red o la base de datos (${res.error || "tabla email_outbound_drafts pendiente"}). Se guardó una copia segura en este navegador; cuando vuelva la conexión se sincronizará automáticamente.`,
      });
    },
    onError: (err: Error) => {
      setDraftSyncState("local_unsynced");
      setDraftSyncError(err.message || "Error al guardar el borrador");
      setFeedback({
        type: "error",
        title: "No se pudo guardar el borrador",
        detail: err.message || "Ocurrió un error al guardar el borrador.",
      });
    },
  });

  const handleSaveDraftClick = () => {
    setFeedback(null);
    if (!toEmail.trim() && !subject.trim() && !body.trim()) {
      setFeedback({
        type: "error",
        title: "Borrador vacío",
        detail: "Escribe al menos el destinatario, el asunto o el cuerpo antes de guardar un borrador.",
      });
      return;
    }
    saveDraftMutation.mutate();
  };

  const applyDraftToComposer = (draft: EmailOutboundLog, showFeedbackBanner: boolean) => {
    const meta = draft.metadata || draft.payload || {};
    const nextTo = draft.recipient_email || draft.to_email || "";
    const sender = draft.sender_email || draft.from_email || "";
    const nextFrom = sender && sender !== DEFAULT_COMMERCIAL_FROM_EMAIL ? sender : "";
    const nextFolio = draft.folio || "";
    const nextSubject = draft.subject === "(Borrador sin asunto)" ? "" : draft.subject || "";
    const nextBody = draft.body_text || meta.body || "";
    const nextTemplateKey = meta.template_key || "libre";
    const nextRole: RecipientRoleKey =
      meta.recipient_role === "recepcion_general" || meta.recipient_role === "ventas_gerencia"
        ? meta.recipient_role
        : recipientRole;
    const nextIncludeSig =
      typeof meta.signature_included === "boolean" ? meta.signature_included : includeSignature;
    const nextIncludeBcc =
      typeof meta.bcc_backup_enabled === "boolean" ? meta.bcc_backup_enabled : includeBccBackup;
    const nextBccStr =
      Array.isArray(meta.bcc) && meta.bcc.length > 0 ? meta.bcc.join(", ") : bccEmails;

    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }

    lastSavedSnapshotRef.current = JSON.stringify({
      toEmail: nextTo.trim(),
      fromEmail: nextFrom.trim(),
      includeBccBackup: nextIncludeBcc,
      bccEmails: nextBccStr.trim(),
      folio: nextFolio.trim(),
      selectedTemplateKey: nextTemplateKey,
      recipientRole: nextRole,
      subject: nextSubject.trim(),
      body: nextBody,
      includeSignature: nextIncludeSig,
    });

    setActiveDraftId(draft.id);
    persistActiveDraftPointer(draft.id);
    setToEmail(nextTo);
    setFromEmail(nextFrom);
    setFolio(nextFolio);
    setFolioWarning(null);
    setSubject(nextSubject);
    setBody(nextBody);
    setSelectedTemplateKey(nextTemplateKey);
    setRecipientRole(nextRole);
    setIncludeSignature(nextIncludeSig);
    setIncludeBccBackup(nextIncludeBcc);
    setBccEmails(nextBccStr);
    setDraftSyncState(draft.local_only ? "local_unsynced" : "synced");
    setDraftSyncError(draft.local_only ? "Pendiente de sincronización con Supabase" : null);
    setDraftLastSavedAt(draft.updated_at || draft.created_at);
    setSelectedLog(null);

    if (showFeedbackBanner) {
      setFeedback({
        type: draft.local_only ? "warning" : "success",
        title: draft.local_only
          ? "Borrador local cargado (Sin sincronizar)"
          : "Borrador cargado en el compositor",
        detail: `Editando borrador "${draft.subject}". Los cambios se autoguardan automáticamente hasta que pulses "Enviar Correo".`,
      });
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  };

  const handleLoadDraft = (draft: EmailOutboundLog) => {
    applyDraftToComposer(draft, true);
  };

  const handleDeleteDraft = async (draft: EmailOutboundLog) => {
    if (draft.status !== "draft") return;
    const confirmed = window.confirm(
      `¿Eliminar el borrador "${draft.subject}"${
        draft.recipient_email ? ` (${draft.recipient_email})` : ""
      }? Esta acción no afecta ningún correo ya enviado.`
    );
    if (!confirmed) return;

    setDeletingDraftId(draft.id);
    try {
      await deleteCommercialEmailDraft(draft.id);
      if (activeDraftId === draft.id) {
        if (autosaveTimerRef.current) {
          clearTimeout(autosaveTimerRef.current);
          autosaveTimerRef.current = null;
        }
        setActiveDraftId(null);
        persistActiveDraftPointer(null);
        setDraftSyncState("idle");
        setDraftSyncError(null);
        setDraftLastSavedAt(null);
        lastSavedSnapshotRef.current = buildCurrentDraftSnapshot();
      }
      if (selectedLog?.id === draft.id) {
        setSelectedLog(null);
      }
      await qc.invalidateQueries({ queryKey: ["email-outbound-logs"] });
      void qc.refetchQueries({ queryKey: ["email-outbound-logs"] });
      setFeedback({
        type: "success",
        title: "Borrador eliminado",
        detail: `Se descartó el borrador "${draft.subject}".`,
      });
    } finally {
      setDeletingDraftId(null);
    }
  };

  // Rehidratar automáticamente el último borrador activo al volver entre sesiones si el compositor está vacío
  useEffect(() => {
    if (loadingLogs || hasRestoredInitialDraftRef.current || hadContractHandoffRef.current) return;
    hasRestoredInitialDraftRef.current = true;
    if (toEmail.trim() || subject.trim() || body.trim()) return;
    if (typeof window === "undefined") return;
    try {
      const savedDraftId = window.localStorage.getItem(getActiveDraftStorageKey());
      if (!savedDraftId) return;
      const match = logs.find((item) => item.status === "draft" && item.id === savedDraftId);
      if (match) {
        applyDraftToComposer(match, false);
      } else {
        persistActiveDraftPointer(null);
      }
    } catch {
      // noop
    }
  }, [loadingLogs, logs]);

  const sendMutation = useMutation({
    mutationFn: async () => {
      // Cancelar timer pendiente y asegurar el borrador antes de enviar para que nunca se pierda si falla el envío
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }
      const currentSnapshot = buildCurrentDraftSnapshot();
      if (
        (toEmail.trim() || subject.trim() || body.trim()) &&
        currentSnapshot !== lastSavedSnapshotRef.current
      ) {
        const draftIdToPreserve = activeDraftId || createClientUuid();
        if (!activeDraftId) {
          setActiveDraftId(draftIdToPreserve);
          persistActiveDraftPointer(draftIdToPreserve);
        }
        const preSave = await saveCommercialEmailDraft(
          buildCurrentDraftPayload(draftIdToPreserve)
        ).catch(() => null);
        if (preSave) {
          lastSavedSnapshotRef.current = currentSnapshot;
          setDraftSyncState(preSave.persistedToSupabase ? "synced" : "local_unsynced");
          setDraftSyncError(preSave.persistedToSupabase ? null : preSave.error || null);
          setDraftLastSavedAt(preSave.draft.updated_at);
          upsertDraftInQueryCache(preSave.draft);
        }
      }

      const activeTemplate = COMMERCIAL_EMAIL_TEMPLATES.find((t) => t.key === selectedTemplateKey);
      const activeRole = RECIPIENT_ROLE_OPTIONS.find((r) => r.key === recipientRole);
      const validFolio = isValidCommercialFolio(folio) ? normalizeCommercialFolio(folio) : null;
      const baseTemplateName = activeTemplate?.name || "Redacción libre";
      const parsedBcc = includeBccBackup
        ? parseBccList(bccEmails).filter(
            (addr) => addr.toLowerCase() !== toEmail.trim().toLowerCase()
          )
        : [];
      return sendCommercialEmail({
        to_email: toEmail,
        from_email: fromEmail.trim() || undefined,
        bcc: parsedBcc,
        subject,
        body,
        folio: validFolio,
        include_signature: includeSignature,
        template_key: selectedTemplateKey,
        template_name: activeRole ? `${baseTemplateName} · ${activeRole.shortLabel}` : baseTemplateName,
        recipient_role: recipientRole,
      });
    },
    onSuccess: async (res) => {
      setResendStatusLookup(null);
      const providerId = res.provider_message_id || res.record?.provider_message_id || res.record?.payload?.provider_message_id || null;
      const fromUsed = res.from_email || res.sender_alias || res.record?.sender_email || res.record?.from_email || null;
      const persistedOk = res.persisted === true;
      const recordId = res.id || res.record?.id || null;
      const missingEnv = Array.isArray(res.missing_env) ? res.missing_env : [];
      const bccUsed = Array.isArray(res.bcc) ? res.bcc : [];
      const bccSummary = bccUsed.length > 0 ? ` · Copia oculta (BCC): ${bccUsed.join(", ")}` : "";

      // Si se persistió en PostgreSQL, inyectar de inmediato en caché para evitar parpadeo y luego refrescar desde BD
      if (persistedOk && res.record) {
        const normalizedRecord = normalizeEmailOutboundLog(res.record);
        qc.setQueryData<EmailOutboundLog[]>(["email-outbound-logs"], (prev = []) => [
          normalizedRecord,
          ...prev.filter((item) => item.id !== normalizedRecord.id),
        ]);
      }

      if (res.ok && isSentOrDeliveredStatus(res.status)) {
        // Solo cuando el envío fue exitoso eliminamos el borrador (nunca si falló)
        if (activeDraftId) {
          await deleteCommercialEmailDraft(activeDraftId).catch(() => {});
          setActiveDraftId(null);
          persistActiveDraftPointer(null);
        }
        setDraftSyncState("idle");
        setDraftSyncError(null);
        setDraftLastSavedAt(null);
        lastSavedSnapshotRef.current = "";
        await qc.invalidateQueries({ queryKey: ["email-outbound-logs"] });
        await qc.refetchQueries({ queryKey: ["email-outbound-logs"] });
        setFeedback({
          type: persistedOk ? "success" : "warning",
          title: persistedOk
            ? "Correo enviado y registrado en email_outbound_logs"
            : "Advertencia: Correo aceptado por Resend, pero NO se pudo guardar en email_outbound_logs",
          detail: persistedOk
            ? `Aceptado por Resend para ${toEmail.trim()} desde ${fromUsed || "DEFAULT_FROM_EMAIL"}${bccSummary}${
                providerId ? ` (ID proveedor: ${providerId})` : ""
              }. Si no aparece en Recibidos, revisa Spam / Promociones o consulta el estado real en Resend.`
            : `El proveedor aceptó el envío para ${toEmail.trim()} desde ${fromUsed || "DEFAULT_FROM_EMAIL"}${bccSummary}${
                providerId ? ` (ID proveedor: ${providerId})` : ""
              }, pero NO quedó guardado en Supabase (public.email_outbound_logs).`,
          providerId,
          fromUsed,
          persisted: persistedOk,
          recordId,
          persistHint: persistedOk ? null : res.persist_hint || null,
          persistError: persistedOk ? null : res.persist_error || "No se pudo insertar en public.email_outbound_logs.",
          missingEnv,
        });
        setToEmail("");
        setFolio("");
        setFolioWarning(null);
        setSubject("");
        setBody("");
        setSelectedTemplateKey("libre");
        setSelectedPreReg(null);
        setPreRegSearch("");
        setInsertLinkFeedback(null);
        bodyCursorRef.current = null;
      } else {
        // Envío fallido: mantener el borrador y los campos del compositor 100% intactos
        await qc.invalidateQueries({ queryKey: ["email-outbound-logs"] });
        await qc.refetchQueries({ queryKey: ["email-outbound-logs"] });
        setFeedback({
          type: "error",
          title: persistedOk
            ? "No se pudo enviar el correo (borrador conservado intacto)"
            : "No se pudo enviar ni registrar en email_outbound_logs (borrador conservado)",
          detail: `${
            res.error ||
            "El envío falló. Verifica EMAIL_API_KEY y DEFAULT_FROM_EMAIL en Cloudflare Pages."
          } Tu borrador permanece guardado sin perder cambios.`,
          providerId,
          fromUsed,
          persisted: persistedOk,
          recordId,
          persistHint: persistedOk ? null : res.persist_hint || null,
          persistError: persistedOk ? null : res.persist_error || "Tampoco se pudo guardar el intento en public.email_outbound_logs.",
          missingEnv,
        });
      }
    },
    onError: (err: Error) => {
      // Error de red/endpoint: conservar el borrador intacto para reintentar
      setFeedback({
        type: "error",
        title: "Error al enviar el correo (borrador conservado intacto)",
        detail: `${
          err.message || "Ocurrió un error inesperado al contactar el endpoint de envío."
        } Tus cambios siguen guardados en el borrador.`,
      });
    },
  });

  // Autoguardado con debounce (1200ms) haciendo UPSERT por (draft_id + user_id)
  useEffect(() => {
    const hasContent = Boolean(toEmail.trim() || subject.trim() || body.trim());
    if (!hasContent || sendMutation.isPending) {
      return;
    }

    const snapshot = buildCurrentDraftSnapshot();
    if (snapshot === lastSavedSnapshotRef.current) {
      return;
    }

    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
    }

    autosaveTimerRef.current = setTimeout(() => {
      autosaveTimerRef.current = null;
      const draftId = activeDraftId || createClientUuid();
      if (!activeDraftId) {
        setActiveDraftId(draftId);
        persistActiveDraftPointer(draftId);
      }
      setDraftSyncState("saving");
      void (async () => {
        try {
          const res = await saveCommercialEmailDraft(buildCurrentDraftPayload(draftId));
          lastSavedSnapshotRef.current = snapshot;
          setActiveDraftId(res.draft.id);
          persistActiveDraftPointer(res.draft.id);
          setDraftSyncState(res.persistedToSupabase ? "synced" : "local_unsynced");
          setDraftSyncError(res.persistedToSupabase ? null : res.error || "Sin conexión con BD");
          setDraftLastSavedAt(res.draft.updated_at);
          upsertDraftInQueryCache(res.draft);
        } catch (err: any) {
          setDraftSyncState("local_unsynced");
          setDraftSyncError(String(err?.message || "Error de red al autoguardar"));
        }
      })();
    }, 1200);

    return () => {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
      }
    };
  }, [
    toEmail,
    fromEmail,
    includeBccBackup,
    bccEmails,
    folio,
    selectedTemplateKey,
    recipientRole,
    subject,
    body,
    includeSignature,
    activeDraftId,
    currentUserId,
    sendMutation.isPending,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(toEmail.trim())) {
      setFeedback({
        type: "error",
        title: "Destinatario inválido",
        detail: "Ingresa una dirección de correo electrónico válida (ej. Ventas@hotelcayena.com).",
      });
      return;
    }
    if (includeBccBackup) {
      const bccTokens = parseBccList(bccEmails);
      const badBcc = bccTokens.filter((addr) => !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(addr));
      if (badBcc.length > 0) {
        setFeedback({
          type: "error",
          title: "Copia oculta (BCC) inválida",
          detail: `Revisa el formato de correo en BCC (separa múltiples direcciones con coma): ${badBcc.join(", ")}`,
        });
        return;
      }
    }
    if (folio.trim() && !isValidCommercialFolio(folio)) {
      setFolioWarning("Formato esperado: HDV-PR-2026-0006 (o déjalo vacío si no aplica).");
      setFeedback({
        type: "error",
        title: "Folio de referencia inválido",
        detail:
          "El campo Folio solo acepta códigos tipo HDV-PR-2026-0006 (sin correos electrónicos). Corrígelo o déjalo vacío si no aplica.",
      });
      return;
    }
    if (!subject.trim()) {
      setFeedback({
        type: "error",
        title: "Asunto obligatorio",
        detail: "Escribe el asunto del correo antes de enviarlo.",
      });
      return;
    }
    if (!body.trim()) {
      setFeedback({
        type: "error",
        title: "Mensaje vacío",
        detail: "Escribe el cuerpo del correo o selecciona una plantilla comercial.",
      });
      return;
    }

    sendMutation.mutate();
  };

  const stats = useMemo(() => {
    const total = logs.length;
    const drafts = logs.filter((l) => l.status === "draft").length;
    const sent = logs.filter((l) => isSentOrDeliveredStatus(l.status)).length;
    const failed = logs.filter((l) => l.status === "failed").length;
    const queued = logs.filter((l) => l.status === "queued").length;
    return { total, drafts, sent, failed, queued };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((log) => {
      if (statusFilter !== "all") {
        if (statusFilter === "sent") {
          if (!isSentOrDeliveredStatus(log.status)) return false;
        } else if (log.status !== statusFilter) {
          return false;
        }
      }
      if (!q) return true;
      const haystack = [
        log.recipient_email || log.to_email,
        log.sender_email || log.from_email,
        log.subject,
        log.folio || "",
        log.template_name || log.payload?.template_name || "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [logs, searchQuery, statusFilter]);

  return (
    <div className="space-y-6 text-[#1e293b]">
      {/* BLOQUE A: COMPOSITOR DE ENVÍO PUNTUAL */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
              style={{ backgroundColor: "#00C8D4" }}
            >
              <Send className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0e011f]">
                Compositor de Envío Puntual
              </h2>
              <p className="text-xs text-slate-500">
                Despacho directo vía Cloudflare Edge + API transaccional con firma ejecutiva HDV
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-600">
            <ShieldCheck className="w-3.5 h-3.5 text-[#00C8D4]" />
            <span>Auditoría automática activa</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Requisitos de infraestructura Cloudflare Pages + Supabase (sin SMTP) */}
          <div className="rounded-xl border border-cyan-200 bg-cyan-50/70 px-4 py-3 flex flex-wrap items-start gap-3 text-xs text-slate-700">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
              style={{ backgroundColor: "#00C8D4" }}
            >
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1 min-w-0 leading-relaxed">
              <p className="font-bold text-[#0e011f]">
                Configuración requerida para envío real y registro
              </p>
              <p className="mt-0.5 text-slate-600">
                <strong>Cloudflare Pages:</strong> configura{" "}
                <code className="px-1.5 py-0.5 rounded bg-white border border-cyan-200 font-mono text-[11px] text-[#0e011f]">
                  EMAIL_API_KEY
                </code>{" "}
                y{" "}
                <code className="px-1.5 py-0.5 rounded bg-white border border-cyan-200 font-mono text-[11px] text-[#0e011f]">
                  DEFAULT_FROM_EMAIL
                </code>{" "}
                (dominio autenticado SPF/DKIM/DMARC).{" "}
                <strong>Supabase:</strong> la tabla{" "}
                <code className="px-1.5 py-0.5 rounded bg-white border border-cyan-200 font-mono text-[11px] text-[#0e011f]">
                  public.email_outbound_logs
                </code>{" "}
                debe estar creada con su migración SQL.
              </p>
            </div>
          </div>

          {feedback && (
            <div
              className={`rounded-xl border p-4 flex items-start gap-3 ${
                feedback.type === "success"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                  : feedback.type === "warning"
                    ? "bg-amber-50 border-amber-200 text-amber-900"
                    : "bg-rose-50 border-rose-200 text-rose-900"
              }`}
            >
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                style={{
                  backgroundColor:
                    feedback.type === "success"
                      ? "#10B981"
                      : feedback.type === "warning"
                        ? "#F59E0B"
                        : "#FF0096",
                }}
              >
                {feedback.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 text-white" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-white" />
                )}
              </div>
              <div className="flex-1 min-w-0 space-y-2">
                <div>
                  <p className="text-sm font-bold">{feedback.title}</p>
                  <p className="text-xs mt-0.5 opacity-90 leading-relaxed">{feedback.detail}</p>
                </div>
                {feedback.missingEnv && feedback.missingEnv.length > 0 && (
                  <p className="text-[11px] font-semibold bg-white/85 border border-rose-200 rounded-lg px-2.5 py-1.5 text-rose-900">
                    Variables faltantes en Cloudflare Pages:{" "}
                    <span className="font-mono font-bold">{feedback.missingEnv.join(", ")}</span>
                  </p>
                )}
                {feedback.persisted === true && (
                  <p className="text-[11px] font-semibold bg-white/85 border border-emerald-200 rounded-lg px-2.5 py-1.5 text-emerald-800">
                    Trazabilidad confirmada en <span className="font-mono">public.email_outbound_logs</span>
                    {feedback.recordId ? ` (Registro: ${feedback.recordId.slice(0, 8)}…)` : ""}.
                  </p>
                )}
                {feedback.persisted === false && (
                  <div className="space-y-1 bg-white/85 border border-amber-300 rounded-lg px-2.5 py-2 text-amber-950">
                    <p className="text-[11px] font-bold">
                      Aviso de trazabilidad: este intento NO quedó guardado en{" "}
                      <span className="font-mono">public.email_outbound_logs</span>.
                    </p>
                    {feedback.persistHint && (
                      <p className="text-[11px] leading-snug">{feedback.persistHint}</p>
                    )}
                    {feedback.persistError && (
                      <p className="text-[11px] font-mono text-amber-900/90 break-all">
                        Detalle Supabase: {feedback.persistError}
                      </p>
                    )}
                  </div>
                )}
                {feedback.providerId && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => handleCheckResendStatus(feedback.providerId!)}
                      disabled={checkingResendId === feedback.providerId}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white cursor-pointer disabled:opacity-60"
                      style={{ backgroundColor: "#0e011f" }}
                    >
                      {checkingResendId === feedback.providerId ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      Consultar estado en Resend
                    </button>
                    {resendStatusLookup && resendStatusLookup.provider_id === feedback.providerId && (
                      <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[#0e011f]">
                        {resendStatusLookup.ok
                          ? `Estado Resend: ${resendStatusLookup.last_event || "procesando"} · From: ${resendStatusLookup.from || feedback.fromUsed || "-"}`
                          : `Error Resend: ${resendStatusLookup.error}`}
                      </span>
                    )}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                aria-label="Cerrar aviso"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* SELECTOR / BUSCADOR DE PRE-REGISTROS EXISTENTES + BOTÓN DE INSERCIÓN DIRECTA */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{ backgroundColor: "#00C8D4" }}
                >
                  <Building2 className="w-4 h-4 text-white" />
                </div>
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-[#0e011f]">
                    Pre-Registro Existente (Supabase) · Inserción de Enlace Oficial
                  </span>
                  <span className="block text-[11px] text-slate-500">
                    Busca por folio, nombre del establecimiento, destino o categoría para vincular su enlace /pre-registro
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600">
                  {loadingPreRegs
                    ? "Cargando..."
                    : `${preRegistrationOptions.length} pre-registros`}
                </span>
                <button
                  type="button"
                  onClick={() => refetchPreRegs()}
                  disabled={fetchingPreRegs}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-[#0e011f] hover:border-slate-300 transition-colors cursor-pointer disabled:opacity-50"
                  title="Actualizar lista de pre-registros desde Supabase"
                  aria-label="Actualizar pre-registros"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${fetchingPreRegs ? "animate-spin" : ""}`} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
              {/* Buscador + Desplegable de pre-registros */}
              <div ref={preRegDropdownRef} className="lg:col-span-7 relative">
                <div className="relative flex items-center">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type="text"
                    value={preRegSearch}
                    onFocus={() => setIsPreRegDropdownOpen(true)}
                    onClick={() => setIsPreRegDropdownOpen(true)}
                    onChange={(e) => {
                      setPreRegSearch(e.target.value);
                      setIsPreRegDropdownOpen(true);
                    }}
                    placeholder="Buscar ej. HDV-PR-2026-0006, Hotel Cayena Caracas, Morrocoy, Posada..."
                    aria-label="Buscar pre-registro existente"
                    className="w-full pl-10 pr-16 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0f172a] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/40 focus:border-[#00C8D4]"
                  />
                  <div className="absolute right-2 flex items-center gap-1">
                    {(preRegSearch || selectedPreReg) && (
                      <button
                        type="button"
                        onClick={handleClearSelectedPreReg}
                        className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                        title="Limpiar selección"
                        aria-label="Limpiar pre-registro seleccionado"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsPreRegDropdownOpen((prev) => !prev)}
                      className="p-1 rounded-md text-slate-500 hover:text-[#0e011f] hover:bg-slate-100 cursor-pointer"
                      aria-label="Abrir lista de pre-registros"
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${
                          isPreRegDropdownOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {isPreRegDropdownOpen && (
                  <div className="absolute z-40 mt-1.5 w-full max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl divide-y divide-slate-100">
                    {loadingPreRegs ? (
                      <div className="p-4 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-[#00C8D4]" />
                        Consultando pre-registros en Supabase...
                      </div>
                    ) : filteredPreRegOptions.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-500">
                        No se encontraron pre-registros que coincidan con "{preRegSearch}".
                      </div>
                    ) : (
                      filteredPreRegOptions.map((opt) => {
                        const isActive = selectedPreReg?.folio === opt.folio;
                        return (
                          <button
                            key={opt.folio}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleSelectPreRegistration(opt);
                            }}
                            className={`w-full px-3.5 py-2.5 text-left transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                              isActive ? "bg-cyan-50/90" : "hover:bg-slate-50"
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono text-xs font-extrabold text-[#0e011f]">
                                  {opt.folio}
                                </span>
                                <span className="text-slate-300">—</span>
                                <span className="text-xs font-bold text-slate-800 truncate">
                                  {opt.name}
                                </span>
                                {opt.founderSlotNumber && (
                                  <span className="px-1.5 py-0.5 rounded bg-pink-50 border border-pink-200 text-[10px] font-extrabold text-[#FF0096]">
                                    Top 50 #{opt.founderSlotNumber}
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-[11px] text-slate-500">
                                {opt.destination && (
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="w-3 h-3 text-[#00C8D4]" />
                                    {opt.destination}
                                  </span>
                                )}
                                <span>{opt.category}</span>
                                {opt.whatsapp && (
                                  <span className="inline-flex items-center gap-1 font-mono">
                                    <Phone className="w-3 h-3 text-emerald-600" />
                                    {opt.whatsapp}
                                  </span>
                                )}
                                {opt.email && (
                                  <span className="inline-flex items-center gap-1 font-mono text-[#9B00CC]">
                                    <Mail className="w-3 h-3" />
                                    {opt.email}
                                  </span>
                                )}
                              </div>
                            </div>
                            {isActive && (
                              <Check className="w-4 h-4 text-[#00C8D4] shrink-0 mt-0.5" />
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              {/* Botón de inserción directa en el cuerpo */}
              <div className="lg:col-span-5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleInsertPreRegLinkIntoBody}
                  disabled={!selectedPreReg}
                  className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white shadow-xs transition-all hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  style={{
                    background: selectedPreReg
                      ? "linear-gradient(135deg, #00C8D4 0%, #9B00CC 100%)"
                      : "#94a3b8",
                  }}
                >
                  <Link2 className="w-4 h-4 shrink-0" />
                  <span>Insertar enlace del pre-registro en el cuerpo</span>
                </button>
              </div>
            </div>

            {/* Tarjeta resumen del pre-registro seleccionado */}
            {selectedPreReg && (
              <div className="rounded-xl bg-white border border-cyan-200 px-3.5 py-3 flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-extrabold px-2 py-0.5 rounded-md bg-[#0e011f] text-[#00C8D4]">
                      {selectedPreReg.folio}
                    </span>
                    <strong className="text-[#0e011f]">{selectedPreReg.name}</strong>
                    {selectedPreReg.destination && (
                      <span className="text-slate-500">· {selectedPreReg.destination}</span>
                    )}
                    {selectedPreReg.whatsapp && (
                      <span className="text-slate-500 font-mono text-[11px]">
                        · WA: {selectedPreReg.whatsapp}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedPreReg.email &&
                      toEmail.trim().toLowerCase() !== selectedPreReg.email.toLowerCase() && (
                        <button
                          type="button"
                          onClick={() => setToEmail(selectedPreReg.email)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-pink-50 hover:bg-pink-100 border border-pink-200 text-[11px] font-bold text-[#FF0096] transition-colors cursor-pointer"
                        >
                          <Mail className="w-3 h-3" />
                          <span>Usar correo: {selectedPreReg.email}</span>
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={handleCopyPreRegUrl}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700 transition-colors cursor-pointer"
                    >
                      {copiedPreRegUrl ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copiar URL</span>
                        </>
                      )}
                    </button>
                    <a
                      href={ensureFullPreRegistrationUrl(
                        selectedPreReg.url,
                        selectedPreReg.folio,
                        selectedPreReg.slug
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Abrir en una pestaña nueva para verificar que la ficha del pre-registro carga correctamente"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#00C8D4] hover:opacity-95 text-[11px] font-bold text-white shadow-2xs transition-opacity"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Probar enlace</span>
                    </a>
                  </div>
                </div>

                <p className="text-[11px] font-mono text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 break-all">
                  {selectedPreReg.url}
                </p>

                {insertLinkFeedback && (
                  <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{insertLinkFeedback}</span>
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="hdv-email-to"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Destinatario *
              </label>
              <input
                id="hdv-email-to"
                type="email"
                required
                value={toEmail}
                onChange={(e) => setToEmail(e.target.value)}
                placeholder="Ventas@hotelcayena.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0f172a] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/40 focus:border-[#00C8D4]"
              />
            </div>

            <div>
              <label
                htmlFor="hdv-email-folio"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Folio de referencia (opcional)
              </label>
              <input
                id="hdv-email-folio"
                name="hdv_reference_folio_code"
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={folio}
                onChange={(e) => handleFolioChange(e.target.value)}
                onPaste={handleFolioPaste}
                placeholder="HDV-PR-2026-0006"
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-white text-sm font-mono text-[#0f172a] placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  folioWarning
                    ? "border-rose-300 focus:ring-rose-300/40 focus:border-rose-400"
                    : "border-slate-200 focus:ring-[#00C8D4]/40 focus:border-[#00C8D4]"
                }`}
              />
              {folioWarning ? (
                <p className="text-[11px] font-semibold text-rose-600 mt-1 leading-snug">
                  {folioWarning}
                </p>
              ) : (
                <p className="text-[11px] text-slate-400 mt-1">
                  Solo códigos HDV-... (déjalo vacío si no aplica)
                </p>
              )}
            </div>
          </div>

          {/* Copia Oculta de Respaldo (BCC) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 flex flex-col md:flex-row md:items-center gap-3">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none shrink-0">
              <input
                type="checkbox"
                checked={includeBccBackup}
                onChange={(e) => setIncludeBccBackup(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-[#00C8D4] focus:ring-[#00C8D4]"
              />
              <span className="text-xs font-bold text-[#0e011f]">
                Enviar copia oculta de respaldo (BCC)
              </span>
            </label>
            <div className="flex-1 min-w-0">
              <input
                id="hdv-email-bcc"
                type="text"
                disabled={!includeBccBackup}
                value={bccEmails}
                onChange={(e) => setBccEmails(e.target.value)}
                placeholder="hotelesdevenezuela77@gmail.com (puedes separar varios con coma)"
                aria-label="Correos de copia oculta de respaldo BCC"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-mono text-[#0f172a] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/40 focus:border-[#00C8D4] disabled:bg-slate-100 disabled:text-slate-400"
              />
            </div>
            <span className="text-[11px] text-slate-500 shrink-0">
              {includeBccBackup ? "Oculto al cliente · Respaldo activo" : "Desactivado para este envío"}
            </span>
          </div>

          {/* Plantilla comercial rápida + Selector de Rol / Canal del Destinatario */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-5">
              <label
                htmlFor="hdv-email-template"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Plantilla comercial rápida
              </label>
              <select
                id="hdv-email-template"
                value={selectedTemplateKey}
                onChange={(e) => handleTemplateChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0f172a] focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/40 focus:border-[#00C8D4]"
              >
                {COMMERCIAL_EMAIL_TEMPLATES.map((tpl) => (
                  <option key={tpl.key} value={tpl.key}>
                    {tpl.name}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400 mt-1.5">
                {COMMERCIAL_EMAIL_TEMPLATES.find((t) => t.key === selectedTemplateKey)?.description}
              </p>
            </div>

            <div className="lg:col-span-7">
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Rol / Canal del destinatario
              </span>
              <div
                role="radiogroup"
                aria-label="Rol o canal del destinatario"
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              >
                {RECIPIENT_ROLE_OPTIONS.map((roleOpt) => {
                  const isSelected = recipientRole === roleOpt.key;
                  const isReception = roleOpt.key === "recepcion_general";
                  return (
                    <button
                      key={roleOpt.key}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => handleRecipientRoleChange(roleOpt.key)}
                      className={`text-left px-3 py-2.5 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                        isSelected
                          ? isReception
                            ? "bg-cyan-50/90 border-[#00C8D4] ring-2 ring-[#00C8D4]/25 shadow-xs"
                            : "bg-pink-50/80 border-[#FF0096] ring-2 ring-[#FF0096]/20 shadow-xs"
                          : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/70"
                      }`}
                    >
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: isSelected
                            ? isReception
                              ? "#00C8D4"
                              : "#FF0096"
                            : "#9B00CC",
                        }}
                      >
                        {isReception ? (
                          <Users className="w-4 h-4 text-white" />
                        ) : (
                          <Briefcase className="w-4 h-4 text-white" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="block text-xs font-bold text-[#0e011f] leading-tight">
                          {roleOpt.label}
                        </span>
                        <span className="block text-[10px] font-semibold mt-0.5 text-slate-500">
                          {isReception
                            ? "Pide derivar y facilita el reenvío"
                            : "Captación directa, SEO y 0% comisiones"}
                        </span>
                      </div>
                      {isSelected && (
                        <Check
                          className="w-4 h-4 shrink-0"
                          style={{ color: isReception ? "#00C8D4" : "#FF0096" }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5 leading-snug">
                {RECIPIENT_ROLE_OPTIONS.find((r) => r.key === recipientRole)?.description}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label
                htmlFor="hdv-email-subject"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Asunto *
              </label>
              <input
                id="hdv-email-subject"
                type="text"
                required
                maxLength={240}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Propuesta comercial de reservas directas sin intermediarios"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-[#0f172a] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/40 focus:border-[#00C8D4]"
              />
            </div>

            <div className="md:col-span-1">
              <label
                htmlFor="hdv-email-from"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Remitente corporativo
              </label>
              <select
                id="hdv-email-from"
                value={fromEmail}
                onChange={(e) => setFromEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/40 focus:border-[#00C8D4]"
              >
                <option value="">
                  Por defecto · {CORPORATE_EMAILS.ventas} (Resend / Cloudflare)
                </option>
                {CORPORATE_EMAIL_DIRECTORY.map((entry) => (
                  <option key={entry.key} value={entry.fromHeader}>
                    {entry.shortArea} · {entry.email}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400 mt-1">
                Vacío = usa DEFAULT_FROM_EMAIL ({CORPORATE_EMAILS.ventas}) en Resend.
              </p>
            </div>
          </div>

          {/* Directorio rápido de los 8 alias oficiales @hotelesdevenezuela.com */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded-md flex items-center justify-center shrink-0"
                  style={{ backgroundColor: "#9B00CC" }}
                >
                  <Mail className="w-3.5 h-3.5 text-white" />
                </div>
                <span className="text-xs font-bold text-[#0e011f]">
                  Alias Corporativos Oficiales ({CORPORATE_EMAIL_DIRECTORY.length}) · @hotelesdevenezuela.com
                </span>
              </div>
              <span className="text-[11px] text-slate-500">
                Haz clic para asignar como remitente o copiar
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {CORPORATE_EMAIL_DIRECTORY.map((entry) => {
                const isSelectedFrom =
                  fromEmail === entry.fromHeader ||
                  (!fromEmail && entry.key === "ventas");
                return (
                  <div
                    key={entry.key}
                    className={`rounded-lg border px-2.5 py-2 flex items-center justify-between gap-2 transition-colors ${
                      isSelectedFrom
                        ? "bg-white border-[#00C8D4] shadow-2xs"
                        : "bg-white/80 border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setFromEmail(entry.key === "ventas" ? "" : entry.fromHeader)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                      title={`Usar ${entry.email} (${entry.area}) como remitente`}
                    >
                      <span
                        className="block text-[10px] font-extrabold uppercase tracking-wider leading-tight"
                        style={{ color: entry.accentColor }}
                      >
                        {entry.shortArea}
                      </span>
                      <span className="block text-[11px] font-semibold text-[#1e293b] truncate mt-0.5">
                        {entry.email}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyAlias(entry.email)}
                      className="p-1 rounded-md text-slate-400 hover:text-[#0e011f] hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
                      title={`Copiar ${entry.email}`}
                      aria-label={`Copiar ${entry.email}`}
                    >
                      {copiedAliasEmail === entry.email ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="hdv-email-body"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600"
              >
                Cuerpo del mensaje *
              </label>
              <span className="text-[11px] text-slate-400">
                {body.length.toLocaleString("es-VE")} caracteres
              </span>
            </div>
            <textarea
              ref={bodyTextareaRef}
              id="hdv-email-body"
              required
              rows={8}
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                bodyCursorRef.current = {
                  start: e.target.selectionStart,
                  end: e.target.selectionEnd,
                };
              }}
              onSelect={(e) => {
                const el = e.currentTarget;
                bodyCursorRef.current = {
                  start: el.selectionStart,
                  end: el.selectionEnd,
                };
              }}
              onKeyUp={(e) => {
                const el = e.currentTarget;
                bodyCursorRef.current = {
                  start: el.selectionStart,
                  end: el.selectionEnd,
                };
              }}
              onClick={(e) => {
                const el = e.currentTarget;
                bodyCursorRef.current = {
                  start: el.selectionStart,
                  end: el.selectionEnd,
                };
              }}
              placeholder="Redacta aquí el mensaje comercial para el hotel o cliente..."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm leading-relaxed text-[#0f172a] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/40 focus:border-[#00C8D4] resize-y"
            />
          </div>

          {/* Control y vista previa corporativa del correo y firma */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeSignature}
                  onChange={(e) => setIncludeSignature(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#00C8D4] focus:ring-[#00C8D4]"
                />
                <span className="text-sm font-bold text-[#0e011f]">
                  Incluir firma corporativa Hoteles de Venezuela — Dpto. de Ventas ({EXECUTIVE_SIGNATURE_ID})
                </span>
              </label>

              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setSignaturePreviewMode("full")}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    signaturePreviewMode === "full"
                      ? "bg-[#0e011f] text-white"
                      : "text-slate-600 hover:text-[#0e011f]"
                  }`}
                >
                  Correo completo
                </button>
                <button
                  type="button"
                  onClick={() => setSignaturePreviewMode("signature")}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    signaturePreviewMode === "signature"
                      ? "bg-[#0e011f] text-white"
                      : "text-slate-600 hover:text-[#0e011f]"
                  }`}
                >
                  Solo firma
                </button>
                <button
                  type="button"
                  onClick={() => setSignaturePreviewMode("text")}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    signaturePreviewMode === "text"
                      ? "bg-[#0e011f] text-white"
                      : "text-slate-600 hover:text-[#0e011f]"
                  }`}
                >
                  Texto plano
                </button>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 min-w-0">
                  <span>
                    <strong className="text-[#0e011f]">De:</strong>{" "}
                    <span className="font-mono">{fromEmail.trim() || DEFAULT_COMMERCIAL_FROM_EMAIL}</span>
                  </span>
                  <span>
                    <strong className="text-[#0e011f]">Para:</strong>{" "}
                    <span className="font-mono">{toEmail.trim() || "Ventas@hotelcayena.com"}</span>
                  </span>
                  {includeBccBackup && parseBccList(bccEmails).length > 0 && (
                    <span>
                      <strong className="text-[#0e011f]">BCC:</strong>{" "}
                      <span className="font-mono text-[#9B00CC]">
                        {parseBccList(bccEmails).join(", ")}
                      </span>
                    </span>
                  )}
                  <span className="truncate max-w-full">
                    <strong className="text-[#0e011f]">Asunto:</strong>{" "}
                    {subject.trim() || "(Sin asunto todavía)"}
                  </span>
                </div>
                {activePreRegTestUrl && (
                  <a
                    href={activePreRegTestUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Abrir ${activePreRegTestUrl} en una nueva pestaña antes de enviar`}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#00C8D4] hover:opacity-95 text-[11px] font-bold text-white shadow-2xs transition-opacity shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Probar enlace</span>
                  </a>
                )}
              </div>

              <div className="p-3 overflow-x-auto">
                {signaturePreviewMode === "full" ? (
                  <div dangerouslySetInnerHTML={{ __html: fullEmailPreviewHtml }} />
                ) : signaturePreviewMode === "signature" ? (
                  includeSignature ? (
                    <div className="p-2" dangerouslySetInnerHTML={{ __html: signatureHtml }} />
                  ) : (
                    <p className="text-xs text-slate-500 p-2">
                      La firma corporativa está desactivada para este envío.
                    </p>
                  )
                ) : (
                  <pre className="text-xs font-mono text-slate-700 whitespace-pre-wrap leading-relaxed p-2">
                    {signatureText}
                  </pre>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="space-y-1">
              <p className="text-xs text-slate-500">
                Se envía en formato dual <strong>HTML + texto plano</strong> sin adjuntos pesados y queda trazado en{" "}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[11px]">
                  email_outbound_logs
                </code>
                .
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {activeDraftId && (
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-purple-50 border border-purple-200 text-[11px] font-bold text-[#9B00CC]">
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Editando borrador guardado</span>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDraftId(null);
                        persistActiveDraftPointer(null);
                        setDraftSyncState("idle");
                        lastSavedSnapshotRef.current = "";
                      }}
                      className="underline text-slate-600 hover:text-[#0e011f] cursor-pointer ml-1"
                    >
                      Guardar como nuevo
                    </button>
                  </div>
                )}

                {draftSyncState === "saving" && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-50 border border-cyan-200 text-[11px] font-bold text-cyan-800">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00C8D4]" />
                    Autoguardando borrador...
                  </span>
                )}

                {draftSyncState === "synced" && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-700">
                    <Cloud className="w-3.5 h-3.5 text-emerald-600" />
                    <span>
                      Sincronizado en Supabase
                      {draftLastSavedAt ? ` · ${formatDateTimeVE(draftLastSavedAt)}` : ""}
                    </span>
                  </span>
                )}

                {draftSyncState === "local_unsynced" && (
                  <div
                    className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-300 text-[11px] font-bold text-amber-800"
                    title={draftSyncError || "Sin conexión con la base de datos"}
                  >
                    <CloudOff className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Guardado local / Sin sincronizar</span>
                    <button
                      type="button"
                      onClick={handleSaveDraftClick}
                      disabled={saveDraftMutation.isPending}
                      className="underline text-[#FF0096] hover:opacity-80 cursor-pointer"
                    >
                      Reintentar
                    </button>
                  </div>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleSaveDraftClick}
                disabled={saveDraftMutation.isPending || sendMutation.isPending}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-[#0e011f] bg-slate-100 hover:bg-slate-200 border border-slate-300 shadow-xs transition-all disabled:opacity-60 cursor-pointer"
              >
                {saveDraftMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#00C8D4]" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 text-[#00C8D4]" />
                    {activeDraftId ? "Actualizar Borrador" : "Guardar como Borrador"}
                  </>
                )}
              </button>

              <button
                type="submit"
                disabled={sendMutation.isPending || saveDraftMutation.isPending}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white shadow-sm transition-all hover:opacity-95 disabled:opacity-60 cursor-pointer"
                style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
              >
                {sendMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Enviando correo...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Enviar Correo
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* BLOQUE B: HISTORIAL DE CORREOS ENVIADOS */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
              style={{ backgroundColor: "#9B00CC" }}
            >
              <Mail className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0e011f]">
                Historial de Correos Enviados
              </h2>
              <p className="text-xs text-slate-500">
                Consulta ligera de envíos salientes registrados en Supabase PostgreSQL
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
              Total: {stats.total}
            </span>
            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === "draft" ? "all" : "draft")}
              className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                statusFilter === "draft"
                  ? "bg-[#9B00CC] text-white border-[#9B00CC]"
                  : "bg-purple-50 text-[#9B00CC] border-purple-200 hover:bg-purple-100"
              }`}
            >
              Borradores: {stats.drafts}
            </button>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Enviados: {stats.sent}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
              Fallidos: {stats.failed}
            </span>
            {stats.queued > 0 && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                En cola: {stats.queued}
              </span>
            )}
            <button
              type="button"
              onClick={() => void refetchLogs()}
              disabled={fetchingLogs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${fetchingLogs ? "animate-spin" : ""}`} />
              Actualizar
            </button>
          </div>
        </div>

        {/* Pestañas rápidas: Todos / Borradores / Enviados / Fallidos */}
        <div className="px-6 pt-3 pb-2 bg-white border-b border-slate-100 flex flex-wrap items-center gap-2">
          {(
            [
              { key: "all", label: `Todos (${stats.total})` },
              { key: "draft", label: `Borradores (${stats.drafts})` },
              { key: "sent", label: `Enviados (${stats.sent})` },
              { key: "failed", label: `Fallidos (${stats.failed})` },
            ] as Array<{ key: StatusFilter; label: string }>
          ).map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? "bg-[#0e011f] text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Barra de búsqueda y filtro */}
        <div className="px-6 py-3.5 bg-slate-50/70 border-b border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por destinatario, folio (HDV-PR-...) o asunto..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white text-sm text-[#0f172a] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/40 focus:border-[#00C8D4]"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]/40 focus:border-[#00C8D4]"
            >
              <option value="all">Todos los estados</option>
              <option value="draft">Solo borradores (draft)</option>
              <option value="sent">Solo enviados (sent)</option>
              <option value="failed">Solo fallidos (failed)</option>
              <option value="queued">En cola (queued)</option>
            </select>
          </div>
        </div>

        {/* Contenido de la tabla */}
        {loadingLogs ? (
          <div className="p-10 flex flex-col items-center justify-center gap-2 text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-[#00C8D4]" />
            <span className="text-xs font-semibold">Cargando historial de correos...</span>
          </div>
        ) : isLogsError ? (
          <div className="p-6">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-amber-900">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: "#F59E0B" }}
              >
                <AlertCircle className="w-4 h-4 text-white" />
              </div>
              <div className="text-xs leading-relaxed flex-1">
                <p className="font-bold text-sm">No se pudo leer el historial de public.email_outbound_logs</p>
                <p className="mt-1 font-mono text-[11px] break-words">
                  {logsError?.message ||
                    "Verifica las políticas RLS de SELECT en public.email_outbound_logs (migración 20261218_email_outbound_logs_canonical_rls_sync.sql)."}
                </p>
                <button
                  type="button"
                  onClick={() => void refetchLogs()}
                  className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-900 text-white text-[11px] font-bold hover:opacity-90 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reintentar lectura
                </button>
              </div>
            </div>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-10 text-center">
            <div
              className="w-11 h-11 rounded-2xl mx-auto mb-3 flex items-center justify-center"
              style={{ backgroundColor: "#00C8D4" }}
            >
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <p className="text-sm font-bold text-[#0e011f]">
              {logs.length === 0
                ? "Aún no hay correos comerciales registrados"
                : "No hay coincidencias con el filtro actual"}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {logs.length === 0
                ? "Usa el compositor superior para despachar tu primer correo ejecutivo con firma HDV."
                : "Prueba limpiando la búsqueda o cambiando el estado seleccionado."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Destinatario y Asunto</th>
                  <th className="py-3 px-4">Folio</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4">Firma / Plantilla</th>
                  <th className="py-3 px-4">Fecha</th>
                  <th className="py-3 px-4 text-right">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredLogs.map((log) => {
                  const isDraft = log.status === "draft";
                  const isDelivered = log.status === "delivered";
                  const isSent = isSentOrDeliveredStatus(log.status);
                  const isQueued = log.status === "queued";
                  const displayRecipient = log.recipient_email || log.to_email || "(Sin destinatario)";
                  const displayTemplate = log.template_name || log.payload?.template_name || "Redacción libre";
                  const displayDate = log.updated_at || log.created_at || log.sent_at;
                  return (
                    <tr
                      key={log.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        activeDraftId === log.id ? "bg-purple-50/40" : ""
                      }`}
                    >
                      <td className="py-3.5 px-4 max-w-[320px]">
                        <p className="font-bold text-[#0e011f] truncate">{displayRecipient}</p>
                        <p className="text-xs text-slate-500 truncate mt-0.5">{log.subject}</p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {log.folio ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-cyan-50 text-cyan-800 border border-cyan-200 font-mono text-xs font-bold">
                            {log.folio}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {isDraft ? (
                          <div className="flex flex-col items-start gap-1">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-50 text-[#9B00CC] border border-purple-200">
                              <Edit3 className="w-3.5 h-3.5" />
                              Borrador
                            </span>
                            {log.local_only && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-300">
                                <CloudOff className="w-3 h-3 text-amber-600" />
                                Guardado local / Sin sincronizar
                              </span>
                            )}
                          </div>
                        ) : isSent ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {isDelivered ? "Entregado" : "Enviado"}
                          </span>
                        ) : isQueued ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3.5 h-3.5" />
                            En cola
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <XCircle className="w-3.5 h-3.5" />
                            Fallido
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-xs text-slate-700 font-medium">
                          {displayTemplate}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Firma: {log.payload?.signature_included ? "Incluida" : "No incluida"}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {formatDateTimeVE(displayDate)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {isDraft ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleLoadDraft(log)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white cursor-pointer transition-opacity hover:opacity-90"
                                style={{ backgroundColor: "#9B00CC" }}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                Cargar / Editar
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteDraft(log)}
                                disabled={deletingDraftId === log.id}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 cursor-pointer disabled:opacity-50"
                                title="Eliminar borrador"
                              >
                                {deletingDraftId === log.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                                Eliminar
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSelectedLog(log)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white cursor-pointer transition-opacity hover:opacity-90"
                              style={{ backgroundColor: "#00C8D4" }}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Consultar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* MODAL DE DETALLE DEL CORREO ENVIADO */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 bg-[#0e011f]/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor:
                      selectedLog.status === "draft"
                        ? "#9B00CC"
                        : isSentOrDeliveredStatus(selectedLog.status)
                          ? "#10B981"
                          : selectedLog.status === "queued"
                            ? "#F59E0B"
                            : "#FF0096",
                  }}
                >
                  <FileText className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-[#0e011f] truncate">
                    {selectedLog.subject}
                  </h3>
                  <p className="text-xs text-slate-500 truncate">
                    Para: {selectedLog.to_email} · {formatDateTimeVE(selectedLog.sent_at)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 cursor-pointer"
                aria-label="Cerrar detalle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 font-bold uppercase block">Remitente</span>
                  <span className="text-[#0f172a] font-semibold break-all">
                    {selectedLog.from_email}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 font-bold uppercase block">Estado / Folio</span>
                  <span className="text-[#0f172a] font-semibold">
                    {selectedLog.status === "draft"
                      ? "Borrador (draft)"
                      : selectedLog.status === "delivered"
                        ? "Entregado (delivered)"
                        : selectedLog.status === "sent"
                          ? "Enviado (sent)"
                          : selectedLog.status === "queued"
                            ? "En cola (queued)"
                            : "Fallido (failed)"}
                    {selectedLog.folio ? ` · ${selectedLog.folio}` : " · Sin folio"}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 font-bold uppercase block">Plantilla y Firma</span>
                  <span className="text-[#0f172a] font-semibold">
                    {selectedLog.payload?.template_name || "Redacción libre"} ·{" "}
                    {selectedLog.payload?.signature_included
                      ? `Firma (${selectedLog.payload?.signature_id || EXECUTIVE_SIGNATURE_ID})`
                      : "Sin firma"}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 font-bold uppercase block">Operador / IP</span>
                  <span className="text-[#0f172a] font-semibold break-all">
                    {selectedLog.payload?.sent_by_email || "Admin"}
                    {selectedLog.payload?.ip_address ? ` · ${selectedLog.payload.ip_address}` : ""}
                  </span>
                </div>
              </div>

              {selectedLog.payload?.error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900">
                  <p className="font-bold uppercase tracking-wider mb-1">Error registrado</p>
                  <p className="font-mono whitespace-pre-wrap">{selectedLog.payload.error}</p>
                </div>
              )}

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Cuerpo principal enviado
                </p>
                <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-[#1e293b] whitespace-pre-wrap leading-relaxed">
                  {selectedLog.payload?.body || "(Sin cuerpo registrado)"}
                </div>
              </div>

              {selectedLog.payload?.provider_message_id && (
                <div className="rounded-xl border border-cyan-200 bg-cyan-50/60 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs">
                      <span className="font-bold uppercase tracking-wider text-slate-500 block">
                        ID del proveedor (Resend)
                      </span>
                      <span className="font-mono font-bold text-[#0e011f]">
                        {selectedLog.payload.provider_message_id}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCheckResendStatus(selectedLog.payload.provider_message_id!)}
                      disabled={checkingResendId === selectedLog.payload.provider_message_id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white cursor-pointer disabled:opacity-60"
                      style={{ backgroundColor: "#00C8D4" }}
                    >
                      {checkingResendId === selectedLog.payload.provider_message_id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      Consultar estado en Resend
                    </button>
                  </div>

                  {resendStatusLookup &&
                    resendStatusLookup.provider_id === selectedLog.payload.provider_message_id && (
                      <div className="rounded-lg bg-white border border-slate-200 p-3 text-xs space-y-1">
                        {resendStatusLookup.ok ? (
                          <>
                            <p className="font-bold text-[#0e011f]">
                              Último evento:{" "}
                              <span className="font-mono text-[#9B00CC]">
                                {resendStatusLookup.last_event || "sin evento aún"}
                              </span>
                            </p>
                            {resendStatusLookup.from && (
                              <p className="text-slate-600">
                                From real en Resend:{" "}
                                <span className="font-mono">{resendStatusLookup.from}</span>
                              </p>
                            )}
                            {resendStatusLookup.created_at && (
                              <p className="text-slate-500">
                                Creado: {formatDateTimeVE(resendStatusLookup.created_at)}
                              </p>
                            )}
                          </>
                        ) : (
                          <p className="text-rose-700 font-semibold">
                            {resendStatusLookup.error || "No se pudo consultar Resend."}
                          </p>
                        )}
                      </div>
                    )}
                </div>
              )}

              {selectedLog.payload?.provider_response !== undefined &&
                selectedLog.payload?.provider_response !== null && (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Respuesta del proveedor transaccional
                    </p>
                    <pre className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-[11px] font-mono text-slate-700 overflow-x-auto">
                      {JSON.stringify(selectedLog.payload.provider_response, null, 2)}
                    </pre>
                  </div>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
