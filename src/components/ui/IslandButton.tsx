"use client";

import React from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";
import { LucideIcon, Loader2 } from "lucide-react";
import { SPRING_SNAPPY } from "./MotionPrimitives";

interface IslandButtonProps extends Omit<HTMLMotionProps<"button">, "variant" | "children"> {
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  icon?: LucideIcon;
  isLoading?: boolean;
  children: React.ReactNode;
}

export const IslandButton: React.FC<IslandButtonProps> = ({
  variant = "primary",
  size = "md",
  icon: Icon,
  isLoading = false,
  children,
  className,
  disabled,
  type = "button",
  ...props
}) => {
  const variants = {
    primary:
      "bg-primary text-white hover:bg-primary-dark shadow-level-1 hover:shadow-level-2",
    secondary:
      "bg-signature-gradient text-white shadow-ai-glow hover:brightness-105",
    outline:
      "bg-surface-base/70 border border-border-subtle text-petrol hover:border-primary/40 hover:bg-surface-canvas",
    ghost: "bg-transparent text-petrol/80 hover:text-petrol hover:bg-petrol/5",
  };

  const sizes = {
    sm: "px-4 py-2 text-[11px] min-h-9",
    md: "px-5 py-2.5 text-xs min-h-11",
    lg: "px-6 py-3 text-xs min-h-12",
  };

  const iconBubbleSizes = {
    sm: "w-6 h-6",
    md: "w-7 h-7",
    lg: "w-8 h-8",
  };

  const isDisabled = disabled || isLoading;

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      whileHover={isDisabled ? undefined : { scale: 1.015 }}
      whileTap={isDisabled ? undefined : { scale: 0.975 }}
      transition={SPRING_SNAPPY}
      className={cn(
        "group relative inline-flex items-center justify-between gap-3 rounded-full font-semibold tracking-wide transition-colors duration-300 ease-apple disabled:pointer-events-none disabled:opacity-55",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      <span className="flex-1 text-center uppercase tracking-[0.11em]">
        {children}
      </span>
      {(Icon || isLoading) && (
        <span
          className={cn(
            "flex shrink-0 items-center justify-center rounded-full transition-transform duration-300 ease-apple group-hover:translate-x-0.5 group-hover:-translate-y-[1px] group-hover:scale-105",
            variant === "primary" || variant === "secondary"
              ? "bg-white/15 text-white"
              : "bg-petrol/[0.06] text-current dark:bg-white/10",
            iconBubbleSizes[size]
          )}
        >
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : Icon ? (
            <Icon className="h-3.5 w-3.5" />
          ) : null}
        </span>
      )}
    </motion.button>
  );
};
