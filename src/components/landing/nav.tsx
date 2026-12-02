// src/components/landing/nav.tsx
"use client";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import { ChevronDown, Menu, X, Languages, Sun, Moon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { TTS_LANGUAGES, type TTSLanguage } from "@/lib/tts-config";
import { BrandLogo } from "@/components/brand/brand-logo";
import { useTheme } from "next-themes";
import { TRAINING_NAV } from "@/config/training-nav";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function LandingNav() {
  const { data: session } = useSession();
  const { resolvedTheme, setTheme } = useTheme();
  const [themeReady, setThemeReady] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileTrainingOpen, setMobileTrainingOpen] = useState(false);
  const [mobileTrainingCategory, setMobileTrainingCategory] = useState<string | null>(null);
  const [audioLanguage, setAudioLanguage] = useState<TTSLanguage>("en-US");

  useEffect(() => {
    setThemeReady(true);
    const saved = window.localStorage.getItem("amnext-tts-language");
    if (saved && saved in TTS_LANGUAGES) setAudioLanguage(saved as TTSLanguage);
  }, []);

  const changeAudioLanguage = (value: string) => {
    const next = value as TTSLanguage;
    setAudioLanguage(next);
    window.localStorage.setItem("amnext-tts-language", next);
  };

  const links = [
    { href: "#features", label: "Features" },
    { href: "/courses", label: "Courses" },
    { href: "/pricing", label: "Pricing" },
    { href: "/community", label: "Community" },
  ];

  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="fixed top-0 inset-x-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-lg"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <BrandLogo size={38} />
            <span className="flex flex-col leading-tight font-bold text-foreground">
              <span className="text-[10px] sm:text-xs tracking-wide">AMNEXT ACADEMY</span>
              <span className="text-[7px] sm:text-[9px] font-medium tracking-[0.12em] text-muted-foreground">
                BY AMERICAN NEXUS T.
              </span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            {links.map((l) => (
              <div key={l.href} className="contents">
                {l.href === "/courses" && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors outline-none"
                      >
                        Training
                        <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="min-w-[240px]">
                      {TRAINING_NAV.map((category) => (
                        <DropdownMenuSub key={category.label}>
                          <DropdownMenuSubTrigger>{category.label}</DropdownMenuSubTrigger>
                          <DropdownMenuSubContent className="min-w-[280px] max-w-[360px]">
                            {category.items.map((item) => (
                              <DropdownMenuItem key={item.href} asChild>
                                {item.external ? (
                                  <a
                                    href={item.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="cursor-pointer whitespace-normal leading-snug"
                                  >
                                    {item.label}
                                  </a>
                                ) : (
                                  <Link
                                    href={item.href}
                                    className="cursor-pointer whitespace-normal leading-snug"
                                  >
                                    {item.label}
                                  </Link>
                                )}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuSubContent>
                        </DropdownMenuSub>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
                <Link
                  href={l.href}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  {l.label}
                </Link>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              aria-label="Toggle light and dark theme"
              title="Toggle light and dark theme"
              disabled={!themeReady}
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            >
              {themeReady && resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
            <label
              className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground"
              title="Language used when listening to course notes"
            >
              <Languages className="h-4 w-4" />
              <select
                aria-label="Listen language"
                value={audioLanguage}
                onChange={(event) => changeAudioLanguage(event.target.value)}
                className="max-w-[105px] bg-transparent text-foreground outline-none"
              >
                {Object.entries(TTS_LANGUAGES).map(([value, language]) => (
                  <option key={value} value={value}>
                    {language.label}
                  </option>
                ))}
              </select>
            </label>
            {session ? (
              <Button asChild size="sm" variant="gradient">
                <Link href="/dashboard">Dashboard</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="px-2 sm:px-3">
                  <Link href="/login">Sign In</Link>
                </Button>
                <Button asChild size="sm" variant="gradient">
                  <Link href="/register">Get Started</Link>
                </Button>
              </>
            )}
            <button className="md:hidden" onClick={() => setMobileOpen(!mobileOpen)}>
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-background px-4 py-4 space-y-3">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Languages className="h-4 w-4" />
            Listen language
            <select
              aria-label="Listen language"
              value={audioLanguage}
              onChange={(event) => changeAudioLanguage(event.target.value)}
              className="ml-auto rounded border border-border bg-background p-1 text-foreground"
            >
              {Object.entries(TTS_LANGUAGES).map(([value, language]) => (
                <option key={value} value={value}>
                  {language.label}
                </option>
              ))}
            </select>
          </label>

          {links.map((l) => (
            <div key={l.href}>
              {l.href === "/courses" && (
                <div className="border-t border-border py-3">
                  <button
                    type="button"
                    className="flex w-full items-center justify-between text-sm font-medium text-foreground"
                    onClick={() => setMobileTrainingOpen((open) => !open)}
                  >
                    Training
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${mobileTrainingOpen ? "rotate-180" : ""}`}
                    />
                  </button>

                  {mobileTrainingOpen && (
                    <div className="mt-2 space-y-2 pl-2">
                      {TRAINING_NAV.map((category) => {
                        const open = mobileTrainingCategory === category.label;
                        return (
                          <div key={category.label}>
                            <button
                              type="button"
                              className="flex w-full items-center justify-between py-1.5 text-sm text-muted-foreground hover:text-foreground"
                              onClick={() =>
                                setMobileTrainingCategory(open ? null : category.label)
                              }
                            >
                              {category.label}
                              <ChevronDown
                                className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
                              />
                            </button>
                            {open && (
                              <div className="mb-2 ml-2 space-y-2 border-l border-border pl-3">
                                {category.items.map((item) =>
                                  item.external ? (
                                    <a
                                      key={item.href}
                                      href={item.href}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="block text-xs leading-snug text-muted-foreground hover:text-foreground"
                                      onClick={() => setMobileOpen(false)}
                                    >
                                      {item.label}
                                    </a>
                                  ) : (
                                    <Link
                                      key={item.href}
                                      href={item.href}
                                      className="block text-xs leading-snug text-muted-foreground hover:text-foreground"
                                      onClick={() => setMobileOpen(false)}
                                    >
                                      {item.label}
                                    </Link>
                                  )
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
              <Link
                href={l.href}
                className="block text-sm text-muted-foreground hover:text-foreground"
                onClick={() => setMobileOpen(false)}
              >
                {l.label}
              </Link>
            </div>
          ))}
        </div>
      )}
    </motion.nav>
  );
}
