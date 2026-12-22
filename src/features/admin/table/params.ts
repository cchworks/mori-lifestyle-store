import { z } from "zod";

export const ADMIN_PAGE_SIZE = 20;

/** Free-text search: trimmed, capped, never throws (bad input → no search). */
export const adminSearchSchema = z
  .string()
  .trim()
  .max(60)
  .catch("")
  .transform((v) => v);

export const adminPageSchema = z.coerce.number().int().min(1).max(1000).catch(1);

/**
 * PostgREST `or=(…)` / `ilike` filters treat , ( ) * % \ specially. Strip them
 * from user input before building a pattern, so search cannot alter the query.
 */
export function toIlikePattern(q: string): string | null {
  const cleaned = q.replace(/[,()*%\\:"']/g, " ").replace(/\s+/g, " ").trim();
  return cleaned ? `%${cleaned}%` : null;
}

export function pageRange(page: number, size = ADMIN_PAGE_SIZE): { from: number; to: number } {
  const from = (page - 1) * size;
  return { from, to: from + size - 1 };
}

export const pageCount = (total: number, size = ADMIN_PAGE_SIZE) => Math.max(1, Math.ceil(total / size));
