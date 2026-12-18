// Public shareable certificate view
import { notFound } from "next/navigation";
import Link from "next/link";
import { BrandLogo } from "@/components/brand/brand-logo";
import { CertificateShareActions } from "@/components/certificates/certificate-share-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import { prisma } from "@/lib/prisma";
import { ExternalLink } from "lucide-react";

interface Props {
  params: { certificateId: string };
}

export async function generateMetadata({ params }: Props) {
  const cert = await prisma.certificate.findUnique({
    where: { certificateId: params.certificateId },
    include: {
      user: { select: { name: true } },
      cert: { select: { title: true } },
    },
  });
  if (!cert) return { title: "Certificate" };
  return {
    title: `${cert.user.name ?? "Learner"} — ${cert.cert.title}`,
    description: `AMNEXT Academy certificate of completion for ${cert.cert.title}`,
    openGraph: {
      title: `${cert.user.name ?? "Learner"} earned ${cert.cert.title}`,
      description: "Verified AMNEXT Academy certificate",
      images: cert.pdfUrl ? [{ url: cert.pdfUrl }] : undefined,
    },
  };
}

export default async function CertificateSharePage({ params }: Props) {
  const certificate = await prisma.certificate.findUnique({
    where: { certificateId: params.certificateId },
    include: {
      user: { select: { name: true, email: true } },
      cert: { select: { title: true, category: true, difficulty: true } },
    },
  });

  if (!certificate) notFound();

  const studentName = certificate.user.name ?? certificate.user.email ?? "Learner";
  const issued = formatDate(certificate.issuedAt);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-indigo-950/40 to-background px-4 py-10 print:bg-white print:px-0 print:py-0">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href="/" className="flex items-center gap-3">
            <BrandLogo size={40} />
            <div>
              <p className="text-sm font-semibold">AMNEXT ACADEMY</p>
              <p className="text-[10px] tracking-wide text-muted-foreground">
                BY AMERICAN NEXUS T.
              </p>
            </div>
          </Link>
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href={`/verify/${certificate.certificateId}`}>
              <ExternalLink className="h-3.5 w-3.5" /> Verify authenticity
            </Link>
          </Button>
        </div>

        {/* Visual certificate */}
        <div className="overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-br from-violet-950 via-indigo-950 to-slate-950 p-6 text-center shadow-2xl sm:p-10 print:border print:shadow-none">
          <BrandLogo size={56} className="mx-auto mb-4" />
          <p className="mb-1 text-[10px] uppercase tracking-[0.35em] text-indigo-300">
            AMNEXT Academy · Certificate of Completion
          </p>
          <h1 className="mb-6 font-serif text-2xl font-bold text-amber-300 sm:text-4xl">
            Certificate of Completion
          </h1>
          <p className="text-sm uppercase tracking-[0.2em] text-indigo-200/80">
            This is to certify that
          </p>
          <p className="mt-3 font-serif text-3xl font-bold text-white sm:text-5xl">
            {studentName}
          </p>
          <div className="mx-auto my-4 h-px w-2/3 max-w-md bg-gradient-to-r from-transparent via-violet-400 to-transparent" />
          <p className="text-sm text-slate-300">has successfully completed</p>
          <p className="mt-2 font-serif text-xl font-semibold text-amber-300 sm:text-2xl">
            {certificate.cert.title}
          </p>
          {certificate.score != null ? (
            <p className="mt-3 text-sm text-emerald-300">
              Final score: {certificate.score.toFixed(1)}%
            </p>
          ) : null}

          <div className="mt-8 grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Issued</p>
              <p className="font-medium text-slate-100">{issued}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">
                Certificate ID
              </p>
              <p className="font-mono text-xs font-medium text-indigo-200">
                {certificate.certificateId}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Level</p>
              <div className="mt-1 flex justify-center gap-2">
                <Badge variant="secondary">{certificate.cert.difficulty}</Badge>
                <Badge variant="outline">{certificate.cert.category}</Badge>
              </div>
            </div>
          </div>

          {/* Embedded SVG preview when available */}
          {certificate.pdfUrl ? (
            <div className="mt-8 overflow-hidden rounded-lg border border-white/10 bg-black/20 print:hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={certificate.pdfUrl}
                alt={`Certificate for ${studentName}`}
                className="mx-auto max-h-[420px] w-full object-contain"
              />
            </div>
          ) : null}
        </div>

        <div className="rounded-xl border border-border bg-card p-4 print:hidden">
          <p className="mb-3 text-sm font-medium">Share this certificate</p>
          <CertificateShareActions
            certificateId={certificate.certificateId}
            title={certificate.cert.title}
            studentName={studentName}
            pdfUrl={certificate.pdfUrl}
          />
          <p className="mt-3 text-xs text-muted-foreground">
            Download is an SVG certificate image. Use Print / Save PDF for a printable PDF from
            your browser.
          </p>
        </div>
      </div>
    </div>
  );
}
