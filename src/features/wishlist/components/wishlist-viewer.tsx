"use client";

import { useEffect } from "react";
import { useWishlistViewer } from "../viewer";

/** Hands the verified user id (from the server) to the wishlist hooks. Renders nothing. */
export function WishlistViewer({ userId }: { userId: string | null }) {
  useEffect(() => {
    useWishlistViewer.setState({ userId });
  }, [userId]);
  return null;
}
