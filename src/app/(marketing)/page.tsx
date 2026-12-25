import type { Metadata } from "next";
import { FeatureChapters } from "@/components/marketing/feature-chapters";
import { MarketingHeader } from "@/components/marketing/marketing-header";
import {
  BrandStatement,
  FinalCallToAction,
  Hero,
  HowItWorks,
  Introduction,
  MarketingFooter,
} from "@/components/marketing/marketing-sections";
import { ProductShowcase } from "@/components/marketing/product-showcase";
import "./homepage.css";

export const metadata: Metadata = {
  title: "Off Campus | Your career, beyond campus",
  description: "Discover the right people, make meaningful connections, and create opportunities beyond the job board.",
};

export default function HomePage() {
  return (
    <div id="top" className="min-h-screen bg-surface text-on-surface antialiased selection:bg-secondary selection:text-on-secondary">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <MarketingHeader />
      <main id="main-content">
        <Hero />
        <Introduction />
        <HowItWorks />
        <ProductShowcase />
        <FeatureChapters />
        <BrandStatement />
        <FinalCallToAction />
      </main>
      <MarketingFooter />
    </div>
  );
}
