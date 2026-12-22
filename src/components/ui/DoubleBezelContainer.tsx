"use client";

import React, { useRef } from "react";
import { cn } from "@/lib/utils";

interface DoubleBezelContainerProps {
  children: React.ReactNode;
  className?: string;
  outerClassName?: string;
  interactive?: boolean;
  onClick?: () => void;
}

export const DoubleBezelContainer: React.FC<DoubleBezelContainerProps> = ({
  children,
  className,
  outerClassName,
  interactive = false,
  onClick,
}) => {
  const outerRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || !outerRef.current) return;
    const rect = outerRef.current.getBoundingClientRect();
    outerRef.current.style.setProperty("--spotlight-x", `${e.clientX - rect.left}px`);
    outerRef.current.style.setProperty("--spotlight-y", `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={outerRef}
      onPointerMove={handlePointerMove}
      onClick={onClick}
      className={cn(
        "group/bezel relative min-w-0 max-w-full p-1.5 rounded-[2rem] bg-petrol/[0.045] ring-1 ring-petrol/[0.07] dark:bg-white/[0.03] dark:ring-white/10 transition-all duration-500 ease-apple",
        interactive &&
          "hover:-translate-y-0.5 hover:bg-primary/[0.06] hover:ring-primary/20 hover:shadow-level-2",
        outerClassName
      )}
    >
      {interactive && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[2rem] opacity-0 transition-opacity duration-500 group-hover/bezel:opacity-100"
          style={{
            background:
              "radial-gradient(360px circle at var(--spotlight-x, 50%) var(--spotlight-y, 50%), rgba(1, 95, 103, 0.14), transparent 65%)",
          }}
        />
      )}
      <div
        className={cn(
          "relative bg-surface-base rounded-[calc(2rem-0.375rem)] shadow-[inset_0_1px_1px_rgba(255,255,255,0.22)] shadow-level-1 overflow-hidden",
          className
        )}
      >
        {children}
      </div>
    </div>
  );
};