"use client";

import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { ToastProvider } from "@/components/toast";
import { AgendaProvider, useAgenda } from "./agenda-provider";

const SCREENS = [
  { href: "/professional", label: "Hoje", icon: "today" as const },
  { href: "/professional/week", label: "Semana", icon: "week" as const },
  { href: "/professional/students", label: "Alunos", icon: "people" as const },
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
