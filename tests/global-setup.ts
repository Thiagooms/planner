import type { TestProject } from "vitest/node";
import { createDatabase } from "@/db/client";
import { startTemporaryDatabase } from "../scripts/local-database";
import { migrateDatabase } from "../scripts/migrate-database";

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}

export default async function setup(project: TestProject) {
  const database = await startTemporaryDatabase();
  const db = createDatabase(database.url);
  await migrateDatabase(db);
  await db.$client.end();
  project.provide("databaseUrl", database.url);
  return database.stop;
}
