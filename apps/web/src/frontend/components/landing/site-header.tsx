import Link from "next/link";
import { Logo } from "./logo";
import { NAV_LINKS, navHref } from "./nav-links";
import { NavPills } from "./nav-pills";

/** Sticky header for the one-page intro site. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-transparent bg-[#07050d]/70 backdrop-blur-lg">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-4 sm:px-8">
        <Logo />

        <NavPills />

        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="hidden h-12 items-center rounded-full border border-white/15 px-7 text-[15px] transition-colors hover:border-white/30 sm:inline-flex"
          >
            Log in
          </Link>
          <Link
            href="/register"
            className="inline-flex h-12 items-center rounded-full bg-linear-to-b from-[#dccfff] to-[#b9a2ff] px-7 text-[15px] font-semibold text-bg shadow-[0_8px_30px_rgba(185,162,255,0.35)] transition hover:brightness-105"
          >
            Start free
          </Link>
        </div>
      </div>
      {/* Phones: the same links as a horizontally scrolling row */}
      <nav aria-label="Main" className="overflow-x-auto px-4 pb-3 md:hidden">
        <ul className="flex w-max gap-2">
          {NAV_LINKS.map((link) => (
            <li key={link.label}>
              <Link
                href={navHref(link)}
                className="flex h-11 items-center rounded-full border border-white/10 px-4 text-[15px] whitespace-nowrap"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
