import type { Metadata } from "next";
import "@/app/globals.css";
import { clockInSaoPaulo } from "@/lib/calendar";
import { dayPeriodAt } from "@/lib/day-period";
import { fontVariables } from "./fonts";

export type ModuleName = "professional" | "academic";
type RootDocumentProps = { module: ModuleName; children: React.ReactNode };

const NAV_SCRIPT = `document.documentElement.dataset.nav = matchMedia("(min-width: 70rem)").matches ? "open" : "rail";`;

export const rootMetadata = (moduleName: string): Metadata => ({
  title: { default: moduleName, template: `%s, ${moduleName}` },
  description: "Planner de monitorias e graduação",
  robots: { index: false, follow: false },
});

export function RootDocument({ module, children }: RootDocumentProps) {
  return (
    <html
      lang="pt-BR"
      className={fontVariables}
      data-module={module}
      data-time={dayPeriodAt(clockInSaoPaulo().hour)}
      suppressHydrationWarning
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: NAV_SCRIPT }} />
        {children}
      </body>
    </html>
  );
}
