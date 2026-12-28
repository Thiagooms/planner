import "server-only";
import { z } from "zod";
import { pt } from "zod/locales";
import { DomainError, type DomainErrorCode } from "@/lib/domain-error";
import { getCurrentUser } from "@/modules/identity/session";

z.config(pt());

type RouteContext<Params> = { params: Promise<Params> };
type Handler<Params> = (input: { request: Request; params: Params; userId: string }) => Promise<unknown>;

const STATUS_BY_CODE: Partial<Record<DomainErrorCode, number>> = {
  not_found: 404,
  participant_required: 422,
  invalid_attendance: 422,
  invalid_time: 422,
};

export function apiRoute<Params = object>(handler: Handler<Params>, successStatus = 200) {
  return async (request: Request, context: RouteContext<Params>) => {
    try {
      const user = await getCurrentUser();
      if (!user) return failure(401, "unauthenticated", "Entre para continuar.");
      const result = await handler({ request, params: await context.params, userId: user.id });
      return result === undefined
        ? new Response(null, { status: 204 })
        : Response.json({ data: result }, { status: successStatus });
    } catch (error) {
      return toFailure(error);
    }
  };
}

export async function readBody<Schema extends z.ZodType>(request: Request, schema: Schema): Promise<z.output<Schema>> {
  const body: unknown = await request.json().catch(() => {
    throw new InvalidBodyError();
  });
  return schema.parse(body);
}

class InvalidBodyError extends Error {}

function toFailure(error: unknown) {
  if (error instanceof InvalidBodyError) return failure(400, "invalid_json", "O corpo precisa ser um JSON válido.");
  if (error instanceof z.ZodError) {
    const fields = error.issues.map(({ path, message }) => ({ field: path.join("."), message }));
    return failure(422, "invalid_input", "Confira os campos informados.", { fields });
  }
  if (error instanceof DomainError) {
    return failure(STATUS_BY_CODE[error.code] ?? 409, error.code, error.message, error.details);
  }
  console.error("Falha inesperada na API", describeSafely(error));
  return failure(500, "internal_error", "Algo deu errado. Tente de novo em instantes.");
}

function describeSafely(error: unknown) {
  const cause = error instanceof Error ? error.cause : undefined;
  const databaseCode = cause instanceof Error && "code" in cause ? cause.code : undefined;
  return { type: error instanceof Error ? error.constructor.name : typeof error, databaseCode };
}

const failure = (status: number, code: string, message: string, details?: unknown) =>
  Response.json({ error: { code, message, details } }, { status });
