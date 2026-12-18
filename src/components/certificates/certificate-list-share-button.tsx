"use client";

import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export function CertificateListShareButton({
  certificateId,
  title,
}: {
  certificateId: string;
  title: string;
}) {
  const { toast } = useToast();

  async function share() {
    const url = `${window.location.origin}/certificates/${certificateId}`;
    const text = `I earned ${title} on AMNEXT Academy`;
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copied", description: "Certificate share link copied." });
    } catch {
      /* cancelled */
    }
  }

  return (
    <Button type="button" variant="secondary" size="sm" className="gap-1.5" onClick={share}>
      <Share2 className="h-3.5 w-3.5" /> Share
    </Button>
  );
}
