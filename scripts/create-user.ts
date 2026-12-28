import { createDatabase } from "@/db/client";
import { isLocalDatabase } from "@/db/connection";
import { createUser } from "@/modules/identity/create-user";
import { PASSWORD_MIN_LENGTH } from "@/modules/identity/password-policy";
import { ensureLocalDatabase } from "./local-database";
import { migrateDatabase } from "./migrate-database";
import { askInTerminal, isConfirmed, readTargetDatabase, runCommand } from "./target-database";

const askAccount = (target: URL) =>
  askInTerminal(target, async (prompter) => {
    const name = await prompter.ask("Nome: ");
    const email = await prompter.ask("E-mail: ");
    const password = await prompter.askHidden(`Senha, com pelo menos ${PASSWORD_MIN_LENGTH} caracteres (não aparece): `);
    if (password !== (await prompter.askHidden("Repita a senha: "))) throw new Error("As senhas não são iguais.");
    const confirmation = await prompter.ask(`Criar a conta de ${email.trim()} em ${target.hostname}? (s/n) `);
    return isConfirmed(confirmation) ? { name, email, password } : null;
  });

runCommand(async () => {
  const target = readTargetDatabase();
  const account = await askAccount(target);
  if (!account) return null;

  const localDatabase = isLocalDatabase(target) ? await ensureLocalDatabase(target) : null;
  const db = createDatabase(target.href);
  try {
    if (isLocalDatabase(target)) await migrateDatabase(db);
    const user = await createUser(db, account);
    if (!user) throw new Error("Já existe uma conta com esse e-mail. Nada foi alterado.");
    return "Conta criada. Já dá para entrar com esse e-mail e senha.";
  } finally {
    await db.$client.end();
    await localDatabase?.stop();
  }
});
