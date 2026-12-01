"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { DoubleBezelContainer } from "@/components/ui/DoubleBezelContainer";
import { IslandButton } from "@/components/ui/IslandButton";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[60dvh] max-w-lg items-center justify-center px-4">
      <DoubleBezelContainer className="p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600">
          <AlertTriangle className="h-6 w-6" />
        </span>
        <h2 className="mt-4 font-poppins text-2xl font-bold text-petrol">
          Un incident temporaire est survenu
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-petrol/65">
          Impossible de charger cette vue pour le moment. Vous pouvez réessayer ou revenir à
          l’accueil.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <IslandButton onClick={reset} icon={RotateCcw}>
            Réessayer
          </IslandButton>
          <Link
            href="/landing"
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-border-subtle px-5 text-xs font-bold uppercase tracking-widest text-petrol transition hover:bg-surface-canvas"
          >
            Accueil
          </Link>
        </div>
      </DoubleBezelContainer>
    </div>
  );
}
