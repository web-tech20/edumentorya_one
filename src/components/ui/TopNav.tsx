"use client";

import React, { useEffect, useRef, useState } from "react";
import { Logo } from "./Logo";
import {
  Bell,
  UserCircle,
  Search,
  Sparkles,
  CheckCheck,
  UserCog,
  Crown,
  LogOut,
} from "lucide-react";
import { DoubleBezelContainer } from "./DoubleBezelContainer";
import { ThemeToggle } from "./ThemeToggle";
import { CommandPalette } from "./CommandPalette";
import { AcademicProfileModal } from "./AcademicProfileModal";
import { getAcademicProfile, type AcademicProfileData } from "@/app/actions/profile";
import { signOut } from "@/app/actions/auth";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SPRING_SNAPPY } from "./MotionPrimitives";

const initialNotifications = [
  {
    id: "n1",
    title: "Nouvelle annale disponible",
    desc: "Algèbre Linéaire S3 (UAC / FAST) avec corrigé pas à pas.",
    time: "Aujourd’hui",
    unread: true,
  },
  {
    id: "n2",
    title: "Astuce Mentor IA",
    desc: "Activez le mode Socratique dans le chat pour tester vos réflexes.",
    time: "Hier",
    unread: true,
  },
];

export const TopNav = () => {
  const router = useRouter();
  const [commandOpen, setCommandOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profile, setProfile] = useState<AcademicProfileData | null>(null);
  const [notifications, setNotifications] = useState(initialNotifications);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    getAcademicProfile().then((data) => {
      if (active && data) setProfile(data);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => n.unread).length;
  const displayName = profile?.display_name?.trim() || "Étudiant";
  const isPremium = profile?.subscription_tier === "premium";

  async function handleSignOut() {
    await signOut();
    router.replace("/auth/login");
    router.refresh();
  }

  return (
    <>
      <header className="fixed left-0 top-0 z-40 w-full bg-surface-canvas/80 px-4 py-3 backdrop-blur-xl md:pl-[calc(var(--sidebar-width,276px)+1.5rem)] md:pr-8 md:py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          {/* Mobile Logo */}
          <div className="ml-12 md:hidden">
            <Logo size="sm" showText={false} />
          </div>

          <div className="flex flex-1 items-center justify-end gap-2.5 md:gap-4">
            {/* Search / Command Palette Trigger */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="group flex h-9 items-center gap-2.5 rounded-full border border-border-subtle bg-surface-base/75 px-3 text-xs font-medium text-petrol/55 shadow-level-1 backdrop-blur-md transition-all hover:border-primary/35 hover:bg-surface-base hover:text-petrol md:h-10 md:w-72 md:px-4"
            >
              <Search className="h-3.5 w-3.5 shrink-0 text-petrol/45 transition-colors group-hover:text-primary" />
              <span className="hidden flex-1 truncate text-left sm:inline">
                Rechercher un cours, une annale…
              </span>
              <kbd className="hidden rounded-md border border-border-subtle bg-surface-canvas px-1.5 py-0.5 font-mono text-[10px] font-semibold text-petrol/45 md:inline-block">
                ⌘K
              </kbd>
            </button>

            <ThemeToggle />

            {/* Notifications Popover */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                aria-label="Notifications"
                aria-expanded={notifOpen}
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileMenuOpen(false);
                }}
                className="glass-panel relative flex h-9 w-9 items-center justify-center rounded-full text-petrol transition-colors hover:border-primary/40 hover:text-primary md:h-10 md:w-10"
              >
                <Bell className="h-4 w-4 md:h-[18px] md:w-[18px]" />
                {unreadCount > 0 && (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-secondary ring-2 ring-surface-base" />
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={SPRING_SNAPPY}
                    className="absolute right-0 mt-2.5 w-80 rounded-3xl bg-surface-base/60 p-1.5 ring-1 ring-border-subtle shadow-level-3 backdrop-blur-xl"
                  >
                    <div className="rounded-[calc(1.5rem-0.375rem)] bg-surface-base p-4">
                      <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                        <p className="text-xs font-bold text-petrol">Notifications</p>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
                            }
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-primary hover:underline"
                          >
                            <CheckCheck className="h-3 w-3" /> Tout lire
                          </button>
                        )}
                      </div>
                      <div className="mt-2 space-y-2">
                        {notifications.map((n) => (
                          <div
                            key={n.id}
                            className="rounded-xl bg-surface-canvas/70 p-3 transition-colors hover:bg-surface-canvas"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-petrol">{n.title}</p>
                              {n.unread && <span className="h-1.5 w-1.5 rounded-full bg-secondary" />}
                            </div>
                            <p className="mt-1 text-[11px] leading-relaxed text-petrol/65">{n.desc}</p>
                            <p className="mt-1.5 text-[10px] font-medium text-petrol/40">{n.time}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Pill & Menu */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                aria-expanded={profileMenuOpen}
                onClick={() => {
                  setProfileMenuOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className="rounded-full text-left focus-visible:ring-offset-0"
              >
                <DoubleBezelContainer
                  outerClassName="rounded-full p-0.5"
                  className="flex cursor-pointer items-center gap-2 rounded-full px-2.5 py-1 transition-colors hover:bg-surface-canvas md:gap-2.5 md:px-3.5 md:py-1.5"
                >
                  <div className="hidden text-right sm:block">
                    <p className="max-w-[110px] truncate text-[11px] font-bold leading-none text-petrol">
                      {displayName}
                    </p>
                    <p className="mt-1 flex items-center justify-end gap-1 text-[9px] font-bold uppercase leading-none tracking-widest text-secondary">
                      {isPremium ? "Premium" : "Gratuit"}
                    </p>
                  </div>
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <UserCircle className="h-4 w-4 md:h-5 md:w-5" />
                  </div>
                </DoubleBezelContainer>
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={SPRING_SNAPPY}
                    className="absolute right-0 mt-2.5 w-64 rounded-3xl bg-surface-base/60 p-1.5 ring-1 ring-border-subtle shadow-level-3 backdrop-blur-xl"
                  >
                    <div className="rounded-[calc(1.5rem-0.375rem)] bg-surface-base p-2">
                      <div className="border-b border-border-subtle px-3 py-2.5">
                        <p className="truncate text-xs font-bold text-petrol">{displayName}</p>
                        <p className="mt-0.5 truncate text-[11px] text-petrol/55">
                          {[profile?.study_level, profile?.university].filter(Boolean).join(" · ") ||
                            "Profil à compléter"}
                        </p>
                      </div>

                      <div className="mt-1.5 space-y-1">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            setProfileModalOpen(true);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-petrol transition-colors hover:bg-surface-canvas hover:text-primary"
                        >
                          <UserCog className="h-4 w-4 text-primary" />
                          Profil académique
                        </button>
                        <Link
                          href="/formules"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-petrol transition-colors hover:bg-surface-canvas hover:text-secondary"
                        >
                          {isPremium ? (
                            <Sparkles className="h-4 w-4 text-secondary" />
                          ) : (
                            <Crown className="h-4 w-4 text-secondary" />
                          )}
                          {isPremium ? "Gérer mon abonnement" : "Passer à Premium"}
                        </Link>
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-500 transition-colors hover:bg-red-500/10"
                        >
                          <LogOut className="h-4 w-4" />
                          Déconnexion
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        onOpenProfile={() => setProfileModalOpen(true)}
      />

      <AcademicProfileModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        initialProfile={profile}
      />
    </>
  );
};
