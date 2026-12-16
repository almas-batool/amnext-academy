"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Search,
  UserRound,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { TableRowsSkeleton } from "@/components/ui/page-skeletons";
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

type CertInfo = {
  id: string;
  title: string;
  slug: string;
  category: string;
  price: number;
  currency: string;
  totalChapters: number;
  status: string;
};

type PaymentInfo = {
  id: string;
  status: string;
  amount: number;
  currency: string;
  gateway: string;
  gatewayId: string;
  createdAt: string;
  updatedAt: string;
  chargeAmount: number;
  cardPaid: number;
  walletPaid: number;
};

type EnrollmentRow = {
  id: string;
  enrolledAt: string;
  completedAt: string | null;
  paidAmount: number;
  listPrice: number;
  progress: number;
  progressPct: number;
  progressStatus: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
  user: UserInfo;
  cert: CertInfo;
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
  chargeAmount: number;
  cardPaid: number;
  walletPaid: number;
  user: UserInfo;
  cert: { id: string; title: string; slug: string; category: string; price: number; currency: string } | null;
};

const progressBadge: Record<
  string,
  { variant: "success" | "warning" | "secondary"; icon: typeof CheckCircle2 }
> = {
  COMPLETED: { variant: "success", icon: CheckCircle2 },
  IN_PROGRESS: { variant: "warning", icon: Clock },
  NOT_STARTED: { variant: "secondary", icon: Clock },
};

function ProfilePanel({ user }: { user: UserInfo }) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm">
      <div className="mb-3 flex items-center gap-2 font-medium">
        <UserRound className="h-4 w-4 text-primary" />
        Profile details
      </div>
      <dl className="grid gap-2 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">Role</dt>
          <dd>{user.role}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Email verified</dt>
          <dd>{user.emailVerified ? "Yes" : "No"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Joined</dt>
          <dd>{formatDate(user.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Last active</dt>
          <dd>
            {user.profile?.lastActive ? formatDate(user.profile.lastActive) : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">XP / Level</dt>
          <dd>
            {user.profile ? `${user.profile.xp} XP · L${user.profile.level}` : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Streak</dt>
          <dd>{user.profile?.streak ?? 0} days</dd>
        </div>
      </dl>
      {user.profile?.bio ? (
        <p className="mt-3 text-muted-foreground">{user.profile.bio}</p>
      ) : null}
    </div>
  );
}

export function CertEnrollmentsAdmin() {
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
      fetch(`/api/admin/cert-enrollments?${params}`, { cache: "no-store" })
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
    const completed = enrollments.filter((e) => e.progressStatus === "COMPLETED").length;
    const inProgress = enrollments.filter((e) => e.progressStatus === "IN_PROGRESS").length;
    const notStarted = enrollments.filter((e) => e.progressStatus === "NOT_STARTED").length;
    const avgProgress =
      enrollments.length === 0
        ? 0
        : Math.round(
            enrollments.reduce((sum, e) => sum + e.progressPct, 0) / enrollments.length,
          );
    const revenue = enrollments.reduce((sum, e) => {
      if (e.payment) return sum + Number(e.payment.chargeAmount || e.paidAmount || 0);
      return sum + Number(e.paidAmount || 0);
    }, 0);
    return {
      total: enrollments.length,
      completed,
      inProgress,
      notStarted,
      avgProgress,
      revenue,
    };
  }, [enrollments]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Certificate enrollments</h1>
        <p className="mt-1 text-muted-foreground">
          Track who bought certification courses, payment split (card vs wallet), and learning
          progress.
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
            <p className="text-xs text-muted-foreground">Course completed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-2xl font-bold text-amber-500">{stats.inProgress}</p>
            <p className="text-xs text-muted-foreground">In progress</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-2xl font-bold text-sky-500">{stats.avgProgress}%</p>
            <p className="text-xs text-muted-foreground">Average progress</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-2xl font-bold text-emerald-500">
              {formatCurrency(stats.revenue)}
            </p>
            <p className="text-xs text-muted-foreground">Collected (course price paid)</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search by name, email, or course…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-full sm:w-52">
            <SelectValue placeholder="Progress status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="IN_PROGRESS">In progress</SelectItem>
            <SelectItem value="COMPLETED">Completed</SelectItem>
            <SelectItem value="NOT_STARTED">Not started</SelectItem>
            <SelectItem value="PAID">Paid enrollments</SelectItem>
            <SelectItem value="FREE">Free / $0</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {message ? <p className="text-sm text-destructive">{message}</p> : null}

      <div className="overflow-hidden rounded-xl border border-border">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Student</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Course</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Progress</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Payment</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Enrolled</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Details</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <TableRowsSkeleton rows={6} cols={6} />
              ) : enrollments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                    No certificate enrollments yet.
                  </td>
                </tr>
              ) : (
                enrollments.map((row) => {
                  const cfg = progressBadge[row.progressStatus] ?? progressBadge.NOT_STARTED;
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
                          <p className="font-medium">{row.cert.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {row.cert.category} · {row.cert.totalChapters} chapters
                          </p>
                          <Link
                            href={`/certifications/${row.cert.id}`}
                            className="text-xs text-primary underline-offset-4 hover:underline"
                            target="_blank"
                          >
                            View course
                          </Link>
                        </td>
                        <td className="px-4 py-3 min-w-[160px]">
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <Badge variant={cfg.variant} className="gap-1 text-[10px]">
                              <Icon className="h-3 w-3" />
                              {row.progressStatus.replace("_", " ")}
                            </Badge>
                            <span className="text-xs font-medium">{row.progressPct}%</span>
                          </div>
                          <Progress value={row.progressPct} className="h-1.5" />
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium">
                            {formatCurrency(row.paidAmount, row.cert.currency || "USD")}
                          </p>
                          {row.payment ? (
                            <p className="text-xs text-muted-foreground">
                              Card {formatCurrency(row.payment.cardPaid)} · Wallet{" "}
                              {formatCurrency(row.payment.walletPaid)}
                            </p>
                          ) : (
                            <p className="text-xs text-muted-foreground">
                              of {formatCurrency(row.listPrice, row.cert.currency || "USD")}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {formatDate(row.enrolledAt)}
                          {row.completedAt ? (
                            <p className="mt-1 text-emerald-500">
                              Done {formatDate(row.completedAt)}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                            onClick={() => setOpenId(open ? null : row.id)}
                          >
                            {open ? "Hide" : "Open"}
                          </button>
                        </td>
                      </tr>
                      {open ? (
                        <tr className="border-b border-border bg-muted/20">
                          <td colSpan={6} className="px-4 py-4">
                            <div className="grid gap-4 lg:grid-cols-2">
                              <ProfilePanel user={row.user} />
                              <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm">
                                <p className="mb-3 font-medium">Payment & progress</p>
                                <dl className="grid gap-2 sm:grid-cols-2">
                                  <div>
                                    <dt className="text-xs text-muted-foreground">Course price</dt>
                                    <dd>
                                      {formatCurrency(row.listPrice, row.cert.currency || "USD")}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-xs text-muted-foreground">Paid total</dt>
                                    <dd>
                                      {formatCurrency(
                                        row.payment?.chargeAmount ?? row.paidAmount,
                                        row.cert.currency || "USD",
                                      )}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-xs text-muted-foreground">Card (Stripe)</dt>
                                    <dd className="text-sky-500">
                                      {formatCurrency(row.payment?.cardPaid ?? 0)}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-xs text-muted-foreground">Wallet / gift card</dt>
                                    <dd className="text-violet-500">
                                      {formatCurrency(row.payment?.walletPaid ?? 0)}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-xs text-muted-foreground">Gateway</dt>
                                    <dd>{row.payment?.gateway || "—"}</dd>
                                  </div>
                                  <div>
                                    <dt className="text-xs text-muted-foreground">Progress</dt>
                                    <dd>{row.progressPct}%</dd>
                                  </div>
                                  <div className="sm:col-span-2">
                                    <dt className="text-xs text-muted-foreground">Payment id</dt>
                                    <dd className="break-all font-mono text-xs">
                                      {row.payment?.gatewayId || "No Stripe / wallet-only record"}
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
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Pending / failed checkouts</h2>
          <p className="text-sm text-muted-foreground">
            Stripe sessions started for a certificate but enrollment may not be confirmed yet.
          </p>
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full min-w-[800px] text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">User</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Course</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Amount</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Started</th>
                </tr>
              </thead>
              <tbody>
                {pendingPayments.map((row) => (
                  <tr key={row.id} className="border-b border-border">
                    <td className="px-4 py-3">
                      <p className="font-medium">{row.user.name || "—"}</p>
                      <p className="text-xs text-muted-foreground">{row.user.email}</p>
                    </td>
                    <td className="px-4 py-3">{row.cert?.title || "—"}</td>
                    <td className="px-4 py-3">
                      {formatCurrency(row.chargeAmount || row.amount)}
                      <p className="text-xs text-muted-foreground">
                        Card {formatCurrency(row.cardPaid)} · Wallet{" "}
                        {formatCurrency(row.walletPaid)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={row.status === "FAILED" ? "destructive" : "warning"}
                        className="gap-1 text-[10px]"
                      >
                        {row.status === "FAILED" ? (
                          <XCircle className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {row.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {formatDate(row.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}
