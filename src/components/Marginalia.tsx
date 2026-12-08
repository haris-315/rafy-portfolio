"use client";

import { annotate } from "rough-notation";
import type { RoughAnnotationType } from "rough-notation/lib/model";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

// The author's pen: handwritten notes, rough marks and a signature layered over
// the typeset page. Everything waits until it scrolls into view, then draws itself.

function useInView<T extends Element>(margin = "0px 0px -15% 0px") {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);
  return [ref, seen] as const;
}

export type ArrowDir = "down-left" | "down-right" | "up-left" | "up-right" | "none";

/** A hand-drawn arrow: one authored stroke, mirrored for each direction. */
function Arrow({ dir }: { dir: ArrowDir }) {
  if (dir === "none") return null;
  const flipX = dir.endsWith("right") ? -1 : 1;
  const flipY = dir.startsWith("up") ? -1 : 1;
  return (
    <svg
      className="note__arrow"
      viewBox="0 0 90 64"
      style={{ transform: `scale(${flipX}, ${flipY})` }}
      aria-hidden
    >
      <path className="note__stroke" d="M84 5 C 70 9, 58 22, 46 34 S 22 54, 9 55" pathLength={1} />
      <path className="note__stroke note__stroke--head" d="M21 45 L 8 55.5 L 22 61" pathLength={1} />
    </svg>
  );
}

export function Note({
  children,
  arrow = "none",
  tilt = -3,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  arrow?: ArrowDir;
  tilt?: number;
  className?: string;
  delay?: number;
}) {
  const [ref, seen] = useInView<HTMLSpanElement>();
  return (
    <span
      ref={ref}
      className={`note note--${arrow} ${className}`}
      data-shown={seen}
      style={{ "--tilt": `${tilt}deg`, "--delay": `${delay}ms` } as CSSProperties}
      aria-hidden
    >
      <Arrow dir={arrow} />
      <span className="note__text">{children}</span>
    </span>
  );
}

/** Wraps inline text and draws a rough pen mark over it when it comes into view. */
export function Mark({
  children,
  type = "underline",
  delay = 300,
  padding = 4,
}: {
  children: ReactNode;
  type?: RoughAnnotationType;
  delay?: number;
  padding?: number;
}) {
  const [ref, seen] = useInView<HTMLSpanElement>("0px 0px -25% 0px");
  useEffect(() => {
    const el = ref.current;
    if (!seen || !el) return;
    const color = getComputedStyle(el).getPropertyValue("--signal").trim() || "#a3261a";
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mark = annotate(el, {
      type,
      color,
      strokeWidth: type === "highlight" ? 1 : 2,
      padding,
      iterations: 2,
      multiline: true,
      animate: !reduced,
      animationDuration: 900,
    });
    const t = setTimeout(() => mark.show(), delay);
    return () => {
      clearTimeout(t);
      mark.remove();
    };
  }, [seen, type, delay, padding, ref]);
  return (
    <span ref={ref} className="mark">
      {children}
    </span>
  );
}

/** A signature that writes itself left to right. */
export function Signature({ name, className = "" }: { name: string; className?: string }) {
  const [ref, seen] = useInView<HTMLSpanElement>();
  return (
    <span ref={ref} className={`signature ${className}`} data-shown={seen} aria-label={`Signed, ${name}`}>
      {name}
    </span>
  );
}

/** The author's local time, with a line about what they are probably doing. */
export function LocalTime({
  timeZone,
  place,
  moods,
}: {
  timeZone: string;
  place: string;
  moods: { from: number; text: string }[];
}) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  if (!now) return <span className="local-time">{place}</span>;
  const time = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit" }).format(now);
  const hour = Number(time.slice(0, 2));
  const mood = [...moods].reverse().find((m) => hour >= m.from)?.text ?? moods[0].text;
  return (
    <span className="local-time">
      {place}, {time} <span className="local-time__mood">({mood})</span>
    </span>
  );
}
