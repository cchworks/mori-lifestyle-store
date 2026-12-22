/**
 * Return shape of every Server Action / mutation endpoint (CLAUDE.md conventions).
 * Expected failures (validation, stock) are values; only unexpected errors throw.
 */
export interface ActionError<Code extends string = string> {
  code: Code;
  message: string;
  fieldErrors?: Record<string, string[]>;
}

export type ActionResult<T, Code extends string = string> =
  | { ok: true; data: T }
  | { ok: false; error: ActionError<Code> };

export function ok<T>(data: T): { ok: true; data: T } {
  return { ok: true, data };
}

export function fail<Code extends string>(
  code: Code,
  message: string,
  fieldErrors?: Record<string, string[]>,
): { ok: false; error: ActionError<Code> } {
  return { ok: false, error: { code, message, ...(fieldErrors ? { fieldErrors } : {}) } };
}
