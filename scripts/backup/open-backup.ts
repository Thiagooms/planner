import { readFile } from "node:fs/promises";
import { openTerminal } from "../target-database";
import { readBackupConfig } from "./backup-config";
import { decryptSnapshot, findLatestBackup } from "./backup-file";

export async function openBackup(typedFile: string | undefined) {
  const file = typedFile ?? (await findLatestBackup(readBackupConfig().directory));
  const content = await readFile(file);
  console.log(`Cópia: ${file}`);
  const recoveryKey = await openTerminal((prompter) => prompter.askHidden("Chave de recuperação (não aparece): "));
  return decryptSnapshot(content, recoveryKey);
}
