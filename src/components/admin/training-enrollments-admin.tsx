"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Loader2,
  RotateCcw,
  Search,
  UserRound,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency, formatDate } from "@/lib/utils";

type Profile = {
  bio: string | null;
  xp: number;
  level: number;
  streak: number;
  avatar: string | null;
  lastActive: string;
};

type UserInfo = {
  id: string;
  name: string | null;
  email: string;
  role: string;
  image: string | null;
  emailVerified: boolean;
  createdAt: string;
  profile: Profile | null;
};

type TrainingInfo = {
  id: string;
  title: string;
  slug: string;
  category: string;
  format: string;
  price: number;
  currency: string;
};

type PaymentInfo = {
  id: string;
  status: "PENDING" | "COMPLETED" | "FAILED" | "REFUNDED";
  amount: number;
  currency: string;
  gateway: string;
  gatewayId: string;
  createdAt: string;
  updatedAt: string;
};

type EnrollmentRow = {
  id: string;
  enrolledAt: string;
  paidAmount: number;
  remaining: number;
  balanceStatus: "FREE" | "PAID" | "PARTIAL" | "UNPAID";
  user: UserInfo;
  training: TrainingInfo;
  payment: PaymentInfo | null;
};

type PendingPaymentRow = {
  id: string;
  status: "PENDING" | "FAILED";
  amount: number;
  currency: string;
  gateway: string;
  gatewayId: string;
  createdAt: string;
  user: UserInfo;
  training: TrainingInfo | null;
};

const statusBadge: Record<
  string,
  { variant: "success" | "warning" | "destructive" | "secondary"; icon: typeof CheckCircle2 }
> = {
  COMPLETED: { variant: "success", icon: CheckCircle2 },
  PAID: { variant: "success", icon: CheckCircle2 },
  PARTIAL: { variant: "warning", icon: Clock },
  UNPAID: { variant: "warning", icon: Clock },
  PENDING: { variant: "warning", icon: Clock },
  FAILED: { variant: "destructive", icon: XCircle },
  REFUNDED: { variant: "secondary", icon: RotateCcw },
  FREE: { variant: "secondary", icon: CheckCircle2 },
  NO_PAYMENT: { variant: "secondary", icon: Clock },
};

function paymentLabel(enrollment: EnrollmentRow) {
  if (enrollment.balanceStatus === "PARTIAL") return "PARTIAL";
  if (enrollment.balanceStatus === "PAID") return "PAID";
  if (enrollment.balanceStatus === "FREE") return "FREE";
  if (!enrollment.payment) {
    return Number(enrollment.paidAmount) === 0 ? "FREE" : "NO_PAYMENT";
  }
  return enrollment.payment.status;
}

function ProfilePanel({ user }: { user: UserInfo }) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm">
      <div className="mb-3 flex items-center gap-2 font-medium">
        <UserRound className="h-4 w-4 text-primary" />
        Profile details
      </div>
      <dl className="grid gap-2 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">Name</dt>
          <dd>{user.name || "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Email</dt>
          <dd className="break-all">{user.email}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Role</dt>
          <dd>{user.role}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Email verified</dt>
          <dd>{user.emailVerified ? "Yes" : "No"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Account created</dt>
          <dd>{formatDate(user.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Last active</dt>
          <dd>{user.profile?.lastActive ? formatDate(user.profile.lastActive) : "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">XP / Level / Streak</dt>
          <dd>
            {user.profile
              ? `${user.profile.xp} XP · L${user.profile.level} · ${user.profile.streak} streak`
              : "—"}
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs text-muted-foreground">Bio</dt>
          <dd className="text-muted-foreground">{user.profile?.bio || "No bio"}</dd>
        </div>
      </dl>
    </div>
  );
}

export function TrainingEnrollmentsAdmin() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [enrollments, setEnrollments] = useState<EnrollmentRow[]>([]);
  const [pendingPayments, setPendingPayments] = useState<PendingPaymentRow[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (status !== "all") params.set("status", status);
      setLoading(true);
      fetch(`/api/admin/training-enrollments?${params}`, { cache: "no-store" })
        .then(async (res) => {
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || "Unable to load enrollments");
          setEnrollments(json.data.enrollments ?? []);
          setPendingPayments(json.data.pendingPayments ?? []);
          setMessage("");
        })
        .catch((error: Error) => setMessage(error.message))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [search, status]);

  const stats = useMemo(() => {
    const completed = enrollments.filter((e) => {
      const label = paymentLabel(e);
      return label === "PAID" || label === "COMPLETED";
    }).length;
    const partial = enrollments.filter((e) => paymentLabel(e) === "PARTIAL").length;
    const free = enrollments.filter((e) => paymentLabel(e) === "FREE").length;
    const revenue = enrollments.reduce((sum, e) => sum + Number(e.paidAmount || 0), 0);
    const outstanding = enrollments.reduce((sum, e) => sum + Number(e.remaining || 0), 0);
    return { completed, partial, free, revenue, outstanding, total: enrollments.length };
  }, [enrollments]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Training enrollments</h1>
        <p className="mt-1 text-muted-foreground">
          See who enrolled, their profile, and payment status for live trainings.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="pt-5">
            <p className="text-2xl font-bold">{stats.total}</p>
            <p className="text-xs text-muted-foreground">Total enrollments</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-2xl font-bold text-emerald-500">{stats.completed}</p>
            <p className="text-xs text-muted-foreground">Fully paid</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-2xl font-bold text-amber-500">{stats.partial}</p>
            <p className="text-xs text-muted-foreground">Partial (balance due)</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-2xl font-bold text-emerald-500">
              {formatCurrency(stats.revenue)}
            </p>
            <p className="text-xs text-muted-foreground">Collected</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-2xl font-bold text-amber-500">
              {formatCurrency(stats.outstanding)}
            </p>
            <p className="text-xs text-muted-foreground">Outstanding balance</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search by name, email, or training…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Payment status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="PAID">Fully paid</SelectItem>
            <SelectItem value="PARTIAL">Partial / balance due</SelectItem>
            <SelectItem value="COMPLETED">Completed (legacy)</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="FAILED">Failed</SelectItem>
            <SelectItem value="REFUNDED">Refunded</SelectItem>
            <SelectItem value="FREE">Free</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {message ? <p className="text-sm text-destructive">{message}</p> : null}

      <div className="overflow-hidden rounded-xl border border-border">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Student</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Training</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Paid / Due</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Enrolled</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Details</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                  </td>
                </tr>
              ) : enrollments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                    No training enrollments yet.
                  </td>
                </tr>
              ) : (
                enrollments.map((row) => {
                  const label = paymentLabel(row);
                  const cfg = statusBadge[label] ?? statusBadge.PENDING;
                  const Icon = cfg.icon;
                  const open = openId === row.id;
                  return (
                    <Fragment key={row.id}>
                      <tr className="border-b border-border hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <p className="font-medium">{row.user.name || "—"}</p>
                          <p className="text-xs text-muted-foreground">{row.user.email}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium">{row.training.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {row.training.category} · {row.training.format}
                          </p>
                          <Link
                            href={`/training/${row.training.slug}`}
                            className="text-xs text-primary underline-offset-4 hover:underline"
                            target="_blank"
                          >
                            View page
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-emerald-600 dark:text-emerald-400">
                            Paid{" "}
                            {formatCurrency(
                              Number(row.paidAmount),
                              row.training.currency || "USD",
                            )}
                          </p>
                          {Number(row.remaining) > 0 ? (
                            <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
                              Pending{" "}
                              {formatCurrency(
                                Number(row.remaining),
                                row.training.currency || "USD",
                              )}
                            </p>
                          ) : (
                            <p className="text-xs text-muted-foreground">
                              of {formatCurrency(Number(row.training.price), row.training.currency || "USD")}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={cfg.variant} className="gap-1 text-[10px]">
                            <Icon className="h-3 w-3" />
                            {label === "PARTIAL" ? "PARTIAL · BALANCE DUE" : label}
                          </Badge>
                          {row.payment ? (
                            <p className="mt-1 text-[11px] text-muted-foreground">
                              Last: {row.payment.gateway} · {row.payment.gatewayId.slice(0, 18)}…
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {formatDate(row.enrolledAt)}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                            onClick={() => setOpenId(open ? null : row.id)}
                          >
                            {open ? "Hide" : "View"}
                          </button>
                        </td>
                      </tr>
                      {open ? (
                        <tr className="border-b border-border bg-muted/20">
                          <td colSpan={6} className="px-4 py-4">
                            <div className="grid gap-4 lg:grid-cols-2">
                              <ProfilePanel user={row.user} />
                              <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm">
                                <p className="mb-3 font-medium">Payment details</p>
                                <dl className="grid gap-2 sm:grid-cols-2">
                                  <div>
                                    <dt className="text-xs text-muted-foreground">Status</dt>
                                    <dd>{label}</dd>
                                  </div>
                                  <div>
                                    <dt className="text-xs text-muted-foreground">Initial / total paid</dt>
                                    <dd className="font-medium text-emerald-600 dark:text-emerald-400">
                                      {formatCurrency(Number(row.paidAmount))}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-xs text-muted-foreground">Remaining pending</dt>
                                    <dd className="font-medium text-amber-600 dark:text-amber-400">
                                      {formatCurrency(Number(row.remaining || 0))}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-xs text-muted-foreground">List price</dt>
                                    <dd>{formatCurrency(Number(row.training.price))}</dd>
                                  </div>
                                  <div>
                                    <dt className="text-xs text-muted-foreground">Last charge</dt>
                                    <dd>
                                      {row.payment
                                        ? formatCurrency(Number(row.payment.amount))
                                        : "—"}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-xs text-muted-foreground">Gateway</dt>
                                    <dd>{row.payment?.gateway || "—"}</dd>
                                  </div>
                                  <div className="sm:col-span-2">
                                    <dt className="text-xs text-muted-foreground">Stripe session</dt>
                                    <dd className="break-all text-xs text-muted-foreground">
                                      {row.payment?.gatewayId || "Free / no Stripe session"}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-xs text-muted-foreground">Payment created</dt>
                                    <dd>
                                      {row.payment?.createdAt
                                        ? formatDate(row.payment.createdAt)
                                        : "—"}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-xs text-muted-foreground">Last update</dt>
                                    <dd>
                                      {row.payment?.updatedAt
                                        ? formatDate(row.payment.updatedAt)
                                        : "—"}
                                    </dd>
                                  </div>
                                </dl>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {pendingPayments.length > 0 ? (
        <div className="space-y-3">
          <h2 className="text-xl font-semibold">Incomplete checkouts</h2>
          <p className="text-sm text-muted-foreground">
            Stripe sessions started for a training but enrollment is not confirmed yet.
          </p>
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full min-w-[700px] text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Student</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Training</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Amount</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Started</th>
                </tr>
              </thead>
              <tbody>
                {pendingPayments.map((row) => {
                  const cfg = statusBadge[row.status] ?? statusBadge.PENDING;
                  const Icon = cfg.icon;
                  return (
                    <tr key={row.id} className="border-b border-border last:border-0">
                      <td className="px-4 py-3">
                        <p className="font-medium">{row.user.name || "—"}</p>
                        <p className="text-xs text-muted-foreground">{row.user.email}</p>
                      </td>
                      <td className="px-4 py-3">{row.training?.title || "—"}</td>
                      <td className="px-4 py-3 font-medium">
                        {formatCurrency(Number(row.amount), row.currency)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={cfg.variant} className="gap-1 text-[10px]">
                          <Icon className="h-3 w-3" />
                          {row.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {formatDate(row.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
