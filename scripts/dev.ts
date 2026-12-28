import { spawn } from "node:child_process";
import path from "node:path";
import { createDatabase } from "@/db/client";
import { readEnv } from "@/config/env";
import { createUser } from "@/modules/identity/create-user";
import { isPortOpen, startLocalDatabase } from "./local-database";
import { loadLocalEnv } from "./local-env";
import { migrateDatabase } from "./migrate-database";

const root = path.resolve(__dirname, "..");
const LOCAL_HOSTS = ["localhost", "127.0.0.1"];

async function prepareDatabase() {
  const url = new URL(readEnv().DATABASE_URL);
  if (!LOCAL_HOSTS.includes(url.hostname)) {
    throw new Error("O comando dev só funciona com o banco local. Confira DATABASE_URL em .env.local.");
  }

  const port = Number(url.port || 5432);
  if (!(await isPortOpen(port))) {
    await startLocalDatabase({ directory: path.join(root, ".data", "postgres"), port, persistent: true });
  }

  const db = createDatabase(url.href);
  await migrateDatabase(db);
  const { DEV_USER_EMAIL: email, DEV_USER_PASSWORD: password } = process.env;
  if (email && password) await createUser(db, { name: "Professor de Teste", email, password });
  await db.$client.end();
  console.log(`Banco local pronto na porta ${port}.`);
}

async function main() {
  loadLocalEnv();
  await prepareDatabase();
  const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
  const args = [nextBin, "dev", "--hostname", "localhost", ...process.argv.slice(2)];
  const next = spawn(process.execPath, args, { cwd: root, stdio: "inherit" });
  next.on("exit", (code) => process.exit(code ?? 0));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
