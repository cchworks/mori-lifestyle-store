import { NextResponse, type NextRequest } from "next/server";
import { isKnownCategorySlug, isKnownProductSlug } from "@/features/catalog/slugs";
import { loginHref, safeNextPath } from "@/lib/safe-redirect";
import { updateSession } from "@/lib/supabase/update-session";

/**
 * Next.js 16 Proxy (formerly Middleware), Node.js runtime. In order:
 * 1. Refresh the Supabase session (cookies) once per request.
 * 2. Route guards — UX only; RLS and the per-request checks in pages /
 *    Server Actions remain the security boundary.
 *    /admin is not advertised: anyone who is not an admin gets the 404 page.
 * 3. Real 404 status for unknown product / category slugs (with Cache
 *    Components the page shell is already streaming when `notFound()` runs).
 */

/** Signed-in area; signed-out visitors go to /login?next=… */
const PROTECTED_PREFIXES = ["/account", "/checkout"];
/** Pages that make no sense when signed in. (/reset-password needs the recovery session, so it is not here.) */
const GUEST_ONLY = new Set(["/login", "/register", "/forgot-password"]);

const matchesPrefix = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

function safeDecode(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null; // malformed escape sequence, e.g. "%E0%A4%A"
  }
}

async function isUnknownCatalogSlug(pathname: string): Promise<boolean> {
  const parts = pathname.split("/");
  if (parts.length !== 3 || (parts[1] !== "products" && parts[1] !== "categories")) return false;
  const slug = safeDecode(parts[2] ?? "");
  if (slug == null) return true;
  return parts[1] === "products" ? !(await isKnownProductSlug(slug)) : !(await isKnownCategorySlug(slug));
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const { response, userId, carry, isAdmin } = await updateSession(request);

  if (matchesPrefix(pathname, "/admin") && !(userId && (await isAdmin()))) {
    return carry(NextResponse.rewrite(new URL("/_unknown", request.url)));
  }

  if (!userId && PROTECTED_PREFIXES.some((p) => matchesPrefix(pathname, p))) {
    return carry(NextResponse.redirect(new URL(loginHref(`${pathname}${search}`), request.url)));
  }

  if (userId && GUEST_ONLY.has(pathname)) {
    const next = safeNextPath(request.nextUrl.searchParams.get("next"));
    return carry(NextResponse.redirect(new URL(next, request.url)));
  }

  if (await isUnknownCatalogSlug(pathname)) {
    // No route matches this path, so Next.js renders the not-found page with a 404 status.
    return carry(NextResponse.rewrite(new URL("/_unknown", request.url)));
  }

  return response;
}

export const config = {
  // Everything except build assets, image optimisation and static files.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|txt|xml|webmanifest)$).*)"],
};
