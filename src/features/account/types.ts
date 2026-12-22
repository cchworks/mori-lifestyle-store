import type { Database } from "@/types/database";

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

/** What the account UI needs — narrower than the row (no role, no avatar path). */
export interface Profile {
  id: string;
  email: string | null;
  displayName: string;
  phone: string | null;
  createdAt: string;
}

export function toProfile(row: Pick<ProfileRow, "id" | "display_name" | "phone" | "created_at">, email: string | null): Profile {
  return { id: row.id, email, displayName: row.display_name, phone: row.phone, createdAt: row.created_at };
}
