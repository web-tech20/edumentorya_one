import { Metadata, Viewport } from "next";
import { Poppins, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/ui/AppShell";
import { ThemeProvider } from "@/components/ui/ThemeProvider";
import { ToastProvider } from "@/components/ui/ToastProvider";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-poppins",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-jetbrains",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#015F67" },
    { media: "(prefers-color-scheme: dark)", color: "#141C1B" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "EDUMENTORYA ONE — Votre Mentor IA Académique",
    template: "%s · EDUMENTORYA ONE",
  },
  description:
    "Accompagnement personnalisé, correction OCR de devoirs et annales universitaires du Bénin (UAC, EPAC, ENEAM, BAC).",
  keywords: ["éducation", "Bénin", "IA", "mentorat", "UAC", "EPAC", "ENEAM", "BAC", "annales", "correction OCR"],
  authors: [{ name: "EDUMENTORYA Team" }],
  openGraph: {
    type: "website",
    locale: "fr_BJ",
    url: "/",
    siteName: "EDUMENTORYA ONE",
    title: "EDUMENTORYA ONE — Votre Mentor IA Académique",
    description: "La plateforme d'élite pour réussir vos études au Bénin avec l'IA.",
    images: [
      {
        url: "/assets/logo.svg",
        width: 800,
        height: 600,
        alt: "EDUMENTORYA ONE Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "EDUMENTORYA ONE — Votre Mentor IA Académique",
    description: "Accompagnement personnalisé et annales universitaires du Bénin.",
    images: ["/assets/logo.svg"],
  },
  icons: {
    icon: "/assets/logo.svg",
    shortcut: "/assets/logo.svg",
    apple: "/assets/logo.svg",
  },
};

import { PwaRegistrar } from "@/components/ui/PwaRegistrar";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="fr"
      className={`${jakarta.variable} ${poppins.variable} ${jetbrains.variable}`}
      data-theme="light"
      suppressHydrationWarning
    >
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#015F67" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Edumentorya" />
      </head>
      <body className="overflow-x-hidden bg-surface-canvas font-sans text-petrol selection:bg-primary/15">
        <div
          aria-hidden="true"
          className="paper-grain pointer-events-none fixed inset-0 z-[70] opacity-[0.025]"
        />
        <ThemeProvider>
          <ToastProvider>
            <AppShell>{children}</AppShell>
            <PwaRegistrar />
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
