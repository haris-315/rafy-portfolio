import type { CSSProperties } from "react";
import { site } from "@/lib/content";
import { Note } from "./Marginalia";
import { ShatterPortrait } from "./ShatterPortrait";

/**
 * The cover of the zine: his name pasted in solid toner across the top, and the photocopied portrait
 * pasted under it as a print, slightly off square. The print is a pane of glass: press it and it breaks.
 */
export function Hero() {
  const { hero, marginalia, zine } = site;
  const name = hero.nameLines.join(" ");

  return (
    <section id="cover" className="hero sheet cover" data-tone="light" aria-label={`${name}, ${hero.plainRole}`}>
      <div className="hero__stage cover__stage">
        <h1 className="cover__name">
          {name}
          <span className="sr-only">, {hero.plainRole}</span>
        </h1>
        <div className="hero__figure cover__print" style={{ "--print-ratio": 1 } as CSSProperties}>
          <ShatterPortrait src={zine.hero.print} alt={`Photocopied portrait of ${name}`} />
          <Note className="cover__note" arrow="down-right" tilt={-6} delay={2200}>
            {marginalia.hero}
          </Note>
        </div>
        <div className="cover__copy">
          <p className="cover__lede">
            {zine.hero.lead} <span className="stroke">{zine.hero.stroke}</span>
            {zine.hero.tail}
          </p>
          <p className="cover__role">{zine.hero.role}</p>
          <div className="cover__actions">
            <a href="#volumes" className="button" data-cursor="Work">
              {hero.ctaWork}
            </a>
            <a href={site.commission.channels[0].href} className="text-link">
              {hero.ctaEmail}
            </a>
          </div>
          <p className="cover__try">{zine.hero.hint}</p>
        </div>
      </div>
    </section>
  );
}
