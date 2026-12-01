"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Bell,
  Check,
  LogIn,
  LogOut,
  Palette,
  Save,
  Settings,
  Snowflake,
  Sparkles,
  User as UserIcon,
  Volume2,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import type { ThemeId } from "@/types";

const THEMES: Array<{
  id: ThemeId;
  name: string;
  tagline: string;
  swatches: string[];
  emoji: string;
}> = [
  {
    id: "CLASSIC_CHRISTMAS",
    name: "Classic Christmas",
    tagline: "Warm crimson, pine evergreen & festive parchment",
    swatches: ["#c81e31", "#166534", "#d97706", "#fdf7f0"],
    emoji: "🎄",
  },
  {
    id: "WINTER_WONDERLAND",
    name: "Winter Wonderland",
    tagline: "Crisp arctic ice blue, frosted glass & silver glow",
    swatches: ["#0284c7", "#0f766e", "#4f46e5", "#eef6ff"],
    emoji: "❄️",
  },
  {
    id: "DARK_ELF",
    name: "Dark Elf Mode",
    tagline: "Cozy midnight velvet, neon ruby & starlight emerald",
    swatches: ["#0a1017", "#f43f5e", "#10b981", "#fbbf24"],
    emoji: "🌙",
  },
];

export default function SettingsPage() {
  const { user, prefs, copy, updatePrefs, logout, playSound, toast } = useApp();
  const router = useRouter();
  const [tab, setTab] = useState<"ui" | "account">("ui");
  const [displayName, setDisplayName] = useState(user?.name || "");
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (user?.name) setDisplayName(user.name);
  }, [user?.name]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSavingProfile(true);
    playSound("click");
    await updatePrefs({ name: displayName.trim() });
    setSavingProfile(false);
    playSound("success");
    toast("Profile display name updated!", "success");
  };

  const handleSignOut = async () => {
    playSound("click");
    await logout();
    router.push("/");
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-widest text-[var(--primary)]">
          Customize Your North Pole Experience
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold mt-1 flex items-center gap-2.5">
          <Settings className="w-7 h-7 text-[var(--primary)]" />
          Settings &amp; Preferences
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Changes save automatically to your browser{user ? " and your organizer profile" : ""}.
        </p>
      </div>

      {/* Two Required Settings Tabs */}
      <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)] max-w-md">
        <button
          type="button"
          onClick={() => {
            playSound("click");
            setTab("ui");
          }}
          className={`py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
            tab === "ui"
              ? "bg-[var(--surface)] shadow-sm text-[var(--primary)]"
              : "text-[var(--text-muted)]"
          }`}
        >
          <Palette className="w-4 h-4" />
          UI &amp; Fun Settings
        </button>
        <button
          type="button"
          onClick={() => {
            playSound("click");
            setTab("account");
          }}
          className={`py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
            tab === "account"
              ? "bg-[var(--surface)] shadow-sm text-[var(--primary)]"
              : "text-[var(--text-muted)]"
          }`}
        >
          <UserIcon className="w-4 h-4" />
          Account &amp; Alerts
        </button>
      </div>

      {/* TAB 1: UI & FUN SETTINGS */}
      {tab === "ui" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Theme Selector */}
          <div className="santa-card rounded-3xl p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold">Theme Selector</h2>
              <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                Pick the seasonal vibe that fits your holiday crew.
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              {THEMES.map((t) => {
                const selected = prefs.theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      playSound("pop");
                      updatePrefs({ theme: t.id });
                      toast(`Switched theme to ${t.name}!`, "info");
                    }}
                    className={`text-left p-4 rounded-2xl border-2 transition-all space-y-3 relative ${
                      selected
                        ? "border-[var(--primary)] bg-[var(--primary)]/8 shadow-md"
                        : "border-[var(--border)] hover:border-[var(--border-strong)] bg-[var(--surface-elevated)]"
                    }`}
                  >
                    {selected && (
                      <span className="absolute top-3 right-3 w-6 h-6 rounded-full bg-[var(--primary)] text-white flex items-center justify-center">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                    <div className="text-2xl">{t.emoji}</div>
                    <div>
                      <p className="font-display font-bold text-base">{t.name}</p>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-snug">
                        {t.tagline}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 pt-1">
                      {t.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="w-5 h-5 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toggles Card */}
          <div className="santa-card rounded-3xl p-6 sm:p-8 divide-y divide-[var(--border)]">
            {/* Snowfall Toggle */}
            <div className="py-4 first:pt-0 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center shrink-0">
                  <Snowflake className="w-5 h-5" />
                </span>
                <div>
                  <p className="font-bold text-sm sm:text-base">
                    Falling Snow Animation
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Toggle gentle canvas snowfall in the background (great for battery or accessibility).
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.snow_enabled}
                onClick={() => {
                  playSound("pop");
                  updatePrefs({ snow_enabled: !prefs.snow_enabled });
                }}
                className={`w-13 h-7 rounded-full transition-colors p-0.5 shrink-0 ${
                  prefs.snow_enabled ? "bg-[var(--primary)]" : "bg-[var(--border-strong)]"
                }`}
              >
                <span
                  className={`block w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
                    prefs.snow_enabled ? "translate-x-6" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {/* Sound Effects Toggle */}
            <div className="py-4 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                  <Volume2 className="w-5 h-5" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-sm sm:text-base">
                      Festive Sound Effects
                    </p>
                    <button
                      type="button"
                      onClick={() => playSound("jingle")}
                      className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--primary)]/15 hover:text-[var(--primary)] transition-colors"
                    >
                      Test Jingle 🔔
                    </button>
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">
                    Holiday chimes, gift unwrap sparkles, and reveal fanfare audio.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.sound_effects}
                onClick={() => {
                  const next = !prefs.sound_effects;
                  updatePrefs({ sound_effects: next });
                  if (next) setTimeout(() => playSound("jingle"), 50);
                }}
                className={`w-13 h-7 rounded-full transition-colors p-0.5 shrink-0 ${
                  prefs.sound_effects ? "bg-[var(--secondary)]" : "bg-[var(--border-strong)]"
                }`}
              >
                <span
                  className={`block w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
                    prefs.sound_effects ? "translate-x-6" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {/* Funny Mode Toggle */}
            <div className="py-4 last:pb-0 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="font-bold text-sm sm:text-base">
                      Funny Holiday Copy Mode
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Switch between cheeky holiday humor and crisp, polite corporate copy.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs.funny_mode}
                  onClick={() => {
                    playSound("pop");
                    updatePrefs({ funny_mode: !prefs.funny_mode });
                  }}
                  className={`w-13 h-7 rounded-full transition-colors p-0.5 shrink-0 ${
                    prefs.funny_mode ? "bg-amber-500" : "bg-[var(--border-strong)]"
                  }`}
                >
                  <span
                    className={`block w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
                      prefs.funny_mode ? "translate-x-6" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Live Copy Preview */}
              <div className="rounded-2xl bg-[var(--surface-muted)] p-3.5 text-xs space-y-1">
                <p className="font-bold uppercase tracking-wider text-[10px] text-[var(--text-muted)]">
                  Live Copy Preview ({prefs.funny_mode ? "Funny Mode ON" : "Polite Mode"})
                </p>
                <p>
                  • Shuffle CTA: <strong>&ldquo;{copy.shuffleButton}&rdquo;</strong>
                </p>
                <p>
                  • Empty Wishlist: <strong>&ldquo;{copy.emptyWishlist}&rdquo;</strong>
                </p>
                <p>
                  • Loading State: <strong>&ldquo;{copy.loadingMessages[0]}&rdquo;</strong>
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* TAB 2: ACCOUNT & NOTIFICATIONS */}
      {tab === "account" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {!user ? (
            <div className="santa-card rounded-3xl p-8 text-center space-y-4">
              <div className="text-4xl">🔐</div>
              <h2 className="font-display text-xl font-bold">
                Sign In to Manage Organizer Alerts
              </h2>
              <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
                Your UI theme, snowfall, and sound settings already work without an
                account. Sign in as an organizer to configure email notifications and
                sync preferences across devices.
              </p>
              <Link
                href="/auth"
                className="btn-primary px-6 py-3 rounded-2xl text-sm inline-flex items-center gap-2"
              >
                <LogIn className="w-4 h-4" />
                Organizer Login
              </Link>
            </div>
          ) : (
            <>
              {/* Notification Toggle */}
              <div className="santa-card rounded-3xl p-6 sm:p-8">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span className="w-10 h-10 rounded-xl bg-[var(--primary)]/15 text-[var(--primary)] flex items-center justify-center shrink-0">
                      <Bell className="w-5 h-5" />
                    </span>
                    <div>
                      <p className="font-bold text-base">
                        Email Alerts on Participant Acknowledgement
                      </p>
                      <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                        Receive a spoiler-free email whenever someone clicks &ldquo;Accept Mission&rdquo; from their magic link.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs.notify_on_acknowledge}
                    onClick={() => {
                      playSound("pop");
                      updatePrefs({
                        notify_on_acknowledge: !prefs.notify_on_acknowledge,
                      });
                      toast(
                        !prefs.notify_on_acknowledge
                          ? "Acknowledgement email alerts enabled."
                          : "Acknowledgement email alerts paused.",
                        "info"
                      );
                    }}
                    className={`w-13 h-7 rounded-full transition-colors p-0.5 shrink-0 ${
                      prefs.notify_on_acknowledge
                        ? "bg-[var(--primary)]"
                        : "bg-[var(--border-strong)]"
                    }`}
                  >
                    <span
                      className={`block w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
                        prefs.notify_on_acknowledge ? "translate-x-6" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Profile Details & Sign Out */}
              <div className="santa-card rounded-3xl p-6 sm:p-8 space-y-5">
                <div>
                  <h2 className="font-display text-xl font-bold">
                    Organizer Profile
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Signed in via{" "}
                    <strong className="uppercase">{user.auth_provider}</strong> •{" "}
                    {user.email}
                  </p>
                </div>

                <form onSubmit={handleSaveName} className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="input-festive flex-1 px-4 py-2.5 rounded-xl text-sm"
                    placeholder="Organizer display name"
                  />
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="btn-secondary px-5 py-2.5 rounded-xl text-sm inline-flex items-center justify-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    {savingProfile ? "Saving..." : "Save Name"}
                  </button>
                </form>

                <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between">
                  <p className="text-xs text-[var(--text-muted)]">
                    Ready to park the sleigh for now?
                  </p>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="btn-outline px-4 py-2.5 rounded-xl text-sm inline-flex items-center gap-2 text-rose-600 dark:text-rose-400 border-rose-500/35 hover:bg-rose-500/10"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            </>
          )}
        </motion.div>
      )}
    </div>
  );
}
