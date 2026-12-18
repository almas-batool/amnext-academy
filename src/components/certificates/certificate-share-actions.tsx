"use client";

import { useState } from "react";
import { Check, Copy, Linkedin, Share2, Twitter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

type Props = {
  certificateId: string;
  title: string;
  studentName: string;
  pdfUrl: string;
};

export function CertificateShareActions({
  certificateId,
  title,
  studentName,
  pdfUrl,
}: Props) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/certificates/${certificateId}`
      : `/certificates/${certificateId}`;
  const verifyUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/verify/${certificateId}`
      : `/verify/${certificateId}`;
  const text = `I earned the ${title} certificate from AMNEXT Academy — verify: ${verifyUrl}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast({ title: "Link copied", description: "Share URL copied to clipboard." });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Copy failed", variant: "destructive" });
    }
  }

  async function nativeShare() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${studentName} — ${title}`,
          text,
          url: shareUrl,
        });
        return;
      } catch {
        /* user cancelled */
      }
    }
    await copyLink();
  }

  const linkedIn = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;
  const twitter = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;

  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="gradient" size="sm" className="gap-1.5" onClick={nativeShare}>
        <Share2 className="h-3.5 w-3.5" /> Share
      </Button>
      <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={copyLink}>
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        {copied ? "Copied" : "Copy link"}
      </Button>
      <Button asChild variant="outline" size="sm" className="gap-1.5">
        <a href={linkedIn} target="_blank" rel="noopener noreferrer">
          <Linkedin className="h-3.5 w-3.5" /> LinkedIn
        </a>
      </Button>
      <Button asChild variant="outline" size="sm" className="gap-1.5">
        <a href={twitter} target="_blank" rel="noopener noreferrer">
          <Twitter className="h-3.5 w-3.5" /> X
        </a>
      </Button>
      <Button asChild variant="secondary" size="sm" className="gap-1.5">
        <a href={pdfUrl} target="_blank" rel="noopener noreferrer" download>
          Download SVG
        </a>
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => window.print()}
        className="gap-1.5"
      >
        Print / Save PDF
      </Button>
    </div>
  );
}
