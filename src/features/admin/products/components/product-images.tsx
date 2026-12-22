"use client";

import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { createClient } from "@/lib/supabase/client";
import { PRODUCT_IMAGES_BUCKET } from "@/lib/supabase/storage";
import { t } from "@/lib/i18n";
import { AdminCard } from "../../shell/admin-page";
import { addProductImageAction, deleteImageAction, reorderImagesAction, updateImageAltAction } from "../actions";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_IMAGES } from "../schemas";
import type { AdminImage } from "../types";

const m = t.admin.products.media;

type ImageType = keyof typeof IMAGE_TYPES;
const isImageType = (type: string): type is ImageType => type in IMAGE_TYPES;

/** Natural size of a picked file, read in the browser (null if it cannot be decoded). */
async function readSize(file: File): Promise<{ width: number; height: number } | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return null;
  }
}

interface ProductImagesProps {
  productId: string;
  productName: string;
  images: AdminImage[];
}

/**
 * Upload goes straight from the browser to Supabase Storage (bucket policies allow
 * admins only), then addProductImageAction re-checks the admin and records the row.
 */
export function ProductImages({ productId, productName, images }: ProductImagesProps) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [isPending, startTransition] = useTransition();
  const busy = progress !== null || isPending;
  const remaining = MAX_IMAGES - images.length;

  const run = (task: () => Promise<{ ok: boolean; error?: { message: string } }>, success: string) =>
    startTransition(async () => {
      const result = await task();
      if (result.ok) {
        toast({ tone: "success", title: success });
        router.refresh();
      } else {
        toast({ tone: "error", title: result.error?.message ?? t.admin.errors.unknown });
      }
    });

  async function upload(files: File[]) {
    if (files.length === 0) return;
    if (files.length > remaining) {
      toast({ tone: "error", title: m.limit(MAX_IMAGES) });
      return;
    }
    const supabase = createClient();
    let added = 0;
    setProgress({ done: 0, total: files.length });
    for (const [index, file] of files.entries()) {
      setProgress({ done: index + 1, total: files.length });
      if (!isImageType(file.type)) {
        toast({ tone: "error", title: m.badType(file.name) });
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        toast({ tone: "error", title: m.tooLarge(file.name) });
        continue;
      }
      const size = await readSize(file);
      const storagePath = `${productId}/${crypto.randomUUID()}.${IMAGE_TYPES[file.type]}`;
      const { error } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).upload(storagePath, file, { contentType: file.type, upsert: false });
      if (error) {
        toast({ tone: "error", title: m.uploadFailed(file.name) });
        continue;
      }
      const result = await addProductImageAction({ productId, storagePath, alt: productName.slice(0, 120), width: size?.width ?? null, height: size?.height ?? null });
      if (!result.ok) {
        toast({ tone: "error", title: result.error.message });
        continue;
      }
      added += 1;
    }
    setProgress(null);
    if (added > 0) {
      toast({ tone: "success", title: m.added(added) });
      router.refresh();
    }
  }

  const move = (from: number, to: number) => {
    const ids = images.map((img) => img.id);
    const [id] = ids.splice(from, 1);
    if (!id) return;
    ids.splice(to, 0, id);
    run(() => reorderImagesAction({ productId, imageIds: ids }), t.admin.products.toast.imagesReordered);
  };

  return (
    <AdminCard
      title={t.admin.products.form.sections.media}
      actions={
        <>
          <input
            ref={fileInput}
            type="file"
            accept={Object.keys(IMAGE_TYPES).join(",")}
            multiple
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              void upload(files);
            }}
          />
          <Button type="button" variant="secondary" size="sm" disabled={busy || remaining <= 0} loading={progress !== null} onClick={() => fileInput.current?.click()}>
            <ImagePlus aria-hidden />
            {m.upload}
          </Button>
        </>
      }
    >
      <p className="text-body-sm text-fg-muted">{m.hint}</p>
      {progress && (
        <p role="status" className="text-body-sm font-bold text-fg">
          {m.uploading(progress.done, progress.total)}
        </p>
      )}

      {images.length === 0 ? (
        <p className="rounded-lg border-2 border-dashed border-line px-4 py-8 text-center text-body-sm text-fg-muted">{m.empty}</p>
      ) : (
        <ol className="grid grid-cols-1 gap-3 2xl:grid-cols-2">
          {images.map((img, i) => (
            <li key={img.id} className="flex gap-3 rounded-lg border-2 border-line p-3">
              <div className="relative aspect-4/5 w-20 shrink-0 overflow-hidden rounded-md bg-surface-sunken">
                <Image src={img.url} alt={img.alt} fill sizes="80px" className="object-cover" />
                {i === 0 && (
                  <Badge tone="ink" size="sm" className="absolute top-1 left-1">
                    {m.cover}
                  </Badge>
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <AltEditor key={img.alt} index={i} image={img} disabled={busy} onSave={(alt) => run(() => updateImageAltAction({ imageId: img.id, alt }), t.admin.products.toast.altSaved)} />
                <div className="mt-auto flex items-center gap-1">
                  <IconButton type="button" size="icon-sm" label={m.moveUp(i + 1)} disabled={busy || i === 0} onClick={() => move(i, i - 1)}>
                    <ArrowUp aria-hidden />
                  </IconButton>
                  <IconButton type="button" size="icon-sm" label={m.moveDown(i + 1)} disabled={busy || i === images.length - 1} onClick={() => move(i, i + 1)}>
                    <ArrowDown aria-hidden />
                  </IconButton>
                  <IconButton
                    type="button"
                    size="icon-sm"
                    label={m.remove(i + 1)}
                    className="ml-auto text-danger"
                    disabled={busy}
                    onClick={() => run(() => deleteImageAction({ imageId: img.id }), t.admin.products.toast.imageRemoved)}
                  >
                    <Trash2 aria-hidden />
                  </IconButton>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </AdminCard>
  );
}

function AltEditor({ index, image, disabled, onSave }: { index: number; image: AdminImage; disabled: boolean; onSave: (alt: string) => void }) {
  const [value, setValue] = useState(image.alt);
  const trimmed = value.trim();
  const changed = trimmed !== image.alt;
  const id = `alt-${image.id}`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-caption font-bold text-fg-strong">
        {m.alt}
        <span className="sr-only">{` ${index + 1}`}</span>
      </label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={value}
          maxLength={120}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (changed && trimmed) onSave(trimmed);
            }
          }}
          className="h-10 text-body-sm"
          aria-describedby={`${id}-hint`}
        />
        <Button type="button" size="sm" variant="secondary" disabled={disabled || !changed || !trimmed} onClick={() => onSave(trimmed)}>
          {m.saveAlt}
        </Button>
      </div>
      <p id={`${id}-hint`} className="sr-only">
        {m.altHint}
      </p>
    </div>
  );
}
