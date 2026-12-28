"use client";

import { useRouter } from "next/navigation";
import { useToast } from "./toast";
import { useSubmit } from "./use-submit";

export function useSave() {
  const router = useRouter();
  const notify = useToast();
  const { submit, isPending, error } = useSubmit();

  const save = (action: () => Promise<unknown>, message: string, onSaved: () => void, undo?: () => void) =>
    submit(async () => {
      await action();
      onSaved();
      router.refresh();
      notify(message, undo);
    });

  return { save, isPending, error };
}
