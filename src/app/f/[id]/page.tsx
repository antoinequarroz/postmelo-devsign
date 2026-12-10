import { Editor } from "@/components/editor/editor";
import { requireUser } from "@/server/auth";

export const metadata = { title: "Éditeur" };
export const dynamic = "force-dynamic";

export default async function FilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser(`/f/${id}`);
  return <Editor id={id} />;
}
