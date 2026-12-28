import { existsSync } from "node:fs";
import { connect } from "node:net";
import path from "node:path";
import EmbeddedPostgres from "embedded-postgres";

type LocalDatabaseOptions = { directory: string; port: number; persistent: boolean };

const CREDENTIALS = { user: "planner", password: "planner" };
const DATABASE_NAME = "planner";
const LOCAL_HOSTS = ["localhost", "127.0.0.1"];
const LOCAL_DIRECTORY = path.resolve(__dirname, "../.data/postgres");

export const isLocalDatabase = (url: URL) => LOCAL_HOSTS.includes(url.hostname);

export async function ensureLocalDatabase(url: URL) {
  const port = Number(url.port || 5432);
  if (await isPortOpen(port)) return null;
  return startLocalDatabase({ directory: LOCAL_DIRECTORY, port, persistent: true });
}

export function isPortOpen(port: number) {
  return new Promise<boolean>((resolve) => {
    const socket = connect({ port, host: "127.0.0.1" });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

export async function startLocalDatabase({ directory, port, persistent }: LocalDatabaseOptions) {
  const postgres = new EmbeddedPostgres({
    ...CREDENTIALS,
    port,
    persistent,
    databaseDir: directory,
    authMethod: "scram-sha-256",
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    postgresFlags: ["-c", "listen_addresses=127.0.0.1"],
    onLog: () => {},
  });

  const isNew = !existsSync(path.join(directory, "PG_VERSION"));
  if (isNew) await postgres.initialise();
  await postgres.start();

  const client = postgres.getPgClient();
  await client.connect();
  const existing = await client.query("select 1 from pg_database where datname = $1", [DATABASE_NAME]);
  await client.end();
  if (existing.rowCount === 0) await postgres.createDatabase(DATABASE_NAME);

  return {
    url: `postgres://${CREDENTIALS.user}:${CREDENTIALS.password}@127.0.0.1:${port}/${DATABASE_NAME}`,
    stop: () => postgres.stop(),
  };
}
