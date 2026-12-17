import React, { useState, useEffect, useRef } from "react";
import { useTenant } from "../../tenantContext";
import { createTenantClient } from "../../lib/supabaseTenant";
import {
  createClientUuid,
  isTableUnavailable,
  markTableUnavailableIfMissing,
  resolvePersistableEstablishmentId,
} from "@/lib/ownerPersistence";
import { 
  Coffee, Utensils, Compass, Sparkles, Plus, Minus, 
  ShoppingCart, Receipt, CheckCircle, AlertTriangle, Loader2 
} from "lucide-react";

interface POSItem {
  id: string;
  name: string;
  category: "comida" | "bebida" | "actividad" | "spa";
  price: number;
  description: string;
}

interface CartItem {
  item: POSItem;
  quantity: number;
}

// Menú de consumos de alta gama disponibles para el Complejo Premium / Club
const POS_MENU_ITEMS: POSItem[] = [
  { id: "p1", name: "Langosta a la Parrilla Roques", category: "comida", price: 45, description: "Langosta fresca del día con mantequilla de ajo y yuca frita." },
  { id: "p2", name: "Ceviche de Mero Tropical", category: "comida", price: 24, description: "Con mango, cilantro, cebolla morada y chips de plátano." },
  { id: "p3", name: "Cóctel Fucsia Sunset", category: "bebida", price: 12, description: "Ron premium venezolano, fucsia de pitahaya y toque de cian de curaçao." },
  { id: "p4", name: "Ron Carúpano Legendario 21 Años (Copa)", category: "bebida", price: 18, description: "Copa de ron ultra-premium nacional servido con hielo tallado." },
  { id: "p5", name: "Excursión en Yate a Cayo de Agua", category: "actividad", price: 150, description: "Tour privado de día completo con snorkel y almuerzo incluido." },
  { id: "p6", name: "Masaje Relajante Piedras Volcánicas", category: "spa", price: 80, description: "Sesión de 60 minutos con aceites esenciales orgánicos." }
];

export function POSModule({ customConfig }: { customConfig?: any }) {
  let tenantConfig: any = null;
  try {
    const ctx = useTenant();
    tenantConfig = ctx?.config || null;
  } catch (e) {
    // Si se llama fuera de TenantProvider (ej: OwnerDashboard)
  }

  const config = customConfig || tenantConfig || {
    establishment_id: 81,
    slug: "hostal-entre-2-aguas",
    name: "Hostal Entre 2 Aguas",
    template: "boutique",
    domain: "hostalentre2aguas.com",
    branding: { primary_color: "#FF0096", secondary_color: "#9B00CC", accent_color: "#00C8D4", font_title: "Playfair Display", font_body: "Montserrat" },
    modules: { reservas: true, pos: true, tareas: true, cms: true, analiticas: true },
    contact: { phone: "", email: "", whatsapp: "", instagram: "" }
  };
  const [cart, setCart] = useState<CartItem[]>([]);
  const [roomNumber, setRoomNumber] = useState("");
  const [guestName, setGuestName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [recentCharges, setRecentCharges] = useState<any[]>([]);
  const [loadingCharges, setLoadingCharges] = useState(true);
  const resolvedEstIdRef = useRef<number | null>(null);

  const localKey = `hdv_pos_charges_${config.establishment_id}`;

  const readLocalCharges = (targetEstId: number) => {
    try {
      const scoped = JSON.parse(localStorage.getItem(localKey) || "[]");
      const legacy = JSON.parse(localStorage.getItem("hdv_mock_pos_charges") || "[]").filter(
        (c: any) =>
          Number(c.establishment_id) === Number(config.establishment_id) ||
          Number(c.establishment_id) === Number(targetEstId)
      );
      const mergedMap = new Map<string, any>();
      for (const item of [...(Array.isArray(scoped) ? scoped : []), ...(Array.isArray(legacy) ? legacy : [])]) {
        const key = String(item?.id ?? `${item?.created_at}-${item?.room_number}`);
        if (!mergedMap.has(key)) {
          mergedMap.set(key, {
            ...item,
            total_amount: Number(item?.total_amount || 0),
          });
        }
      }
      return Array.from(mergedMap.values())
        .sort((a: any, b: any) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
        .slice(0, 5);
    } catch {
      return [];
    }
  };

  // Cargar cargos recientes del POS
  const loadRecentCharges = async () => {
    try {
      setLoadingCharges(true);
      const realEstId = await resolvePersistableEstablishmentId({
        establishmentId: Number(config.establishment_id),
        establishmentSlug: config.slug,
        establishmentName: config.name,
      });
      resolvedEstIdRef.current = realEstId;

      if (!realEstId || isTableUnavailable("pos_charges")) {
        setRecentCharges(readLocalCharges(Number(config.establishment_id)));
        return;
      }

      const tenantClient = createTenantClient(realEstId);
      const { data, error } = await tenantClient
        .from("pos_charges")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5);

      if (error || !data) {
        markTableUnavailableIfMissing("pos_charges", error);
        setRecentCharges(readLocalCharges(realEstId));
      } else {
        const normalized = data.map((row: any) => ({
          ...row,
          total_amount: Number(row.total_amount || 0),
        }));
        setRecentCharges(normalized);
        localStorage.setItem(localKey, JSON.stringify(normalized));
      }
    } catch {
      setRecentCharges(readLocalCharges(Number(config.establishment_id)));
    } finally {
      setLoadingCharges(false);
    }
  };

  useEffect(() => {
    void loadRecentCharges();
  }, [config.establishment_id, config.slug, config.name]);

  const addToCart = (item: POSItem) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.item.id === item.id);
      if (existing) {
        return prev.map((i) =>
          i.item.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { item, quantity: 1 }];
    });
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.item.id === itemId);
      if (existing && existing.quantity > 1) {
        return prev.map((i) =>
          i.item.id === itemId ? { ...i, quantity: i.quantity - 1 } : i
        );
      }
      return prev.filter((i) => i.item.id !== itemId);
    });
  };

  const totalCartPrice = cart.reduce((acc, curr) => acc + curr.item.price * curr.quantity, 0);

  const handleChargeToRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0 || !roomNumber || !guestName) {
      alert("Por favor ingrese la habitación, el huésped y añada ítems al carrito.");
      return;
    }

    setIsSubmitting(true);

    const chargeDetails = cart.map((i) => `${i.item.name} (x${i.quantity})`).join(", ");
    const chargeId = createClientUuid();
    const nowIso = new Date().toISOString();

    try {
      const realEstId =
        resolvedEstIdRef.current ??
        (await resolvePersistableEstablishmentId({
          establishmentId: Number(config.establishment_id),
          establishmentSlug: config.slug,
          establishmentName: config.name,
        }));
      resolvedEstIdRef.current = realEstId;

      const chargePayload = {
        id: chargeId,
        room_number: roomNumber.trim(),
        guest_name: guestName.trim(),
        details: chargeDetails,
        total_amount: Number(totalCartPrice.toFixed(2)),
        currency: "USD",
        status: "charged_to_room",
        items_json: cart,
      };

      let savedRemotely = false;
      if (realEstId && !isTableUnavailable("pos_charges")) {
        const tenantClient = createTenantClient(realEstId);
        const { error } = await tenantClient.from("pos_charges").insert(chargePayload);
        if (error) {
          markTableUnavailableIfMissing("pos_charges", error);
          console.warn("[Club POS] Respaldo local activado mientras se sincroniza 'pos_charges':", error);
        } else {
          savedRemotely = true;
        }
      }

      const nextRecord = {
        ...chargePayload,
        establishment_id: realEstId ?? config.establishment_id,
        created_at: nowIso,
      };

      const existingScoped = readLocalCharges(realEstId ?? Number(config.establishment_id));
      const nextList = [nextRecord, ...existingScoped.filter((c: any) => String(c.id) !== chargeId)].slice(0, 20);
      localStorage.setItem(localKey, JSON.stringify(nextList));
      setRecentCharges(nextList.slice(0, 5));

      setSuccess(true);
      setCart([]);
      setRoomNumber("");
      setGuestName("");
      setTimeout(() => {
        setSuccess(false);
        if (savedRemotely) {
          void loadRecentCharges();
        }
      }, 3000);

    } catch (err) {
      console.error("Error al procesar cargo POS:", err);
      alert("Hubo un error de comunicación con el Core central.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const categoryIcons = {
    comida: <Utensils className="w-4 h-4 text-white" />,
    bebida: <Coffee className="w-4 h-4 text-white" />,
    actividad: <Compass className="w-4 h-4 text-white" />,
    spa: <Sparkles className="w-4 h-4 text-white" />
  };

  const categoryColors = {
    comida: "bg-[#00C8D4]", // Cian
    bebida: "bg-[#FF0096]", // Magenta
    actividad: "bg-[#9B00CC]", // Púrpura
    spa: "bg-emerald-500" // Verde
  };

  return (
    <div id="pos" className="bg-white border border-slate-200/90 rounded-[28px] p-6 md:p-8 text-slate-500 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.12)] text-left">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 pb-6 border-b border-slate-200/80">
        <div>
          <span className="inline-flex items-center px-3 py-0.5 rounded-full text-[10px] tracking-widest font-black bg-[#FF0096] text-white uppercase shadow-xs mb-2">
            MÓDULO PREMIUM INTEGRADO
          </span>
          <h3 className="text-2xl font-bold font-serif text-slate-500">Punto de Venta Club POS</h3>
          <p className="text-slate-400 text-xs mt-1">
            Simulador de consumos de alta gama para cargos directos a la suite.
          </p>
        </div>
        <div
          className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-white shadow-sm shrink-0"
          style={{ background: "linear-gradient(135deg, #9B00CC 0%, #6D28D9 100%)" }}
        >
          <ShoppingCart className="w-4 h-4 text-white" />
          <span className="text-xs font-bold text-white/90">Carrito:</span>
          <span className="text-xs font-black text-white tabular-nums">${totalCartPrice} USD</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Catálogo de Productos/Servicios */}
        <div className="lg:col-span-7 space-y-4">
          <h4 className="text-xs uppercase font-extrabold tracking-widest text-slate-400 mb-3">
            Menú de Experiencias y Consumos
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {POS_MENU_ITEMS.map((item) => (
              <div 
                key={item.id} 
                className="bg-[#F8FAFC] border border-slate-200/90 hover:border-[#00C8D4] rounded-2xl p-4 transition-all duration-200 flex flex-col justify-between shadow-2xs hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    {/* Caja unicolor sólida con vector blanco */}
                    <div className={`p-2 rounded-xl ${categoryColors[item.category]} flex items-center justify-center shadow-xs`}>
                      {categoryIcons[item.category]}
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-[#00C8D4] text-white shadow-2xs tabular-nums">${item.price} USD</span>
                  </div>
                  <h5 className="text-xs font-bold font-serif text-slate-500 line-clamp-1">{item.name}</h5>
                  <p className="text-slate-400 text-[11px] mt-1 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => addToCart(item)}
                  className="mt-4 w-full py-2 bg-[#00C8D4] hover:bg-[#00b0bd] text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1 shadow-xs transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Agregar
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Facturación y Cargo a Habitación */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#F8FAFC] border border-slate-200/90 rounded-2xl p-5 space-y-4">
            <h4 className="text-xs uppercase font-extrabold tracking-widest text-[#FF0096] flex items-center gap-2">
              <Receipt className="w-4 h-4" /> Resumen de Cuenta
            </h4>

            {success ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center py-8">
                <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2 animate-bounce" />
                <h5 className="text-sm font-bold text-slate-500">Cargo Registrado</h5>
                <p className="text-slate-400 text-[11px] mt-1">
                  Los consumos han sido vinculados a la suite de forma exitosa.
                </p>
              </div>
            ) : (
              <form onSubmit={handleChargeToRoom} className="space-y-4">
                {/* Ítems del Carrito */}
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {cart.length === 0 ? (
                    <p className="text-[11px] text-slate-400 text-center py-6">
                      El carrito de consumos está vacío.
                    </p>
                  ) : (
                    cart.map(({ item, quantity }) => (
                      <div key={item.id} className="flex items-center justify-between text-xs bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-2xs">
                        <div className="max-w-[65%]">
                          <p className="font-bold text-slate-500 line-clamp-1">{item.name}</p>
                          <p className="text-slate-400 text-[10px]">${item.price} USD x {quantity}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id)}
                            className="p-1.5 rounded-lg bg-[#FF0096] hover:bg-[#e00084] text-white cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-black text-slate-500 px-1.5 tabular-nums">{quantity}</span>
                          <button
                            type="button"
                            onClick={() => addToCart(item)}
                            className="p-1.5 rounded-lg bg-[#00C8D4] hover:bg-[#00b0bd] text-white cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="border-t border-slate-200/80 pt-4 space-y-3">
                  <div>
                    <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1.5">
                      Número de Habitación / Suite
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. Suite 501"
                      value={roomNumber}
                      onChange={(e) => setRoomNumber(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-500 placeholder-slate-400 focus:outline-none focus:border-[#00C8D4]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1.5">
                      Nombre del Huésped Titular
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. Carlos Mendoza"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-500 placeholder-slate-400 focus:outline-none focus:border-[#00C8D4]"
                    />
                  </div>
                </div>

                <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-200/80">
                  <span className="text-xs font-bold text-slate-400">Total a Cargar:</span>
                  <span className="px-3 py-0.5 rounded-full text-xs font-black bg-[#FF0096] text-white tabular-nums">${totalCartPrice} USD</span>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || cart.length === 0}
                  style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
                  className="w-full py-3 text-white text-xs font-black uppercase tracking-widest rounded-xl hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-md"
                >
                  {isSubmitting ? "Procesando cargo..." : "Cargar a Habitación"}
                </button>
              </form>
            )}
          </div>

          {/* Historial de Cargos Recientes (Aislamiento Lógico del Tenant) */}
          <div className="space-y-3">
            <h5 className="text-[10px] uppercase font-extrabold tracking-wider text-slate-400">
              Últimos cargos al Complejo (Seguridad Lógica)
            </h5>
            {loadingCharges ? (
              <div className="flex justify-center py-4">
                <Loader2 className="w-5 h-5 text-[#00C8D4] animate-spin" />
              </div>
            ) : recentCharges.length === 0 ? (
              <p className="text-[11px] text-slate-400 italic">No hay cargos de POS registrados para este establecimiento.</p>
            ) : (
              <div className="space-y-2">
                {recentCharges.map((charge) => (
                  <div 
                    key={charge.id} 
                    className="bg-[#F8FAFC] border border-slate-200/80 rounded-xl p-3 text-[11px] flex justify-between items-center"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="font-bold text-slate-500">{charge.room_number || "Suite"}</span>
                        <span className="text-slate-300">|</span>
                        <span className="text-slate-400 truncate max-w-[120px]">{charge.guest_name}</span>
                      </div>
                      <p className="text-slate-400 text-[10px] line-clamp-1">{charge.details}</p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full font-black bg-[#00C8D4] text-white text-[10px] shrink-0 tabular-nums">${charge.total_amount} USD</span>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
