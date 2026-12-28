import { parseArgs } from "node:util";
import { createDatabase } from "@/db/client";
import { isPooledDatabase } from "@/db/connection";
import { askInTerminal, isConfirmed, loadTargetDatabase, runCommand } from "../target-database";
import { openBackup } from "./open-backup";
import { countRows, restoreSnapshot } from "./snapshot";

runCommand(async () => {
  const { values } = parseArgs({ options: { env: { type: "string" }, file: { type: "string" } } });
  if (!values.env) throw new Error("Informe o banco novo com --env e o arquivo que guarda o endereço dele.");
  const target = loadTargetDatabase(values.env);
  if (isPooledDatabase(target)) throw new Error("Use a conexão direta do Neon, sem -pooler no endereço.");

  const snapshot = await openBackup(values.file);
  const question = `Restaurar ${countRows(snapshot)} linhas neste banco? (s/n) `;
  if (!isConfirmed(await askInTerminal(target, (prompter) => prompter.ask(question)))) return null;

  const db = createDatabase(target.href);
  try {
    await restoreSnapshot(db, snapshot);
    return "Dados restaurados e conferidos. Será preciso entrar de novo no site.";
  } finally {
    await db.$client.end();
  }
});
