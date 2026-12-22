import { Search, X } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { t } from "@/lib/i18n";

interface FilterDef {
  name: string;
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
}

interface SearchBarProps {
  action: string;
  q: string;
  placeholder: string;
  filters?: FilterDef[];
}

/**
 * GET form: search and filters live in the URL (shareable, back button works,
 * no JavaScript needed). Submitting resets to page 1.
 */
export function SearchBar({ action, q, placeholder, filters = [] }: SearchBarProps) {
  const hasQuery = q !== "" || filters.some((f) => f.value !== "");
  return (
    <form action={action} method="get" role="search" className="flex flex-col gap-3 md:flex-row md:items-end">
      <label className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="font-display text-body-sm font-bold text-fg-strong">{t.admin.table.search}</span>
        <span className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-fg-muted" aria-hidden />
          <Input type="search" name="q" defaultValue={q} placeholder={placeholder} className="pl-10" maxLength={60} />
        </span>
      </label>
      <div className="grid grid-cols-2 gap-3 md:flex">
        {filters.map((f) => (
          <label key={f.name} className="flex min-w-0 flex-col gap-1.5 md:w-40">
            <span className="font-display text-body-sm font-bold text-fg-strong">{f.label}</span>
            <Select name={f.name} defaultValue={f.value}>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </label>
        ))}
      </div>
      <div className="flex gap-2">
        <Button type="submit" className="h-12 flex-1 md:flex-none">
          {t.admin.table.searchSubmit}
        </Button>
        {hasQuery && (
          <Button asChild variant="ghost" className="h-12">
            <Link href={action}>
              <X aria-hidden />
              {t.admin.table.clearSearch}
            </Link>
          </Button>
        )}
      </div>
    </form>
  );
}
