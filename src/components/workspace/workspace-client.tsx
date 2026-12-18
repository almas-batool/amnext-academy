// ─────────────────────────────────────────────────────────────
//  src/components/workspace/workspace-client.tsx
//  Desktop: three-panel workspace. Mobile: single-panel tabs.
// ─────────────────────────────────────────────────────────────
"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  BookOpen,
  Code2,
  Bot,
  ChevronLeft,
  ChevronRight,
  FileText,
  ClipboardList,
  List,
  CheckCircle2,
} from "lucide-react";
import { PDFPanel } from "./pdf-panel";
import { CodePanel } from "./code-panel-old";
import { AIChatPanel } from "./ai-chat-panel";
import { NotesPanel } from "./notes-panel";
import { ListenToNotes } from "./listen-to-notes";
import {
  AssessmentsPanel,
  type WorkspaceAssessment,
} from "./assessments-panel";
import type { Chapter, Certification, CodingProblem } from "@prisma/client";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface Props {
  cert: Certification & { chapters: Chapter[] };
  chapters: Chapter[];
  activeChapter: Chapter | null;
  firstProblem: CodingProblem | null;
  assessments: WorkspaceAssessment[];
  userId: string;
}

type MobileTab = "notes" | "pdf" | "assess" | "code" | "ai";

export function WorkspaceClient({
  cert,
  chapters,
  activeChapter,
  firstProblem,
  assessments,
}: Props) {
  const router = useRouter();
  const [chapter, setChapter] = useState<Chapter | null>(activeChapter);
  const [rightTab, setRightTab] = useState<"code" | "ai">("code");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileChaptersOpen, setMobileChaptersOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>("notes");
  const [readChapterIds, setReadChapterIds] = useState<Set<string>>(new Set());

  const chapterIndex = chapter
    ? chapters.findIndex((c) => c.id === chapter.id)
    : 0;

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/certifications/${cert.id}/progress`, { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (cancelled) return;
        const ids = Array.isArray(json.data?.chapterIds)
          ? (json.data.chapterIds as string[])
          : [];
        setReadChapterIds(new Set(ids));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [cert.id]);

  const navigate = useCallback(
    (ch: Chapter) => {
      setChapter(ch);
      setMobileChaptersOpen(false);
      router.push(`/certifications/${cert.id}/learn?chapter=${ch.id}`, {
        scroll: false,
      });
      setReadChapterIds((prev) => new Set(prev).add(ch.id));
      fetch("/api/gamification/xp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: "chapter_read",
          meta: { chapterId: ch.id, certId: cert.id },
        }),
      }).catch(() => undefined);
    },
    [cert.id, router],
  );

  const chapterList = (
    <div className="flex h-full flex-col">
      <div className="border-b border-border p-3">
        <p className="truncate text-sm font-semibold">{cert.title}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {chapters.length} chapters
          {readChapterIds.size > 0
            ? ` · ${readChapterIds.size} read`
            : ""}
        </p>
      </div>
      <ScrollArea className="flex-1">
        <div className="space-y-1 p-2">
          {chapters.map((ch, i) => {
            const read = readChapterIds.has(ch.id);
            const active = chapter?.id === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => navigate(ch)}
                className={cn(
                  "flex w-full items-start gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-xs text-muted-foreground">
                  {read ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    i + 1
                  )}
                </span>
                <span className="leading-tight">{ch.title}</span>
              </button>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );

  const chapterHeader = (
    <div className="flex shrink-0 items-center justify-between border-b border-border px-3 py-2 sm:px-4">
      <div className="flex min-w-0 items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0 md:hidden"
          aria-label="Open chapters"
          onClick={() => setMobileChaptersOpen(true)}
        >
          <List className="h-4 w-4" />
        </Button>
        <FileText className="hidden h-4 w-4 shrink-0 text-muted-foreground sm:block" />
        <span className="truncate text-sm font-medium">
          {chapter?.title ?? "Select a chapter"}
        </span>
      </div>
      <div className="flex items-center gap-1 sm:gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => chapterIndex > 0 && navigate(chapters[chapterIndex - 1])}
          disabled={chapterIndex <= 0}
          className="h-7 w-7"
          aria-label="Previous chapter"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </Button>
        <span className="text-xs text-muted-foreground tabular-nums">
          {chapters.length ? chapterIndex + 1 : 0}/{chapters.length}
        </span>
        <Button
          variant="ghost"
          size="icon"
          onClick={() =>
            chapterIndex < chapters.length - 1 &&
            navigate(chapters[chapterIndex + 1])
          }
          disabled={chapterIndex >= chapters.length - 1}
          className="h-7 w-7"
          aria-label="Next chapter"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );

  const notesPane = (
    <div className="flex h-full min-h-0 flex-col">
      <ListenToNotes content={chapter?.content ?? null} />
      <div className="min-h-0 flex-1">
        <NotesPanel chapter={chapter} />
      </div>
    </div>
  );

  return (
    <div className="-m-4 flex h-[calc(100vh-4rem)] overflow-hidden sm:-m-6">
      {/* Desktop chapter sidebar */}
      <div
        className={cn(
          "hidden shrink-0 flex-col border-r border-border bg-card transition-all duration-200 md:flex",
          sidebarOpen ? "w-60" : "w-0 overflow-hidden",
        )}
      >
        {chapterList}
      </div>

      {/* Mobile chapters drawer */}
      <Sheet open={mobileChaptersOpen} onOpenChange={setMobileChaptersOpen}>
        <SheetContent side="left" className="flex w-[min(100vw,18rem)] flex-col p-0 md:hidden">
          <SheetHeader className="sr-only">
            <SheetTitle>Chapters</SheetTitle>
          </SheetHeader>
          {chapterList}
        </SheetContent>
      </Sheet>

      <div className="relative flex min-w-0 flex-1 overflow-hidden">
        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="absolute top-1/2 z-10 hidden h-10 w-5 -translate-y-1/2 items-center justify-center rounded-r bg-border hover:bg-accent md:flex"
          style={{ left: sidebarOpen ? 240 : 0 }}
          aria-label={sidebarOpen ? "Collapse chapters" : "Expand chapters"}
        >
          {sidebarOpen ? (
            <ChevronLeft className="h-3 w-3" />
          ) : (
            <ChevronRight className="h-3 w-3" />
          )}
        </button>

        {/* ── Mobile: single panel tabs ─────────────────────── */}
        <div className="flex min-w-0 flex-1 flex-col md:hidden">
          {chapterHeader}
          <Tabs
            value={mobileTab}
            onValueChange={(v) => setMobileTab(v as MobileTab)}
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
          >
            <TabsList className="h-auto w-full shrink-0 justify-start gap-0 overflow-x-auto rounded-none border-b border-border bg-transparent px-1">
              <TabsTrigger value="notes" className="gap-1 px-2.5 text-xs">
                <BookOpen className="h-3.5 w-3.5" /> Notes
              </TabsTrigger>
              <TabsTrigger value="pdf" className="gap-1 px-2.5 text-xs">
                <FileText className="h-3.5 w-3.5" /> PDF
              </TabsTrigger>
              <TabsTrigger value="assess" className="gap-1 px-2.5 text-xs">
                <ClipboardList className="h-3.5 w-3.5" /> Quiz
                {assessments.length > 0 ? (
                  <Badge variant="secondary" className="ml-0.5 h-4 px-1 text-[9px]">
                    {assessments.length}
                  </Badge>
                ) : null}
              </TabsTrigger>
              <TabsTrigger value="code" className="gap-1 px-2.5 text-xs">
                <Code2 className="h-3.5 w-3.5" /> Code
              </TabsTrigger>
              <TabsTrigger value="ai" className="gap-1 px-2.5 text-xs">
                <Bot className="h-3.5 w-3.5" /> AI
              </TabsTrigger>
            </TabsList>
            <TabsContent value="notes" className="m-0 min-h-0 flex-1 overflow-hidden">
              {notesPane}
            </TabsContent>
            <TabsContent value="pdf" className="m-0 min-h-0 flex-1 overflow-hidden">
              <PDFPanel pdfUrl={chapter?.pdfUrl ?? null} />
            </TabsContent>
            <TabsContent value="assess" className="m-0 min-h-0 flex-1 overflow-hidden">
              <AssessmentsPanel certId={cert.id} assessments={assessments} />
            </TabsContent>
            <TabsContent value="code" className="m-0 min-h-0 flex-1 overflow-hidden">
              <CodePanel problem={firstProblem} certId={cert.id} />
            </TabsContent>
            <TabsContent value="ai" className="m-0 min-h-0 flex-1 overflow-hidden">
              <AIChatPanel
                certId={cert.id}
                chapterId={chapter?.id}
                chapterTitle={chapter?.title}
              />
            </TabsContent>
          </Tabs>
        </div>

        {/* ── Desktop: two columns ──────────────────────────── */}
        <div className="hidden min-w-0 flex-1 overflow-hidden md:flex">
          <div className="flex min-w-0 flex-1 flex-col border-r border-border">
            {chapterHeader}
            <Tabs defaultValue="notes" className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <TabsList className="h-10 w-full shrink-0 justify-start rounded-none border-b border-border bg-transparent px-4">
                <TabsTrigger value="notes" className="gap-1.5 text-xs">
                  <BookOpen className="h-3.5 w-3.5" /> Notes
                </TabsTrigger>
                <TabsTrigger value="pdf" className="gap-1.5 text-xs">
                  <FileText className="h-3.5 w-3.5" /> PDF
                </TabsTrigger>
                <TabsTrigger value="assess" className="gap-1.5 text-xs">
                  <ClipboardList className="h-3.5 w-3.5" /> Assessments
                  {assessments.length > 0 ? (
                    <Badge variant="secondary" className="ml-0.5 h-4 px-1 text-[9px]">
                      {assessments.length}
                    </Badge>
                  ) : null}
                </TabsTrigger>
              </TabsList>
              <TabsContent value="notes" className="m-0 min-h-0 flex-1 overflow-hidden">
                {notesPane}
              </TabsContent>
              <TabsContent value="pdf" className="m-0 min-h-0 flex-1 overflow-hidden">
                <PDFPanel pdfUrl={chapter?.pdfUrl ?? null} />
              </TabsContent>
              <TabsContent value="assess" className="m-0 min-h-0 flex-1 overflow-hidden">
                <AssessmentsPanel certId={cert.id} assessments={assessments} />
              </TabsContent>
            </Tabs>
          </div>

          <div className="flex w-[45%] min-w-0 shrink-0 flex-col">
            <div className="flex shrink-0 gap-2 border-b border-border px-4 py-2">
              <Button
                size="sm"
                variant={rightTab === "code" ? "secondary" : "ghost"}
                className="h-7 gap-1.5 text-xs"
                onClick={() => setRightTab("code")}
              >
                <Code2 className="h-3.5 w-3.5" /> Code Editor
              </Button>
              <Button
                size="sm"
                variant={rightTab === "ai" ? "secondary" : "ghost"}
                className="h-7 gap-1.5 text-xs"
                onClick={() => setRightTab("ai")}
              >
                <Bot className="h-3.5 w-3.5" /> AI Tutor
              </Button>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">
              {rightTab === "code" ? (
                <CodePanel problem={firstProblem} certId={cert.id} />
              ) : (
                <AIChatPanel
                  certId={cert.id}
                  chapterId={chapter?.id}
                  chapterTitle={chapter?.title}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
