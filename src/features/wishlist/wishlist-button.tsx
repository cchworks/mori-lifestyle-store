"use client";

import { AnimatePresence, m } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "@/components/ui/toast";
import { t } from "@/lib/i18n";
import { loginHref } from "@/lib/safe-redirect";
import { cn } from "@/lib/utils";
import { addPendingWishlistItem, useSetWishlistItem, useWishlist } from "./hooks";

const WISHLIST_PATH = "/account/wishlist";

const PARTICLES = [0, 60, 120, 180, 240, 300];

/**
 * Heart button (FR-PDP-07 / FR-WISH-01). Saved state lives in the member's
 * account; a signed-out visitor is sent to login and the product is saved
 * right after (useWishlistPendingSync).
 */
export function WishlistButton({ productId, productName, className }: { productId: string; productName: string; className?: string }) {
  const router = useRouter();
  const { userId, has } = useWishlist();
  const setItem = useSetWishlistItem();
  const saved = has(productId);
  const [burst, setBurst] = useState(0);

  const onClick = () => {
    if (userId === undefined) return; // session not known yet (streams in right after the shell)
    if (userId === null) {
      addPendingWishlistItem(productId);
      toast({ tone: "info", title: t.favorites.loginToSave, description: productName });
      router.push(loginHref(`${window.location.pathname}${window.location.search}`));
      return;
    }
    if (!saved) setBurst((b) => b + 1);
    setItem.mutate(
      { productId, saved: !saved, name: productName },
      { onSuccess: () => window.location.pathname === WISHLIST_PATH && router.refresh() },
    );
  };

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? t.favorites.remove(productName) : t.favorites.save(productName)}
      onClick={onClick}
      className={cn(
        "relative grid size-10 place-items-center rounded-full bg-surface/90 text-fg shadow-soft backdrop-blur-sm transition-colors hover:bg-surface hover:text-primary",
        className,
      )}
    >
      <m.svg
        viewBox="0 0 24 22"
        aria-hidden
        className={cn("size-5 stroke-current", saved ? "fill-sakura-500 text-sakura-600" : "fill-transparent")}
        strokeWidth={2.2}
        strokeLinejoin="round"
        animate={saved ? { scale: [1, 1.35, 0.9, 1] } : { scale: 1 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
      >
        <path d="M12 20 C4 14 1.5 10.5 1.5 6.8 C1.5 3.8 3.9 1.5 6.7 1.5 C8.8 1.5 10.8 2.7 12 4.5 C13.2 2.7 15.2 1.5 17.3 1.5 C20.1 1.5 22.5 3.8 22.5 6.8 C22.5 10.5 20 14 12 20 Z" />
      </m.svg>
      <AnimatePresence>
        {burst > 0 && saved && (
          <span key={burst} aria-hidden className="pointer-events-none absolute inset-0">
            {PARTICLES.map((deg) => (
              <m.span
                key={deg}
                className="absolute top-1/2 left-1/2 size-1.5 rounded-full bg-sakura-400"
                initial={{ x: "-50%", y: "-50%", opacity: 1, scale: 1 }}
                animate={{
                  x: `calc(-50% + ${Math.cos((deg * Math.PI) / 180) * 20}px)`,
                  y: `calc(-50% + ${Math.sin((deg * Math.PI) / 180) * 20}px)`,
                  opacity: 0,
                  scale: 0.4,
                }}
                transition={{ duration: 0.5, ease: "easeOut" }}
              />
            ))}
          </span>
        )}
      </AnimatePresence>
    </button>
  );
}
