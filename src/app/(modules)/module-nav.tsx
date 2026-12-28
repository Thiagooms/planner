"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const MODULES = [
  { href: "/professional", label: "Profissional" },
  { href: "/academic", label: "Acadêmico" },
];

export function ModuleNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Módulos" className="flex gap-2">
      {MODULES.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname.startsWith(href) ? "page" : undefined}
          className="flex min-h-11 items-center rounded-md px-3 underline-offset-4 aria-[current=page]:font-semibold aria-[current=page]:underline"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
