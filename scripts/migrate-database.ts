import path from "node:path";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import type { Database } from "@/db/client";

export function migrateDatabase(db: Database) {
  return migrate(db, { migrationsFolder: path.resolve(__dirname, "../drizzle") });
}
