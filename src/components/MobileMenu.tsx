"use client";

import Link from "next/link";
import { useEffect, useState, type MouseEvent } from "react";
import { DoctrineTrigger } from "./Doctrine";

type Item = { label: string; href: string };

/**
 * The phone header: the name and one Menu button. The menu prints down over the page as a dark sheet
 * with every section in big type, The Canon, and the way to get in touch.
 */
export function MobileMenu({ nav, contact, canon, email }: { nav: Item[]; contact: Item; canon: string; email: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("menu-open", open);
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Any link or button inside the menu closes it once it has done its job.
  const closeOnPick = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest("a, button")) setOpen(false);
  };

  return (
    <>
      <button type="button" className="masthead__menu" aria-expanded={open} aria-controls="phone-menu" onClick={() => setOpen((o) => !o)}>
        {open ? "Close" : "Menu"}
      </button>
      <div id="phone-menu" className="menu" data-open={open || undefined} inert={!open} onClick={closeOnPick}>
        <ol className="menu__links">
          {[...nav, contact].map((s, i) => (
            <li key={s.href} style={{ "--i": i } as React.CSSProperties}>
              <Link href={s.href}>
                <small>{String(i + 1).padStart(2, "0")}</small>
                {s.label}
              </Link>
            </li>
          ))}
        </ol>
        <div className="menu__foot">
          <DoctrineTrigger className="menu__canon">{canon}</DoctrineTrigger>
          <a href={`mailto:${email}`} className="menu__email">
            {email}
          </a>
        </div>
      </div>
    </>
  );
}
