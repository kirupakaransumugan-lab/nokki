import { FeatureGrid } from "@/frontend/components/landing/feature-grid";
import { FeaturesSection } from "@/frontend/components/landing/features-section";
import { Hero, HeroOrbs } from "@/frontend/components/landing/hero";
import { HowItWorksSection } from "@/frontend/components/landing/how-it-works-section";
import { PricingSection } from "@/frontend/components/landing/pricing-section";
import { SiteFooter } from "@/frontend/components/landing/site-footer";
import { SiteHeader } from "@/frontend/components/landing/site-header";

/**
 * One-page intro site: every section lives here and the header pills scroll between them.
 * Sections: #home → #features → #how-it-works → #pricing
 */
export default function LandingView() {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-[radial-gradient(ellipse_at_top,#120a24_0%,#08060f_55%,#050506_100%)]">
      <HeroOrbs />
      <SiteHeader />
      <main>
        <Hero />
        <FeatureGrid />
        <FeaturesSection />
        <HowItWorksSection />
        <PricingSection />
      </main>
      <SiteFooter />
    </div>
  );
}
