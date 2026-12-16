import { PageSkeleton } from "@/components/ui/page-skeletons";

export default function CoursesLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <PageSkeleton />
    </div>
  );
}
