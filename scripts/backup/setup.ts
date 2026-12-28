import { spawnSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { generateX25519Identity, identityToRecipient } from "age-encryption";
import { openTerminal, runCommand } from "../target-database";
import { hasBackupConfig, resolveBackupDirectory, writeBackupConfig } from "./backup-config";

function copyToClipboard(text: string) {
  const { status } = spawnSync("clip", { input: text, windowsHide: true });
  if (status !== 0) throw new Error("Não foi possível usar a área de transferência. Nada foi alterado.");
}

runCommand(async () => {
  if (hasBackupConfig()) throw new Error("O backup já está preparado. A chave atual continua valendo.");
  const suggested = path.join(process.env.OneDrive ?? homedir(), "Backups", "planner");
  const recoveryKey = await generateX25519Identity();

  const directory = await openTerminal(async (prompter) => {
    const typed = await prompter.ask(`Pasta das cópias (Enter para ${suggested}): `);
    const chosen = resolveBackupDirectory(typed.trim() || suggested);
    copyToClipboard(recoveryKey);
    console.log("\nA chave de recuperação está na área de transferência.");
    console.log("Cole e salve em um gerenciador de senhas. Sem ela, ninguém consegue abrir as cópias.");
    const pasted = await prompter.askHidden("\nDepois de salvar, copie de lá e cole aqui para conferir (não aparece): ");
    if (pasted.trim() !== recoveryKey) throw new Error("A chave não confere. Nada foi alterado; rode de novo.");
    return chosen;
  });

  await mkdir(directory, { recursive: true });
  writeBackupConfig({ directory, recipient: await identityToRecipient(recoveryKey) });
  copyToClipboard(" ");
  return `Backup preparado em ${directory}. Agora rode npm run backup.`;
});
