import Link from "next/link";
import { BRAND } from "@/frontend/lib/brand";
import { LogoMark } from "./logo";

export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-white/10">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-text/80 sm:px-8">
        <span className="flex items-center gap-3">
          <LogoMark className="h-7 w-7" />
          © {new Date().getFullYear()} {BRAND.name}
        </span>
        <nav aria-label="Footer" className="flex flex-wrap gap-6">
          <Link href="/docs" className="hover:text-white">Docs</Link>
          <Link href="/privacy" className="hover:text-white">Privacy</Link>
          <Link href="/terms" className="hover:text-white">Terms</Link>
          <Link href="/login" className="hover:text-white">Log in</Link>
        </nav>
      </div>
    </footer>
  );
}
