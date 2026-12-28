import path from "node:path";
import { parseArgs } from "node:util";
import { createDatabase } from "@/db/client";
import { loadTargetDatabase, runCommand } from "../target-database";
import { readBackupConfig } from "./backup-config";
import { encryptSnapshot, removeOldBackups, saveBackup } from "./backup-file";
import { countRows, readSnapshot } from "./snapshot";

runCommand(async () => {
  const { values } = parseArgs({ options: { env: { type: "string" } } });
  const { directory, recipient } = readBackupConfig();
  const target = loadTargetDatabase(values.env ?? path.resolve(__dirname, "../../.env.neon"));

  const db = createDatabase(target.href);
  try {
    const snapshot = await readSnapshot(db);
    const file = await saveBackup(directory, await encryptSnapshot(snapshot, recipient));
    const removed = await removeOldBackups(directory);
    const cleanup = removed > 0 ? ` Cópias antigas removidas: ${removed}.` : "";
    return `Cópia salva em ${file}, com ${countRows(snapshot)} linhas.${cleanup}`;
  } finally {
    await db.$client.end();
  }
});
