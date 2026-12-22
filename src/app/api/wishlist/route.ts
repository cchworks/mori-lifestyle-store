import { listMyWishlistIds } from "@/features/wishlist/queries";
import { fail, ok } from "@/lib/action-result";
import { getCurrentUser } from "@/lib/auth";
import { t } from "@/lib/i18n";

/**
 * GET /api/wishlist — the signed-in member's saved product ids, for the heart
 * buttons on cached storefront pages (TanStack Query). A Route Handler because
 * it is a read; changes go through Server Actions.
 */
export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  const user = await getCurrentUser();
  if (!user) return Response.json(fail("UNAUTHENTICATED", t.favorites.loginToSave), { status: 401, headers });
  try {
    return Response.json(ok({ productIds: await listMyWishlistIds(user.id) }), { headers });
  } catch (error) {
    console.error("[wishlist] GET", error instanceof Error ? error.message : error);
    return Response.json(fail("UNKNOWN", t.favorites.errors.unknown), { status: 500, headers });
  }
}
