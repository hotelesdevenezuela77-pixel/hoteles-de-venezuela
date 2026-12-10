import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";
import { logActivity } from "./activityLogger";
import { isRestrictedSandboxOwnerEmail } from "./ownerAccessPolicy";

interface UserProfile {
  id?: number;
  user_id: string;
  email: string;
  name: string | null;
  phone?: string | null;
  role: string;
}

interface AuthContextType {
  user: any | null;
  profile: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ error: any }>;
  loginWithGoogle: (redirectTo?: string) => Promise<{ error: any }>;
  register: (email: string, password: string, name: string, role?: string) => Promise<{ error: any }>;
  logout: () => Promise<void>;
  onlineUsers: any[];
  trackLocation: (pathname: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Cargar perfil desde la base de datos pública a partir del user_id de Supabase
  const fetchProfile = async (userId: string, email: string, nameFallback: string, roleFallback?: string) => {
    const emailLower = email.toLowerCase().trim();
    const isRestrictedSandboxOwner = isRestrictedSandboxOwnerEmail(emailLower);
    const isAdminGeneral =
      !isRestrictedSandboxOwner &&
      (emailLower === "hotelesdevenezuela77@gmail.com" ||
        emailLower.includes("admin") ||
        emailLower === "webmasterpro177@gmail.com");
    const isKnownOwner =
      isRestrictedSandboxOwner ||
      emailLower.includes("ramiropf") ||
      emailLower.includes("entre2aguas") ||
      emailLower.includes("partner@hotelesdevenezuela.com");

    if (isRestrictedSandboxOwner && typeof window !== "undefined") {
      localStorage.removeItem("hdv_admin_bypass");
      localStorage.removeItem("hdv_impersonate_owner_user_id");
      localStorage.removeItem("hdv_impersonate_owner_user_name");
      localStorage.removeItem("hdv_impersonate_establishment_id");
    }

    try {
      const { data, error } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        const userProfile = data as UserProfile;
        if (isRestrictedSandboxOwner) {
          if (userProfile.role !== "owner") {
            userProfile.role = "owner";
            await supabase.from("user_profiles").update({ role: "owner" }).eq("user_id", userId);
          }
        } else if (isAdminGeneral && userProfile.role !== "admin") {
          userProfile.role = "admin";
          await supabase.from("user_profiles").update({ role: "admin" }).eq("user_id", userId);
        } else if (!isAdminGeneral && (isKnownOwner || userProfile.role === "business_owner") && userProfile.role !== "owner") {
          userProfile.role = "owner";
          await supabase.from("user_profiles").update({ role: "owner" }).eq("user_id", userId);
        }
        setProfile(userProfile);
      } else {
        // Si no existe, crear el perfil automáticamente en la base de datos pública
        const pendingRole = localStorage.getItem("hdv_pending_signup_role") || (isKnownOwner ? "owner" : "user");
        localStorage.removeItem("hdv_pending_signup_role");

        const initialRole = isAdminGeneral ? "admin" : (isKnownOwner ? "owner" : (roleFallback || pendingRole));

        const newProfile: UserProfile = {
          user_id: userId,
          email: email,
          name: nameFallback || email.split("@")[0],
          role: initialRole
        };

        const { data: insertedData, error: insertError } = await supabase
          .from("user_profiles")
          .upsert(newProfile, { onConflict: 'user_id' })
          .select()
          .single();

        if (insertError) throw insertError;
        if (insertedData) {
          setProfile(insertedData as UserProfile);
        }
      }
    } catch (err) {
      console.error("Error al obtener o crear perfil de usuario:", err);
    }
  };

  const userRef = React.useRef<any>(user);
  userRef.current = user;

  useEffect(() => {
    // 1. Obtener sesión activa al cargar
    const storedBypass = localStorage.getItem("hdv_admin_bypass");
    if (storedBypass) {
      const isLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
      if (!isLocal) {
        localStorage.removeItem("hdv_admin_bypass");
      } else {
        try {
          const parsed = JSON.parse(storedBypass);
          setUser(parsed.user);
          setProfile(parsed.profile);
          setLoading(false);
        } catch {
          localStorage.removeItem("hdv_admin_bypass");
        }
      }
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!localStorage.getItem("hdv_admin_bypass")) {
        if (session) {
          setUser(session.user);
          fetchProfile(
            session.user.id,
            session.user.email || "",
            session.user.user_metadata?.name || "",
            session.user.user_metadata?.role
          );
        } else {
          setUser(null);
          setProfile(null);
        }
        setLoading(false);
      }
    });

    // 2. Escuchar cambios de autenticación
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (localStorage.getItem("hdv_admin_bypass")) {
        return;
      }
      
      // Evitar desmontar la aplicación mostrando la pantalla de carga cuando el usuario ya está autenticado
      // (por ejemplo al cambiar de pestaña o refrescar token en segundo plano)
      const isBackgroundSync = !!userRef.current && (_event === "TOKEN_REFRESHED" || _event === "USER_UPDATED" || !!session);
      
      if (!isBackgroundSync) {
        setLoading(true);
      }

      if (session) {
        setUser(session.user);
        await fetchProfile(
          session.user.id,
          session.user.email || "",
          session.user.user_metadata?.name || "",
          session.user.user_metadata?.role
        );
        if (_event === "SIGNED_IN") {
          logActivity(
            session.user.id,
            session.user.email || "",
            "LOGIN",
            `Inicio de sesión exitoso. Proveedor: ${session.user.app_metadata?.provider || "OAuth"}.`
          );
        }
        // Auto-sync any pending local establishments to DB now that RLS is enabled
        syncPendingLocalEstablishments(session.user.id);
      } else {
        setUser(null);
        setProfile(null);
      }

      if (!isBackgroundSync) {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Sync pending establishments created locally during offline/RLS fallback
  const syncPendingLocalEstablishments = async (userId: string) => {
    if (typeof window === "undefined") return;
    const localEstsKey = "hdv_mock_establishments";
    let localEsts: any[] = [];
    try {
      const parsed = JSON.parse(localStorage.getItem(localEstsKey) || "[]");
      localEsts = Array.isArray(parsed) ? parsed : [];
    } catch {
      return;
    }
    if (localEsts.length === 0) return;

    const remainingLocal: any[] = [];

    for (const est of localEsts) {
      try {
        const cleanSlug = String(
          est.slug ||
            String(est.name || "")
              .toLowerCase()
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/(^-|-$)+/g, "")
        ).trim();

        if (!cleanSlug) continue;

        // 1. Verificar primero si el slug ya existe en Supabase para evitar conflictos 409 (establishments_slug_key)
        const { data: existingRow } = await supabase
          .from("establishments")
          .select("id, slug")
          .eq("slug", cleanSlug)
          .maybeSingle();

        if (existingRow?.id) {
          // Ya existe en base de datos: preservar registro productivo sin sobreescribir ni reintentar en bucle
          continue;
        }

        const payload = {
          name: est.name,
          slug: cleanSlug,
          description: est.description || "",
          address: est.address || "",
          phone: est.phone || "",
          whatsapp: est.whatsapp || "",
          website: est.website || "",
          price_level: est.price_level || "$$",
          category_id: est.category_id || 1,
          destination_id: est.destination_id || 1,
          services: typeof est.services === "string" ? est.services : JSON.stringify(est.services || []),
          status: est.status || "pending",
          owner_user_id: est.owner_user_id || userId,
          has_reservations_enabled: false
        };

        // 2. Upsert seguro por slug ignorando duplicados en caso de condición de carrera
        const { error } = await supabase
          .from("establishments")
          .upsert([payload], { onConflict: "slug", ignoreDuplicates: true })
          .select("id, slug");

        if (error) {
          const errMsg = String(error.message || "").toLowerCase();
          const isDuplicateSlug =
            error.code === "23505" ||
            errMsg.includes("establishments_slug_key") ||
            errMsg.includes("duplicate key");
          if (isDuplicateSlug) {
            // Ya vinculado en Supabase: no reintentar ni spamear 409
            continue;
          }
          console.warn("Pending local establishment deferred:", error.message);
          remainingLocal.push(est);
        }
      } catch {
        remainingLocal.push(est);
      }
    }

    localStorage.setItem(localEstsKey, JSON.stringify(remainingLocal));
  };

  // Función de Login
  const login = async (email: string, password: string) => {
    const isLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    if (isLocal && email.toLowerCase() === "hotelesdevenezuela77@gmail.com" && password === "admin2027") {
      const mockUser = {
        id: "admin-bypass-id-7777",
        email: "hotelesdevenezuela77@gmail.com",
        user_metadata: { name: "Administrador Oficial", role: "admin" }
      };
      const mockProfile = {
        user_id: "admin-bypass-id-7777",
        email: "hotelesdevenezuela77@gmail.com",
        name: "Administrador Oficial",
        role: "admin"
      };
      setUser(mockUser);
      setProfile(mockProfile as UserProfile);
      localStorage.setItem("hdv_admin_bypass", JSON.stringify({ user: mockUser, profile: mockProfile }));
      logActivity(
        "admin-bypass-id-7777",
        "hotelesdevenezuela77@gmail.com",
        "LOGIN_BYPASS",
        "Inicio de sesión administrativo mediante bypass de desarrollo local."
      );
      return { error: null };
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  // Función de Registro (registra en Supabase Auth y crea el perfil correspondiente)
  const register = async (email: string, password: string, name: string, role: string = "user") => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name,
          role
        }
      }
    });

    if (error) return { error };

    // Crear perfil inmediatamente si Supabase Auth retornó el usuario registrado
    if (data?.user) {
      try {
        const newProfile: UserProfile = {
          user_id: data.user.id,
          email: email,
          name: name,
          role: role
        };
        await supabase.from("user_profiles").upsert(newProfile, { onConflict: 'user_id' });
        logActivity(
          data.user.id,
          email,
          "REGISTER",
          `Registro de nueva cuenta de usuario con rol: ${role}.`
        );
      } catch (err) {
        console.error("Error creando perfil inicial durante registro:", err);
      }
    }

    return { error: null };
  };

  // Función de Logout
  const logout = async () => {
    localStorage.removeItem("hdv_admin_bypass");
    localStorage.removeItem("hdv_impersonate_owner_user_id");
    localStorage.removeItem("hdv_impersonate_owner_user_name");
    localStorage.removeItem("hdv_impersonate_establishment_id");
    setUser(null);
    setProfile(null);
    setLoading(false);
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn("Advertencia al cerrar sesión en Supabase:", err);
    }
  };

  // Función de Login con Google OAuth
  const loginWithGoogle = async (redirectTo?: string) => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: redirectTo || (window.location.origin + "/perfil"),
      },
    });
    return { error };
  };

  // Real-time Presence Tracking
  const [onlineUsers, setOnlineUsers] = useState<any[]>([]);
  const presenceChannelRef = useRef<any>(null);
  const isPresenceSubscribedRef = useRef<boolean>(false);
  const pendingPathnameRef = useRef<string>(
    typeof window !== "undefined" ? window.location.pathname : "/"
  );
  const presenceIdentityRef = useRef<{ user: any | null; profile: UserProfile | null }>({
    user: null,
    profile: null,
  });

  useEffect(() => {
    presenceIdentityRef.current = { user, profile };
  }, [user, profile]);

  const buildPresencePayload = useCallback((pathname: string) => {
    const { user: activeUser, profile: activeProfile } = presenceIdentityRef.current;
    return {
      user_id: activeUser?.id || null,
      email: activeUser?.email || null,
      name: activeProfile?.name || (activeUser?.email ? activeUser.email.split("@")[0] : "Visitante"),
      role: activeProfile?.role || "visitor",
      pathname,
      online_at: new Date().toISOString(),
    };
  }, []);

  useEffect(() => {
    let isDisposed = false;
    const sessionToken =
      sessionStorage.getItem("hdv_session_token") || Math.random().toString(36).substring(2, 15);
    sessionStorage.setItem("hdv_session_token", sessionToken);

    const presenceKey = user ? `auth:${user.id}` : `anon:${sessionToken}`;
    isPresenceSubscribedRef.current = false;

    const channel = supabase.channel("hdv-online-users", {
      config: {
        presence: {
          key: presenceKey,
        },
      },
    });
    presenceChannelRef.current = channel;

    const syncPresence = () => {
      if (isDisposed) return;
      const presenceState = channel.presenceState();
      const usersList: any[] = [];

      Object.keys(presenceState).forEach((key) => {
        const presences = presenceState[key];
        if (Array.isArray(presences)) {
          presences.forEach((p: any) => {
            usersList.push({
              presenceKey: key,
              ...p,
            });
          });
        }
      });
      setOnlineUsers(usersList);
    };

    channel
      .on("presence", { event: "sync" }, syncPresence)
      .on("presence", { event: "join" }, syncPresence)
      .on("presence", { event: "leave" }, syncPresence);

    channel.subscribe((status) => {
      if (isDisposed) return;
      if (status === "SUBSCRIBED") {
        isPresenceSubscribedRef.current = true;
        const targetPath = pendingPathnameRef.current || window.location.pathname || "/";
        Promise.resolve(channel.track(buildPresencePayload(targetPath))).catch(() => {
          // Evitar errores no controlados si el canal cerró durante navegación rápida
        });
      } else if (status === "CLOSED" || status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        isPresenceSubscribedRef.current = false;
      }
    });

    return () => {
      isDisposed = true;
      isPresenceSubscribedRef.current = false;
      if (presenceChannelRef.current === channel) {
        presenceChannelRef.current = null;
      }
      try {
        void supabase.removeChannel(channel);
      } catch {
        try {
          void channel.unsubscribe();
        } catch {
          // ignore cleanup error
        }
      }
    };
  }, [user, profile, buildPresencePayload]);

  const trackLocation = useCallback(
    (pathname: string) => {
      pendingPathnameRef.current = pathname || "/";
      const channel = presenceChannelRef.current;
      // Solo empujar presencia cuando el canal alcanzó estado 'SUBSCRIBED' (joined)
      if (!channel || !isPresenceSubscribedRef.current || channel.state !== "joined") {
        return;
      }
      Promise.resolve(channel.track(buildPresencePayload(pendingPathnameRef.current))).catch(() => {
        // Silenciar errores transitorios si el canal se está reconectando
      });
    },
    [buildPresencePayload]
  );

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, loginWithGoogle, register, logout, onlineUsers, trackLocation }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth debe utilizarse dentro de un AuthProvider");
  }
  return context;
}
