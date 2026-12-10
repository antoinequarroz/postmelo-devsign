import { Suspense } from "react";
import { Files } from "@/components/files";

export const metadata = { title: "Fichiers" };

export default function FilesPage() {
  return (
    <Suspense>
      <Files />
    </Suspense>
  );
}
