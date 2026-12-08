"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Mark } from "./Marginalia";

export type Segment = { text: string; em?: boolean; u?: boolean };

/** A statement whose words light up one by one as it scrolls through the viewport. */
export function ScrollWords({ segments, className }: { segments: Segment[]; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current!;
    const words = Array.from(el.querySelectorAll<HTMLSpanElement>("[data-word]"));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      words.forEach((w) => (w.style.opacity = "1"));
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the block's top reaches 85% of the viewport, 1 when its bottom reaches 45%.
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.4)));
      const lit = p * words.length;
      words.forEach((w, i) => {
        w.style.opacity = String(Math.min(1, Math.max(0.14, lit - i)));
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  let n = 0;
  const words = (seg: Segment, s: number): ReactNode[] =>
    seg.text
      .split(/(\s+)/)
      .filter(Boolean)
      .map((part, i) =>
        /^\s+$/.test(part) ? (
          " "
        ) : (
          <span
            key={`${s}-${i}`}
            data-word={n++}
            className={seg.em ? "word word--em" : "word"}
            style={{ opacity: 0.14 }}
          >
            {part}
          </span>
        ),
      );

  return (
    <p ref={ref} className={className}>
      {segments.map((seg, s) =>
        seg.u ? (
          <Mark key={s} type="underline" delay={900} padding={2}>
            {words(seg, s)}
          </Mark>
        ) : (
          words(seg, s)
        ),
      )}
    </p>
  );
}
