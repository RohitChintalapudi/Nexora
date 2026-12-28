"use client";

import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { TextShimmer } from "@/components/motion/text-shimmer";

export interface AgentProgressProps {
  /** Status label shown next to the timer (e.g. "Churning", "Analyzing"). */
  label?: string;
  /** Starting seconds value for the counter. */
  initialSeconds?: number;
  /** Whether the timer is actively ticking. Defaults to true. */
  isRunning?: boolean;
  /** Optional completed state styling. */
  isCompleted?: boolean;
  className?: string;
}

function formatSeconds(totalSeconds: number): string {
  if (totalSeconds < 60) {
    return `${totalSeconds.toFixed(1)}s`;
  }
  const mins = Math.floor(totalSeconds / 60);
  const secs = (totalSeconds % 60).toFixed(1).padStart(4, "0");
  return `${mins}m ${secs}s`;
}

export const AgentProgress: React.FC<AgentProgressProps> = ({
  label = "Churning",
  initialSeconds = 0,
  isRunning = true,
  isCompleted = false,
  className,
}) => {
  const shouldReduceMotion = useReducedMotion() ?? false;
  const [seconds, setSeconds] = useState<number>(initialSeconds);

  // Sync if initialSeconds jumps significantly (e.g. from server job.startedAt)
  useEffect(() => {
    if (Math.abs(initialSeconds - seconds) > 1.5) {
      setSeconds(initialSeconds);
    }
  }, [initialSeconds]);

  useEffect(() => {
    if (!isRunning || isCompleted) return;
    const interval = setInterval(() => {
      setSeconds((prev) => +(prev + 0.1).toFixed(1));
    }, 100);
    return () => clearInterval(interval);
  }, [isRunning, isCompleted]);

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={cn(
        "inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border shadow-2xs select-none",
        isCompleted
          ? "bg-emerald-50/90 border-emerald-200/80 text-emerald-800"
          : "bg-slate-50/90 border-slate-200/90 text-slate-700",
        className
      )}
    >
      <span className="relative flex h-2 w-2 shrink-0">
        {isRunning && !isCompleted && !shouldReduceMotion && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
        )}
        <span
          className={cn(
            "relative inline-flex rounded-full h-2 w-2",
            isCompleted ? "bg-emerald-500" : isRunning ? "bg-blue-600" : "bg-slate-400"
          )}
        />
      </span>

      {isRunning && !isCompleted ? (
        <TextShimmer
          as="span"
          className="text-xs font-semibold tracking-tight text-slate-800"
          baseColor="rgba(15, 23, 42, 0.72)"
          highlightColor="#0f172a"
          duration={2}
        >
          {label}
        </TextShimmer>
      ) : (
        <span className="text-xs font-semibold tracking-tight">
          {label}
        </span>
      )}

      <span className="text-slate-300 font-light">·</span>

      <span className="text-xs font-mono font-semibold tabular-nums text-slate-600">
        {formatSeconds(seconds)}
      </span>
    </motion.div>
  );
};
