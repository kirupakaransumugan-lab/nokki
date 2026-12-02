// Plain data module (no "use client"), so both server and client components can import it.
export const NAV_LINKS = [
  { label: "Home", section: "home" },
  { label: "Features", section: "features" },
  { label: "How it works", section: "how-it-works" },
  { label: "Pricing", section: "pricing" },
  { label: "Docs", href: "/docs" },
] as const;

export type NavLink = (typeof NAV_LINKS)[number];

export const navHref = (link: NavLink) => ("href" in link ? link.href : `/#${link.section}`);
