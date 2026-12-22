"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info, AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { SPRING_SNAPPY } from "./MotionPrimitives";

type ToastTone = "success" | "info" | "warning";

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastContextValue {
  toast: (options: { title: string; description?: string; tone?: ToastTone }) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      toast: () => {},
    };
  }
  return ctx;
}

const toneStyles: Record<
  ToastTone,
  { icon: React.ComponentType<{ className?: string }>; badge: string; bar: string }
> = {
  success: {
    icon: CheckCircle2,
    badge: "bg-primary/10 text-primary",
    bar: "bg-primary",
  },
  info: {
    icon: Info,
    badge: "bg-secondary/10 text-secondary",
    bar: "bg-secondary",
  },
  warning: {
    icon: AlertTriangle,
    badge: "bg-amber-500/15 text-amber-600",
    bar: "bg-amber-500",
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isMentorRoute = pathname === "/mentor" || pathname?.startsWith("/mentor/");
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    ({ title, description, tone = "success" }: { title: string; description?: string; tone?: ToastTone }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setItems((prev) => [...prev.slice(-2), { id, title, description, tone }]);
      window.setTimeout(() => {
        setItems((prev) => prev.filter((item) => item.id !== id));
      }, 4000);
    },
    []
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className={cn(
          "pointer-events-none fixed left-1/2 z-[140] flex w-[calc(100vw-1.5rem)] max-w-sm -translate-x-1/2 flex-col gap-2 sm:left-auto sm:right-6 sm:translate-x-0",
          isMentorRoute
            ? "top-[64px] sm:bottom-6 sm:top-auto"
            : "bottom-[max(1rem,env(safe-area-inset-bottom))] sm:bottom-6"
        )}
      >
        <AnimatePresence mode="popLayout">
          {items.map((item) => {
            const { icon: Icon, badge, bar } = toneStyles[item.tone];
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: isMentorRoute ? -16 : 20, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: isMentorRoute ? -12 : 12, scale: 0.94 }}
                transition={SPRING_SNAPPY}
                className="pointer-events-auto overflow-hidden rounded-2xl bg-petrol/5 p-1 ring-1 ring-border-subtle/80 backdrop-blur-xl shadow-level-3"
              >
                <div className="relative overflow-hidden rounded-[13px] bg-surface-base/95 px-4 py-3">
                  <div className="flex items-start gap-3">
                    <span className={cn("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl", badge)}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-petrol">{item.title}</p>
                      {item.description && (
                        <p className="mt-0.5 text-[11px] leading-relaxed text-petrol/65">{item.description}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => dismiss(item.id)}
                      aria-label="Fermer la notification"
                      className="rounded-lg p-1 text-petrol/40 transition-colors hover:bg-surface-canvas hover:text-petrol"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <motion.div
                    initial={{ scaleX: 1 }}
                    animate={{ scaleX: 0 }}
                    transition={{ duration: 4, ease: "linear" }}
                    style={{ transformOrigin: "left" }}
                    className={cn("absolute bottom-0 left-0 right-0 h-[2px] opacity-60", bar)}
                  />
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
