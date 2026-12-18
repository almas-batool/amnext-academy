import { redirect } from "next/navigation";

interface Props {
  params: { certId: string };
}

/** Assessments are managed in the course editor. */
export default function AssessmentsPage({ params }: Props) {
  redirect(`/instructor/${params.certId}/edit`);
}
