"use server";

import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getCurrentUser } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { pendingWishlistSchema, setWishlistItemSchema } from "./schemas";

export type WishlistErrorCode = "INVALID_INPUT" | "UNAUTHENTICATED" | "NOT_FOUND" | "LIMIT_REACHED" | "UNKNOWN";

/** RLS refuses products the member cannot see (draft, archived, inactive category): 42501. */
function mapError(where: string, error: { code?: string; message: string }) {
  if (error.message.includes("MORI_WISHLIST_LIMIT")) return fail("LIMIT_REACHED" as const, t.favorites.errors.limit);
  if (error.code === "42501" || error.code === "23503") return fail("NOT_FOUND" as const, t.favorites.errors.notFound);
  console.error(`[wishlist] ${where}`, error.code, error.message);
  return fail("UNKNOWN" as const, t.favorites.errors.unknown);
}

/**
 * Saves or removes one product for the signed-in member. The user id always
 * comes from the session; RLS limits rows to the caller and to visible products.
 */
export async function setWishlistItemAction(input: unknown): Promise<ActionResult<{ productId: string; saved: boolean }, WishlistErrorCode>> {
  const parsed = setWishlistItemSchema.safeParse(input);
  if (!parsed.success) return fail("INVALID_INPUT", t.favorites.errors.invalid);
  const user = await getCurrentUser();
  if (!user) return fail("UNAUTHENTICATED", t.favorites.loginToSave);

  const { productId, saved } = parsed.data;
  const supabase = await createClient();
  const { error } = saved
    ? await supabase.from("wishlist_items").upsert({ user_id: user.id, product_id: productId }, { onConflict: "user_id,product_id", ignoreDuplicates: true })
    : await supabase.from("wishlist_items").delete().eq("user_id", user.id).eq("product_id", productId);
  if (error) return mapError(saved ? "save" : "remove", error);
  return ok({ productId, saved });
}

/**
 * Saves the products a visitor tapped before signing in (FR-WISH-01: finish the
 * action after login). Products that are no longer visible are skipped.
 */
export async function savePendingWishlistAction(input: unknown): Promise<ActionResult<{ saved: number }, WishlistErrorCode>> {
  const parsed = pendingWishlistSchema.safeParse(input);
  if (!parsed.success) return fail("INVALID_INPUT", t.favorites.errors.invalid);
  const user = await getCurrentUser();
  if (!user) return fail("UNAUTHENTICATED", t.favorites.loginToSave);

  const ids = [...new Set(parsed.data)];
  if (ids.length === 0) return ok({ saved: 0 });
  const supabase = await createClient();
  // RLS on products returns only those the member may save; one bad id must not fail the batch.
  const visible = await supabase.from("products").select("id").in("id", ids).eq("status", "active");
  if (visible.error) return mapError("pending lookup", visible.error);
  const rows = visible.data.map((p) => ({ user_id: user.id, product_id: p.id }));
  if (rows.length === 0) return ok({ saved: 0 });
  const { error } = await supabase.from("wishlist_items").upsert(rows, { onConflict: "user_id,product_id", ignoreDuplicates: true });
  if (error) return mapError("pending save", error);
  return ok({ saved: rows.length });
}
