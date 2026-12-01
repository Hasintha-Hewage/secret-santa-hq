"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import { AlertTriangle, PartyPopper, ShieldAlert, X } from "lucide-react";
import { useApp } from "./AppProvider";
import type { RevealedPairing } from "@/types";

interface GrandRevealModalProps {
  open: boolean;
  eventId: string;
  eventTitle: string;
  onClose: () => void;
  onRevealed: (pairings: RevealedPairing[]) => void;
}

export function GrandRevealModal({
  open,
  eventId,
  eventTitle,
  onClose,
  onRevealed,
}: GrandRevealModalProps) {
  const { copy, playSound, toast } = useApp();
  const [confirmText, setConfirmText] = useState("");
  const [phase, setPhase] = useState<"confirm" | "countdown">("confirm");
  const [countdown, setCountdown] = useState(3);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isMatched = confirmText.trim().toUpperCase() === "REVEAL";

  const fireGrandConfetti = () => {
    const colors = ["#dc2626", "#16a34a", "#f59e0b", "#38bdf8", "#ffffff"];
    confetti({
      particleCount: 110,
      spread: 85,
      origin: { y: 0.55 },
      colors,
    });
    setTimeout(() => {
      confetti({
        particleCount: 70,
        angle: 60,
        spread: 65,
        origin: { x: 0.1, y: 0.65 },
        colors,
      });
      confetti({
        particleCount: 70,
        angle: 120,
        spread: 65,
        origin: { x: 0.9, y: 0.65 },
        colors,
      });
    }, 260);
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMatched || submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/events/${eventId}/reveal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: confirmText.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Unable to complete the Grand Reveal.");
        setSubmitting(false);
        return;
      }

      // Start dramatic 3-2-1 curtain-drop countdown!
      setPhase("countdown");
      setCountdown(3);
      playSound("pop");

      setTimeout(() => {
        setCountdown(2);
        playSound("pop");
      }, 650);

      setTimeout(() => {
        setCountdown(1);
        playSound("pop");
      }, 1300);

      setTimeout(() => {
        playSound("fanfare");
        fireGrandConfetti();
        setConfirmText("");
        setPhase("confirm");
        setSubmitting(false);
        onRevealed(data.pairings || []);
        toast("The Grand Reveal is live! All Secret Santas unmasked!", "success");
      }, 1950);
    } catch {
      setError("Network error while revealing pairings.");
      setSubmitting(false);
    }
  };

  const handleDismiss = () => {
    if (phase === "countdown" || submitting) return;
    setConfirmText("");
    setError(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
          onClick={handleDismiss}
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 14 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 14 }}
            onClick={(e) => e.stopPropagation()}
            className="santa-card rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative overflow-hidden"
          >
            {phase === "confirm" ? (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-6 h-6" />
                  </div>
                  <button
                    onClick={handleDismiss}
                    className="p-2 rounded-xl hover:bg-[var(--surface-muted)]"
                    aria-label="Close reveal confirmation"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-2">
                  <h2 className="font-display text-2xl font-bold">
                    {copy.revealModalTitle}
                  </h2>
                  <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                    {copy.revealModalWarning}
                  </p>
                  <p className="text-xs font-semibold px-3 py-2 rounded-xl bg-amber-500/12 text-amber-700 dark:text-amber-300 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    Event: {eventTitle}
                  </p>
                </div>

                {error && (
                  <p className="text-sm text-rose-600 dark:text-rose-400 font-medium">
                    {error}
                  </p>
                )}

                <form onSubmit={handleConfirm} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="reveal-confirm-input"
                      className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block"
                    >
                      Type <span className="text-[var(--primary)] font-mono">REVEAL</span> below to unlock
                    </label>
                    <input
                      id="reveal-confirm-input"
                      type="text"
                      autoFocus
                      autoComplete="off"
                      value={confirmText}
                      onChange={(e) => setConfirmText(e.target.value)}
                      placeholder="REVEAL"
                      className="input-festive w-full px-4 py-3 rounded-xl text-base font-mono font-bold tracking-widest uppercase text-center"
                    />
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleDismiss}
                      className="flex-1 btn-outline py-3 rounded-xl text-sm"
                    >
                      Keep It Secret
                    </button>
                    <button
                      type="submit"
                      disabled={!isMatched || submitting}
                      className="flex-1 btn-primary py-3 rounded-xl text-sm inline-flex items-center justify-center gap-2"
                    >
                      <PartyPopper className="w-4 h-4" />
                      {submitting ? "Unlocking..." : "Confirm Reveal"}
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="py-10 text-center space-y-4">
                <p className="text-xs font-extrabold uppercase tracking-widest text-[var(--primary)]">
                  Dropping the North Pole Curtain...
                </p>
                <motion.div
                  key={countdown}
                  initial={{ scale: 0.4, opacity: 0, rotate: -15 }}
                  animate={{ scale: 1.15, opacity: 1, rotate: 0 }}
                  exit={{ scale: 1.6, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 320, damping: 18 }}
                  className="font-display text-7xl font-extrabold text-[var(--primary)]"
                >
                  {countdown}
                </motion.div>
                <p className="text-sm text-[var(--text-muted)]">
                  Preparing confetti cannons &amp; unmasking every Secret Santa!
                </p>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
