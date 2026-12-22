"use client";

import { create } from "zustand";

/**
 * Who is browsing, as far as the wishlist is concerned: `undefined` until the
 * server has told us (WishlistSession streams in), then a user id or null.
 * Sign-in / sign-out re-render the layout, which updates this and so re-keys
 * the wishlist query: one member's hearts never show for another.
 */
export const useWishlistViewer = create<{ userId: string | null | undefined }>()(() => ({ userId: undefined }));
