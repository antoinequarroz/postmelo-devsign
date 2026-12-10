import { Editor } from "@/components/editor/editor";

export const metadata = { title: "Éditeur" };

export default async function FilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Editor id={id} />;
}
