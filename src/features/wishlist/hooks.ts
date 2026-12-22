"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/action-result";
import { t } from "@/lib/i18n";
import { savePendingWishlistAction, setWishlistItemAction } from "./actions";
import { pendingWishlistSchema } from "./schemas";
import { useWishlistViewer } from "./viewer";

export const wishlistKeys = {
  all: ["wishlist"] as const,
  ids: (userId: string) => ["wishlist", userId] as const,
};

/** Expected failure from the wishlist API; `message` is user-facing copy. */
export class WishlistRequestError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "WishlistRequestError";
  }
}

async function fetchWishlistIds(signal?: AbortSignal): Promise<string[]> {
  const res = await fetch("/api/wishlist", { signal, cache: "no-store" });
  const body = (await res.json().catch(() => null)) as ActionResult<{ productIds: string[] }> | null;
  if (!body) throw new WishlistRequestError("NETWORK", t.favorites.errors.unknown);
  if (!body.ok) throw new WishlistRequestError(body.error.code, body.error.message);
  return body.data.productIds;
}

/**
 * The member's saved product ids (server data → TanStack Query). Signed-out
 * visitors make no request at all. `ready` is false until we know.
 */
export function useWishlist() {
  const userId = useWishlistViewer((s) => s.userId);
  const query = useQuery({
    queryKey: wishlistKeys.ids(userId ?? ""),
    queryFn: ({ signal }) => fetchWishlistIds(signal),
    enabled: typeof userId === "string",
    staleTime: 60_000,
  });
  const ids = query.data ?? [];
  return { userId, ids, ready: userId === null || query.isSuccess, has: (productId: string) => ids.includes(productId) };
}

export function useSetWishlistItem() {
  const queryClient = useQueryClient();
  const userId = useWishlistViewer((s) => s.userId);
  const key = wishlistKeys.ids(userId ?? "");
  return useMutation({
    mutationFn: async (vars: { productId: string; saved: boolean; name: string }) => {
      const result = await setWishlistItemAction({ productId: vars.productId, saved: vars.saved });
      if (!result.ok) throw new WishlistRequestError(result.error.code, result.error.message);
      return result.data;
    },
    // Optimistic: the heart fills at once; a failure puts it back.
    onMutate: async ({ productId, saved }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<string[]>(key);
      queryClient.setQueryData<string[]>(key, (ids = []) => (saved ? [productId, ...ids.filter((id) => id !== productId)] : ids.filter((id) => id !== productId)));
      return { previous };
    },
    onSuccess: (data, { name }) => {
      toast({ title: data.saved ? t.favorites.savedToast : t.favorites.removedToast, description: name, tone: "info" });
    },
    onError: (error, _vars, context) => {
      queryClient.setQueryData(key, context?.previous);
      toast({ tone: "error", title: error instanceof WishlistRequestError ? error.message : t.favorites.errors.unknown });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

/* ---------- Picked before signing in (FR-WISH-01) ---------- */

const PENDING_KEY = "mori-wishlist-pending";
/** The browser-only wishlist of earlier versions; imported once after login. */
const LEGACY_KEY = "mori-wishlist";

function readList(key: string, pick: (raw: unknown) => unknown): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = pendingWishlistSchema.safeParse(pick(JSON.parse(raw)));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

const readPending = () => readList(PENDING_KEY, (raw) => raw);
const readLegacy = () =>
  readList(LEGACY_KEY, (raw) => (raw && typeof raw === "object" && "state" in raw && raw.state && typeof raw.state === "object" && "ids" in raw.state ? raw.state.ids : []));

export function addPendingWishlistItem(productId: string) {
  const ids = [...new Set([...readPending(), productId])].slice(-100);
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(ids));
  } catch {
    // Storage full or blocked: the member can tap the heart again after login.
  }
}

/** Mounted once (Header): after login, saves what was picked while signed out. */
export function useWishlistPendingSync() {
  const userId = useWishlistViewer((s) => s.userId);
  const queryClient = useQueryClient();
  const running = useRef(false);

  useEffect(() => {
    if (typeof userId !== "string" || running.current) return;
    const ids = [...new Set([...readPending(), ...readLegacy()])];
    if (ids.length === 0) return;
    running.current = true;
    void savePendingWishlistAction(ids)
      .then((result) => {
        if (!result.ok) return;
        localStorage.removeItem(PENDING_KEY);
        localStorage.removeItem(LEGACY_KEY);
        void queryClient.invalidateQueries({ queryKey: wishlistKeys.ids(userId) });
        if (result.data.saved > 0) toast({ tone: "info", title: t.favorites.pendingSavedToast(result.data.saved) });
      })
      .finally(() => {
        running.current = false;
      });
  }, [userId, queryClient]);
}
