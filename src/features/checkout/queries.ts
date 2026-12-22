import "server-only";

import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { SavedAddress } from "./types";

export const ADDRESS_COLUMNS = "id, recipient_name, phone, postal_code, city, district, address_line1, is_default";

export function toSavedAddress(row: {
  id: string;
  recipient_name: string;
  phone: string;
  postal_code: string;
  city: string;
  district: string;
  address_line1: string;
  is_default: boolean;
}): SavedAddress {
  return {
    id: row.id,
    recipientName: row.recipient_name,
    phone: row.phone,
    postalCode: row.postal_code,
    city: row.city,
    district: row.district,
    addressLine: row.address_line1,
    isDefault: row.is_default,
  };
}

/** The signed-in member's address book, default first (RLS: own rows only). */
export async function listMyAddresses(): Promise<SavedAddress[]> {
  await requireUser("/checkout");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("addresses")
    .select(ADDRESS_COLUMNS)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true });
  if (error) throw new Error(`addresses: ${error.code} ${error.message}`);
  return data.map(toSavedAddress);
}

/** Prefill for the pickup form (profile name / phone). */
export async function getCheckoutContact(): Promise<{ name: string; phone: string }> {
  const user = await requireUser("/checkout");
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("display_name, phone").eq("id", user.id).maybeSingle();
  return { name: data?.display_name ?? "", phone: data?.phone ?? "" };
}
