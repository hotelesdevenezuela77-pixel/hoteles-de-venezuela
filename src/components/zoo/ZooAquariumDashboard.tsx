import React, { useEffect, useState } from "react";
import {
  Activity,
  BookOpen,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  Leaf,
  Loader2,
  MapPin,
  PawPrint,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Waves,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { formatSafeBlogDate } from "@/lib/blogDate";
import {
  extractThemeParkZooMetadata,
  saveThemeParkZooMetadata,
  THEME_PARK_ZOO_BADGES,
  THEME_PARK_ZOO_ESTADO_META,
  THEME_PARK_ZOO_GESTION_LABELS,
  THEME_PARK_ZOO_SUBTIPO_LABELS,
  THEME_PARK_ZOO_SUGGESTED_HIGHLIGHTS,
  type ThemeParkZooEstadoOperativo,
  type ThemeParkZooGestion,
  type ThemeParkZooMetadata,
  type ThemeParkZooSubtipo,
} from "@/types/zooAquarium";

interface ZooAquariumDashboardProps {
  establishment?: {
    id: number;
    name: string;
    slug?: string;
    category_name?: string;
    destination_name?: string;
    address?: string;
    phone?: string;
    whatsapp?: string;
    description?: string;
    hours?: string;
    category_metadata?: unknown;
  } | null;
  onSwitchToTraditionalDashboard?: () => void;
}

interface GalleryPhoto {
  id?: number;
  image_url: string;
  is_primary?: boolean;
}

interface BlogCandidate {
  id: number;
  slug: string;
  title: string;
  featured_image?: string | null;
  published_at?: string | null;
  created_at?: string | null;
}

export const ZooAquariumDashboard: React.FC<ZooAquariumDashboardProps> = ({
  establishment,
  onSwitchToTraditionalDashboard,
}) => {
  const estId = establishment?.id || 0;
  const estName = establishment?.name || "Zoológico / Acuario / Parque Temático";
  const estSlug = establishment?.slug || "";

  const [activeTab, setActiveTab] = useState<"perfil" | "destacados" | "galeria" | "reportajes">("perfil");
  const [meta, setMeta] = useState<ThemeParkZooMetadata>(() =>
    extractThemeParkZooMetadata(establishment)
  );
  const [description, setDescription] = useState(establishment?.description || "");
  const [hours, setHours] = useState(establishment?.hours || meta.horario_referencial || "");
  const [whatsapp, setWhatsapp] = useState(establishment?.whatsapp || establishment?.phone || "");
  const [address, setAddress] = useState(establishment?.address || "");

  const [newHighlightInput, setNewHighlightInput] = useState("");
  const [newBadgeInput, setNewBadgeInput] = useState("");
  const [newPhotoUrl, setNewPhotoUrl] = useState("");
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [blogPosts, setBlogPosts] = useState<BlogCandidate[]>([]);
  const [blogSearch, setBlogSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "info"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    async function loadSuiteData() {
      setLoading(true);
      try {
        const [estRes, imgRes, blogRes] = await Promise.all([
          estId > 0 && estId < 900000
            ? supabase
                .from("establishments")
                .select("id, slug, description, hours, whatsapp, phone, address, category_metadata")
                .eq("id", estId)
                .maybeSingle()
            : Promise.resolve({ data: null, error: null }),
          estId > 0 && estId < 900000
            ? supabase
                .from("establishment_images")
                .select("id, image_url, is_primary")
                .eq("establishment_id", estId)
                .order("is_primary", { ascending: false })
            : Promise.resolve({ data: [], error: null }),
          supabase
            .from("blog_posts")
            .select("id, slug, title, featured_image, published_at, created_at")
            .eq("status", "published")
            .order("created_at", { ascending: false })
            .limit(40),
        ]);

        if (!active) return;

        const dbEst = estRes?.data as any;
        const resolvedMeta = extractThemeParkZooMetadata({
          id: estId,
          slug: estSlug || dbEst?.slug,
          category_metadata: dbEst?.category_metadata ?? establishment?.category_metadata,
        });
        setMeta(resolvedMeta);
        setDescription(dbEst?.description ?? establishment?.description ?? "");
        setHours(dbEst?.hours ?? establishment?.hours ?? resolvedMeta.horario_referencial ?? "");
        setWhatsapp(
          dbEst?.whatsapp ?? dbEst?.phone ?? establishment?.whatsapp ?? establishment?.phone ?? ""
        );
        setAddress(dbEst?.address ?? establishment?.address ?? "");

        if (Array.isArray(imgRes?.data)) {
          setPhotos(imgRes.data as GalleryPhoto[]);
        }
        if (Array.isArray(blogRes?.data)) {
          setBlogPosts(blogRes.data as BlogCandidate[]);
        }
      } catch (err) {
        console.warn("Error cargando suite Zoológicos y Parques:", err);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSuiteData();
    return () => {
      active = false;
    };
  }, [estId, estSlug]);

  const handleSaveAll = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const updatedMeta: ThemeParkZooMetadata = {
        ...meta,
        horario_referencial: hours.trim() || meta.horario_referencial || "",
      };
      const cleanContact = whatsapp.trim();
      const result = await saveThemeParkZooMetadata(estId, estSlug, updatedMeta, {
        description: description.trim(),
        hours: hours.trim(),
        whatsapp: cleanContact,
        phone: cleanContact,
        address: address.trim(),
      });

      setMeta(updatedMeta);
      if (result.persistedInDb) {
        setFeedback({
          type: "success",
          text: "Ficha, metadatos JSONB, insignias y reportajes guardados en Supabase correctamente.",
        });
      } else {
        setFeedback({
          type: "info",
          text: "Cambios guardados en respaldo local y campos base. Ejecuta la migración SQL de category_metadata en Supabase para sincronización JSONB completa.",
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAddHighlight = (item: string) => {
    const clean = item.trim();
    if (!clean) return;
    if (meta.destacados_clave.some((f) => f.toLowerCase() === clean.toLowerCase())) return;
    setMeta((prev) => ({
      ...prev,
      destacados_clave: [...prev.destacados_clave, clean],
    }));
    setNewHighlightInput("");
  };

  const handleRemoveHighlight = (item: string) => {
    setMeta((prev) => ({
      ...prev,
      destacados_clave: prev.destacados_clave.filter((f) => f !== item),
    }));
  };

  const handleToggleBadge = (label: string) => {
    setMeta((prev) => {
      const exists = prev.insignias_destacadas.includes(label);
      return {
        ...prev,
        insignias_destacadas: exists
          ? prev.insignias_destacadas.filter((s) => s !== label)
          : [...prev.insignias_destacadas, label],
      };
    });
  };

  const handleAddCustomBadge = () => {
    const clean = newBadgeInput.trim();
    if (!clean) return;
    if (!meta.insignias_destacadas.includes(clean)) {
      setMeta((prev) => ({
        ...prev,
        insignias_destacadas: [...prev.insignias_destacadas, clean],
      }));
    }
    setNewBadgeInput("");
  };

  const handleAddPhoto = async () => {
    const url = newPhotoUrl.trim();
    if (!url || !/^https?:\/\//i.test(url)) return;
    const isFirst = photos.length === 0;
    if (estId > 0 && estId < 900000) {
      const { data, error } = await supabase
        .from("establishment_images")
        .insert({
          establishment_id: estId,
          image_url: url,
          is_primary: isFirst,
        })
        .select("id, image_url, is_primary")
        .single();
      if (!error && data) {
        setPhotos((prev) => [...prev, data as GalleryPhoto]);
        setNewPhotoUrl("");
        setFeedback({ type: "success", text: "Fotografía añadida a la galería del recinto." });
        return;
      }
    }
    setPhotos((prev) => [...prev, { image_url: url, is_primary: isFirst }]);
    setNewPhotoUrl("");
  };

  const handleDeletePhoto = async (photo: GalleryPhoto, index: number) => {
    if (photo.id && estId > 0 && estId < 900000) {
      await supabase.from("establishment_images").delete().eq("id", photo.id);
    }
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSetPrimaryPhoto = async (photo: GalleryPhoto, index: number) => {
    if (estId > 0 && estId < 900000 && photo.id) {
      await supabase
        .from("establishment_images")
        .update({ is_primary: false })
        .eq("establishment_id", estId);
      await supabase
        .from("establishment_images")
        .update({ is_primary: true })
        .eq("id", photo.id);
    }
    setPhotos((prev) => prev.map((p, i) => ({ ...p, is_primary: i === index })));
  };

  const handleToggleReport = (slug: string) => {
    setMeta((prev) => {
      const current = prev.reportajes_vinculados || [];
      const exists = current.includes(slug);
      return {
        ...prev,
        reportajes_vinculados: exists
          ? current.filter((s) => s !== slug)
          : [...current, slug],
      };
    });
  };

  const estadoInfo = THEME_PARK_ZOO_ESTADO_META[meta.estado_operativo];
  const filteredBlogPosts = blogPosts.filter((p) => {
    if (!blogSearch.trim()) return true;
    const q = blogSearch.toLowerCase();
    return p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q);
  });

  if (loading) {
    return (
      <div className="rounded-3xl bg-[#0e011f] border border-white/10 p-12 flex flex-col items-center justify-center text-white">
        <Loader2 className="w-8 h-8 text-[#00C8D4] animate-spin mb-3" />
        <p className="text-xs font-bold text-slate-300">
          Cargando panel de Zoológicos, Acuarios y Parques Temáticos...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left">
      {/* Cabecera Ejecutiva Dark-Mode Glassmorphism */}
      <div
        className="rounded-3xl p-6 sm:p-8 text-white border border-white/15 shadow-2xl relative overflow-hidden"
        style={{
          background:
            "radial-gradient(circle at 12% 20%, rgba(0,200,212,0.22), transparent 42%), radial-gradient(circle at 88% 18%, rgba(255,0,150,0.2), transparent 44%), linear-gradient(145deg, #0e011f 0%, #1a0533 65%, #0e011f 100%)",
        }}
      >
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-13 h-13 rounded-2xl bg-[#00C8D4] flex items-center justify-center shrink-0 shadow-lg">
              <PawPrint className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40">
                  Zoológicos, Acuarios y Parques Temáticos
                </span>
                <span
                  className={`px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border inline-flex items-center gap-1.5 ${estadoInfo.badgeBg} ${estadoInfo.badgeText} ${estadoInfo.borderColor}`}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: estadoInfo.dotColor }}
                  />
                  {estadoInfo.shortLabel}
                </span>
                <span className="px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-white/10 text-[#00C8D4] border border-white/15">
                  Sin Tarifas de Hospedaje · 0% Comisiones
                </span>
              </div>

              <h1
                className="text-2xl sm:text-3xl font-bold text-white leading-tight"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                {estName}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                {THEME_PARK_ZOO_SUBTIPO_LABELS[meta.subtipo]} ·{" "}
                {THEME_PARK_ZOO_GESTION_LABELS[meta.gestion]}
                {establishment?.destination_name ? ` · ${establishment.destination_name}` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {estSlug && (
              <a
                href={`/establecimiento/${estSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-xs font-bold text-white transition-all"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#00C8D4]" />
                <span>Ver Ficha Pública</span>
              </a>
            )}
            {onSwitchToTraditionalDashboard && (
              <button
                type="button"
                onClick={onSwitchToTraditionalDashboard}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-xs font-bold text-white transition-all cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Vista General</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white shadow-lg hover:opacity-95 transition-all cursor-pointer disabled:opacity-60"
              style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{saving ? "Guardando..." : "Guardar Cambios"}</span>
            </button>
          </div>
        </div>

        {/* KPIs específicos del recinto (0 campos de habitaciones/tarifas) */}
        <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-3.5 mt-6">
          <div className="rounded-2xl p-4 bg-white/[0.06] border border-white/10 backdrop-blur-md">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-300 block">
              Destacados Clave
            </span>
            <p className="text-2xl font-black text-white mt-1 tabular-nums">
              {meta.destacados_clave.length}
            </p>
            <span className="text-[11px] text-[#00C8D4] font-semibold">
              Fauna, agua y zonas temáticas
            </span>
          </div>

          <div className="rounded-2xl p-4 bg-white/[0.06] border border-white/10 backdrop-blur-md">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-300 block">
              Insignias Activas
            </span>
            <p className="text-2xl font-black text-white mt-1 tabular-nums">
              {meta.insignias_destacadas.length}
            </p>
            <span className="text-[11px] text-[#D4AF37] font-semibold">
              Badges del target recreativo
            </span>
          </div>

          <div className="rounded-2xl p-4 bg-white/[0.06] border border-white/10 backdrop-blur-md">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-300 block">
              Galería Oficial
            </span>
            <p className="text-2xl font-black text-white mt-1 tabular-nums">{photos.length}</p>
            <span className="text-[11px] text-slate-300 font-semibold">Fotos del recinto</span>
          </div>

          <div className="rounded-2xl p-4 bg-white/[0.06] border border-white/10 backdrop-blur-md">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-300 block">
              Reportajes Vinculados
            </span>
            <p className="text-2xl font-black text-white mt-1 tabular-nums">
              {(meta.reportajes_vinculados || []).length}
            </p>
            <span className="text-[11px] text-[#FF0096] font-semibold">
              Artículos SEO conectados
            </span>
          </div>
        </div>
      </div>

      {/* Mensaje de confirmación */}
      {feedback && (
        <div
          className={`rounded-2xl p-4 border flex items-center justify-between gap-3 text-xs font-bold ${
            feedback.type === "success"
              ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-700"
              : "bg-amber-500/15 border-amber-400/40 text-amber-800"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 hover:opacity-75 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Sub-navegación de 4 pestañas */}
      <div className="flex flex-wrap gap-2 bg-[#0e011f] p-2 rounded-2xl border border-white/10">
        {[
          { id: "perfil" as const, label: "Perfil & Estado Operativo", icon: Activity },
          { id: "destacados" as const, label: "Destacados & Insignias", icon: Leaf },
          { id: "galeria" as const, label: "Galería Fotográfica", icon: Camera },
          { id: "reportajes" as const, label: "Reportajes Vinculados", icon: BookOpen },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                active
                  ? "text-white shadow-md"
                  : "text-slate-300 hover:text-white hover:bg-white/10"
              }`}
              style={
                active
                  ? { background: "linear-gradient(135deg, #00C8D4 0%, #9B00CC 100%)" }
                  : undefined
              }
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── PESTAÑA 1: PERFIL & ESTADO OPERATIVO ─────────────────────────── */}
      {activeTab === "perfil" && (
        <div className="rounded-3xl p-6 sm:p-8 bg-[#0e011f] text-white border border-white/15 shadow-xl space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-[#00C8D4] mb-1.5">
                Subtipo de Recinto
              </label>
              <select
                value={meta.subtipo}
                onChange={(e) =>
                  setMeta((prev) => ({ ...prev, subtipo: e.target.value as ThemeParkZooSubtipo }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs font-bold text-white focus:outline-none focus:border-[#00C8D4]"
              >
                {(Object.keys(THEME_PARK_ZOO_SUBTIPO_LABELS) as ThemeParkZooSubtipo[]).map((key) => (
                  <option key={key} value={key}>
                    {THEME_PARK_ZOO_SUBTIPO_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-[#00C8D4] mb-1.5">
                Tipo de Gestión
              </label>
              <select
                value={meta.gestion}
                onChange={(e) =>
                  setMeta((prev) => ({ ...prev, gestion: e.target.value as ThemeParkZooGestion }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs font-bold text-white focus:outline-none focus:border-[#00C8D4]"
              >
                {(Object.keys(THEME_PARK_ZOO_GESTION_LABELS) as ThemeParkZooGestion[]).map((key) => (
                  <option key={key} value={key}>
                    {THEME_PARK_ZOO_GESTION_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-[#D4AF37] mb-1.5">
                Estado Operativo Actual
              </label>
              <select
                value={meta.estado_operativo}
                onChange={(e) =>
                  setMeta((prev) => ({
                    ...prev,
                    estado_operativo: e.target.value as ThemeParkZooEstadoOperativo,
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs font-bold text-white focus:outline-none focus:border-[#FF0096]"
              >
                {(Object.keys(THEME_PARK_ZOO_ESTADO_META) as ThemeParkZooEstadoOperativo[]).map((key) => (
                  <option key={key} value={key}>
                    {THEME_PARK_ZOO_ESTADO_META[key].shortLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tarjeta informativa del estado seleccionado */}
          <div className={`rounded-2xl p-4 border ${estadoInfo.badgeBg} ${estadoInfo.borderColor}`}>
            <p className={`text-xs font-black uppercase tracking-wider ${estadoInfo.badgeText}`}>
              {estadoInfo.label}
            </p>
            <p className="text-xs text-slate-200 mt-1">{estadoInfo.description}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-300 mb-1.5">
                Enfoque / Resumen del Recinto
              </label>
              <textarea
                rows={4}
                value={meta.enfoque_resumen}
                onChange={(e) =>
                  setMeta((prev) => ({ ...prev, enfoque_resumen: e.target.value }))
                }
                placeholder="Ej. Parque zoológico, jardín botánico o parque acuático ideal para visitas familiares..."
                className="w-full px-4 py-3 rounded-2xl bg-[#1a0533] border border-white/15 text-xs text-white leading-relaxed focus:outline-none focus:border-[#00C8D4]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-300 mb-1.5">
                Descripción Pública del Atractivo
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Reseña clara para viajeros y familias que planean visitar el recinto..."
                className="w-full px-4 py-3 rounded-2xl bg-[#1a0533] border border-white/15 text-xs text-white leading-relaxed focus:outline-none focus:border-[#00C8D4]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-300 mb-1.5">
                <Clock className="w-3.5 h-3.5 inline mr-1 text-[#00C8D4]" />
                Horario Referencial
              </label>
              <input
                type="text"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                placeholder="Martes a Domingo · 9:00 AM – 4:30 PM"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00C8D4]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-300 mb-1.5">
                Teléfono / WhatsApp (Opcional)
              </label>
              <input
                type="text"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="Opcional (dejar vacío si no aplica)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00C8D4]"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Si queda vacío, el botón de WhatsApp se oculta limpiamente en la ficha pública.
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-300 mb-1.5">
                <MapPin className="w-3.5 h-3.5 inline mr-1 text-[#FF0096]" />
                Dirección / Acceso
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Avenida, sector o referencia vial..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00C8D4]"
              />
            </div>
          </div>
        </div>
      )}

      {/* ── PESTAÑA 2: DESTACADOS CLAVE & INSIGNIAS DEL TARGET ───────────── */}
      {activeTab === "destacados" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-3xl p-6 bg-[#0e011f] text-white border border-white/15 shadow-xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#D4AF37] flex items-center justify-center shrink-0">
                <Waves className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-serif font-bold text-white">
                  Destacados Clave del Recinto
                </h2>
                <p className="text-xs text-slate-300">
                  Fauna, atracciones acuáticas, zonas temáticas, flora y espacios emblemáticos.
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newHighlightInput}
                onChange={(e) => setNewHighlightInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddHighlight(newHighlightInput);
                  }
                }}
                placeholder="Ej. Toboganes acuáticos, Oso frontino, Bosque xerófilo..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00C8D4]"
              />
              <button
                type="button"
                onClick={() => handleAddHighlight(newHighlightInput)}
                className="px-4 py-2.5 rounded-xl bg-[#00C8D4] hover:opacity-95 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Añadir</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {meta.destacados_clave.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-amber-100 text-xs font-bold"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>{item}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveHighlight(item)}
                    className="text-amber-200 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>

            <div className="pt-4 border-t border-white/10">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400 mb-2.5">
                Sugerencias rápidas (Fauna, Parques Acuáticos y Temáticos)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {THEME_PARK_ZOO_SUGGESTED_HIGHLIGHTS.map((sug) => {
                  const selected = meta.destacados_clave.some(
                    (f) => f.toLowerCase() === sug.toLowerCase()
                  );
                  return (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => (selected ? handleRemoveHighlight(sug) : handleAddHighlight(sug))}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                        selected
                          ? "bg-[#00C8D4]/20 border-[#00C8D4] text-[#00C8D4]"
                          : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      {selected ? "✓ " : "+ "}
                      {sug}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-3xl p-6 bg-[#0e011f] text-white border border-white/15 shadow-xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FF0096] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-serif font-bold text-white">
                  Insignias / Badges Destacados
                </h2>
                <p className="text-xs text-slate-300">
                  Etiquetas específicas del target (reemplazan los badges de hotelería).
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {Array.from(
                new Set([
                  ...THEME_PARK_ZOO_BADGES.map((b) => b.label),
                  ...meta.insignias_destacadas,
                ])
              ).map((label) => {
                const active = meta.insignias_destacadas.includes(label);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => handleToggleBadge(label)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                      active
                        ? "bg-[#00C8D4] border-[#00C8D4] text-white shadow-sm"
                        : "bg-white/5 border-white/15 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-white/10 flex gap-2">
              <input
                type="text"
                value={newBadgeInput}
                onChange={(e) => setNewBadgeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddCustomBadge();
                  }
                }}
                placeholder="Otra insignia del recinto..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-[#1a0533] border border-white/15 text-xs text-white focus:outline-none focus:border-[#FF0096]"
              />
              <button
                type="button"
                onClick={handleAddCustomBadge}
                className="px-3.5 py-2 rounded-xl bg-[#FF0096] text-white text-xs font-black cursor-pointer"
              >
                + Añadir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── PESTAÑA 3: GALERÍA FOTOGRÁFICA ───────────────────────────────── */}
      {activeTab === "galeria" && (
        <div className="rounded-3xl p-6 sm:p-8 bg-[#0e011f] text-white border border-white/15 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#9B00CC] flex items-center justify-center shrink-0">
                <ImageIcon className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-serif font-bold text-white">
                  Galería Fotográfica del Recinto
                </h2>
                <p className="text-xs text-slate-300">
                  Muestra hábitats, toboganes, áreas verdes y zonas familiares con foto de portada.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="url"
              value={newPhotoUrl}
              onChange={(e) => setNewPhotoUrl(e.target.value)}
              placeholder="https://... (URL directa de imagen JPG/WebP/PNG)"
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00C8D4]"
            />
            <button
              type="button"
              onClick={handleAddPhoto}
              className="px-5 py-2.5 rounded-xl bg-[#00C8D4] text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Agregar Foto</span>
            </button>
          </div>

          {photos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/20 p-10 text-center text-slate-400 text-xs">
              Aún no hay fotografías en la galería de este recinto. Agrega una URL arriba para mostrarla en la ficha pública.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {photos.map((photo, idx) => (
                <div
                  key={photo.id ?? `${photo.image_url}-${idx}`}
                  className="rounded-2xl overflow-hidden bg-[#1a0533] border border-white/15 flex flex-col"
                >
                  <div className="relative h-44 bg-[#0e011f]">
                    <img
                      src={photo.image_url}
                      alt={`${estName} foto ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {photo.is_primary && (
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#FF0096] text-white text-[10px] font-black uppercase">
                        Portada
                      </span>
                    )}
                  </div>
                  <div className="p-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleSetPrimaryPhoto(photo, idx)}
                      disabled={photo.is_primary}
                      className="text-[11px] font-bold text-[#00C8D4] hover:underline disabled:opacity-40 cursor-pointer"
                    >
                      {photo.is_primary ? "Imagen principal" : "Usar como portada"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePhoto(photo, idx)}
                      className="p-1.5 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 cursor-pointer"
                      title="Eliminar foto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── PESTAÑA 4: REPORTAJES VINCULADOS ─────────────────────────────── */}
      {activeTab === "reportajes" && (
        <div className="rounded-3xl p-6 sm:p-8 bg-[#0e011f] text-white border border-white/15 shadow-xl space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#00C8D4] flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-serif font-bold text-white">
                  Reportajes Editoriales Vinculados
                </h2>
                <p className="text-xs text-slate-300">
                  Conecta artículos del blog corporativo para reforzar SEO y contexto turístico en la ficha pública.
                </p>
              </div>
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={blogSearch}
                onChange={(e) => setBlogSearch(e.target.value)}
                placeholder="Buscar reportaje publicado..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#1a0533] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00C8D4]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1">
            {filteredBlogPosts.map((post) => {
              const linked = (meta.reportajes_vinculados || []).includes(post.slug);
              return (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => handleToggleReport(post.slug)}
                  className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                    linked
                      ? "bg-[#00C8D4]/15 border-[#00C8D4] text-white"
                      : "bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/[0.08]"
                  }`}
                >
                  <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#1a0533] shrink-0">
                    {post.featured_image ? (
                      <img
                        src={post.featured_image}
                        alt={post.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-500">
                        <BookOpen className="w-5 h-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white line-clamp-2">{post.title}</p>
                    <p className="text-[10px] text-slate-400 mt-1">
                      {formatSafeBlogDate(post.published_at || post.created_at)} · /blog/{post.slug}
                    </p>
                  </div>
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                      linked ? "bg-[#00C8D4] text-white" : "bg-white/10 text-slate-400"
                    }`}
                  >
                    {linked ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <Plus className="w-3.5 h-3.5" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
