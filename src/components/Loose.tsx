"use client";

import { useEffect, useRef, type ReactNode } from "react";

type Mode = "hang" | "fall" | "return";

/**
 * A piece of type hanging by one corner, like a sign that lost a screw.
 * It sways on a damped spring, swings when the pointer brushes past, and falls when clicked:
 * it drops to the rule below, bounces and tumbles, then climbs back up and hangs again.
 */
export function Loose({ children, rest = 12, className = "" }: { children: ReactNode; rest?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.rotate = `${rest}deg`;
      return;
    }
    const host = el.closest<HTMLElement>("header, h2, h3, p") ?? el.parentElement!;
    const rest0 = (rest * Math.PI) / 180;
    let mode: Mode = "hang";
    let th = rest0 - 0.5; // start off-balance so it settles with a swing when first seen
    let om = 0;
    let x = 0;
    let y = 0;
    let vx = 0;
    let vy = 0;
    let floor = 0;
    let t0 = 0;
    let from = { x: 0, y: 0, th: 0 };
    let raf = 0;
    let wake = 0;
    let last = 0;
    let visible = false;
    let resting = 0;
    let nextGust = performance.now() + 6000 + Math.random() * 9000;
    const ptr = { x: 0, y: 0, t: 0 };

    const render = () => {
      el.style.transform = `translate(${x}px, ${y}px) rotate(${th}rad)`;
    };

    function frame(now: number) {
      raf = 0;
      const dt = Math.min(0.033, (now - (last || now - 16)) / 1000);
      last = now;

      if (mode === "hang") {
        // A damped torsion spring around the resting tilt.
        const k = 70;
        const c = 2.4;
        om += (-k * (th - rest0) - c * om) * dt;
        th += om * dt;
        if (now > nextGust) {
          // Now and then a draught catches it.
          om += (Math.random() - 0.5) * 3.2;
          nextGust = now + 7000 + Math.random() * 12000;
        }
      } else if (mode === "fall") {
        vy += 2600 * dt;
        x += vx * dt;
        y += vy * dt;
        th += om * dt;
        if (y > floor) {
          y = floor;
          vy *= -0.42;
          vx *= 0.7;
          om = om * 0.5 + vx * 0.01;
          if (Math.abs(vy) < 80) vy = 0;
        }
        const still = y >= floor - 0.5 && Math.abs(vy) < 1 && Math.abs(vx) < 12;
        vx *= still ? 0.85 : 1;
        om *= still ? 0.85 : 1;
        resting = still ? resting + dt : 0;
        if (resting > 1.6) {
          mode = "return";
          t0 = now;
          from = { x, y, th };
        }
      } else {
        const p = Math.min(1, (now - t0) / 900);
        const e = p < 1 ? 1 - Math.pow(1 - p, 3) : 1;
        const lift = Math.sin(p * Math.PI) * -40;
        x = from.x * (1 - e);
        y = from.y * (1 - e) + lift;
        th = from.th + (rest0 - 0.9 - from.th) * e;
        if (p >= 1) {
          mode = "hang";
          x = 0;
          y = 0;
          om = 0;
        }
      }
      render();
      const calm = mode === "hang" && Math.abs(om) < 0.004 && Math.abs(th - rest0) < 0.002;
      if (!visible) return;
      if (!calm) raf = requestAnimationFrame(frame);
      else {
        // Asleep until the next draught.
        clearTimeout(wake);
        wake = window.setTimeout(kick, Math.max(0, nextGust - now));
      }
    }
    const kick = () => {
      if (!raf && visible) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    const onMove = (e: PointerEvent) => {
      const now = performance.now();
      const dt = Math.max(8, now - ptr.t) / 1000;
      const vxp = (e.clientX - ptr.x) / dt;
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.t = now;
      if (mode !== "hang") return;
      const r = el.getBoundingClientRect();
      const near = e.clientX > r.left - 30 && e.clientX < r.right + 30 && e.clientY > r.top - 30 && e.clientY < r.bottom + 30;
      if (near) {
        om += Math.max(-1600, Math.min(1600, vxp)) * 0.0028;
        kick();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (mode !== "hang") return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const hr = host.getBoundingClientRect();
      floor = Math.max(30, hr.bottom - r.bottom + 6);
      mode = "fall";
      vx = (Math.random() - 0.3) * 260;
      vy = -380;
      om = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 5);
      kick();
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      kick();
    });
    io.observe(el);
    window.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("click", onClick);
    render();
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(wake);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      el.removeEventListener("click", onClick);
    };
  }, [rest]);

  return (
    <span ref={ref} className={`loose ${className}`} data-cursor="Pull">
      {children}
    </span>
  );
}

/** A title whose last letter hangs loose. */
export function LooseTitle({ text, rest }: { text: string; rest?: number }) {
  const head = text.slice(0, -1);
  const tail = text.slice(-1);
  return (
    <>
      {head}
      <Loose rest={rest}>{tail}</Loose>
    </>
  );
}
