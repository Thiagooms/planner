import { parseArgs } from "node:util";
import { createDatabase } from "@/db/client";
import { startTemporaryDatabase } from "../local-database";
import { runCommand } from "../target-database";
import { openBackup } from "./open-backup";
import { countRows, restoreSnapshot } from "./snapshot";

runCommand(async () => {
  const { values } = parseArgs({ options: { file: { type: "string" } } });
  const snapshot = await openBackup(values.file);

  console.log("Restaurando em um banco temporário neste computador...");
  const temporary = await startTemporaryDatabase();
  const db = createDatabase(temporary.url);
  try {
    await restoreSnapshot(db, snapshot);
  } finally {
    await db.$client.end();
    await temporary.stop();
  }
  const takenAt = new Date(snapshot.createdAt).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
  return `Cópia de ${takenAt} restaurada e conferida: ${countRows(snapshot)} linhas em ${snapshot.tables.length} tabelas.`;
});
