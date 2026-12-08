"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { onReady } from "@/lib/ready";

const ITEMS = ".masthead__mark, .masthead__nav a, .masthead__doctrine";

/**
 * Gives each masthead item dark ink while the section behind it is light
 * (marked data-tone="light"). Items are probed individually, so a section
 * boundary passing through the bar recolours each item at the right moment.
 */
export function MastheadTone() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    let raf = 0;

    const toneAt = (x: number, y: number) => {
      const under = document.elementsFromPoint(x, y).find((el) => !el.closest(".masthead"));
      // The paper is light by default; only a section marked dark (the black sheet, the footer) flips the ink.
      return under?.closest('[data-tone="dark"]') ? "dark" : "light";
    };

    const update = () => {
      raf = 0;
      document.querySelectorAll<HTMLElement>(ITEMS).forEach((item) => {
        const r = item.getBoundingClientRect();
        if (!r.width) return;
        item.dataset.ink = toneAt(r.left + r.width / 2, r.top + r.height / 2);
      });
      root.dataset.mastheadTone = toneAt(window.innerWidth / 2, 34);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    // After a route change the new page paints a frame later; check again then.
    const late = setTimeout(update, 120);
    // The preloader covers the page on first load and fades out after "ready"; read the tone again as it lifts.
    const timers: number[] = [];
    const stopReady = onReady(() => [80, 700, 1600].forEach((ms) => timers.push(window.setTimeout(update, ms))));
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(late);
      stopReady();
      timers.forEach(clearTimeout);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [pathname]);

  return null;
}
