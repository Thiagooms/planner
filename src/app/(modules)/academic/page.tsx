import type { Metadata } from "next";
import { requireUser } from "@/modules/identity/session";

export const metadata: Metadata = { title: "Acadêmico" };

export default async function AcademicPage() {
  await requireUser();

  return (
    <>
      <h1 className="text-2xl font-semibold">Acadêmico</h1>
      <p className="mt-2">Este módulo ainda não está disponível.</p>
    </>
  );
}
