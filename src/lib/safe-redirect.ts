/**
 * `?next=` values are user input. Only same-site relative paths are allowed
 * (start with a single "/", no "//" or "/\" which browsers treat as another host,
 * no control characters). Anything else falls back.
 */
export function safeNextPath(value: unknown, fallback = "/account"): string {
  if (typeof value !== "string" || value.length === 0 || value.length > 512) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return fallback;

  try {
    const url = new URL(value, "http://placeholder.invalid");
    if (url.origin !== "http://placeholder.invalid") return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

/** Builds `/login?next=…` for a protected path. */
export function loginHref(next?: string): string {
  const safe = next ? safeNextPath(next, "") : "";
  return safe && safe !== "/" ? `/login?next=${encodeURIComponent(safe)}` : "/login";
}
