"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Gift, Lock, Mail, Sparkles, User as UserIcon } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function AuthPage() {
  const { user, loadingAuth, capabilities, prefs, refreshSession, playSound, toast } =
    useApp();
  const router = useRouter();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loadingAuth && user) {
      router.replace("/dashboard");
    }
  }, [loadingAuth, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    playSound("click");

    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login" ? { email, password } : { name, email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }

      playSound("success");
      await refreshSession();
      toast(
        mode === "login"
          ? "Welcome back to Secret Santa HQ!"
          : "Organizer account created! Let's plan a gift exchange.",
        "success"
      );
      router.push("/dashboard");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    playSound("pop");
    if (capabilities.googleOAuthConfigured) {
      window.location.href = "/api/auth/google";
      return;
    }

    setGoogleBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/google-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to sign in with Google.");
        return;
      }
      playSound("jingle");
      await refreshSession();
      toast("Signed in with Google (Local Demo Account)!", "success");
      router.push("/dashboard");
    } catch {
      setError("Unable to reach server.");
    } finally {
      setGoogleBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="santa-card rounded-3xl p-6 sm:p-8 space-y-6"
      >
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-[var(--primary)] text-white flex items-center justify-center mx-auto shadow-lg">
            <Gift className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">
            {mode === "login"
              ? prefs.funny_mode
                ? "Chief Elf Sign In"
                : "Organizer Sign In"
              : prefs.funny_mode
                ? "Become a Chief Elf"
                : "Create Organizer Account"}
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Only organizers need an account — participants use private magic links!
          </p>
        </div>

        {/* Google Sign-In Button */}
        <div className="space-y-2">
          <button
            type="button"
            disabled={googleBusy}
            onClick={handleGoogleSignIn}
            className="w-full btn-outline py-3 px-4 rounded-2xl text-sm font-bold flex items-center justify-center gap-3"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
              />
            </svg>
            {googleBusy
              ? "Connecting to North Pole..."
              : capabilities.googleOAuthConfigured
                ? "Continue with Google"
                : "Continue with Google (Instant Local Demo)"}
          </button>
          {!capabilities.googleOAuthConfigured && (
            <p className="text-[11px] text-center text-[var(--text-muted)]">
              <Sparkles className="w-3 h-3 inline mr-1 text-amber-500" />
              Zero-config mode active! Add{" "}
              <code className="font-mono">GOOGLE_CLIENT_ID</code> in{" "}
              <code className="font-mono">.env.local</code> for live Google OAuth.
            </p>
          )}
        </div>

        <div className="relative flex items-center">
          <div className="flex-1 border-t border-[var(--border)]" />
          <span className="px-3 text-xs font-semibold text-[var(--text-muted)] uppercase">
            or with email
          </span>
          <div className="flex-1 border-t border-[var(--border)]" />
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[var(--surface-muted)]">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`py-2 rounded-xl text-sm font-bold transition-all ${
              mode === "login"
                ? "bg-[var(--surface)] shadow-sm text-[var(--text-main)]"
                : "text-[var(--text-muted)]"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`py-2 rounded-xl text-sm font-bold transition-all ${
              mode === "register"
                ? "bg-[var(--surface)] shadow-sm text-[var(--text-main)]"
                : "text-[var(--text-muted)]"
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="rounded-2xl bg-rose-500/12 border border-rose-500/30 text-rose-600 dark:text-rose-300 px-4 py-3 text-sm font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Your Name
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Holly Claus"
                  className="input-festive w-full pl-10 pr-4 py-3 rounded-xl text-sm"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-festive w-full pl-10 pr-4 py-3 rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="input-festive w-full pl-10 pr-4 py-3 rounded-xl text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full py-3.5 rounded-2xl text-sm"
          >
            {submitting
              ? "Checking Santa's List..."
              : mode === "login"
                ? "Enter Organizer HQ"
                : "Create Free Organizer Account"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
