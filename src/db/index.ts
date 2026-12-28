import "server-only";
import { readEnv } from "@/config/env";
import { createDatabase, type Database } from "./client";

const globalStore = globalThis as typeof globalThis & { plannerDatabase?: Database };

export const db = (globalStore.plannerDatabase ??= createDatabase(readEnv().DATABASE_URL));
