import { AppShell } from "@/components/app-shell";
import { RootDocument, rootMetadata } from "@/components/root-document";
import { requireUser } from "@/modules/identity/session";

export const metadata = rootMetadata("Acadêmico");

export default async function AcademicLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <RootDocument module="academic">
      <AppShell userName={user.name} screens={[{ href: "/academic", label: "Hoje", icon: "today" }]}>
        {children}
      </AppShell>
    </RootDocument>
  );
}
