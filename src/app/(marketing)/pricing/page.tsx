import { LandingNav } from "@/components/landing/nav";
import { PricingSection } from "@/components/landing/pricing";
import { LandingFooter } from "@/components/landing/footer";

export const metadata = { title: "Pricing" };

export default function PricingPage() {
  return <main className="min-h-screen bg-background pt-16"><LandingNav /><PricingSection /><LandingFooter /></main>;
}
