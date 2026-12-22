export type PageItem = number | "ellipsis-start" | "ellipsis-end";

/**
 * Compact page list: first, last, current ± 1, with ellipses for gaps.
 * e.g. (6, 12) → [1, "ellipsis-start", 5, 6, 7, "ellipsis-end", 12]
 */
export function getPageItems(current: number, pageCount: number): PageItem[] {
  if (pageCount <= 1) return [];
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);

  const page = Math.min(Math.max(1, current), pageCount);
  const start = Math.max(2, Math.min(page - 1, pageCount - 4));
  const end = Math.min(pageCount - 1, Math.max(page + 1, 5));

  const items: PageItem[] = [1];
  if (start > 2) items.push("ellipsis-start");
  for (let i = start; i <= end; i++) items.push(i);
  if (end < pageCount - 1) items.push("ellipsis-end");
  items.push(pageCount);
  return items;
}

export interface Page<T> {
  items: T[];
  total: number;
  /** Clamped to [1, pageCount] */
  page: number;
  pageCount: number;
  pageSize: number;
}

export function paginate<T>(all: readonly T[], page: number, pageSize: number): Page<T> {
  const pageCount = Math.max(1, Math.ceil(all.length / pageSize));
  const current = Math.min(Math.max(1, page), pageCount);
  const offset = (current - 1) * pageSize;
  return {
    items: all.slice(offset, offset + pageSize),
    total: all.length,
    page: current,
    pageCount,
    pageSize,
  };
}
