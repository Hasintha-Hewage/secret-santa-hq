"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { getCopy, type HolidayCopy } from "@/lib/copy";
import { playHolidaySound, type SoundEffect } from "@/lib/sounds";
import type { ThemeId, User, UserSettings } from "@/types";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info, X, AlertTriangle } from "lucide-react";

const LOCAL_STORAGE_KEY = "ssanta_ui_prefs_v1";

export interface LocalUiPrefs {
  theme: ThemeId;
  snow_enabled: boolean;
  sound_effects: boolean;
  funny_mode: boolean;
  notify_on_acknowledge: boolean;
}

const DEFAULT_PREFS: LocalUiPrefs = {
  theme: "CLASSIC_CHRISTMAS",
  snow_enabled: true,
  sound_effects: true,
  funny_mode: true,
  notify_on_acknowledge: true,
};

export interface ToastItem {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

interface AppContextValue {
  user: User | null;
  loadingAuth: boolean;
  prefs: LocalUiPrefs;
  capabilities: {
    googleOAuthConfigured: boolean;
    resendConfigured: boolean;
  };
  copy: HolidayCopy;
  playSound: (effect: SoundEffect) => void;
  updatePrefs: (
    patch: Partial<LocalUiPrefs> & { name?: string }
  ) => Promise<void>;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
  toast: (message: string, type?: ToastItem["type"]) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [prefs, setPrefs] = useState<LocalUiPrefs>(DEFAULT_PREFS);
  const [capabilities, setCapabilities] = useState({
    googleOAuthConfigured: false,
    resendConfigured: false,
  });
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Hydrate prefs from localStorage immediately on client mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<LocalUiPrefs>;
        setPrefs((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // ignore localStorage errors
    }
  }, []);

  // Apply theme attribute to <html>
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", prefs.theme);
  }, [prefs.theme]);

  const toast = useCallback(
    (message: string, type: ToastItem["type"] = "info") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        authenticated: boolean;
        user: User | null;
        settings: UserSettings | null;
        capabilities?: {
          googleOAuthConfigured: boolean;
          resendConfigured: boolean;
        };
      };

      setUser(data.user);
      if (data.capabilities) {
        setCapabilities(data.capabilities);
      }
      if (data.settings) {
        const synced: LocalUiPrefs = {
          theme: data.settings.theme,
          snow_enabled: data.settings.snow_enabled,
          sound_effects: data.settings.sound_effects,
          funny_mode: data.settings.funny_mode,
          notify_on_acknowledge: data.settings.notify_on_acknowledge,
        };
        setPrefs(synced);
        try {
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(synced));
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore network error on initial check
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const updatePrefs = useCallback(
    async (patch: Partial<LocalUiPrefs> & { name?: string }) => {
      const { name, ...uiPatch } = patch;
      setPrefs((prev) => {
        const next = { ...prev, ...uiPatch };
        try {
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });

      if (user) {
        const res = await fetch("/api/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.user) setUser(data.user);
        }
      } else if (name) {
        // Not logged in, ignore name change
      }
    },
    [user]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    toast("Signed out. Happy holidays!", "info");
  }, [toast]);

  const playSound = useCallback(
    (effect: SoundEffect) => {
      playHolidaySound(effect, prefs.sound_effects);
    },
    [prefs.sound_effects]
  );

  const copy = useMemo(() => getCopy(prefs.funny_mode), [prefs.funny_mode]);

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      loadingAuth,
      prefs,
      capabilities,
      copy,
      playSound,
      updatePrefs,
      refreshSession,
      logout,
      toast,
    }),
    [
      user,
      loadingAuth,
      prefs,
      capabilities,
      copy,
      playSound,
      updatePrefs,
      refreshSession,
      logout,
      toast,
    ]
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      {/* Global Toast Container */}
      <div
        className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
        aria-live="polite"
      >
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 20, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              className="pointer-events-auto santa-card rounded-2xl px-4 py-3 flex items-start gap-3 text-sm shadow-xl"
            >
              {t.type === "success" && (
                <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-500 mt-0.5" />
              )}
              {t.type === "error" && (
                <AlertTriangle className="w-5 h-5 shrink-0 text-rose-500 mt-0.5" />
              )}
              {t.type === "info" && (
                <Info className="w-5 h-5 shrink-0 text-sky-500 mt-0.5" />
              )}
              <span className="flex-1 font-medium leading-snug">{t.message}</span>
              <button
                onClick={() =>
                  setToasts((prev) => prev.filter((item) => item.id !== t.id))
                }
                className="opacity-60 hover:opacity-100 transition-opacity"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
