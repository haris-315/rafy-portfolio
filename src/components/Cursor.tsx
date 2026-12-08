"use client";

import { useEffect, useRef } from "react";

/** A trailing cursor that grows and shows a label over elements marked with data-cursor. */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const el = ref.current!;
    const pos = { x: -100, y: -100, tx: -100, ty: -100 };
    let raf = 0;

    const loop = () => {
      pos.x += (pos.tx - pos.x) * 0.2;
      pos.y += (pos.ty - pos.y) * 0.2;
      el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    const sync = (under: Element | null) => {
      const target = under?.closest<HTMLElement>("[data-cursor]");
      const label = target?.dataset.cursor ?? "";
      el.dataset.active = target ? "true" : "false";
      if (labelRef.current && labelRef.current.textContent !== label) labelRef.current.textContent = label;
    };
    const onMove = (e: PointerEvent) => {
      pos.tx = e.clientX;
      pos.ty = e.clientY;
      sync(e.target as Element | null);
    };
    // Content moves under a still pointer while scrolling, so re-check what it is over.
    const onScroll = () => sync(document.elementFromPoint(pos.tx, pos.ty));
    const onLeave = () => (el.dataset.hidden = "true");
    const onEnter = () => (el.dataset.hidden = "false");

    el.dataset.enabled = "true";
    raf = requestAnimationFrame(loop);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    document.documentElement.addEventListener("pointerenter", onEnter);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.documentElement.removeEventListener("pointerenter", onEnter);
    };
  }, []);

  return (
    <div ref={ref} className="cursor" aria-hidden>
      <span ref={labelRef} className="cursor__label" />
    </div>
  );
}
