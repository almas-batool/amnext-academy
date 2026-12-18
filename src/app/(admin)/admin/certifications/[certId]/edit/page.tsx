import { redirect } from "next/navigation";

interface Props {
  params: { certId: string };
}

/** Admin edit uses the existing instructor course editor. */
export default function EditCertificationPage({ params }: Props) {
  redirect(`/instructor/${params.certId}/edit`);
}
