import { redirect } from "next/navigation";

interface Props {
  params: { certId: string };
}

/** Chapters are managed in the course editor. */
export default function ChaptersPage({ params }: Props) {
  redirect(`/instructor/${params.certId}/edit`);
}
