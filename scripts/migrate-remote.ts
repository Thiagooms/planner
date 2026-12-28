import { createDatabase } from "@/db/client";
import { isLocalDatabase, isPooledDatabase } from "@/db/connection";
import { migrateDatabase } from "./migrate-database";
import { askInTerminal, isConfirmed, readTargetDatabase, runCommand } from "./target-database";

runCommand(async () => {
  const target = readTargetDatabase();
  if (isLocalDatabase(target)) {
    throw new Error("O banco local já é atualizado pelo npm run dev. Use --env com o arquivo do banco remoto.");
  }
  if (isPooledDatabase(target)) {
    throw new Error("Use a conexão direta do Neon, sem -pooler no endereço, para atualizar o banco.");
  }

  const answer = await askInTerminal(target, (prompter) => prompter.ask("Atualizar as tabelas deste banco? (s/n) "));
  if (!isConfirmed(answer)) return null;

  const db = createDatabase(target.href);
  try {
    await migrateDatabase(db);
    return "Banco atualizado.";
  } finally {
    await db.$client.end();
  }
});
