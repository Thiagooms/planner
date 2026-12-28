import "server-only";
import { readEnv } from "@/config/env";
import { db } from "@/db";
import { createAuth } from "./create-auth";

const env = readEnv();

export const auth = createAuth(db, {
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
});
