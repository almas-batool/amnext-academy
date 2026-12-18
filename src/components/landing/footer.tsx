// src/components/landing/footer.tsx
import Link from "next/link";
import { BrandLogo } from "@/components/brand/brand-logo";

export function LandingFooter() {
  return (
    <footer className="border-t border-border py-12 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-3">
              <BrandLogo size={38} />
              <span className="flex flex-col leading-tight"><span className="font-bold tracking-wide">AMNEXT ACADEMY</span><span className="text-[9px] font-medium tracking-[0.12em] text-muted-foreground">BY AMERICAN NEXUS T.</span></span>
            </div>
            <p className="text-sm text-muted-foreground">AI-powered certification platform for the next generation of developers.</p>
          </div>
          {[
            { title: "Platform",  links: [{ href: "/courses", label: "Courses" }, { href: "/coding", label: "Coding Practice" }, { href: "/community", label: "Community" }] },
            { title: "Company",   links: [{ href: "/courses", label: "Courses" }, { href: "/pricing", label: "Pricing" }, { href: "/training", label: "Trainings" }] },
            { title: "Legal",     links: [{ href: "/privacy", label: "Privacy Policy" }, { href: "/terms", label: "Terms & Conditions" }, { href: "/refunds", label: "Refund Policy" }] },
          ].map(col => (
            <div key={col.title}>
              <h3 className="font-semibold text-sm mb-3">{col.title}</h3>
              <ul className="space-y-2">
                {col.links.map(l => (
                  <li key={l.href}><Link href={l.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">{l.label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-border pt-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} AMNEXT ACADEMY. All rights reserved.</p>
          <p className="text-sm text-muted-foreground">Made with ❤️ for learners worldwide</p>
        </div>
      </div>
    </footer>
  );
}
