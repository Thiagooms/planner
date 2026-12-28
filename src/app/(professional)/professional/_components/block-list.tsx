"use client";

import { FormError } from "@/components/form";
import { useSave } from "@/components/use-save";
import { focusViewTitle } from "@/components/view-title";
import { callApi } from "@/lib/api-client";
import { formatDayTitle } from "@/lib/date-format";
import type { BlockedPeriod } from "@/modules/professional/occurrences";

const describeHours = ({ startHour, endHour }: BlockedPeriod) =>
  startHour === 0 && endHour === 24 ? "Dia inteiro" : `Das ${startHour}h às ${endHour}h`;

export function BlockList({ blocks }: { blocks: BlockedPeriod[] }) {
  const { save, isPending, error } = useSave();

  function remove({ id, ...period }: BlockedPeriod) {
    const path = `professional/blocks/${id}`;
    void save(
      () => callApi("DELETE", path),
      "Bloqueio removido.",
      focusViewTitle,
      () => callApi("PUT", path, period),
    );
  }

  if (blocks.length === 0) return <p className="panel-note">Nenhum período bloqueado nesta semana.</p>;

  return (
    <>
      <ul className="rows">
        {blocks.map((block) => (
          <li className="row" key={block.id}>
            <div className="row-main">
              {formatDayTitle(block.date)}
              <small>
                {describeHours(block)}
                {block.reason && `. ${block.reason}`}
              </small>
            </div>
            <button
              className="button button-quiet button-compact"
              type="button"
              aria-disabled={isPending}
              aria-label={`Remover bloqueio de ${formatDayTitle(block.date)}`}
              onClick={() => remove(block)}
            >
              Remover
            </button>
          </li>
        ))}
      </ul>
      {error && <FormError>{error}</FormError>}
    </>
  );
}
