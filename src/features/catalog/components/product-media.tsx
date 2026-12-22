import Image from "next/image";
import { ProductArt } from "@/components/illustrations/product-art";
import { cn } from "@/lib/utils";
import type { MediaTint, ProductImage, ProductSummary } from "../types";

export const tintBg: Record<MediaTint, string> = {
  sakura: "bg-sakura-100",
  matcha: "bg-matcha-100",
  sora: "bg-sora-100",
  yuzu: "bg-yuzu-100",
  fuji: "bg-fuji-100",
  momo: "bg-momo-100",
  mochi: "bg-mochi-200",
};

interface ProductMediaProps {
  product: Pick<ProductSummary, "tint" | "art"> & { images?: Pick<ProductImage, "url" | "alt">[] };
  /** Show this photo instead of the cover (product gallery) */
  image?: Pick<ProductImage, "url" | "alt"> | null;
  /** `sizes` for the photo; defaults suit grid cards */
  sizes?: string;
  /** Load the photo eagerly (above the fold) */
  priority?: boolean;
  /** Rounded size preset */
  radius?: "md" | "lg" | "xl";
  dimmed?: boolean;
  className?: string;
  children?: React.ReactNode;
}

/**
 * The single media frame for every product image in the store.
 * Fixed 4:5 ratio (portrait suits lifestyle products and fits 2 columns on
 * mobile) — swapping in real photos later keeps every grid aligned.
 */
export function ProductMedia({
  product,
  image,
  sizes = "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw",
  priority,
  radius = "lg",
  dimmed,
  className,
  children,
}: ProductMediaProps) {
  const photo = image === undefined ? product.images?.[0] : image;
  return (
    <div
      className={cn(
        "relative aspect-4/5 overflow-hidden",
        { md: "rounded-md", lg: "rounded-lg", xl: "rounded-xl" }[radius],
        tintBg[product.tint],
        className,
      )}
    >
      {photo ? (
        <Image
          src={photo.url}
          alt={photo.alt}
          fill
          sizes={sizes}
          priority={priority}
          className={cn(
            "object-cover transition-transform duration-500 ease-soft group-hover:scale-[1.04]",
            dimmed && "opacity-60 grayscale-[0.6]",
          )}
        />
      ) : (
        <>
          {/* soft paper texture */}
          <div aria-hidden className="bg-dots absolute inset-0 opacity-40" />
          <div
            className={cn(
              "absolute inset-[6%] transition-transform duration-500 ease-soft group-hover:-rotate-2 group-hover:scale-[1.04]",
              dimmed && "opacity-60 grayscale-[0.6]",
            )}
          >
            <ProductArt {...product.art} />
          </div>
        </>
      )}
      {children}
    </div>
  );
}
