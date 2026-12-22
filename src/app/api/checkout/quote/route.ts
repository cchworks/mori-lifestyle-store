import { getCheckoutQuote } from "@/features/checkout/server/quote";
import { fail } from "@/lib/action-result";
import { getCurrentUser } from "@/lib/auth";
import { t } from "@/lib/i18n";

/**
 * POST /api/checkout/quote — prices the checkout in Postgres (quote_checkout)
 * for the signed-in member: lines, coupon, shipping and total.
 * A Route Handler (a read that may run alongside mutations), like /api/cart/quote.
 * Body: { items: [{ variantId, quantity }], shippingMethod, couponCode? }.
 */
export async function POST(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (!(await getCurrentUser())) {
    return Response.json(fail("SESSION_EXPIRED", t.checkout.errors.sessionExpired), { status: 401, headers });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(fail("INVALID_INPUT", t.checkout.errors.invalidInput), { status: 400, headers });
  }

  const result = await getCheckoutQuote(body);
  const status = result.ok ? 200 : result.error.code === "UNKNOWN" ? 500 : result.error.code === "SESSION_EXPIRED" ? 401 : 400;
  return Response.json(result, { status, headers });
}
