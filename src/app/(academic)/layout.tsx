import { RootDocument, rootMetadata } from "@/components/root-document";
import { todayInSaoPaulo } from "@/lib/calendar";
import { requireUser } from "@/modules/identity/session";
import { AcademicShell } from "./academic/_components/academic-shell";
import { loadCourseOptions } from "./academic/_components/load-course-options";

export const metadata = rootMetadata("Acadêmico");

export default async function AcademicLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const today = todayInSaoPaulo();
  const courses = await loadCourseOptions(user.id, today);

  return (
    <RootDocument module="academic">
      <AcademicShell userName={user.name} courses={courses} today={today}>
        {children}
      </AcademicShell>
    </RootDocument>
  );
}
