import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { sql } from "drizzle-orm";
import { afterAll, describe, expect, inject, it } from "vitest";
import { createDatabase, type Database } from "@/db/client";

const db = createDatabase(inject("databaseUrl"));
const source = path.resolve(__dirname, "../src");
const OTHER_MODULE = { professional: "academic", academic: "professional" } as const;

type Queryable = Pick<Database, "execute">;

function listFiles(directory: string) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.tsx?$/.test(file))
    .map((file) => path.join(directory, file));
}

const importsModule = (content: string, module: string) =>
  new RegExp(`(?:from|import)\\s*\\(?\\s*["'][^"']*\\/${module}(?:\\/[^"']*)?["']`).test(content);

async function findCrossModuleForeignKeys(database: Queryable) {
  const { rows } = await database.execute(sql`
    select constraint_info.conname as name
    from pg_constraint constraint_info
    join pg_class origin on origin.oid = constraint_info.conrelid
    join pg_class target on target.oid = constraint_info.confrelid
    where constraint_info.contype = 'f'
      and origin.relnamespace::regnamespace::text in ('professional', 'academic')
      and target.relnamespace::regnamespace::text not in (origin.relnamespace::regnamespace::text, 'identity')
  `);
  return rows.map((row) => row.name);
}

async function findTablesWithoutOwner(database: Queryable) {
  const { rows } = await database.execute(sql`
    select tables.table_schema || '.' || tables.table_name as name
    from information_schema.tables tables
    left join information_schema.columns columns
      on columns.table_schema = tables.table_schema
      and columns.table_name = tables.table_name
      and columns.column_name = 'user_id'
      and columns.is_nullable = 'NO'
    where tables.table_schema in ('professional', 'academic')
      and columns.column_name is null
  `);
  return rows.map((row) => row.name);
}

afterAll(() => db.$client.end());

describe("código", () => {
  it.each(Object.entries(OTHER_MODULE))("%s não importa %s", (module, other) => {
    const files = ["modules", `app/(${module})`, "app/api"].flatMap((area) => listFiles(path.join(source, area, module)));
    expect(files.length).toBeGreaterThan(0);
    expect(files.filter((file) => importsModule(readFileSync(file, "utf8"), other))).toEqual([]);
  });

  it.each(["professional", "academic"])("o código comum de afazeres e notas não importa %s", (module) => {
    const files = listFiles(path.join(source, "modules/notebook"));
    expect(files.length).toBeGreaterThan(0);
    expect(files.filter((file) => importsModule(readFileSync(file, "utf8"), module))).toEqual([]);
  });

  it("detecta uma importação proibida", () => {
    expect(importsModule('import { x } from "@/modules/academic/schema";', "academic")).toBe(true);
    expect(importsModule('await import("../academic")', "academic")).toBe(true);
    expect(importsModule('import { x } from "@/modules/identity/schema";', "academic")).toBe(false);
  });

  it("toda página dos módulos exige usuário", () => {
    const pages = ["professional", "academic"].flatMap((module) =>
      listFiles(path.join(source, `app/(${module})`)).filter((file) => path.basename(file) === "page.tsx"),
    );
    expect(pages.length).toBeGreaterThan(1);
    expect(pages.filter((file) => !readFileSync(file, "utf8").includes("await requireUser()"))).toEqual([]);
  });

  it("toda rota dos módulos passa pela verificação de sessão", () => {
    const routes = ["professional", "academic"].flatMap((module) => listFiles(path.join(source, "app/api", module)));
    expect(routes.length).toBeGreaterThan(0);
    const exported = routes.flatMap((file) => readFileSync(file, "utf8").match(/^export .*$/gm) ?? []);
    expect(exported.filter((line) => !/^export const [A-Z]+ = apiRoute[<(]/.test(line))).toEqual([]);
  });
});

describe("banco", () => {
  it("tem os três schemas", async () => {
    const { rows } = await db.execute(sql`
      select nspname as name from pg_namespace
      where nspname in ('identity', 'professional', 'academic') order by nspname
    `);
    expect(rows.map((row) => row.name)).toEqual(["academic", "identity", "professional"]);
  });

  it("não liga um módulo ao outro e exige user_id", async () => {
    expect(await findCrossModuleForeignKeys(db)).toEqual([]);
    expect(await findTablesWithoutOwner(db)).toEqual([]);
  });

  it("detecta violações das duas regras", async () => {
    const rollback = new Error("rollback");
    const check = db.transaction(async (tx) => {
      await tx.execute(sql`create table professional.probe (id int primary key, user_id uuid not null)`);
      await tx.execute(sql`create table academic.probe (id int constraint probe_fk references professional.probe)`);
      expect(await findCrossModuleForeignKeys(tx)).toEqual(["probe_fk"]);
      expect(await findTablesWithoutOwner(tx)).toEqual(["academic.probe"]);
      throw rollback;
    });
    await expect(check).rejects.toBe(rollback);
  });
});
