import type { Assessment } from "./assessments";

export type GradedItem = Pick<Assessment, "title" | "grade" | "weight">;
export type CourseAverage =
  | { kind: "none"; graded: 0 }
  | { kind: "missing_weight"; graded: number; titles: string[] }
  | { kind: "weighted" | "simple"; graded: number; value: number };

export function averageOf(items: GradedItem[]): CourseAverage {
  const graded = items.flatMap(({ title, grade, weight }) => (grade === null ? [] : [{ title, grade, weight }]));
  if (graded.length === 0) return { kind: "none", graded: 0 };

  const unweighted = graded.filter(({ weight }) => weight === null);
  const isSimple = unweighted.length === graded.length;
  if (unweighted.length > 0 && !isSimple) {
    return { kind: "missing_weight", graded: graded.length, titles: unweighted.map(({ title }) => title) };
  }
  const [points, weights] = graded.reduce(
    ([sum, total], { grade, weight }) => [sum + Math.round(grade * 100) * (weight ?? 1), total + (weight ?? 1)],
    [0, 0],
  );
  return { kind: isSimple ? "simple" : "weighted", graded: graded.length, value: Math.round(points / weights) / 100 };
}
