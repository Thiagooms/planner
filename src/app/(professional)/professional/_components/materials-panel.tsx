import type { PlannedOccurrence } from "@/modules/professional/planned-content";
import { sessionName } from "@/modules/professional/presentation";
import { MaterialItem } from "./material-item";

type MaterialsPanelProps = { title: string; emptyText?: string; sessions: PlannedOccurrence[] };

export function MaterialsPanel({ title, emptyText, sessions }: MaterialsPanelProps) {
  const active = sessions.filter(({ status }) => status === "scheduled");
  const materials = active.flatMap((session) => session.materials.map((material) => ({ session, material })));
  const pending = materials.filter(({ material }) => !material.isReady).length;

  return (
    <section className="panel" aria-labelledby="materials-title">
      <div className="panel-header">
        <h2 className="display panel-title" id="materials-title">
          {title}
        </h2>
        {materials.length > 0 && (
          <p className="panel-note">{pending === 0 ? "Tudo pronto" : `Falta preparar ${pending}`}</p>
        )}
      </div>
      {materials.length > 0 ? (
        <ul>
          {materials.map(({ session, material }) => (
            <MaterialItem key={material.id} material={material}>
              <span className="tag">
                {session.hour}h<span className="sr-only">, {sessionName(session)}</span>
              </span>
            </MaterialItem>
          ))}
        </ul>
      ) : (
        <p className="panel-note">{emptyText}</p>
      )}
    </section>
  );
}
