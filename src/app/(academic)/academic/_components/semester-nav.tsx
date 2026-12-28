import Link from "next/link";
import type { Semester } from "@/modules/academic/semesters";

type SemesterNavProps = { path: string; semesters: Semester[]; selectedId: string };

export function SemesterNav({ path, semesters, selectedId }: SemesterNavProps) {
  if (semesters.length < 2) return null;
  return (
    <nav className="flex flex-wrap gap-2" aria-label="Trocar de semestre">
      {semesters.map(({ id, name }) => (
        <Link
          className={`button button-compact ${id === selectedId ? "button-secondary" : "button-quiet"}`}
          key={id}
          href={`${path}?semester=${id}`}
          aria-current={id === selectedId ? "page" : undefined}
        >
          {name}
        </Link>
      ))}
    </nav>
  );
}
