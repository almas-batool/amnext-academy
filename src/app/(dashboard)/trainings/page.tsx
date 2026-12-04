import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpen, Clock, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getAuthSession } from "@/lib/auth";
import { listPublishedTrainings, toTrainingView } from "@/lib/trainings";
import { formatCurrency } from "@/lib/utils";

export const metadata = {
  title: "Trainings",
  description: "Browse and enroll in live AMNEXT training programs.",
};

function formatLabel(format: string) {
  if (format === "ONE_TO_ONE") return "One-to-One";
  if (format === "BATCH") return "Batch";
  return "Training";
}

export default async function DashboardTrainingsPage() {
  const session = await getAuthSession();
  if (!session) redirect("/login?callbackUrl=/trainings");

  const trainings = await listPublishedTrainings();

  return (
    <div className="max-w-7xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Trainings</h1>
        <p className="mt-1 text-muted-foreground">
          Browse {trainings.length} live mentorship and cohort programs
        </p>
      </div>

      {!trainings.length ? (
        <div className="py-20 text-center">
          <BookOpen className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
          <p className="text-lg font-medium">No trainings found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Published programs will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {trainings.map((training) => {
            const view = toTrainingView(training);
            return (
              <Link key={training.id} href={`/trainings/${training.slug}`}>
                <Card className="group h-full cursor-pointer overflow-hidden transition-all duration-200 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5">
                  <div className="flex h-44 w-full items-center justify-center bg-gradient-to-br from-violet-500/20 to-indigo-500/20">
                    <BookOpen className="h-10 w-10 text-muted-foreground" />
                  </div>
                  <CardContent className="p-5">
                    <div className="mb-3 flex flex-wrap gap-2">
                      <Badge variant="secondary" className="text-xs">
                        {training.category}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        {formatLabel(training.format)}
                      </Badge>
                    </div>
                    <h3 className="mb-2 line-clamp-2 font-semibold text-foreground transition-colors group-hover:text-primary">
                      {training.title}
                    </h3>
                    <p className="mb-4 line-clamp-2 text-sm text-muted-foreground">
                      {view.quote || training.headline}
                    </p>
                    <div className="mb-4 flex items-center gap-4 text-xs text-muted-foreground">
                      {training.durationMonths ? (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {training.durationMonths} mo
                        </span>
                      ) : null}
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        Live seat
                      </span>
                      <span className="flex items-center gap-1">
                        <BookOpen className="h-3.5 w-3.5" />
                        {view.modules?.length || 0} modules
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xl font-bold">
                        {Number(training.price) === 0 ? (
                          <span className="text-emerald-400">Free</span>
                        ) : (
                          formatCurrency(Number(training.price), training.currency || "USD")
                        )}
                      </span>
                      <span className="text-xs font-medium text-primary group-hover:underline">
                        View training →
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
