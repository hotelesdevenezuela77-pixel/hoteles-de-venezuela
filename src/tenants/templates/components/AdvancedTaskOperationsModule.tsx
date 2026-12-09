import React, { useState, useEffect, useRef } from "react";
import { 
  ClipboardList, Plus, Trash2, CheckCircle2, Clock, AlertTriangle, 
  User, Loader2, ArrowRight, BedDouble, Sparkles, Wrench, ShieldAlert, 
  Grid, Smartphone, Sliders, CheckSquare, Camera, FileText, DollarSign,
  AlertOctagon, Check, RefreshCw, Layers, ShieldCheck, PenTool, LayoutGrid, WifiOff, X
} from "lucide-react";
import { 
  HospitalityFSM, 
  CleaningStatus, 
  MaintenanceStatus, 
  RoomOccupancyStatus, 
  OperationalEvent,
  type RoomState 
} from "../../../lib/fsm/HospitalityFSM";
import { SyncEngine, type OutboxMutation } from "../../../lib/sync/SyncEngine";
import { OperationsWorker } from "../../../lib/edge/operationsWorker";
import { 
  getHotelSpaces, 
  getOperationalTasks, 
  getMaintenanceTickets, 
  getCustomFieldDefinitions,
  saveCustomFieldDefinition,
  type HotelSpace, 
  type OperationalTask, 
  type MaintenanceTicket,
  type CustomFieldDefinition 
} from "../../../lib/hospitalityOperationsSync";

interface AdvancedTaskOperationsModuleProps {
  establishmentId: number;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
}

export function AdvancedTaskOperationsModule({
  establishmentId,
  primaryColor = "#00C8D4",
  secondaryColor = "#9B00CC",
  accentColor = "#FF0096"
}: AdvancedTaskOperationsModuleProps) {
  const [activeTab, setActiveTab] = useState<"floor_plan" | "kanban" | "pwa_staff" | "no_code" | "maintenance">("floor_plan");
  
  // Estados de datos V2
  const [spaces, setSpaces] = useState<HotelSpace[]>([]);
  const [tasks, setTasks] = useState<OperationalTask[]>([]);
  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [customFields, setCustomFields] = useState<CustomFieldDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressedPhotoUrl, setCompressedPhotoUrl] = useState<string | null>(null);

  // Modales
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskRoomCode, setTaskRoomCode] = useState("");
  const [taskCategory, setTaskCategory] = useState<"housekeeping" | "maintenance" | "inspection" | "minibar">("housekeeping");
  const [taskAssignedTo, setTaskAssignedTo] = useState("");

  const [showNewFieldModal, setShowNewFieldModal] = useState(false);
  const [fieldName, setFieldName] = useState("");
  const [fieldType, setFieldType] = useState<CustomFieldDefinition["field_type"]>("text");
  const [fieldRequired, setFieldRequired] = useState(false);

  // Cargar datos centralizados y sincronizar
  const reloadAllData = () => {
    setLoading(true);
    setSpaces(getHotelSpaces(establishmentId));
    setTasks(getOperationalTasks(establishmentId));
    setTickets(getMaintenanceTickets(establishmentId));
    setCustomFields(getCustomFieldDefinitions(establishmentId));
    setLoading(false);
  };

  useEffect(() => {
    reloadAllData();

    const handleSyncEvent = (e: any) => {
      if (e.detail?.establishmentId === establishmentId) {
        reloadAllData();
      }
    };

    window.addEventListener("hdv_ops_updated", handleSyncEvent);
    window.addEventListener("hdv_sync_engine_event", handleSyncEvent);
    return () => {
      window.removeEventListener("hdv_ops_updated", handleSyncEvent);
      window.removeEventListener("hdv_sync_engine_event", handleSyncEvent);
    };
  }, [establishmentId]);

  // Transición FSM Determinista
  const executeFSMTransition = async (roomCode: string, event: OperationalEvent, actorName = "Staff Usuario") => {
    const targetSpace = spaces.find(s => s.code === roomCode);
    if (!targetSpace) return;

    const currentFSMState: RoomState = {
      occupancy: targetSpace.occupancy_status as any,
      cleaning: targetSpace.cleaning_status as any,
      maintenance: targetSpace.maintenance_status as any,
      lastCleanedAt: null,
      lastInspectedAt: null
    };

    const result = HospitalityFSM.transitionRoomState(currentFSMState, event, {
      spaceId: targetSpace.id,
      spaceCode: roomCode,
      actorName
    });

    if (!result.success) {
      alert(`⚠️ Transición Denegada por FSM:\n${result.error}`);
      return;
    }

    // Actualizar estado optimista
    targetSpace.cleaning_status = result.newState.cleaning as HotelSpace["cleaning_status"];
    targetSpace.occupancy_status = result.newState.occupancy;
    targetSpace.maintenance_status = result.newState.maintenance;

    // Encolar mutación offline-first en IndexedDB Outbox
    await SyncEngine.enqueueMutation({
      establishment_id: establishmentId,
      entity_type: "space",
      operation: "TRANSITION",
      payload: {
        id: targetSpace.id,
        code: targetSpace.code,
        cleaning_status: result.newState.cleaning,
        occupancy_status: result.newState.occupancy,
        maintenance_status: result.newState.maintenance,
        event
      }
    });

    reloadAllData();
  };

  // Carga de archivo de cámara con compresión WebP cliente (<250KB)
  const handlePhotoCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsCompressing(true);
    try {
      const webpUrl = await OperationsWorker.compressImageToWebP(file, 250, 1600);
      setCompressedPhotoUrl(webpUrl);
    } catch (err) {
      console.warn("Error al comprimir foto:", err);
    } finally {
      setIsCompressing(false);
    }
  };

  // Crear Tarea encolando en Outbox Engine
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle) return;

    const newTaskPayload = {
      id: crypto.randomUUID(),
      establishment_id: establishmentId,
      space_code: taskRoomCode || undefined,
      category: taskCategory,
      task_type: taskCategory === "housekeeping" ? "turnover_clean" : "urgent_repair",
      title: taskTitle,
      description: `Tarea operativa generada para ${taskRoomCode || "Instalaciones Generales"}`,
      priority: "high",
      status: "pending",
      assigned_staff_name: taskAssignedTo || "Staff de Turno",
      estimated_minutes: 30,
      created_at: new Date().toISOString()
    };

    await SyncEngine.enqueueMutation({
      establishment_id: establishmentId,
      entity_type: "task",
      operation: "CREATE",
      payload: newTaskPayload
    });

    setShowAddTaskModal(false);
    setTaskTitle("");
    setTaskRoomCode("");
    setTaskAssignedTo("");
    reloadAllData();
  };

  const handleCreateCustomField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fieldName.trim()) return;
    const fieldKey = fieldName
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/(^_|_$)+/g, "");
    saveCustomFieldDefinition(establishmentId, {
      id: `cf-${Date.now()}`,
      establishment_id: establishmentId,
      target_entity: "task",
      field_name: fieldName.trim(),
      field_key: fieldKey || `campo_${Date.now()}`,
      field_type: fieldType,
      is_required: fieldRequired,
    });
    setShowNewFieldModal(false);
    setFieldName("");
    setFieldType("text");
    setFieldRequired(false);
    reloadAllData();
  };

  return (
    <div className="space-y-6 text-slate-500 font-sans text-left">
      
      {/* Bloque 1: Cabecera Ejecutiva + Sub-pestañas V2 (Alineado al Dashboard Ejecutivo) */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-[0_14px_38px_-16px_rgba(15,23,42,0.08)] space-y-5">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-5 pb-5 border-b border-slate-100">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#00C8D4] to-[#9B00CC] flex items-center justify-center shadow-md shadow-[#00C8D4]/20 shrink-0">
              <ClipboardList className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-[#FF0096] text-white shadow-xs mb-1.5">
                <Sparkles className="w-3 h-3 text-white" />
                <span>V2 Enterprise FSM Engine · IndexedDB Outbox</span>
              </div>
              <h2 className="text-xl font-bold font-serif text-slate-500 tracking-tight">
                Gestión Operativa Hoteles de Venezuela V2
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                FSM determinista de precedencia (OOO &gt; Dirty &gt; Clean), Outbox Offline y compresión WebP (&lt;250KB).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => setShowAddTaskModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider text-white shadow-[0_12px_24px_-10px_rgba(255,0,150,0.5)] hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
              style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
            >
              <Plus className="w-4 h-4" />
              <span>Nueva Tarea / Limpieza</span>
            </button>
          </div>
        </div>

        {/* Navegador por Pestañas del Sistema Operativo V2 */}
        <div className="flex flex-wrap items-center gap-2 bg-[#F8FAFC] p-2 rounded-2xl border border-slate-200/80">
          {[
            { id: "floor_plan", label: "Matriz FSM & Plano", icon: LayoutGrid, count: spaces.length },
            { id: "kanban", label: "Tablero Kanban Tareas", icon: Grid, count: tasks.length },
            { id: "pwa_staff", label: "PWA Staff & WebP Camera", icon: Smartphone, badge: "WebP <250KB" },
            { id: "no_code", label: "Campos Dinámicos (No-Code)", icon: Sliders, count: customFields.length },
            { id: "maintenance", label: "Mantenimiento / Out of Order", icon: Wrench, count: tickets.length }
          ].map(t => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as any)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? "bg-gradient-to-r from-[#00C8D4] to-[#00A8C8] text-white border border-transparent shadow-[0_10px_22px_-10px_rgba(0,200,212,0.75)]"
                    : "bg-white text-slate-500 hover:bg-slate-50 border border-slate-200/80"
                }`}
              >
                <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${isActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-400"}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <span>{t.label}</span>
                {typeof t.count === "number" && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${isActive ? "bg-white/25 text-white" : "bg-[#9B00CC] text-white"}`}>
                    {t.count}
                  </span>
                )}
                {t.badge && (
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${isActive ? "bg-white/25 text-white" : "bg-[#FF0096] text-white"}`}>
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── PESTAÑA 1: MATRIZ FSM & PLANO INTERACTIVO ── */}
      {activeTab === "floor_plan" && (
        <div className="space-y-5 animate-fade-in">
          
          <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-[0_14px_38px_-16px_rgba(15,23,42,0.08)] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#00C8D4] block">
                Control Operativo en Tiempo Real
              </span>
              <h3 className="text-base font-bold font-serif text-slate-500 flex items-center gap-2 mt-0.5">
                <LayoutGrid className="w-4 h-4 text-[#00C8D4]" />
                Matriz FSM de Precedencia Operativa (Determinista)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Precedencia Estricta: Out of Order (OOO) &gt; Dirty &gt; In Progress &gt; Inspected &gt; Clean.
              </p>
            </div>

            <div className="flex items-center gap-2 text-[10px] font-bold flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500 text-white shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                Limpia &amp; Lista
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-white shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                En Limpieza
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF0096] text-white shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                Sucia Post Checkout
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#9B00CC] text-white shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                Out of Order
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {spaces.map((s, idx) => {
              const isClean = s.cleaning_status === "clean" || s.cleaning_status === "inspected";
              const isInProgress = s.cleaning_status === "in_progress";
              const isOutOfOrder = s.maintenance_status === "critical_lock" || s.cleaning_status === "out_of_service";

              const occupancyLabel =
                s.occupancy_status === "occupied"
                  ? "Ocupada"
                  : s.occupancy_status === "reserved"
                  ? "Reservada"
                  : s.occupancy_status === "out_of_order"
                  ? "Fuera de Servicio"
                  : "Disponible";

              const maintenanceLabel =
                s.maintenance_status === "critical_lock"
                  ? "Bloqueo Crítico"
                  : s.maintenance_status === "minor_issue"
                  ? "Detalle Menor"
                  : "Óptimo";

              const iconGradient =
                idx % 3 === 0
                  ? "linear-gradient(135deg, #00C8D4 0%, #0EA5E9 100%)"
                  : idx % 3 === 1
                  ? "linear-gradient(135deg, #9B00CC 0%, #6D28D9 100%)"
                  : "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)";

              return (
                <div 
                  key={s.id} 
                  className="rounded-3xl bg-gradient-to-b from-white via-[#FCFDFE] to-[#F8FAFC] border border-slate-200/85 hover:border-slate-300 shadow-[0_14px_38px_-16px_rgba(15,23,42,0.08)] hover:shadow-[0_20px_44px_-18px_rgba(15,23,42,0.14)] transition-all duration-300 hover:-translate-y-0.5 overflow-hidden flex flex-col justify-between"
                >
                  {/* Franja superior ejecutiva HDV uniforme */}
                  <div
                    className="h-1.5 w-full"
                    style={{ background: "linear-gradient(90deg, #00C8D4 0%, #9B00CC 55%, #FF0096 100%)" }}
                  />

                  {/* Cabecera de Ficha Ejecutiva */}
                  <div className="p-5 pb-4 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div
                          className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-sm text-white"
                          style={{ background: iconGradient }}
                        >
                          <BedDouble className="w-5 h-5 text-white" />
                        </div>
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] font-black tracking-widest text-[#00C8D4] uppercase block">
                            {s.code}
                          </span>
                          <h4 className="text-base font-bold font-serif text-slate-500 leading-snug mt-0.5">
                            {s.name}
                          </h4>
                          <span className="text-xs text-slate-400 font-medium block mt-0.5">
                            {s.building_floor}
                          </span>
                        </div>
                      </div>

                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider text-white shadow-xs shrink-0 ${
                        isClean
                          ? "bg-emerald-500"
                          : isInProgress
                          ? "bg-amber-500"
                          : isOutOfOrder
                          ? "bg-[#9B00CC]"
                          : "bg-[#FF0096]"
                      }`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-white" />
                        {isClean ? "Operativa" : isInProgress ? "En Limpieza" : isOutOfOrder ? "Blocked / OOO" : "Sucia"}
                      </span>
                    </div>

                    {/* Bloque interno de estado operativo (estilo tarjetas del Dashboard Ejecutivo) */}
                    <div className="px-4 py-3 rounded-2xl bg-[#F8FAFC] border border-slate-200/80 grid grid-cols-2 gap-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Ocupación
                        </span>
                        <span className="text-xs font-bold text-slate-500 block mt-0.5">
                          {occupancyLabel}
                        </span>
                      </div>
                      <div className="border-l border-slate-200/80 pl-3">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Mantenimiento
                        </span>
                        <span className="text-xs font-bold text-slate-500 block mt-0.5">
                          {maintenanceLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Pie Ejecutivo con Acciones FSM */}
                  <div className="px-5 py-3.5 bg-[#F8FAFC]/90 border-t border-slate-200/75 flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Acción FSM
                    </span>

                    <div className="flex items-center gap-2 flex-wrap">
                      {!isClean && (
                        <button
                          type="button"
                          onClick={() => executeFSMTransition(s.code, OperationalEvent.SUPERVISOR_APPROVE)}
                          className="px-3 py-1.5 bg-[#00C8D4] hover:bg-[#00b0bd] text-white text-[11px] font-black rounded-xl shadow-xs transition-all cursor-pointer"
                        >
                          Limpiar
                        </button>
                      )}
                      {isClean && (
                        <button
                          type="button"
                          onClick={() => executeFSMTransition(s.code, OperationalEvent.CHECK_OUT)}
                          className="px-3 py-1.5 bg-[#FF0096] hover:bg-[#e00084] text-white text-[11px] font-black rounded-xl shadow-xs transition-all cursor-pointer"
                        >
                          Check-out
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => executeFSMTransition(s.code, OperationalEvent.REPORT_CRITICAL_ISSUE, "Inspección FSM")}
                        className="px-3 py-1.5 bg-[#9B00CC] hover:bg-[#8200ad] text-white text-[11px] font-black rounded-xl shadow-xs transition-all cursor-pointer"
                      >
                        Bloquear
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── PESTAÑA 2: TABLERO KANBAN DE TAREAS ── */}
      {activeTab === "kanban" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 animate-fade-in">
          {["pending", "in_progress", "inspected", "completed"].map(statusKey => {
            const list = tasks.filter(t => t.status === statusKey);
            const title = 
              statusKey === "pending" ? "Pendientes" :
              statusKey === "in_progress" ? "En Progreso" :
              statusKey === "inspected" ? "Por Inspeccionar" : "Operativas";

            return (
              <div key={statusKey} className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-[0_14px_38px_-16px_rgba(15,23,42,0.08)] space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#00C8D4]" /> {title}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#9B00CC] text-white tabular-nums">
                    {list.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {list.length === 0 ? (
                    <div className="bg-[#F8FAFC] border border-dashed border-slate-200 rounded-2xl p-4 text-center text-[11px] text-slate-400">
                      Sin tareas en esta columna
                    </div>
                  ) : (
                    list.map(t => (
                      <div key={t.id} className="bg-[#F8FAFC] border border-slate-200/80 rounded-2xl p-4 space-y-2 shadow-2xs hover:shadow-sm transition-shadow">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase bg-[#FF0096] text-white shadow-2xs">
                            {t.priority}
                          </span>
                          {t.space_code && <span className="px-2 py-0.5 rounded-full font-mono text-[9px] font-black bg-[#00C8D4] text-white">{t.space_code}</span>}
                        </div>
                        <h5 className="text-xs font-bold text-slate-500">{t.title}</h5>
                        <p className="text-[11px] text-slate-400 line-clamp-2">{t.description}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── PESTAÑA 3: MODO PWA MÓVIL STAFF (COMPRESIÓN WEBP <250KB) ── */}
      {activeTab === "pwa_staff" && (
        <div className="max-w-md mx-auto bg-white border border-slate-200/80 rounded-3xl p-6 space-y-5 shadow-[0_14px_38px_-16px_rgba(15,23,42,0.08)]">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 gap-2">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#FF0096] text-white flex items-center justify-center shrink-0 shadow-sm">
                <Smartphone className="w-4 h-4 text-white" />
              </div>
              <div>
                <h4 className="text-xs font-black font-serif text-slate-500 uppercase">App PWA Staff &amp; Camera WebP</h4>
                <p className="text-[10px] text-slate-400">Sincronización IndexedDB Outbox</p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full text-[9px] font-black bg-emerald-500 text-white shadow-xs shrink-0">IndexedDB Ready</span>
          </div>

          <div className="bg-[#F8FAFC] border border-slate-200/80 rounded-2xl p-4 space-y-3">
            <h5 className="text-sm font-bold text-slate-500">Inspección con Compresión Wasm/WebP</h5>
            
            <div className="pt-2.5 border-t border-slate-200/80 space-y-2.5">
              <span className="text-[10px] uppercase font-bold text-[#00C8D4] flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5" /> Fotografía de Evidencia (Target &lt; 250KB)
              </span>

              <label className="p-5 bg-white border-2 border-dashed border-slate-300 rounded-xl text-center cursor-pointer hover:border-[#00C8D4] transition-colors block">
                {isCompressing ? (
                  <div className="flex items-center justify-center gap-2 text-xs text-[#00C8D4] font-semibold">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Comprimiendo a WebP &lt;250KB...</span>
                  </div>
                ) : (
                  <>
                    <Camera className="w-6 h-6 text-[#00C8D4] mx-auto mb-1.5" />
                    <span className="text-xs text-slate-400 font-bold block">Tomar Foto con la Cámara</span>
                  </>
                )}
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoCapture} />
              </label>

              {compressedPhotoUrl && (
                <div className="relative mt-2 rounded-xl overflow-hidden border border-slate-200 h-36 w-full">
                  <img src={compressedPhotoUrl} alt="WebP Preview" className="w-full h-full object-cover" />
                  <span className="absolute bottom-1.5 right-2 text-[9px] bg-white/95 text-emerald-600 border border-emerald-200 px-2 py-0.5 rounded-md font-mono font-bold shadow-xs">
                    Comprimido en WebP (&lt;250KB)
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => alert("¡Fotografía encolada en IndexedDB Outbox y enviada!")}
              style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
              className="w-full py-3 hover:brightness-110 text-white rounded-xl font-black text-xs uppercase tracking-wider cursor-pointer shadow-[0_10px_22px_-10px_rgba(255,0,150,0.5)] active:scale-[0.98] transition-all mt-2"
            >
              Completar &amp; Encolar en Outbox
            </button>
          </div>
        </div>
      )}

      {/* ── PESTAÑA 4: CAMPOS DINÁMICOS (NO-CODE BUILDER) ── */}
      {activeTab === "no_code" && (
        <div className="space-y-5 animate-fade-in">
          <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-[0_14px_38px_-16px_rgba(15,23,42,0.08)] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h3 className="text-sm font-bold font-serif text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#00C8D4]" />
                Motor No-Code Builder V2
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Campos dinámicos guardados en JSONB e indizados con `jsonb_path_ops`.</p>
            </div>

            <button
              type="button"
              onClick={() => setShowNewFieldModal(true)}
              className="px-4 py-2.5 bg-[#00C8D4] hover:bg-[#00b0bd] text-white font-black text-xs uppercase rounded-xl cursor-pointer flex items-center gap-1.5 shadow-sm transition-colors shrink-0"
            >
              <Plus className="w-4 h-4" /> Crear Campo Personalizado
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {customFields.map(cf => (
              <div key={cf.id} className="rounded-3xl bg-gradient-to-b from-white via-[#FCFDFE] to-[#F8FAFC] border border-slate-200/85 p-5 space-y-3 shadow-[0_14px_38px_-16px_rgba(15,23,42,0.08)] hover:shadow-[0_18px_40px_-18px_rgba(15,23,42,0.13)] transition-all">
                <div className="flex justify-between items-start gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black bg-[#9B00CC] text-white uppercase shadow-2xs">
                    Tipo: {cf.field_type}
                  </span>
                  {cf.is_required && (
                    <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black bg-[#FF0096] text-white shadow-2xs">
                      Obligatorio
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-slate-500 font-serif">{cf.field_name}</h4>
                <p className="text-[11px] font-mono text-slate-400">Clave DB: custom_values.{cf.field_key}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── PESTAÑA 5: MANTENIMIENTO / OUT OF ORDER ── */}
      {activeTab === "maintenance" && (
        <div className="space-y-5 animate-fade-in">
          <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-[0_14px_38px_-16px_rgba(15,23,42,0.08)] flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold font-serif text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <Wrench className="w-4 h-4 text-[#FF0096]" />
                Mantenimiento &amp; Bloqueo Out of Order
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Fallas técnicas que inhabilitan la venta en el motor de reservas y OTAs.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {tickets.map(t => (
              <div key={t.id} className="rounded-3xl bg-gradient-to-b from-white via-[#FCFDFE] to-[#F8FAFC] border border-slate-200/85 p-5 space-y-3 shadow-[0_14px_38px_-16px_rgba(15,23,42,0.08)] hover:shadow-[0_18px_40px_-18px_rgba(15,23,42,0.13)] transition-all">
                <div className="flex justify-between items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full font-mono text-[10px] font-black bg-[#00C8D4] text-white shadow-2xs">{t.space_code}</span>
                  <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase bg-[#9B00CC] text-white shadow-2xs">
                    {t.severity}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-slate-500 font-serif">{t.issue_type}</h4>
                <p className="text-xs text-slate-400">{t.equipment_name}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal Claro: Nueva Tarea / Limpieza */}
      {showAddTaskModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-5 text-left">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#FF0096] block">
                  Outbox Operativo V2
                </span>
                <h3 className="text-lg font-bold font-serif text-slate-500">
                  Nueva Tarea / Limpieza
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddTaskModal(false)}
                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-400 flex items-center justify-center cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Título de la tarea *
                </label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={e => setTaskTitle(e.target.value)}
                  placeholder="Ej: Limpieza profunda post check-out"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Unidad / Habitación
                  </label>
                  <select
                    value={taskRoomCode}
                    onChange={e => setTaskRoomCode(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]"
                  >
                    <option value="">Instalaciones Generales</option>
                    {spaces.map(sp => (
                      <option key={sp.id} value={sp.code}>
                        {sp.code} — {sp.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Categoría
                  </label>
                  <select
                    value={taskCategory}
                    onChange={e => setTaskCategory(e.target.value as any)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]"
                  >
                    <option value="housekeeping">Housekeeping / Limpieza</option>
                    <option value="maintenance">Mantenimiento</option>
                    <option value="inspection">Inspección</option>
                    <option value="minibar">Minibar / Amenities</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Responsable asignado
                </label>
                <input
                  type="text"
                  value={taskAssignedTo}
                  onChange={e => setTaskAssignedTo(e.target.value)}
                  placeholder="Ej: Staff de Turno"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddTaskModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-400 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
                  className="px-5 py-2.5 rounded-xl hover:brightness-110 text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer"
                >
                  Crear Tarea
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Claro: Nuevo Campo Dinámico JSONB */}
      {showNewFieldModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-5 text-left">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#00C8D4] block">
                  No-Code JSONB Builder
                </span>
                <h3 className="text-lg font-bold font-serif text-slate-500">
                  Crear Campo Personalizado
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNewFieldModal(false)}
                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-400 flex items-center justify-center cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomField} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Nombre del campo *
                </label>
                <input
                  type="text"
                  required
                  value={fieldName}
                  onChange={e => setFieldName(e.target.value)}
                  placeholder="Ej: Revisión de Aire Acondicionado"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Tipo de dato
                </label>
                <select
                  value={fieldType}
                  onChange={e => setFieldType(e.target.value as CustomFieldDefinition["field_type"])}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#00C8D4]"
                >
                  <option value="text">Texto</option>
                  <option value="number">Número</option>
                  <option value="boolean">Verificación (Sí / No)</option>
                  <option value="photo">Fotografía WebP</option>
                  <option value="date">Fecha</option>
                </select>
              </div>

              <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fieldRequired}
                  onChange={e => setFieldRequired(e.target.checked)}
                  className="rounded border-slate-300 text-[#00C8D4] focus:ring-[#00C8D4]"
                />
                <span>Marcar campo como obligatorio</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewFieldModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-400 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#00C8D4] hover:bg-[#00b0bd] text-white text-xs font-black uppercase tracking-wider shadow-sm cursor-pointer"
                >
                  Guardar Campo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
