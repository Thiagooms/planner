import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { ZodError } from "zod";
import { readDatabaseUrl } from "@/config/env";
import { isLocalDatabase } from "@/db/connection";
import { loadLocalEnv } from "./local-env";
import { createPrompter } from "./prompter";

const MISSING_TABLE = "42P01";
const CANCELLED = "Cancelado. Nada foi alterado.";

export function readTargetDatabase() {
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

export async function askInTerminal<Answers>(
  target: URL,
  ask: (prompter: ReturnType<typeof createPrompter>) => Promise<Answers>,
) {
  if (!process.stdin.isTTY) throw new Error("Rode este comando direto no terminal.");
  const prompter = createPrompter(process.stdin, process.stdout);
  prompter.onCancel(() => {
    console.log(`\n${CANCELLED}`);
    process.exit(130);
  });

  try {
    console.log(`Banco: ${target.hostname}${target.pathname}${isLocalDatabase(target) ? " (local)" : ""}`);
    return await ask(prompter);
  } finally {
    prompter.close();
  }
}

export const isConfirmed = (answer: string) => answer.trim().toLowerCase() === "s";

export function runCommand(command: () => Promise<string | null>) {
  command()
    .then((message) => console.log(message ?? CANCELLED))
    .catch((error: unknown) => {
      console.error(describeError(error));
      process.exitCode = 1;
    });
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
