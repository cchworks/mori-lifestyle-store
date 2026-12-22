import Link from "next/link";
import { CategoryIcon } from "@/components/illustrations/category-icons";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { t } from "@/lib/i18n";
import type { Category } from "../types";

export function CategoryHeader({ category }: { category: Category }) {
  return (
    <div className="flex flex-col gap-5">
      <Breadcrumbs
        items={[
          { label: t.nav.home, href: "/" },
          { label: t.nav.shop, href: "/products" },
          { label: category.name },
        ]}
      />
      <div className="flex items-center gap-4">
        <span className="grid size-16 shrink-0 place-items-center rounded-full bg-surface shadow-soft md:size-20">
          <CategoryIcon name={category.icon} className="w-[70%]" />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="font-display text-caption font-extrabold tracking-[0.08em] text-fg-muted">
            <span lang="ja" aria-hidden className="mr-2 tracking-normal">
              {category.jp}
            </span>
            {t.catalog.categoryEyebrow}
          </p>
          <h1 className="text-h1 font-extrabold">{category.name}</h1>
        </div>
      </div>
    </div>
  );
}

export function CategoryEmptyState() {
  return (
    <EmptyState
      mood="sleepy"
      title={t.catalog.emptyCategoryTitle}
      description={t.catalog.emptyCategoryBody}
      action={
        <Link href="/products" className={buttonVariants({ size: "sm" })}>
          {t.catalog.browseAll}
        </Link>
      }
    />
  );
}
