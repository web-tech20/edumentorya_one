"use client";

import React, { useEffect, useState } from "react";
import { motion, useInView } from "framer-motion";
import { cn } from "@/lib/utils";

export const EASE_FLUID = [0.22, 1, 0.36, 1] as const;
export const EASE_APPLE = [0.32, 0.72, 0, 1] as const;

export const SPRING_SNAPPY = {
  type: "spring" as const,
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const SPRING_GENTLE = {
  type: "spring" as const,
  stiffness: 260,
  damping: 26,
};

export function StaggerGroup({
  children,
  className,
  staggerDelay = 0.06,
  delayChildren = 0.04,
}: {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
  delayChildren?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-32px" }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerDelay,
            delayChildren,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 18 },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.55,
            ease: EASE_FLUID,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function RevealBlock({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-36px" }}
      transition={{ duration: 0.65, delay, ease: EASE_FLUID }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedProgressBar({
  value,
  barClassName,
  trackClassName,
  delay = 0.1,
}: {
  value: number;
  barClassName?: string;
  trackClassName?: string;
  delay?: number;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn(
        "h-2.5 overflow-hidden rounded-full bg-surface-canvas ring-1 ring-border-subtle/50",
        trackClassName
      )}
    >
      <motion.div
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: clamped / 100 }}
        viewport={{ once: true }}
        transition={{ duration: 0.9, delay, ease: EASE_FLUID }}
        style={{ transformOrigin: "left" }}
        className={cn("h-full w-full rounded-full", barClassName || "bg-primary")}
      />
    </div>
  );
}

export function AnimatedNumber({
  value,
  decimals = 0,
  suffix = "",
  className,
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let rafId = 0;
    const duration = 850;
    const start = performance.now();

    const step = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      // Ease out expo
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setDisplay(value * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [inView, value]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals).replace(".", ",")
      : Math.round(display).toString();

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {formatted}
      {suffix}
    </span>
  );
}

export function AnimatedScoreRing({
  score,
  max = 20,
  size = 136,
  strokeWidth = 9,
}: {
  score: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.max(0, Math.min(1, score / max));
  const targetOffset = circumference * (1 - ratio);

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="scoreRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgb(var(--color-gradient-start))" />
            <stop offset="100%" stopColor="rgb(var(--color-gradient-end))" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgb(var(--color-border-subtle))"
          strokeWidth={strokeWidth}
          opacity={0.55}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#scoreRingGrad)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: targetOffset }}
          transition={{ duration: 1.15, delay: 0.15, ease: EASE_FLUID }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-poppins text-3xl font-bold tracking-tight text-primary tabular-nums">
          <AnimatedNumber value={score} decimals={1} />
        </span>
        <span className="text-[11px] font-semibold text-petrol/45 tabular-nums">
          sur {max}
        </span>
      </div>
    </div>
  );
}
