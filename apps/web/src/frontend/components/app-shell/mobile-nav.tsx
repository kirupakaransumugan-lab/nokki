"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MAIN_NAV, SECONDARY_NAV } from "./sidebar";

/** Below the lg breakpoint the sidebar is hidden; this scrollable pill row replaces it (PRD: tabs scroll horizontally). */
export function MobileNav() {
  const pathname = usePathname();
  const items = [...MAIN_NAV, ...SECONDARY_NAV];
  return (
    <nav aria-label="Main" className="-mx-4 overflow-x-auto px-4 pt-4 lg:hidden">
      <ul className="flex w-max gap-2">
        {items.map(({ label, href, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex h-11 items-center gap-2 rounded-full px-4 text-[15px] whitespace-nowrap ${
                  active ? "bg-white font-medium text-bg" : "border border-white/10 text-text/85"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
