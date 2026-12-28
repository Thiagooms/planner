import { RootDocument, rootMetadata } from "@/components/root-document";
import { requireUser } from "@/modules/identity/session";
import { ProfessionalShell } from "./professional/_components/professional-shell";

export const metadata = rootMetadata("Profissional");

export default async function ProfessionalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <RootDocument module="professional">
      <ProfessionalShell userName={user.name}>{children}</ProfessionalShell>
    </RootDocument>
  );
}
