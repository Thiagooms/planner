import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { secureConnectionString } from "./connection";

export function createDatabase(connectionString: string) {
  const pool = new Pool({ connectionString: secureConnectionString(connectionString), max: 5, idleTimeoutMillis: 5000 });
  return drizzle({ client: pool });
}

export type Database = ReturnType<typeof createDatabase>;
export type Queryable = Pick<Database, "select" | "insert" | "update" | "delete">;
