"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOut } from "next-auth/react";
import { Bell, ChevronDown, LogOut, Search, Settings, ShieldCheck } from "lucide-react";
import { LogoMark } from "@/frontend/components/landing/logo";
import { LiveUpdates } from "./live-updates";

type TopbarUser = { name: string; email: string; role: "user" | "admin" };

function SearchBox() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  // Ctrl/Cmd + K focuses search, like the hint in the design.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Enter searches projects by name or description.
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const q = inputRef.current?.value.trim() ?? "";
        router.push(q ? `/projects?q=${encodeURIComponent(q)}` : "/projects");
      }}
      className="relative hidden w-full max-w-md md:block"
    >
      <Search className="pointer-events-none absolute top-1/2 left-5 h-5 w-5 -translate-y-1/2 text-text-muted" aria-hidden="true" />
      <input
        ref={inputRef}
        type="search"
        aria-label="Search projects"
        placeholder="Search projects..."
        className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.03] pr-24 pl-14 text-[15px] placeholder:text-text-muted outline-none focus:border-accent/60"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded-lg bg-white/10 px-2.5 py-1 font-sans text-sm text-text/80">
        Ctrl K
      </kbd>
    </form>
  );
}

function UserMenu({ user }: { user: TopbarUser }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const initial = (user.name || user.email).charAt(0).toUpperCase();

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        className="flex h-12 items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] py-1 pr-3 pl-1"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-lg font-semibold text-bg">
          {initial}
        </span>
        <ChevronDown className="h-5 w-5 text-text/80" aria-hidden="true" />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 z-40 mt-2 w-64 rounded-2xl border border-white/10 bg-surface p-2 shadow-2xl">
          <div className="px-3 py-2">
            <p className="truncate font-medium">{user.name || "Your account"}</p>
            <p className="truncate text-sm text-text-muted">{user.email}</p>
            {user.role === "admin" && (
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Admin
              </span>
            )}
          </div>
          <hr className="my-1 border-white/10" />
          <Link role="menuitem" href="/settings" className="flex h-11 items-center gap-3 rounded-xl px-3 hover:bg-white/5">
            <Settings className="h-4 w-4" aria-hidden="true" />
            Settings
          </Link>
          <button
            role="menuitem"
            type="button"
            onClick={() => signOut({ redirectTo: "/login" })}
            className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-danger hover:bg-danger/10"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}

export function Topbar({ user }: { user: TopbarUser }) {
  return (
    <header className="flex items-center justify-end gap-4 px-4 pt-6 sm:px-8">
      {/* Logo only on small screens, where the sidebar is hidden */}
      <Link href="/dashboard" className="mr-auto lg:hidden" aria-label="Dashboard">
        <LogoMark />
      </Link>
      <SearchBox />
      <LiveUpdates />
      <Link
        href="/notifications"
        aria-label="Notifications"
        className="relative flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.03]"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
      </Link>
      <UserMenu user={user} />
    </header>
  );
}
