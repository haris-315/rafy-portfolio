"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useEffect } from "react";

export function SmoothScroll() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ autoRaf: true, anchors: { offset: -80 }, lerp: 0.09, autoToggle: true });
    // Scroll momentum as a CSS variable: cards and figures lean into a fast scroll, then settle (see --scroll-vel).
    const root = document.documentElement.style;
    let shown = 0;
    lenis.on("scroll", ({ velocity }: { velocity: number }) => {
      const v = Math.max(-30, Math.min(30, velocity));
      if (Math.abs(v - shown) < 0.15) return;
      shown = v;
      root.setProperty("--scroll-vel", v.toFixed(2));
    });
    return () => lenis.destroy();
  }, []);
  return null;
}
