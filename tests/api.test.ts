import { afterAll, beforeAll, beforeEach, describe, expect, inject, it, vi } from "vitest";
import { createDatabase, type Database } from "@/db/client";
import { createTeacher } from "./support/professional";

const state = vi.hoisted(() => ({ db: undefined as unknown, user: null as { id: string; name: string } | null }));
vi.mock("@/db", () => ({
  get db() {
    return state.db;
  },
}));
vi.mock("@/modules/identity/session", () => ({ getCurrentUser: async () => state.user }));

const load = () =>
  Promise.all([
    import("@/app/api/professional/students/route"),
    import("@/app/api/professional/students/[studentId]/route"),
    import("@/app/api/professional/sessions/route"),
    import("@/app/api/professional/sessions/[ref]/route"),
    import("@/app/api/professional/agenda/week/route"),
    import("@/app/api/professional/blocks/route"),
  ]);

const db: Database = createDatabase(inject("databaseUrl"));
let routes: Awaited<ReturnType<typeof load>>;

const request = (method: string, body?: unknown, query = "") =>
  new Request(`http://localhost/api${query}`, { method, body: typeof body === "string" ? body : JSON.stringify(body) });
const context = <Params>(params: Params) => ({ params: Promise.resolve(params) });

beforeAll(async () => {
  routes = await load();
});

beforeEach(async () => {
  state.db = db;
  state.user = { id: await createTeacher(db), name: "Professor Fictício" };
});

afterAll(() => db.$client.end());

describe("API do módulo profissional", () => {
  it("cadastra aluno, marca monitoria e mostra a semana", async () => {
    const [studentsRoute, , sessions, , week] = routes;
    const created = await studentsRoute.POST(request("POST", { fullName: "  Ana Fictícia  " }), context({}));
    expect(created.status).toBe(201);
    const student = (await created.json()).data;
    expect(student.fullName).toBe("Ana Fictícia");

    const body = { date: "2026-03-03", hour: 16, kind: "makeup", studentIds: [student.id, student.id] };
    expect((await sessions.POST(request("POST", body), context({}))).status).toBe(201);
    const conflict = await sessions.POST(request("POST", body), context({}));
    expect(conflict.status).toBe(409);
    expect((await conflict.json()).error.code).toBe("slot_taken");

    const { data } = await (await week.GET(request("GET", undefined, "?date=2026-03-03"), context({}))).json();
    expect(data[1].slots[0]).toMatchObject({ status: "busy", session: { students: [{ fullName: "Ana Fictícia" }] } });
  });

  it("responde 401 sem sessão", async () => {
    state.user = null;
    const response = await routes[0].GET(request("GET"), context({}));
    expect(response.status).toBe(401);
  });

  it("recusa entrada inválida sem gravar", async () => {
    const [studentsRoute, student, sessions, session, week, blocks] = routes;
    const invalid = [
      studentsRoute.POST(request("POST", { fullName: " " }), context({})),
      studentsRoute.POST(request("POST", { fullName: "Ana", userId: "outro" }), context({})),
      student.PATCH(request("PATCH", {}), context({ studentId: crypto.randomUUID() })),
      student.DELETE(request("DELETE"), context({ studentId: "1" })),
      sessions.POST(request("POST", { date: "2026-02-30", hour: 16, kind: "makeup" }), context({})),
      session.PATCH(request("PATCH", { hour: 17 }), context({ ref: "x_y" })),
      week.GET(request("GET", undefined, "?date=ontem"), context({})),
      blocks.POST(request("POST", { date: "2026-03-03", startHour: 18, endHour: 17 }), context({})),
    ];
    expect((await Promise.all(invalid)).map(({ status }) => status)).toEqual(invalid.map(() => 422));
    expect((await studentsRoute.POST(request("POST", "{"), context({}))).status).toBe(400);
    expect((await (await studentsRoute.GET(request("GET"), context({}))).json()).data).toEqual([]);
  });

  it("não expõe nome de aluno em erro nem em log", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    state.user = { id: crypto.randomUUID(), name: "Conta inexistente" };
    const response = await routes[0].POST(request("POST", { fullName: "Nome Sigiloso" }), context({}));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("Sigiloso");
    expect(log).toHaveBeenCalledOnce();
    expect(JSON.stringify(log.mock.calls)).not.toContain("Sigiloso");
    expect(JSON.stringify(log.mock.calls)).toContain("23503");
    log.mockRestore();
  });
});
