"use client";

import { useRouter } from "next/navigation";
import { FormError } from "@/components/form";
import { useSubmit } from "@/components/use-submit";
import { callApi } from "@/lib/api-client";
import type { GradedActivity } from "@/modules/professional/occurrences";
import { ACTIVITY_KINDS } from "@/modules/professional/presentation";

export function ActivityStatusButton({ activity }: { activity: GradedActivity }) {
  const router = useRouter();
  const { submit, isPending, error } = useSubmit();
  const next = activity.status === "pending" ? "delivered" : "pending";
  const label = next === "delivered" ? "Marcar como entregue" : "Voltar para pendente";

  return (
    <>
      <button
        className="button button-quiet button-compact"
        type="button"
        aria-disabled={isPending}
        aria-label={`${label}: ${ACTIVITY_KINDS[activity.kind]}`}
        onClick={() =>
          submit(async () => {
            await callApi("PATCH", `professional/graded-activities/${activity.id}`, { status: next });
            router.refresh();
          })
        }
      >
        {label}
      </button>
      {error && <FormError>{error}</FormError>}
    </>
  );
}
