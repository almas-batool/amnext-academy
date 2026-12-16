// src/app/(dashboard)/community/[postId]/page.tsx
// Individual post with replies.
"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import {
  ThumbsUp,
  ArrowLeft,
  MessageSquare,
  CheckCircle2,
  Loader2,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { formatRelativeTime, cn } from "@/lib/utils";

export default function PostPage() {
  const { postId } = useParams<{ postId: string }>();
  const router = useRouter();
  const { data: session } = useSession();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [reply, setReply] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; preview: string } | null>(
    null,
  );

  const { data, isLoading } = useQuery({
    queryKey: ["post", postId],
    queryFn: async () => {
      const r = await fetch(`/api/community/posts/${postId}/replies`, {
        cache: "no-store",
      });
      return r.json();
    },
  });
  const post = data?.data;

  const voteMutation = useMutation({
    mutationFn: async () => {
      const r = await fetch(`/api/community/posts/${postId}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value: 1 }),
      });
      const text = await r.text();
      let json: any = null;
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        throw new Error("Unable to like post");
      }
      if (!r.ok) throw new Error(json?.error || "Unable to like post");
      return json.data as { upvotes: number; voted: boolean };
    },
    onSuccess: (result) => {
      qc.setQueryData(["post", postId], (old: any) => {
        if (!old?.data) return old;
        return {
          ...old,
          data: {
            ...old.data,
            upvotes: result.upvotes,
            viewerVoted: result.voted,
          },
        };
      });
      qc.invalidateQueries({ queryKey: ["posts"] });
    },
    onError: (e: Error) =>
      toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  async function submitReply() {
    if (!reply.trim()) return;
    setSubmitting(true);
    const res = await fetch(`/api/community/posts/${postId}/replies`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: reply }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: "Error", description: json.error, variant: "destructive" });
    } else {
      setReply("");
      qc.invalidateQueries({ queryKey: ["post", postId] });
      qc.invalidateQueries({ queryKey: ["posts"] });
    }
    setSubmitting(false);
  }

  async function confirmDeleteReply() {
    if (!deleteTarget) return;
    const replyId = deleteTarget.id;
    setDeletingId(replyId);
    try {
      const res = await fetch(`/api/community/replies/${replyId}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to delete");
      toast({ title: "Comment deleted" });
      setDeleteTarget(null);
      qc.invalidateQueries({ queryKey: ["post", postId] });
      qc.invalidateQueries({ queryKey: ["posts"] });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Unable to delete",
        variant: "destructive",
      });
    } finally {
      setDeletingId(null);
    }
  }

  if (isLoading)
    return (
      <div className="max-w-3xl space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );

  if (!post)
    return <div className="py-20 text-center text-muted-foreground">Post not found</div>;

  const liked = Boolean(post.viewerVoted);

  return (
    <div className="max-w-3xl space-y-6">
      <Button variant="ghost" size="sm" onClick={() => router.back()} className="gap-1.5">
        <ArrowLeft className="h-4 w-4" /> Back
      </Button>

      <div className="space-y-4 rounded-xl border border-border p-6">
        <div className="flex gap-3">
          <Avatar className="h-10 w-10 shrink-0">
            <AvatarFallback>{(post.user?.name ?? "U")[0]}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="mb-1 flex items-center gap-2">
              <span className="text-sm font-medium">{post.user?.name ?? "Anonymous"}</span>
              {post.user?.role !== "STUDENT" && (
                <Badge variant="secondary" className="text-[10px]">
                  {post.user?.role}
                </Badge>
              )}
              <span className="text-xs text-muted-foreground">
                {formatRelativeTime(post.createdAt)}
              </span>
            </div>
            <h1 className="mb-3 text-xl font-bold">{post.title}</h1>
            <p className="whitespace-pre-wrap leading-relaxed text-muted-foreground">
              {post.body}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(post.tags ?? []).map((t: string) => (
                <Badge key={t} variant="outline" className="text-[10px]">
                  {t}
                </Badge>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 border-t border-border pt-3 text-sm text-muted-foreground">
          <Button
            type="button"
            size="sm"
            variant={liked ? "secondary" : "outline"}
            className={cn("gap-1.5", liked && "text-primary")}
            disabled={voteMutation.isPending || !session}
            onClick={() => {
              if (!session) {
                toast({ title: "Sign in to like posts" });
                return;
              }
              voteMutation.mutate();
            }}
          >
            {voteMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ThumbsUp className={cn("h-4 w-4", liked && "fill-current")} />
            )}
            {post.upvotes} {liked ? "Liked" : "Like"}
          </Button>
          <span className="flex items-center gap-1">
            <MessageSquare className="h-4 w-4" /> {post.replies?.length ?? 0} replies
          </span>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">{post.replies?.length ?? 0} Replies</h2>
        {(post.replies ?? []).map((r: any) => {
          const canDelete =
            session?.user?.id &&
            (session.user.id === r.user?.id ||
              session.user.id === r.userId ||
              session.user.role === "ADMIN");
          return (
            <div
              key={r.id}
              className={`flex gap-3 rounded-xl border p-5 ${
                r.accepted ? "border-emerald-500/40 bg-emerald-500/5" : "border-border"
              }`}
            >
              <Avatar className="h-8 w-8 shrink-0">
                <AvatarFallback className="text-xs">
                  {(r.user?.name ?? "U")[0]}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="mb-2 flex items-center gap-2">
                  <span className="text-sm font-medium">{r.user?.name ?? "Anonymous"}</span>
                  {r.accepted && (
                    <span className="flex items-center gap-1 text-xs text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Accepted answer
                    </span>
                  )}
                  <span className="ml-auto text-xs text-muted-foreground">
                    {formatRelativeTime(r.createdAt)}
                  </span>
                </div>
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">{r.body}</p>
                {canDelete ? (
                  <div className="mt-3">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 gap-1 px-2 text-xs text-destructive hover:text-destructive"
                      onClick={() =>
                        setDeleteTarget({
                          id: r.id,
                          preview: String(r.body || "").slice(0, 120),
                        })
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete comment
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <div className="space-y-3">
        <h3 className="font-medium">Your reply</h3>
        <Textarea
          placeholder="Share your thoughts or answer…"
          rows={4}
          value={reply}
          onChange={(e) => setReply(e.target.value)}
        />
        <Button
          onClick={submitReply}
          variant="gradient"
          disabled={submitting || !reply.trim() || !session}
        >
          {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Post reply
        </Button>
      </div>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deletingId) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this comment?</AlertDialogTitle>
            <AlertDialogDescription>
              This cannot be undone.
              {deleteTarget?.preview ? (
                <>
                  {" "}
                  Preview: “{deleteTarget.preview}
                  {deleteTarget.preview.length >= 120 ? "…" : ""}”
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!deletingId}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={!!deletingId}
              onClick={(e) => {
                e.preventDefault();
                confirmDeleteReply();
              }}
            >
              {deletingId ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Deleting…
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
