import React, { useState, useMemo, useEffect } from "react";
import {
  Bed,
  Users,
  Calendar,
  MessageCircle,
  CheckCircle2,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Copy,
  Check,
  User,
  Phone,
  Mail,
  FileText,
  Plus,
  Minus,
  Info,
  ArrowRight
} from "lucide-react";
import {
  normalizeRealEstablishmentRooms,
  normalizeWhatsAppPhoneForWaMe,
  getOrCreateUniqueReservationOrder,
  syncDirectOrderToOwnerModuleAsRequest,
  buildDirectWhatsAppReservationMessage,
  buildDirectWhatsAppReservationUrl,
  type RealEstablishmentRoom,
  type DirectWhatsAppReservationOrder
} from "@/lib/directWhatsAppReservation";
import { hasValidatedPreRegistration } from "@/lib/salesDepartmentStore";
import {
  isEstablishmentWhatsAppSuspended,
  handleProtectedChannelAttempt,
  OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_ES
} from "@/lib/securityAuditClient";
import {
  trackEvent,
  EstablishmentWhatsAppCaptureModal,
  recordEstablishmentWhatsAppLead
} from "@/components/layout/TrackedWhatsAppButton";
import { extractRoomC0531Choice } from "@/lib/v16UnitsCatalog";

export interface DirectWhatsAppReservationSectionProps {
  establishment: {
    id: number;
    slug: string;
    name: string;
    destination_name?: string;
    city?: string;
    state?: string;
    whatsapp?: string;
    phone?: string;
    primary_image?: string;
  };
  rawRooms: any[];
  allowOfficialPrice?: boolean;
  initialPreselectedRoomId?: string | number | null;
}

export function DirectWhatsAppReservationSection({
  establishment,
  rawRooms,
  allowOfficialPrice = false,
  initialPreselectedRoomId = null
}: DirectWhatsAppReservationSectionProps) {
  const isPreRegVerified = useMemo(() => hasValidatedPreRegistration(establishment), [establishment]);

  const realRooms: RealEstablishmentRoom[] = useMemo(
    () =>
      isPreRegVerified
        ? normalizeRealEstablishmentRooms(rawRooms, {
            allowOfficialPrice,
            fallbackImage: establishment.primary_image
          })
        : [],
    [isPreRegVerified, rawRooms, allowOfficialPrice, establishment.primary_image]
  );

  // Cantidades seleccionadas por habitación real (room.id -> cantidad)
  const [roomQuantities, setRoomQuantities] = useState<Record<string, number>>({});
  // Preferencia C05.31 elegida por el huésped por habitación (room.id -> etiqueta legible)
  const [roomBedChoicesC0531, setRoomBedChoicesC0531] = useState<Record<string, string>>({});

  // Composición de personas: Adultos, Niños y Total calculado en tiempo real
  const [adults, setAdults] = useState<number>(2);
  const [children, setChildren] = useState<number>(0);
  const totalGuests = adults + children;

  // Fechas / noches opcionales
  const [checkInDate, setCheckInDate] = useState<string>("");
  const [checkOutDate, setCheckOutDate] = useState<string>("");
  const [manualNights, setManualNights] = useState<number>(0);

  // Datos opcionales de contacto y notas del turista
  const [touristName, setTouristName] = useState<string>("");
  const [touristPhone, setTouristPhone] = useState<string>("");
  const [touristEmail, setTouristEmail] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  // Orden activa cargada con su código único tras pulsar "Reservar"
  const [activeOrder, setActiveOrder] = useState<DirectWhatsAppReservationOrder | null>(null);
  const [validationNotice, setValidationNotice] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [showCaptureModal, setShowCaptureModal] = useState<boolean>(false);

  // Estado de suspensión preventiva de canal WhatsApp (tenant_security_controls)
  const [isWaSuspended, setIsWaSuspended] = useState<boolean>(() =>
    isEstablishmentWhatsAppSuspended({
      id: establishment.id,
      slug: establishment.slug,
      name: establishment.name,
      whatsapp: establishment.whatsapp,
      phone: establishment.phone
    })
  );

  useEffect(() => {
    const syncControl = () => {
      setIsWaSuspended(
        isEstablishmentWhatsAppSuspended({
          id: establishment.id,
          slug: establishment.slug,
          name: establishment.name,
          whatsapp: establishment.whatsapp,
          phone: establishment.phone
        })
      );
    };
    syncControl();
    window.addEventListener("hdv_security_control_updated", syncControl);
    window.addEventListener("storage", syncControl);
    return () => {
      window.removeEventListener("hdv_security_control_updated", syncControl);
      window.removeEventListener("storage", syncControl);
    };
  }, [establishment]);

  // Si desde otra tarjeta de habitación se preselecciona una unidad real, inicializar su cantidad en 1
  useEffect(() => {
    if (initialPreselectedRoomId !== null && initialPreselectedRoomId !== undefined) {
      const key = String(initialPreselectedRoomId);
      const exists = realRooms.some(r => String(r.id) === key);
      if (exists) {
        setRoomQuantities(prev => ({
          ...prev,
          [key]: Math.max(1, prev[key] || 0)
        }));
      }
    }
  }, [initialPreselectedRoomId, realRooms]);

  const rawContactPhone = establishment.whatsapp || establishment.phone || "";
  const normalizedWaPhone = normalizeWhatsAppPhoneForWaMe(rawContactPhone);
  const hasValidWhatsApp = normalizedWaPhone.length >= 7 && !isWaSuspended;

  const selectedRoomItems = useMemo(() => {
    return realRooms
      .map(room => ({
        room,
        quantity: roomQuantities[String(room.id)] || 0
      }))
      .filter(item => item.quantity > 0);
  }, [realRooms, roomQuantities]);

  const totalSelectedRoomsCount = useMemo(
    () => selectedRoomItems.reduce((acc, item) => acc + item.quantity, 0),
    [selectedRoomItems]
  );

  const computedNights = useMemo(() => {
    if (checkInDate && checkOutDate) {
      const startMs = new Date(checkInDate).getTime();
      const endMs = new Date(checkOutDate).getTime();
      if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs) {
        return Math.max(1, Math.round((endMs - startMs) / 86400000));
      }
    }
    return manualNights > 0 ? manualNights : undefined;
  }, [checkInDate, checkOutDate, manualNights]);

  const handleRoomQtyChange = (room: RealEstablishmentRoom, nextQty: number) => {
    const maxAllowed =
      typeof room.availableUnits === "number" && room.availableUnits > 0
        ? room.availableUnits
        : 10;
    const clamped = Math.max(0, Math.min(maxAllowed, nextQty));
    setRoomQuantities(prev => ({
      ...prev,
      [String(room.id)]: clamped
    }));
    setValidationNotice(null);
  };

  // Paso 1: Botón "Reservar" -> Carga la solicitud de reserva con su código único (idempotente para la misma selección)
  const handleCreateOrLoadReservationOrder = () => {
    if (selectedRoomItems.length === 0) {
      setValidationNotice("Por favor, selecciona al menos 1 habitación real disponible para generar tu solicitud de reserva.");
      return;
    }

    if (adults < 1) {
      setValidationNotice("La reserva debe incluir al menos 1 adulto.");
      return;
    }

    if (checkInDate && checkOutDate && new Date(checkOutDate).getTime() <= new Date(checkInDate).getTime()) {
      setValidationNotice("La fecha de salida (Check-out) debe ser posterior a la fecha de entrada (Check-in).");
      return;
    }

    setValidationNotice(null);

    const destinationLabel = [establishment.destination_name, establishment.city, establishment.state]
      .filter(Boolean)
      .filter((v, i, arr) => arr.indexOf(v) === i)
      .join(", ");

    const c0531NotesParts = selectedRoomItems
      .map((item) => {
        const picked = roomBedChoicesC0531[String(item.room.id)];
        return picked ? `[C05.31 ${item.room.name}: ${picked}]` : "";
      })
      .filter(Boolean);
    const mergedOrderNotes = [c0531NotesParts.join(" · "), notes.trim()]
      .filter(Boolean)
      .join(" · ");

    const order = getOrCreateUniqueReservationOrder({
      establishmentId: establishment.id,
      establishmentSlug: establishment.slug,
      establishmentName: establishment.name,
      destinationLabel: destinationLabel || undefined,
      whatsappRaw: rawContactPhone,
      selectedRooms: selectedRoomItems,
      adults,
      children,
      checkInDate: checkInDate || undefined,
      checkOutDate: checkOutDate || undefined,
      nightsCount: computedNights,
      touristName: touristName || undefined,
      touristPhone: touristPhone || undefined,
      touristEmail: touristEmail || undefined,
      notes: mergedOrderNotes || undefined
    });

    setActiveOrder(order);
    void syncDirectOrderToOwnerModuleAsRequest(order);

    trackEvent("direct_reservation_order_created", establishment.id, {
      reservation_code: order.reservationCode,
      order_status: "solicitud_recibida",
      establishment_name: establishment.name,
      total_rooms: order.totalRoomsCount,
      adults: order.guests.adults,
      children: order.guests.children,
      total_guests: order.guests.totalGuests
    });
  };

  // Paso 2: Botón "WhatsApp" -> Abre el modal unificado de captura rápida (prellenado con sesión o formulario)
  const handleSendPreloadedWhatsApp = (e: React.MouseEvent) => {
    if (!activeOrder) return;

    if (isWaSuspended) {
      handleProtectedChannelAttempt({
        event: e,
        establishment: {
          id: establishment.id,
          slug: establishment.slug,
          name: establishment.name,
          whatsapp: establishment.whatsapp,
          phone: establishment.phone
        },
        unitName: activeOrder.selectedRooms.map(r => `${r.quantity}x ${r.room.name}`).join(", "),
        buttonLocation: "Reserva Directa Precargada (Detalle Hotel)",
        channelType: "whatsapp",
        targetUrl: "wa.me"
      });
      return;
    }

    const waUrl = buildDirectWhatsAppReservationUrl(activeOrder);
    if (!waUrl) {
      setValidationNotice(
        "Este establecimiento no tiene un número de WhatsApp activo configurado en este momento."
      );
      return;
    }

    setShowCaptureModal(true);
  };

  const handleConfirmPreloadedWhatsApp = ({ name, phone }: { name: string; phone: string }) => {
    if (!activeOrder) return;

    const updatedOrder: DirectWhatsAppReservationOrder = {
      ...activeOrder,
      touristName: name,
      touristPhone: phone
    };

    const waUrl = buildDirectWhatsAppReservationUrl(updatedOrder);
    if (!waUrl) return;

    setTouristName(name);
    setTouristPhone(phone);
    setActiveOrder(updatedOrder);
    setShowCaptureModal(false);

    // 1. Redirección inmediata a WhatsApp
    window.open(waUrl, "_blank", "noopener,noreferrer");

    // 2. Sincronización y analítica + IP en segundo plano
    void syncDirectOrderToOwnerModuleAsRequest(updatedOrder);
    void recordEstablishmentWhatsAppLead({
      visitorName: name,
      visitorPhone: phone,
      establishmentId: establishment.id,
      establishmentName: establishment.name,
      establishmentSlug: establishment.slug,
      whatsappNumber: updatedOrder.whatsappNormalized,
      buttonLocation: "whatsapp_establecimiento_detalle_central",
      message: buildDirectWhatsAppReservationMessage(updatedOrder)
    });
  };

  const preloadedMessagePreview = useMemo(() => {
    if (!activeOrder) return "";
    return buildDirectWhatsAppReservationMessage(activeOrder);
  }, [activeOrder]);

  const todayIso = new Date().toISOString().split("T")[0];

  // REGLA ESTRICTA DE ÁMBITO:
  // El pre-registro verificado es la única puerta de entrada oficial a Hoteles de Venezuela.
  // Si el establecimiento NO proviene del pre-registro o no tiene habitaciones reales configuradas desde allí,
  // NO renderizar el selector de habitaciones (manteniendo intacto su contacto directo estándar).
  if (!isPreRegVerified || realRooms.length === 0) {
    return null;
  }

  return (
    <section
      id="reserva-directa-whatsapp"
      className="scroll-mt-28 bg-white rounded-3xl border border-slate-200/90 p-6 md:p-8 shadow-md space-y-6 text-left"
    >
      {/* Cabecera Oficial del Módulo de Reserva Directa Precargada */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-[#00C8D4] text-white shadow-2xs">
              <Sparkles className="w-3 h-3 text-white" />
              Reserva Directa Precargada · 0% Comisiones
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
              <ShieldCheck className="w-3.5 h-3.5 text-[#FF0096]" />
              Trato Directo con {establishment.name}
            </span>
          </div>
          <h2
            className="text-2xl sm:text-3xl font-bold text-[#0f172a] leading-tight"
            style={{ fontFamily: "'Playfair Display', serif" }}
          >
            Configura tu Solicitud de Reserva Directa por WhatsApp
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-3xl">
            Selecciona entre las habitaciones reales registradas por el establecimiento, indica la cantidad de adultos y niños, genera tu <strong>código único de solicitud</strong> y envíala precargada al WhatsApp oficial de recepción. <em>Toda solicitud está sujeta a disponibilidad y confirmación directa del establecimiento.</em>
          </p>
        </div>

        {activeOrder && (
          <div className="px-4 py-3 rounded-2xl bg-[#0e011f] text-white border border-[#00C8D4]/40 flex items-center gap-3 shrink-0 shadow-lg">
            <div className="w-9 h-9 rounded-xl bg-[#00C8D4] text-white flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[9px] font-black uppercase tracking-widest text-amber-300 block">
                Solicitud Pendiente de Confirmación
              </span>
              <span className="text-sm font-mono font-black text-white">
                {activeOrder.reservationCode}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Si el establecimiento NO tiene habitaciones reales configuradas: aviso transparente sin inventar datos */}
      {realRooms.length === 0 ? (
        <div className="rounded-2xl bg-slate-50 border border-slate-200/90 p-6 sm:p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#00C8D4] text-white flex items-center justify-center mx-auto shadow-sm">
            <Bed className="w-6 h-6 text-white" />
          </div>
          <div className="max-w-lg mx-auto space-y-1.5">
            <h3 className="text-base sm:text-lg font-serif font-bold text-slate-900">
              Este establecimiento aún no tiene habitaciones individuales cargadas en su catálogo digital
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              En cumplimiento de nuestra política de transparencia (0% datos simulados), no mostramos habitaciones genéricas. Puedes comunicarte directamente con la recepción de <strong>{establishment.name}</strong> para consultar disponibilidad en tiempo real.
            </p>
          </div>
          {isWaSuspended ? (
            <div className="max-w-lg mx-auto rounded-2xl bg-amber-50 border border-amber-300 p-4 text-left">
              <p className="text-xs font-bold text-amber-950">
                {OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_ES}
              </p>
            </div>
          ) : !normalizedWaPhone ? (
            <div className="max-w-md mx-auto rounded-xl bg-slate-100 border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600">
              Este establecimiento no tiene un número de WhatsApp configurado actualmente.
            </div>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* COLUMNA IZQUIERDA (7 cols): Selección de Habitaciones Reales y Composición de Huéspedes */}
          <div className="lg:col-span-7 space-y-6">
            {/* 1. Lista de Habitaciones Reales del Establecimiento */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-[#00C8D4] text-white flex items-center justify-center text-[11px] font-black">
                    1
                  </span>
                  <span>Selecciona las Habitaciones Reales ({realRooms.length} disponibles)</span>
                </h3>
                {totalSelectedRoomsCount > 0 && (
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-[#FF0096]/10 text-[#FF0096] border border-[#FF0096]/25">
                    {totalSelectedRoomsCount}{" "}
                    {totalSelectedRoomsCount === 1 ? "habitación seleccionada" : "habitaciones seleccionadas"}
                  </span>
                )}
              </div>

              <div className="space-y-3">
                {realRooms.map(room => {
                  const qty = roomQuantities[String(room.id)] || 0;
                  const isSelected = qty > 0;

                  return (
                    <div
                      key={String(room.id)}
                      className={`rounded-2xl border p-4 transition-all ${
                        isSelected
                          ? "bg-cyan-50/40 border-[#00C8D4] ring-1 ring-[#00C8D4]/30 shadow-sm"
                          : "bg-slate-50/70 border-slate-200/90 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm sm:text-base font-serif font-bold text-slate-900">
                              {room.name}
                            </h4>
                            {room.codeOrNumber && (
                              <span className="px-2 py-0.5 rounded-md bg-slate-200/80 text-slate-800 text-[10px] font-mono font-bold">
                                Cód. {room.codeOrNumber}
                              </span>
                            )}
                            {typeof room.pricePerNight === "number" && (
                              <span className="px-2.5 py-0.5 rounded-full bg-[#FF0096] text-white text-[11px] font-black">
                                ${room.pricePerNight} {room.currency || "USD"} / noche
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 font-semibold">
                            {typeof room.capacity === "number" && (
                              <span className="inline-flex items-center gap-1">
                                <Users className="w-3.5 h-3.5 text-[#00C8D4]" />
                                Capacidad: {room.capacity} {room.capacity === 1 ? "persona" : "personas"}
                              </span>
                            )}
                            {room.bedsSummary && (
                              <span className="inline-flex items-center gap-1">
                                <Bed className="w-3.5 h-3.5 text-[#FF0096]" />
                                {room.bedsSummary}
                              </span>
                            )}
                            {typeof room.sizeM2 === "number" && (
                              <span className="text-slate-500">{room.sizeM2} m²</span>
                            )}
                            {typeof room.availableUnits === "number" && (
                              <span className="text-emerald-700 font-bold">
                                ({room.availableUnits} {room.availableUnits === 1 ? "unidad" : "unidades"})
                              </span>
                            )}
                          </div>

                          {/* C05.31 Preferencia elegible por el huésped si la habitación/recámara la habilita */}
                          {(() => {
                            const rawMatch = (rawRooms || []).find(
                              (r: any) => String(r?.id) === String(room.id)
                            );
                            const c0531 = rawMatch ? extractRoomC0531Choice(rawMatch) : null;
                            if (!c0531?.enabled) return null;
                            const picked = roomBedChoicesC0531[String(room.id)] || "";
                            return (
                              <div className="pt-2 space-y-1.5">
                                <span className="text-[10px] font-black uppercase tracking-wider text-[#008f99] block">
                                  C05.31 · Elige tu configuración de camas{c0531.recamaraContext ? ` (${c0531.recamaraContext})` : ""}:
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                  {[c0531.labelTwoSingles, c0531.labelOneDouble].map((optLabel) => (
                                    <button
                                      key={optLabel}
                                      type="button"
                                      onClick={() =>
                                        setRoomBedChoicesC0531((prev) => ({
                                          ...prev,
                                          [String(room.id)]: optLabel,
                                        }))
                                      }
                                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                                        picked === optLabel
                                          ? "bg-[#FF0096] text-white border-[#FF0096]"
                                          : "bg-white text-slate-700 border-slate-200 hover:border-[#00C8D4]"
                                      }`}
                                    >
                                      {optLabel}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            );
                          })()}

                          {room.description && (
                            <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2">
                              {room.description}
                            </p>
                          )}
                        </div>

                        {/* Controles de cantidad por habitación real */}
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          <button
                            type="button"
                            onClick={() => handleRoomQtyChange(room, qty - 1)}
                            disabled={qty <= 0}
                            className="w-9 h-9 rounded-xl bg-white border border-slate-300 hover:border-[#00C8D4] disabled:opacity-40 flex items-center justify-center text-slate-800 cursor-pointer transition-colors"
                            aria-label={`Disminuir cantidad de ${room.name}`}
                          >
                            <Minus className="w-4 h-4" />
                          </button>

                          <div className="w-12 text-center">
                            <span className="text-sm font-black text-slate-900 block leading-none">
                              {qty}
                            </span>
                            <span className="text-[9px] font-bold uppercase text-slate-400">
                              {qty === 1 ? "unidad" : "unid."}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRoomQtyChange(room, qty + 1)}
                            className="w-9 h-9 rounded-xl bg-[#00C8D4] hover:bg-[#00b2bd] text-white flex items-center justify-center cursor-pointer transition-colors shadow-2xs"
                            aria-label={`Aumentar cantidad de ${room.name}`}
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 2. Composición de Personas (Adultos, Niños y Total) + Fechas/Noches */}
            <div className="rounded-2xl bg-slate-50 border border-slate-200/90 p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-[#FF0096] text-white flex items-center justify-center text-[11px] font-black">
                    2
                  </span>
                  <span>Composición de Huéspedes & Fechas</span>
                </h3>
                <span className="px-3 py-1 rounded-full bg-[#0e011f] text-white text-xs font-black">
                  Total de personas: {totalGuests} ({adults} {adults === 1 ? "adulto" : "adultos"}
                  {children > 0 ? `, ${children} ${children === 1 ? "niño" : "niños"}` : ", 0 niños"})
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Adultos */}
                <div className="bg-white rounded-xl border border-slate-200 p-3 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400 block">
                      Adultos
                    </span>
                    <span className="text-sm font-black text-slate-900">
                      {adults} {adults === 1 ? "Adulto" : "Adultos"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAdults(prev => Math.max(1, prev - 1))}
                      className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-800 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdults(prev => Math.min(30, prev + 1))}
                      className="w-7 h-7 rounded-lg bg-[#00C8D4] text-white flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Niños */}
                <div className="bg-white rounded-xl border border-slate-200 p-3 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400 block">
                      Niños
                    </span>
                    <span className="text-sm font-black text-slate-900">
                      {children} {children === 1 ? "Niño" : "Niños"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setChildren(prev => Math.max(0, prev - 1))}
                      className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-800 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setChildren(prev => Math.min(20, prev + 1))}
                      className="w-7 h-7 rounded-lg bg-[#FF0096] text-white flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Total de Personas (Calculado automáticamente) */}
                <div className="bg-[#0e011f] text-white rounded-xl p-3 flex flex-col justify-center">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#00C8D4] block">
                    Total Personas
                  </span>
                  <span className="text-base font-black text-white">
                    {totalGuests} {totalGuests === 1 ? "Huésped" : "Huéspedes"}
                  </span>
                </div>
              </div>

              {/* Fechas opcionales (Check-in / Check-out / Noches) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                    Fecha Entrada (Opcional)
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      min={todayIso}
                      value={checkInDate}
                      onChange={e => setCheckInDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#00C8D4]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                    Fecha Salida (Opcional)
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      min={checkInDate || todayIso}
                      value={checkOutDate}
                      onChange={e => setCheckOutDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#00C8D4]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                    Noches Estimadas
                  </label>
                  <select
                    value={computedNights || 0}
                    onChange={e => setManualNights(Number(e.target.value))}
                    disabled={Boolean(checkInDate && checkOutDate)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#00C8D4] cursor-pointer disabled:bg-slate-100"
                  >
                    <option value={0}>Sin especificar</option>
                    {[1, 2, 3, 4, 5, 6, 7, 10, 14].map(n => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? "noche" : "noches"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Datos de contacto y notas opcionales */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                    Tu Nombre (Opcional)
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={touristName}
                      onChange={e => setTouristName(e.target.value)}
                      placeholder="Ej. María Pérez"
                      className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#00C8D4]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                    Tu WhatsApp / Teléfono (Opcional)
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={touristPhone}
                      onChange={e => setTouristPhone(e.target.value)}
                      placeholder="Ej. 0414-0000000"
                      className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#00C8D4]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                    Tu Correo (Opcional)
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={touristEmail}
                      onChange={e => setTouristEmail(e.target.value)}
                      placeholder="correo@ejemplo.com"
                      className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#00C8D4]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                  Notas o Requerimientos Especiales (Opcional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Ej. Hora estimada de llegada, requerimiento de planta baja, paseo a los cayos..."
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#00C8D4] resize-none"
                />
              </div>

              {validationNotice && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 flex items-center gap-2">
                  <Info className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{validationNotice}</span>
                </div>
              )}

              {/* BOTÓN 1: RESERVAR -> Carga la solicitud de reserva con código único */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleCreateOrLoadReservationOrder}
                  className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] hover:opacity-95 text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2.5"
                >
                  <FileText className="w-4 h-4 text-white" />
                  <span>
                    {activeOrder
                      ? "Actualizar / Recargar Solicitud de Reserva"
                      : "Reservar (Cargar Solicitud con Código Único)"}
                  </span>
                  <ArrowRight className="w-4 h-4 text-white" />
                </button>
              </div>
            </div>
          </div>

          {/* COLUMNA DERECHA (5 cols): Orden de Reserva Cargada con Código Único y Botón de WhatsApp Precargado */}
          <div className="lg:col-span-5">
            <div
              className="rounded-3xl p-6 text-white shadow-xl space-y-5 border border-white/10"
              style={{ background: "linear-gradient(135deg, #0e011f 0%, #1a0533 100%)" }}
            >
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#00C8D4] block">
                    PASO FINAL · SUJETA A CONFIRMACIÓN DEL ANFITRIÓN
                  </span>
                  <h3
                    className="text-lg font-bold !text-white mt-0.5"
                    style={{ fontFamily: "'Playfair Display', serif" }}
                  >
                    Solicitud de Reserva Directa
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase bg-amber-500/20 text-amber-300 border border-amber-400/30">
                  Estado: Solicitud
                </span>
              </div>

              {!activeOrder ? (
                <div className="py-10 px-4 text-center space-y-3 bg-white/5 rounded-2xl border border-white/10">
                  <div className="w-12 h-12 rounded-2xl bg-[#00C8D4]/20 border border-[#00C8D4]/40 text-[#00C8D4] flex items-center justify-center mx-auto">
                    <Bed className="w-6 h-6" />
                  </div>
                  <p className="text-xs font-bold text-white">
                    Aún no has cargado tu solicitud de reserva
                  </p>
                  <p className="text-[11px] text-white/70 leading-relaxed">
                    1. Elige la cantidad en las habitaciones reales del listado izquierdo.<br />
                    2. Ajusta el número de adultos y niños.<br />
                    3. Pulsa <strong>“Reservar”</strong> para generar tu código único de solicitud y habilitar el envío precargado por WhatsApp.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Aviso explícito de Solicitud sujeta a disponibilidad y confirmación */}
                  <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/30 text-[11px] text-amber-200 leading-snug flex items-start gap-2">
                    <Info className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <span>
                      <strong>Solicitud sujeta a disponibilidad:</strong> Esta orden se registra en el módulo del propietario como <strong>Solicitud Pendiente</strong> y solo pasa a Reserva Oficial cuando el establecimiento confirme disponibilidad.
                    </span>
                  </div>

                  {/* Código único de orden con opción de copiar */}
                  <div className="p-4 rounded-2xl bg-white/10 border border-[#00C8D4]/40 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-widest text-[#00C8D4] block">
                        Código Único de Solicitud
                      </span>
                      <span className="text-lg font-mono font-black text-white">
                        {activeOrder.reservationCode}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(activeOrder.reservationCode);
                        setCopiedCode(true);
                        setTimeout(() => setCopiedCode(false), 2000);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer border border-white/15"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-300">Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#00C8D4]" />
                          <span>Copiar Código</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Resumen estructurado de la orden */}
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2.5 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="text-white/70">Establecimiento:</span>
                      <strong className="text-white text-right">{activeOrder.establishmentName}</strong>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-white/70">Habitaciones seleccionadas:</span>
                      <strong className="text-[#00C8D4]">
                        {activeOrder.totalRoomsCount}{" "}
                        {activeOrder.totalRoomsCount === 1 ? "unidad" : "unidades"}
                      </strong>
                    </div>
                    <div className="space-y-1 pt-1 border-t border-white/10">
                      {activeOrder.selectedRooms.map(item => (
                        <div
                          key={String(item.room.id)}
                          className="flex items-center justify-between text-[11px] text-white/90"
                        >
                          <span>
                            • {item.quantity}x {item.room.name}
                          </span>
                          {typeof item.room.pricePerNight === "number" && (
                            <span className="font-mono text-[#00C8D4]">
                              ${item.room.pricePerNight} {item.room.currency || "USD"}/noche
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between gap-2 pt-1.5 border-t border-white/10">
                      <span className="text-white/70">Huéspedes:</span>
                      <strong className="text-white">
                        {activeOrder.guests.totalGuests} personas ({activeOrder.guests.adults} adultos,{" "}
                        {activeOrder.guests.children} niños)
                      </strong>
                    </div>
                    {(activeOrder.checkInDate || activeOrder.checkOutDate || activeOrder.nightsCount) && (
                      <div className="flex justify-between gap-2 pt-1.5 border-t border-white/10">
                        <span className="text-white/70">Estancia:</span>
                        <strong className="text-white text-right">
                          {activeOrder.checkInDate && activeOrder.checkOutDate
                            ? `${activeOrder.checkInDate} → ${activeOrder.checkOutDate}`
                            : ""}
                          {activeOrder.nightsCount
                            ? ` (${activeOrder.nightsCount} ${
                                activeOrder.nightsCount === 1 ? "noche" : "noches"
                              })`
                            : ""}
                        </strong>
                      </div>
                    )}
                  </div>

                  {/* Vista previa del mensaje precargado que recibirá el hotel */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-black uppercase tracking-wider text-white/70 block">
                      Vista Previa del Mensaje Precargado para WhatsApp:
                    </span>
                    <pre className="p-3.5 rounded-2xl bg-[#080112]/90 border border-white/10 text-[11px] font-mono text-slate-200 whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed">
                      {preloadedMessagePreview}
                    </pre>
                  </div>

                  {/* BOTÓN 2: WHATSAPP -> Envía la solicitud precargada al WhatsApp real del establecimiento */}
                  {isWaSuspended ? (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={handleSendPreloadedWhatsApp}
                        className="w-full py-3.5 px-5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
                      >
                        <ShieldAlert className="w-4 h-4" />
                        <span>WhatsApp en Pausa Preventiva (Ver Aviso)</span>
                      </button>
                      <div className="p-3 rounded-xl bg-amber-500/20 border border-amber-400/40 text-[11px] font-semibold text-amber-200 leading-snug">
                        {OFFICIAL_WHATSAPP_SUSPENDED_NOTICE_ES}
                      </div>
                    </div>
                  ) : !hasValidWhatsApp ? (
                    <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 text-xs font-semibold text-amber-300 text-center">
                      Este establecimiento no tiene un número de WhatsApp configurado actualmente. Puedes copiar el código y mensaje de tu solicitud arriba.
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSendPreloadedWhatsApp}
                      className="w-full py-4 px-6 rounded-2xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-xl transition-all cursor-pointer flex items-center justify-center gap-2.5 hover:scale-[1.01]"
                    >
                      <MessageCircle className="w-5 h-5 fill-current text-white" />
                      <span>Enviar Solicitud Precargada por WhatsApp</span>
                    </button>
                  )}

                  <p className="text-[11px] text-white/70 text-center leading-snug">
                    Si reabres o reenvías esta misma solicitud, se conservará el código{" "}
                    <strong className="text-[#00C8D4] font-mono">{activeOrder.reservationCode}</strong>.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <EstablishmentWhatsAppCaptureModal
        open={showCaptureModal}
        onClose={() => setShowCaptureModal(false)}
        establishmentName={establishment.name}
        initialName={touristName}
        initialPhone={touristPhone}
        onConfirm={handleConfirmPreloadedWhatsApp}
      />
    </section>
  );
}
