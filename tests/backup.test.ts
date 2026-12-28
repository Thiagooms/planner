import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { generateX25519Identity, identityToRecipient } from "age-encryption";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { createDatabase, type Database } from "@/db/client";
import { createCourse } from "@/modules/academic/courses";
import { createAssessment } from "@/modules/academic/assessments";
import { createSemester } from "@/modules/academic/semesters";
import { createUser } from "@/modules/identity/create-user";
import { sessions } from "@/modules/identity/schema";
import { resolveBackupDirectory } from "../scripts/backup/backup-config";
import {
  decryptSnapshot,
  encryptSnapshot,
  findLatestBackup,
  removeOldBackups,
  saveBackup,
} from "../scripts/backup/backup-file";
import { countRows, readSnapshot, restoreSnapshot, type Snapshot } from "../scripts/backup/snapshot";
import { listMigrations, migrateDatabase } from "../scripts/migrate-database";
import { createTestStudent } from "./support/professional";

const STUDENT = "Aluna Fictícia D'Ávila \"Teste\" \\ 😀\nlinha";
const TERM = { name: "2026.1", startsOn: "2026-03-02", endsOn: "2026-07-10" };
const admin = createDatabase(inject("databaseUrl"));
const databases: Database[] = [];
let directory: string;

async function createEmptyDatabase() {
  const name = `backup_${crypto.randomUUID().replaceAll("-", "")}`;
  await admin.$client.query(`create database ${name}`);
  const url = new URL(inject("databaseUrl"));
  url.pathname = name;
  const db = createDatabase(url.href);
  databases.push(db);
  return db;
}

const rowsOf = ({ tables }: Snapshot, table: string) => tables.find(({ name }) => name === table)?.rows ?? [];

beforeAll(async () => {
  directory = await mkdtemp(path.join(tmpdir(), "planner-backup-"));
});

afterAll(async () => {
  await Promise.all(databases.map((db) => db.$client.end()));
  await admin.$client.end();
  await rm(directory, { recursive: true, force: true });
});

describe("cópia dos dados", () => {
  let source: Database;
  let snapshot: Snapshot;
  let recoveryKey: string;
  let content: Uint8Array;

  beforeAll(async () => {
    source = await createEmptyDatabase();
    await migrateDatabase(source);
    const account = { name: "Conta Fictícia", email: "conta@example.com", password: "senha-de-teste-123" };
    await createUser(source, account);
    const { rows } = await source.$client.query("select id from identity.users");
    const userId = rows[0].id as string;
    await source
      .insert(sessions)
      .values({ userId, token: "token-de-sessao-ficticio", expiresAt: new Date("2030-01-01") });
    await createTestStudent(source, userId, STUDENT);
    const semester = await createSemester(source, userId, TERM);
    const { id: courseId } = await createCourse(source, userId, semester.id, {
      name: "Didática",
      code: "DID",
      professor: null,
      room: null,
      hue: "moss",
      absenceLimit: 8,
      schedules: [{ weekday: 1, startMinute: 480, endMinute: 570 }],
    });
    await createAssessment(source, userId, {
      courseId,
      kind: "exam",
      title: "Prova 1",
      date: "2026-04-10",
      startMinute: null,
      weight: 40,
      status: "pending",
      grade: 7.85,
    });
    snapshot = await readSnapshot(source);
    recoveryKey = await generateX25519Identity();
    content = await encryptSnapshot(snapshot, await identityToRecipient(recoveryKey));
  });

  it("volta igual em outro banco, com a conta e sem as sessões", async () => {
    const target = await createEmptyDatabase();
    await restoreSnapshot(target, await decryptSnapshot(content, `  ${recoveryKey}\n`));
    expect((await readSnapshot(target)).tables).toEqual(snapshot.tables);
    expect(rowsOf(snapshot, "professional.students").map((row) => JSON.parse(row).full_name)).toEqual([STUDENT]);
    expect(rowsOf(snapshot, "identity.accounts")).toHaveLength(1);
    expect(JSON.parse(rowsOf(snapshot, "academic.assessments")[0]).grade).toBe(7.85);
    expect(countRows(snapshot)).toBeGreaterThanOrEqual(7);
    expect(await target.$count(sessions)).toBe(0);
    expect(JSON.stringify(snapshot)).not.toContain("token-de-sessao-ficticio");
  });

  it("inclui todas as tabelas, exceto as temporárias de login", async () => {
    const { rows } = await source.$client.query<{ name: string }>(
      `select table_schema || '.' || table_name as name from information_schema.tables
       where table_type = 'BASE TABLE' and table_schema not in ('pg_catalog', 'information_schema', 'drizzle')`,
    );
    const saved = snapshot.tables.map(({ name }) => name);
    expect(rows.map(({ name }) => name).filter((name) => !saved.includes(name)).sort()).toEqual([
      "identity.rate_limits",
      "identity.sessions",
      "identity.verifications",
    ]);
  });

  it("não abre com outra chave nem depois de alterada", async () => {
    const failure = "Não foi possível abrir a cópia";
    await expect(decryptSnapshot(content, await generateX25519Identity())).rejects.toThrow(failure);
    await expect(decryptSnapshot(content, "chave qualquer")).rejects.toThrow(failure);
    const changed = Uint8Array.from(content);
    changed[changed.length - 1] ^= 1;
    await expect(decryptSnapshot(changed, recoveryKey)).rejects.toThrow(failure);
    await expect(decryptSnapshot(content.slice(0, -20), recoveryKey)).rejects.toThrow(failure);
  });

  it("recusa banco que já tem tabelas e cópia de versão mais nova", async () => {
    await expect(restoreSnapshot(source, snapshot)).rejects.toThrow("já tem tabelas");
    const target = await createEmptyDatabase();
    await expect(restoreSnapshot(target, { ...snapshot, lastMigration: 1 })).rejects.toThrow("versão mais nova");
  });

  it("não grava dados quando o resultado difere da cópia", async () => {
    const target = await createEmptyDatabase();
    const tables = snapshot.tables.map(({ name, rows }) => ({
      name,
      rows: rows.map((row) => row.replace('"grade":7.85', '"grade":7.850')),
    }));
    await expect(restoreSnapshot(target, { ...snapshot, tables })).rejects.toThrow("não ficaram iguais");
    const { rows } = await target.$client.query("select count(*)::int as total from identity.users");
    expect(rows[0].total).toBe(0);
  });

  it("restaura cópia antiga e atualiza as tabelas depois", async () => {
    const migrations = listMigrations();
    const old = await createEmptyDatabase();
    await migrateDatabase(old, migrations.at(-2)!.when);
    await createUser(old, { name: "Conta Antiga", email: "antiga@example.com", password: "senha-de-teste-123" });
    const oldSnapshot = await readSnapshot(old);
    expect(oldSnapshot.lastMigration).toBe(migrations.at(-2)!.when);
    const target = await createEmptyDatabase();
    await restoreSnapshot(target, oldSnapshot);
    const updated = await readSnapshot(target);
    expect(updated.lastMigration).toBe(migrations.at(-1)!.when);
    expect(rowsOf(updated, "identity.users")).toEqual(rowsOf(oldSnapshot, "identity.users"));
  });
});

describe("arquivo da cópia", () => {
  it("guarda, encontra a mais nova e remove só cópias com mais de 30 dias", async () => {
    const save = (moment: string) => saveBackup(directory, Buffer.from(moment), new Date(moment));
    await save("2026-11-01T00:00:00Z");
    await save("2026-12-01T00:00:00Z");
    const latest = await save("2026-12-28T21:00:05Z");
    await writeFile(path.join(directory, "planner-antigo.age"), "não é do backup");
    expect(path.basename(latest)).toBe("planner-2026-12-28T21-00-05Z.age");
    expect(await readFile(latest, "utf8")).toBe("2026-12-28T21:00:05Z");
    expect(await findLatestBackup(directory)).toBe(latest);
    expect(await removeOldBackups(directory, new Date("2026-12-31T00:00:00Z"))).toBe(1);
    expect((await readdir(directory)).sort()).toEqual([
      "planner-2026-12-01T00-00-00Z.age",
      "planner-2026-12-28T21-00-05Z.age",
      "planner-antigo.age",
    ]);
  });

  it("só aceita pasta fora do projeto", () => {
    const project = path.resolve(__dirname, "..");
    for (const inside of [project, path.join(project, "copias"), path.join(project, "..copias")]) {
      expect(() => resolveBackupDirectory(inside)).toThrow("fora do projeto");
    }
    expect(() => resolveBackupDirectory("copias")).toThrow("caminho completo");
    const outside = path.join(tmpdir(), "copias do planner");
    expect(resolveBackupDirectory(`"${outside}"`)).toBe(outside);
  });
});
