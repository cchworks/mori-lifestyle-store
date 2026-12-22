import { readFileSync, writeFileSync } from "node:fs";

/** Written by global-setup, read by the specs and global-teardown. Git-ignored. */
export const STATE_FILE = "e2e/.state.json";

export interface TestUser {
  id: string;
  email: string;
  name: string;
}

export interface E2EState {
  tag: string;
  password: string;
  customerA: TestUser;
  customerB: TestUser;
  admin: TestUser;
  /** A seeded, active, single-variant product with stock (used for cart / checkout / wishlist). */
  product: { id: string; slug: string; name: string; variantId: string; price: number };
  /** Customer B's pending order: customer A must never be able to read it. */
  otherOrder: { id: string; number: string };
}

export const readState = (): E2EState => JSON.parse(readFileSync(STATE_FILE, "utf8")) as E2EState;
export const writeState = (state: E2EState) => writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));

/**
 * Lazy view of the state: spec files may be loaded before global-setup has
 * written it, so read on property access (inside tests), never at import time.
 */
export const state: E2EState = new Proxy({} as E2EState, {
  get: (_target, key) => readState()[key as keyof E2EState],
});
