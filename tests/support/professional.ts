import { randomUUID } from "node:crypto";
import type { Database } from "@/db/client";
import { getDay } from "@/modules/professional/agenda";
import { users } from "@/modules/identity/schema";
import { createStudent } from "@/modules/professional/students";

export async function createTeacher(db: Database) {
  const [user] = await db
    .insert(users)
    .values({ name: "Professor Fictício", email: `${randomUUID()}@example.com` })
    .returning({ id: users.id });
  return user.id;
}

export async function createTestStudent(db: Database, userId: string, fullName = "Aluno Fictício") {
  const student = await createStudent(db, userId, { fullName });
  return student.id;
}

export async function sessionAt(db: Database, userId: string, date: string, hour: number) {
  const slot = (await getDay(db, userId, date)).slots.find((item) => item.hour === hour);
  return slot?.status === "busy" ? slot.session : undefined;
}

export async function slotStatus(db: Database, userId: string, date: string, hour: number) {
  return (await getDay(db, userId, date)).slots.find((slot) => slot.hour === hour)?.status;
}
