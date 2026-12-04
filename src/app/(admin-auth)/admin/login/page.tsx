"use client";

import { Suspense, useState } from "react";
import { getSession, signIn, signOut } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Loader2, Shield } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

const schema = z.object({
  email: z.string().email("Enter a valid admin email"),
  password: z.string().min(1, "Password is required"),
});
type Values = z.infer<typeof schema>;

function AdminLoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { toast } = useToast();
  const [showPw, setShowPw] = useState(false);
  const callbackUrl = params.get("callbackUrl") ?? "/admin/dashboard";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  async function onSubmit(data: Values) {
    const res = await signIn("credentials", {
      email: data.email,
      password: data.password,
      redirect: false,
    });

    if (res?.error) {
      toast({
        title: "Admin login failed",
        description: res.error,
        variant: "destructive",
      });
      return;
    }

    const session = await getSession();
    if (session?.user?.role !== "ADMIN") {
      await signOut({ redirect: false });
      toast({
        title: "Access denied",
        description: "This portal is for administrators only. Use the student login instead.",
        variant: "destructive",
      });
      return;
    }

    const next =
      callbackUrl.startsWith("/admin") && !callbackUrl.startsWith("/admin/login")
        ? callbackUrl
        : "/admin/dashboard";
    router.push(next);
    router.refresh();
  }

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-[#0b1220] text-slate-100">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            "radial-gradient(ellipse 80% 50% at 10% 0%, rgba(14,165,233,0.18), transparent 55%), radial-gradient(ellipse 60% 40% at 90% 100%, rgba(16,185,129,0.12), transparent 50%), linear-gradient(180deg, #0b1220 0%, #111827 100%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(148,163,184,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.35) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col justify-center gap-10 px-4 py-12 lg:flex-row lg:items-stretch lg:gap-0 lg:px-8">
        <aside className="flex flex-1 flex-col justify-between border-white/10 lg:border-r lg:pr-12">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-sky-300">
              <Shield className="h-3.5 w-3.5" />
              Admin portal
            </div>
            <div className="flex items-center gap-3">
              <BrandLogo size={48} />
              <div className="leading-tight">
                <p className="text-lg font-semibold tracking-wide">AMNEXT ACADEMY</p>
                <p className="text-[10px] tracking-[0.14em] text-slate-400">
                  BY AMERICAN NEXUS T.
                </p>
              </div>
            </div>
            <div className="space-y-3">
              <h1 className="max-w-md text-3xl font-semibold tracking-tight sm:text-4xl">
                You are signing in as an administrator
              </h1>
              <p className="max-w-md text-sm leading-relaxed text-slate-400">
                This console is restricted to staff accounts. Student and instructor
                accounts cannot enter from here.
              </p>
            </div>
          </div>
          <p className="mt-10 hidden text-xs text-slate-500 lg:block">
            Authorized personnel only. Activity may be logged.
          </p>
        </aside>

        <section className="flex flex-1 items-center lg:pl-12">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl shadow-black/40 backdrop-blur-md sm:p-8">
            <div className="mb-6 space-y-1">
              <h2 className="text-xl font-semibold">Admin sign in</h2>
              <p className="text-sm text-slate-400">
                Use your administrator email and password.
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="admin-email" className="text-slate-300">
                  Admin email
                </Label>
                <Input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  placeholder="admin@amnext.tech"
                  className="border-white/10 bg-black/30 text-slate-100 placeholder:text-slate-500"
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-xs text-red-400">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="admin-password" className="text-slate-300">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="admin-password"
                    type={showPw ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="border-white/10 bg-black/30 pr-10 text-slate-100 placeholder:text-slate-500"
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200"
                    aria-label={showPw ? "Hide password" : "Show password"}
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-red-400">{errors.password.message}</p>
                )}
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-sky-500 text-slate-950 hover:bg-sky-400"
              >
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Sign in as Admin
              </Button>
            </form>

            <div className="mt-6 space-y-2 border-t border-white/10 pt-5 text-center text-sm text-slate-400">
              <p>Not an admin?</p>
              <Link href="/login" className="font-medium text-sky-300 hover:text-sky-200">
                Go to student / member login
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0b1220]">
          <Loader2 className="h-6 w-6 animate-spin text-sky-400" />
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
