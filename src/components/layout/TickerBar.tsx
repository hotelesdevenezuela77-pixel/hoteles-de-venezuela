import { useEffect, useRef, useState } from "react";
import { supabase } from "../../lib/supabase";
import { Hotel, Home, BadgeCheck } from "lucide-react";
import {
  filterPublicEstablishmentsByPreRegistration,
  findPreRegistrationReceiptForEstablishment,
  isReceiptPubliclyListed,
  resolveClientWorkflowStatus,
  syncSalesStateFromSupabase,
} from "../../lib/salesDepartmentStore";

interface EstWithRating {
  id: string | number;
  slug?: string;
  name: string;
  rating_avg?: number | null;
  isVerified?: boolean;
}

export function TickerBar() {
  const [items, setItems] = useState<EstWithRating[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const pausedRef = useRef(false);

  const fallbacks: EstWithRating[] = [
    { id: "f1", name: "Sabbia By LD Hotels", rating_avg: 5.0, isVerified: false },
    { id: "f2", name: "Waka Wená", rating_avg: 5.0, isVerified: false },
    { id: "f3", name: "Aqua Vista Posada", rating_avg: 5.0, isVerified: false },
    { id: "f4", name: "Waku Lodge", rating_avg: 5.0, isVerified: false },
    { id: "f5", name: "Campamento Canaima", rating_avg: 5.0, isVerified: false },
    { id: "f6", name: "JW Marriott Caracas", rating_avg: 4.8, isVerified: false },
    { id: "f7", name: "Meliá Caracas", rating_avg: 4.7, isVerified: false },
    { id: "f8", name: "Posada La Tortuga", rating_avg: 4.6, isVerified: false },
  ];

  useEffect(() => {
    async function fetchTopEstablishments() {
      try {
        const [salesSyncRes, estRes] = await Promise.all([
          syncSalesStateFromSupabase(),
          supabase
            .from("establishments")
            .select("id, slug, name, rating_avg, has_hdv_seal")
            .eq("status", "approved")
            .order("rating_avg", { ascending: false })
            .limit(80),
        ]);

        const { data, error } = estRes;
        if (error) throw error;
        const syncedReceipts = Array.isArray(salesSyncRes?.receipts) ? salesSyncRes.receipts : [];
        const eligibleFromDb = filterPublicEstablishmentsByPreRegistration(
          (data || []) as Array<{
            id: number;
            slug: string;
            name: string;
            rating_avg?: number | null;
            has_hdv_seal?: boolean | null;
          }>,
          syncedReceipts
        );

        if (eligibleFromDb.length > 0) {
          const mappedWithVerification: EstWithRating[] = eligibleFromDb.map((est) => {
            const matchedReceipt = findPreRegistrationReceiptForEstablishment(
              { id: est.id, slug: est.slug, name: est.name },
              syncedReceipts
            );
            const verifiedByReceipt =
              matchedReceipt !== null &&
              resolveClientWorkflowStatus(matchedReceipt) === "VERIFICADO" &&
              matchedReceipt.badges?.has_hdv_seal !== false;

            const isVerified = est.has_hdv_seal === true || verifiedByReceipt;

            return {
              id: est.id,
              slug: est.slug,
              name: est.name,
              rating_avg: est.rating_avg,
              isVerified,
            };
          });
          setItems(mappedWithVerification);
        } else {
          const fromReceipts: EstWithRating[] = syncedReceipts
            .filter(isReceiptPubliclyListed)
            .map((r) => ({
              id: r.folio,
              slug: r.establishmentSlug,
              name: r.establishmentTitle,
              rating_avg: typeof r.ratingAvg === "number" ? r.ratingAvg : null,
              isVerified:
                resolveClientWorkflowStatus(r) === "VERIFICADO" &&
                r.badges?.has_hdv_seal !== false,
            }));
          setItems(fromReceipts);
        }
      } catch (err) {
        console.warn("Error cargando establecimientos para el ticker:", err);
        setItems(fallbacks);
      }
    }

    fetchTopEstablishments();
  }, []);

  const displayItems = [...items, ...items, ...items];

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || displayItems.length === 0) return;

    const tick = () => {
      if (!pausedRef.current && el) {
        el.scrollLeft += 0.8; // Velocidad de desplazamiento
        const oneThird = el.scrollWidth / 3;
        if (el.scrollLeft >= oneThird * 2) {
          el.scrollLeft -= oneThird;
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [displayItems.length]);

  return (
    <div
      className="relative h-8 flex items-center select-none overflow-hidden ticker-gradient"
    >
      {/* Etiqueta Izquierda (Hoteles) */}
      <div
        className="absolute left-0 z-20 flex items-center h-full px-4 gap-1.5 font-bold text-white text-[11px] whitespace-nowrap"
        style={{
          background: "linear-gradient(90deg, #FF0096 85%, transparent)",
          pointerEvents: "none"
        }}
      >
        <Hotel className="w-3.5 h-3.5 text-white" />
        <span>Hoteles</span>
      </div>

      {/* Track de Scroll */}
      <div
        ref={scrollRef}
        onMouseEnter={() => { pausedRef.current = true; }}
        onMouseLeave={() => { pausedRef.current = false; }}
        style={{
          overflowX: "hidden",
          width: "100%",
          paddingLeft: "7rem",
          paddingRight: "7rem",
          display: "flex",
          alignItems: "center",
          scrollBehavior: "auto",
        }}
      >
        {displayItems.map((est, i) => (
          <span
            key={`${est.id}-${i}`}
            className="text-white text-[11px] font-semibold flex items-center gap-1.5 hover:text-yellow-200 transition-colors cursor-pointer"
            style={{ whiteSpace: "nowrap", marginLeft: "1.5rem", marginRight: "1.5rem", flexShrink: 0 }}
          >
            {est.rating_avg && (
              <span className="flex items-center gap-0.5 text-[9px] text-yellow-300">
                ★ <span className="text-white text-[10px]">{est.rating_avg.toFixed(1)}</span>
              </span>
            )}
            <span>{est.name}</span>
            {est.isVerified === true && (
              <span
                className="inline-flex items-center justify-center text-[#00C8D4]"
                title="Anfitrión Verificado · Hoteles de Venezuela"
                aria-label="Anfitrión Verificado"
              >
                <BadgeCheck className="w-3.5 h-3.5 text-[#00C8D4] drop-shadow-[0_0_4px_rgba(0,200,212,0.55)]" />
              </span>
            )}
          </span>
        ))}
      </div>

      {/* Etiqueta Derecha (Posadas) */}
      <div
        className="absolute right-0 z-20 flex items-center h-full px-4 gap-1.5 font-bold text-white text-[11px] whitespace-nowrap"
        style={{
          background: "linear-gradient(270deg, #9B00CC 85%, transparent)",
          pointerEvents: "none"
        }}
      >
        <span>Posadas</span>
        <Home className="w-3.5 h-3.5 text-white" />
      </div>
    </div>
  );
}
