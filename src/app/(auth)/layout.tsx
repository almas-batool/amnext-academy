import Link from "next/link";
import { BrandLogo } from "@/components/brand/brand-logo";

// src/app/(auth)/layout.tsx
// Centred auth layout — no sidebar.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 flex items-center justify-center gap-3">
          <BrandLogo size={44} />
          <span className="flex flex-col leading-tight"><span className="font-bold tracking-wide">AMNEXT ACADEMY</span><span className="text-[9px] tracking-[0.12em] text-muted-foreground">BY AMERICAN NEXUS T.</span></span>
        </Link>
        {children}
      </div>
    </div>
  );
}
