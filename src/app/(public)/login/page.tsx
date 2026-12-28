import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/modules/identity/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/professional");

  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-md content-center p-4">
      <section className="panel grid gap-6">
        <h1 className="display view-title">Planner</h1>
        <LoginForm />
      </section>
    </main>
  );
}
