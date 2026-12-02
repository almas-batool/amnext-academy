import type { TrainingSkillGroup } from "@/config/training-programs";

export function TrainingSkills({ skills }: { skills: TrainingSkillGroup[] }) {
  if (!skills.length) return null;

  return (
    <section className="space-y-3">
      <h3 className="text-lg font-semibold sm:text-xl">Skills you&apos;ll learn</h3>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {skills.map((group) => (
          <div
            key={group.title}
            className="rounded-xl border border-border/80 bg-card/60 px-3.5 py-3"
          >
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-foreground/80">
              {group.title}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {group.items.map((skill) => (
                <span
                  key={skill}
                  className="rounded-md border border-border bg-background/70 px-2 py-0.5 text-[11px] leading-relaxed text-muted-foreground"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
