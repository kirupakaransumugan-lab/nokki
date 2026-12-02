import type { ReactNode } from "react";
import { SiteFooter } from "@/frontend/components/landing/site-footer";
import { SiteHeader } from "@/frontend/components/landing/site-header";

/** Shared layout for Docs, Privacy and Terms. */
export function ContentPage({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#120a24_0%,#08060f_55%,#050506_100%)]">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-8">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
        {intro && <p className="mt-4 text-xl text-text/80">{intro}</p>}
        <div className="mt-10 space-y-8 text-[17px] leading-relaxed text-text/90 [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-text [&_code]:rounded [&_code]:bg-white/10 [&_code]:px-1.5 [&_code]:text-[15px] [&_li]:ml-5 [&_li]:list-disc [&_a]:text-accent [&_a]:underline">
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
