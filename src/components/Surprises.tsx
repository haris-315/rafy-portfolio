"use client";

import { useEffect, useRef, useState } from "react";

const IDLE_MS = 15000;
const MAX_WHISPERS = 4;

/**
 * Small things that happen to the reader, none of them announced:
 * - anything they select stays marked in highlighter, like a zine they own (Esc clears);
 * - once a visit, one print further down the page jams in the copier until they click it;
 * - if they stop moving for a while, a pencil note turns up in the corner.
 */
export function Surprises({ lines }: { lines: string[] }) {
  const [whisper, setWhisper] = useState<string | null>(null);
  const last = useRef(-1);

  // Highlighter that stays.
  useEffect(() => {
    if (typeof CSS === "undefined" || !("highlights" in CSS) || typeof Highlight === "undefined") return;
    const pen = new Highlight();
    CSS.highlights.set("pen", pen);

    const keep = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
      const range = sel.getRangeAt(0);
      const text = range.toString().trim();
      const host = range.commonAncestorContainer instanceof Element ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement;
      if (!text || text.length > 600 || !host?.closest("main") || host.closest("input, textarea, button")) return;
      pen.add(range.cloneRange());
    };
    const clear = (e: KeyboardEvent) => {
      if (e.key === "Escape") pen.clear();
    };
    document.addEventListener("mouseup", keep);
    document.addEventListener("touchend", keep);
    document.addEventListener("keydown", clear);
    return () => {
      document.removeEventListener("mouseup", keep);
      document.removeEventListener("touchend", keep);
      document.removeEventListener("keydown", clear);
      CSS.highlights.delete("pen");
    };
  }, []);

  // The paper jam.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      if (sessionStorage.getItem("jammed")) return;
      sessionStorage.setItem("jammed", "1");
    } catch {}
    const prints = [...document.querySelectorAll<HTMLElement>("main .spread__image")].filter(
      (el) => el.getBoundingClientRect().top > window.innerHeight * 1.5,
    );
    if (!prints.length) return;
    const print = prints[Math.floor(Math.random() * prints.length)];
    print.dataset.jam = "true";
    const note = document.createElement("span");
    note.className = "jam-note";
    note.setAttribute("aria-hidden", "true");
    note.textContent = "copier jammed. click it.";
    print.parentElement?.appendChild(note);

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          print.classList.add("is-jamming");
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(print);

    const unjam = (e: Event) => {
      if (print.dataset.jam !== "true") return;
      // The first click fixes the copier; it does not follow the link underneath.
      e.preventDefault();
      e.stopPropagation();
      delete print.dataset.jam;
      print.classList.remove("is-jamming");
      print.classList.add("is-unjamming");
      note.remove();
    };
    print.addEventListener("click", unjam, true);
    return () => {
      io.disconnect();
      print.removeEventListener("click", unjam, true);
    };
  }, []);

  // Pencil notes for a reader who has gone quiet.
  useEffect(() => {
    let timer = 0;
    let shown = 0;
    const arm = () => {
      clearTimeout(timer);
      setWhisper(null);
      if (shown >= MAX_WHISPERS) return;
      timer = window.setTimeout(() => {
        let i = Math.floor(Math.random() * lines.length);
        if (i === last.current) i = (i + 1) % lines.length;
        last.current = i;
        shown++;
        setWhisper(lines[i]);
      }, IDLE_MS);
    };
    const events = ["scroll", "pointermove", "keydown", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, arm, { passive: true }));
    arm();
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, arm));
    };
  }, [lines]);

  return (
    <p className="whisper" data-open={whisper ? "true" : undefined} aria-hidden>
      {whisper}
    </p>
  );
}
