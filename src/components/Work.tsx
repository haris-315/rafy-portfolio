import Image from "next/image";
import Link from "next/link";
import type { Volume } from "@/lib/content";
import { Note } from "./Marginalia";
import { Reveal } from "./Reveal";

/** A featured case study, laid out for scanning: diagram, headline result, problem, role, outcome, stack. */
export function WorkCard({ volume: v, delay = 0 }: { volume: Volume; delay?: number }) {
  return (
    <Reveal as="li" className="work-card" delay={delay}>
      <Link href={`/volumes/${v.slug}`} className="work-card__link" data-cursor="Read">
        <div className="work-card__cover">
          {/* Intrinsic width/height (not `fill`) so the image keeps its own size even before CSS loads. */}
          <Image
            src={v.cover}
            alt={`Diagram: ${v.problem}`}
            width={1600}
            height={900}
            sizes="(max-width: 960px) 100vw, 720px"
            className="work-card__image"
          />
          <span className="label work-card__principal">{v.principal}</span>
          <span className="work-card__numeral" aria-hidden>
            {v.numeral}
          </span>
        </div>
        <div className="work-card__body">
          <p className="work-card__highlight">
            <span className="work-card__highlight-value">{v.highlight.value}</span>
            <span className="label">{v.highlight.label}</span>
          </p>
          <h3 className="work-card__title">{v.title}</h3>
          <dl className="work-card__facts">
            <div>
              <dt className="label">Problem</dt>
              <dd>{v.problem}</dd>
            </div>
            <div>
              <dt className="label">My role</dt>
              <dd>{v.role}</dd>
            </div>
            <div>
              <dt className="label">Outcome</dt>
              <dd>{v.outcome}</dd>
            </div>
          </dl>
          <ul className="chips" aria-label="Tech used">
            {v.instruments.slice(0, 6).map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <span className="work-card__cta">
            Read case study <span aria-hidden>→</span>
          </span>
        </div>
      </Link>
      {v.note && (
        <Note className="work-card__note" arrow="down-left" tilt={-5} delay={500}>
          {v.note}
        </Note>
      )}
    </Reveal>
  );
}

/** A compact row for the remaining case studies. */
export function WorkRow({ volume: v }: { volume: Volume }) {
  return (
    <Reveal as="li" className="volume-row">
      <Link href={`/volumes/${v.slug}`} className="volume-row__link" data-cursor="Read">
        <span className="volume-row__numeral" aria-hidden>
          {v.numeral}
        </span>
        <span className="volume-row__main">
          <span className="volume-row__title">{v.title}</span>
          <span className="label volume-row__role">
            {v.role} · {v.principal} · {v.period}
          </span>
          <span className="volume-row__dek">{v.problem}</span>
          <span className="chips chips--inline">
            {v.instruments.slice(0, 4).map((t) => (
              <span key={t}>{t}</span>
            ))}
          </span>
        </span>
        <span className="volume-row__thumb">
          <Image src={v.cover} alt={`Diagram: ${v.problem}`} width={1600} height={900} sizes="240px" className="volume-row__image" />
        </span>
        <span className="volume-row__arrow" aria-hidden>
          ↗
        </span>
      </Link>
      {v.note && (
        <Note className="volume-row__note" arrow="down-left" tilt={-5} delay={500}>
          {v.note}
        </Note>
      )}
    </Reveal>
  );
}
