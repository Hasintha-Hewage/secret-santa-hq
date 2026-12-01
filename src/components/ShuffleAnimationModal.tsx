"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Lock, Sparkles } from "lucide-react";
import { useApp } from "./AppProvider";

interface ShuffleAnimationModalProps {
  open: boolean;
  participantNames: string[];
}

export function ShuffleAnimationModal({
  open,
  participantNames,
}: ShuffleAnimationModalProps) {
  const { copy, playSound } = useApp();
  const [slotIndex, setSlotIndex] = useState(0);
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    const slotTimer = setInterval(() => {
      setSlotIndex((i) => i + 1);
      playSound("shuffleTick");
    }, 150);

    const msgTimer = setInterval(() => {
      setMsgIndex((i) => (i + 1) % copy.loadingMessages.length);
    }, 900);

    return () => {
      clearInterval(slotTimer);
      clearInterval(msgTimer);
    };
  }, [open, copy.loadingMessages.length, playSound]);

  const names = participantNames.length > 0 ? participantNames : ["Elf 1", "Elf 2", "Elf 3"];
  const cardA = names[slotIndex % names.length];
  const cardB = names[(slotIndex + 1) % names.length];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="santa-card rounded-3xl p-8 max-w-md w-full text-center space-y-6 shadow-2xl overflow-hidden relative"
          >
            <div className="h-2 w-full candy-stripe rounded-full" />

            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }}
              className="w-16 h-16 rounded-2xl bg-[var(--primary)]/15 text-[var(--primary)] flex items-center justify-center mx-auto text-3xl"
            >
              🎁
            </motion.div>

            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-bold">
                {copy.shufflingHeadline}
              </h2>
              <p className="text-sm text-[var(--text-muted)]">
                {copy.loadingMessages[msgIndex]}
              </p>
            </div>

            {/* Slot-machine swirling cards (never real assignments, purely randomized visual roulette!) */}
            <div className="grid grid-cols-3 items-center gap-2 py-3 px-4 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)]">
              <motion.div
                key={`a-${slotIndex}`}
                initial={{ y: -12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="font-bold text-sm truncate px-2 py-2 rounded-xl bg-[var(--surface)] shadow-sm"
              >
                {cardA}
              </motion.div>
              <div className="flex flex-col items-center justify-center text-[var(--primary)]">
                <Sparkles className="w-5 h-5 animate-pulse" />
                <span className="text-[10px] font-extrabold uppercase">Sealed</span>
              </div>
              <motion.div
                key={`b-${slotIndex}`}
                initial={{ y: 12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="font-bold text-sm truncate px-2 py-2 rounded-xl bg-[var(--surface)] shadow-sm blur-[2px] select-none"
              >
                {cardB}
              </motion.div>
            </div>

            <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <Lock className="w-3.5 h-3.5" />
              Encrypting magic links &amp; sealing North Pole vault...
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
