import React, { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation } from "wouter";
import { supabase } from "@/lib/supabase";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  AlertTriangle,
  Anchor,
  Camera,
  CheckCircle2,
  Clock,
  Cloud,
  CloudOff,
  Compass,
  DollarSign,
  Edit3,
  ExternalLink,
  FileText,
  Fuel,
  History,
  Loader2,
  Map as MapIcon,
  MapPin,
  Mic,
  Navigation,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Route as RouteIcon,
  ShieldAlert,
  Sparkles,
  Square,
  Trash2,
  Utensils,
} from "lucide-react";
import {
  blobToDataUrl,
  clearActiveExpeditionDraft,
  compressFieldPhoto,
  deleteExpeditionGuide,
  ensureUniqueGuideSlug,
  fetchAllExpeditionGuidesAdmin,
  readActiveExpeditionDraft,
  saveActiveExpeditionDraft,
  saveExpeditionGuide,
  syncPendingExpeditionsToSupabase,
  type ActiveExpeditionDraft,
} from "@/lib/expeditionGuidesService";
import {
  DEFAULT_INTEGRITY_DISCLAIMER,
  formatExpeditionDateTime,
  formatExpeditionDuration,
  getEnvironmentLabel,
  getQuickPinCategoryMeta,
  QUICK_PIN_CATEGORIES,
  slugifyGuideText,
  type ExpeditionGuideRecord,
  type ExpeditionGuideStatus,
  type ExpeditionQuickPin,
  type QuickPinCategory,
  type RouteCoordinate,
} from "@/types/expeditionGuide";
import { ExpeditionDebriefModal } from "@/components/admin/ExpeditionDebriefModal";

const VENEZUELA_CENTER: [number, number] = [10.4806, -66.9036];

interface DestinationOption {
  slug: string;
  name: string;
  state?: string | null;
}

function getCategoryIcon(category: QuickPinCategory) {
  switch (category) {
    case "comida":
      return Utensils;
    case "gasolina":
      return Fuel;
    case "actividad_costo":
      return Sparkles;
    case "sitio_turistico":
      return Compass;
    case "via_tierra":
      return RouteIcon;
    case "marina_muelle":
      return Anchor;
    default:
      return MapPin;
  }
}

export function AdminExpedicionRutas() {
  const { user, profile, loading: authLoading } = useAuth();
  const [, nav] = useLocation();

  // Estados principales
  const [activeTab, setActiveTab] = useState<"activa" | "historial">("activa");
  const [mapType, setMapType] = useState<"streets" | "satellite">("streets");
  const [guides, setGuides] = useState<ExpeditionGuideRecord[]>([]);
  const [loadingGuides, setLoadingGuides] = useState(true);
  const [storageNotice, setStorageNotice] = useState<string | null>(null);
  const [pendingGuideIds, setPendingGuideIds] = useState<string[]>([]);
  const [pendingTagCount, setPendingTagCount] = useState(0);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const [recoverableDraft, setRecoverableDraft] = useState<ActiveExpeditionDraft | null>(null);
  const [selectedGuide, setSelectedGuide] = useState<ExpeditionGuideRecord | null>(null);
  const [destinations, setDestinations] = useState<DestinationOption[]>([]);
  const [existingEsts, setExistingEsts] = useState<any[]>([]);

  // Seguimiento GPS en vivo
  const [isTracking, setIsTracking] = useState(false);
  const [expeditionStartedAt, setExpeditionStartedAt] = useState<string | null>(null);
  const [routeCoords, setRouteCoords] = useState<RouteCoordinate[]>([]);
  const [currentLocation, setCurrentLocation] = useState<[number, number] | null>(null);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [gpsSpeed, setGpsSpeed] = useState<number | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [distanceTraveled, setDistanceTraveled] = useState(0);

  // Pines rápidos de 1 toque durante la expedición
  const [quickPins, setQuickPins] = useState<ExpeditionQuickPin[]>([]);
  const [focusedPinId, setFocusedPinId] = useState<string | null>(null);
  const [lastPinFeedback, setLastPinFeedback] = useState<string | null>(null);

  // Grabación de nota de voz corta para el último pin
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [voiceRecordingSec, setVoiceRecordingSec] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceChunksRef = useRef<Blob[]>([]);
  const voiceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const voiceTargetPinIdRef = useRef<string | null>(null);

  // Modal de cierre guiado pin por pin
  const [debriefGuide, setDebriefGuide] = useState<ExpeditionGuideRecord | null>(null);

  // Referencias Leaflet y timers
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const trackingMarkerRef = useRef<L.Marker | null>(null);
  const routePolylineRef = useRef<L.Polyline | null>(null);
  const pointsGroupRef = useRef<L.FeatureGroup | null>(null);
  const establishmentsGroupRef = useRef<L.FeatureGroup | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 1. Validación administrativa
  useEffect(() => {
    const email = (user?.email || "").toLowerCase().trim();
    const role = (profile?.role || "").toLowerCase().trim();
    const isAdmin =
      role === "admin" ||
      role === "superadmin" ||
      role === "administrator" ||
      email === "hotelesdevenezuela77@gmail.com" ||
      email === "webmasterpro177@gmail.com" ||
      email === "admin@hotelesdevenezuela.com";
    if (!authLoading && (!user || !isAdmin)) {
      nav("/hdv-acceso-llc2027");
    }
  }, [user, profile, authLoading, nav]);

  // 2. Cargar expediciones/fichas, destinos y establecimientos aprobados
  const reloadGuides = async () => {
    setLoadingGuides(true);
    const res = await fetchAllExpeditionGuidesAdmin();
    setGuides(res.guides);
    setPendingGuideIds(res.pendingGuideIds);
    setPendingTagCount(res.pendingTagCount);
    setStorageNotice(res.warning || null);
    setLoadingGuides(false);
  };

  const handleSyncPending = async (silent = false) => {
    if (isSyncing) return;
    setIsSyncing(true);
    if (!silent) setSyncFeedback(null);
    try {
      const result = await syncPendingExpeditionsToSupabase(pendingGuideIds);
      if (!silent || result.syncedGuides > 0 || result.syncedTags > 0) {
        setSyncFeedback(result.message);
      }
      await reloadGuides();
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    void reloadGuides();

    // Detectar si quedó una expedición GPS local sin finalizar (protección offline)
    const savedDraft = readActiveExpeditionDraft();
    if (savedDraft && (savedDraft.coords.length > 0 || savedDraft.quickPins.length > 0)) {
      setRecoverableDraft(savedDraft);
    }

    const onOnline = () => {
      setIsOnline(true);
      void handleSyncPending(true);
    };
    const onOffline = () => {
      setIsOnline(false);
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    supabase
      .from("destinations")
      .select("slug, name, state")
      .order("name", { ascending: true })
      .then(({ data }) => {
        if (Array.isArray(data)) {
          setDestinations(
            data
              .filter((d: any) => d?.slug && d.slug !== "multiestado")
              .map((d: any) => ({
                slug: String(d.slug).replace(/[\u200B-\u200D\uFEFF]/g, "").trim(),
                name: String(d.name || d.slug).replace(/[\u200B-\u200D\uFEFF]/g, "").trim(),
                state: d.state || null,
              }))
          );
        }
      });

    supabase
      .from("establishments")
      .select("id, name, latitude, longitude, status")
      .eq("status", "approved")
      .then(({ data }) => {
        if (Array.isArray(data)) setExistingEsts(data);
      });

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
      if (voiceTimerRef.current) clearInterval(voiceTimerRef.current);
    };
  }, []);

  // Respaldo automático local de la sesión GPS activa (sin pérdida al perder señal o recargar)
  useEffect(() => {
    if (!expeditionStartedAt && routeCoords.length === 0 && quickPins.length === 0) return;
    const started = expeditionStartedAt || new Date().toISOString();
    saveActiveExpeditionDraft({
      startedAt: started,
      updatedAt: new Date().toISOString(),
      coords: routeCoords,
      quickPins,
      distanceKm: distanceTraveled,
      elapsedSec: elapsedTime,
    });
  }, [expeditionStartedAt, routeCoords, quickPins, distanceTraveled, elapsedTime]);

  const handleResumeDraft = () => {
    if (!recoverableDraft) return;
    setExpeditionStartedAt(recoverableDraft.startedAt);
    setRouteCoords(recoverableDraft.coords);
    setQuickPins(recoverableDraft.quickPins);
    setDistanceTraveled(recoverableDraft.distanceKm);
    setElapsedTime(recoverableDraft.elapsedSec);
    if (recoverableDraft.quickPins.length > 0) {
      setFocusedPinId(recoverableDraft.quickPins[recoverableDraft.quickPins.length - 1].id);
    }
    if (recoverableDraft.coords.length > 0) {
      const last = recoverableDraft.coords[recoverableDraft.coords.length - 1];
      setCurrentLocation([last.lat, last.lng]);
    }
    setRecoverableDraft(null);
    setActiveTab("activa");
    setLastPinFeedback("Recorrido recuperado desde el respaldo local sin conexión.");
  };

  const handleDiscardDraft = () => {
    clearActiveExpeditionDraft();
    setRecoverableDraft(null);
  };

  // Fórmula Haversine (km)
  const getDistanceKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // 3. Inicialización del mapa Leaflet
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
      routePolylineRef.current = null;
      trackingMarkerRef.current = null;
    }

    const initialCenter = currentLocation || VENEZUELA_CENTER;
    const initialZoom = currentLocation ? 14 : 7;

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: initialZoom,
      zoomControl: true,
    });
    mapRef.current = map;

    if (mapType === "satellite") {
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        { attribution: "Tiles &copy; Esri" }
      ).addTo(map);
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
      ).addTo(map);
    } else {
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap",
      }).addTo(map);
    }

    pointsGroupRef.current = L.featureGroup().addTo(map);
    establishmentsGroupRef.current = L.featureGroup().addTo(map);

    // Dibujar establecimientos existentes
    existingEsts.forEach((est) => {
      if (!est.latitude || !est.longitude) return;
      const dot = L.circleMarker([Number(est.latitude), Number(est.longitude)], {
        radius: 5,
        color: "#ffffff",
        weight: 1.5,
        fillColor: "#475569",
        fillOpacity: 0.75,
      });
      dot
        .addTo(establishmentsGroupRef.current!)
        .bindPopup(
          `<strong style="font-family:sans-serif;font-size:12px;color:#334155;">${est.name}</strong>`
        );
    });

    if (activeTab === "historial" && selectedGuide) {
      drawGuideOnMap(selectedGuide);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        routePolylineRef.current = null;
        trackingMarkerRef.current = null;
      }
    };
  }, [mapType, activeTab, selectedGuide, existingEsts]);

  // Redibujar polilínea y ubicación actual en vivo
  useEffect(() => {
    if (!mapRef.current || activeTab !== "activa") return;
    const latLngs = routeCoords.map((c) => [c.lat, c.lng] as [number, number]);

    if (routePolylineRef.current) {
      routePolylineRef.current.setLatLngs(latLngs);
    } else if (latLngs.length > 0) {
      routePolylineRef.current = L.polyline(latLngs, {
        color: "#FF0096",
        weight: 5,
        opacity: 0.85,
      }).addTo(mapRef.current);
    }

    if (currentLocation) {
      const liveIcon = L.divIcon({
        className: "hdv-live-gps-dot",
        html: `<div style="position:relative;width:20px;height:20px;display:flex;align-items:center;justify-content:center;">
          <div style="position:absolute;inset:0;border-radius:9999px;background:rgba(0,200,212,0.35);"></div>
          <div style="width:12px;height:12px;border-radius:9999px;background:#00C8D4;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.25);"></div>
        </div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });
      if (trackingMarkerRef.current) {
        trackingMarkerRef.current.setLatLng(currentLocation);
      } else {
        trackingMarkerRef.current = L.marker(currentLocation, { icon: liveIcon }).addTo(
          mapRef.current
        );
      }
    }
  }, [routeCoords, currentLocation, activeTab]);

  // Redibujar pines rápidos en vivo
  useEffect(() => {
    if (!mapRef.current || !pointsGroupRef.current || activeTab !== "activa") return;
    pointsGroupRef.current.clearLayers();
    quickPins.forEach((pin, idx) => {
      const cat = getQuickPinCategoryMeta(pin.category);
      const markerIcon = L.divIcon({
        className: "hdv-quick-pin-marker",
        html: `<div style="width:26px;height:26px;border-radius:9999px;background:${cat.accentColor};border:2px solid #ffffff;color:#ffffff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(15,23,42,0.3);">${idx + 1}</div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });
      L.marker([pin.lat, pin.lng], { icon: markerIcon })
        .addTo(pointsGroupRef.current!)
        .bindPopup(
          `<div style="font-family:sans-serif;font-size:12px;color:#334155;">
            <strong>${pin.label}</strong><br/>
            <span style="color:#64748b;font-size:11px;">${cat.label} · Km ${pin.route_km.toFixed(1)}</span>
          </div>`
        );
    });
  }, [quickPins, activeTab]);

  const drawGuideOnMap = (guide: ExpeditionGuideRecord) => {
    if (!mapRef.current || !pointsGroupRef.current) return;
    pointsGroupRef.current.clearLayers();

    const coords = guide.route_data?.coords || [];
    const latLngs = coords.map((c) => [c.lat, c.lng] as [number, number]);
    if (latLngs.length > 0) {
      L.polyline(latLngs, { color: "#9B00CC", weight: 5, opacity: 0.8 }).addTo(
        pointsGroupRef.current
      );
      mapRef.current.fitBounds(L.latLngBounds(latLngs), { padding: [30, 30] });
    }

    const pins = guide.route_data?.quick_pins || [];
    pins.forEach((pin, idx) => {
      if (!pin.lat || !pin.lng) return;
      const cat = getQuickPinCategoryMeta(pin.category);
      const markerIcon = L.divIcon({
        className: "hdv-saved-pin-marker",
        html: `<div style="width:26px;height:26px;border-radius:9999px;background:${cat.accentColor};border:2px solid #ffffff;color:#ffffff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(15,23,42,0.3);">${idx + 1}</div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });
      L.marker([pin.lat, pin.lng], { icon: markerIcon })
        .addTo(pointsGroupRef.current!)
        .bindPopup(
          `<div style="font-family:sans-serif;font-size:12px;color:#334155;">
            <strong>${pin.label}</strong><br/>
            <span style="color:#64748b;font-size:11px;">${cat.label} · Km ${Number(pin.route_km || 0).toFixed(1)}</span>
          </div>`
        );
    });

    if (latLngs.length === 0 && pins.length > 0 && pins[0].lat && pins[0].lng) {
      mapRef.current.setView([pins[0].lat, pins[0].lng], 13);
    }
  };

  // 4. Iniciar Expedición GPS
  const startExpedition = () => {
    if (!navigator.geolocation) {
      alert("Tu dispositivo no soporta geolocalización GPS.");
      return;
    }

    const nowIso = new Date().toISOString();
    setRecoverableDraft(null);
    setIsTracking(true);
    setExpeditionStartedAt(nowIso);
    setRouteCoords([]);
    setQuickPins([]);
    setFocusedPinId(null);
    setDistanceTraveled(0);
    setElapsedTime(0);
    setLastPinFeedback(null);

    timerRef.current = setInterval(() => {
      setElapsedTime((prev) => prev + 1);
    }, 1000);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy, speed } = position.coords;
        const newCoord: RouteCoordinate = {
          lat: latitude,
          lng: longitude,
          timestamp: position.timestamp,
        };
        setCurrentLocation([latitude, longitude]);
        setGpsAccuracy(accuracy);
        setGpsSpeed(speed !== null ? Math.round(speed * 3.6) : 0);

        setRouteCoords((prev) => {
          if (prev.length > 0) {
            const last = prev[prev.length - 1];
            const delta = getDistanceKm(last.lat, last.lng, latitude, longitude);
            if (delta > 0.005) {
              setDistanceTraveled((d) => parseFloat((d + delta).toFixed(3)));
              return [...prev, newCoord];
            }
            return prev;
          }
          return [newCoord];
        });

        if (mapRef.current) {
          mapRef.current.setView([latitude, longitude], 15);
        }
      },
      (err) => {
        console.warn("Error señal GPS:", err.message);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  // 5. Pin Rápido de 1 toque
  const handleQuickPin = (category: QuickPinCategory) => {
    const center = mapRef.current ? mapRef.current.getCenter() : null;
    const lat = currentLocation ? currentLocation[0] : center ? center.lat : VENEZUELA_CENTER[0];
    const lng = currentLocation ? currentLocation[1] : center ? center.lng : VENEZUELA_CENTER[1];
    const catMeta = getQuickPinCategoryMeta(category);
    const nowIso = new Date().toISOString();

    const newPin: ExpeditionQuickPin = {
      id: `pin_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      category,
      label: `${catMeta.label} #${quickPins.length + 1}`,
      lat,
      lng,
      captured_at: nowIso,
      route_km: Number(distanceTraveled.toFixed(2)),
      photo_url: null,
      voice_note_url: null,
      voice_note_duration_sec: null,
      cost_reference: "",
      field_note: "",
      reviewed_in_debrief: false,
    };

    setQuickPins((prev) => [...prev, newPin]);
    setFocusedPinId(newPin.id);
    if (!expeditionStartedAt) {
      setExpeditionStartedAt(nowIso);
    }
    setLastPinFeedback(
      `Pin "${catMeta.label}" marcado a las ${new Date(nowIso).toLocaleTimeString("es-VE", {
        hour: "2-digit",
        minute: "2-digit",
      })} · Km ${distanceTraveled.toFixed(1)}`
    );
  };

  // Pin activo para captura rápida en sitio (último marcado o el seleccionado de la lista)
  const activeQuickPin = useMemo(() => {
    if (quickPins.length === 0) return null;
    if (focusedPinId) {
      const found = quickPins.find((p) => p.id === focusedPinId);
      if (found) return found;
    }
    return quickPins[quickPins.length - 1];
  }, [quickPins, focusedPinId]);

  const updateQuickPinField = (pinId: string, patch: Partial<ExpeditionQuickPin>) => {
    setQuickPins((prev) => prev.map((p) => (p.id === pinId ? { ...p, ...patch } : p)));
  };

  const handleRemoveQuickPin = (pinId: string) => {
    setQuickPins((prev) => {
      const next = prev.filter((p) => p.id !== pinId);
      if (focusedPinId === pinId) {
        setFocusedPinId(next[next.length - 1]?.id || null);
      }
      return next;
    });
  };

  const handleQuickPhotoForPin = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeQuickPin) return;
    try {
      const compressed = await compressFieldPhoto(file);
      updateQuickPinField(activeQuickPin.id, { photo_url: compressed });
      setLastPinFeedback(`Foto adjuntada a "${activeQuickPin.label}".`);
    } catch {
      alert("No se pudo comprimir la foto.");
    } finally {
      e.target.value = "";
    }
  };

  // Nota de voz corta anclada al pin seleccionado
  const handleToggleVoiceNote = async () => {
    if (!activeQuickPin) return;

    if (isRecordingVoice && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecordingVoice(false);
      if (voiceTimerRef.current) {
        clearInterval(voiceTimerRef.current);
        voiceTimerRef.current = null;
      }
      return;
    }

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      alert("Este navegador no permite grabar notas de voz.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      voiceChunksRef.current = [];
      voiceTargetPinIdRef.current = activeQuickPin.id;
      const startedMs = Date.now();

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) voiceChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const durationSec = Math.max(1, Math.round((Date.now() - startedMs) / 1000));
        const blob = new Blob(voiceChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        try {
          const dataUrl = await blobToDataUrl(blob);
          const targetId = voiceTargetPinIdRef.current;
          if (targetId) {
            setQuickPins((prev) =>
              prev.map((p) =>
                p.id === targetId
                  ? { ...p, voice_note_url: dataUrl, voice_note_duration_sec: durationSec }
                  : p
              )
            );
            setLastPinFeedback(`Nota de voz (${durationSec}s) guardada en el pin.`);
          }
        } catch {
          // ignore
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecordingVoice(true);
      setVoiceRecordingSec(0);
      voiceTimerRef.current = setInterval(() => {
        setVoiceRecordingSec((s) => {
          // Tope práctico de 45s para mantener notas cortas y ligeras
          if (s >= 44 && mediaRecorderRef.current?.state === "recording") {
            mediaRecorderRef.current.stop();
            setIsRecordingVoice(false);
            if (voiceTimerRef.current) clearInterval(voiceTimerRef.current);
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      alert("No se pudo acceder al micrófono. Verifica los permisos del navegador.");
    }
  };

  // 6. Detener expedición y abrir Cierre Guiado Pin por Pin
  const stopAndOpenDebrief = async () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (isRecordingVoice && mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
      setIsRecordingVoice(false);
    }
    setIsTracking(false);

    const recordedIso = expeditionStartedAt || new Date().toISOString();
    const dateStamp = new Date(recordedIso).toLocaleDateString("es-VE", {
      day: "2-digit",
      month: "short",
    });
    const defaultTitle = `Ruta de Expedición · ${dateStamp}`;
    const uniqueSlug = await ensureUniqueGuideSlug(
      defaultTitle,
      undefined,
      guides.map((g) => g.slug)
    );

    const draftGuide: ExpeditionGuideRecord = {
      id: crypto.randomUUID(),
      slug: uniqueSlug,
      title: defaultTitle,
      one_line_summary: "",
      status: "draft",
      destination_slug: null,
      destination_name: "",
      state_name: "",
      environment_type: quickPins.some((p) => p.category === "marina_muelle") ? "costa" : "montana",
      expedition_recorded_at: recordedIso,
      field_updated_at: null,
      distance_km: Number(distanceTraveled.toFixed(2)),
      duration_sec: elapsedTime,
      route_data: {
        start_coord: routeCoords[0]
          ? { lat: routeCoords[0].lat, lng: routeCoords[0].lng }
          : quickPins[0]
            ? { lat: quickPins[0].lat, lng: quickPins[0].lng }
            : null,
        end_coord:
          routeCoords.length > 0
            ? {
              lat: routeCoords[routeCoords.length - 1].lat,
              lng: routeCoords[routeCoords.length - 1].lng,
            }
            : null,
        coords: routeCoords,
        quick_pins: quickPins,
      },
      guide_data: {
        road_access: null,
        marina_access: null,
        stops_and_costs: [],
        practical_warning: null,
        field_comment: null,
        logistics: null,
        tags: [],
        internal_links: {},
        integrity_disclaimer: DEFAULT_INTEGRITY_DISCLAIMER,
      },
      created_by: user?.id || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setDebriefGuide(draftGuide);
  };

  // Crear ficha manual sin GPS activo
  const handleCreateManualGuide = async () => {
    const nowIso = new Date().toISOString();
    const defaultTitle = `Nueva Ruta de Campo`;
    const uniqueSlug = await ensureUniqueGuideSlug(
      `${slugifyGuideText(defaultTitle)}-${Date.now().toString(36).slice(-4)}`,
      undefined,
      guides.map((g) => g.slug)
    );

    setDebriefGuide({
      id: crypto.randomUUID(),
      slug: uniqueSlug,
      title: "",
      one_line_summary: "",
      status: "draft",
      destination_slug: null,
      destination_name: "",
      state_name: "",
      environment_type: "montana",
      expedition_recorded_at: nowIso,
      field_updated_at: null,
      distance_km: 0,
      duration_sec: 0,
      route_data: { coords: [], quick_pins: [] },
      guide_data: {
        road_access: null,
        marina_access: null,
        stops_and_costs: [],
        practical_warning: null,
        field_comment: null,
        logistics: null,
        tags: [],
        internal_links: {},
        integrity_disclaimer: DEFAULT_INTEGRITY_DISCLAIMER,
      },
      created_by: user?.id || null,
      created_at: nowIso,
      updated_at: nowIso,
    });
  };

  const handleSaveDebriefGuide = async (guideToSave: ExpeditionGuideRecord) => {
    const result = await saveExpeditionGuide(guideToSave);
    clearActiveExpeditionDraft();
    setRecoverableDraft(null);
    setExpeditionStartedAt(null);
    setRouteCoords([]);
    setQuickPins([]);
    setFocusedPinId(null);
    setDistanceTraveled(0);
    setElapsedTime(0);
    setDebriefGuide(null);
    setSelectedGuide(result.saved);
    setActiveTab("historial");
    await reloadGuides();
    if (result.persistedInSupabase) {
      setSyncFeedback(`Ficha "${result.saved.title}" guardada y sincronizada en Supabase.`);
    } else if (result.error) {
      setStorageNotice(result.error);
    }
  };

  const handleTogglePublish = async (guide: ExpeditionGuideRecord) => {
    const nextStatus: ExpeditionGuideStatus =
      guide.status === "published" ? "draft" : "published";
    const result = await saveExpeditionGuide({ ...guide, status: nextStatus });
    if (selectedGuide?.id === guide.id) setSelectedGuide(result.saved);
    await reloadGuides();
  };

  const handleDeleteGuide = async (guide: ExpeditionGuideRecord) => {
    if (!confirm(`¿Eliminar la expedición y ficha "${guide.title}"?`)) return;
    await deleteExpeditionGuide(guide.id);
    if (selectedGuide?.id === guide.id) setSelectedGuide(null);
    await reloadGuides();
  };

  const existingSlugs = useMemo(
    () => guides.filter((g) => g.id !== debriefGuide?.id).map((g) => g.slug),
    [guides, debriefGuide]
  );

  const stats = useMemo(
    () => ({
      total: guides.length,
      published: guides.filter((g) => g.status === "published").length,
      drafts: guides.filter((g) => g.status === "draft" || g.status === "review").length,
    }),
    [guides]
  );

  const pendingGuideSet = useMemo(() => new Set(pendingGuideIds), [pendingGuideIds]);
  const totalPendingSync = pendingGuideIds.length + pendingTagCount;

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#00C8D4] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-600 pb-16 font-sans">
      {/* Cabecera limpia en cian HDV */}
      <div className="bg-[#00C8D4] text-white px-4 sm:px-6 py-5 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                Expedición de Rutas GPS y Fichas de Campo
              </h1>
              <p className="text-xs text-white/90">
                Cada recorrido genera su propia ficha corta y URL única bajo /guia/... (sin límite de rutas)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCreateManualGuide()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF0096] hover:opacity-95 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nueva Ficha Manual
            </button>

            <div className="inline-flex rounded-xl bg-white/15 p-1 gap-1">
              <button
                type="button"
                onClick={() => setActiveTab("activa")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${activeTab === "activa"
                  ? "bg-white text-slate-700 shadow-2xs"
                  : "text-white hover:bg-white/10"
                  }`}
              >
                <Navigation className="w-3.5 h-3.5" />
                En Vivo (GPS)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("historial")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${activeTab === "historial"
                  ? "bg-white text-slate-700 shadow-2xs"
                  : "text-white hover:bg-white/10"
                  }`}
              >
                <History className="w-3.5 h-3.5" />
                Fichas
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        {/* Aviso obligatorio de seguridad vial */}
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 flex items-start gap-3 text-xs text-slate-600">
          <div className="w-7 h-7 rounded-lg bg-amber-500 flex items-center justify-center shrink-0 mt-0.5">
            <ShieldAlert className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="font-bold text-slate-700">Seguridad vial en expedición</p>
            <p className="mt-0.5 leading-relaxed">
              No operes la pantalla mientras conduces. Marca un <strong>Pin Rápido de 1 toque</strong> únicamente al detenerte en un lugar seguro o mediante copiloto; los detalles completos se redactan en el cierre guiado al finalizar.
            </p>
          </div>
        </div>

        {/* Barra de respaldo sin conexión y sincronización con Supabase */}
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold ${
                isOnline
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-amber-50 text-amber-700 border border-amber-200"
              }`}
            >
              {isOnline ? <Cloud className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
              {isOnline ? "En línea" : "Sin conexión (cola local activa)"}
            </span>
            <span className="text-slate-500">
              {totalPendingSync > 0
                ? `${totalPendingSync} elemento(s) pendiente(s) por sincronizar con Supabase`
                : storageNotice
                  ? "Respaldo local activo"
                  : "Sincronizado con Supabase"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {syncFeedback && (
              <span className="text-[11px] font-medium text-[#00C8D4]">{syncFeedback}</span>
            )}
            <button
              type="button"
              onClick={() => void handleSyncPending(false)}
              disabled={isSyncing || !isOnline}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00C8D4] hover:opacity-95 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
              {isSyncing ? "Sincronizando..." : "Sincronizar"}
            </button>
          </div>
        </div>

        {/* Recuperación de expedición GPS interrumpida en respaldo local */}
        {recoverableDraft && !isTracking && (
          <div className="rounded-xl border border-purple-200 bg-purple-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-2.5">
              <RotateCcw className="w-4 h-4 text-[#9B00CC] shrink-0" />
              <span>
                Tienes una expedición respaldada localmente del{" "}
                <strong>{formatExpeditionDateTime(recoverableDraft.startedAt)}</strong> (
                {recoverableDraft.distanceKm.toFixed(2)} km · {recoverableDraft.quickPins.length}{" "}
                pines).
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResumeDraft}
                className="px-3 py-1.5 rounded-lg bg-[#9B00CC] text-white font-semibold hover:opacity-95 cursor-pointer"
              >
                Retomar recorrido
              </button>
              <button
                type="button"
                onClick={handleDiscardDraft}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-700 font-semibold cursor-pointer"
              >
                Descartar
              </button>
            </div>
          </div>
        )}

        {storageNotice && (
          <div className="rounded-xl border border-cyan-200 bg-cyan-50/70 px-4 py-2.5 flex items-center gap-2.5 text-xs text-slate-600">
            <AlertTriangle className="w-4 h-4 text-[#00C8D4] shrink-0" />
            <span>{storageNotice}</span>
          </div>
        )}

        {/* Layout principal: Mapa + Panel de control o Historial */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Columna izquierda: Mapa + Telemetría / Pin Rápido */}
          <div className="lg:col-span-7 space-y-4">
            {/* Tarjeta del Mapa */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                  <MapIcon className="w-4 h-4 text-[#00C8D4]" />
                  <span>
                    {activeTab === "activa"
                      ? isTracking
                        ? "Recorrido GPS activo en tiempo real"
                        : "Mapa de expedición listo"
                      : selectedGuide
                        ? `Trazado: ${selectedGuide.title}`
                        : "Selecciona una ficha del listado para ver su ruta"}
                  </span>
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setMapType("streets")}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${mapType === "streets" ? "bg-[#00C8D4] text-white" : "text-slate-500"
                      }`}
                  >
                    Calles
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapType("satellite")}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${mapType === "satellite" ? "bg-[#00C8D4] text-white" : "text-slate-500"
                      }`}
                  >
                    Satélite
                  </button>
                </div>
              </div>

              <div ref={mapContainerRef} className="w-full h-[340px] sm:h-[400px] z-0" />

              {/* Barra de telemetría rápida */}
              {activeTab === "activa" && (
                <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 border-t border-slate-100 bg-slate-50/70 text-center">
                  <div className="p-3">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Distancia
                    </span>
                    <span className="text-base font-bold text-slate-700 tabular-nums">
                      {distanceTraveled.toFixed(2)} km
                    </span>
                  </div>
                  <div className="p-3">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Tiempo
                    </span>
                    <span className="text-base font-bold text-slate-700 tabular-nums">
                      {formatExpeditionDuration(elapsedTime)}
                    </span>
                  </div>
                  <div className="p-3">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Velocidad / Precisión
                    </span>
                    <span className="text-sm font-bold text-slate-700 tabular-nums">
                      {gpsSpeed ?? 0} km/h · {gpsAccuracy ? `±${Math.round(gpsAccuracy)}m` : "—"}
                    </span>
                  </div>
                  <div className="p-3">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Pines
                    </span>
                    <span className="text-base font-bold text-[#FF0096] tabular-nums">
                      {quickPins.length}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Controles GPS + Botonera Pin Rápido de 1 toque */}
            {activeTab === "activa" && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-700">
                      Control de Expedición y Pin Rápido (1 toque)
                    </h2>
                    <p className="text-xs text-slate-500">
                      {expeditionStartedAt
                        ? `Inicio registrado: ${formatExpeditionDateTime(expeditionStartedAt)}`
                        : "Inicia el GPS para trazar la ruta o marca pines rápidos en tus paradas"}
                    </p>
                  </div>

                  {!isTracking ? (
                    <button
                      type="button"
                      onClick={startExpedition}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00C8D4] hover:opacity-95 text-white text-xs font-bold shadow-xs cursor-pointer"
                    >
                      <Play className="w-4 h-4" />
                      Iniciar Expedición GPS
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void stopAndOpenDebrief()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF0096] hover:opacity-95 text-white text-xs font-bold shadow-xs cursor-pointer"
                    >
                      <Square className="w-4 h-4" />
                      Detener y Cierre Guiado
                    </button>
                  )}
                </div>

                {/* Grid de 6 categorías de Pin Rápido */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {QUICK_PIN_CATEGORIES.map((cat) => {
                    const Icon = getCategoryIcon(cat.key);
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => handleQuickPin(cat.key)}
                        className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-[#00C8D4] transition-all text-left cursor-pointer active:scale-[0.98]"
                      >
                        <div
                          className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                          style={{ backgroundColor: cat.accentColor }}
                        >
                          <Icon className="w-4 h-4 text-white" />
                        </div>
                        <div className="min-w-0">
                          <span className="block text-xs font-bold text-slate-700 truncate">
                            {cat.label}
                          </span>
                          <span className="block text-[10px] text-slate-400">
                            Pin en 1 toque
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Panel de captura rápida (nota, precio, foto y audio) para el pin activo */}
                {activeQuickPin && (
                  <div className="rounded-xl border border-cyan-200 bg-cyan-50/50 p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-700">
                        Pin activo: <strong>{activeQuickPin.label}</strong>
                      </span>
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        {formatExpeditionDateTime(activeQuickPin.captured_at)} · Km{" "}
                        {activeQuickPin.route_km.toFixed(1)} · {activeQuickPin.lat.toFixed(5)},{" "}
                        {activeQuickPin.lng.toFixed(5)}
                      </span>
                    </div>

                    {lastPinFeedback && (
                      <p className="text-[11px] text-slate-500">{lastPinFeedback}</p>
                    )}

                    {/* Captura rápida opcional de nota y precio referencial */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 focus-within:border-[#00C8D4]">
                        <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <input
                          type="text"
                          value={activeQuickPin.field_note || ""}
                          onChange={(e) =>
                            updateQuickPinField(activeQuickPin.id, { field_note: e.target.value })
                          }
                          placeholder="Nota rápida en sitio (opcional)"
                          className="w-full text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none bg-transparent"
                        />
                      </label>
                      <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 focus-within:border-[#00C8D4]">
                        <DollarSign className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <input
                          type="text"
                          value={activeQuickPin.cost_reference || ""}
                          onChange={(e) =>
                            updateQuickPinField(activeQuickPin.id, {
                              cost_reference: e.target.value,
                            })
                          }
                          placeholder="Precio referencial (opcional)"
                          className="w-full text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none bg-transparent"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#00C8D4] text-xs font-semibold text-slate-700 cursor-pointer">
                        <Camera className="w-3.5 h-3.5 text-[#00C8D4]" />
                        {activeQuickPin.photo_url ? "Foto lista (cambiar)" : "Adjuntar foto rápida"}
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={handleQuickPhotoForPin}
                          className="hidden"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => void handleToggleVoiceNote()}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${isRecordingVoice
                          ? "bg-[#FF0096] text-white"
                          : "bg-white border border-slate-200 hover:border-[#FF0096] text-slate-700"
                          }`}
                      >
                        <Mic className="w-3.5 h-3.5" />
                        {isRecordingVoice
                          ? `Detener audio (${voiceRecordingSec}s)`
                          : activeQuickPin.voice_note_url
                            ? `Audio listo (${activeQuickPin.voice_note_duration_sec || 0}s)`
                            : "Grabar nota de voz corta"}
                      </button>

                      {!isTracking && quickPins.length > 0 && (
                        <button
                          type="button"
                          onClick={() => void stopAndOpenDebrief()}
                          className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#9B00CC] text-white text-xs font-bold hover:opacity-95 cursor-pointer"
                        >
                          Abrir cierre guiado
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Columna derecha: Pines de la expedición en vivo O Listado ilimitado de fichas */}
          <div className="lg:col-span-5">
            {activeTab === "activa" ? (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-700">
                    Paradas registradas en ruta
                  </h2>
                  {quickPins.length > 0 && (
                    <button
                      type="button"
                      onClick={() => void stopAndOpenDebrief()}
                      className="text-xs font-semibold text-[#FF0096] hover:underline cursor-pointer"
                    >
                      Ir al cierre guiado
                    </button>
                  )}
                </div>

                {quickPins.length === 0 ? (
                  <div className="py-10 text-center space-y-2 text-xs text-slate-400">
                    <MapPin className="w-7 h-7 mx-auto text-slate-300" />
                    <p>
                      Aún no has marcado pines en esta salida. Usa los botones de 1 toque para registrar paradas con hora, km y coordenadas.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
                    {quickPins.map((pin, idx) => {
                      const cat = getQuickPinCategoryMeta(pin.category);
                      const isFocused = activeQuickPin?.id === pin.id;
                      return (
                        <li
                          key={pin.id}
                          onClick={() => setFocusedPinId(pin.id)}
                          className={`py-3 px-2 rounded-xl flex items-start gap-3 cursor-pointer transition-colors ${
                            isFocused ? "bg-cyan-50/50" : "hover:bg-slate-50"
                          }`}
                        >
                          <span
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0"
                            style={{ backgroundColor: cat.accentColor }}
                          >
                            {idx + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-slate-700 truncate">{pin.label}</p>
                            <p className="text-[11px] text-slate-400 tabular-nums">
                              {cat.label} · Km {pin.route_km.toFixed(1)} ·{" "}
                              {new Date(pin.captured_at).toLocaleTimeString("es-VE", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                            {pin.field_note && (
                              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                {pin.field_note}
                              </p>
                            )}
                            <div className="flex flex-wrap gap-1.5 mt-1">
                              {pin.cost_reference && (
                                <span className="px-2 py-0.5 rounded bg-purple-50 text-[#9B00CC] text-[10px] font-semibold">
                                  {pin.cost_reference}
                                </span>
                              )}
                              {pin.photo_url && (
                                <span className="px-2 py-0.5 rounded bg-cyan-50 text-cyan-700 text-[10px] font-semibold">
                                  Con foto
                                </span>
                              )}
                              {pin.voice_note_url && (
                                <span className="px-2 py-0.5 rounded bg-pink-50 text-[#FF0096] text-[10px] font-semibold">
                                  Audio {pin.voice_note_duration_sec || 0}s
                                </span>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveQuickPin(pin.id);
                            }}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                            aria-label="Eliminar pin"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-700">
                      Catálogo Dinámico de Expediciones
                    </h2>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      {stats.total} fichas · {stats.published} publicadas · {stats.drafts} borrador / revisión
                    </p>
                  </div>
                </div>

                {loadingGuides ? (
                  <div className="py-10 flex justify-center">
                    <Loader2 className="w-6 h-6 text-[#00C8D4] animate-spin" />
                  </div>
                ) : guides.length === 0 ? (
                  <div className="py-10 text-center space-y-2 text-xs text-slate-400">
                    <Compass className="w-8 h-8 mx-auto text-slate-300" />
                    <p>Todavía no hay expediciones registradas.</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                    {guides.map((guide) => {
                      const isSelected = selectedGuide?.id === guide.id;
                      const isPublished = guide.status === "published";
                      const isPendingCloud = pendingGuideSet.has(guide.id);
                      return (
                        <div
                          key={guide.id}
                          onClick={() => setSelectedGuide(guide)}
                          className={`rounded-xl border p-3.5 transition-all cursor-pointer space-y-2.5 ${isSelected
                            ? "border-[#00C8D4] bg-cyan-50/40"
                            : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="text-xs font-bold text-slate-700 leading-snug">
                                {guide.title}
                              </h3>
                              <p className="text-[11px] font-mono text-[#00C8D4] truncate mt-0.5">
                                /guia/{guide.slug}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {isPendingCloud && (
                                <span
                                  title="Guardada en respaldo local; pendiente de subir a Supabase"
                                  className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600"
                                >
                                  Cola local
                                </span>
                              )}
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                  isPublished
                                    ? "bg-emerald-100 text-emerald-700"
                                    : guide.status === "review"
                                      ? "bg-purple-100 text-[#9B00CC]"
                                      : "bg-amber-100 text-amber-700"
                                }`}
                              >
                                {isPublished
                                  ? "Publicada"
                                  : guide.status === "review"
                                    ? "Revisión"
                                    : "Borrador"}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatExpeditionDateTime(guide.expedition_recorded_at)}
                            </span>
                            <span>{getEnvironmentLabel(guide.environment_type)}</span>
                            <span>{guide.distance_km.toFixed(1)} km</span>
                            <span>{guide.route_data?.quick_pins?.length || 0} pines</span>
                          </div>

                          <div
                            className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => setDebriefGuide(guide)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#00C8D4] text-white text-[11px] font-semibold hover:opacity-95 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              Editar ficha
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleTogglePublish(guide)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${isPublished
                                ? "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                                : "bg-[#FF0096] text-white hover:opacity-95"
                                }`}
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              {isPublished ? "Pasar a borrador" : "Publicar"}
                            </button>

                            <a
                              href={`/guia/${guide.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#00C8D4] text-[11px] font-semibold"
                            >
                              <ExternalLink className="w-3 h-3" />
                              Abrir URL
                            </a>

                            <button
                              type="button"
                              onClick={() => void handleDeleteGuide(guide)}
                              className="ml-auto p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              aria-label="Eliminar ficha"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal de Cierre Guiado Pin por Pin */}
      {debriefGuide && (
        <ExpeditionDebriefModal
          open={Boolean(debriefGuide)}
          initialGuide={debriefGuide}
          existingSlugs={existingSlugs}
          destinations={destinations}
          currentUserId={user?.id || null}
          onClose={() => setDebriefGuide(null)}
          onSave={handleSaveDebriefGuide}
        />
      )}
    </div>
  );
}
