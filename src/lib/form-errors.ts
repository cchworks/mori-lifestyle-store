import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import type { ActionError } from "@/lib/action-result";

/**
 * Puts a failed Server Action result into the form: field errors on their
 * fields, everything else as the form-level (`root.server`) error.
 */
export function applyServerError<T extends FieldValues>(setError: UseFormSetError<T>, error: ActionError, fields: readonly Path<T>[]) {
  let placed = false;
  for (const field of fields) {
    const message = error.fieldErrors?.[field]?.[0];
    if (message) {
      setError(field, { type: "server", message });
      placed = true;
    }
  }
  if (!placed) setError("root.server", { type: error.code, message: error.message });
}
