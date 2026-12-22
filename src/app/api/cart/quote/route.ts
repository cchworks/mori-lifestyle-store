import { getCartQuote } from "@/features/cart/server/get-cart-quote";
import { fail } from "@/lib/action-result";
import { t } from "@/lib/i18n";

/**
 * POST /api/cart/quote — prices the guest cart on the server.
 * A Route Handler, not a Server Action: it is a read that TanStack Query may
 * run in parallel with mutations (Server Actions are dispatched one at a time).
 * Body: { items: [{ variantId, quantity }] } — any client-side price is ignored.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(fail("INVALID_INPUT", t.cart.errors.invalid), { status: 400 });
  }

  const result = await getCartQuote(body);
  return Response.json(result, {
    status: result.ok ? 200 : 400,
    headers: { "Cache-Control": "no-store" },
  });
}
