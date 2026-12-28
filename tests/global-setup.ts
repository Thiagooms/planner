import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import type { TestProject } from "vitest/node";
import { createDatabase } from "@/db/client";
import { startLocalDatabase } from "../scripts/local-database";
import { migrateDatabase } from "../scripts/migrate-database";

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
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

export default async function setup(project: TestProject) {
  const directory = await mkdtemp(path.join(tmpdir(), "planner-test-"));
  const database = await startLocalDatabase({
    directory: path.join(directory, "postgres"),
    port: await findFreePort(),
    persistent: true,
  });
  const db = createDatabase(database.url);
  await migrateDatabase(db);
  await db.$client.end();
  project.provide("databaseUrl", database.url);

  return async () => {
    await database.stop();
    await rm(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };
}
