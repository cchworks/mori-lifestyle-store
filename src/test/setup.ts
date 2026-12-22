import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Tests never reach Supabase: the catalog source is replaced with the in-memory
// mock built from mock-data.ts (the same file the DB seed is generated from).
vi.mock("@/features/catalog/source", () => import("@/features/catalog/source.mock"));

afterEach(() => {
  cleanup();
});
