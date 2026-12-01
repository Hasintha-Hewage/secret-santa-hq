"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useApp } from "./AppProvider";

export function FunnyLoader({
  customMessage,
  compact = false,
}: {
  customMessage?: string;
  compact?: boolean;
}) {
  const { copy } = useApp();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((i) => (i + 1) % copy.loadingMessages.length);
    }, 1800);
    return () => clearInterval(interval);
  }, [copy.loadingMessages.length]);

  const message = customMessage || copy.loadingMessages[index];

  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? "py-6" : "py-16"
      }`}
    >
      <motion.div
        animate={{ rotate: [0, -10, 10, -10, 0], scale: [1, 1.08, 1] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
        className="text-5xl mb-4 select-none"
      >
        🎅
      </motion.div>
      <motion.p
        key={message}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-sm sm:text-base font-semibold text-[var(--text-muted)] max-w-xs"
      >
        {message}
      </motion.p>
    </div>
  );
}
