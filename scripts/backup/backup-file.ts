import { mkdir, open, readdir, readFile, rename, rm } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { gunzip, gzip } from "node:zlib";
import { Decrypter, Encrypter } from "age-encryption";
import type { Snapshot } from "./snapshot";

export const RETENTION_DAYS = 30;

const DAY_IN_MS = 86_400_000;
const FILE_NAME = /^planner-(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})Z\.age$/;

export async function encryptSnapshot(snapshot: Snapshot, recipient: string) {
  const encrypter = new Encrypter();
  encrypter.addRecipient(recipient);
  return encrypter.encrypt(await promisify(gzip)(JSON.stringify(snapshot)));
}

export async function decryptSnapshot(content: Uint8Array, recoveryKey: string): Promise<Snapshot> {
  const snapshot = await openContent(content, recoveryKey);
  if (snapshot.format !== 1) throw new Error("Esta cópia usa um formato que esta versão do planner não conhece.");
  return snapshot;
}

async function openContent(content: Uint8Array, recoveryKey: string) {
  try {
    const decrypter = new Decrypter();
    decrypter.addIdentity(recoveryKey.trim());
    return JSON.parse((await promisify(gunzip)(await decrypter.decrypt(content))).toString("utf8"));
  } catch {
    throw new Error("Não foi possível abrir a cópia. A chave é outra ou o arquivo está danificado.");
  }
}

export async function saveBackup(directory: string, content: Uint8Array, now = new Date()) {
  await mkdir(directory, { recursive: true });
  const file = path.join(directory, `planner-${now.toISOString().slice(0, 19).replaceAll(":", "-")}Z.age`);
  const partial = `${file}.partial`;
  const handle = await open(partial, "w");
  try {
    await handle.writeFile(content);
    await handle.sync();
  } finally {
    await handle.close();
  }
  if (!content.length || !(await readFile(partial)).equals(content)) {
    throw new Error("A cópia não foi gravada por inteiro. Confira o espaço em disco.");
  }
  await rename(partial, file);
  return file;
}

export async function removeOldBackups(directory: string, now = new Date()) {
  const limit = now.getTime() - RETENTION_DAYS * DAY_IN_MS;
  const old = (await listBackups(directory)).filter(({ takenAt }) => takenAt < limit);
  for (const { file } of old) await rm(file);
  return old.length;
}

export async function findLatestBackup(directory: string) {
  const latest = (await listBackups(directory)).at(-1);
  if (!latest) throw new Error(`Nenhuma cópia encontrada em ${directory}.`);
  return latest.file;
}

async function listBackups(directory: string) {
  const names = (await readdir(directory)).sort();
  return names.flatMap((name) => {
    const match = FILE_NAME.exec(name);
    if (!match) return [];
    const [, date, hours, minutes, seconds] = match;
    return [{ file: path.join(directory, name), takenAt: Date.parse(`${date}T${hours}:${minutes}:${seconds}Z`) }];
  });
}
