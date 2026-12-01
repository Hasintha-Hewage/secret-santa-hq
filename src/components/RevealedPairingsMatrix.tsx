"use client";

import React, { useMemo } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  Gift,
  PartyPopper,
  Sparkles,
} from "lucide-react";
import { useApp } from "./AppProvider";
import type { RevealedPairing } from "@/types";

interface RevealedPairingsMatrixProps {
  eventTitle: string;
  pairings: RevealedPairing[];
}

export function RevealedPairingsMatrix({
  eventTitle,
  pairings,
}: RevealedPairingsMatrixProps) {
  const { playSound, toast } = useApp();

  // Compute gift-giving cycles (e.g., Alice -> Bob -> Maya -> Alice)
  const chains = useMemo(() => {
    const map = new Map<string, RevealedPairing>();
    for (const p of pairings) map.set(p.giver_id, p);

    const visited = new Set<string>();
    const cycles: string[][] = [];

    for (const p of pairings) {
      if (visited.has(p.giver_id)) continue;
      const chain: string[] = [];
      let curr: RevealedPairing | undefined = p;
      while (curr && !visited.has(curr.giver_id)) {
        visited.add(curr.giver_id);
        chain.push(curr.giver_name);
        curr = map.get(curr.receiver_id);
      }
      if (chain.length > 0) cycles.push(chain);
    }
    return cycles;
  }, [pairings]);

  const handleCopySummary = async () => {
    playSound("pop");
    const lines = [
      `🎄 ${eventTitle} — Secret Santa Grand Reveal! 🎁`,
      "",
      ...pairings.map((p) => `🎅 ${p.giver_name} ➔ 🎁 ${p.receiver_name}`),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      toast("Copied the full Secret Santa reveal list to clipboard!", "success");
    } catch {
      toast("Unable to copy to clipboard.", "error");
    }
  };

  const replayCelebration = () => {
    playSound("fanfare");
    confetti({
      particleCount: 90,
      spread: 75,
      origin: { y: 0.6 },
      colors: ["#dc2626", "#16a34a", "#f59e0b", "#38bdf8"],
    });
  };

  return (
    <div className="space-y-6">
      {/* Celebration Header */}
      <div className="santa-card rounded-3xl p-6 sm:p-8 relative overflow-hidden">
        <div className="h-2 w-full candy-stripe rounded-full mb-5" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-purple-600 dark:text-purple-300">
              <PartyPopper className="w-4 h-4" />
              The Grand Reveal
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              All Secret Santas Have Been Unmasked!
            </h2>
            <p className="text-sm text-[var(--text-muted)]">
              Here is the complete Giver ➔ Receiver pairing matrix for{" "}
              <strong>{eventTitle}</strong>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={replayCelebration}
              className="btn-outline px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4 text-amber-500" />
              Pop Confetti
            </button>
            <button
              onClick={handleCopySummary}
              className="btn-primary px-4 py-2.5 rounded-xl text-xs inline-flex items-center gap-1.5"
            >
              <Copy className="w-4 h-4" />
              Copy Results
            </button>
          </div>
        </div>
      </div>

      {/* Full Pairing Matrix */}
      <div className="grid sm:grid-cols-2 gap-4">
        {pairings.map((pair, idx) => (
          <motion.div
            key={pair.giver_id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: idx * 0.06, type: "spring", stiffness: 280, damping: 24 }}
            className="santa-card rounded-2xl p-5 flex items-center justify-between gap-3"
          >
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Secret Santa
              </p>
              <p className="font-display text-lg font-bold truncate">
                🎅 {pair.giver_name}
              </p>
              <p className="text-xs text-[var(--text-muted)] truncate">
                {pair.giver_email}
              </p>
            </div>

            <div className="flex flex-col items-center shrink-0 px-2">
              <div className="w-9 h-9 rounded-full bg-[var(--primary)]/12 text-[var(--primary)] flex items-center justify-center">
                <ArrowRight className="w-4 h-4" />
              </div>
              {pair.acknowledged && (
                <span
                  className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-1 inline-flex items-center gap-0.5"
                  title="Acknowledged invite"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  Ack
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1 text-right">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Gifted To
              </p>
              <p className="font-display text-lg font-bold truncate text-[var(--primary)]">
                {pair.receiver_name} 🎁
              </p>
              <p className="text-xs text-[var(--text-muted)] truncate">
                {pair.receiver_email}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Secret Chain Visualizer */}
      {chains.length > 0 && (
        <div className="santa-card rounded-3xl p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-[var(--secondary)]" />
            <h3 className="font-display text-lg font-bold">
              The Gift-Giving Circle{chains.length > 1 ? "s" : ""}
            </h3>
          </div>
          <div className="space-y-3">
            {chains.map((chain, cIdx) => (
              <div
                key={cIdx}
                className="flex flex-wrap items-center gap-2 p-3.5 rounded-2xl bg-[var(--surface-muted)]"
              >
                {chain.map((name, i) => (
                  <React.Fragment key={`${name}-${i}`}>
                    <span className="px-3 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)] text-xs font-bold shadow-xs">
                      {name}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--primary)] shrink-0" />
                  </React.Fragment>
                ))}
                <span className="px-3 py-1 rounded-full bg-[var(--primary)]/15 text-[var(--primary)] text-xs font-bold">
                  {chain[0]} (completes loop!)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
