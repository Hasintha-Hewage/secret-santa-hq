"use client";

import React from "react";
import { useApp } from "./AppProvider";

const CLASSIC_COLORS = ["#ef4444", "#f59e0b", "#22c55e", "#facc15", "#e11d48"];
const ICE_COLORS = ["#38bdf8", "#818cf8", "#2dd4bf", "#e0f2fe", "#60a5fa"];
const DARK_COLORS = ["#fb7185", "#fbbf24", "#34d399", "#38bdf8", "#f472b6"];

export function FairyLights() {
  const { prefs } = useApp();
  const palette =
    prefs.theme === "WINTER_WONDERLAND"
      ? ICE_COLORS
      : prefs.theme === "DARK_ELF"
        ? DARK_COLORS
        : CLASSIC_COLORS;

  const bulbs = Array.from({ length: 18 }, (_, i) => i);

  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden pointer-events-none select-none h-6 relative z-30"
    >
      <svg
        viewBox="0 0 1200 28"
        preserveAspectRatio="none"
        className="w-full h-7 absolute top-0 left-0"
      >
        <path
          d="M0,4 Q75,20 150,6 T300,6 T450,6 T600,6 T750,6 T900,6 T1050,6 T1200,4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="opacity-25"
        />
      </svg>
      <div className="flex justify-around items-start px-2 pt-1.5 relative">
        {bulbs.map((idx) => {
          const color = palette[idx % palette.length];
          const delay = `${(idx % 5) * 0.42}s`;
          const drop = idx % 2 === 0 ? "mt-0.5" : "mt-1.5";
          return (
            <span
              key={idx}
              className={`fairy-bulb inline-block w-2.5 h-3.5 rounded-b-full rounded-t-sm ${drop}`}
              style={{
                backgroundColor: color,
                boxShadow: `0 0 10px ${color}, 0 0 18px ${color}`,
                animationDelay: delay,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
