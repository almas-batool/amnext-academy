// ─────────────────────────────────────────────────────────────
//  src/app/(dashboard)/community/page.tsx
//  Community forum — list posts, filter, create.
// ─────────────────────────────────────────────────────────────
"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Plus, ThumbsUp, Search, Tag, Loader2, TrendingUp, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { formatRelativeTime } from "@/lib/utils";

const postSchema = z.object({
  title: z.string().min(5),
  body:  z.string().min(10),
  tags:  z.string().optional(),
});
type PostForm = z.infer<typeof postSchema>;

export default function CommunityPage() {
  const { toast }       = useToast();
  const qc              = useQueryClient();
  const [search, setSearch]       = useState("");
  const [sort,   setSort]         = useState<"latest" | "top">("latest");
  const [showNew, setShowNew]     = useState(false);
  const [likingId, setLikingId]   = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["posts", search, sort],
    queryFn:  async () => {
      const p = new URLSearchParams({ search, sort });
      const r = await fetch(`/api/community/posts?${p}`);
      return r.json();
    },
  });
  const posts = data?.items ?? [];

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<PostForm>({
    resolver: zodResolver(postSchema),
  });

  const createPost = async (form: PostForm) => {
    const tags = form.tags ? form.tags.split(",").map((t) => t.trim()).filter(Boolean) : [];
    const res  = await fetch("/api/community/posts", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ title: form.title, body: form.body, tags }),
    });
    const json = await res.json();
    if (!res.ok) { toast({ title: "Error", description: json.error, variant: "destructive" }); return; }
    toast({ title: "Post created!" });
    setShowNew(false);
    reset();
    qc.invalidateQueries({ queryKey: ["posts"] });
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Community</h1>
          <p className="text-muted-foreground mt-1">Ask, discuss, and help others</p>
        </div>
        <Button onClick={() => setShowNew(true)} variant="gradient" className="gap-2">
          <Plus className="w-4 h-4" /> New Post
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-col sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search discussions…" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-2">
          {(["latest", "top"] as const).map((s) => (
            <Button key={s} size="sm" variant={sort === s ? "secondary" : "outline"} onClick={() => setSort(s)} className="gap-1.5">
              {s === "latest" ? <Clock className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />}
              {s === "latest" ? "Latest" : "Top"}
            </Button>
          ))}
        </div>
      </div>

      {/* Posts */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-20">
          <MessageSquare className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No posts yet. Be the first!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map((post: any) => (
            <Card
              key={post.id}
              className="cursor-pointer transition-colors hover:border-primary/40"
            >
              <CardContent className="flex gap-4 py-4">
                <button
                  type="button"
                  disabled={likingId === post.id}
                  className={`flex w-10 shrink-0 flex-col items-center gap-1 text-center hover:text-primary disabled:opacity-60 ${
                    post.viewerVoted ? "text-primary" : "text-muted-foreground"
                  }`}
                  title={post.viewerVoted ? "Unlike" : "Like post"}
                  onClick={async (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (likingId) return;
                    setLikingId(post.id);
                    try {
                      const res = await fetch(`/api/community/posts/${post.id}/vote`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ value: 1 }),
                      });
                      const text = await res.text();
                      let json: any = null;
                      try {
                        json = text ? JSON.parse(text) : null;
                      } catch {
                        json = null;
                      }
                      if (!res.ok) {
                        toast({
                          title: "Error",
                          description: json?.error || "Sign in to like posts",
                          variant: "destructive",
                        });
                        return;
                      }
                      qc.setQueryData(["posts", search, sort], (old: any) => {
                        if (!old?.items) return old;
                        return {
                          ...old,
                          items: old.items.map((item: any) =>
                            item.id === post.id
                              ? {
                                  ...item,
                                  upvotes: json?.data?.upvotes ?? item.upvotes,
                                  viewerVoted: Boolean(json?.data?.voted),
                                }
                              : item,
                          ),
                        };
                      });
                    } catch {
                      toast({
                        title: "Error",
                        description: "Unable to update like. Try again.",
                        variant: "destructive",
                      });
                    } finally {
                      setLikingId(null);
                    }
                  }}
                >
                  {likingId === post.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ThumbsUp
                      className={`h-4 w-4 ${post.viewerVoted ? "fill-current" : ""}`}
                    />
                  )}
                  <span className="text-sm font-medium">{post.upvotes ?? 0}</span>
                </button>
                <Link href={`/community/${post.id}`} className="min-w-0 flex-1">
                  <h3 className="line-clamp-1 font-medium transition-colors hover:text-primary">
                    {post.title}
                  </h3>
                  <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{post.body}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span>{post.user?.name ?? "Anonymous"}</span>
                    <span>{formatRelativeTime(post.createdAt)}</span>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="h-3 w-3" /> {post._count?.replies ?? 0}
                    </span>
                    {(post.tags ?? []).slice(0, 3).map((t: string) => (
                      <Badge key={t} variant="outline" className="text-[10px]">
                        {t}
                      </Badge>
                    ))}
                  </div>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* New Post Dialog */}
      <Dialog open={showNew} onOpenChange={setShowNew}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create a new post</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(createPost)} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Title</label>
              <Input placeholder="What's your question or discussion?" {...register("title")} />
              {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Body</label>
              <Textarea placeholder="Describe in detail…" rows={5} {...register("body")} />
              {errors.body && <p className="text-xs text-destructive">{errors.body.message}</p>}
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-muted-foreground">Tags (comma-separated)</label>
              <Input placeholder="javascript, react, async" {...register("tags")} />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setShowNew(false)}>Cancel</Button>
              <Button type="submit" variant="gradient" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Publish
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

