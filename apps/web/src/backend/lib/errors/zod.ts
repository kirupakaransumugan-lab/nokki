import type { z, ZodTypeAny } from "zod";
import { ServiceError } from "./service-error";

/** Validates input with a Zod schema; on failure throws a 400 with the first message per field. */
export function parseOrThrow<S extends ZodTypeAny>(schema: S, input: unknown): z.output<S> {
  const parsed = schema.safeParse(input);
  if (parsed.success) return parsed.data;
  const fieldErrors: Record<string, string> = {};
  for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0] ?? "form")] ??= issue.message;
  throw new ServiceError(400, "Please fix the highlighted fields.", fieldErrors);
}
