import type { Metadata } from "next";
import { ViewTitle } from "@/components/view-title";
import { db } from "@/db";
import { count } from "@/lib/count";
import { requireUser } from "@/modules/identity/session";
import { listPendingActivities } from "@/modules/professional/history";
import { PendingActivityList } from "../_components/pending-activity-list";

export const metadata: Metadata = { title: "Atividades" };

export default async function ActivitiesPage() {
  const user = await requireUser();
  const activities = await listPendingActivities(db, user.id);

  return (
    <div className="view">
      <header className="view-header">
        <div>
          <ViewTitle>Atividades pendentes</ViewTitle>
          <p>
            {activities.length === 0
              ? "Provas, recuperações e atividades que os alunos ainda não entregaram."
              : `${count(activities.length, "atividade", "atividades")}, da mais antiga para a mais nova.`}
          </p>
        </div>
      </header>
      {activities.length > 0 ? (
        <PendingActivityList activities={activities} />
      ) : (
        <section className="panel message">
          <p>Nenhuma atividade pendente. Elas são anotadas no registro da monitoria.</p>
        </section>
      )}
    </div>
  );
}
