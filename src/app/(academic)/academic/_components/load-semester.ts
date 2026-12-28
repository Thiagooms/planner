import "server-only";
import { db } from "@/db";
import { todayInSaoPaulo } from "@/lib/calendar";
import { pickSemester } from "@/modules/academic/presentation";
import { listSemesters } from "@/modules/academic/semesters";

export async function loadSemester(userId: string, selectedId: string | string[] | undefined) {
  const today = todayInSaoPaulo();
  const semesters = await listSemesters(db, userId);
  const semester = semesters.find(({ id }) => id === selectedId) ?? pickSemester(semesters, today);
  return { today, semesters, semester };
}
