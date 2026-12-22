"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import { useEffect, useState } from "react";
import { Toaster } from "@/components/ui/toast";
import { CART_STORAGE_KEY, useCartStore } from "@/features/cart/store";

/**
 * - TanStack Query holds server data fetched from the client (cart quote, wishlist ids).
 * - LazyMotion + domAnimation keeps Framer Motion's bundle small (`m.*` components only).
 * - reducedMotion="user" makes every motion animation honour prefers-reduced-motion.
 */
export function AppProviders({ children }: { children: React.ReactNode }) {
  // One client per browser session (not module scope: avoids sharing between requests on the server).
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: 1, refetchOnWindowFocus: true },
          mutations: { retry: 0 },
        },
      }),
  );

  useEffect(() => {
    // Persisted stores skip SSR hydration; load localStorage once on the client.
    void useCartStore.persist.rehydrate();

    // Keep the cart identical across tabs: another tab wrote localStorage → reload it here.
    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_STORAGE_KEY) void useCartStore.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user">
          {children}
          <Toaster />
        </MotionConfig>
      </LazyMotion>
    </QueryClientProvider>
  );
}
