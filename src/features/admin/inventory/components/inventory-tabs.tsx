import Link from "next/link";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const tabs = [
  { key: "stock", href: "/admin/inventory", label: t.admin.inventory.tabStock },
  { key: "history", href: "/admin/inventory/history", label: t.admin.inventory.tabHistory },
] as const;

/** Two views of inventory; plain links, so each view has its own URL. */
export function InventoryTabs({ current }: { current: (typeof tabs)[number]["key"] }) {
  return (
    <nav aria-label={t.admin.inventory.title} className="mb-5 flex gap-1 self-start rounded-full bg-surface-sunken p-1">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          aria-current={tab.key === current ? "page" : undefined}
          className={cn(
            "rounded-full px-4 py-2 text-body-sm font-bold whitespace-nowrap transition-colors",
            tab.key === current ? "bg-surface text-fg-strong shadow-soft" : "text-fg-muted hover:text-fg",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
