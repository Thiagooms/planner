import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import type { Database } from "@/db/client";

type Journal = { entries: { when: number }[] };

const migrationsFolder = path.resolve(__dirname, "../drizzle");
const JOURNAL = path.join("meta", "_journal.json");

const readJournal = (): Journal => JSON.parse(readFileSync(path.join(migrationsFolder, JOURNAL), "utf8"));

export const listMigrations = () => readJournal().entries;

export async function migrateDatabase(db: Database, lastMigration = Infinity) {
  if (lastMigration === Infinity) return migrate(db, { migrationsFolder });

  const partialFolder = mkdtempSync(path.join(tmpdir(), "planner-migrations-"));
  try {
    cpSync(migrationsFolder, partialFolder, { recursive: true });
    const journal = readJournal();
    const entries = journal.entries.filter(({ when }) => when <= lastMigration);
    writeFileSync(path.join(partialFolder, JOURNAL), JSON.stringify({ ...journal, entries }));
    await migrate(db, { migrationsFolder: partialFolder });
  } finally {
    rmSync(partialFolder, { recursive: true, force: true });
  }
}
