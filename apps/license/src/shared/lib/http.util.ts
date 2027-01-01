import type * as z from "zod";

/** Every body of this service is a few fields. */
const MAX_BODY_BYTES = 4096;

export function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, { headers: { "cache-control": "no-store", }, status, });
}

/** The body as `schema` wants it, or the answer that refuses it. */
export async function parseJsonBody<Schema extends z.ZodType>(
  request: Request,
  schema: Schema
): Promise<{ data: z.output<Schema>; ok: true } | { ok: false; response: Response }> {
  const bytes = await request.arrayBuffer();

  if (bytes.byteLength > MAX_BODY_BYTES) return { ok: false, response: jsonResponse({ error: "BODY_TOO_LARGE", }, 413), };
  let json: unknown;

  try {
    json = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return { ok: false, response: jsonResponse({ error: "INVALID_JSON", }, 400), };
  }
  const parsed = schema.safeParse(json);

  if (parsed.success) return { data: parsed.data, ok: true, };
  const issues = parsed.error.issues.map(({ message, path, }) => ({ message, path: path.join("."), }));

  return { ok: false, response: jsonResponse({ error: "INVALID_INPUT", issues, }, 400), };
}
