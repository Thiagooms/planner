import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";

const root = path.resolve(__dirname, "../..");
const configPath = path.join(root, ".backup.json");
const configInput = z.strictObject({ directory: z.string().min(1), recipient: z.string().startsWith("age1") });

export type BackupConfig = z.infer<typeof configInput>;

export const hasBackupConfig = () => existsSync(configPath);

export function readBackupConfig(): BackupConfig {
  if (!hasBackupConfig()) throw new Error("O backup ainda não foi preparado. Rode npm run backup:setup.");
  return configInput.parse(JSON.parse(readFileSync(configPath, "utf8")));
}

export function writeBackupConfig(config: BackupConfig) {
  writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, { flag: "wx" });
}

export function resolveBackupDirectory(typed: string) {
  const directory = typed.trim().replace(/^"(.*)"$/, "$1");
  if (!path.isAbsolute(directory)) throw new Error("Escreva o caminho completo da pasta, começando pela unidade.");
  const fromRoot = path.relative(root, directory);
  const isInsideProject = !path.isAbsolute(fromRoot) && fromRoot.split(path.sep)[0] !== "..";
  if (isInsideProject) throw new Error("Escolha uma pasta fora do projeto, que é um repositório público.");
  return path.normalize(directory);
}
