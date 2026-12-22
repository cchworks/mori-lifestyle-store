import "server-only";

import { createClient } from "@/lib/supabase/server";

/** The caller's saved product ids, newest first (RLS: own rows only). Reads cookies: call inside <Suspense>. */
export async function listMyWishlistIds(userId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wishlist_items")
    .select("product_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(`wishlist: ${error.code} ${error.message}`);
  return data.map((r) => r.product_id);
}
