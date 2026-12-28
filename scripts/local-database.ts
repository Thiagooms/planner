import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { connect, createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import EmbeddedPostgres from "embedded-postgres";

type LocalDatabaseOptions = { directory: string; port: number; persistent: boolean };

const CREDENTIALS = { user: "planner", password: "planner" };
const DATABASE_NAME = "planner";
const LOCAL_DIRECTORY = path.resolve(__dirname, "../.data/postgres");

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

export async function startTemporaryDatabase() {
  const directory = await mkdtemp(path.join(tmpdir(), "planner-temporary-"));
  const remove = () => rm(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  try {
    const database = await startLocalDatabase({
      directory: path.join(directory, "postgres"),
      port: await findFreePort(),
      persistent: true,
    });
    return {
      url: database.url,
      async stop() {
        await database.stop();
        await remove();
      },
    };
  } catch (error) {
    await remove();
    throw error;
  }
}

function findFreePort() {
  return new Promise<number>((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close(() => (address && typeof address === "object" ? resolve(address.port) : reject()));
    });
  });
}
