"use client";

import { useRouter } from "next/navigation";
import { errorMessage } from "@/lib/api-client";
import { useToast } from "./toast";
import { useSubmit } from "./use-submit";

export function useSave() {
  const router = useRouter();
  const notify = useToast();
  const { submit, isPending, error } = useSubmit();

  const save = (action: () => Promise<unknown>, message: string, onSaved: () => void, undo?: () => Promise<unknown>) =>
    submit(async () => {
      await action();
      onSaved();
      router.refresh();
      notify(
        message,
        undo &&
          (() => {
            undo()
              .then(() => router.refresh())
              .catch((failure) => notify(errorMessage(failure)));
          }),
      );
    });

  return { save, isPending, error };
}
