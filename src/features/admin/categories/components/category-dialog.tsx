"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useId } from "react";
import { useForm, useWatch } from "react-hook-form";
import { CategoryIcon } from "@/components/illustrations/category-icons";
import { Button } from "@/components/ui/button";
import { DialogClose, ModalContent } from "@/components/ui/dialog";
import { FormAlert } from "@/components/ui/form-alert";
import { Checkbox, FormField, Input, Select, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { tintBg } from "@/features/catalog/components/product-media";
import { applyServerError } from "@/lib/form-errors";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { MEDIA_TINTS } from "../../products/schemas";
import { saveCategoryAction } from "../actions";
import { CATEGORY_ICONS, categoryFormSchema, type CategoryForm, type CategoryFormInput } from "../schemas";
import type { AdminCategory } from "../types";

const c = t.admin.categories;
const f = c.form;

const toDefaults = (category: AdminCategory | null): CategoryFormInput =>
  category
    ? {
        name: category.name,
        slug: category.slug,
        nameJp: category.nameJp,
        description: category.description,
        icon: category.icon,
        tint: category.tint,
        isActive: category.isActive,
      }
    : { name: "", slug: "", nameJp: "", description: "", icon: "home", tint: "sakura", isActive: true };

/**
 * Create / edit form inside a modal. Render it inside a <Dialog>; it is mounted
 * when the dialog opens, so every open starts from the saved values.
 */
export function CategoryDialogContent({ category, onDone }: { category: AdminCategory | null; onDone: () => void }) {
  const router = useRouter();
  const formId = useId();
  const {
    register,
    control,
    handleSubmit,
    setError,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormInput, unknown, CategoryForm>({ resolver: zodResolver(categoryFormSchema), defaultValues: toDefaults(category) });
  const [icon, tint, name] = useWatch({ control, name: ["icon", "tint", "name"] });

  // The action re-parses the raw input with the same schema (validate twice).
  const onSubmit = handleSubmit(async () => {
    const result = await saveCategoryAction(category?.id ?? null, getValues());
    if (!result.ok) {
      applyServerError(setError, result.error, ["name", "slug", "nameJp", "description"]);
      toast({ tone: "error", title: result.error.message });
      return;
    }
    toast({ tone: "success", title: category ? c.toast.saved : c.toast.created });
    onDone();
    router.refresh();
  });

  return (
    <ModalContent
      title={category ? c.editTitle(category.name) : c.newTitle}
      className="sm:max-w-xl"
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary">{c.cancel}</Button>
          </DialogClose>
          <Button type="submit" form={formId} loading={isSubmitting}>
            {category ? f.save : f.create}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {errors.root?.server && <FormAlert>{errors.root.server.message}</FormAlert>}

        <div className="flex items-center gap-4 rounded-lg bg-surface-muted p-3">
          <span className={cn("grid size-16 shrink-0 place-items-center rounded-lg", tintBg[tint ?? "sakura"])} aria-hidden>
            <CategoryIcon name={icon ?? "home"} className="size-12" />
          </span>
          <div className="min-w-0">
            <p className="text-caption font-bold text-fg-muted">{f.preview}</p>
            <p className="truncate font-display font-extrabold">{name || c.newTitle}</p>
          </div>
        </div>

        <FormField label={f.name} error={errors.name?.message} required>
          {(field) => <Input {...field} {...register("name")} maxLength={40} />}
        </FormField>
        <FormField label={f.slug} hint={f.slugHint} error={errors.slug?.message} required>
          {(field) => <Input {...field} {...register("slug")} autoCapitalize="none" spellCheck={false} maxLength={60} />}
        </FormField>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label={f.icon}>
            {(field) => (
              <Select {...field} {...register("icon")}>
                {CATEGORY_ICONS.map((x) => (
                  <option key={x} value={x}>
                    {c.icons[x]}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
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
        <FormField label={f.nameJp} hint={f.nameJpHint} error={errors.nameJp?.message}>
          {(field) => <Input {...field} {...register("nameJp")} lang="ja" maxLength={20} />}
        </FormField>
        <FormField label={f.description} error={errors.description?.message}>
          {(field) => <Textarea {...field} {...register("description")} maxLength={200} className="min-h-20" />}
        </FormField>
        <Checkbox label={f.isActive} {...register("isActive")} />
      </form>
    </ModalContent>
  );
}
