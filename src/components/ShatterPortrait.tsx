"use client";

import { useEffect, useRef } from "react";
import { onReady } from "@/lib/ready";
import {
  bake,
  burst,
  draw,
  drawCracks,
  easeOutQuart,
  fracture,
  prepareRebuild,
  rebuild,
  step,
  type Fracture,
} from "@/lib/shards";

type State = "loading" | "intro" | "idle" | "charging" | "broken" | "rebuilding";

const CHARGE_MS = 900;
const REST_MS = 3400;

/**
 * The hero portrait, as a pane of glass. It assembles from flying shards on load.
 * Press it and cracks spread from the pointer (hold to hit harder); release and it shatters,
 * the pieces fall and bounce across the hero and can be kicked around, then it rebuilds itself.
 */
export function ShatterPortrait({ src, alt }: { src: string; alt: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const stage = wrap.closest<HTMLElement>(".hero__stage") ?? wrap;
    const hero = wrap.closest<HTMLElement>(".hero") ?? stage;
    const ctx = canvas.getContext("2d")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const signal = getComputedStyle(wrap).getPropertyValue("--signal").trim() || "#a3261a";

    const img = new Image();
    img.src = src;
    let tex: HTMLCanvasElement | null = null;
    let cracks: HTMLCanvasElement | null = null;

    let state: State = "loading";
    let f: Fracture | null = null;
    let w = 0;
    let h = 0;
    let ox = 0;
    let oy = 0;
    let sw = 0;
    let sh = 0;
    let dpr = 1;
    let raf = 0;
    let last = 0;
    let since = 0; // ms in the current state
    let pressAt = 0;
    let visible = true;
    const pointer = { x: 0, y: 0, vx: 0, vy: 0, t: 0 };

    const setState = (s: State) => {
      state = s;
      since = 0;
      stage.dataset.portrait = s;
    };

    function measure() {
      const sr = stage.getBoundingClientRect();
      const fr = wrap.getBoundingClientRect();
      w = fr.width;
      h = fr.height;
      sw = sr.width;
      sh = sr.height;
      ox = fr.left - sr.left;
      oy = fr.top - sr.top;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      // The canvas covers the whole hero, so shards can fly past the figure.
      canvas.style.left = `${-ox}px`;
      canvas.style.top = `${-oy}px`;
      canvas.style.width = `${sw}px`;
      canvas.style.height = `${sh}px`;
      canvas.width = Math.round(sw * dpr);
      canvas.height = Math.round(sh * dpr);
      if (w && h && img.naturalWidth) {
        tex = document.createElement("canvas");
        tex.width = Math.round(w * dpr);
        tex.height = Math.round(h * dpr);
        const t = tex.getContext("2d")!;
        t.scale(dpr, dpr);
        t.drawImage(img, 0, 0, w, h);
      }
    }

    /** One hairline crack at rest, off-centre near the top corner, so the print reads as glass before anyone touches it. */
    function paintIdle() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!w || !h) return;
      // A fixed jag so it looks the same on every visit, like a real crack in a real pane.
      const jag = [
        [0.97, 0.06],
        [0.9, 0.1],
        [0.86, 0.09],
        [0.8, 0.15],
        [0.74, 0.16],
        [0.7, 0.21],
      ];
      ctx.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
      ctx.strokeStyle = "rgba(23, 24, 26, 0.75)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      jag.forEach(([x, y], i) => (i ? ctx.lineTo(x * w, y * h) : ctx.moveTo(x * w, y * h)));
      ctx.moveTo(0.86 * w, 0.09 * h);
      ctx.lineTo(0.84 * w, 0.045 * h);
      ctx.stroke();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    function drawSilhouetteCracks(fr: Fracture, reach: number, color: string) {
      // Cracks only run through the figure, so they are drawn on their own layer and cut to its silhouette.
      if (!cracks || cracks.width !== tex?.width) {
        cracks = document.createElement("canvas");
        cracks.width = Math.round(w * dpr);
        cracks.height = Math.round(h * dpr);
      }
      const cc = cracks.getContext("2d")!;
      cc.globalCompositeOperation = "source-over";
      cc.clearRect(0, 0, cracks.width, cracks.height);
      drawCracks(cc, fr, reach, dpr, 0, 0, color);
      if (tex) {
        cc.globalCompositeOperation = "destination-in";
        cc.drawImage(tex, 0, 0);
      }
      ctx.drawImage(cracks, ox * dpr, oy * dpr);
    }

    function crack(at: { x: number; y: number }, density = 1) {
      f = fracture(w, h, at, density);
      f.shards = bake(f.shards, tex, w, h, dpr, "rgba(237, 231, 218, 0.32)");
    }

    function shatter(power: number) {
      if (!f) return;
      burst(f, power);
      setState("broken");
      hero.style.setProperty("--shake", `${4 + power * 10}px`);
      hero.classList.remove("is-shaken");
      void hero.offsetWidth; // restart the shake animation
      hero.classList.add("is-shaken");
      if (navigator.vibrate) navigator.vibrate(18 + power * 30);
      window.dispatchEvent(new CustomEvent("hero:shatter", { detail: { power } }));
      kick();
    }

    function startRebuild() {
      if (!f) return;
      prepareRebuild(f.shards);
      setState("rebuilding");
      kick();
    }

    function intro() {
      // The pane flies in from everywhere, then locks together.
      crack({ x: w * 0.5, y: h * 0.32 }, 0.8);
      if (!f) return;
      for (const s of f.shards) {
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.max(sw, sh) * (0.45 + Math.random() * 0.5);
        s.x = s.hx + Math.cos(ang) * dist;
        s.y = s.hy + Math.sin(ang) * dist - sh * 0.2;
        s.a = (Math.random() - 0.5) * 8;
      }
      prepareRebuild(f.shards, 520);
      setState("rebuilding");
      stage.dataset.portrait = "intro";
      kick();
    }

    function frame(now: number) {
      raf = 0;
      const dt = Math.min(0.033, (now - (last || now)) / 1000);
      last = now;
      since += dt * 1000;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (state === "charging" && f) {
        const p = Math.min(1, (now - pressAt) / CHARGE_MS);
        const reach = 24 + easeOutQuart(p) * f.maxR * 0.9;
        drawSilhouetteCracks(f, reach, "rgba(237, 231, 218, 0.9)");
        // Tension: the pane trembles harder the longer you hold.
        const j = p * 3.2;
        wrap.style.translate = `${(Math.random() - 0.5) * j}px ${(Math.random() - 0.5) * j}px`;
      }

      if (state === "broken" && f) {
        // A fast pointer sweeping through the pile kicks the pieces it touches.
        const age = now - pointer.t;
        if (age < 80) {
          const px = pointer.x - ox;
          const py = pointer.y - oy;
          for (const s of f.shards) {
            const d = Math.hypot(s.x - px, s.y - py);
            if (d < s.r + 36) {
              s.vx += pointer.vx * 0.5;
              s.vy += pointer.vy * 0.5 - 120;
              s.va += (Math.random() - 0.5) * 6;
            }
          }
        }
        const moving = step(f.shards, dt, { left: -ox, right: sw - ox, floor: sh - oy - 6 });
        draw(ctx, f.shards, dpr, ox, oy);
        if (!moving && since > REST_MS) startRebuild();
      }

      if (state === "rebuilding" && f) {
        const done = rebuild(f.shards, since);
        draw(ctx, f.shards, dpr, ox, oy);
        if (done) {
          f = null;
          setState("idle");
          paintIdle();
          return;
        }
      }

      if (visible && state !== "idle" && state !== "loading") raf = requestAnimationFrame(frame);
    }

    function kick() {
      if (!raf && visible) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    }

    const local = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    const onDown = (e: PointerEvent) => {
      if (reduced || e.button > 0) return;
      if (state === "broken") {
        startRebuild();
        return;
      }
      if (state !== "idle") return;
      wrap.setPointerCapture(e.pointerId);
      crack(local(e));
      pressAt = performance.now();
      setState("charging");
      kick();
    };
    const onUp = () => {
      if (state !== "charging") return;
      wrap.style.translate = "";
      const held = performance.now() - pressAt;
      shatter(Math.max(0.28, Math.min(1, held / CHARGE_MS)));
    };
    const onHeroMove = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const now = performance.now();
      const dt = Math.max(1, now - pointer.t) / 1000;
      pointer.vx = Math.max(-1600, Math.min(1600, (x - pointer.x) / dt));
      pointer.vy = Math.max(-1600, Math.min(1600, (y - pointer.y) / dt));
      pointer.x = x;
      pointer.y = y;
      pointer.t = now;
    };

    function start() {
      measure();
      if (reduced) {
        setState("idle");
        paintIdle();
        return;
      }
      intro();
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      kick();
    });
    io.observe(stage);
    const ro = new ResizeObserver(() => {
      measure();
      // A resize mid-flight would misplace the pieces: finish the pane instantly.
      if (state !== "idle" && state !== "loading") {
        f = null;
        wrap.style.translate = "";
        setState("idle");
      }
      if (state === "idle") paintIdle();
    });
    ro.observe(stage);

    const stopReady = onReady(() => {
      if (img.complete && img.naturalWidth) start();
      else img.addEventListener("load", start, { once: true });
    });

    wrap.addEventListener("pointerdown", onDown);
    wrap.addEventListener("pointerup", onUp);
    wrap.addEventListener("pointercancel", onUp);
    hero.addEventListener("pointermove", onHeroMove);
    return () => {
      stopReady();
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      wrap.removeEventListener("pointerdown", onDown);
      wrap.removeEventListener("pointerup", onUp);
      wrap.removeEventListener("pointercancel", onUp);
      hero.removeEventListener("pointermove", onHeroMove);
    };
  }, [src]);

  return (
    <div ref={wrapRef} className="portrait" data-cursor="Break">
      {/* eslint-disable-next-line @next/next/no-img-element -- swapped for shards on the canvas; next/image adds nothing here */}
      <img className="portrait__photo" src={src} alt={alt} draggable={false} />
      <canvas ref={canvasRef} className="portrait__shards" aria-hidden />
    </div>
  );
}
