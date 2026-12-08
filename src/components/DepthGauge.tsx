"use client";

import { useEffect, useRef, useState } from "react";

type Layer = { id: string; label: string };

/**
 * The page's navigation: a rail of layer marks fixed to the right edge.
 * The layer under a line a third of the way down the screen is the one you are in;
 * its mark extends and its name shows. Structure after "Scrollspy Line Navigation" on 21st.dev.
 */
export function DepthGauge({ layers }: { layers: Layer[] }) {
  const [current, setCurrent] = useState(layers[0]?.id);
  const [ink, setInk] = useState<"light" | "dark">("dark");
  const ref = useRef<HTMLElement>(null);
  const phone = useRef<HTMLDetailsElement>(null);
  const currentLabel = layers.find((l) => l.id === current)?.label;

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = window.innerHeight / 3;
      let found = layers[0]?.id;
      for (const l of layers) {
        const el = document.getElementById(l.id);
        if (el && el.getBoundingClientRect().top <= line) found = l.id;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
        found = layers[layers.length - 1]?.id;
      }
      setCurrent(found);
      // Ink follows the ground behind the rail.
      const nav = ref.current;
      if (nav) {
        const r = nav.getBoundingClientRect();
        const under = document
          .elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2)
          .find((el) => !el.closest(".gauge"));
        setInk(under?.closest('[data-tone="light"]') ? "light" : "dark");
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [layers]);

  return (
    <>
    {/* On phones the rail becomes a small menu at the bottom edge, naming the layer you are in. */}
    <details ref={phone} className="gauge-phone">
      <summary className="gauge-phone__toggle">
        <span className="gauge-phone__label">Layer</span> {currentLabel}
      </summary>
      <ol className="gauge-phone__list">
        {layers.map((l) => (
          <li key={l.id}>
            <a
              href={`#${l.id}`}
              aria-current={l.id === current ? "location" : undefined}
              onClick={() => phone.current?.removeAttribute("open")}
            >
              {l.label}
            </a>
          </li>
        ))}
      </ol>
    </details>
    <nav ref={ref} className="gauge" aria-label="Layers of this page" data-ink={ink}>
      <ol className="gauge__list">
        {layers.map((l) => (
          <li key={l.id}>
            <a
              href={`#${l.id}`}
              className="gauge__mark"
              aria-current={l.id === current ? "location" : undefined}
              data-cursor={l.label}
            >
              <span className="gauge__name">{l.label}</span>
              <span className="gauge__line" aria-hidden />
            </a>
          </li>
        ))}
      </ol>
    </nav>
    </>
  );
}
