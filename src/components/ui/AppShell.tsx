"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { Sidebar } from "@/components/ui/Sidebar";
import { TopNav } from "@/components/ui/TopNav";

const APP_ROUTES = ["/dashboard", "/mentor", "/corrections", "/archives", "/formules", "/profil"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAppRoute = APP_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  return (
    <MotionConfig reducedMotion="user">
      {!isAppRoute ? (
        <div className="min-h-[100dvh]">{children}</div>
      ) : (
        <div className="min-h-[100dvh] bg-surface-canvas md:flex">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[130] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
          >
            Aller au contenu principal
          </a>
          <Sidebar />
          <div className="flex min-h-[100dvh] flex-1 flex-col transition-[padding] duration-500 ease-apple md:pl-[var(--sidebar-width,276px)]">
            <TopNav />
            <main id="main-content" className="flex-1 px-4 pb-12 pt-20 md:px-8 md:pb-14 md:pt-24">
              {children}
            </main>
          </div>
        </div>
      )}
    </MotionConfig>
  );
}
