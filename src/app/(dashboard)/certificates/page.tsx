// src/app/(dashboard)/certificates/page.tsx
import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Award, Download, ExternalLink, Share2 } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { BrandLogo } from "@/components/brand/brand-logo";
import { CertificateListShareButton } from "@/components/certificates/certificate-list-share-button";

export const metadata = { title: "My Certificates" };

export default async function CertificatesPage() {
  const session = await getAuthSession();
  if (!session) redirect("/login");

  const certificates = await prisma.certificate.findMany({
    where: { userId: session.user.id },
    include: { cert: { select: { title: true, category: true, difficulty: true } } },
    orderBy: { issuedAt: "desc" },
  });

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">My Certificates</h1>
        <p className="mt-1 text-muted-foreground">{certificates.length} earned</p>
      </div>

      {certificates.length === 0 ? (
        <div className="py-24 text-center">
          <Award className="mx-auto mb-4 h-16 w-16 text-muted-foreground opacity-40" />
          <h2 className="mb-2 text-xl font-semibold">No certificates yet</h2>
          <p className="mb-6 text-muted-foreground">
            Complete a certification exam to earn your first certificate
          </p>
          <Button asChild variant="gradient">
            <Link href="/certifications">Browse Certifications</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {certificates.map((c) => (
            <Card key={c.id} className="overflow-hidden">
              <div className="bg-gradient-to-br from-violet-900 via-indigo-900 to-blue-900 p-8 text-center">
                <BrandLogo size={64} className="mx-auto mb-4" />
                <p className="mb-1 text-xs uppercase tracking-widest text-white/60">
                  Certificate of Completion
                </p>
                <p className="text-lg font-bold text-white">{c.cert.title}</p>
                {c.score != null && (
                  <p className="mt-1 text-sm text-amber-400">Score: {c.score.toFixed(1)}%</p>
                )}
              </div>

              <CardContent className="space-y-3 pt-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Certificate ID</span>
                  <span className="font-mono text-xs font-medium">{c.certificateId}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Issued</span>
                  <span className="font-medium">{formatDate(c.issuedAt)}</span>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button asChild variant="outline" size="sm" className="flex-1 gap-1.5">
                    <Link href={`/certificates/${c.certificateId}`}>
                      <Share2 className="h-3.5 w-3.5" /> View & share
                    </Link>
                  </Button>
                  <CertificateListShareButton
                    certificateId={c.certificateId}
                    title={c.cert.title}
                  />
                  <Button asChild variant="outline" size="sm" className="flex-1 gap-1.5">
                    <a href={c.pdfUrl} target="_blank" rel="noopener noreferrer">
                      <Download className="h-3.5 w-3.5" /> SVG
                    </a>
                  </Button>
                  <Button asChild variant="outline" size="sm" className="flex-1 gap-1.5">
                    <Link href={`/verify/${c.certificateId}`}>
                      <ExternalLink className="h-3.5 w-3.5" /> Verify
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
