import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { DoubleBezelContainer } from "@/components/ui/DoubleBezelContainer";

export default function NotFound() {
  return (
    <main className="relative flex min-h-[100dvh] items-center justify-center bg-surface-canvas px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-mesh-radial opacity-70"
      />
      <div className="relative z-10 w-full max-w-lg">
        <DoubleBezelContainer className="p-8 text-center md:p-10">
          <div className="mb-6 flex justify-center">
            <Logo size="sm" />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-secondary">
            <Compass className="h-3.5 w-3.5" /> Erreur 404
          </span>
          <h1 className="mt-4 font-poppins text-3xl font-bold tracking-tight text-petrol md:text-4xl">
            Page introuvable
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-petrol/65">
            La ressource demandée n’existe pas ou a été déplacée. Revenez vers votre espace
            d’étude ou vers la page d’accueil.
          </p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-primary-dark"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Tableau de bord
            </Link>
            <Link
              href="/landing"
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-border-subtle bg-surface-canvas px-6 text-xs font-bold uppercase tracking-widest text-petrol transition hover:border-primary/40 hover:text-primary"
            >
              Accueil
            </Link>
          </div>
        </DoubleBezelContainer>
      </div>
    </main>
  );
}
