/** Parse a custom training charge (`actual`) into a positive USD amount. */
export function parseTrainingChargeAmount(raw: unknown): number | null {
  if (raw == null || raw === "") return null;
  const value = typeof raw === "number" ? raw : Number(String(raw).trim());
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value * 100) / 100;
}

export function roundUsd(value: number): number {
  return Math.round(value * 100) / 100;
}

export function trainingBalance(listPrice: number, paidAmount: number) {
  const list = roundUsd(Math.max(0, listPrice));
  const paid = roundUsd(Math.max(0, paidAmount));
  const remaining = roundUsd(Math.max(0, list - paid));
  const status =
    list === 0
      ? ("FREE" as const)
      : remaining <= 0
        ? ("PAID" as const)
        : paid > 0
          ? ("PARTIAL" as const)
          : ("UNPAID" as const);
  return { listPrice: list, paidAmount: paid, remaining, status };
}

export function buildCoursePaymentPath(slug: string, actual: number) {
  const params = new URLSearchParams({
    course: slug,
    actual: String(roundUsd(actual)),
  });
  return `/course-payment/?${params.toString()}`;
}
