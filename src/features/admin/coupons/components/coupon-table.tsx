import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime, formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";
import { discountZhe } from "@/lib/money";
import { buildAdminHref, Pagination } from "../../table/pagination";
import { pageCount } from "../../table/params";
import { SearchBar } from "../../table/search-bar";
import { listAdminCoupons } from "../queries";
import { COUPON_FILTERS, couponState, type CouponListParams, type CouponState } from "../schemas";
import type { AdminCoupon } from "../types";
import { CouponRowActions } from "./coupon-row-actions";

const c = t.admin.coupons;

const stateTone: Record<CouponState, "matcha" | "sora" | "neutral" | "yuzu" | "sakura"> = {
  active: "matcha",
  scheduled: "sora",
  expired: "neutral",
  usedUp: "yuzu",
  inactive: "neutral",
};

export function discountLabel(x: AdminCoupon): string {
  if (x.discountType === "fixed_amount") return c.amountOff(formatPrice(x.discountValue));
  const base = c.percentLabel(discountZhe(100 - x.discountValue, 100));
  return x.maxDiscount ? `${base}・${c.maxDiscount(formatPrice(x.maxDiscount))}` : base;
}

const rulesLabel = (x: AdminCoupon) => `${x.minSubtotal > 0 ? c.minSubtotal(formatPrice(x.minSubtotal)) : c.noMinimum}・${c.perUser(x.perUserLimit)}`;

const periodLabel = (x: AdminCoupon) =>
  !x.startsAt && !x.endsAt ? c.always : c.period(x.startsAt ? formatDateTime(x.startsAt) : c.noStart, x.endsAt ? formatDateTime(x.endsAt) : c.noEnd);

function StateBadge({ coupon, now }: { coupon: AdminCoupon; now: number }) {
  const state = couponState(coupon, now);
  return (
    <Badge tone={stateTone[state]} size="sm" className="whitespace-nowrap">
      {c.state[state]}
    </Badge>
  );
}

/** Per-request — render inside <Suspense>. Newest first. */
export async function CouponTable({ params }: { params: CouponListParams }) {
  const { rows, total, now } = await listAdminCoupons(params);
  const totalPages = pageCount(total);
  const filtered = params.q !== "" || params.status !== "";

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-xl bg-surface p-4 shadow-soft sm:p-5">
        <SearchBar
          action="/admin/coupons"
          q={params.q}
          placeholder={c.searchPlaceholder}
          filters={[
            {
              name: "status",
              label: c.filterStatus,
              value: params.status,
              options: (["", ...COUPON_FILTERS] as const).map((value) => ({ value, label: c.statusFilter[value] })),
            },
          ]}
        />
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl bg-surface shadow-soft">
          <EmptyState mood={filtered ? "confused" : "sleepy"} title={filtered ? c.emptyTitle : c.emptyAll} description={filtered ? c.emptyBody : undefined} />
        </div>
      ) : (
        <>
          <div className="relative hidden overflow-x-auto rounded-xl bg-surface shadow-soft lg:block">
            <table className="w-full text-left text-body-sm">
              <caption className="sr-only">{c.title}</caption>
              <thead className="border-b-2 border-line text-fg-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold">{c.columns.code}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{c.columns.discount}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{c.columns.usage}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{c.columns.period}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{c.columns.status}</th>
                  <th scope="col" className="px-4 py-3 text-right font-bold">
                    <span className="sr-only">{c.columns.actions}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((x) => (
                  <tr key={x.id} className="border-t border-line align-middle hover:bg-surface-muted">
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold text-fg-strong">{x.code}</p>
                      {x.description && <p className="max-w-56 truncate text-caption text-fg-muted">{x.description}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold whitespace-nowrap">{discountLabel(x)}</p>
                      <p className="text-caption whitespace-nowrap text-fg-muted">{rulesLabel(x)}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap tabular-nums">{c.usage(x.usageCount, x.usageLimit)}</td>
                    <td className="px-4 py-3 text-caption text-fg-muted tabular-nums">{periodLabel(x)}</td>
                    <td className="px-4 py-3">
                      <StateBadge coupon={x} now={now} />
                    </td>
                    <td className="px-4 py-3">
                      <CouponRowActions coupon={x} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {rows.map((x) => (
              <li key={x.id} className="flex flex-col gap-2 rounded-xl bg-surface p-4 shadow-soft">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono font-bold break-all text-fg-strong">{x.code}</p>
                    {x.description && <p className="line-clamp-2 text-caption text-fg-muted">{x.description}</p>}
                  </div>
                  <StateBadge coupon={x} now={now} />
                </div>
                <p className="text-body-sm font-bold">{discountLabel(x)}</p>
                <p className="text-caption text-fg-muted">{rulesLabel(x)}</p>
                <p className="text-caption text-fg-muted tabular-nums">
                  {c.usage(x.usageCount, x.usageLimit)}・{periodLabel(x)}
                </p>
                <CouponRowActions coupon={x} />
              </li>
            ))}
          </ul>

          <Pagination
            page={params.page}
            totalPages={totalPages}
            total={total}
            hrefFor={(page) => buildAdminHref("/admin/coupons", { q: params.q, status: params.status, page })}
          />
        </>
      )}
    </div>
  );
}
