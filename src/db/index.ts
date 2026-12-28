import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { readEnv } from "@/config/env";
import { createDatabase, type Database } from "./client";

const globalStore = globalThis as typeof globalThis & { plannerDatabase?: Database };

function connect() {
  const database = createDatabase(readEnv().DATABASE_URL);
  attachDatabasePool(database.$client);
  return database;
}

export const db = (globalStore.plannerDatabase ??= connect());
