import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),
  BETTER_AUTH_SECRET: z.string().min(32),
});

export function readEnv(source: NodeJS.ProcessEnv = process.env) {
  return parseEnv(envSchema, source);
}

export const readDatabaseUrl = (source: NodeJS.ProcessEnv = process.env) =>
  parseEnv(envSchema.pick({ DATABASE_URL: true }), source).DATABASE_URL;

function parseEnv<Schema extends z.ZodType>(schema: Schema, source: NodeJS.ProcessEnv): z.output<Schema> {
  const result = schema.safeParse(source);
  if (!result.success) {
    const names = result.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Variáveis de ambiente ausentes ou inválidas: ${names}`);
  }
  return result.data;
}
