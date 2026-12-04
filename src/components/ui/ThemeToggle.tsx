"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { SPRING_SNAPPY } from "./MotionPrimitives";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const current = mounted ? (resolvedTheme === "dark" ? "dark" : "light") : "light";

  return (
    <div
      role="group"
      aria-label="Choix du thème d’affichage"
      className="inline-flex w-full items-center rounded-2xl border border-border-subtle bg-surface-canvas p-1 sm:w-auto"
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
            onClick={() => setTheme(id)}
            className={cn(
              "relative flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors sm:flex-initial",
              active ? "text-white" : "text-petrol/65 hover:text-petrol"
            )}
          >
            {active && (
              <motion.span
                layoutId="settingsThemePill"
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-xl bg-primary shadow-level-1"
              />
            )}
            <Icon className="relative z-10 h-4 w-4" />
            <span className="relative z-10">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
