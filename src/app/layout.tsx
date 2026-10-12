// ─────────────────────────────────────────────────────────────
//  src/app/layout.tsx
//  Root layout — wraps every page with providers and metadata.
// ─────────────────────────────────────────────────────────────

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "@/styles/globals.css";
import { Providers } from "@/providers/providers";
import { Toaster } from "@/components/ui/toaster";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: {
    default: "AMNEXT ACADEMY — BY AMERICAN NEXUS T. – Certify. Code. Grow.",
    template: "%s | AMNEXT ACADEMY",
  },
  description:
    "A modern AI-powered certification platform. Learn through interactive notes and coding practice, and earn verifiable certificates.",
  keywords: ["certification", "coding", "AI tutor", "e-learning", "programming"],
  authors: [{ name: "AMNEXT ACADEMY — BY AMERICAN NEXUS T." }],
  openGraph: {
    type:        "website",
    locale:      "en_US",
    url:         process.env.NEXT_PUBLIC_APP_URL,
    siteName:    "AMNEXT ACADEMY",
    title:       "AMNEXT ACADEMY — BY AMERICAN NEXUS T. – Certify. Code. Grow.",
    description: "AI-powered certification & coding platform.",
  },
  twitter: {
    card:        "summary_large_image",
    title:       "AMNEXT ACADEMY",
    description: "Certify. Code. Grow.",
  },
  icons: {
    icon: "/amnext-logo.png",
    shortcut: "/amnext-logo.png",
    apple: "/amnext-logo.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>
          {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
