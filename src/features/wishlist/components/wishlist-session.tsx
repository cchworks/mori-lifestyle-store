import { getCurrentUser } from "@/lib/auth";
import { WishlistViewer } from "./wishlist-viewer";

/** Reads the session, so it sits in its own <Suspense> (the page shell stays static). */
export async function WishlistSession() {
  const user = await getCurrentUser();
  return <WishlistViewer userId={user?.id ?? null} />;
}
