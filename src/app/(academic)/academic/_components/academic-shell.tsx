"use client";

import { useState, type ReactNode } from "react";
import { AppShell, type Screen } from "@/components/app-shell";
import { ToastProvider } from "@/components/toast";
import { NewTodoDialog } from "@/components/todo-list";

const SCREENS: Screen[] = [
  { href: "/academic", label: "Hoje", icon: "today" },
  { href: "/academic/week", label: "Semana", icon: "week" },
  { href: "/academic/month", label: "Mês", icon: "month", onlyInMore: true },
  { href: "/academic/courses", label: "Disciplinas", icon: "courses" },
  { href: "/academic/assessments", label: "Avaliações", icon: "exam", onlyInMore: true },
  { href: "/academic/todos", label: "Afazeres", icon: "todo", onlyInMore: true },
  { href: "/academic/notes", label: "Notas livres", icon: "note", onlyInMore: true },
];

export function AcademicShell({ userName, children }: { userName: string; children: ReactNode }) {
  const [isAddingTodo, setIsAddingTodo] = useState(false);

  return (
    <ToastProvider>
      <AppShell
        userName={userName}
        screens={SCREENS}
        primaryAction={{ label: "Novo afazer", onClick: () => setIsAddingTodo(true) }}
      >
        {children}
      </AppShell>
      {isAddingTodo && <NewTodoDialog module="academic" onClose={() => setIsAddingTodo(false)} />}
    </ToastProvider>
  );
}
