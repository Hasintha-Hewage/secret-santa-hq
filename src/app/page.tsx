"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  EyeOff,
  Gift,
  Heart,
  Lock,
  MessageCircleQuestion,
  PartyPopper,
  Shuffle,
  Sparkles,
  Users,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import type { ThemeId } from "@/types";

const THEME_PILLS: Array<{ id: ThemeId; label: string; emoji: string }> = [
  { id: "CLASSIC_CHRISTMAS", label: "Classic Christmas", emoji: "🎄" },
  { id: "WINTER_WONDERLAND", label: "Winter Wonderland", emoji: "❄️" },
  { id: "DARK_ELF", label: "Dark Elf", emoji: "🌙" },
];

export default function HomePage() {
  const { user, prefs, copy, updatePrefs, playSound } = useApp();

  const features = [
    {
      icon: Shuffle,
      title: "Fair Derangement + Exclusions",
      desc: "Cryptographically random shuffling guarantees nobody draws themselves, avoids boring 2-person swaps, and honors optional 'Do Not Pair' rules for couples or siblings.",
    },
    {
      icon: EyeOff,
      title: "Airtight Blind Organizer Mode",
      desc: "Organizers track who has acknowledged their email and updated wishlists, while pairings are strictly excluded at the API & SQL level until the Grand Reveal.",
    },
    {
      icon: Gift,
      title: "Interactive Gift Unwrap",
      desc: "Participants open their private magic link (no login needed!) and tap a shaking animated gift box that bursts with confetti to reveal their secret recipient.",
    },
    {
      icon: Heart,
      title: "Live Wishlists & Avoid Notes",
      desc: "Participants add gift ideas, shopping links, and 'please don't buy me...' notes anytime. Their Secret Santa sees updates instantly.",
    },
    {
      icon: MessageCircleQuestion,
      title: "Anonymous Santa Q&A",
      desc: "Need to ask your giftee their hoodie size or favorite coffee roast? Send anonymous Elf Notes back and forth without blowing your cover.",
    },
    {
      icon: PartyPopper,
      title: "The Grand Reveal",
      desc: "Protected behind a dramatic 'Type REVEAL' confirmation modal, countdown curtain drop, fanfare chimes, and a celebratory pairing circle showcase.",
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-16 space-y-20">
      {/* Hero Section */}
      <section className="grid lg:grid-cols-12 gap-10 items-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="lg:col-span-7 space-y-6"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wide uppercase bg-[var(--badge-bg)] text-[var(--badge-text)]">
            <Sparkles className="w-3.5 h-3.5" />
            {prefs.funny_mode
              ? "Certified 100% Spoiler-Proof by North Pole Legal"
              : "Zero-Spoiler Blind Organizer Secret Santa"}
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.08] tracking-tight">
            {copy.heroTagline}
          </h1>

          <p className="text-base sm:text-lg text-[var(--text-muted)] max-w-xl leading-relaxed">
            {copy.heroSubcopy}
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Link
              href={user ? "/dashboard" : "/auth"}
              onClick={() => playSound("jingle")}
              className="btn-primary px-6 py-3.5 rounded-2xl text-base inline-flex items-center gap-2.5"
            >
              {user ? "Go to My Dashboard" : "Host a Secret Santa"}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/settings"
              onClick={() => playSound("click")}
              className="btn-outline px-5 py-3.5 rounded-2xl text-sm inline-flex items-center gap-2"
            >
              Customize Vibe &amp; Sound
            </Link>
          </div>

          {/* Live Theme & Funny Mode Switcher */}
          <div className="pt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[var(--text-muted)] mr-1">
              Try a theme:
            </span>
            {THEME_PILLS.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  playSound("pop");
                  updatePrefs({ theme: t.id });
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  prefs.theme === t.id
                    ? "bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm"
                    : "border-[var(--border)] hover:bg-[var(--surface-muted)]"
                }`}
              >
                {t.emoji} {t.label}
              </button>
            ))}
            <button
              onClick={() => {
                playSound("pop");
                updatePrefs({ funny_mode: !prefs.funny_mode });
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                prefs.funny_mode
                  ? "bg-amber-500/15 border-amber-500/50 text-amber-700 dark:text-amber-300"
                  : "border-[var(--border)] text-[var(--text-muted)]"
              }`}
            >
              🤪 Funny Mode: {prefs.funny_mode ? "ON" : "OFF"}
            </button>
          </div>
        </motion.div>

        {/* Animated Festive Preview Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, delay: 0.1 }}
          className="lg:col-span-5"
        >
          <div className="santa-card rounded-3xl p-6 sm:p-8 relative overflow-hidden">
            <div className="h-2 w-full candy-stripe rounded-full mb-6 opacity-90" />

            <div className="flex items-center justify-between mb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Live Preview
                </p>
                <h2 className="font-display text-xl font-bold">
                  Office Holiday Chaos 🎄
                </h2>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                SHUFFLED
              </span>
            </div>

            <div className="santa-card-muted rounded-2xl p-4 mb-5 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[var(--primary)]/15 text-[var(--primary)] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div className="text-xs leading-relaxed">
                <p className="font-bold text-sm">{copy.blindBannerTitle}</p>
                <p className="text-[var(--text-muted)]">
                  Assignments hidden even from the organizer until you type{" "}
                  <code className="font-mono font-bold px-1 py-0.5 rounded bg-[var(--surface)]">
                    REVEAL
                  </code>
                  .
                </p>
              </div>
            </div>

            <div className="space-y-2.5 mb-6">
              {[
                { name: "Maya Lin", status: "Acknowledged", wish: "3 items", ready: true },
                { name: "Devon Brooks", status: "Acknowledged", wish: "2 items", ready: true },
                { name: "Priya Nair", status: "Pending", wish: "Mystery Box", ready: false },
              ].map((row, i) => (
                <motion.div
                  key={row.name}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 + i * 0.1 }}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-full bg-[var(--primary)]/15 text-[var(--primary)] font-bold text-xs flex items-center justify-center">
                      {row.name[0]}
                    </span>
                    <div>
                      <p className="font-semibold leading-tight">{row.name}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Match: •••••••• (Vault Locked)
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                      row.ready
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    }`}
                  >
                    {row.ready ? "✅ Ready" : "⏳ Pending"}
                  </span>
                </motion.div>
              ))}
            </div>

            <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
              <span className="flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[var(--secondary)]" />
                {copy.readyCounter(2, 3)}
              </span>
              <span className="animate-float-slow text-2xl select-none">🎁</span>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Feature Grid */}
      <section className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="font-display text-3xl sm:text-4xl font-bold">
            Everything You Need for Holiday Cheer
          </h2>
          <p className="text-[var(--text-muted)]">
            Built for families, friend groups, and remote teams who want maximum fun and zero accidental spoilers.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f, idx) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ delay: idx * 0.06 }}
                className="santa-card rounded-3xl p-6 space-y-3 hover:-translate-y-1 transition-transform"
              >
                <div className="w-11 h-11 rounded-2xl bg-[var(--primary)]/12 text-[var(--primary)] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-bold">{f.title}</h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                  {f.desc}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="santa-card rounded-3xl p-8 sm:p-10">
        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              step: "01",
              emoji: "📝",
              title: "Create & Add Elves",
              text: "Set your budget, exchange date, and optional 'Do Not Pair' exclusions. Add participants one-by-one or paste a list in bulk.",
            },
            {
              step: "02",
              emoji: "🎲",
              title: "Unleash the Shuffle",
              text: "Our derangement engine pairs everyone fairly and sends private magic links. Track acknowledgements blindly without seeing a single pair.",
            },
            {
              step: "03",
              emoji: "🎊",
              title: "Unwrap & Grand Reveal",
              text: "Participants unwrap their gift box, update wishlists, and chat anonymously. When the party wraps up, type REVEAL to unmask everyone!",
            },
          ].map((item) => (
            <div key={item.step} className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="text-3xl">{item.emoji}</span>
                <span className="text-xs font-extrabold tracking-widest uppercase text-[var(--primary)]">
                  Step {item.step}
                </span>
              </div>
              <h3 className="font-display text-xl font-bold">{item.title}</h3>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
