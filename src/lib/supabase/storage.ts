import { getPublicEnv } from "@/lib/env";

export const PRODUCT_IMAGES_BUCKET = "product-images";

/** Public URL of a file in the public product-images bucket (no request, no key). */
export function productImageUrl(storagePath: string): string {
  const base = getPublicEnv().NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, "");
  const path = storagePath.split("/").map(encodeURIComponent).join("/");
  return `${base}/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/${path}`;
}
