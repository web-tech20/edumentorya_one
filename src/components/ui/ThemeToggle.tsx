"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { SPRING_SNAPPY } from "./MotionPrimitives";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const current = mounted ? (resolvedTheme === "dark" ? "dark" : "light") : "light";

  function handleThemeChange(newTheme: "light" | "dark") {
    if (newTheme === current) return;

    // Use View Transitions API if supported for a gorgeous progressive reveal
    if (typeof document !== "undefined" && "startViewTransition" in document) {
      (document as any).startViewTransition(() => {
        setTheme(newTheme);
      });
    } else {
      setTheme(newTheme);
    }
  }

  return (
    <div
      role="group"
      aria-label="Choix du thème d’affichage"
      className="inline-flex w-full items-center rounded-2xl border border-border-subtle bg-surface-canvas p-1 sm:w-auto shadow-level-1"
    >
      {(
        [
          { id: "light", label: "Mode clair", icon: Sun },
          { id: "dark", label: "Mode sombre", icon: Moon },
        ] as const
      ).map(({ id, label, icon: Icon }) => {
        const active = current === id;
        return (
          <button
            key={id}
            type="button"
            disabled={!mounted}
            aria-pressed={active}
            onClick={() => handleThemeChange(id)}
            className={cn(
              "relative flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all sm:flex-initial",
              active ? "text-white" : "text-petrol/65 hover:text-petrol"
            )}
          >
            {active && (
              <motion.span
                layoutId="settingsThemePill"
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-xl bg-primary shadow-level-2"
              />
            )}
            <motion.div
              animate={{ rotate: active ? 360 : 0, scale: active ? 1.1 : 1 }}
              transition={{ duration: 0.4, ease: "easeInOut" }}
              className="relative z-10"
            >
              <Icon className="h-4 w-4" />
            </motion.div>
            <span className="relative z-10">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
