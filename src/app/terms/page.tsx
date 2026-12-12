import React from "react";
import { PageTransition } from "@/components/ui/PageTransition";
import { DoubleBezelContainer } from "@/components/ui/DoubleBezelContainer";
import { Logo } from "@/components/ui/Logo";
import { FileText, ArrowLeft, CheckCircle2, CreditCard, Scale, HelpCircle } from "lucide-react";
import Link from "next/link";

export default function TermsOfServicePage() {
  return (
    <PageTransition>
      <div className="mx-auto max-w-4xl space-y-8 pb-20 pt-4">
        <header className="flex items-center justify-between border-b border-border-subtle pb-6">
          <Logo size="sm" />
          <Link
            href="/landing"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-petrol/60 transition hover:bg-surface-canvas hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Retour à l'accueil
          </Link>
        </header>

        <DoubleBezelContainer className="p-8 md:p-12 space-y-8 text-left">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
              <Scale className="h-3 w-3" /> Conditions d'Utilisation · Bénin
            </span>
            <h1 className="font-poppins text-3xl font-bold tracking-tight text-petrol md:text-4xl">
              Conditions Générales d'Utilisation (CGU)
            </h1>
            <p className="text-xs text-petrol/55">
              Dernière mise à jour : 27 Octobre 2026 · Régies par les lois en vigueur en République du Bénin.
            </p>
          </div>

          <div className="space-y-6 text-sm leading-relaxed text-petrol/80">
            <section className="space-y-3">
              <h2 className="font-poppins text-lg font-bold text-petrol flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" /> 1. Objet de la Plateforme
              </h2>
              <p>
                <strong>EDUMENTORYA ONE</strong> est une plateforme éducative d’élite conçue pour accompagner les étudiants de l'enseignement supérieur et secondaire en République du Bénin (UAC, EPAC, ENEAM, BAC, etc.). Elle propose un tuteur d'intelligence artificielle académique, des corrections de devoirs assistées par OCR et une bibliothèque d'archives d'examens officiels.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="font-poppins text-lg font-bold text-petrol flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-primary" /> 2. Formules, Abonnements et Paiements
              </h2>
              <p>
                L'accès à EDUMENTORYA ONE s'articule autour d'une formule gratuite de base et d'une formule payante <strong>Premium (1 000 FCFA / mois)</strong> ou d'achats d'annales à l'unité (500 FCFA).
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs md:text-sm">
                <li>Les paiements sont traités de manière sécurisée par l'intermédiaire de l'agrégateur de paiement Mobile Money <strong>SasPay</strong> (MTN MoMo, Moov Money, Celtiis Cash).</li>
                <li>Tout abonnement souscrit est sans engagement et donne un accès immédiat aux fonctionnalités Premium jusqu'à l'expiration de la période réglée.</li>
                <li>Aucun remboursement ne sera exigible après la validation effective d'un abonnement ou le déblocage d'une épreuve.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="font-poppins text-lg font-bold text-petrol flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" /> 3. Engagements et Utilisation Acceptable
              </h2>
              <p>
                En utilisant EDUMENTORYA ONE, vous vous engagez à :
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs md:text-sm">
                <li>Ne pas utiliser le Mentor IA pour tricher lors d'examens officiels en temps réel.</li>
                <li>Ne pas tenter de contourner les mesures de sécurité ou de compromettre l'intégrité de la plateforme.</li>
                <li>Fournir des informations exactes lors de votre inscription et lors de vos transactions Mobile Money.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="font-poppins text-lg font-bold text-petrol flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-primary" /> 4. Propriété Intellectuelle et Litiges
              </h2>
              <p>
                Tous les contenus pédagogiques, algorithmes, interfaces et marques d'EDUMENTORYA ONE sont protégés par les lois relatives à la propriété intellectuelle. Tout litige relatif à l'interprétation ou à l'exécution des présentes CGU sera soumis à la compétence exclusive des tribunaux de Cotonou en République du Bénin.
              </p>
            </section>
          </div>
        </DoubleBezelContainer>
      </div>
    </PageTransition>
  );
}
