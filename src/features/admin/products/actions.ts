"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { CATALOG_TAG } from "@/features/catalog/queries";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getAdminUser } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { PRODUCT_IMAGES_BUCKET } from "@/lib/supabase/storage";
import { fromAdminDbError, type AdminErrorCode } from "../errors";
import {
  addImageSchema,
  MAX_IMAGES,
  productFormSchema,
  productIdSchema,
  productStatusSchema,
  reorderImagesSchema,
  toSavePayload,
  updateAltSchema,
} from "./schemas";

/**
 * Admin product mutations. Every action re-checks the admin on the server
 * (getAdminUser → is_admin() in Postgres); the RPCs and RLS check again.
 * The storefront catalog cache (tag `catalog`) is refreshed after each change.
 */

type Result<T> = Promise<ActionResult<T, AdminErrorCode>>;

const forbidden = () => fail("FORBIDDEN" as const, t.admin.errors.forbidden);
const invalid = (error?: z.ZodError) =>
  fail("INVALID_INPUT" as const, t.admin.errors.invalidInput, error ? (z.flattenError(error).fieldErrors as Record<string, string[]>) : undefined);

function dbFail(where: string, error: { code?: string; message: string }) {
  const mapped = fromAdminDbError(where, error);
  return fail(mapped.code, mapped.message);
}

/** Create (productId null) or update a product with all of its variants, in one DB transaction. */
export async function saveProductAction(productId: string | null, input: unknown): Result<{ id: string }> {
  if (productId !== null && !productIdSchema.safeParse(productId).success) return invalid();
  const parsed = productFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await getAdminUser())) return forbidden();

  const supabase = await createClient();
  const { p_product, p_variants } = toSavePayload(parsed.data);
  const { data, error } = await supabase.rpc("admin_save_product", {
    // A new product has no id yet; the SQL function treats null as "create".
    p_product_id: productId as string,
    p_product,
    p_variants,
  });
  if (error) {
    const mapped = fromAdminDbError("admin_save_product", error);
    if (mapped.code === "SLUG_TAKEN") return fail(mapped.code, mapped.message, { slug: [mapped.message] });
    return fail(mapped.code, mapped.message);
  }
  updateTag(CATALOG_TAG);
  return ok({ id: data });
}

export async function setProductStatusAction(input: unknown): Result<null> {
  const parsed = z.object({ productId: productIdSchema, status: productStatusSchema }).safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await getAdminUser())) return forbidden();

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_product_status", { p_product_id: parsed.data.productId, p_status: parsed.data.status });
  if (error) {
    if (error.message === "MORI_INVALID_VARIANTS") return fail("INVALID_VARIANTS", t.admin.products.errors.noActiveVariant);
    return dbFail("admin_set_product_status", error);
  }
  updateTag(CATALOG_TAG);
  return ok(null);
}

/** Hard delete (only never-ordered products), then remove its files from Storage. */
export async function deleteProductAction(input: unknown): Result<null> {
  const parsed = z.object({ productId: productIdSchema }).safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await getAdminUser())) return forbidden();

  const supabase = await createClient();
  const { data: paths, error } = await supabase.rpc("admin_delete_product", { p_product_id: parsed.data.productId });
  if (error) return dbFail("admin_delete_product", error);
  if (paths.length) {
    const { error: storageError } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(paths);
    if (storageError) console.error("[admin] remove product files", storageError.message);
  }
  updateTag(CATALOG_TAG);
  return ok(null);
}

/** Records a file the admin's browser has just uploaded to Storage (RLS: admin only). */
export async function addProductImageAction(input: unknown): Result<{ id: string }> {
  const parsed = addImageSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await getAdminUser())) return forbidden();

  const supabase = await createClient();
  const { productId, storagePath, alt, width, height } = parsed.data;
  const { data: existing, error: countError } = await supabase.from("product_images").select("sort_order").eq("product_id", productId);
  if (countError) return dbFail("count images", countError);
  if (existing.length >= MAX_IMAGES) {
    await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([storagePath]);
    return fail("INVALID_INPUT", t.admin.products.media.limit(MAX_IMAGES));
  }
  const sortOrder = existing.reduce((n, r) => Math.max(n, r.sort_order + 1), 0);
  const { data, error } = await supabase
    .from("product_images")
    .insert({ product_id: productId, storage_path: storagePath, alt_text: alt, width, height, sort_order: sortOrder })
    .select("id")
    .single();
  if (error) {
    await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([storagePath]);
    return dbFail("insert image", error);
  }
  updateTag(CATALOG_TAG);
  return ok({ id: data.id });
}

export async function updateImageAltAction(input: unknown): Result<null> {
  const parsed = updateAltSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await getAdminUser())) return forbidden();

  const supabase = await createClient();
  const { data, error } = await supabase.from("product_images").update({ alt_text: parsed.data.alt }).eq("id", parsed.data.imageId).select("id");
  if (error) return dbFail("update alt", error);
  if (data.length === 0) return fail("NOT_FOUND", t.admin.errors.notFound);
  updateTag(CATALOG_TAG);
  return ok(null);
}

/** Saves a new order; the first image becomes the cover. */
export async function reorderImagesAction(input: unknown): Result<null> {
  const parsed = reorderImagesSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await getAdminUser())) return forbidden();

  const supabase = await createClient();
  const { productId, imageIds } = parsed.data;
  const { data: current, error } = await supabase.from("product_images").select("id").eq("product_id", productId);
  if (error) return dbFail("list images", error);
  const known = new Set(current.map((r) => r.id));
  if (imageIds.length !== known.size || !imageIds.every((id) => known.has(id))) return invalid();

  const results = await Promise.all(
    imageIds.map((id, index) => supabase.from("product_images").update({ sort_order: index }).eq("id", id).eq("product_id", productId)),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) return dbFail("reorder images", failed.error);
  updateTag(CATALOG_TAG);
  return ok(null);
}

export async function deleteImageAction(input: unknown): Result<null> {
  const parsed = z.object({ imageId: z.uuid() }).safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await getAdminUser())) return forbidden();

  const supabase = await createClient();
  const { data, error } = await supabase.from("product_images").delete().eq("id", parsed.data.imageId).select("storage_path");
  if (error) return dbFail("delete image", error);
  if (data.length === 0) return fail("NOT_FOUND", t.admin.errors.notFound);
  const { error: storageError } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(data.map((r) => r.storage_path));
  if (storageError) console.error("[admin] remove image file", storageError.message);
  updateTag(CATALOG_TAG);
  return ok(null);
}
