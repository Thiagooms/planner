"use client";

import { useRef, useState } from "react";
import { errorMessage } from "@/lib/api-client";

export function useSubmit() {
  const isRunning = useRef(false);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(action: () => Promise<void>) {
    if (isRunning.current) return;
    isRunning.current = true;
    setIsPending(true);
    setError(null);
    try {
      await action();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      isRunning.current = false;
      setIsPending(false);
    }
  }

  return { submit, isPending, error };
}
