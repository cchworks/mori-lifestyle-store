"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { Button, IconButton } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Checkbox, FormField, Input, Select, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { ProductMedia } from "@/features/catalog/components/product-media";
import type { MediaTint } from "@/features/catalog/types";
import { applyServerError } from "@/lib/form-errors";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { AdminCard } from "../../shell/admin-page";
import { saveProductAction } from "../actions";
import {
  ART_KINDS,
  ART_TONES,
  MAX_VARIANTS,
  MEDIA_TINTS,
  PRODUCT_STATUSES,
  productFormSchema,
  type ProductForm as ProductFormValues,
  type ProductFormInput,
} from "../schemas";
import type { AdminProduct, CategoryOption } from "../types";

const p = t.admin.products;
const f = p.form;

const blankVariant = (isDefault: boolean): ProductFormInput["variants"][number] => ({
  id: "",
  name: isDefault ? f.defaultVariantName : "",
  sku: "",
  price: "",
  compareAtPrice: "",
  stock: "0",
  isDefault,
  isActive: true,
});

function toDefaults(product: AdminProduct | null, categories: CategoryOption[]): ProductFormInput {
  if (!product) {
    return {
      name: "",
      slug: "",
      categoryId: categories[0]?.id ?? "",
      status: "draft",
      shortDescription: "",
      description: "",
      featuresText: "",
      specs: [],
      optionName: "",
      tagNew: true,
      tagBestseller: false,
      featuredRank: "",
      tint: "sakura",
      artKind: "mug",
      artTone: "sakura",
      variants: [blankVariant(true)],
    };
  }
  const pick = <T extends string>(list: readonly T[], value: string, fallback: T): T => (list as readonly string[]).includes(value) ? (value as T) : fallback;
  return {
    name: product.name,
    slug: product.slug,
    categoryId: product.categoryId,
    status: product.status,
    shortDescription: product.shortDescription,
    description: product.description,
    featuresText: product.features.join("\n"),
    specs: product.specs,
    optionName: product.optionName,
    tagNew: product.tags.includes("new"),
    tagBestseller: product.tags.includes("bestseller"),
    featuredRank: product.featuredRank == null ? "" : String(product.featuredRank),
    tint: pick(MEDIA_TINTS, product.tint, "sakura"),
    artKind: pick(ART_KINDS, product.art.kind, "mug"),
    artTone: pick(ART_TONES, product.art.tone, "sakura"),
    variants: product.variants.map((v) => ({
      id: v.id,
      name: v.name,
      sku: v.sku,
      price: String(v.price),
      compareAtPrice: v.compareAtPrice == null ? "" : String(v.compareAtPrice),
      stock: String(v.stock),
      isDefault: v.isDefault,
      isActive: v.isActive,
    })),
  };
}

const FLAT_FIELDS = ["name", "slug", "categoryId", "status", "shortDescription", "description", "featuresText", "optionName", "featuredRank"] as const;

interface ProductFormProps {
  product: AdminProduct | null;
  categories: CategoryOption[];
  /** Image manager (edit only), rendered between sections */
  media?: React.ReactNode;
}

/** Create / edit a product with its variants. Validated here and again in saveProductAction. */
export function ProductForm({ product, categories, media }: ProductFormProps) {
  const router = useRouter();
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    getValues,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProductFormInput, unknown, ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: toDefaults(product, categories),
  });
  const variants = useFieldArray({ control, name: "variants", keyName: "fieldKey" });
  const specs = useFieldArray({ control, name: "specs", keyName: "fieldKey" });
  const watched = useWatch({ control, name: ["tint", "artKind", "artTone", "variants"] });
  const [tint, artKind, artTone, variantValues] = watched;

  // The action re-parses the raw form input with the same schema (validate twice),
  // so send what the admin typed, not the transformed output.
  const onSubmit = handleSubmit(async () => {
    const raw = getValues();
    const result = await saveProductAction(product?.id ?? null, raw);
    if (!result.ok) {
      applyServerError(setError, result.error, FLAT_FIELDS);
      toast({ tone: "error", title: result.error.message });
      return;
    }
    if (!product) {
      toast({ tone: "success", title: p.toast.created, description: p.toast.createdBody });
      router.replace(`/admin/products/${result.data.id}`);
      return;
    }
    toast({ tone: "success", title: p.toast.saved });
    reset(raw);
    router.refresh();
  }, onInvalid);

  const makeDefault = (index: number) => {
    (variantValues ?? []).forEach((_, i) => setValue(`variants.${i}.isDefault`, i === index, { shouldDirty: true }));
    setValue(`variants.${index}.isActive`, true, { shouldDirty: true });
  };

  const variantsError = errors.variants?.root?.message ?? errors.variants?.message;

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      {errors.root?.server && <FormAlert>{errors.root.server.message}</FormAlert>}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-6">
          <AdminCard title={f.sections.basic}>
            <FormField label={f.name} error={errors.name?.message} required>
              {(field) => <Input {...field} {...register("name")} maxLength={120} />}
            </FormField>
            <FormField label={f.slug} hint={f.slugHint} error={errors.slug?.message} required>
              {(field) => <Input {...field} {...register("slug")} autoCapitalize="none" spellCheck={false} maxLength={80} />}
            </FormField>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label={f.category} error={errors.categoryId?.message} required>
                {(field) => (
                  <Select {...field} {...register("categoryId")}>
                    <option value="">{f.categoryPlaceholder}</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                )}
              </FormField>
              <FormField label={f.status} hint={f.statusHint} error={errors.status?.message} required>
                {(field) => (
                  <Select {...field} {...register("status")}>
                    {PRODUCT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {p.status[s]}
                      </option>
                    ))}
                  </Select>
                )}
              </FormField>
            </div>
          </AdminCard>

          <AdminCard title={f.sections.variants}>
            <FormField label={f.optionName} hint={f.optionNameHint} error={errors.optionName?.message} className="sm:max-w-xs">
              {(field) => <Input {...field} {...register("optionName")} maxLength={20} />}
            </FormField>

            {variantsError && (
              <p role="alert" className="text-body-sm font-semibold text-danger">
                {variantsError}
              </p>
            )}

            <ol className="flex flex-col gap-3">
              {variants.fields.map((row, i) => {
                const e = errors.variants?.[i];
                const isDefault = variantValues?.[i]?.isDefault ?? false;
                const saved = Boolean(row.id);
                return (
                  <li key={row.fieldKey} className={cn("rounded-lg border-2 p-4", isDefault ? "border-primary bg-sakura-50" : "border-line")}>
                    <fieldset className="flex flex-col gap-3">
                      <legend className="sr-only">{f.variantRow(i + 1)}</legend>
                      <input type="hidden" {...register(`variants.${i}.id`)} />
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)]">
                        <FormField label={f.variantName} error={e?.name?.message} required>
                          {(field) => <Input {...field} {...register(`variants.${i}.name`)} maxLength={60} />}
                        </FormField>
                        <FormField label={f.sku} error={e?.sku?.message} required>
                          {(field) => <Input {...field} {...register(`variants.${i}.sku`)} className="uppercase" spellCheck={false} maxLength={40} />}
                        </FormField>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <FormField label={f.price} error={e?.price?.message} required>
                          {(field) => <Input {...field} {...register(`variants.${i}.price`)} inputMode="numeric" />}
                        </FormField>
                        <FormField label={f.compareAtPrice} error={e?.compareAtPrice?.message}>
                          {(field) => <Input {...field} {...register(`variants.${i}.compareAtPrice`)} inputMode="numeric" />}
                        </FormField>
                        {saved ? (
                          <div className="flex min-w-0 flex-col gap-1.5">
                            <span className="font-display text-body-sm font-bold text-fg-strong">{f.stock}</span>
                            <p className="flex min-h-12 flex-wrap items-center gap-x-2">
                              <span className="font-display text-body-lg font-extrabold tabular-nums">{row.stock}</span>
                              <Link
                                href={`/admin/inventory?q=${encodeURIComponent(row.sku)}`}
                                title={f.stockReadOnlyHint}
                                className="text-caption font-bold whitespace-nowrap text-primary underline-offset-4 hover:underline"
                              >
                                {f.adjustStock}
                                <span className="sr-only">（{row.sku}）</span>
                              </Link>
                            </p>
                          </div>
                        ) : (
                          <FormField label={f.initialStock} error={e?.stock?.message} required>
                            {(field) => <Input {...field} {...register(`variants.${i}.stock`)} inputMode="numeric" />}
                          </FormField>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        <label className="inline-flex cursor-pointer items-center gap-2 text-body-sm font-bold">
                          <input type="radio" name="defaultVariant" checked={isDefault} onChange={() => makeDefault(i)} className="size-5 accent-primary" />
                          {f.isDefault}
                        </label>
                        <Checkbox label={f.isActive} {...register(`variants.${i}.isActive`)} disabled={isDefault} className="text-body-sm font-bold" />
                        <IconButton
                          type="button"
                          label={f.removeVariant(i + 1)}
                          size="icon-sm"
                          className="ml-auto"
                          disabled={variants.fields.length === 1}
                          onClick={() => {
                            variants.remove(i);
                            if (isDefault) setValue("variants.0.isDefault", true, { shouldDirty: true });
                          }}
                        >
                          <Trash2 aria-hidden />
                        </IconButton>
                      </div>
                    </fieldset>
                  </li>
                );
              })}
            </ol>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" variant="secondary" size="sm" disabled={variants.fields.length >= MAX_VARIANTS} onClick={() => variants.append(blankVariant(false))}>
                <Plus aria-hidden />
                {f.addVariant}
              </Button>
              <p className="text-caption text-fg-muted">{f.variantsHint}</p>
            </div>
          </AdminCard>

          {media ?? (
            <AdminCard title={f.sections.media}>
              <p className="text-body-sm text-fg-muted">{f.mediaAfterCreate}</p>
            </AdminCard>
          )}

          <AdminCard title={f.sections.content}>
            <FormField label={f.shortDescription} hint={f.shortDescriptionHint} error={errors.shortDescription?.message}>
              {(field) => <Input {...field} {...register("shortDescription")} maxLength={200} />}
            </FormField>
            <FormField label={f.description} error={errors.description?.message}>
              {(field) => <Textarea {...field} {...register("description")} maxLength={2000} className="min-h-36" />}
            </FormField>
            <FormField label={f.features} hint={f.featuresHint} error={errors.featuresText?.message}>
              {(field) => <Textarea {...field} {...register("featuresText")} />}
            </FormField>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 font-display text-body-sm font-bold text-fg-strong">{f.specs}</legend>
              {specs.fields.map((row, i) => (
                <div key={row.fieldKey} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_auto] items-center gap-2">
                  <Input aria-label={`${f.specLabel} ${i + 1}`} placeholder={f.specLabel} {...register(`specs.${i}.label`)} maxLength={30} aria-invalid={errors.specs?.[i] ? true : undefined} />
                  <Input aria-label={`${f.specValue} ${i + 1}`} placeholder={f.specValue} {...register(`specs.${i}.value`)} maxLength={60} aria-invalid={errors.specs?.[i] ? true : undefined} />
                  <IconButton type="button" label={f.removeSpec(i + 1)} size="icon-sm" onClick={() => specs.remove(i)}>
                    <Trash2 aria-hidden />
                  </IconButton>
                </div>
              ))}
              {errors.specs && <p className="text-body-sm font-semibold text-danger">{t.admin.products.validation.specInvalid}</p>}
              <Button type="button" variant="ghost" size="sm" className="self-start" disabled={specs.fields.length >= 12} onClick={() => specs.append({ label: "", value: "" })}>
                <Plus aria-hidden />
                {f.addSpec}
              </Button>
            </fieldset>
          </AdminCard>
        </div>

        <div className="flex flex-col gap-6 xl:sticky xl:top-24">
          <AdminCard title={f.sections.display}>
            <fieldset className="flex flex-wrap gap-x-5 gap-y-2">
              <legend className="mb-2 font-display text-body-sm font-bold text-fg-strong">{f.tags}</legend>
              <Checkbox label={f.tagNew} {...register("tagNew")} />
              <Checkbox label={f.tagBestseller} {...register("tagBestseller")} />
            </fieldset>
            <FormField label={f.featuredRank} hint={f.featuredRankHint} error={errors.featuredRank?.message}>
              {(field) => <Input {...field} {...register("featuredRank")} inputMode="numeric" maxLength={2} />}
            </FormField>
            <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-4">
              <ProductMedia product={{ tint: (tint ?? "sakura") as MediaTint, art: { kind: artKind ?? "mug", tone: artTone ?? "sakura" } }} image={null} radius="md" />
              <div className="flex min-w-0 flex-col gap-3">
                <FormField label={f.tint}>
                  {(field) => (
                    <Select {...field} {...register("tint")}>
                      {MEDIA_TINTS.map((x) => (
                        <option key={x} value={x}>
                          {t.admin.tints[x]}
                        </option>
                      ))}
                    </Select>
                  )}
                </FormField>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField label={f.artKind}>
                {(field) => (
                  <Select {...field} {...register("artKind")}>
                    {ART_KINDS.map((x) => (
                      <option key={x} value={x}>
                        {x}
                      </option>
                    ))}
                  </Select>
                )}
              </FormField>
              <FormField label={f.artTone}>
                {(field) => (
                  <Select {...field} {...register("artTone")}>
                    {ART_TONES.map((x) => (
                      <option key={x} value={x}>
                        {t.admin.tints[x]}
                      </option>
                    ))}
                  </Select>
                )}
              </FormField>
            </div>
            <p className="text-caption text-fg-muted">{f.artHint}</p>
          </AdminCard>

          <div className="flex flex-col gap-2 rounded-xl bg-surface p-5 shadow-soft">
            <Button type="submit" size="lg" block loading={isSubmitting}>
              {product ? f.save : f.create}
            </Button>
            {product && isDirty && (
              <p className="text-center text-caption font-bold text-fg-muted" role="status">
                {f.unsaved}
              </p>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}

/** Client validation failed: say so once, so the admin scrolls to the marked fields. */
function onInvalid() {
  toast({ tone: "error", title: t.admin.errors.invalidInput });
}
