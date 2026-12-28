"use client";

import type { ReactNode } from "react";
import { AppShell, type Screen } from "@/components/app-shell";
import { ToastProvider } from "@/components/toast";
import { AgendaProvider, useAgenda } from "./agenda-provider";

const SCREENS: Screen[] = [
  { href: "/professional", label: "Hoje", icon: "today" },
  { href: "/professional/tomorrow", label: "Amanhã", icon: "tomorrow", onlyInMore: true },
  { href: "/professional/week", label: "Semana", icon: "week" },
  { href: "/professional/month", label: "Mês", icon: "month", onlyInMore: true },
  { href: "/professional/students", label: "Alunos", icon: "people" },
  { href: "/professional/activities", label: "Atividades", icon: "exam", onlyInMore: true },
  { href: "/professional/todos", label: "Afazeres", icon: "todo", onlyInMore: true },
  { href: "/professional/notes", label: "Notas livres", icon: "note", onlyInMore: true },
];

const SETTINGS = { href: "/professional/settings", label: "Ajustes", icon: "settings" as const };

type ProfessionalShellProps = { userName: string; children: ReactNode };

export function ProfessionalShell(props: ProfessionalShellProps) {
  return (
    <ToastProvider>
      <AgendaProvider>
        <ShellWithAction {...props} />
      </AgendaProvider>
    </ToastProvider>
  );
}

function ShellWithAction({ userName, children }: ProfessionalShellProps) {
  const { openNewSession } = useAgenda();
  return (
    <AppShell
      userName={userName}
      screens={SCREENS}
      settings={SETTINGS}
      primaryAction={{ label: "Nova monitoria", onClick: () => openNewSession() }}
    >
      {children}
    </AppShell>
  );
}
