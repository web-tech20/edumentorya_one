"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Logo } from "./Logo";
import {
  LayoutDashboard,
  Brain,
  ClipboardCheck,
  Library,
  Sigma,
  LogOut,
  ChevronLeft,
  ChevronRight,
  UserCog,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { signOut } from "@/app/actions/auth";
import { EASE_APPLE, SPRING_SNAPPY } from "./MotionPrimitives";

const navItems = [
  { icon: LayoutDashboard, label: "Accueil", href: "/dashboard" },
  { icon: Brain, label: "Mentorat IA", href: "/mentor" },
  { icon: ClipboardCheck, label: "Corrections", href: "/corrections" },
  { icon: Library, label: "Annales", href: "/archives" },
  { icon: Sigma, label: "Formules", href: "/formules" },
  { icon: UserCog, label: "Profil", href: "/profil" },
];

export const Sidebar = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isMobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileOpen]);

  const toggleSidebar = () => {
    const nextState = !isCollapsed;
    setIsCollapsed(nextState);
    document.documentElement.style.setProperty("--sidebar-width", nextState ? "84px" : "276px");
  };

  async function handleSignOut() {
    setIsSigningOut(true);
    try {
      await signOut();
    } finally {
      router.replace("/auth/login");
      router.refresh();
      setIsSigningOut(false);
    }
  }

  useEffect(() => {
    document.documentElement.style.setProperty("--sidebar-width", "276px");
  }, []);

  return (
    <>
      {/* Morphing Mobile Hamburger Button */}
      <button
        type="button"
        onClick={() => setIsMobileOpen((prev) => !prev)}
        aria-label={isMobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
        aria-expanded={isMobileOpen}
        className={cn(
          "fixed left-3 z-[100] flex h-9 w-9 flex-col items-center justify-center gap-1.5 rounded-full border border-border-subtle bg-surface-base/90 shadow-level-2 backdrop-blur-xl transition-all active:scale-95 md:hidden",
          pathname === "/mentor" || pathname?.startsWith("/mentor/") ? "top-2.5" : "top-3.5"
        )}
      >
        <span
          className={cn(
            "block h-0.5 w-4 rounded-full bg-petrol transition-transform duration-300 ease-apple",
            isMobileOpen ? "translate-y-[4px] rotate-45" : ""
          )}
        />
        <span
          className={cn(
            "block h-0.5 w-4 rounded-full bg-petrol transition-transform duration-300 ease-apple",
            isMobileOpen ? "-translate-y-[4px] -rotate-45" : ""
          )}
        />
      </button>

      {/* Mobile Overlay */}
      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setIsMobileOpen(false)}
            className="fixed inset-0 z-[80] bg-petrol/45 backdrop-blur-md md:hidden"
          />
        )}
      </AnimatePresence>

      {/* Main Sidebar */}
      <aside
        aria-label="Navigation principale"
        className={cn(
          "fixed left-0 top-0 z-[90] flex h-[100dvh] flex-col border-r border-border-subtle bg-surface-base/95 backdrop-blur-xl transition-all duration-500 ease-apple",
          isCollapsed ? "md:w-[84px]" : "md:w-[276px]",
          isMobileOpen ? "w-[276px] translate-x-0 shadow-level-3" : "w-[276px] -translate-x-full md:translate-x-0"
        )}
      >
        {/* Header / Logo Area */}
        <div
          className={cn(
            "flex h-20 items-center border-b border-border-subtle/60 px-5 transition-all",
            isCollapsed ? "justify-center" : "justify-between"
          )}
        >
          <Link href="/dashboard" className="overflow-hidden rounded-xl focus-visible:ring-offset-0">
            <Logo size="sm" showText={!isCollapsed} />
          </Link>

          {!isCollapsed && (
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Réduire la barre latérale"
              className="hidden rounded-lg p-1.5 text-petrol/35 transition-colors hover:bg-surface-canvas hover:text-primary md:flex"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5 scrollbar-hide">
          {navItems.map((item, idx) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="block rounded-2xl focus-visible:ring-offset-0"
              >
                <motion.div
                  initial={false}
                  whileHover={{ x: isCollapsed ? 0 : 3 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ ...SPRING_SNAPPY, delay: isMobileOpen ? idx * 0.04 : 0 }}
                  className={cn(
                    "group relative flex items-center gap-3.5 rounded-2xl px-4 py-3 transition-colors duration-200",
                    isActive
                      ? "text-white"
                      : "text-petrol/65 hover:bg-surface-canvas hover:text-primary",
                    isCollapsed && "justify-center px-0"
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="sidebarActivePill"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-2xl bg-primary shadow-level-1"
                    />
                  )}

                  <item.icon
                    className={cn(
                      "relative z-10 h-[18px] w-[18px] shrink-0 transition-transform duration-300 ease-apple",
                      isActive ? "scale-105 text-white" : "group-hover:scale-105"
                    )}
                  />

                  {(!isCollapsed || isMobileOpen) && (
                    <span className="relative z-10 whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.14em]">
                      {item.label}
                    </span>
                  )}

                  {/* Tooltip for collapsed mode */}
                  {isCollapsed && !isMobileOpen && (
                    <span className="pointer-events-none absolute left-full z-[60] ml-3.5 translate-x-[-8px] whitespace-nowrap rounded-xl bg-petrol px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-white opacity-0 shadow-level-3 transition-all duration-300 ease-apple group-hover:translate-x-0 group-hover:opacity-100">
                      {item.label}
                    </span>
                  )}

                  {isActive && !isCollapsed && (
                    <span className="relative z-10 ml-auto h-1.5 w-1.5 rounded-full bg-white/55" />
                  )}
                </motion.div>
              </Link>
            );
          })}
        </nav>

        {/* Footer Area / Logout */}
        <div className="space-y-2 border-t border-border-subtle/60 p-3.5">
          <button
            type="button"
            disabled={isSigningOut}
            onClick={handleSignOut}
            className={cn(
              "flex w-full items-center gap-3.5 rounded-2xl py-3 text-red-500 transition-colors duration-200 hover:bg-red-500/10",
              isSigningOut && "cursor-wait opacity-60",
              isCollapsed ? "justify-center px-0" : "px-4"
            )}
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" />
            {(!isCollapsed || isMobileOpen) && (
              <span className="text-[11px] font-bold uppercase tracking-[0.14em]">
                {isSigningOut ? "Déconnexion…" : "Déconnexion"}
              </span>
            )}
          </button>

          {isCollapsed && (
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Déplier la barre latérale"
              className="hidden w-full items-center justify-center rounded-xl p-2 text-petrol/35 transition-colors hover:bg-surface-canvas hover:text-primary md:flex"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </aside>
    </>
  );
};
