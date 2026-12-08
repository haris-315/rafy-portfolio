"use client";

import { useState } from "react";
import type { Law } from "@/lib/content";
import { DoctrineTrigger } from "./Doctrine";
import { Note } from "./Marginalia";

/**
 * The six rules as a pile of photocopied index cards, dealt a little crooked.
 * Tap a card to flip it: the front is the rule, the back is how it works in practice and what it leaves behind.
 */
export function RuleCards({ laws, note }: { laws: Law[]; note: string }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ol className="cards">
      {laws.map((l, i) => {
        const flipped = open === l.numeral;
        return (
          <li key={l.numeral} className="cards__item" style={{ "--deal": `${((i * 37) % 7) - 3}deg` } as React.CSSProperties}>
            <button
              type="button"
              className="card"
              data-flipped={flipped || undefined}
              aria-pressed={flipped}
              aria-label={`${l.name}. ${flipped ? "Showing how it works" : "Flip for how it works"}`}
              onClick={() => setOpen(flipped ? null : l.numeral)}
              data-cursor={flipped ? "Back" : "Flip"}
            >
              <span className="card__face card__front" aria-hidden={flipped}>
                <span className="card__no">{i + 1}</span>
                <span className="card__name">{l.name}</span>
                <span className="card__maxim">{l.maxim}</span>
              </span>
              <span className="card__face card__back" aria-hidden={!flipped}>
                <span className="card__practice">{l.practice}</span>
                <span className="card__yields">
                  <strong>Leaves behind:</strong> {l.yields}
                </span>
              </span>
            </button>
            {flipped && (
              <DoctrineTrigger law={l.numeral} className="card__more text-link" cursor="Open">
                Read it in full
              </DoctrineTrigger>
            )}
            {l.numeral === "II" && (
              <Note className="cards__note" arrow="up-left" tilt={-3} delay={400}>
                {note}
              </Note>
            )}
          </li>
        );
      })}
    </ol>
  );
}
