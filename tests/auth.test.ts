import { randomBytes, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, inject, it } from "vitest";
import { createDatabase } from "@/db/client";
import { createAuth } from "@/modules/identity/create-auth";
import { createUser } from "@/modules/identity/create-user";
import { accounts, sessions, users } from "@/modules/identity/schema";

const baseURL = "http://localhost:3000";
const db = createDatabase(inject("databaseUrl"));
const auth = createAuth(db, { baseURL, secret: randomBytes(32).toString("hex") });

const DAY = 24 * 60 * 60 * 1000;

let lastAddress = 0;
const nextAddress = () => `203.0.113.${++lastAddress}`;

function post(path: string, body: object, address = nextAddress()) {
  return auth.handler(
    new Request(`${baseURL}/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: baseURL, "x-forwarded-for": address },
      body: JSON.stringify(body),
    }),
  );
}

async function createTestUser() {
  const credentials = { email: `${randomUUID()}@example.com`, password: randomBytes(16).toString("hex") };
  const user = await createUser(db, { name: "Pessoa Fictícia", ...credentials });
  return { ...credentials, id: user!.id };
}

const readCookies = (response: Response) =>
  response.headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ");

afterAll(() => db.$client.end());

describe("login", () => {
  it("abre uma sessão com e-mail e senha corretos", async () => {
    const { id, email, password } = await createTestUser();
    const response = await post("/sign-in/email", { email: email.toUpperCase(), password });
    expect(response.status).toBe(200);
    expect(response.headers.getSetCookie().join()).toMatch(/HttpOnly/i);

    const session = await auth.api.getSession({ headers: new Headers({ cookie: readCookies(response) }) });
    expect(session?.user.id).toBe(id);
  });

  it("mantém o login por 400 dias e renova o prazo com o uso", async () => {
    const { id, email, password } = await createTestUser();
    const signedIn = await post("/sign-in/email", { email, password });
    const cookie = readCookies(signedIn);
    const visit = () => auth.handler(new Request(`${baseURL}/api/auth/get-session`, { headers: { cookie } }));
    const daysLeft = async () => {
      const [session] = await db.select().from(sessions).where(eq(sessions.userId, id));
      return Math.round((session.expiresAt.getTime() - Date.now()) / DAY);
    };

    expect(signedIn.headers.getSetCookie().join()).toContain("Max-Age=34560000");
    expect(await daysLeft()).toBe(400);
    expect((await visit()).headers.getSetCookie()).toEqual([]);

    await db.update(sessions).set({ expiresAt: new Date(Date.now() + 5 * DAY) }).where(eq(sessions.userId, id));
    await auth.api.getSession({ headers: new Headers({ cookie }), query: { disableRefresh: true } });
    expect(await daysLeft()).toBe(5);

    expect((await visit()).headers.getSetCookie().join()).toContain("Max-Age=34560000");
    expect(await daysLeft()).toBe(400);
  });

  it("encerra a sessão no servidor ao sair", async () => {
    const { email, password } = await createTestUser();
    const cookie = readCookies(await post("/sign-in/email", { email, password }));
    const response = await auth.handler(
      new Request(`${baseURL}/api/auth/sign-out`, { method: "POST", headers: { cookie, origin: baseURL } }),
    );
    expect(response.status).toBe(200);
    expect(await auth.api.getSession({ headers: new Headers({ cookie }) })).toBeNull();
  });

  it("responde igual para senha errada e e-mail inexistente", async () => {
    const { email } = await createTestUser();
    const wrongPassword = await post("/sign-in/email", { email, password: "senha-errada-123" });
    const unknownEmail = await post("/sign-in/email", { email: "ninguem@example.com", password: "senha-errada-123" });
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(await unknownEmail.json()).toEqual(await wrongPassword.json());
  });

  it("bloqueia a sexta tentativa em um minuto", async () => {
    const { email, password } = await createTestUser();
    const address = nextAddress();
    for (let attempt = 1; attempt <= 5; attempt++) {
      expect((await post("/sign-in/email", { email, password: "senha-errada-123" }, address)).status).toBe(401);
    }
    expect((await post("/sign-in/email", { email, password }, address)).status).toBe(429);
  });
});

describe("criação de conta", () => {
  it("recusa cadastro público", async () => {
    const email = `${randomUUID()}@example.com`;
    const response = await post("/sign-up/email", { name: "Visitante", email, password: "senha-qualquer-123" });
    expect(response.status).toBe(400);
    expect(await db.select().from(users).where(eq(users.email, email))).toEqual([]);
  });

  it("guarda somente o hash da senha", async () => {
    const { id, password } = await createTestUser();
    const [account] = await db.select().from(accounts).where(eq(accounts.userId, id));
    expect(account.password).toBeTruthy();
    expect(account.password).not.toContain(password);
  });

  it("recusa senha curta e não duplica e-mail", async () => {
    const { email, password } = await createTestUser();
    await expect(createUser(db, { name: "Pessoa", email: "curta@example.com", password: "curta" })).rejects.toThrow();
    expect(await createUser(db, { name: "Outra", email: email.toUpperCase(), password })).toBeNull();
  });
});
