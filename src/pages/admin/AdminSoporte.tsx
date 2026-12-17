import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { isStrictAdminUser } from "@/config/adminAccess";
import { isTableUnavailable, markTableUnavailableIfMissing } from "@/lib/ownerPersistence";
import type { SupportTicket } from "@/components/owner/OwnerTechnicalSupportModule";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  HelpCircle,
  LifeBuoy,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";

interface EstablishmentOption {
  id: number;
  name: string;
  slug: string;
  owner_user_id?: string | null;
}

const CATEGORY_OPTIONS: Array<{
  value: SupportTicket["category"];
  label: string;
  color: string;
}> = [
  { value: "wifi", label: "WiFi & Conectividad", color: "#00C8D4" },
  { value: "infraestructura", label: "Infraestructura & Planta", color: "#FF0096" },
  { value: "hardware", label: "Hardware & Equipos", color: "#9B00CC" },
  { value: "reservas", label: "Reservas & PMS", color: "#3B82F6" },
  { value: "facturacion", label: "Facturación & POS", color: "#10B981" },
  { value: "software", label: "Software & Web App", color: "#F59E0B" },
  { value: "otro", label: "Otro Requerimiento", color: "#64748B" },
];

const PRIORITY_META: Record<
  SupportTicket["priority"],
  { label: string; badgeClass: string }
> = {
  baja: { label: "Baja", badgeClass: "bg-[#00C8D4] text-white" },
  media: { label: "Media", badgeClass: "bg-[#9B00CC] text-white" },
  alta: { label: "Alta", badgeClass: "bg-amber-500 text-white" },
  critica: { label: "Crítica", badgeClass: "bg-[#FF0096] text-white" },
};

const COLUMNS: Array<{
  status: SupportTicket["status"];
  title: string;
  accentHex: string;
  icon: typeof Clock;
}> = [
  { status: "en_proceso", title: "En Proceso", accentHex: "#00C8D4", icon: Clock },
  { status: "solucionado", title: "Solucionado", accentHex: "#10B981", icon: CheckCircle2 },
  { status: "cerrado", title: "Cerrado", accentHex: "#9B00CC", icon: ShieldCheck },
];

function readAllLocalSupportTickets(): SupportTicket[] {
  if (typeof window === "undefined") return [];
  const collected: SupportTicket[] = [];
  const seen = new Set<string>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith("hdv_support_tickets_")) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) continue;
      for (const item of parsed) {
        if (!item?.id || String(item.id).startsWith("tk-demo-")) continue;
        if (seen.has(String(item.id))) continue;
        seen.add(String(item.id));
        collected.push(item as SupportTicket);
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return collected;
}

function syncTicketToLocalStorage(ticket: SupportTicket) {
  if (typeof window === "undefined") return;
  try {
    const key = `hdv_support_tickets_${ticket.establishment_id || 0}`;
    const existing = JSON.parse(localStorage.getItem(key) || "[]");
    const list: SupportTicket[] = Array.isArray(existing) ? existing : [];
    const next = [ticket, ...list.filter((t) => t.id !== ticket.id)];
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // ignore
  }
}

function removeTicketFromLocalStorage(ticket: SupportTicket) {
  if (typeof window === "undefined") return;
  try {
    const key = `hdv_support_tickets_${ticket.establishment_id || 0}`;
    const existing = JSON.parse(localStorage.getItem(key) || "[]");
    if (!Array.isArray(existing)) return;
    localStorage.setItem(
      key,
      JSON.stringify(existing.filter((t: any) => String(t.id) !== String(ticket.id)))
    );
  } catch {
    // ignore
  }
}

export function AdminSoporte() {
  const { user, profile, loading: authLoading } = useAuth();
  const [, nav] = useLocation();

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [establishments, setEstablishments] = useState<EstablishmentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncWarning, setSyncWarning] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [establishmentFilter, setEstablishmentFilter] = useState<string>("all");
  const [draggedTicket, setDraggedTicket] = useState<SupportTicket | null>(null);

  // Modal Crear / Editar Ticket Global
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<SupportTicket | null>(null);
  const [saving, setSaving] = useState(false);
  const [formEstablishmentId, setFormEstablishmentId] = useState<number>(0);
  const [formSubject, setFormSubject] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formClientName, setFormClientName] = useState("");
  const [formClientEmail, setFormClientEmail] = useState("");
  const [formClientPhone, setFormClientPhone] = useState("");
  const [formCategory, setFormCategory] = useState<SupportTicket["category"]>("software");
  const [formPriority, setFormPriority] = useState<SupportTicket["priority"]>("media");
  const [formStatus, setFormStatus] = useState<SupportTicket["status"]>("en_proceso");
  const [formScheduledDate, setFormScheduledDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [formResolutionNotes, setFormResolutionNotes] = useState("");

  useEffect(() => {
    if (!authLoading && !isStrictAdminUser(user, profile)) {
      nav("/hdv-acceso-llc2027");
    }
  }, [user, profile, authLoading, nav]);

  const loadData = async () => {
    setLoading(true);
    setSyncWarning(null);

    const estList: EstablishmentOption[] = [];
    const estMap = new Map<number, EstablishmentOption>();
    try {
      const { data: estData } = await supabase
        .from("establishments")
        .select("id, name, slug, owner_user_id")
        .order("name", { ascending: true });
      if (Array.isArray(estData)) {
        for (const row of estData) {
          const opt: EstablishmentOption = {
            id: Number(row.id),
            name: String(row.name || `Propiedad #${row.id}`),
            slug: String(row.slug || ""),
            owner_user_id: row.owner_user_id || null,
          };
          estList.push(opt);
          estMap.set(opt.id, opt);
        }
      }
    } catch {
      // fallback vacío
    }
    setEstablishments(estList);

    const localTickets = readAllLocalSupportTickets();
    let remoteTickets: SupportTicket[] = [];

    try {
      if (isTableUnavailable("support_tickets")) {
        setSyncWarning(
          "Mostrando tickets locales mientras se aplica la migración de support_tickets en Supabase."
        );
      } else {
        const { data, error } = await supabase
          .from("support_tickets")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(300);

        if (error) {
          markTableUnavailableIfMissing("support_tickets", error);
          setSyncWarning(
            "Mostrando tickets locales mientras se valida la tabla support_tickets en Supabase."
          );
        } else if (Array.isArray(data)) {
          remoteTickets = data as SupportTicket[];
        }
      }
    } catch {
      setSyncWarning("Mostrando respaldo local de tickets de soporte.");
    }

    const mergedById = new Map<string, SupportTicket>();
    for (const tk of remoteTickets) {
      const est = estMap.get(Number(tk.establishment_id));
      mergedById.set(String(tk.id), {
        ...tk,
        establishment_name:
          tk.establishment_name || est?.name || (tk.establishment_id ? `Propiedad #${tk.establishment_id}` : "Soporte General HDV"),
      });
    }
    for (const tk of localTickets) {
      if (!mergedById.has(String(tk.id))) {
        const est = estMap.get(Number(tk.establishment_id));
        mergedById.set(String(tk.id), {
          ...tk,
          establishment_name:
            tk.establishment_name || est?.name || (tk.establishment_id ? `Propiedad #${tk.establishment_id}` : "Soporte General HDV"),
        });
      }
    }

    const sorted = Array.from(mergedById.values()).sort(
      (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    );
    setTickets(sorted);
    setLoading(false);
  };

  useEffect(() => {
    if (!authLoading && user) {
      void loadData();
    }
  }, [authLoading, user]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((tk) => {
      if (priorityFilter !== "all" && tk.priority !== priorityFilter) return false;
      if (
        establishmentFilter !== "all" &&
        String(tk.establishment_id || 0) !== establishmentFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        String(tk.code || "").toLowerCase().includes(q) ||
        String(tk.subject || "").toLowerCase().includes(q) ||
        String(tk.establishment_name || "").toLowerCase().includes(q) ||
        String(tk.client_name || "").toLowerCase().includes(q)
      );
    });
  }, [tickets, searchQuery, priorityFilter, establishmentFilter]);

  const metrics = useMemo(
    () => ({
      total: tickets.length,
      en_proceso: tickets.filter((t) => t.status === "en_proceso").length,
      solucionado: tickets.filter((t) => t.status === "solucionado").length,
      cerrado: tickets.filter((t) => t.status === "cerrado").length,
      criticos: tickets.filter((t) => t.priority === "critica" && t.status !== "cerrado").length,
    }),
    [tickets]
  );

  const openCreateModal = () => {
    setEditingTicket(null);
    setFormEstablishmentId(establishments[0]?.id || 0);
    setFormSubject("");
    setFormDescription("");
    setFormClientName("");
    setFormClientEmail("");
    setFormClientPhone("");
    setFormCategory("software");
    setFormPriority("media");
    setFormStatus("en_proceso");
    setFormScheduledDate(new Date().toISOString().slice(0, 10));
    setFormResolutionNotes("");
    setModalOpen(true);
  };

  const openEditModal = (tk: SupportTicket) => {
    setEditingTicket(tk);
    setFormEstablishmentId(Number(tk.establishment_id || 0));
    setFormSubject(tk.subject || "");
    setFormDescription(tk.description || "");
    setFormClientName(tk.client_name || "");
    setFormClientEmail(tk.client_email || "");
    setFormClientPhone(tk.client_phone || "");
    setFormCategory(tk.category || "software");
    setFormPriority(tk.priority || "media");
    setFormStatus(tk.status || "en_proceso");
    setFormScheduledDate(tk.scheduled_date || new Date().toISOString().slice(0, 10));
    setFormResolutionNotes(tk.resolution_notes || "");
    setModalOpen(true);
  };

  const handleSaveTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formSubject.trim()) return;
    setSaving(true);
    const est = establishments.find((item) => item.id === Number(formEstablishmentId));
    const nowIso = new Date().toISOString();
    const year = new Date().getFullYear();

    const nextTicket: SupportTicket = editingTicket
      ? {
          ...editingTicket,
          establishment_id: Number(formEstablishmentId || 0),
          establishment_name: est?.name || editingTicket.establishment_name || "Soporte General HDV",
          subject: formSubject.trim(),
          description: formDescription.trim(),
          client_name: formClientName.trim() || "Propietario / Operador",
          client_email: formClientEmail.trim() || undefined,
          client_phone: formClientPhone.trim() || undefined,
          category: formCategory,
          priority: formPriority,
          status: formStatus,
          scheduled_date: formScheduledDate,
          resolution_notes: formResolutionNotes.trim() || undefined,
          resolved_at:
            formStatus === "solucionado" || formStatus === "cerrado"
              ? editingTicket.resolved_at || nowIso
              : undefined,
        }
      : {
          id: crypto.randomUUID(),
          code: `TK-${year}-${Math.floor(1000 + Math.random() * 9000)}`,
          establishment_id: Number(formEstablishmentId || 0),
          establishment_name: est?.name || "Soporte General HDV",
          subject: formSubject.trim(),
          description: formDescription.trim(),
          client_name: formClientName.trim() || "Propietario / Operador",
          client_email: formClientEmail.trim() || undefined,
          client_phone: formClientPhone.trim() || undefined,
          category: formCategory,
          priority: formPriority,
          status: formStatus,
          scheduled_date: formScheduledDate,
          created_at: nowIso,
          resolution_notes: formResolutionNotes.trim() || undefined,
        };

    setTickets((prev) => [nextTicket, ...prev.filter((t) => t.id !== nextTicket.id)]);
    syncTicketToLocalStorage(nextTicket);

    try {
      if (!isTableUnavailable("support_tickets")) {
        const safeEstId =
          Number(nextTicket.establishment_id) > 0 && Number(nextTicket.establishment_id) < 900000
            ? Number(nextTicket.establishment_id)
            : null;
        const { error } = await supabase
          .from("support_tickets")
          .upsert(
            {
              ...nextTicket,
              establishment_id: safeEstId,
              resolved_at: nextTicket.resolved_at || null,
            },
            { onConflict: "id" }
          );
        if (error) {
          markTableUnavailableIfMissing("support_tickets", error);
        }
      }
    } catch {
      // Mantiene respaldo local
    } finally {
      setSaving(false);
      setModalOpen(false);
    }
  };

  const handleMoveStatus = async (
    ticket: SupportTicket,
    newStatus: SupportTicket["status"]
  ) => {
    if (ticket.status === newStatus) return;
    const updated: SupportTicket = {
      ...ticket,
      status: newStatus,
      resolved_at:
        newStatus === "solucionado" || newStatus === "cerrado"
          ? ticket.resolved_at || new Date().toISOString()
          : undefined,
    };
    setTickets((prev) => prev.map((t) => (t.id === ticket.id ? updated : t)));
    syncTicketToLocalStorage(updated);
    try {
      if (!isTableUnavailable("support_tickets")) {
        const { error } = await supabase
          .from("support_tickets")
          .update({ status: newStatus, resolved_at: updated.resolved_at || null })
          .eq("id", ticket.id);
        if (error) {
          markTableUnavailableIfMissing("support_tickets", error);
        }
      }
    } catch {
      // fallback local
    }
  };

  const handleDeleteTicket = async (ticket: SupportTicket) => {
    if (!confirm(`¿Eliminar el ticket ${ticket.code}?`)) return;
    setTickets((prev) => prev.filter((t) => t.id !== ticket.id));
    removeTicketFromLocalStorage(ticket);
    try {
      if (!isTableUnavailable("support_tickets")) {
        const { error } = await supabase.from("support_tickets").delete().eq("id", ticket.id);
        if (error) {
          markTableUnavailableIfMissing("support_tickets", error);
        }
      }
    } catch {
      // fallback local
    }
  };

  // Acción explícita y manual para asistir una propiedad puntual (nunca automática)
  const handleManualAssistProperty = (estId: number, estName: string) => {
    const matched = establishments.find((e) => e.id === estId);
    if (!matched) {
      nav("/admin/asistencia");
      return;
    }
    if (matched.owner_user_id) {
      localStorage.setItem("hdv_impersonate_owner_user_id", matched.owner_user_id);
    }
    localStorage.setItem("hdv_impersonate_owner_user_name", estName);
    localStorage.setItem("hdv_impersonate_establishment_id", String(estId));
    nav("/mis-negocios?tab=soporte");
  };

  if (authLoading) {
    return (
      <div className="min-h-[60vh] bg-[#F8FAFC] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#00C8D4] animate-spin" />
      </div>
    );
  }

  return (
    <div className="w-full bg-[#F8FAFC] text-slate-600 pb-16 font-sans">
      {/* Cabecera global de Soporte Técnico */}
      <div className="bg-[#00C8D4] text-white px-4 sm:px-6 py-5 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <LifeBuoy className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                Soporte Técnico Global · Tickets D&amp;D
              </h1>
              <p className="text-xs text-white/90">
                Mesa central de incidencias de toda la plataforma (sin activar modo asistencia automáticamente)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => nav("/admin/asistencia")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
              Asistir propiedad
            </button>
            <button
              type="button"
              onClick={() => void loadData()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Actualizar
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF0096] hover:opacity-95 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nuevo Ticket Global
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {syncWarning && (
          <div className="rounded-xl border border-cyan-200 bg-cyan-50/70 px-4 py-2.5 flex items-center gap-2 text-xs text-slate-600">
            <AlertTriangle className="w-4 h-4 text-[#00C8D4] shrink-0" />
            <span>{syncWarning}</span>
          </div>
        )}

        {/* Resumen KPIs Globales */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: "Total Tickets", value: metrics.total, accent: "#00C8D4" },
            { label: "En Proceso", value: metrics.en_proceso, accent: "#0EA5E9" },
            { label: "Solucionados", value: metrics.solucionado, accent: "#10B981" },
            { label: "Cerrados", value: metrics.cerrado, accent: "#9B00CC" },
            { label: "Críticos Activos", value: metrics.criticos, accent: "#FF0096" },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex items-center justify-between"
            >
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {kpi.label}
                </p>
                <p className="text-2xl font-bold text-slate-700 tabular-nums mt-0.5">
                  {kpi.value}
                </p>
              </div>
              <span
                className="w-2.5 h-10 rounded-full shrink-0"
                style={{ backgroundColor: kpi.accent }}
              />
            </div>
          ))}
        </div>

        {/* Barra de búsqueda y filtros globales */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por código (TK-...), establecimiento, asunto o solicitante..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-700 focus:outline-none focus:border-[#00C8D4]"
            />
          </div>

          <select
            value={establishmentFilter}
            onChange={(e) => setEstablishmentFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-600 focus:outline-none focus:border-[#00C8D4]"
          >
            <option value="all">Todas las propiedades</option>
            {establishments.map((est) => (
              <option key={est.id} value={String(est.id)}>
                {est.name}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-600 focus:outline-none focus:border-[#00C8D4]"
          >
            <option value="all">Todas las prioridades</option>
            <option value="critica">Crítica</option>
            <option value="alta">Alta</option>
            <option value="media">Media</option>
            <option value="baja">Baja</option>
          </select>
        </div>

        {/* Tablero Kanban Drag & Drop Global */}
        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-8 h-8 text-[#00C8D4] animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
            {COLUMNS.map((col) => {
              const ColIcon = col.icon;
              const colTickets = filteredTickets.filter((t) => t.status === col.status);
              return (
                <div
                  key={col.status}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedTicket) {
                      void handleMoveStatus(draggedTicket, col.status);
                      setDraggedTicket(null);
                    }
                  }}
                  className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden min-h-[320px] flex flex-col"
                >
                  <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-white"
                        style={{ backgroundColor: col.accentHex }}
                      >
                        <ColIcon className="w-4 h-4" />
                      </span>
                      <h2 className="text-sm font-bold text-slate-700">{col.title}</h2>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-600 text-[11px] font-bold tabular-nums">
                      {colTickets.length}
                    </span>
                  </div>

                  <div className="p-3 space-y-3 flex-1">
                    {colTickets.length === 0 ? (
                      <div className="py-12 text-center text-xs text-slate-400">
                        Sin tickets en {col.title.toLowerCase()}. Arrastra un ticket aquí para actualizar su estado.
                      </div>
                    ) : (
                      colTickets.map((tk) => {
                        const prio = PRIORITY_META[tk.priority] || PRIORITY_META.media;
                        return (
                          <div
                            key={tk.id}
                            draggable
                            onDragStart={() => setDraggedTicket(tk)}
                            onDragEnd={() => setDraggedTicket(null)}
                            className="rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:border-[#00C8D4] p-3.5 space-y-2.5 transition-all cursor-grab active:cursor-grabbing"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-mono font-bold text-[#00C8D4]">
                                {tk.code}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${prio.badgeClass}`}
                              >
                                {prio.label}
                              </span>
                            </div>

                            <div>
                              <h3 className="text-xs font-bold text-slate-700 leading-snug">
                                {tk.subject}
                              </h3>
                              <p className="text-[11px] text-slate-500 mt-0.5 inline-flex items-center gap-1">
                                <Building2 className="w-3 h-3 text-[#9B00CC] shrink-0" />
                                <span>{tk.establishment_name || "Soporte General HDV"}</span>
                              </p>
                            </div>

                            {tk.description && (
                              <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                                {tk.description}
                              </p>
                            )}

                            <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-1.5">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditModal(tk)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#00C8D4] text-white text-[10px] font-semibold cursor-pointer hover:opacity-95"
                                >
                                  <Edit3 className="w-3 h-3" />
                                  Gestionar
                                </button>
                                {tk.establishment_id > 0 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleManualAssistProperty(
                                        tk.establishment_id,
                                        tk.establishment_name || "Propiedad"
                                      )
                                    }
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#FF0096] text-[10px] font-semibold cursor-pointer"
                                    title="Entrar manualmente en modo asistencia para esta propiedad"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    Asistir
                                  </button>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => void handleDeleteTicket(tk)}
                                className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                aria-label="Eliminar ticket"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Crear / Editar Ticket */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSaveTicket}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#00C8D4] text-white flex items-center justify-between">
              <h2 className="text-sm font-bold">
                {editingTicket ? `Gestionar Ticket ${editingTicket.code}` : "Nuevo Ticket de Soporte"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 max-h-[75vh] overflow-y-auto text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Establecimiento / Propiedad
                </label>
                <select
                  value={formEstablishmentId}
                  onChange={(e) => setFormEstablishmentId(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700"
                >
                  <option value={0}>Soporte General Plataforma HDV</option>
                  {establishments.map((est) => (
                    <option key={est.id} value={est.id}>
                      {est.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">Asunto *</label>
                <input
                  type="text"
                  required
                  value={formSubject}
                  onChange={(e) => setFormSubject(e.target.value)}
                  placeholder="Ej. Configuración de tarifas o acceso de propietario"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Categoría</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as SupportTicket["category"])}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Prioridad</label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as SupportTicket["priority"])}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700"
                  >
                    <option value="baja">Baja</option>
                    <option value="media">Media</option>
                    <option value="alta">Alta</option>
                    <option value="critica">Crítica</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Estado</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as SupportTicket["status"])}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700"
                  >
                    <option value="en_proceso">En Proceso</option>
                    <option value="solucionado">Solucionado</option>
                    <option value="cerrado">Cerrado</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Solicitante</label>
                  <input
                    type="text"
                    value={formClientName}
                    onChange={(e) => setFormClientName(e.target.value)}
                    placeholder="Nombre del contacto"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Fecha programada</label>
                  <input
                    type="date"
                    value={formScheduledDate}
                    onChange={(e) => setFormScheduledDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">Descripción</label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Detalle del requerimiento técnico..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Notas de resolución técnica
                </label>
                <textarea
                  rows={2}
                  value={formResolutionNotes}
                  onChange={(e) => setFormResolutionNotes(e.target.value)}
                  placeholder="Acciones aplicadas o seguimiento..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-[#FF0096] text-white text-xs font-bold hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {saving ? "Guardando..." : "Guardar Ticket"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default AdminSoporte;
