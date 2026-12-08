"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Things arrive as the reader scrolls to them, in the copier's own manner: headlines print down,
 * paragraphs settle onto the page, prints scan in, portraits drop onto the desk, the rule cards are dealt,
 * and each highlighter stroke is drawn across its words.
 *
 * Driven by the Web Animations API, not by classes or attributes: React hydrates parts of the page after this
 * runs, and any attribute written here would not match the server's HTML. An animation touches no attribute.
 * Each piece waits, paused on its first frame, until it scrolls into view; once played it is cancelled,
 * which leaves the element exactly as the stylesheet draws it.
 */
type Kind = "print" | "rise" | "scan" | "drop" | "deal" | "mark";

const KINDS: [string, Kind][] = [
  ["main .headline:not(.cover *), main .monograph__title", "print"],
  ["main .scan:not(.cover *)", "scan"],
  ["main .team__member", "drop"],
  ["main .cards__item", "deal"],
  ["main .stroke", "mark"],
  [
    "main .sheet p:not(.cover *):not(.whisper):not(.jam-note):not(.card *), main .subhead, main .steps > li, main .desk > li, main .doubts > li, main .record__item, main .contact__facts > div, main .contact__actions, main .spread__credit, main .spread__text > a, main .chapter > *, main .monograph__brief > *",
    "rise",
  ],
];

const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
const SPRING = "cubic-bezier(0.34, 1.56, 0.64, 1)";

function build(el: HTMLElement, kind: Kind, i: number): Animation[] {
  switch (kind) {
    case "print":
      return [
        el.animate(
          [
            { clipPath: "inset(0 0 100% 0)", translate: "0 0.25em" },
            { clipPath: "inset(0 0 -0.2em 0)", translate: "0 0" },
          ],
          { duration: 900, easing: "steps(14)", fill: "both" },
        ),
      ];
    case "rise":
      return [
        el.animate(
          [
            { opacity: 0, translate: "0 22px" },
            { opacity: 1, translate: "0 0" },
          ],
          { duration: 700, delay: i * 80, easing: EASE_OUT, fill: "both" },
        ),
      ];
    case "scan": {
      const img = el.querySelector("img");
      if (!img) return [];
      return [img.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 1200, easing: "steps(20)", fill: "both" })];
    }
    case "drop":
      return [
        el.animate(
          [
            { opacity: 0, translate: "0 -48px", rotate: `${(i - 1.5) * 3}deg` },
            { opacity: 1, offset: 0.3 },
            { opacity: 1, translate: "0 0", rotate: "0deg" },
          ],
          { duration: 800, delay: i * 90, easing: SPRING, fill: "both" },
        ),
      ];
    case "deal":
      return [
        el.animate(
          [
            { opacity: 0, translate: "-30vw 40px", rotate: "-14deg" },
            { opacity: 1, translate: "0 0", rotate: "0deg" },
          ],
          { duration: 750, delay: i * 110, easing: EASE_OUT, fill: "both" },
        ),
      ];
    case "mark": {
      // On the cover the stroke waits for the cover to finish printing.
      const wait = el.closest(".cover") ? 1700 : 350;
      const ink = getComputedStyle(el.parentElement ?? el).color;
      const stamped = getComputedStyle(el).color;
      return [
        el.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], {
          duration: 650,
          delay: wait,
          easing: "cubic-bezier(0.65, 0, 0.35, 1)",
          fill: "both",
          pseudoElement: "::before",
        }),
        el.animate([{ color: ink }, { color: stamped }], { duration: 300, delay: wait + 250, fill: "both" }),
      ];
    }
  }
}

export function Reveals() {
  const pathname = usePathname();

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver === "undefined") return;

    // Played when the watched element comes into view. A clipped headline has no visible area to intersect,
    // so printed pieces are watched through their parent.
    const pending = new Map<Element, (() => void)[]>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          pending.get(e.target)?.forEach((play) => play());
          pending.delete(e.target);
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );

    const seen = new Set<Element>();
    const all: Animation[] = [];
    for (const [selector, kind] of KINDS) {
      const found = [...document.querySelectorAll<HTMLElement>(selector)].filter((el) => !seen.has(el));
      for (const el of found) {
        seen.add(el);
        // What is already on screen when the page opens stays put; only the cover stroke is drawn in.
        const box = el.getBoundingClientRect();
        if (box.top < innerHeight && box.bottom > 0 && !(kind === "mark" && el.closest(".cover"))) continue;
        // A step of delay for each earlier sibling of the same kind, so rows arrive one after another.
        let i = 0;
        for (let s = el.previousElementSibling; s && i < 8; s = s.previousElementSibling) if (found.includes(s as HTMLElement)) i++;
        let anims: Animation[] = [];
        try {
          anims = build(el, kind, i);
        } catch {
          continue; // a browser without pseudo-element animation simply skips that piece
        }
        anims.forEach((a) => a.pause());
        all.push(...anims);
        const target = kind === "print" && el.parentElement ? el.parentElement : el;
        pending.set(target, [...(pending.get(target) ?? []), () => {
          // A print the copier has jammed is left to the jam.
          if (kind === "scan" && el.dataset.jam) return anims.forEach((a) => a.cancel());
          anims.forEach((a) => {
            a.onfinish = () => a.cancel();
            a.play();
          });
        }]);
        io.observe(target);
      }
    }
    return () => {
      io.disconnect();
      all.forEach((a) => a.cancel());
    };
  }, [pathname]);

  return null;
}
