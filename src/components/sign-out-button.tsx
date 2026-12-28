"use client";

import { useState } from "react";
import { authClient } from "@/modules/identity/auth-client";

export function SignOutButton() {
  const [hasFailed, setHasFailed] = useState(false);

  async function handleClick() {
    setHasFailed(false);
    const result = await authClient.signOut().catch(() => null);
    if (!result || result.error) return setHasFailed(true);
    window.location.reload();
  }

  return (
    <>
      <button className="button button-secondary" type="button" onClick={handleClick}>
        Sair
      </button>
      {hasFailed && (
        <p className="field-error" role="alert">
          Não foi possível sair. Tente de novo.
        </p>
      )}
    </>
  );
}
