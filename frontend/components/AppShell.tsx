"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  clearToken,
  getProfile,
  getToken,
  type UserProfile,
} from "@/lib/api";

function getInitials(user: UserProfile) {
  const source = (user.fullName || user.username || "U").trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function AppShell({
  title = "IdeaHub Community",
  subtitle = "Community",
  children,
}: {
  title?: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadUser() {
      const token = getToken();
      if (!token) {
        if (!cancelled) {
          setUser(null);
          setAuthReady(true);
        }
        return;
      }

      try {
        const profile = await getProfile(token);
        if (!cancelled) {
          setUser(profile);
        }
      } catch {
        clearToken();
        if (!cancelled) {
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setAuthReady(true);
        }
      }
    }

    loadUser();
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  function handleLogout() {
    clearToken();
    setUser(null);
    router.push("/");
    router.refresh();
  }

  const navLinkClass = (href: string) =>
    `block rounded-xl px-4 py-2.5 text-sm transition ${
      pathname === href
        ? "bg-[#b7f7cf]/10 font-semibold text-[#b7f7cf]"
        : "text-[#929d94] hover:bg-white/[0.04] hover:text-white"
    }`;

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <Link
        href="/"
        onClick={() => setMobileNavOpen(false)}
        className="mb-10 flex items-center gap-3"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#b7f7cf] text-lg font-black text-[#101a13]">
          I
        </div>
        <span className="text-xl font-bold tracking-tight text-white">
          idea<span className="text-[#b7f7cf]">hub</span>
        </span>
      </Link>

      <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#66736a]">
        Workspace
      </p>

      <nav className="space-y-1.5">
        <Link
          href="/"
          onClick={() => setMobileNavOpen(false)}
          className={navLinkClass("/")}
        >
          Overview
        </Link>
        <Link
          href="/explore"
          onClick={() => setMobileNavOpen(false)}
          className={navLinkClass("/explore")}
        >
          Explore Ideas
        </Link>
        <Link
          href="/my-ideas"
          onClick={() => setMobileNavOpen(false)}
          className={navLinkClass("/my-ideas")}
        >
          My Ideas
        </Link>
        <Link
          href="/profile"
          onClick={() => setMobileNavOpen(false)}
          className={navLinkClass("/profile")}
        >
          My Profile
        </Link>
        {user?.role === "ADMIN" && (
          <Link
            href="/admin"
            onClick={() => setMobileNavOpen(false)}
            className={navLinkClass("/admin")}
          >
            Admin Dashboard
          </Link>
        )}
      </nav>

      <div className="mb-3 mt-8">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#66736a]">
          Categories
        </p>
      </div>

      <nav className="space-y-1.5">
        <Link
          href="/technology"
          onClick={() => setMobileNavOpen(false)}
          className={navLinkClass("/technology")}
        >
          <span className="mr-2 text-[#b7f7cf]">#</span> Technology
        </Link>
        <Link
          href="/events"
          onClick={() => setMobileNavOpen(false)}
          className={navLinkClass("/events")}
        >
          <span className="mr-2 text-[#b7f7cf]">#</span> Events
        </Link>
        <Link
          href="/campus-life"
          onClick={() => setMobileNavOpen(false)}
          className={navLinkClass("/campus-life")}
        >
          <span className="mr-2 text-[#b7f7cf]">#</span> Campus Life
        </Link>
      </nav>

      <div className="mt-auto pt-6">
        <div className="rounded-2xl border border-[#b7f7cf]/10 bg-[#b7f7cf]/[0.04] p-4">
          <p className="text-sm font-semibold text-[#d9f9e4]">
            Have an idea?
          </p>
          <p className="mt-1.5 text-xs leading-5 text-[#87968b]">
            Propose a project, event, or campus improvement.
          </p>
          <Link
            href="/ideas/new"
            onClick={() => setMobileNavOpen(false)}
            className="mt-4 block rounded-lg bg-[#b7f7cf] px-3 py-2.5 text-center text-xs font-bold text-[#102017] transition hover:bg-[#d0ffe0]"
          >
            + Submit an idea
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#090b0a] text-[#e8eee9]">
      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden w-[250px] shrink-0 border-r border-white/[0.07] bg-[#0d100e] px-5 py-7 lg:flex lg:flex-col">
          {sidebarContent}
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/70"
              onClick={() => setMobileNavOpen(false)}
            />
            <aside className="relative z-10 flex w-[260px] flex-col border-r border-white/[0.08] bg-[#0d100e] px-5 py-7">
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Main Section */}
        <section className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-[76px] items-center justify-between gap-4 border-b border-white/[0.07] px-5 md:px-10">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Open menu"
                onClick={() => setMobileNavOpen(true)}
                className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-[#c7d1ca] hover:bg-white/[0.05] lg:hidden"
              >
                Menu
              </button>
              <div>
                <p className="text-xs text-[#78847b]">{subtitle}</p>
                <p className="mt-0.5 text-sm font-semibold text-white">
                  {title}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {!authReady ? (
                <div className="h-9 w-24 animate-pulse rounded-lg bg-white/[0.06]" />
              ) : user ? (
                <>
                  {user.role === "ADMIN" && (
                    <Link
                      href="/admin"
                      className="hidden rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/20 sm:inline-block"
                    >
                      Admin
                    </Link>
                  )}
                  <Link
                    href="/profile"
                    className="flex items-center gap-2.5 rounded-full border border-white/10 bg-[#101411] py-1 pl-1.5 pr-3 transition hover:border-[#b7f7cf]/40"
                    title={user.email}
                  >
                    {user.avatarUrl ? (
                      <Image
                        src={user.avatarUrl}
                        alt={user.username}
                        width={28}
                        height={28}
                        unoptimized
                        className="h-7 w-7 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#b7f7cf]/15 text-[11px] font-bold text-[#b7f7cf]">
                        {getInitials(user)}
                      </span>
                    )}
                    <span className="hidden text-xs font-medium text-[#e8eee9] sm:inline">
                      {user.fullName || user.username}
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-[#a0aaa2] transition hover:border-white/25 hover:text-white"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="rounded-lg border border-white/10 px-3.5 py-2 text-xs font-medium text-[#e8eee9] transition hover:bg-white/[0.05]"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-lg bg-[#b7f7cf] px-3.5 py-2 text-xs font-bold text-[#102017] transition hover:bg-[#d0ffe0]"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 md:px-10 md:py-10">
            {children}
          </main>

          <footer className="border-t border-white/[0.07] py-6 text-center text-[11px] text-[#68746b]">
            IdeaHub · Built by CSCC Tech Department
          </footer>
        </section>
      </div>
    </div>
  );
}
