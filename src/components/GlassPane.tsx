"use client";

import { useEffect, useRef } from "react";
import { bake, burst, draw, drawCracks, easeOutQuart, fracture, step, type Fracture } from "@/lib/shards";

const HOLD_MS = 650;
const CHARGE_MS = 1100;
/** Anything a person might mean to press, select or drag is left alone. */
const INTERACTIVE = "a, button, input, textarea, select, label, summary, [role=button], [data-cursor], .portrait, .pile, .loose";

/**
 * The screen is a pane of glass. Press and hold on an empty part of the page, or click the same spot
 * in a fury, and it cracks from that point; let go and the glass falls away. Nothing on the page is harmed.
 */
export function GlassPane() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d")!;
    let f: Fracture | null = null;
    let mode: "idle" | "waiting" | "charging" | "falling" = "idle";
    let dpr = 1;
    let vw = 0;
    let vh = 0;
    let raf = 0;
    let last = 0;
    let holdTimer = 0;
    let chargeAt = 0;
    let down: { x: number; y: number; id: number } | null = null;
    const clicks: { x: number; y: number; t: number }[] = [];

    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      vw = window.innerWidth;
      vh = window.innerHeight;
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
    }

    // The glass takes the page's own ink, so the crack reads on grey paper and on the black sheet alike.
    const ink = () => {
      const c = getComputedStyle(document.body).color.match(/\d+/g) ?? ["23", "24", "26"];
      return `${c[0]}, ${c[1]}, ${c[2]}`;
    };
    let tone = "23, 24, 26";

    function glassFill(c: CanvasRenderingContext2D, s: { hx: number; hy: number; r: number; glint: boolean }) {
      const g = c.createLinearGradient(s.hx - s.r, s.hy - s.r, s.hx + s.r, s.hy + s.r);
      g.addColorStop(0, `rgba(${tone}, 0.14)`);
      g.addColorStop(0.5, `rgba(${tone}, 0.03)`);
      g.addColorStop(1, s.glint ? "rgba(200, 51, 31, 0.3)" : `rgba(${tone}, 0.09)`);
      c.fillStyle = g;
      c.fillRect(s.hx - s.r - 2, s.hy - s.r - 2, s.r * 2 + 4, s.r * 2 + 4);
    }

    function crack(x: number, y: number) {
      size();
      // Read the ink under the press point: toner on paper, paper on the black sheet.
      const under = document.elementFromPoint(x, y);
      const m = under ? getComputedStyle(under).color.match(/\d+/g) : null;
      tone = m ? `${m[0]}, ${m[1]}, ${m[2]}` : ink();
      f = fracture(vw, vh, { x, y }, 1.15);
      f.shards = bake(f.shards, null, vw, vh, dpr, `rgba(${tone}, 0.6)`, glassFill);
      chargeAt = performance.now();
      mode = "charging";
      document.documentElement.classList.add("is-cracking");
      window.getSelection()?.removeAllRanges();
      kick();
    }

    function fall(power: number) {
      if (!f) return;
      burst(f, power);
      mode = "falling";
      document.documentElement.classList.remove("is-cracking");
      if (navigator.vibrate) navigator.vibrate(25);
      kick();
    }

    function frame(now: number) {
      raf = 0;
      const dt = Math.min(0.033, (now - (last || now - 16)) / 1000);
      last = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!f) return;
      if (mode === "charging") {
        const p = Math.min(1, (now - chargeAt) / CHARGE_MS);
        drawCracks(ctx, f, 30 + easeOutQuart(p) * f.maxR, dpr, 0, 0, `rgba(${tone}, 0.8)`);
      } else if (mode === "falling") {
        // No floor: the glass falls out of the window.
        step(f.shards, dt, { left: -1e5, right: 1e5, floor: 1e6 }, 2200);
        draw(ctx, f.shards, dpr, 0, 0);
        if (f.shards.every((s) => s.y - s.r > vh)) {
          f = null;
          mode = "idle";
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          return;
        }
      }
      raf = requestAnimationFrame(frame);
    }
    const kick = () => {
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    const quiet = (t: EventTarget | null) => !(t instanceof Element) || !t.closest(INTERACTIVE);

    const onDown = (e: PointerEvent) => {
      if (mode !== "idle" || e.button > 0 || !quiet(e.target)) return;
      down = { x: e.clientX, y: e.clientY, id: e.pointerId };
      mode = "waiting";
      holdTimer = window.setTimeout(() => {
        if (mode === "waiting" && down) crack(down.x, down.y);
      }, HOLD_MS);
    };
    const onMove = (e: PointerEvent) => {
      if (mode === "waiting" && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) {
        // They are selecting text or scrolling, not pressing glass.
        clearTimeout(holdTimer);
        mode = "idle";
        down = null;
      }
    };
    const onUp = () => {
      clearTimeout(holdTimer);
      if (mode === "waiting") mode = "idle";
      if (mode === "charging") fall(Math.min(1, 0.35 + (performance.now() - chargeAt) / CHARGE_MS));
      down = null;
    };
    const onClick = (e: MouseEvent) => {
      if (mode !== "idle" || !quiet(e.target)) return;
      const now = performance.now();
      clicks.push({ x: e.clientX, y: e.clientY, t: now });
      while (clicks.length && now - clicks[0].t > 900) clicks.shift();
      const near = clicks.filter((c) => Math.hypot(c.x - e.clientX, c.y - e.clientY) < 60);
      if (near.length >= 4) {
        // Rage clicks get what they want.
        clicks.length = 0;
        crack(e.clientX, e.clientY);
        window.setTimeout(() => fall(0.9), 140);
      }
    };

    document.addEventListener("pointerdown", onDown);
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onUp);
    document.addEventListener("click", onClick);
    window.addEventListener("resize", size);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(holdTimer);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onUp);
      document.removeEventListener("click", onClick);
      window.removeEventListener("resize", size);
    };
  }, []);

  return <canvas ref={ref} className="glass-pane" aria-hidden />;
}
