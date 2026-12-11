import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";

export const DEFAULT_BCV_RATE = 939.3233;
export const LOCAL_BCV_RATE_KEY = "hdv_bcv_exchange_rate_usd_ves";
export const LOCAL_BCV_SOURCE_KEY = "hdv_bcv_exchange_source";
export const LOCAL_BCV_UPDATED_KEY = "hdv_bcv_exchange_updated_at";
const LOCAL_BCV_LAST_LIVE_SYNC_KEY = "hdv_bcv_last_live_sync_ms";
const LOCAL_BCV_MIGRATION_KEY = "hdv_bcv_rate_migration_v2";
const LIVE_SYNC_TTL_MS = 30 * 60 * 1000; // 30 minutos entre sincronizaciones automáticas

function isLegacyStuckRate(val: number): boolean {
  return !Number.isFinite(val) || val <= 0 || Math.abs(val - 855.66) < 0.01 || Math.abs(val - 45.8) < 0.01;
}

function migrateLegacyBcvStorageIfNeeded(): void {
  if (typeof window === "undefined") return;
  try {
    const saved = localStorage.getItem(LOCAL_BCV_RATE_KEY);
    const parsed = saved ? parseFloat(saved) : NaN;
    const migrated = localStorage.getItem(LOCAL_BCV_MIGRATION_KEY);

    if (!migrated || isLegacyStuckRate(parsed)) {
      if (isLegacyStuckRate(parsed)) {
        localStorage.setItem(LOCAL_BCV_RATE_KEY, String(DEFAULT_BCV_RATE));
        localStorage.setItem(LOCAL_BCV_SOURCE_KEY, "BCV Oficial (bcv.org.ve)");
        localStorage.setItem(LOCAL_BCV_UPDATED_KEY, new Date().toISOString());
      }
      // Limpiar posibles filas mock atascadas en 855.66
      const mockKey = "hdv_mock_exchange_rates";
      const rawMock = localStorage.getItem(mockKey);
      if (rawMock) {
        const list = JSON.parse(rawMock);
        if (Array.isArray(list)) {
          const updated = list.map((r: any) => {
            const isUsdVes =
              (r.fromCurrency === "USD" || r.from_currency === "USD") &&
              (r.toCurrency === "VES" || r.to_currency === "VES");
            if (isUsdVes && isLegacyStuckRate(Number(r.rate))) {
              return {
                ...r,
                rate: DEFAULT_BCV_RATE,
                source: "BCV Oficial (bcv.org.ve)",
                updatedAt: new Date().toISOString(),
              };
            }
            return r;
          });
          localStorage.setItem(mockKey, JSON.stringify(updated));
        }
      }
      localStorage.setItem(LOCAL_BCV_MIGRATION_KEY, "2026-12-11");
    }
  } catch {
    // ignore storage errors
  }
}

export function getBcvExchangeRate(): number {
  migrateLegacyBcvStorageIfNeeded();
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem(LOCAL_BCV_RATE_KEY);
      if (saved) {
        const num = parseFloat(saved);
        if (!isLegacyStuckRate(num)) return num;
      }
    } catch {
      // ignore
    }
  }
  return DEFAULT_BCV_RATE;
}

export function setBcvExchangeRateLocally(rate: number, source: string = "BCV Oficial"): void {
  if (typeof window !== "undefined") {
    try {
      const cleanRate = Number(Number(rate).toFixed(4));
      const updatedAt = new Date().toISOString();
      localStorage.setItem(LOCAL_BCV_RATE_KEY, String(cleanRate));
      localStorage.setItem(LOCAL_BCV_SOURCE_KEY, source);
      localStorage.setItem(LOCAL_BCV_UPDATED_KEY, updatedAt);

      // Actualizar caché mock local si existe
      const mockKey = "hdv_mock_exchange_rates";
      const mockList = JSON.parse(localStorage.getItem(mockKey) || "[]");
      const updatedMock = (Array.isArray(mockList) ? mockList : []).map((r: any) =>
        (r.fromCurrency === "USD" || r.from_currency === "USD") &&
        (r.toCurrency === "VES" || r.to_currency === "VES")
          ? { ...r, rate: cleanRate, source, updatedAt }
          : r
      );
      if (
        !updatedMock.some(
          (r: any) =>
            (r.fromCurrency === "USD" || r.from_currency === "USD") &&
            (r.toCurrency === "VES" || r.to_currency === "VES")
        )
      ) {
        updatedMock.push({
          id: 1,
          fromCurrency: "USD",
          toCurrency: "VES",
          rate: cleanRate,
          source,
          isActive: true,
          updatedBy: "Admin Master",
          updatedAt,
        });
      }
      localStorage.setItem(mockKey, JSON.stringify(updatedMock));

      // Difundir globalmente a todas las vistas activas
      window.dispatchEvent(
        new CustomEvent("hdv_bcv_rate_changed", {
          detail: { rate: cleanRate, source, updatedAt },
        })
      );
    } catch {
      // ignore
    }
  }
}

async function persistBcvRateToSupabase(rate: number, source: string): Promise<void> {
  try {
    const cleanRate = Number(Number(rate).toFixed(4));
    await supabase
      .from("exchange_rates")
      .update({ rate: cleanRate, source, updated_at: new Date().toISOString() })
      .eq("from_currency", "USD")
      .eq("to_currency", "VES");
  } catch {
    // Fallback silencioso si la tabla no existe o RLS restringe escritura pública
  }
}

export function useBcvExchangeRate() {
  const [bcvRate, setBcvRate] = useState<number>(getBcvExchangeRate);
  const [bcvSource, setBcvSource] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem(LOCAL_BCV_SOURCE_KEY) || "BCV Oficial (bcv.org.ve)";
    }
    return "BCV Oficial (bcv.org.ve)";
  });
  const [lastUpdated, setLastUpdated] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem(LOCAL_BCV_UPDATED_KEY) || new Date().toISOString();
    }
    return new Date().toISOString();
  });
  const [loading, setLoading] = useState(false);
  const [syncingBcv, setSyncingBcv] = useState(false);

  // 1. Sincronizar tasa oficial en vivo desde /api/bcv-rate (bcv.org.ve + espejo oficial)
  const syncFromBcvOfficial = useCallback(async (forceRefresh = false): Promise<number | null> => {
    if (typeof window === "undefined") return null;

    if (!forceRefresh) {
      const lastSyncMs = Number(localStorage.getItem(LOCAL_BCV_LAST_LIVE_SYNC_KEY) || "0");
      if (Date.now() - lastSyncMs < LIVE_SYNC_TTL_MS && !isLegacyStuckRate(getBcvExchangeRate())) {
        return null;
      }
    }

    setSyncingBcv(true);
    try {
      const endpoint = forceRefresh ? "/api/bcv-rate?refresh=1" : "/api/bcv-rate";
      const res = await fetch(endpoint, { cache: forceRefresh ? "no-store" : "default" });
      if (!res.ok) return null;
      const payload: any = await res.json();
      const liveRate = Number(payload?.rate);
      const sourceLabel = String(payload?.source || "BCV Oficial (bcv.org.ve)");

      if (Number.isFinite(liveRate) && liveRate >= 100 && !isLegacyStuckRate(liveRate)) {
        const cleanRate = Number(liveRate.toFixed(4));
        localStorage.setItem(LOCAL_BCV_LAST_LIVE_SYNC_KEY, String(Date.now()));
        setBcvRate(cleanRate);
        setBcvSource(sourceLabel);
        setLastUpdated(payload?.fetchedAt || new Date().toISOString());
        setBcvExchangeRateLocally(cleanRate, sourceLabel);
        if (payload?.live) {
          void persistBcvRateToSupabase(cleanRate, sourceLabel);
        }
        return cleanRate;
      }
      return null;
    } catch {
      return null;
    } finally {
      setSyncingBcv(false);
    }
  }, []);

  // 2. Sincronizar desde Supabase (sin regresar nunca a la tasa obsoleta 855.66)
  const syncFromSupabase = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("exchange_rates")
        .select("*")
        .eq("from_currency", "USD")
        .eq("to_currency", "VES")
        .order("updated_at", { ascending: false })
        .limit(1);

      if (!error && data && data.length > 0) {
        const item = data[0];
        const rate = Number(item.rate);
        if (rate > 0 && !isLegacyStuckRate(rate)) {
          setBcvRate(rate);
          setBcvSource(item.source || "BCV Oficial");
          setLastUpdated(item.updated_at || new Date().toISOString());
          setBcvExchangeRateLocally(rate, item.source || "BCV Oficial");
          return;
        }
        // Si Supabase aún conservaba 855.66, corregir automáticamente con bcv.org.ve o 939.3233
        if (isLegacyStuckRate(rate)) {
          const live = await syncFromBcvOfficial(true);
          const target = live || DEFAULT_BCV_RATE;
          setBcvRate(target);
          setBcvExchangeRateLocally(target, "BCV Oficial (bcv.org.ve)");
          void persistBcvRateToSupabase(target, "BCV Oficial (bcv.org.ve)");
          return;
        }
      }
    } catch {
      // Fallback a sincronización oficial BCV
    }
    void syncFromBcvOfficial(false);
  }, [syncFromBcvOfficial]);

  useEffect(() => {
    void syncFromSupabase();
    void syncFromBcvOfficial(false);

    const handleCustomEvent = (e: any) => {
      if (e.detail && e.detail.rate && !isLegacyStuckRate(Number(e.detail.rate))) {
        setBcvRate(Number(e.detail.rate));
        if (e.detail.source) setBcvSource(e.detail.source);
        if (e.detail.updatedAt) setLastUpdated(e.detail.updatedAt);
      }
    };

    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key === LOCAL_BCV_RATE_KEY && e.newValue) {
        const num = parseFloat(e.newValue);
        if (!isLegacyStuckRate(num)) setBcvRate(num);
      }
    };

    window.addEventListener("hdv_bcv_rate_changed", handleCustomEvent);
    window.addEventListener("storage", handleStorageEvent);

    return () => {
      window.removeEventListener("hdv_bcv_rate_changed", handleCustomEvent);
      window.removeEventListener("storage", handleStorageEvent);
    };
  }, [syncFromSupabase, syncFromBcvOfficial]);

  const updateRate = async (newRate: number, source: string = "BCV Oficial") => {
    const cleanRate = Number(Number(newRate).toFixed(4));
    setLoading(true);
    setBcvRate(cleanRate);
    setBcvSource(source);
    setLastUpdated(new Date().toISOString());
    setBcvExchangeRateLocally(cleanRate, source);

    try {
      await persistBcvRateToSupabase(cleanRate, source);
    } finally {
      setLoading(false);
    }
  };

  const convertToBs = (amountUsd: number): number => {
    return (amountUsd || 0) * bcvRate;
  };

  const formatBs = (amountUsd: number): string => {
    const bs = convertToBs(amountUsd);
    return bs.toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  return {
    bcvRate,
    bcvSource,
    lastUpdated,
    loading,
    syncingBcv,
    updateRate,
    syncFromBcvOfficial,
    convertToBs,
    formatBs,
    refresh: syncFromSupabase,
  };
}
