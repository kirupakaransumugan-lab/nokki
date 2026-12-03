"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, ArrowRight, BarChart3, Bell, Crown, FolderGit2, Home, Layers, Rocket, Settings, SquareCheckBig } from "lucide-react";
import { Logo } from "@/frontend/components/landing/logo";

export const MAIN_NAV = [
  { label: "Dashboard", href: "/dashboard", icon: Home },
  { label: "Projects", href: "/projects", icon: Layers },
  { label: "Repos", href: "/repos", icon: FolderGit2 },
  { label: "Deployments", href: "/deploys", icon: Rocket },
  { label: "Uptime", href: "/uptime", icon: Activity },
  { label: "Tasks", href: "/tasks", icon: SquareCheckBig },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
];

export const SECONDARY_NAV = [
  { label: "Notifications", href: "/notifications", icon: Bell },
  { label: "Settings", href: "/settings", icon: Settings },
];

type NavItem = { label: string; href: string; icon: typeof Home; badge?: number };

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex h-12 items-center gap-4 rounded-2xl px-6 text-[17px] transition-colors ${
        active
          ? "border border-accent/40 bg-linear-to-r from-[#6a37e0]/60 to-[#9b6bff]/40 font-medium text-white shadow-[0_8px_30px_rgba(106,55,224,0.35)]"
          : "text-text/85 hover:bg-white/[0.04] hover:text-white"
      }`}
    >
      <Icon className="h-6 w-6 shrink-0" aria-hidden="true" />
      <span className="flex-1">{item.label}</span>
      {item.badge ? (
        <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-accent px-1.5 text-sm font-semibold text-bg">
          {item.badge}
          <span className="sr-only"> unread</span>
        </span>
      ) : null}
    </Link>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    // Sticky + full viewport height: the sidebar stays put while only the page content scrolls.
    <aside className="sticky top-0 hidden h-screen w-[280px] shrink-0 overflow-hidden border-r border-white/5 bg-[#0c0816] lg:block">
      {/* Inner column scrolls only if the window is shorter than the sidebar's content. */}
      <div className="relative z-10 flex h-full flex-col overflow-y-auto px-5 py-8">
      <div className="px-4">
        <Logo />
      </div>

      <nav aria-label="Main" className="mt-12 space-y-2">
        {MAIN_NAV.map((item) => (
          <NavLink key={item.href} item={item} active={isActive(item.href)} />
        ))}
      </nav>

      <hr className="my-6 border-white/10" />

      <nav aria-label="Account" className="space-y-2">
        {SECONDARY_NAV.map((item) => (
          <NavLink key={item.href} item={item} active={isActive(item.href)} />
        ))}
      </nav>

      <div className="relative mt-auto shrink-0 rounded-3xl border border-accent/30 bg-linear-to-br from-[#2a1d4d]/80 to-[#160f2b]/80 p-6">
        <Crown className="h-7 w-7 fill-accent-2 text-accent-2" aria-hidden="true" />
        <p className="mt-3 text-[22px] font-semibold">Upgrade to Pro</p>
        <p className="mt-1 text-[16px] leading-relaxed text-text/80">
          Unlock more projects, longer history and advanced alerts.
        </p>
        <Link
          href="/#pricing"
          className="mt-5 inline-flex h-12 items-center gap-2 rounded-xl bg-linear-to-b from-[#dccfff] to-[#b9a2ff] px-6 font-semibold text-bg"
        >
          Upgrade Now
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Link>
      </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-56 w-56 rounded-full bg-[radial-gradient(circle_at_60%_30%,#a57dff_0%,#6a37e0_50%,#2a1466_100%)] opacity-70"
      />
    </aside>
  );
}
