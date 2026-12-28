import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import type { Database } from "@/db/client";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "./password-policy";
import { accounts, rateLimits, sessions, users, verifications } from "./schema";

const DAY_IN_SECONDS = 24 * 60 * 60;
const LONGEST_BROWSER_COOKIE = 400 * DAY_IN_SECONDS;

type AuthSettings = { baseURL: string; secret: string };

export function createAuth(db: Database, settings: AuthSettings) {
  return betterAuth({
    ...settings,
    database: drizzleAdapter(db, {
      provider: "pg",
      transaction: true,
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
        rateLimit: rateLimits,
      },
    }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
    },
    session: { expiresIn: LONGEST_BROWSER_COOKIE, updateAge: DAY_IN_SECONDS },
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: { "/sign-in/email": { window: 60, max: 5 } },
    },
    advanced: { database: { generateId: "uuid" } },
    telemetry: { enabled: false },
  });
}
