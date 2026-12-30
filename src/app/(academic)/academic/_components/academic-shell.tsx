"use client";

import { useState, type ReactNode } from "react";
import { AppShell, type Screen } from "@/components/app-shell";
import { ToastProvider } from "@/components/toast";
import type { StudyOptions } from "./study-options";
import { TodoDialog } from "./todo-dialog";

const SCREENS: Screen[] = [
  { href: "/academic", label: "Hoje", icon: "today" },
  { href: "/academic/week", label: "Semana", icon: "week" },
  { href: "/academic/month", label: "Mês", icon: "month", onlyInMore: true },
  { href: "/academic/courses", label: "Disciplinas", icon: "courses" },
  { href: "/academic/assessments", label: "Avaliações", icon: "exam", onlyInMore: true },
  { href: "/academic/todos", label: "Pendências", icon: "todo", onlyInMore: true },
  { href: "/academic/notes", label: "Notas livres", icon: "note", onlyInMore: true },
];

type AcademicShellProps = {
  userName: string;
  courses: StudyOptions["courses"];
  today: string;
  children: ReactNode;
};

export function AcademicShell({ userName, courses, today, children }: AcademicShellProps) {
  const [isAddingTodo, setIsAddingTodo] = useState(false);

  return (
    <ToastProvider>
      <AppShell
        userName={userName}
        screens={SCREENS}
        primaryAction={{ label: "Nova pendência", onClick: () => setIsAddingTodo(true) }}
      >
        {children}
      </AppShell>
      {isAddingTodo && <TodoDialog courses={courses} date={today} onClose={() => setIsAddingTodo(false)} />}
    </ToastProvider>
  );
}
