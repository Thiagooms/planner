import type { Metadata } from "next";
import { ViewTitle } from "@/components/view-title";
import { db } from "@/db";
import { requireUser } from "@/modules/identity/session";
import { getAvailability } from "@/modules/professional/availability";
import { AvailabilityForm } from "../_components/availability-form";

export const metadata: Metadata = { title: "Ajustes" };

export default async function SettingsPage() {
  const user = await requireUser();
  const windows = await getAvailability(db, user.id);

  return (
    <div className="view">
      <header className="view-header">
        <ViewTitle>Ajustes</ViewTitle>
      </header>
      <section className="panel" aria-labelledby="availability-title">
        <div className="panel-header">
          <h2 className="display panel-title" id="availability-title">
            Janela de atendimento
          </h2>
          <p className="panel-note">
            Os dias e horários que aparecem livres na Semana. Monitorias já marcadas continuam na agenda, mesmo fora da
            janela.
          </p>
        </div>
        <AvailabilityForm windows={windows} />
      </section>
    </div>
  );
}
