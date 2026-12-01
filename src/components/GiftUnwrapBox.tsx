"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import {
  CheckCircle2,
  ExternalLink,
  EyeOff,
  Gift,
  Heart,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useApp } from "./AppProvider";
import type { WishlistItem } from "@/types";

interface GiftUnwrapBoxProps {
  recipientName: string;
  recipientWishlist: WishlistItem[];
  recipientAvoidNotes: string;
  recipientUpdatedAt: string | null;
  acknowledged: boolean;
  acknowledging: boolean;
  onAcknowledge: () => Promise<void>;
  onRefresh: () => Promise<void>;
}

export function GiftUnwrapBox({
  recipientName,
  recipientWishlist,
  recipientAvoidNotes,
  recipientUpdatedAt,
  acknowledged,
  acknowledging,
  onAcknowledge,
  onRefresh,
}: GiftUnwrapBoxProps) {
  const { copy, playSound } = useApp();
  const [unwrapped, setUnwrapped] = useState(false);
  const [bursting, setBursting] = useState(false);

  const handleUnwrap = () => {
    if (bursting) return;
    setBursting(true);
    playSound("pop");

    setTimeout(() => {
      playSound("unwrap");
      confetti({
        particleCount: 95,
        spread: 80,
        origin: { y: 0.58 },
        colors: ["#dc2626", "#16a34a", "#f59e0b", "#38bdf8", "#f472b6"],
      });
      setUnwrapped(true);
      setBursting(false);
    }, 520);
  };

  return (
    <div className="santa-card rounded-3xl p-6 sm:p-8 relative overflow-hidden">
      <AnimatePresence mode="wait">
        {!unwrapped ? (
          <motion.div
            key="wrapped-box"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.15 }}
            className="py-8 sm:py-12 flex flex-col items-center text-center space-y-6"
          >
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[var(--primary)]">
                <Sparkles className="w-3.5 h-3.5" />
                Top Secret Assignment
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold">
                {acknowledged
                  ? "Tap to Peek at Your Match Again"
                  : "Your Secret Match Awaits Inside!"}
              </h2>
              <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
                {copy.giftTapPrompt}
              </p>
            </div>

            {/* Interactive 3D-Styled Shaking Gift Box */}
            <motion.button
              type="button"
              onClick={handleUnwrap}
              aria-label="Unwrap gift box to reveal your Secret Santa match"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              animate={
                bursting
                  ? {
                      rotate: [0, -14, 14, -18, 18, 0],
                      scale: [1, 1.12, 1.18, 0.95, 1.25],
                    }
                  : {
                      rotate: [0, -3.5, 3.5, -2.5, 2.5, 0],
                      y: [0, -6, 0],
                    }
              }
              transition={
                bursting
                  ? { duration: 0.5 }
                  : { duration: 2.2, repeat: Infinity, repeatDelay: 0.6 }
              }
              className="relative group cursor-pointer focus:outline-none my-4"
            >
              {/* Soft festive aura */}
              <div className="absolute -inset-6 rounded-full bg-[var(--primary)]/20 blur-2xl group-hover:bg-[var(--primary)]/30 transition-colors" />

              <div className="relative w-44 h-44 sm:w-52 sm:h-52 flex flex-col items-center justify-end">
                {/* Ribbon Bow */}
                <div className="flex items-end justify-center -mb-2 z-20">
                  <div className="w-11 h-8 rounded-full border-[6px] border-amber-400 -rotate-25 -mr-2 bg-amber-300/30 shadow-md" />
                  <div className="w-6 h-6 rounded-full bg-amber-400 z-10 shadow-md" />
                  <div className="w-11 h-8 rounded-full border-[6px] border-amber-400 rotate-25 -ml-2 bg-amber-300/30 shadow-md" />
                </div>

                {/* Gift Lid */}
                <motion.div
                  animate={bursting ? { y: -34, rotate: -14 } : { y: 0, rotate: 0 }}
                  className="w-44 sm:w-52 h-11 rounded-2xl bg-gradient-to-b from-red-500 to-red-700 border-b-4 border-red-900/40 shadow-xl relative z-20 flex items-center justify-center"
                >
                  <div className="w-8 h-full bg-gradient-to-b from-amber-300 to-amber-500 shadow-inner" />
                </motion.div>

                {/* Gift Body */}
                <div className="w-40 sm:w-48 h-28 sm:h-32 -mt-1 rounded-b-2xl bg-gradient-to-br from-red-600 via-red-700 to-rose-900 shadow-2xl relative overflow-hidden flex items-center justify-center">
                  {/* Vertical Ribbon */}
                  <div className="absolute inset-y-0 w-8 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 shadow-md" />
                  {/* Horizontal Ribbon */}
                  <div className="absolute inset-x-0 h-7 bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 opacity-95 shadow-sm" />
                  {/* Center Tag */}
                  <div className="relative z-10 px-3 py-1 rounded-full bg-white/95 text-red-700 font-extrabold text-[11px] uppercase tracking-wider shadow-md">
                    Tap to Open
                  </div>
                </div>
              </div>
            </motion.button>

            <button
              type="button"
              onClick={handleUnwrap}
              className="btn-primary px-6 py-3 rounded-2xl text-sm inline-flex items-center gap-2"
            >
              <Gift className="w-4 h-4" />
              Unwrap My Gift Box
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="revealed-card"
            initial={{ opacity: 0, scale: 0.9, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
            className="space-y-6"
          >
            {/* Revealed Match Banner */}
            <div className="rounded-3xl p-6 sm:p-8 text-center space-y-4 bg-gradient-to-br from-[var(--primary)]/12 via-amber-500/10 to-[var(--secondary)]/12 border border-[var(--border-strong)] relative">
              <button
                type="button"
                onClick={() => {
                  playSound("click");
                  setUnwrapped(false);
                }}
                className="absolute top-4 right-4 btn-outline px-2.5 py-1.5 rounded-xl text-[11px] inline-flex items-center gap-1"
                title="Hide match if someone walks by!"
              >
                <EyeOff className="w-3.5 h-3.5" />
                Re-wrap
              </button>

              <p className="text-xs font-extrabold uppercase tracking-widest text-[var(--primary)]">
                🎅 Shhh! You Are Secret Santa For...
              </p>

              <motion.h2
                initial={{ scale: 0.75, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1, type: "spring", stiffness: 280 }}
                className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight"
              >
                {recipientName} 🎁
              </motion.h2>

              {/* Accept Mission CTA */}
              <div className="pt-2">
                {acknowledged ? (
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs sm:text-sm font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    {copy.missionAcceptedBadge} — Organizer Notified!
                  </div>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={acknowledging}
                      onClick={onAcknowledge}
                      className="btn-secondary px-7 py-3.5 rounded-2xl text-sm sm:text-base inline-flex items-center gap-2 shadow-lg"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                      {acknowledging
                        ? "Notifying Chief Elf..."
                        : `${copy.acceptMissionBtn} 🎁`}
                    </button>
                    <p className="text-xs text-[var(--text-muted)]">
                      Click above to let your organizer know you&apos;ve received your match!
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Recipient's Live Wishlist */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Heart className="w-5 h-5 text-rose-500" />
                  <h3 className="font-display text-xl font-bold">
                    {recipientName}&apos;s Wishlist
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="btn-outline px-3 py-1.5 rounded-xl text-xs inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Check Updates
                </button>
              </div>

              {recipientWishlist.length === 0 ? (
                <div className="santa-card-muted rounded-2xl p-6 text-center space-y-1.5">
                  <div className="text-3xl">🎲</div>
                  <p className="font-bold text-sm">{copy.emptyWishlist}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Tip: Send {recipientName} an anonymous hint request in the{" "}
                    <strong>Elf Notes</strong> tab!
                  </p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {recipientWishlist.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl p-4 border border-[var(--border)] bg-[var(--surface-elevated)] space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-sm leading-snug">{item.title}</p>
                        {item.priority && (
                          <span
                            className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                              item.priority === "high"
                                ? "bg-rose-500/15 text-rose-600 dark:text-rose-300"
                                : item.priority === "low"
                                  ? "bg-slate-500/15 text-[var(--text-muted)]"
                                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                            }`}
                          >
                            {item.priority === "high"
                              ? "Top Pick"
                              : item.priority === "low"
                                ? "Bonus"
                                : "Would Love"}
                          </span>
                        )}
                      </div>
                      {item.notes && (
                        <p className="text-xs text-[var(--text-muted)]">{item.notes}</p>
                      )}
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-[var(--primary)] hover:underline"
                        >
                          View Gift Link
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {recipientAvoidNotes && (
                <div className="rounded-2xl p-4 bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm">
                    <p className="font-bold">
                      Allergies, Sizes &amp; Please-Avoid Notes from {recipientName}:
                    </p>
                    <p className="text-[var(--text-muted)] mt-0.5 whitespace-pre-wrap">
                      {recipientAvoidNotes}
                    </p>
                  </div>
                </div>
              )}

              {recipientUpdatedAt && (
                <p className="text-[11px] text-[var(--text-muted)] text-right">
                  Wishlist last updated:{" "}
                  {new Date(recipientUpdatedAt).toLocaleString()}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
