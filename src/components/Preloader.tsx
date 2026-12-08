"use client";

import { useEffect, useRef, useState } from "react";
import { markReady } from "@/lib/ready";

const KEY = "hz-seen";
const DURATION = 1500;

/** A counting curtain shown once per session. An inline script in the layout hides it on repeat visits. */
export function Preloader({ mark, edition }: { mark: string; edition: string }) {
  const countRef = useRef<HTMLSpanElement>(null);
  const [phase, setPhase] = useState<"count" | "lift" | "gone">("count");

  useEffect(() => {
    const root = document.documentElement;
    if (root.classList.contains("no-preload") || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // CSS hides the curtain under .no-preload, so no state change is needed.
      root.classList.add("no-preload");
      markReady();
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION);
      const eased = 1 - Math.pow(1 - p, 3);
      if (countRef.current) countRef.current.textContent = String(Math.round(eased * 100)).padStart(3, "0");
      if (p < 1) raf = requestAnimationFrame(tick);
      else {
        try {
          sessionStorage.setItem(KEY, "1");
        } catch {}
        setPhase("lift");
        markReady();
        setTimeout(() => setPhase("gone"), 1100);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (phase === "gone") return null;

  return (
    <div className="preloader" data-phase={phase} aria-hidden>
      <div className="preloader__top">
        <span className="label">{mark}</span>
        <span className="label">{edition}</span>
      </div>
      <span ref={countRef} className="preloader__count">
        000
      </span>
      <div className="preloader__bar" />
    </div>
  );
}

export const preloadScript = `try{if(sessionStorage.getItem("${KEY}"))document.documentElement.classList.add("no-preload")}catch(e){}`;
