"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV_LINKS, navHref } from "./nav-links";

const SECTION_IDS = NAV_LINKS.flatMap((l) => ("section" in l ? [l.section] : []));

/**
 * Pill navigation for the one-page intro site.
 * Links jump to sections on "/" (smooth scroll via CSS) and the active pill follows the scroll position.
 */
export function NavPills() {
  const pathname = usePathname();
  const [active, setActive] = useState<string>("home");

  useEffect(() => {
    if (pathname !== "/") return;

    // A section counts as "active" while it crosses the middle band of the viewport.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );

    for (const id of SECTION_IDS) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [pathname]);

  return (
    <nav
      aria-label="Main"
      className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1 backdrop-blur md:flex"
    >
      {NAV_LINKS.map((link) => {
        const href = navHref(link);
        const isActive = "section" in link && pathname === "/" && active === link.section;
        return (
          <Link
            key={link.label}
            href={href}
            aria-current={isActive ? "location" : undefined}
            onClick={() => "section" in link && setActive(link.section)}
            className={
              isActive
                ? "rounded-full bg-white px-6 py-2.5 text-[15px] font-medium text-bg transition-colors"
                : "rounded-full px-6 py-2.5 text-[15px] text-text/90 transition-colors hover:text-white"
            }
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
