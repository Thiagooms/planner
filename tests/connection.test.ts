import { describe, expect, it } from "vitest";
import { isLocalDatabase, isPooledDatabase, secureConnectionString } from "@/db/connection";

const NEON = "postgresql://user:secret@ep-test-123.sa-east-1.aws.neon.tech/neondb";
const sslModeOf = (connectionString: string) =>
  new URL(secureConnectionString(connectionString)).searchParams.get("sslmode");

describe("conexão com o banco", () => {
  it("exige a verificação completa do certificado fora do computador", () => {
    expect(sslModeOf(NEON)).toBe("verify-full");
    expect(sslModeOf(`${NEON}?sslmode=require&channel_binding=require`)).toBe("verify-full");
    expect(sslModeOf(`${NEON}?sslmode=disable`)).toBe("verify-full");
    expect(sslModeOf("postgres://planner:planner@localhost:5434/planner")).toBeNull();
  });

  it("não confunde endereços parecidos com o banco local", () => {
    expect(isLocalDatabase(new URL("postgres://user@127.0.0.1:5434/planner"))).toBe(true);
    expect(isLocalDatabase(new URL("postgres://user@localhost.example.com/planner"))).toBe(false);
  });

  it("reconhece a conexão compartilhada do Neon", () => {
    expect(isPooledDatabase(new URL(NEON))).toBe(false);
    expect(isPooledDatabase(new URL(NEON.replace("ep-test-123", "ep-test-123-pooler")))).toBe(true);
  });
});
