import type { Metadata } from "next";
import { TodoList } from "@/components/todo-list";
import { ViewTitle } from "@/components/view-title";
import { db } from "@/db";
import { todayInSaoPaulo } from "@/lib/calendar";
import { todos } from "@/modules/academic/schema";
import { requireUser } from "@/modules/identity/session";
import { listTodos } from "@/modules/notebook/todos";

export const metadata: Metadata = { title: "Afazeres" };

export default async function TodosPage() {
  const user = await requireUser();

  return (
    <div className="view">
      <header className="view-header">
        <div>
          <ViewTitle>Afazeres</ViewTitle>
          <p>Só do módulo Acadêmico.</p>
        </div>
      </header>
      <TodoList module="academic" todos={await listTodos(db, todos, user.id)} today={todayInSaoPaulo()} />
    </div>
  );
}
