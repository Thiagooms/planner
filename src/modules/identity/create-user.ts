import { hashPassword } from "better-auth/crypto";
import { z } from "zod";
import type { Database } from "@/db/client";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "./password-policy";
import { accounts, users } from "./schema";

const newUserSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome."),
  email: z.string().trim().toLowerCase().pipe(z.email("E-mail inválido.")),
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, `A senha precisa de pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`)
    .max(PASSWORD_MAX_LENGTH, `A senha aceita até ${PASSWORD_MAX_LENGTH} caracteres.`),
});

export type NewUser = z.input<typeof newUserSchema>;

export async function createUser(db: Database, input: NewUser) {
  const { name, email, password } = newUserSchema.parse(input);
  const passwordHash = await hashPassword(password);

  return db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({ name, email, emailVerified: true })
      .onConflictDoNothing({ target: users.email })
      .returning({ id: users.id });
    if (!user) return null;
    await tx.insert(accounts).values({
      userId: user.id,
      accountId: user.id,
      providerId: "credential",
      password: passwordHash,
    });
    return user;
  });
}
