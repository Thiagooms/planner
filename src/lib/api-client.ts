type ErrorBody = { error?: { code: string; message: string; details?: unknown } };

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function callApi<Result = void>(method: string, path: string, body?: unknown): Promise<Result> {
  const response = await fetch(`/api/${path}`, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => {
    throw new ApiError("network", "Sem conexão. Nada foi salvo. Tente de novo.");
  });
  if (response.status === 401) window.location.reload();
  if (response.status === 204) return undefined as Result;

  const payload = (await response.json().catch(() => ({}))) as ErrorBody & { data?: Result };
  if (!response.ok) {
    const { code = "unknown", message = "Não foi possível concluir. Tente de novo.", details } = payload.error ?? {};
    throw new ApiError(code, message, details);
  }
  return payload.data as Result;
}

export const errorMessage = (error: unknown) =>
  error instanceof ApiError ? error.message : "Não foi possível concluir. Tente de novo.";
