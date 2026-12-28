import type { PoolClient } from "pg";
import type { Database } from "@/db/client";
import { listMigrations, migrateDatabase } from "../migrate-database";

export type TableRows = { name: string; rows: string[] };
export type Snapshot = { format: 1; createdAt: string; lastMigration: number; tables: TableRows[] };

const SCHEMAS = ["identity", "professional", "academic"];
const TEMPORARY_TABLES = ["identity.sessions", "identity.verifications", "identity.rate_limits"];

export async function readSnapshot(db: Database): Promise<Snapshot> {
  return inTransaction(db, "isolation level repeatable read read only", async (client) => {
    const { rows } = await client.query("select max(created_at) as last from drizzle.__drizzle_migrations");
    return {
      format: 1,
      createdAt: new Date().toISOString(),
      lastMigration: Number(rows[0].last),
      tables: await readTables(client),
    };
  });
}

export async function restoreSnapshot(db: Database, { lastMigration, tables }: Snapshot) {
  const { rows } = await db.$client.query("select 1 from pg_namespace where nspname = any($1)", [
    [...SCHEMAS, "drizzle"],
  ]);
  if (rows.length > 0) throw new Error("Esse banco já tem tabelas. Restaure somente em um banco novo e vazio.");
  if (!listMigrations().some(({ when }) => when === lastMigration)) {
    throw new Error("Esta cópia é de uma versão mais nova do planner. Atualize o código e tente de novo.");
  }

  await migrateDatabase(db, lastMigration);
  await inTransaction(db, "", async (client) => {
    const saved = new Map(tables.map(({ name, rows }) => [name, rows]));
    for (const name of await listTablesByDependency(client)) {
      const values = `[${(saved.get(name) ?? []).join(",")}]`;
      await client.query(`insert into ${name} select * from json_populate_recordset(null::${name}, $1::json)`, [values]);
    }
    if (JSON.stringify(await readTables(client)) !== JSON.stringify(tables)) {
      throw new Error("Os dados restaurados não ficaram iguais aos da cópia. Nada foi gravado.");
    }
  });
  await migrateDatabase(db);
}

export const countRows = ({ tables }: Snapshot) => tables.reduce((total, { rows }) => total + rows.length, 0);

async function inTransaction<Result>(db: Database, mode: string, work: (client: PoolClient) => Promise<Result>) {
  const client = await db.$client.connect();
  try {
    await client.query(`begin ${mode}`);
    await client.query("set local timezone to 'UTC'");
    const result = await work(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function readTables(client: PoolClient): Promise<TableRows[]> {
  const tables: TableRows[] = [];
  for (const name of (await listTablesByDependency(client)).sort()) {
    const { rows } = await client.query<{ row: string }>(
      `select row from (select to_json(source)::text as row from ${name} source) as listed order by row collate "C"`,
    );
    tables.push({ name, rows: rows.map(({ row }) => row) });
  }
  return tables;
}

async function listTablesByDependency(client: PoolClient) {
  const { rows } = await client.query<{ name: string; parents: string[] }>(
    `select format('%I.%I', nspname, relname) as name,
       array(
         select distinct format('%I.%I', parent_schema.nspname, parent.relname)
         from pg_constraint
         join pg_class parent on parent.oid = confrelid
         join pg_namespace parent_schema on parent_schema.oid = parent.relnamespace
         where contype = 'f' and conrelid = pg_class.oid and confrelid <> conrelid
       ) as parents
     from pg_class join pg_namespace on pg_namespace.oid = relnamespace
     where relkind = 'r' and nspname = any($1)
     order by name`,
    [SCHEMAS],
  );
  const pending = new Map(rows.map(({ name, parents }) => [name, parents]));
  const ordered: string[] = [];
  while (pending.size > 0) {
    const ready = [...pending].filter(([, parents]) => parents.every((parent) => !pending.has(parent)));
    if (ready.length === 0) throw new Error("As tabelas dependem umas das outras em círculo.");
    for (const [name] of ready) {
      ordered.push(name);
      pending.delete(name);
    }
  }
  return ordered.filter((name) => !TEMPORARY_TABLES.includes(name));
}
