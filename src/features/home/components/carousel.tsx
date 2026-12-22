"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { Children, useCallback, useEffect, useRef, useState } from "react";
import { IconButton } from "@/components/ui/button";

/**
 * Native scroll-snap carousel: swipe on touch, arrow buttons on desktop,
 * no JS-driven animation (the browser scrolls smoothly, and reduced-motion
 * users get instant jumps via the global CSS rule).
 */
interface CarouselProps {
  label: string;
  previousLabel: string;
  nextLabel: string;
  children: React.ReactNode;
}

export function Carousel({ label, previousLabel, nextLabel, children }: CarouselProps) {
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [update]);

  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: smooth ? "smooth" : "auto" });
  };

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label} className="relative">
      <ul
        ref={track}
        className="scrollbar-none -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-1 pb-4 sm:-mx-5 sm:scroll-px-5 sm:px-5 md:gap-6"
      >
        {Children.map(children, (child, i) => (
          <li
            key={i}
            className="w-[calc((100%-1rem)/2.15)] shrink-0 snap-start md:w-[calc((100%-3rem)/3)] lg:w-[calc((100%-4.5rem)/4)]"
          >
            {child}
          </li>
        ))}
      </ul>
      <div className="mt-2 hidden justify-end gap-2 md:flex">
        <IconButton label={previousLabel} variant="secondary" onClick={() => scroll(-1)} disabled={edges.start}>
          <ArrowLeft strokeWidth={2.6} />
        </IconButton>
        <IconButton label={nextLabel} variant="secondary" onClick={() => scroll(1)} disabled={edges.end}>
          <ArrowRight strokeWidth={2.6} />
        </IconButton>
      </div>
    </div>
  );
}
