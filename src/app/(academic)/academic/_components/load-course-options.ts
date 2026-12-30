import "server-only";
import { db } from "@/db";
import { listCourses } from "@/modules/academic/courses";
import { pickSemester } from "@/modules/academic/presentation";
import { listSemesters } from "@/modules/academic/semesters";
import { toStudyOptions } from "./study-options";

export async function loadCourseOptions(userId: string, date: string) {
  const semester = pickSemester(await listSemesters(db, userId), date);
  const courses = semester ? await listCourses(db, userId, [semester.id]) : [];
  return toStudyOptions(courses, []).courses;
}
