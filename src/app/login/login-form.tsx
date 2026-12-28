"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/modules/identity/auth-client";

const ERROR_MESSAGES: Record<number, string> = {
  401: "E-mail ou senha incorretos.",
  429: "Muitas tentativas. Aguarde um minuto e tente de novo.",
};
const FALLBACK_MESSAGE = "Não foi possível entrar. Tente de novo em instantes.";

const inputClass = "min-h-11 rounded-md border border-neutral-500 bg-transparent px-3 text-base";

export function LoginForm() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setMessage("");
    setIsPending(true);
    try {
      const { error } = await authClient.signIn.email({
        email: String(form.get("email")),
        password: String(form.get("password")),
      });
      if (error) {
        setMessage(ERROR_MESSAGES[error.status] ?? FALLBACK_MESSAGE);
        return;
      }
      router.replace("/professional");
      router.refresh();
    } catch {
      setMessage(FALLBACK_MESSAGE);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        E-mail
        <input name="email" type="email" autoComplete="username" required className={inputClass} />
      </label>
      <label className="flex flex-col gap-1">
        Senha
        <input name="password" type="password" autoComplete="current-password" required className={inputClass} />
      </label>
      <p role="alert" className="min-h-6 text-red-700 dark:text-red-300">
        {message}
      </p>
      <button
        type="submit"
        disabled={isPending}
        className="min-h-11 rounded-md bg-neutral-900 px-4 font-medium text-white disabled:opacity-60 dark:bg-white dark:text-neutral-900"
      >
        {isPending ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
