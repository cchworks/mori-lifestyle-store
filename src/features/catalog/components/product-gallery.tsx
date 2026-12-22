"use client";

import { useState } from "react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ProductDetail } from "../types";
import { ProductMedia } from "./product-media";

interface ProductGalleryProps {
  product: Pick<ProductDetail, "tint" | "art" | "images" | "name">;
  dimmed?: boolean;
  /** Badges etc. drawn over the main frame */
  children?: React.ReactNode;
}

/** Product page gallery: the 4:5 frame plus thumbnails when there is more than one photo. */
export function ProductGallery({ product, dimmed, children }: ProductGalleryProps) {
  const images = product.images ?? [];
  const [index, setIndex] = useState(0);
  const current = images[index] ?? null;

  return (
    <div className="flex flex-col gap-3">
      <ProductMedia product={product} image={current} radius="xl" dimmed={dimmed} sizes="(min-width: 768px) 50vw, 100vw" priority>
        {children}
      </ProductMedia>
      {images.length > 1 && (
        <ul className="grid grid-cols-5 gap-2" aria-label={t.pdp.gallery}>
          {images.map((image, i) => (
            <li key={image.id}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={t.pdp.showImage(i + 1, images.length)}
                aria-current={i === index ? "true" : undefined}
                className={cn(
                  "block w-full overflow-hidden rounded-md border-2 transition-colors",
                  i === index ? "border-primary" : "border-transparent hover:border-ink-400",
                )}
              >
                <ProductMedia product={product} image={image} radius="md" sizes="96px" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
