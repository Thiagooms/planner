"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { FormError, SubmitButton, TextField } from "@/components/form";
import { useSubmit } from "@/components/use-submit";
import { ApiError } from "@/lib/api-client";
import { authClient } from "@/modules/identity/auth-client";

const ERROR_MESSAGES: Record<number, string> = {
  401: "E-mail ou senha incorretos.",
  429: "Muitas tentativas. Aguarde um minuto e tente de novo.",
};
const FALLBACK_MESSAGE = "Não foi possível entrar. Tente de novo em instantes.";

export function LoginForm() {
  const router = useRouter();
  const { submit, isPending, error } = useSubmit();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void submit(async () => {
      const result = await authClient.signIn
        .email({ email: String(form.get("email")), password: String(form.get("password")) })
        .catch(() => null);
      if (!result || result.error) {
        throw new ApiError("sign_in", ERROR_MESSAGES[result?.error?.status ?? 0] ?? FALLBACK_MESSAGE);
      }
      router.replace("/professional");
    });
  }

  return (
    <form className="form" method="post" onSubmit={handleSubmit}>
      <TextField label="E-mail" name="email" type="email" autoComplete="username" required />
      <TextField label="Senha" name="password" type="password" autoComplete="current-password" required />
      {error && <FormError>{error}</FormError>}
      <SubmitButton isPending={isPending} pendingLabel="Entrando">
        Entrar
      </SubmitButton>
    </form>
  );
}
