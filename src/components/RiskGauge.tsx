"use client";

import type { RiskLevel } from "@/lib/analyzer/types";

interface RiskGaugeProps {
  score: number;
  level: RiskLevel;
}

const LEVEL_STYLES: Record<
  RiskLevel,
  { stroke: string; glow: string; badge: string; text: string; label: string }
> = {
  CRITICAL: {
    stroke: "#ef4444",
    glow: "rgba(239, 68, 68, 0.32)",
    badge:
      "bg-red-500/10 text-red-700 border-red-500/40 dark:bg-red-500/15 dark:text-red-300",
    text: "text-red-600 dark:text-red-400",
    label: "CRITICAL RISK",
  },
  HIGH: {
    stroke: "#f97316",
    glow: "rgba(249, 115, 22, 0.28)",
    badge:
      "bg-orange-500/10 text-orange-700 border-orange-500/40 dark:bg-orange-500/15 dark:text-orange-300",
    text: "text-orange-600 dark:text-orange-400",
    label: "HIGH RISK",
  },
  MODERATE: {
    stroke: "#eab308",
    glow: "rgba(234, 179, 8, 0.24)",
    badge:
      "bg-yellow-500/10 text-yellow-800 border-yellow-500/40 dark:bg-yellow-500/15 dark:text-yellow-300",
    text: "text-yellow-700 dark:text-yellow-400",
    label: "MODERATE CAUTION",
  },
  LOW: {
    stroke: "#10b981",
    glow: "rgba(16, 185, 129, 0.26)",
    badge:
      "bg-emerald-500/10 text-emerald-700 border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300",
    text: "text-emerald-600 dark:text-emerald-400",
    label: "LOW RISK",
  },
};

export function getRiskStyle(level: RiskLevel) {
  return LEVEL_STYLES[level] || LEVEL_STYLES.MODERATE;
}

export function RiskGauge({ score, level }: RiskGaugeProps) {
  const style = getRiskStyle(level);
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative flex h-36 w-36 items-center justify-center">
        <svg className="h-36 w-36 -rotate-90 transform" viewBox="0 0 140 140">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="transparent"
            className="stroke-slate-200 dark:stroke-slate-700/60"
            strokeWidth="12"
          />
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="transparent"
            stroke={style.stroke}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{
              filter: `drop-shadow(0 0 8px ${style.glow})`,
              transition: "stroke-dashoffset 600ms ease-out",
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-4xl font-extrabold tracking-tight ${style.text}`}>
            {clamped}
          </span>
          <span className="text-[11px] font-medium uppercase tracking-widest text-slate-500 dark:text-slate-400">
            / 100 Risk
          </span>
        </div>
      </div>
      <span
        className={`mt-2 inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold tracking-wider ${style.badge}`}
      >
        {style.label}
      </span>
    </div>
  );
}
