"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Gift,
  LayoutDashboard,
  Mail,
  Settings,
  Snowflake,
  Volume2,
  VolumeX,
  LogOut,
  LogIn,
  Menu,
  X,
  Sparkles,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { FairyLights } from "./FairyLights";

export function Navbar() {
  const { user, prefs, capabilities, updatePrefs, logout, playSound } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(href));

  const handleSignOut = async () => {
    playSound("click");
    await logout();
    setMobileOpen(false);
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--bg-base)_84%,transparent)]">
      <FairyLights />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          onClick={() => playSound("click")}
          className="flex items-center gap-2.5 group shrink-0"
        >
          <span className="w-10 h-10 rounded-2xl bg-[var(--primary)] text-white flex items-center justify-center shadow-md group-hover:rotate-6 transition-transform">
            <Gift className="w-5 h-5" />
          </span>
          <div className="leading-tight">
            <span className="font-display font-bold text-lg tracking-tight block">
              Secret Santa HQ
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
              {prefs.funny_mode ? "North Pole Ops" : "Blind Exchange"}
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1.5">
          {user && (
            <>
              <Link
                href="/dashboard"
                onClick={() => playSound("click")}
                className={`px-3.5 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors ${
                  isActive("/dashboard") || isActive("/events")
                    ? "bg-[var(--primary)] text-white"
                    : "hover:bg-[var(--surface-muted)]"
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Link>
              <Link
                href="/mailroom"
                onClick={() => playSound("click")}
                className={`px-3.5 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors ${
                  isActive("/mailroom")
                    ? "bg-[var(--primary)] text-white"
                    : "hover:bg-[var(--surface-muted)]"
                }`}
              >
                <Mail className="w-4 h-4" />
                Mailroom
                {!capabilities.resendConfigured && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-300 font-bold">
                    DEV
                  </span>
                )}
              </Link>
            </>
          )}
          <Link
            href="/settings"
            onClick={() => playSound("click")}
            className={`px-3.5 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors ${
              isActive("/settings")
                ? "bg-[var(--primary)] text-white"
                : "hover:bg-[var(--surface-muted)]"
            }`}
          >
            <Settings className="w-4 h-4" />
            Settings
          </Link>
        </nav>

        {/* Quick Controls + Auth */}
        <div className="hidden md:flex items-center gap-2">
          <button
            onClick={() => {
              playSound("pop");
              updatePrefs({ snow_enabled: !prefs.snow_enabled });
            }}
            title={prefs.snow_enabled ? "Turn snowfall off" : "Turn snowfall on"}
            className={`p-2 rounded-xl border transition-colors ${
              prefs.snow_enabled
                ? "border-[var(--primary)]/40 bg-[var(--primary)]/10 text-[var(--primary)]"
                : "border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
            }`}
            aria-label="Toggle snowfall"
          >
            <Snowflake className="w-4 h-4" />
          </button>

          <button
            onClick={() => {
              const next = !prefs.sound_effects;
              updatePrefs({ sound_effects: next });
              if (next) {
                setTimeout(() => playSound("jingle"), 40);
              }
            }}
            title={prefs.sound_effects ? "Mute sound effects" : "Enable sound effects"}
            className={`p-2 rounded-xl border transition-colors ${
              prefs.sound_effects
                ? "border-[var(--secondary)]/40 bg-[var(--secondary)]/10 text-[var(--secondary)]"
                : "border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
            }`}
            aria-label="Toggle sound effects"
          >
            {prefs.sound_effects ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-2 pl-2 ml-1 border-l border-[var(--border)]">
              <div className="text-right hidden lg:block">
                <p className="text-xs font-bold leading-tight max-w-[140px] truncate">
                  {user.name}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] max-w-[140px] truncate">
                  {user.email}
                </p>
              </div>
              <button
                onClick={handleSignOut}
                className="btn-outline px-3 py-2 rounded-xl text-xs flex items-center gap-1.5"
                title="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              onClick={() => playSound("click")}
              className="btn-primary px-4 py-2 rounded-xl text-sm flex items-center gap-2 ml-1"
            >
              <LogIn className="w-4 h-4" />
              Organizer Login
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden p-2 rounded-xl border border-[var(--border)]"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 space-y-2 shadow-xl">
          {user && (
            <>
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-semibold hover:bg-[var(--surface-muted)]"
              >
                <LayoutDashboard className="w-4 h-4" />
                Event Dashboard
              </Link>
              <Link
                href="/mailroom"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-semibold hover:bg-[var(--surface-muted)]"
              >
                <Mail className="w-4 h-4" />
                North Pole Mailroom
              </Link>
            </>
          )}
          <Link
            href="/settings"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-semibold hover:bg-[var(--surface-muted)]"
          >
            <Settings className="w-4 h-4" />
            Settings & Themes
          </Link>

          <div className="flex items-center gap-2 pt-2 border-t border-[var(--border)]">
            <button
              onClick={() => updatePrefs({ snow_enabled: !prefs.snow_enabled })}
              className="flex-1 btn-outline py-2 rounded-xl text-xs flex items-center justify-center gap-1.5"
            >
              <Snowflake className="w-3.5 h-3.5" />
              Snow: {prefs.snow_enabled ? "On" : "Off"}
            </button>
            <button
              onClick={() => updatePrefs({ funny_mode: !prefs.funny_mode })}
              className="flex-1 btn-outline py-2 rounded-xl text-xs flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Funny: {prefs.funny_mode ? "On" : "Off"}
            </button>
          </div>

          {user ? (
            <button
              onClick={handleSignOut}
              className="w-full btn-outline py-2.5 rounded-xl text-sm flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Sign Out ({user.name})
            </button>
          ) : (
            <Link
              href="/auth"
              onClick={() => setMobileOpen(false)}
              className="w-full btn-primary py-2.5 rounded-xl text-sm flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              Organizer Login
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
