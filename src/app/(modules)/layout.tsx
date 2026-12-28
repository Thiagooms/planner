import { requireUser } from "@/modules/identity/session";
import { ModuleNav } from "./module-nav";
import { SignOutButton } from "./sign-out-button";

export default async function ModulesLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-6 px-4 py-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <ModuleNav />
        <div className="flex items-center gap-3">
          <span>{user.name}</span>
          <SignOutButton />
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
