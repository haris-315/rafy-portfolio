import Image from "next/image";
import Link from "next/link";
import { span, type Volume } from "@/lib/content";
import { Note } from "./Marginalia";

/**
 * One product, shown at the layer where its hardest problem lived:
 * its diagram, the result in one figure, and the problem, the role and the outcome in a sentence each.
 */
export function Specimen({
  volume: v,
  flip = false,
  layout = "row",
}: {
  volume: Volume;
  flip?: boolean;
  /** row: diagram beside the facts · wide: diagram across the frame, facts in a band under it · card: stacked, for a pair. */
  layout?: "row" | "wide" | "card";
}) {
  return (
    <article
      className="specimen"
      data-layout={layout}
      data-flip={(layout === "row" && flip) || undefined}
      aria-labelledby={`specimen-${v.slug}`}
    >
      <Link href={`/volumes/${v.slug}`} className="specimen__figure" data-cursor="Read" tabIndex={-1} aria-hidden>
        <Image src={v.cover} alt="" width={1600} height={900} sizes="(max-width: 960px) 100vw, 820px" className="specimen__image" />
      </Link>
      <div className="specimen__body">
        <p className="specimen__result">{v.highlight.value}</p>
        <p className="specimen__result-line">{v.highlight.label}</p>
        <h3 id={`specimen-${v.slug}`} className="specimen__title">
          <Link href={`/volumes/${v.slug}`}>{v.title}</Link>
        </h3>
        <p className="specimen__client">
          {v.principal}, {span(v.period)}
        </p>
        <dl className="specimen__facts">
          <div>
            <dt>Problem</dt>
            <dd>{v.problem}</dd>
          </div>
          <div>
            <dt>My role</dt>
            <dd>{v.role}</dd>
          </div>
          <div>
            <dt>Outcome</dt>
            <dd>{v.outcome}</dd>
          </div>
        </dl>
        <Link href={`/volumes/${v.slug}`} className="specimen__more" data-cursor="Read">
          Read the case study
        </Link>
        {v.note && (
          <Note className="specimen__note" arrow="up-left" tilt={-4} delay={400}>
            {v.note}
          </Note>
        )}
      </div>
    </article>
  );
}
