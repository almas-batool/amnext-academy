import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function PageHeaderSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-72 max-w-full" />
    </div>
  );
}

/** Default dashboard content placeholder while a page loads. */
export function PageSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("mx-auto max-w-5xl space-y-6", className)}>
      <PageHeaderSkeleton />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-36 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export function DetailPageSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("mx-auto max-w-4xl space-y-6", className)}>
      <PageHeaderSkeleton />
      <Skeleton className="h-48 w-full rounded-xl" />
      <div className="space-y-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}

export function WalletPageSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="space-y-3">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-12 w-40" />
        <Skeleton className="h-4 w-full max-w-md" />
      </div>
      <Skeleton className="h-28 w-full rounded-xl" />
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export function ProfilePageSkeleton() {
  return (
    <div className="max-w-4xl space-y-6">
      <Skeleton className="h-9 w-40" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4">
          <Skeleton className="h-56 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
        <div className="space-y-4 lg:col-span-2">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function ExamPageSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 py-6">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-8 w-24" />
      </div>
      <Skeleton className="h-2 w-full rounded-full" />
      <Skeleton className="h-64 w-full rounded-xl" />
      <div className="flex justify-between">
        <Skeleton className="h-10 w-28" />
        <Skeleton className="h-10 w-28" />
      </div>
    </div>
  );
}

export function AuthCardSkeleton({ dark }: { dark?: boolean }) {
  return (
    <div
      className={cn(
        "flex min-h-screen items-center justify-center p-4",
        dark ? "bg-[#0b1220]" : "bg-background",
      )}
    >
      <div className="w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-8">
        <Skeleton className="mx-auto h-8 w-40" />
        <Skeleton className="mx-auto h-4 w-56" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    </div>
  );
}

export function TableRowsSkeleton({
  rows = 6,
  cols = 5,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r}>
          {Array.from({ length: cols }).map((_, c) => (
            <td key={c} className="px-4 py-3">
              <Skeleton className="h-4 w-full" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function ListSkeleton({
  count = 5,
  rowClassName = "h-16 w-full rounded-lg",
}: {
  count?: number;
  rowClassName?: string;
}) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className={rowClassName} />
      ))}
    </div>
  );
}

export function EditorSkeleton() {
  return (
    <div className="flex h-full flex-col gap-3 bg-[#1e1e1e] p-4">
      <div className="flex gap-2">
        <Skeleton className="h-3 w-16 bg-white/10" />
        <Skeleton className="h-3 w-24 bg-white/10" />
      </div>
      <Skeleton className="h-3 w-3/4 bg-white/10" />
      <Skeleton className="h-3 w-1/2 bg-white/10" />
      <Skeleton className="h-3 w-5/6 bg-white/10" />
      <Skeleton className="h-3 w-2/3 bg-white/10" />
      <Skeleton className="mt-4 h-3 w-1/3 bg-white/10" />
      <Skeleton className="h-3 w-2/5 bg-white/10" />
    </div>
  );
}

export function PaymentStatusSkeleton() {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center gap-4 p-6">
      <Skeleton className="h-12 w-12 rounded-full" />
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-4 w-full max-w-sm" />
      <Skeleton className="h-4 w-2/3" />
      <div className="mt-2 flex w-full gap-3">
        <Skeleton className="h-10 flex-1" />
        <Skeleton className="h-10 flex-1" />
      </div>
    </div>
  );
}
