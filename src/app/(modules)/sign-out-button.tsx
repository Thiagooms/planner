"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/modules/identity/auth-client";

export function SignOutButton() {
  const router = useRouter();
  const [hasFailed, setHasFailed] = useState(false);

  async function handleClick() {
    setHasFailed(false);
    try {
      const { error } = await authClient.signOut();
      if (error) return setHasFailed(true);
      router.replace("/login");
      router.refresh();
    } catch {
      setHasFailed(true);
    }
  }

  return (
    <>
      <button type="button" onClick={handleClick} className="min-h-11 rounded-md border border-neutral-500 px-3">
        Sair
      </button>
      {hasFailed && <span role="alert">Não foi possível sair. Tente de novo.</span>}
    </>
  );
}
