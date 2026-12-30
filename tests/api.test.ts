import { afterAll, beforeAll, beforeEach, describe, expect, inject, it, vi } from "vitest";
import { createDatabase, type Database } from "@/db/client";
import { addDays, todayInSaoPaulo, weekdayOf } from "@/lib/calendar";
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
    import("@/app/api/professional/sessions/[ref]/record/route"),
    import("@/app/api/professional/graded-activities/[activityId]/route"),
    import("@/app/api/professional/students/[studentId]/history/route"),
    import("@/app/api/professional/students/[studentId]/plan/route"),
    import("@/app/api/professional/students/[studentId]/plan/topics/route"),
    import("@/app/api/professional/students/[studentId]/plan/gaps/[ref]/route"),
    import("@/app/api/professional/sessions/[ref]/materials/route"),
    import("@/app/api/professional/materials/[materialId]/route"),
    import("@/app/api/academic/todos/route"),
    import("@/app/api/academic/todos/[todoId]/route"),
  ]);

const daysUntilTuesday = () => ((9 - weekdayOf(todayInSaoPaulo())) % 7) + 7;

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

  it("registra a monitoria e mostra o histórico", async () => {
    const [studentsRoute, , sessions, , , , record, activity, history] = routes;
    const create = async (response: Promise<Response>) => (await (await response).json()).data;
    const student = await create(studentsRoute.POST(request("POST", { fullName: "Ana Fictícia" }), context({})));
    const body = { date: "2026-03-03", hour: 16, kind: "makeup", studentIds: [student.id], content: "Past simple" };
    const { ref } = await create(sessions.POST(request("POST", body), context({})));

    const put = (input: object) => record.PUT(request("PUT", input), context({ ref }));
    expect((await put({ outcome: "missed", workedContent: "Algo" })).status).toBe(422);
    expect((await put({ outcome: "completed", absentStudentIds: [student.id] })).status).toBe(422);
    const activities = [{ studentId: student.id, kind: "exam", status: "pending" }];
    const saved = await create(put({ outcome: "completed", activities }));
    const activityId = saved.record.activities[0].id;
    const change = request("PATCH", { status: "delivered", supportScore: "8" });
    expect((await activity.PATCH(change, context({ activityId }))).status).toBe(200);

    const { data } = await (await history.GET(request("GET"), context({ studentId: student.id }))).json();
    expect(data.student.fullName).toBe("Ana Fictícia");
    expect(data.entries).toMatchObject([
      { ref, workedContent: "Past simple", activities: [{ status: "delivered", supportScore: "8" }] },
    ]);
    expect((await record.DELETE(request("DELETE"), context({ ref }))).status).toBe(204);
  });

  it("monta o plano, empurra e anexa materiais", async () => {
    const [studentsRoute, , sessions, , , , , , , plan, topics, gap, materials, material] = routes;
    const read = async (response: Promise<Response>) => (await (await response).json()).data;
    const { id: studentId } = await read(studentsRoute.POST(request("POST", { fullName: "Ana Fictícia" }), context({})));
    const body = { date: addDays(todayInSaoPaulo(), daysUntilTuesday()), hour: 16, kind: "makeup", studentIds: [studentId] };
    const { ref } = await read(sessions.POST(request("POST", body), context({})));

    expect((await topics.POST(request("POST", { titles: ["A", " "] }), context({ studentId }))).status).toBe(422);
    expect((await topics.POST(request("POST", { titles: ["A"] }), context({ studentId }))).status).toBe(201);
    expect((await gap.PUT(request("PUT", {}), context({ studentId, ref }))).status).toBe(204);
    expect(await read(plan.GET(request("GET"), context({ studentId })))).toMatchObject({
      slots: [{ status: "skipped" }],
      undated: [{ title: "A" }],
    });
    expect((await gap.DELETE(request("DELETE"), context({ studentId, ref }))).status).toBe(204);

    const attach = (input: object) => materials.POST(request("POST", input), context({ ref }));
    for (const url of ["javascript:alert(1)", "ftp://example.com", "example.com", "data:text/html,x"]) {
      expect((await attach({ label: "Link", url })).status).toBe(422);
    }
    const { id: materialId } = await read(attach({ label: "Texto", url: "https://example.com/a?b=1" }));
    const changed = material.PATCH(request("PATCH", { isReady: true }), context({ materialId }));
    expect(await read(changed)).toMatchObject({ isReady: true, url: "https://example.com/a?b=1" });
    expect((await material.DELETE(request("DELETE"), context({ materialId }))).status).toBe(204);
  });

  it("devolve bloqueio e conteúdo do plano excluídos", async () => {
    const [studentsRoute, , , , , blocks, , , , plan, topics] = routes;
    const [block, topic] = await Promise.all([
      import("@/app/api/professional/blocks/[blockId]/route"),
      import("@/app/api/professional/plan-topics/[topicId]/route"),
    ]);
    const read = async (response: Promise<Response>) => (await (await response).json()).data;
    const period = { date: "2026-03-03", startHour: 16, endHour: 17, reason: null };
    const { id: blockId } = await read(blocks.POST(request("POST", period), context({})));
    expect((await block.DELETE(request("DELETE"), context({ blockId }))).status).toBe(204);
    expect((await block.PUT(request("PUT", period), context({ blockId }))).status).toBe(200);
    expect((await block.PUT(request("PUT", period), context({ blockId }))).status).toBe(409);

    const { id: studentId } = await read(studentsRoute.POST(request("POST", { fullName: "Ana Fictícia" }), context({})));
    const added = await read(topics.POST(request("POST", { titles: ["A", "B"] }), context({ studentId })));
    const topicId = added.undated[0].id;
    expect((await topic.DELETE(request("DELETE"), context({ topicId }))).status).toBe(204);
    const restored = topic.PUT(request("PUT", { studentId, title: "A", position: 1 }), context({ topicId }));
    expect((await restored).status).toBe(204);
    expect(await read(plan.GET(request("GET"), context({ studentId })))).toMatchObject({
      undated: [{ title: "A" }, { title: "B" }],
    });
  });

  it("cria e conclui pendência do Acadêmico", async () => {
    const [todos, todo] = routes.slice(-2) as [(typeof routes)[14], (typeof routes)[15]];
    const created = await todos.POST(request("POST", { text: "Ler", dueOn: "2026-03-03" }), context({}));
    expect(created.status).toBe(201);
    const untimed = todos.POST(request("POST", { text: "Ler", startMinute: 840 }), context({}));
    expect((await untimed).status).toBe(422);
    const { id: todoId } = (await created.json()).data;
    expect((await todo.PATCH(request("PATCH", { isDone: true }), context({ todoId }))).status).toBe(200);
    expect((await todo.DELETE(request("DELETE"), context({ todoId }))).status).toBe(204);
  });

  it("monta o semestre pela API do Acadêmico", async () => {
    const [semesters, semester, semesterCourses, course, periods, period, assessments, assessment] = await Promise.all([
      import("@/app/api/academic/semesters/route"),
      import("@/app/api/academic/semesters/[semesterId]/route"),
      import("@/app/api/academic/semesters/[semesterId]/courses/route"),
      import("@/app/api/academic/courses/[courseId]/route"),
      import("@/app/api/academic/semesters/[semesterId]/no-class-periods/route"),
      import("@/app/api/academic/no-class-periods/[periodId]/route"),
      import("@/app/api/academic/assessments/route"),
      import("@/app/api/academic/assessments/[assessmentId]/route"),
    ]);
    const idOf = async (response: Response) => {
      expect(response.status).toBe(201);
      return (await response.json()).data.id as string;
    };
    const term = { name: "2026.1", startsOn: "2026-03-02", endsOn: "2026-07-10" };
    const semesterId = await idOf(await semesters.POST(request("POST", term), context({})));
    expect((await semesters.POST(request("POST", term), context({}))).status).toBe(409);
    expect((await semester.PUT(request("PUT", { ...term, name: "2026" }), context({ semesterId }))).status).toBe(200);

    const body = { name: "Didática", code: "DID", hue: "moss" };
    const courseId = await idOf(await semesterCourses.POST(request("POST", body), context({ semesterId })));
    expect((await course.PUT(request("PUT", { ...body, code: "" }), context({ courseId }))).status).toBe(422);
    const recess = { startsOn: "2026-04-03", endsOn: "2026-04-03" };
    const periodId = await idOf(await periods.POST(request("POST", recess), context({ semesterId })));
    expect((await period.DELETE(request("DELETE"), context({ periodId }))).status).toBe(204);

    const exam = { courseId, kind: "exam", title: "Prova 1", date: "2026-04-10" };
    const assessmentId = await idOf(await assessments.POST(request("POST", exam), context({})));
    const done = assessment.PATCH(request("PATCH", { status: "completed" }), context({ assessmentId }));
    expect((await done).status).toBe(200);
    const [courseAbsences, absence] = await Promise.all([
      import("@/app/api/academic/courses/[courseId]/absences/route"),
      import("@/app/api/academic/absences/[absenceId]/route"),
    ]);
    const missed = { date: "2026-03-02", classCount: 2 };
    const absenceId = await idOf(await courseAbsences.POST(request("POST", missed), context({ courseId })));
    expect((await courseAbsences.POST(request("POST", missed), context({ courseId }))).status).toBe(409);
    expect((await absence.DELETE(request("DELETE"), context({ absenceId }))).status).toBe(204);

    const [studyBlocks, studyBlock] = await Promise.all([
      import("@/app/api/academic/study-blocks/route"),
      import("@/app/api/academic/study-blocks/[studyBlockId]/route"),
    ]);
    const study = { courseId, assessmentId, date: "2026-04-09", startMinute: 840, endMinute: 900 };
    const reserve = (input: object) => studyBlocks.POST(request("POST", input), context({}));
    const studyBlockId = await idOf(await reserve(study));
    expect((await reserve(study)).status).toBe(409);
    expect((await reserve({ ...study, startMinute: 900 })).status).toBe(422);
    const change = (input: object) => studyBlock.PATCH(request("PATCH", input), context({ studyBlockId }));
    expect((await change({ endMinute: 910 })).status).toBe(200);
    expect((await change({ endMinute: 830 })).status).toBe(422);

    const deleted = await assessment.DELETE(request("DELETE"), context({ assessmentId }));
    expect((await deleted.json()).data).toEqual({ studyBlockIds: [studyBlockId] });
    expect((await studyBlock.DELETE(request("DELETE"), context({ studyBlockId }))).status).toBe(204);
    expect((await course.DELETE(request("DELETE"), context({ courseId }))).status).toBe(204);
    expect((await semester.DELETE(request("DELETE"), context({ semesterId }))).status).toBe(204);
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
