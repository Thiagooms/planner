"use client";

import { useRouter } from "next/navigation";
import { FormError } from "@/components/form";
import { useToast } from "@/components/toast";
import { useSubmit } from "@/components/use-submit";
import { callApi } from "@/lib/api-client";
import { formatDayTitle } from "@/lib/date-format";
import type { BlockedPeriod } from "@/modules/professional/occurrences";

const describeHours = ({ startHour, endHour }: BlockedPeriod) =>
  startHour === 0 && endHour === 24 ? "Dia inteiro" : `Das ${startHour}h às ${endHour}h`;

export function BlockList({ blocks }: { blocks: BlockedPeriod[] }) {
  const router = useRouter();
  const notify = useToast();
  const { submit, isPending, error } = useSubmit();

  const remove = (block: BlockedPeriod) =>
    submit(async () => {
      await callApi("DELETE", `professional/blocks/${block.id}`);
      router.refresh();
      notify("Bloqueio removido.");
    });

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
