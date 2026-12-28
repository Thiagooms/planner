import { spawn } from "node:child_process";
import path from "node:path";
import { createDatabase } from "@/db/client";
import { isLocalDatabase } from "@/db/connection";
import { readEnv } from "@/config/env";
import { createUser } from "@/modules/identity/create-user";
import { ensureLocalDatabase } from "./local-database";
import { loadLocalEnv } from "./local-env";
import { migrateDatabase } from "./migrate-database";

const root = path.resolve(__dirname, "..");

async function prepareDatabase() {
  const url = new URL(readEnv().DATABASE_URL);
  if (!isLocalDatabase(url)) {
    throw new Error("O comando dev só funciona com o banco local. Confira DATABASE_URL em .env.local.");
  }

  await ensureLocalDatabase(url);

  const db = createDatabase(url.href);
  await migrateDatabase(db);
  const { DEV_USER_EMAIL: email, DEV_USER_PASSWORD: password } = process.env;
  if (email && password) await createUser(db, { name: "Professor de Teste", email, password });
  await db.$client.end();
  console.log(`Banco local pronto na porta ${url.port || 5432}.`);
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
