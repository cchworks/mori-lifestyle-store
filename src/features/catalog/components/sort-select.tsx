"use client";

import { useRouter } from "next/navigation";
import { useId, useTransition } from "react";
import { Select } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { t } from "@/lib/i18n";
import type { SortOption } from "../schemas";

interface SortSelectProps {
  value: SortOption;
  /** Pre-built URLs (computed on the server) — the client only navigates. */
  options: { value: SortOption; label: string; href: string }[];
}

export function SortSelect({ value, options }: SortSelectProps) {
  const router = useRouter();
  const id = useId();
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="shrink-0 text-body-sm font-bold whitespace-nowrap text-fg-muted">
        {t.catalog.sort}
      </label>
      <div className="w-40 sm:w-44">
        <Select
          id={id}
          value={value}
          aria-busy={pending}
          onChange={(e) => {
            const next = options.find((o) => o.value === e.target.value);
            if (next) startTransition(() => router.push(next.href, { scroll: false }));
          }}
          className="h-11 text-body-sm"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      </div>
      {pending && <Spinner label={t.common.loading} className="text-h3 text-primary" />}
    </div>
  );
}
