import Link from "next/link";
import { BRAND } from "@/frontend/lib/brand";

export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
      <rect x="2" y="2" width="36" height="36" rx="10" stroke="var(--color-accent)" strokeWidth="2.5" />
      <path
        d="M8 21h6l3-7 5 13 3-6h4"
        stroke="var(--color-accent)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="33" cy="21" r="2.4" fill="var(--color-accent-2)" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-3 rounded-xl" aria-label={`${BRAND.name} home`}>
      <LogoMark />
      <span className="text-3xl font-semibold tracking-tight">{BRAND.name}</span>
    </Link>
  );
}
