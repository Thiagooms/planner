import { RootDocument, rootMetadata } from "@/components/root-document";
import { requireUser } from "@/modules/identity/session";
import { AcademicShell } from "./academic/_components/academic-shell";

export const metadata = rootMetadata("Acadêmico");

export default async function AcademicLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <RootDocument module="academic">
      <AcademicShell userName={user.name}>{children}</AcademicShell>
    </RootDocument>
  );
}
