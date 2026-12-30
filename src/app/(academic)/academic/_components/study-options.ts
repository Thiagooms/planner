import type { Assessment } from "@/modules/academic/assessments";
import type { Course } from "@/modules/academic/courses";

export type StudyOptions = {
  courses: { id: string; name: string }[];
  assessments: { id: string; title: string; courseId: string }[];
};

export const toStudyOptions = (courses: Course[], assessments: Assessment[]): StudyOptions => ({
  courses: courses.map(({ id, name }) => ({ id, name })),
  assessments: assessments.map(({ id, title, courseId }) => ({ id, title, courseId })),
});

export const includeSaved = <Option extends { id: string }>(options: Option[], saved: Option | null) =>
  saved && !options.some(({ id }) => id === saved.id) ? [saved, ...options] : options;
