import { redirect } from "next/navigation";

interface Props {
  params: { certId: string };
}

/** Enrollment analytics live on the certificate enrollments admin view. */
export default function AnalyticsPage({ params }: Props) {
  redirect(`/admin/cert-enrollments?certId=${encodeURIComponent(params.certId)}`);
}
