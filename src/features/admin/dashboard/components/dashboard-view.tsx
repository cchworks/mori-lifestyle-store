import { AlertTriangle, PackageCheck, TrendingUp, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { AdminCard } from "@/features/admin/shell/admin-page";
import { OrderStatusBadge } from "@/features/orders";
import { formatDateTime, formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { DASHBOARD_RANGES, getDashboard } from "../queries";
import { RevenueChart } from "./revenue-chart";

const d = t.admin.dashboard;

/** Per-request (reads the session) — render inside <Suspense>. */
export async function DashboardView({ days }: { days: number }) {
  const data = await getDashboard(days);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={Wallet} label={d.todayRevenue} value={formatPrice(data.today.revenue)} hint={d.todayOrders(data.today.orders)} />
        <StatTile
          icon={TrendingUp}
          label={d.monthRevenue}
          value={formatPrice(data.month.revenue)}
          hint={`${d.monthOrders(data.month.orders)}${formatPrice(data.month.average)}`}
        />
        <StatTile icon={PackageCheck} label={d.toShip} href="/admin/orders?status=to_ship" value={String(data.to_ship)} hint={`${d.toShipHint}・${d.pendingPayment(data.pending_payment)}`} />
        <StatTile icon={Users} label={d.customers} value={String(data.customers.total)} hint={d.newCustomers(data.customers.new_this_month)} />
      </div>

      <AdminCard
        title={d.revenueChart}
        actions={
          <nav aria-label={d.range} className="flex rounded-full bg-surface-sunken p-1">
            {DASHBOARD_RANGES.map((n) => (
              <Link
                key={n}
                href={n === 30 ? "/admin" : `/admin?days=${n}`}
                aria-current={n === data.days ? "page" : undefined}
                className={cn(
                  "rounded-full px-3 py-1.5 text-body-sm font-bold whitespace-nowrap",
                  n === data.days ? "bg-surface text-fg-strong shadow-soft" : "text-fg-muted hover:text-fg",
                )}
              >
                {d.rangeOption(n)}
              </Link>
            ))}
          </nav>
        }
      >
        <p className="-mt-2 text-body-sm text-fg-muted">{d.revenueChartDesc(data.days)}</p>
        <RevenueChart series={data.series} />
      </AdminCard>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <AdminCard
          title={d.recentOrders}
          className="xl:col-span-2"
          actions={
            <Link href="/admin/orders" className="text-caption font-bold text-primary hover:underline">
              {d.viewOrders}
            </Link>
          }
        >
          {data.recent_orders.length === 0 ? (
            <p className="text-body-sm text-fg-muted">{d.recentOrdersEmpty}</p>
          ) : (
            <ul className="flex flex-col divide-y-2 divide-dashed divide-line">
              {data.recent_orders.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
                  <Link href={`/admin/orders/${o.order_number}`} className="font-display font-bold tabular-nums text-fg-strong hover:text-primary">
                    {o.order_number}
                  </Link>
                  <OrderStatusBadge status={o.status} />
                  <span className="text-body-sm text-fg-muted">{o.customer_name ?? d.guest}</span>
                  <span className="ml-auto flex items-center gap-4 text-body-sm tabular-nums">
                    <span className="text-fg-muted">{formatDateTime(o.created_at)}</span>
                    <span className="font-bold">{formatPrice(o.total)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>

        <AdminCard
          title={d.lowStock}
          actions={
            <Link href="/admin/inventory?level=low" className="text-caption font-bold text-primary hover:underline">
              {d.lowStockHint(5)}・{d.viewInventory}
            </Link>
          }
        >
          {data.low_stock.length === 0 ? (
            <p className="text-body-sm text-fg-muted">{d.lowStockEmpty}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {data.low_stock.map((v) => (
                <li key={v.variant_id}>
                  <Link href={`/admin/inventory?q=${encodeURIComponent(v.sku)}`} className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-surface-sunken">
                    <AlertTriangle className={cn("size-4 shrink-0", v.stock === 0 ? "text-danger" : "text-yuzu-900")} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body-sm font-bold text-fg-strong">{v.product_name}</span>
                      <span className="block truncate text-caption text-fg-muted">
                        {v.variant_count > 1 ? `${v.variant_name}・` : ""}
                        {v.sku}
                      </span>
                    </span>
                    <span className={cn("shrink-0 text-body-sm font-bold whitespace-nowrap tabular-nums", v.stock === 0 ? "text-danger" : "text-fg")}>
                      {d.stockLeft(v.stock)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <AdminCard title={d.topProducts}>
          {data.top_products.length === 0 ? (
            <p className="text-body-sm text-fg-muted">{d.topProductsEmpty}</p>
          ) : (
            <ol className="flex flex-col gap-3">
              {data.top_products.map((p, i) => (
                <li key={p.product_id} className="flex items-center gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-sunken text-caption font-extrabold tabular-nums">{i + 1}</span>
                  <Link href={`/admin/products/${p.product_id}`} className="min-w-0 flex-1 truncate text-body-sm font-bold text-fg-strong hover:text-primary">
                    {p.product_name}
                  </Link>
                  <span className="shrink-0 text-body-sm whitespace-nowrap text-fg-muted tabular-nums">{d.sold(p.quantity)}</span>
                  <span className="w-24 shrink-0 text-right text-body-sm font-bold tabular-nums">{formatPrice(p.revenue)}</span>
                </li>
              ))}
            </ol>
          )}
        </AdminCard>

        <AdminCard title={d.productStatus}>
          <dl className="grid grid-cols-3 gap-3">
            {(["active", "draft", "archived"] as const).map((s) => (
              <div key={s} className="rounded-lg bg-surface-muted p-4">
                <dt className="text-body-sm text-fg-muted">{t.admin.products.status[s]}</dt>
                <dd className="font-display text-h3 font-extrabold tabular-nums">{data.products[s]}</dd>
              </div>
            ))}
          </dl>
          <Link href="/admin/products" className="self-start text-body-sm font-bold text-primary underline-offset-4 hover:underline">
            {t.admin.nav.products} →
          </Link>
        </AdminCard>
      </div>
    </div>
  );
}

function StatTile({ icon: Icon, label, value, hint, href }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; hint: string; href?: string }) {
  return (
    <div className="relative flex flex-col gap-2 rounded-xl bg-surface p-5 shadow-soft has-[a:focus-visible]:outline-3 has-[a:focus-visible]:outline-focus has-[a:hover]:bg-surface-muted">
      <p className="flex items-center gap-2 text-body-sm font-bold text-fg-muted">
        <Icon className="size-4" aria-hidden />
        {href ? (
          <Link href={href} className="outline-none after:absolute after:inset-0 after:rounded-xl">
            {label}
          </Link>
        ) : (
          label
        )}
      </p>
      <p className="font-display text-h2 font-extrabold tabular-nums">{value}</p>
      <p className="text-caption text-fg-muted">{hint}</p>
    </div>
  );
}
