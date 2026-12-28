import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const envPath = path.join(root, ".env.local");

const randomSecret = () => randomBytes(32).toString("base64url");

export function loadLocalEnv() {
  if (!existsSync(envPath)) {
    const content = readFileSync(path.join(root, ".env.example"), "utf8")
      .replace(/^BETTER_AUTH_SECRET=$/m, `BETTER_AUTH_SECRET=${randomSecret()}`)
      .replace(/^DEV_USER_PASSWORD=$/m, `DEV_USER_PASSWORD=${randomSecret()}`);
    writeFileSync(envPath, content, { flag: "wx" });
    console.log("Arquivo .env.local criado com segredos aleatórios.");
  }
  process.loadEnvFile(envPath);
}
