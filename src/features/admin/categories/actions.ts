"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { CATALOG_TAG } from "@/features/catalog/queries";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getAdminUser } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { fromAdminDbError, type AdminErrorCode } from "../errors";
import { categoryFormSchema, categoryIdSchema, moveCategorySchema, setCategoryActiveSchema, toCategoryPayload } from "./schemas";

/**
 * Admin category mutations: getAdminUser() here, private.assert_admin() in each
 * RPC. The storefront catalog cache (tag `catalog`) is refreshed after each change.
 */
type Result<T> = Promise<ActionResult<T, AdminErrorCode>>;

const forbidden = () => fail("FORBIDDEN" as const, t.admin.errors.forbidden);
const invalid = (error?: z.ZodError) =>
  fail("INVALID_INPUT" as const, t.admin.errors.invalidInput, error ? (z.flattenError(error).fieldErrors as Record<string, string[]>) : undefined);

function dbFail(where: string, error: { code?: string; message: string }) {
  const mapped = fromAdminDbError(where, error);
  return fail(mapped.code, mapped.message);
}

/** Create (categoryId null) or update a category. */
export async function saveCategoryAction(categoryId: string | null, input: unknown): Result<{ id: string }> {
  if (categoryId !== null && !categoryIdSchema.safeParse(categoryId).success) return invalid();
  const parsed = categoryFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await getAdminUser())) return forbidden();

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_save_category", {
    // A new category has no id yet; the SQL function treats null as "create".
    p_category_id: categoryId as string,
    p_category: toCategoryPayload(parsed.data),
  });
  if (error) {
    const mapped = fromAdminDbError("admin_save_category", error);
    if (mapped.code === "SLUG_TAKEN") {
      const message = t.admin.categories.validation.slugTaken;
      return fail(mapped.code, message, { slug: [message] });
    }
    return fail(mapped.code, mapped.message);
  }
  updateTag(CATALOG_TAG);
  return ok({ id: data });
}

/** Show or hide a category without opening the form. */
export async function setCategoryActiveAction(input: unknown): Result<null> {
  const parsed = setCategoryActiveSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await getAdminUser())) return forbidden();

  const supabase = await createClient();
  const { data: c, error: readError } = await supabase
    .from("categories")
    .select("slug, name, name_jp, icon_key, tint, description")
    .eq("id", parsed.data.categoryId)
    .maybeSingle();
  if (readError) return dbFail("read category", readError);
  if (!c) return fail("NOT_FOUND", t.admin.errors.notFound);

  const { error } = await supabase.rpc("admin_save_category", {
    p_category_id: parsed.data.categoryId,
    p_category: { ...c, is_active: parsed.data.isActive },
  });
  if (error) return dbFail("admin_save_category", error);
  updateTag(CATALOG_TAG);
  return ok(null);
}

/** Moves one category up or down. The full order is read here, so the client sends no list. */
export async function moveCategoryAction(input: unknown): Result<null> {
  const parsed = moveCategorySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await getAdminUser())) return forbidden();

  const supabase = await createClient();
  const { data, error } = await supabase.from("categories").select("id").order("sort_order").order("name");
  if (error) return dbFail("list categories", error);
  const ids = data.map((r) => r.id);
  const from = ids.indexOf(parsed.data.categoryId);
  if (from === -1) return fail("NOT_FOUND", t.admin.errors.notFound);
  const to = parsed.data.direction === "up" ? from - 1 : from + 1;
  if (to < 0 || to >= ids.length) return ok(null);
  [ids[from], ids[to]] = [ids[to] as string, ids[from] as string];

  const { error: reorderError } = await supabase.rpc("admin_reorder_categories", { p_ids: ids });
  if (reorderError) return dbFail("admin_reorder_categories", reorderError);
  updateTag(CATALOG_TAG);
  return ok(null);
}

export async function deleteCategoryAction(input: unknown): Result<null> {
  const parsed = z.object({ categoryId: categoryIdSchema }).safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await getAdminUser())) return forbidden();

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_delete_category", { p_category_id: parsed.data.categoryId });
  if (error) return dbFail("admin_delete_category", error);
  updateTag(CATALOG_TAG);
  return ok(null);
}
