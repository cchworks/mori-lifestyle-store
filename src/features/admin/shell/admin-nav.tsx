"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { adminNav, isActiveNav } from "./nav-items";

/**
 * Section links; shared by the desktop sidebar and the mobile sheet. The path is
 * runtime data on dynamic routes (Cache Components), so the active state streams
 * in behind Suspense; the fallback is the same list without a current item.
 */
export function AdminNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Suspense fallback={<AdminNavList pathname={null} onNavigate={onNavigate} />}>
      <ActiveAdminNav onNavigate={onNavigate} />
    </Suspense>
  );
}

function ActiveAdminNav({ onNavigate }: { onNavigate?: () => void }) {
  return <AdminNavList pathname={usePathname()} onNavigate={onNavigate} />;
}

function AdminNavList({ pathname, onNavigate }: { pathname: string | null; onNavigate?: () => void }) {
  return (
    <ul className="flex flex-col gap-1">
      {adminNav.map((item) => {
        const Icon = item.icon;
        const active = pathname !== null && isActiveNav(pathname, item);
        if (!item.ready) {
          return (
            <li key={item.href}>
              <span aria-disabled className="flex items-center gap-3 rounded-md px-3 py-2.5 text-body-sm font-bold text-fg-subtle">
                <Icon className="size-5 shrink-0" aria-hidden />
                <span className="flex-1 whitespace-nowrap">{item.label}</span>
                <span className="rounded-full bg-surface-sunken px-2 py-0.5 text-caption whitespace-nowrap text-fg-muted">{t.admin.soon}</span>
              </span>
            </li>
          );
        }
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-body-sm font-bold whitespace-nowrap transition-colors",
                active ? "bg-primary-soft text-sakura-800" : "text-fg hover:bg-surface-sunken",
              )}
            >
              <Icon className="size-5 shrink-0" aria-hidden />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
