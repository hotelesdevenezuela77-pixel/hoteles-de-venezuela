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
  HeartHandshake,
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
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { formatSafeBlogDate } from "@/lib/blogDate";
import {
  DEFAULT_ZOO_AQUARIUM_METADATA,
  extractZooAquariumMetadata,
  saveZooAquariumMetadata,
  ZOO_ESTADO_OPERATIVO_META,
  ZOO_GESTION_LABELS,
  ZOO_REGIMEN_FAUNA_LABELS,
  ZOO_SUGGESTED_FAUNA,
  ZOO_SUGGESTED_SERVICES,
  ZOO_TIPO_RECINTO_LABELS,
  type ZooAquariumMetadata,
  type ZooEstadoOperativoType,
  type ZooGestionType,
  type ZooRecintoType,
  type ZooRegimenFaunaType,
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
  const estName = establishment?.name || "Zoológico / Acuario";
  const estSlug = establishment?.slug || "";

  const [activeTab, setActiveTab] = useState<"perfil" | "fauna" | "galeria" | "reportajes">("perfil");
  const [meta, setMeta] = useState<ZooAquariumMetadata>(() =>
    extractZooAquariumMetadata(establishment)
  );
  const [description, setDescription] = useState(establishment?.description || "");
  const [hours, setHours] = useState(establishment?.hours || meta.horario_referencial || "");
  const [whatsapp, setWhatsapp] = useState(establishment?.whatsapp || establishment?.phone || "");
  const [address, setAddress] = useState(establishment?.address || "");

  const [newFaunaInput, setNewFaunaInput] = useState("");
  const [newServiceInput, setNewServiceInput] = useState("");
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
            .order("id", { ascending: false }),
        ]);

        if (!active) return;

        if (estRes?.data) {
          const dbRow = estRes.data as any;
          const resolvedMeta = extractZooAquariumMetadata({
            id: dbRow.id,
            slug: dbRow.slug || estSlug,
            category_metadata: dbRow.category_metadata,
          });
          setMeta(resolvedMeta);
          setDescription(dbRow.description || establishment?.description || "");
          setHours(dbRow.hours || resolvedMeta.horario_referencial || "");
          setWhatsapp(dbRow.whatsapp || dbRow.phone || establishment?.whatsapp || "");
          setAddress(dbRow.address || establishment?.address || "");
        } else {
          setMeta(extractZooAquariumMetadata(establishment));
        }

        const loadedPhotos = ((imgRes?.data || []) as GalleryPhoto[]).filter((p) => Boolean(p.image_url));
        setPhotos(loadedPhotos);
        setBlogPosts((blogRes?.data || []) as BlogCandidate[]);
      } catch (err) {
        console.warn("ZooAquariumDashboard load warning:", err);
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
      const nextMeta: ZooAquariumMetadata = {
        ...meta,
        horario_referencial: hours.trim() || DEFAULT_ZOO_AQUARIUM_METADATA.horario_referencial,
      };
      const res = await saveZooAquariumMetadata(estId, estSlug, nextMeta, {
        description: description.trim(),
        hours: hours.trim(),
        whatsapp: whatsapp.trim(),
        address: address.trim(),
      });
      setMeta(nextMeta);
      setFeedback({
        type: res.persistedInDb ? "success" : "info",
        text: res.persistedInDb
          ? "Metadatos JSONB de Zoológico / Acuario sincronizados en Supabase correctamente."
          : "Cambios guardados en respaldo local y campos base. Ejecuta la migración SQL de category_metadata para persistencia JSONB completa.",
      });
    } finally {
      setSaving(false);
    }
  };

  const addFaunaTag = (tag: string) => {
    const clean = tag.trim();
    if (!clean) return;
    setMeta((prev) => ({
      ...prev,
      fauna_destacada: prev.fauna_destacada.includes(clean)
        ? prev.fauna_destacada
        : [...prev.fauna_destacada, clean],
    }));
    setNewFaunaInput("");
  };

  const removeFaunaTag = (tag: string) => {
    setMeta((prev) => ({
      ...prev,
      fauna_destacada: prev.fauna_destacada.filter((item) => item !== tag),
    }));
  };

  const toggleServiceTag = (tag: string) => {
    const clean = tag.trim();
    if (!clean) return;
    setMeta((prev) => {
      const exists = prev.servicios_visitante.includes(clean);
      return {
        ...prev,
        servicios_visitante: exists
          ? prev.servicios_visitante.filter((s) => s !== clean)
          : [...prev.servicios_visitante, clean],
      };
    });
  };

  const handleAddPhoto = async () => {
    const cleanUrl = newPhotoUrl.trim();
    if (!cleanUrl || !/^https?:\/\//i.test(cleanUrl)) return;
    const isFirst = photos.length === 0;
    if (estId > 0 && estId < 900000) {
      const { data, error } = await supabase
        .from("establishment_images")
        .insert({
          establishment_id: estId,
          image_url: cleanUrl,
          is_primary: isFirst,
        })
        .select("id, image_url, is_primary")
        .maybeSingle();

      if (!error && data) {
        setPhotos((prev) => [...prev, data as GalleryPhoto]);
        setNewPhotoUrl("");
        return;
      }
    }
    setPhotos((prev) => [...prev, { image_url: cleanUrl, is_primary: isFirst }]);
    setNewPhotoUrl("");
  };

  const handleRemovePhoto = async (photo: GalleryPhoto) => {
    if (photo.id && estId > 0 && estId < 900000) {
      await supabase.from("establishment_images").delete().eq("id", photo.id);
    }
    setPhotos((prev) => prev.filter((p) => p.image_url !== photo.image_url));
  };

  const toggleLinkedReport = (slug: string) => {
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

  const statusMeta = ZOO_ESTADO_OPERATIVO_META[meta.estado_operativo];
  const filteredBlogs = blogPosts.filter((b) => {
    const q = blogSearch.trim().toLowerCase();
    if (!q) return true;
    return b.title.toLowerCase().includes(q) || b.slug.toLowerCase().includes(q);
  });

  return (
    <div className="relative min-h-screen bg-[#0e011f] text-slate-100 font-sans pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Cabecera Ejecutiva Dark-Mode Glassmorphism */}
        <div
          className="rounded-3xl border border-white/10 p-6 sm:p-7 shadow-2xl backdrop-blur-md"
          style={{
            background:
              "radial-gradient(circle at 90% 15%, rgba(212,175,55,0.16), transparent 42%), linear-gradient(135deg, #1a0533 0%, #0e011f 65%, #160930 100%)",
          }}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-start sm:items-center gap-4 text-left">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg"
                style={{ background: "linear-gradient(135deg, #00C8D4 0%, #9B00CC 100%)" }}
              >
                <PawPrint className="w-7 h-7 text-white" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-0.5 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#D4AF37] text-[10px] font-black uppercase tracking-widest">
                    SUITE ZOOLÓGICOS, ACUARIOS & CONSERVACIÓN
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${statusMeta.badgeBg} ${statusMeta.badgeText} ${statusMeta.borderColor}`}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: statusMeta.dotColor }}
                    />
                    {statusMeta.shortLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#00C8D4]/15 border border-[#00C8D4]/30 text-[#00C8D4] text-[10px] font-black">
                    <ShieldCheck className="w-3 h-3" /> 0% Comisiones · Sin Tarifas de Hospedaje
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white mt-1.5">
                  {estName}
                </h1>
                <p className="text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-2">
                  <span>{ZOO_TIPO_RECINTO_LABELS[meta.tipo_recinto]}</span>
                  <span className="text-white/30">•</span>
                  <span>{ZOO_GESTION_LABELS[meta.gestion]}</span>
                  {establishment?.destination_name && (
                    <>
                      <span className="text-white/30">•</span>
                      <span className="inline-flex items-center gap-1 text-[#00C8D4]">
                        <MapPin className="w-3 h-3" />
                        {establishment.destination_name}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {estSlug && (
                <a
                  href={`/establecimiento/${estSlug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white transition-all"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#00C8D4]" />
                  <span>Ver Ficha Pública</span>
                </a>
              )}

              {onSwitchToTraditionalDashboard && (
                <button
                  type="button"
                  onClick={onSwitchToTraditionalDashboard}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-bold text-slate-200 transition-all cursor-pointer"
                >
                  <Building2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Dashboard Matriz</span>
                </button>
              )}

              <button
                type="button"
                disabled={saving}
                onClick={handleSaveAll}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-black text-white shadow-lg hover:opacity-95 disabled:opacity-60 transition-all cursor-pointer"
                style={{ background: "linear-gradient(135deg, #FF0096 0%, #9B00CC 100%)" }}
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>{saving ? "Guardando..." : "Guardar Cambios JSONB"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Alerta de guardado */}
        {feedback && (
          <div
            className={`rounded-2xl px-4 py-3 border text-xs font-bold flex items-center justify-between gap-3 ${
              feedback.type === "success"
                ? "bg-emerald-500/15 border-emerald-400/35 text-emerald-200"
                : "bg-[#00C8D4]/15 border-[#00C8D4]/35 text-cyan-100"
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-white/70 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* KPIs rápidos del recinto */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: "Estado Operativo",
              value: statusMeta.shortLabel,
              icon: Activity,
              accent: statusMeta.dotColor,
            },
            {
              label: "Especies Destacadas",
              value: `${meta.fauna_destacada.length}`,
              icon: PawPrint,
              accent: "#00C8D4",
            },
            {
              label: "Fotos en Galería",
              value: `${photos.length}`,
              icon: Camera,
              accent: "#FF0096",
            },
            {
              label: "Reportajes Vinculados",
              value: `${(meta.reportajes_vinculados || []).length}`,
              icon: BookOpen,
              accent: "#D4AF37",
            },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="rounded-2xl p-4 bg-white/[0.05] border border-white/10 backdrop-blur-md flex items-center gap-3.5 text-left"
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: kpi.accent }}
                >
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    {kpi.label}
                  </p>
                  <p className="text-lg font-black text-white mt-0.5 tabular-nums">{kpi.value}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Sub-navegación de la Suite */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: "perfil", label: "Perfil & Estado Operativo", icon: Leaf },
            { id: "fauna", label: "Fauna Destacada", icon: PawPrint },
            { id: "galeria", label: "Galería Fotográfica", icon: ImageIcon },
            { id: "reportajes", label: "Reportajes Vinculados", icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-extrabold transition-all cursor-pointer border ${
                  active
                    ? "bg-gradient-to-r from-[#00C8D4] to-[#9B00CC] text-white border-transparent shadow-lg"
                    : "bg-white/[0.05] text-slate-300 border-white/10 hover:bg-white/10"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="rounded-3xl bg-white/[0.04] border border-white/10 py-16 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-[#00C8D4]" />
            <p className="text-xs font-bold text-slate-400">Cargando metadatos del recinto...</p>
          </div>
        ) : (
          <>
            {/* TAB 1: PERFIL & ESTADO OPERATIVO */}
            {activeTab === "perfil" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
                <div className="lg:col-span-7 rounded-3xl p-6 bg-white/[0.05] border border-white/10 space-y-5">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
                    <div className="w-8 h-8 rounded-lg bg-[#00C8D4] flex items-center justify-center">
                      <Leaf className="w-4 h-4 text-white" />
                    </div>
                    <h2 className="text-base font-serif font-bold text-white">
                      Clasificación Oficial & Estado Operativo (JSONB)
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                        Tipo de Recinto
                      </label>
                      <select
                        value={meta.tipo_recinto}
                        onChange={(e) =>
                          setMeta((prev) => ({
                            ...prev,
                            tipo_recinto: e.target.value as ZooRecintoType,
                          }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs font-bold text-white focus:outline-none focus:border-[#00C8D4]"
                      >
                        {(Object.keys(ZOO_TIPO_RECINTO_LABELS) as ZooRecintoType[]).map((k) => (
                          <option key={k} value={k}>
                            {ZOO_TIPO_RECINTO_LABELS[k]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                        Gestión del Recinto
                      </label>
                      <select
                        value={meta.gestion}
                        onChange={(e) =>
                          setMeta((prev) => ({
                            ...prev,
                            gestion: e.target.value as ZooGestionType,
                          }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs font-bold text-white focus:outline-none focus:border-[#00C8D4]"
                      >
                        {(Object.keys(ZOO_GESTION_LABELS) as ZooGestionType[]).map((k) => (
                          <option key={k} value={k}>
                            {ZOO_GESTION_LABELS[k]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                        Régimen de Fauna
                      </label>
                      <select
                        value={meta.regimen_fauna}
                        onChange={(e) =>
                          setMeta((prev) => ({
                            ...prev,
                            regimen_fauna: e.target.value as ZooRegimenFaunaType,
                          }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs font-bold text-white focus:outline-none focus:border-[#00C8D4]"
                      >
                        {(Object.keys(ZOO_REGIMEN_FAUNA_LABELS) as ZooRegimenFaunaType[]).map((k) => (
                          <option key={k} value={k}>
                            {ZOO_REGIMEN_FAUNA_LABELS[k]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                        Estado Operativo Actual
                      </label>
                      <select
                        value={meta.estado_operativo}
                        onChange={(e) =>
                          setMeta((prev) => ({
                            ...prev,
                            estado_operativo: e.target.value as ZooEstadoOperativoType,
                          }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs font-bold text-white focus:outline-none focus:border-[#FF0096]"
                      >
                        {(Object.keys(ZOO_ESTADO_OPERATIVO_META) as ZooEstadoOperativoType[]).map(
                          (k) => (
                            <option key={k} value={k}>
                              {ZOO_ESTADO_OPERATIVO_META[k].label}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                      Enfoque de Conservación & Educación Ambiental
                    </label>
                    <textarea
                      rows={3}
                      value={meta.enfoque_conservacion}
                      onChange={(e) =>
                        setMeta((prev) => ({ ...prev, enfoque_conservacion: e.target.value }))
                      }
                      placeholder="Describe los programas de rescate, reproducción, rehabilitación o educación ambiental del recinto..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00C8D4]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                        Horario Referencial de Visitas
                      </label>
                      <input
                        type="text"
                        value={hours}
                        onChange={(e) => setHours(e.target.value)}
                        placeholder="Ej. Martes a Domingo · 9:00 AM – 4:30 PM"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00C8D4]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                        WhatsApp / Contacto Directo (0% Comisiones)
                      </label>
                      <input
                        type="text"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        placeholder="+58 414-0000000"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00C8D4]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                      Dirección / Referencia de Acceso
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Sector, avenida o referencia principal..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00C8D4]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                      Descripción General del Recinto
                    </label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00C8D4]"
                    />
                  </div>
                </div>

                {/* Servicios para el visitante */}
                <div className="lg:col-span-5 rounded-3xl p-6 bg-white/[0.05] border border-white/10 space-y-5">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
                    <div className="w-8 h-8 rounded-lg bg-[#D4AF37] flex items-center justify-center">
                      <HeartHandshake className="w-4 h-4 text-white" />
                    </div>
                    <h2 className="text-base font-serif font-bold text-white">
                      Servicios para el Visitante
                    </h2>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {ZOO_SUGGESTED_SERVICES.map((srv) => {
                      const active = meta.servicios_visitante.includes(srv);
                      return (
                        <button
                          key={srv}
                          type="button"
                          onClick={() => toggleServiceTag(srv)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                            active
                              ? "bg-[#00C8D4] text-white border-[#00C8D4]"
                              : "bg-white/[0.04] text-slate-300 border-white/15 hover:bg-white/10"
                          }`}
                        >
                          {active && <Check className="w-3.5 h-3.5" />}
                          <span>{srv}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newServiceInput}
                      onChange={(e) => setNewServiceInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          if (newServiceInput.trim()) {
                            toggleServiceTag(newServiceInput);
                            setNewServiceInput("");
                          }
                        }
                      }}
                      placeholder="Agregar servicio personalizado..."
                      className="flex-1 px-3.5 py-2 rounded-xl bg-[#1a0533] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00C8D4]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (newServiceInput.trim()) {
                          toggleServiceTag(newServiceInput);
                          setNewServiceInput("");
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-[#FF0096] hover:opacity-95 text-white text-xs font-black cursor-pointer"
                    >
                      Añadir
                    </button>
                  </div>

                  <div className="rounded-2xl p-4 bg-[#1a0533]/80 border border-white/10 space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-widest text-[#D4AF37]">
                      Vista Previa de Estado en Ficha Pública
                    </p>
                    <div
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold ${statusMeta.badgeBg} ${statusMeta.badgeText} ${statusMeta.borderColor}`}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: statusMeta.dotColor }}
                      />
                      <span>{statusMeta.label}</span>
                    </div>
                    <p className="text-[11px] text-slate-400">{statusMeta.description}</p>
                    <p className="text-[11px] text-slate-400 flex items-center gap-1.5 pt-1">
                      <Clock className="w-3.5 h-3.5 text-[#00C8D4]" />
                      <span>{hours || "Horario por confirmar"}</span>
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: FAUNA DESTACADA */}
            {activeTab === "fauna" && (
              <div className="rounded-3xl p-6 bg-white/[0.05] border border-white/10 space-y-6 text-left">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#FF0096] flex items-center justify-center">
                      <PawPrint className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h2 className="text-base font-serif font-bold text-white">
                        Fauna y Especies Destacadas del Recinto
                      </h2>
                      <p className="text-xs text-slate-400">
                        Estas etiquetas se muestran en la ficha pública y enriquecen el posicionamiento SEO orgánico.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Etiquetas activas */}
                <div className="flex flex-wrap gap-2.5">
                  {meta.fauna_destacada.map((species) => (
                    <span
                      key={species}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-amber-100 text-xs font-extrabold"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>{species}</span>
                      <button
                        type="button"
                        onClick={() => removeFaunaTag(species)}
                        className="text-amber-200/70 hover:text-white cursor-pointer"
                        aria-label={`Quitar ${species}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>

                {/* Añadir especie personalizada */}
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={newFaunaInput}
                    onChange={(e) => setNewFaunaInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addFaunaTag(newFaunaInput);
                      }
                    }}
                    placeholder="Escribe una especie o hábitat (ej. Manatíes, Oso frontino, Cóndor andino)..."
                    className="flex-1 px-4 py-3 rounded-xl bg-[#1a0533] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00C8D4]"
                  />
                  <button
                    type="button"
                    onClick={() => addFaunaTag(newFaunaInput)}
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl bg-[#00C8D4] hover:opacity-95 text-white text-xs font-black cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Agregar Especie</span>
                  </button>
                </div>

                {/* Sugerencias rápidas de fauna venezolana */}
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2.5">
                    Sugerencias Rápidas de Fauna Venezolana
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {ZOO_SUGGESTED_FAUNA.map((s) => {
                      const already = meta.fauna_destacada.includes(s);
                      return (
                        <button
                          key={s}
                          type="button"
                          disabled={already}
                          onClick={() => addFaunaTag(s)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                            already
                              ? "bg-white/5 text-slate-500 border-white/10 cursor-not-allowed"
                              : "bg-white/10 hover:bg-[#FF0096]/25 text-white border-white/15 cursor-pointer"
                          }`}
                        >
                          + {s}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: GALERÍA FOTOGRÁFICA */}
            {activeTab === "galeria" && (
              <div className="rounded-3xl p-6 bg-white/[0.05] border border-white/10 space-y-5 text-left">
                <div className="flex items-center gap-3 pb-3 border-b border-white/10">
                  <div className="w-9 h-9 rounded-xl bg-[#00C8D4] flex items-center justify-center">
                    <Camera className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-base font-serif font-bold text-white">
                      Galería Fotográfica del Recinto
                    </h2>
                    <p className="text-xs text-slate-400">
                      Añade fotografías reales de hábitats, áreas verdes, senderos o zonas educativas.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="url"
                    value={newPhotoUrl}
                    onChange={(e) => setNewPhotoUrl(e.target.value)}
                    placeholder="https://... (URL de imagen HD del recinto)"
                    className="flex-1 px-4 py-3 rounded-xl bg-[#1a0533] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00C8D4]"
                  />
                  <button
                    type="button"
                    onClick={handleAddPhoto}
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl bg-gradient-to-r from-[#FF0096] to-[#9B00CC] text-white text-xs font-black cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Agregar Foto</span>
                  </button>
                </div>

                {photos.length === 0 ? (
                  <div className="py-12 text-center rounded-2xl border border-dashed border-white/15 text-xs text-slate-400">
                    Aún no hay fotografías en la galería de este recinto.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {photos.map((photo, idx) => (
                      <div
                        key={`${photo.image_url}-${idx}`}
                        className="rounded-2xl overflow-hidden bg-[#1a0533] border border-white/10 relative group"
                      >
                        <img
                          src={photo.image_url}
                          alt={`${estName} ${idx + 1}`}
                          loading="lazy"
                          className="w-full h-44 object-cover"
                        />
                        <div className="p-3 flex items-center justify-between gap-2">
                          <span className="text-[10px] font-black uppercase tracking-wider text-[#00C8D4]">
                            {photo.is_primary ? "Portada Principal" : `Foto #${idx + 1}`}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(photo)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FF0096]/20 hover:bg-[#FF0096]/35 text-[#FF0096] text-[10px] font-black cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Quitar
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: REPORTAJES VINCULADOS */}
            {activeTab === "reportajes" && (
              <div className="rounded-3xl p-6 bg-white/[0.05] border border-white/10 space-y-5 text-left">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#D4AF37] flex items-center justify-center">
                      <BookOpen className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h2 className="text-base font-serif font-bold text-white">
                        Reportajes Editoriales Vinculados
                      </h2>
                      <p className="text-xs text-slate-400">
                        Selecciona los artículos del blog que se enlazarán en la ficha pública de este recinto.
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#D4AF37]/20 text-[#D4AF37] text-xs font-black">
                    {(meta.reportajes_vinculados || []).length} vinculados
                  </span>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={blogSearch}
                    onChange={(e) => setBlogSearch(e.target.value)}
                    placeholder="Buscar reportaje publicado por título o destino..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#1a0533] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00C8D4]"
                  />
                </div>

                <div className="max-h-[420px] overflow-y-auto space-y-2 pr-1">
                  {filteredBlogs.slice(0, 30).map((post) => {
                    const isLinked = (meta.reportajes_vinculados || []).includes(post.slug);
                    const safeDate = formatSafeBlogDate(post.published_at, post.created_at);
                    return (
                      <div
                        key={post.id}
                        className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                          isLinked
                            ? "bg-[#00C8D4]/12 border-[#00C8D4]/45"
                            : "bg-white/[0.03] border-white/10 hover:bg-white/[0.06]"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#1a0533] shrink-0">
                            {post.featured_image ? (
                              <img
                                src={post.featured_image}
                                alt={post.title}
                                loading="lazy"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <BookOpen className="w-4 h-4 text-[#D4AF37]" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-white line-clamp-1">
                              {post.title}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate mt-0.5">
                              /blog/{post.slug}
                              {safeDate ? ` · ${safeDate}` : ""}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <a
                            href={`/blog/${post.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-xl bg-white/8 hover:bg-white/15 text-slate-300"
                            title="Abrir reportaje"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => toggleLinkedReport(post.slug)}
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-black cursor-pointer transition-all ${
                              isLinked
                                ? "bg-[#00C8D4] text-white"
                                : "bg-white/10 hover:bg-[#FF0096] text-white"
                            }`}
                          >
                            {isLinked ? "Vinculado" : "Vincular"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
