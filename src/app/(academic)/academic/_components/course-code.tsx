import type { CourseLabel } from "@/modules/academic/assessments";

export function CourseCode({ course: { name, code, hue } }: { course: CourseLabel }) {
  return (
    <abbr className="code" data-hue={hue} title={name}>
      {code}
    </abbr>
  );
}
