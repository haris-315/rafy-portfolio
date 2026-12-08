"use client";

import { useEffect, useRef } from "react";

/** A live waveform along the bottom of the hero. Pointer speed raises its amplitude, like a voice. */
export function SignalLine() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const color = getComputedStyle(canvas).getPropertyValue("--signal").trim() || "#a3261a";
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let raf = 0;
    let energy = 0.15;
    let target = 0.15;
    let last = { x: 0, y: 0, t: 0 };
    let visible = true;

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now: number) => {
      raf = 0;
      const t = now / 1000;
      energy += (target - energy) * 0.06;
      target += (0.15 - target) * 0.03;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      const mid = h / 2;
      for (let x = 0; x <= w; x += 3) {
        const u = x / w;
        const envelope = Math.sin(Math.PI * u) ** 2;
        const y =
          mid +
          envelope *
            energy *
            mid *
            (0.6 * Math.sin(u * 38 - t * 5.2) + 0.3 * Math.sin(u * 91 + t * 3.1) + 0.25 * Math.sin(u * 13 - t * 1.7));
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      if (visible && !reduced) raf = requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      const dt = Math.max(16, e.timeStamp - last.t);
      const speed = Math.hypot(e.clientX - last.x, e.clientY - last.y) / dt;
      last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      target = Math.min(1, 0.15 + speed * 0.5);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(draw);
    });

    resize();
    io.observe(canvas);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove);
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={ref} className="signal-line" aria-hidden />;
}
