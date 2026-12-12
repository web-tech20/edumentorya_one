import React from "react";
import { PageTransition } from "@/components/ui/PageTransition";
import { DoubleBezelContainer } from "@/components/ui/DoubleBezelContainer";
import { Logo } from "@/components/ui/Logo";
import { ShieldCheck, ArrowLeft, Lock, Database, UserCheck, Mail } from "lucide-react";
import Link from "next/link";

export default function PrivacyPolicyPage() {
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
              <ShieldCheck className="h-3 w-3" /> Conformité légale · Bénin
            </span>
            <h1 className="font-poppins text-3xl font-bold tracking-tight text-petrol md:text-4xl">
              Politique de Confidentialité
            </h1>
            <p className="text-xs text-petrol/55">
              Dernière mise à jour : 27 Octobre 2026 · Conforme à la Loi n° 2017-20 portant Code du Numérique en République du Bénin.
            </p>
          </div>

          <div className="space-y-6 text-sm leading-relaxed text-petrol/80">
            <section className="space-y-3">
              <h2 className="font-poppins text-lg font-bold text-petrol flex items-center gap-2">
                <Database className="h-4 w-4 text-primary" /> 1. Introduction et Collecte des Données
              </h2>
              <p>
                La plateforme <strong>EDUMENTORYA ONE</strong> (« Nous », « Notre ») s’engage à protéger la vie privée des étudiants et utilisateurs (« Vous ») en République du Bénin et au-delà. Cette politique de confidentialité détaille la nature des informations que nous collectons lorsque vous utilisez notre site web, notre application et nos services de mentorat IA et d'archives académiques.
              </p>
              <p>
                Données collectées :
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs md:text-sm">
                <li><strong>Informations d'identification :</strong> Nom d'affichage, adresse email, mot de passe chiffré.</li>
                <li><strong>Informations académiques :</strong> Établissement (UAC, EPAC, ENEAM, BAC, etc.), filière, niveau d'étude.</li>
                <li><strong>Données de transaction :</strong> Numéro de téléphone Mobile Money et historique des abonnements réglés via SasPay.</li>
                <li><strong>Données d'utilisation :</strong> Historique des conversations avec le tuteur IA, devoirs soumis pour correction OCR et annales favorites.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="font-poppins text-lg font-bold text-petrol flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-primary" /> 2. Utilisation des Données
              </h2>
              <p>
                Les données recueillies sont strictement traitées pour les finalités suivantes :
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs md:text-sm">
                <li>Personnaliser les explications du Mentor IA en fonction de votre filière et de votre niveau universitaire.</li>
                <li>Traiter vos paiements sécurisés d'abonnement ou d'annales via l'agrégateur agréé SasPay.</li>
                <li>Assurer la sécurité de votre compte étudiant et l'isolation de vos données via les politiques RLS (Row Level Security) de notre base de données Supabase.</li>
                <li>Améliorer continuellement la précision de notre tuteur académique et de notre outil de correction de copies.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="font-poppins text-lg font-bold text-petrol flex items-center gap-2">
                <Lock className="h-4 w-4 text-primary" /> 3. Sécurité et Hébergement
              </h2>
              <p>
                Conformément aux exigences de protection des données personnelles en République du Bénin :
              </p>
              <p>
                Toutes vos données sont chiffrées en transit (HTTPS) et au repos. Nous ne vendons, ne louons ni ne cédons vos informations personnelles à des tiers commerciaux. Les transactions financières sont déléguées à SasPay, qui respecte les normes de sécurité bancaire et les régulations en vigueur pour le Mobile Money (MTN, Moov, Celtiis).
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="font-poppins text-lg font-bold text-petrol flex items-center gap-2">
                <Mail className="h-4 w-4 text-primary" /> 4. Vos Droits et Contact
              </h2>
              <p>
                Vous disposez d'un droit d'accès, de rectification et de suppression de vos données personnelles. Vous pouvez à tout moment modifier vos informations depuis votre espace profil ou demander la clôture définitive de votre compte.
              </p>
              <p>
                Pour toute question relative à cette politique de confidentialité, vous pouvez contacter notre équipe juridique à l'adresse : <strong className="text-primary">support@edumentorya.bj</strong>.
              </p>
            </section>
          </div>
        </DoubleBezelContainer>
      </div>
    </PageTransition>
  );
}
