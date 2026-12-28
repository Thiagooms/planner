import "server-only";
import { db } from "@/db";
import { listAssessments } from "@/modules/academic/assessments";
import { listCourses } from "@/modules/academic/courses";
import { pickSemester } from "@/modules/academic/presentation";
import type { Semester } from "@/modules/academic/semesters";
import { toStudyOptions } from "./study-options";

export async function loadStudyOptions(userId: string, semesters: Semester[], date: string) {
  const semester = pickSemester(semesters, date);
  if (!semester) return toStudyOptions([], []);
  const [courses, assessments] = await Promise.all([
    listCourses(db, userId, [semester.id]),
    listAssessments(db, userId, { semesterId: semester.id, status: "pending" }),
  ]);
  return toStudyOptions(courses, assessments);
}
