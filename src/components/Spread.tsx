import Image from "next/image";
import Link from "next/link";
import { plain, site, span, type Volume } from "@/lib/content";
import { hasScan } from "@/lib/scans";

export type SpreadLayout = "left" | "right" | "full" | "half";

type Story = { hook: string; story: string; credit?: { text: string; url: string } };

/**
 * One product as a page of the zine: its print, the result with one highlighter stroke, a hook line that opens
 * the story, the story itself in plain speech, and a credit to whoever designed the screens.
 * Until its picture exists the page prints as type alone.
 */
export function Spread({ volume: v, layout, mark = 0 }: { volume: Volume; layout: SpreadLayout; mark?: number }) {
  const href = `/volumes/${v.slug}`;
  const scan = hasScan(v.slug);
  const s = (site.zine.projects as Record<string, Story>)[v.slug];
  return (
    <article className="spread" data-layout={scan ? layout : "type"} aria-labelledby={`spread-${v.slug}`}>
      {scan && (
        <figure className="spread__figure">
          <Link href={href} className="spread__image scan" tabIndex={-1} aria-hidden data-cursor="Read">
            <Image src={`/scans/${v.slug}.webp`} alt="" width={1600} height={1200} sizes="(max-width: 960px) 100vw, 900px" />
          </Link>
          {s?.credit && (
            <figcaption className="spread__credit">
              <a href={s.credit.url} target="_blank" rel="noreferrer">
                {s.credit.text}
              </a>
            </figcaption>
          )}
        </figure>
      )}
      <div className="spread__text">
        <p className="spread__result">
          <span className="stroke" data-mark={mark % 3}>
            {v.highlight.value.replace(" → ", " to ")}
          </span>
        </p>
        <p className="spread__stack">{v.highlight.label}</p>
        {s && <p className="spread__hook">{s.hook}</p>}
        <h3 id={`spread-${v.slug}`} className="spread__title">
          <Link href={href}>{v.title}</Link>
        </h3>
        <p className="spread__who">
          {plain(v.principal)}, {span(v.period)}
        </p>
        <p className="spread__story">{s ? s.story : v.outcome}</p>
        {!scan && s?.credit && (
          <p className="spread__credit">
            <a href={s.credit.url} target="_blank" rel="noreferrer">
              {s.credit.text}
            </a>
          </p>
        )}
        <Link href={href} className="text-link" data-cursor="Read">
          Read the full story
        </Link>
      </div>
    </article>
  );
}
