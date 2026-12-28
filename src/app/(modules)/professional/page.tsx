import type { Metadata } from "next";
import { requireUser } from "@/modules/identity/session";

export const metadata: Metadata = { title: "Profissional" };

export default async function ProfessionalPage() {
  await requireUser();

  return (
    <>
      <h1 className="text-2xl font-semibold">Profissional</h1>
      <p className="mt-2">As telas de monitorias entram na próxima etapa.</p>
    </>
  );
}
