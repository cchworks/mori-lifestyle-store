import { Boxes, LayoutDashboard, Package, ReceiptText, Tags, TicketPercent, Users } from "lucide-react";
import { t } from "@/lib/i18n";

/** Back-office sections. `ready: false` items are shown as 「即將推出」 until their stage ships. */
export const adminNav = [
  { href: "/admin", label: t.admin.nav.dashboard, icon: LayoutDashboard, ready: true, exact: true },
  { href: "/admin/products", label: t.admin.nav.products, icon: Package, ready: true },
  { href: "/admin/categories", label: t.admin.nav.categories, icon: Tags, ready: true },
  { href: "/admin/inventory", label: t.admin.nav.inventory, icon: Boxes, ready: true },
  { href: "/admin/orders", label: t.admin.nav.orders, icon: ReceiptText, ready: true },
  { href: "/admin/coupons", label: t.admin.nav.coupons, icon: TicketPercent, ready: true },
  { href: "/admin/users", label: t.admin.nav.users, icon: Users, ready: true },
] as const;

export const isActiveNav = (pathname: string, item: { href: string; exact?: boolean }) =>
  "exact" in item && item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
