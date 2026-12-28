import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { ZodError } from "zod";
import { readDatabaseUrl } from "@/config/env";
import { createDatabase } from "@/db/client";
import { createUser } from "@/modules/identity/create-user";
import { PASSWORD_MIN_LENGTH } from "@/modules/identity/password-policy";
import { ensureLocalDatabase, isLocalDatabase } from "./local-database";
import { loadLocalEnv } from "./local-env";
import { migrateDatabase } from "./migrate-database";
import { createPrompter } from "./prompter";

const MISSING_TABLE = "42P01";

function readTarget() {
  const { values } = parseArgs({ options: { env: { type: "string" } } });
  if (values.env) {
    if (!existsSync(values.env)) throw new Error(`Arquivo não encontrado: ${values.env}`);
    delete process.env.DATABASE_URL;
    process.loadEnvFile(values.env);
  } else {
    loadLocalEnv();
  }
  return new URL(readDatabaseUrl());
}

async function askAccount(target: URL) {
  const prompter = createPrompter(process.stdin, process.stdout);
  prompter.onCancel(() => {
    console.log("\nCancelado. Nenhuma conta foi criada.");
    process.exit(130);
  });

  try {
    console.log(`Banco: ${target.hostname}${target.pathname}${isLocalDatabase(target) ? " (local)" : ""}`);
    const name = await prompter.ask("Nome: ");
    const email = await prompter.ask("E-mail: ");
    const password = await prompter.askHidden(`Senha, com pelo menos ${PASSWORD_MIN_LENGTH} caracteres (não aparece): `);
    if (password !== (await prompter.askHidden("Repita a senha: "))) throw new Error("As senhas não são iguais.");
    const confirmation = await prompter.ask(`Criar a conta de ${email.trim()} em ${target.hostname}? (s/n) `);
    return confirmation.trim().toLowerCase() === "s" ? { name, email, password } : null;
  } finally {
    prompter.close();
  }
}

async function main() {
  if (!process.stdin.isTTY) throw new Error("Rode este comando direto no terminal, para digitar a senha.");
  const target = readTarget();
  const account = await askAccount(target);
  if (!account) return console.log("Cancelado. Nenhuma conta foi criada.");

  const localDatabase = isLocalDatabase(target) ? await ensureLocalDatabase(target) : null;
  const db = createDatabase(target.href);
  try {
    if (isLocalDatabase(target)) await migrateDatabase(db);
    const user = await createUser(db, account);
    if (!user) throw new Error("Já existe uma conta com esse e-mail. Nada foi alterado.");
    console.log("Conta criada. Já dá para entrar com esse e-mail e senha.");
  } finally {
    await db.$client.end();
    await localDatabase?.stop();
  }
}

function describeError(error: unknown): string {
  if (error instanceof ZodError) return error.issues.map(({ message }) => message).join("\n");
  const cause = error instanceof Error ? error.cause : undefined;
  if (cause instanceof Error) {
    const isMissingTable = "code" in cause && cause.code === MISSING_TABLE;
    return isMissingTable ? "Esse banco ainda não tem as tabelas do planner." : `Falha no banco: ${cause.message}`;
  }
  return error instanceof Error ? error.message : String(error);
}

main().catch((error: unknown) => {
  console.error(describeError(error));
  process.exitCode = 1;
});
