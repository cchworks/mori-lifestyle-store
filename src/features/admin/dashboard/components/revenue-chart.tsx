"use client";

import { useId, useState } from "react";
import { formatPrice } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface Point {
  date: string;
  revenue: number;
  orders: number;
}

/** 2026-12-23 → 12/23 */
const shortDate = (iso: string) => `${iso.slice(5, 7)}/${iso.slice(8, 10)}`;
const longDate = (iso: string) => iso.replaceAll("-", "/");

/** Round the axis maximum up to 1 / 2 / 5 × 10ⁿ so gridlines land on tidy values. */
export function niceMax(value: number): number {
  if (value <= 0) return 1000;
  const exp = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 5, 10].find((m) => m * exp >= value) ?? 10;
  return step * exp;
}

/**
 * Daily revenue, one series → one hue (sakura-600, validated against the
 * white surface), no legend. Bars are anchored to the baseline with 4px
 * rounded tops and a 2px gap. Hover or arrow keys show a tooltip; the same
 * numbers are in the table view below, so nothing depends on hovering.
 */
export function RevenueChart({ series }: { series: Point[] }) {
  const id = useId();
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...series.map((p) => p.revenue)));
  const ticks = [max, max / 2, 0];
  const point = active == null ? null : series[active];
  const total = series.reduce((n, p) => n + p.revenue, 0);
  const labelEvery = series.length > 31 ? 15 : series.length > 8 ? 7 : 1;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (series.length === 0) return;
    const last = series.length - 1;
    const next =
      e.key === "ArrowRight" ? Math.min(last, (active ?? -1) + 1)
      : e.key === "ArrowLeft" ? Math.max(0, (active ?? series.length) - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (next == null) return;
    e.preventDefault();
    setActive(next);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
        {/* y axis */}
        <div className="relative h-56 text-caption text-fg-muted tabular-nums" aria-hidden>
          {ticks.map((tick, i) => (
            <span key={tick} className="absolute right-0 -translate-y-1/2 whitespace-nowrap" style={{ top: `${(i / (ticks.length - 1)) * 100}%` }}>
              {formatPrice(tick)}
            </span>
          ))}
          <span className="invisible block">{formatPrice(max)}</span>
        </div>

        {/* plot */}
        <div
          role="group"
          tabIndex={0}
          aria-label={`${t.admin.dashboard.revenueChart}：${formatPrice(total)}`}
          aria-describedby={`${id}-tip`}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
          onPointerLeave={() => setActive(null)}
          className="relative h-56 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          {ticks.map((tick, i) => (
            <span
              key={tick}
              aria-hidden
              className={cn("absolute inset-x-0 h-px", i === ticks.length - 1 ? "bg-ink-400" : "bg-line")}
              style={{ top: `${(i / (ticks.length - 1)) * 100}%` }}
            />
          ))}
          <div className="absolute inset-0 flex items-end gap-0.5">
            {series.map((p, i) => (
              <div
                key={p.date}
                className="flex h-full min-w-0 flex-1 items-end"
                onPointerEnter={() => setActive(i)}
                onPointerDown={() => setActive(i)}
              >
                <div
                  className={cn("w-full rounded-t-[4px] transition-colors", active === i ? "bg-sakura-700" : "bg-sakura-600")}
                  style={{ height: p.revenue > 0 ? `max(2px, ${(p.revenue / max) * 100}%)` : 0 }}
                />
              </div>
            ))}
          </div>

          {point && active != null && (
            <div
              id={`${id}-tip`}
              role="status"
              className="pointer-events-none absolute -top-2 z-10 rounded-md border-2 border-ink-800 bg-surface px-3 py-2 shadow-soft"
              style={{
                left: `${((active + 0.5) / series.length) * 100}%`,
                transform: `translate(${active > series.length * 0.66 ? "-100%" : active < series.length * 0.33 ? "0" : "-50%"}, -100%)`,
              }}
            >
              <p className="font-display font-extrabold whitespace-nowrap text-fg-strong tabular-nums">{formatPrice(point.revenue)}</p>
              <p className="text-caption whitespace-nowrap text-fg-muted">
                {longDate(point.date)}・{t.admin.dashboard.tooltipOrders(point.orders)}
              </p>
            </div>
          )}
        </div>

        {/* x axis */}
        <span />
        <div className="relative mt-1 h-5 text-caption text-fg-muted tabular-nums" aria-hidden>
          {series.map((p, i) =>
            (series.length - 1 - i) % labelEvery === 0 ? (
              <span
                key={p.date}
                className="absolute whitespace-nowrap"
                style={{
                  left: `${((i + 0.5) / series.length) * 100}%`,
                  transform: i === series.length - 1 ? "translateX(-100%)" : i === 0 ? "none" : "translateX(-50%)",
                }}
              >
                {shortDate(p.date)}
              </span>
            ) : null,
          )}
        </div>
      </div>

      {total === 0 && <p className="text-body-sm text-fg-muted">{t.admin.dashboard.noSales}</p>}

      <details className="text-body-sm">
        <summary className="cursor-pointer self-start font-bold text-primary">{t.admin.dashboard.showTable}</summary>
        <div className="mt-3 max-h-72 overflow-auto rounded-md border-2 border-line">
          <table className="w-full text-left tabular-nums">
            <thead className="sticky top-0 bg-surface-muted">
              <tr>
                <th scope="col" className="px-3 py-2 font-bold">{t.admin.dashboard.tableDate}</th>
                <th scope="col" className="px-3 py-2 text-right font-bold">{t.admin.dashboard.tableRevenue}</th>
                <th scope="col" className="px-3 py-2 text-right font-bold">{t.admin.dashboard.tableOrders}</th>
              </tr>
            </thead>
            <tbody>
              {[...series].reverse().map((p) => (
                <tr key={p.date} className="border-t border-line">
                  <th scope="row" className="px-3 py-1.5 font-normal">{longDate(p.date)}</th>
                  <td className="px-3 py-1.5 text-right">{formatPrice(p.revenue)}</td>
                  <td className="px-3 py-1.5 text-right">{p.orders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
