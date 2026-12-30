import type { Metadata } from "next";
import { ViewTitle } from "@/components/view-title";
import { db } from "@/db";
import { todayInSaoPaulo } from "@/lib/calendar";
import { listTodos } from "@/modules/academic/todos";
import { requireUser } from "@/modules/identity/session";
import { AcademicTodoList } from "../_components/academic-todo-list";
import { loadCourseOptions } from "../_components/load-course-options";

export const metadata: Metadata = { title: "Pendências" };

export default async function TodosPage() {
  const user = await requireUser();
  const today = todayInSaoPaulo();
  const [todos, courses] = await Promise.all([listTodos(db, user.id), loadCourseOptions(user.id, today)]);

  return (
    <div className="view">
      <header className="view-header">
        <div>
          <ViewTitle>Pendências</ViewTitle>
          <p>Só do módulo Acadêmico. As que têm dia também aparecem na Semana e no Mês.</p>
        </div>
      </header>
      <AcademicTodoList todos={todos} courses={courses} today={today} />
    </div>
  );
}
