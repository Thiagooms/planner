import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

export function createDatabase(connectionString: string) {
  const pool = new Pool({ connectionString, max: 5 });
  return drizzle({ client: pool });
}

export type Database = ReturnType<typeof createDatabase>;
export type Queryable = Pick<Database, "select" | "insert" | "update" | "delete">;
