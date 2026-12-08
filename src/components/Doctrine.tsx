"use client";

import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Law } from "@/lib/content";

type VolumeRef = { slug: string; numeral: string; title: string; doctrine: string[] };

type DoctrineState = { open: (numeral?: string) => void };

const DoctrineContext = createContext<DoctrineState | null>(null);

const HASH = "#doctrine";

export function DoctrineProvider({
  name,
  subtitle,
  preface,
  laws,
  volumes,
  children,
}: {
  name: string;
  subtitle: string;
  preface: string;
  laws: Law[];
  volumes: VolumeRef[];
  children: ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const open = useCallback(
    (numeral?: string) => {
      returnFocus.current = document.activeElement as HTMLElement | null;
      const i = numeral ? laws.findIndex((l) => l.numeral === numeral) : -1;
      if (i >= 0) setActive(i);
      setIsOpen(true);
    },
    [laws],
  );

  const close = useCallback(() => {
    setIsOpen(false);
    if (window.location.hash.startsWith(HASH)) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    returnFocus.current?.focus();
  }, []);

  // Deep links: /#doctrine or /#doctrine-iv open the panel on that law.
  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.toLowerCase();
      if (!h.startsWith(HASH)) return;
      open(h.slice(HASH.length + 1).toUpperCase() || undefined);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [open]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("doctrine-open", isOpen);
    if (!isOpen) return;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        setActive((a) => Math.min(a + 1, laws.length - 1));
      }
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        setActive((a) => Math.max(a - 1, 0));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, close, laws.length]);

  // Keep the active law visible in the horizontally scrolling index on small screens.
  useEffect(() => {
    if (!isOpen) return;
    panelRef.current
      ?.querySelector('[aria-current="true"]')
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active, isOpen]);

  const law = laws[active];
  const appliedIn = volumes.filter((v) => v.doctrine.includes(law.numeral));

  return (
    <DoctrineContext.Provider value={{ open }}>
      {children}
      <div className="doctrine-scrim" data-open={isOpen} onClick={close} aria-hidden />
      <aside
        ref={panelRef}
        className="doctrine"
        data-open={isOpen}
        role="dialog"
        aria-modal="true"
        aria-labelledby="doctrine-title"
        aria-hidden={!isOpen}
        inert={!isOpen}
        tabIndex={-1}
        data-lenis-prevent
      >
        <header className="doctrine__head">
          <div>
            <p className="label">Proprietary method · Plate {law.numeral} of {laws[laws.length - 1].numeral}</p>
            <h2 id="doctrine-title" className="doctrine__title">{name}</h2>
            <p className="doctrine__subtitle">{subtitle}</p>
          </div>
          <button className="doctrine__close" onClick={close}>
            Close <kbd>Esc</kbd>
          </button>
        </header>

        <p className="doctrine__preface">{preface}</p>

        <div className="doctrine__body">
          <ol className="doctrine__index" aria-label="Laws">
            {laws.map((l, i) => (
              <li key={l.numeral}>
                <button
                  className="doctrine__law-link"
                  aria-current={i === active}
                  onClick={() => setActive(i)}
                >
                  <span className="numeral">{l.numeral}</span>
                  <span>{l.name}</span>
                </button>
              </li>
            ))}
          </ol>

          <article className="doctrine__plate" key={law.numeral} aria-live="polite">
            <span className="doctrine__big-numeral" aria-hidden>
              {law.numeral}
            </span>
            <h3 className="doctrine__law-name">{law.name}</h3>
            <p className="doctrine__maxim">&ldquo;{law.maxim}&rdquo;</p>
            <div className="doctrine__columns">
              <div>
                <p className="label">Practice</p>
                <p>{law.practice}</p>
              </div>
              <div>
                <p className="label">Yields</p>
                <p>{law.yields}</p>
              </div>
            </div>
            {appliedIn.length > 0 && (
              <div className="doctrine__applied">
                <p className="label">Demonstrated in</p>
                <ul>
                  {appliedIn.map((v) => (
                    <li key={v.slug}>
                      <Link href={`/volumes/${v.slug}`} onClick={close}>
                        <span className="numeral">Vol. {v.numeral}</span> {v.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <nav className="doctrine__step" aria-label="Step through laws">
              <button disabled={active === 0} onClick={() => setActive(active - 1)}>
                Previous law
              </button>
              <button
                disabled={active === laws.length - 1}
                onClick={() => setActive(active + 1)}
              >
                Next law
              </button>
            </nav>
          </article>
        </div>
      </aside>
    </DoctrineContext.Provider>
  );
}

export function DoctrineTrigger({
  law,
  className,
  cursor,
  children,
}: {
  law?: string;
  className?: string;
  cursor?: string;
  children: ReactNode;
}) {
  const ctx = useContext(DoctrineContext);
  return (
    <button
      type="button"
      className={className}
      aria-haspopup="dialog"
      data-cursor={cursor}
      onClick={() => ctx?.open(law)}
    >
      {children}
    </button>
  );
}
