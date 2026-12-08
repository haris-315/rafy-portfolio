import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hasScan } from "@/lib/scans";
import { DoctrineTrigger } from "@/components/Doctrine";
import { ReadingProgress } from "@/components/ReadingProgress";
import { Reveal } from "@/components/Reveal";
import { getNeighbours, getVolume, laws, site, volumes, plain, span } from "@/lib/content";

// Every volume is enumerated below and prerendered, so awaiting params never blocks on request data.
export const instant = false;

export function generateStaticParams() {
  return volumes.map((v) => ({ slug: v.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/volumes/[slug]">): Promise<Metadata> {
  const volume = getVolume((await params).slug);
  if (!volume) return {};
  const title = `${volume.title}: ${volume.highlight.value}`;
  const path = `/volumes/${volume.slug}`;
  // JPEG copy of the diagram: link previews (LinkedIn, WhatsApp) don't all accept WebP.
  const image = `/covers/share/${volume.slug}.jpg`;
  return {
    title,
    description: volume.dek,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      url: path,
      title,
      description: volume.dek,
      images: [{ url: image, width: 1200, height: 675, alt: `Photocopied scene: ${volume.problem}` }],
    },
    twitter: { card: "summary_large_image", title, description: volume.dek, images: [image] },
  };
}

export default async function VolumePage({ params }: PageProps<"/volumes/[slug]">) {
  const { slug } = await params;
  const volume = getVolume(slug);
  if (!volume) notFound();

  const { prev, next } = getNeighbours(slug);
  const applied = laws.filter((l) => volume.doctrine.includes(l.numeral));

  const chapters = [
    { key: "thesis", title: "The Thesis", plain: "The problem", body: volume.thesis },
    { key: "catalyst", title: "The Catalyst", plain: "The client & my role", body: volume.catalyst },
    { key: "friction", title: "The Friction", plain: "The hard part", body: volume.friction.body },
    { key: "monument", title: "The Monument", plain: "The result", body: volume.monument.body },
  ];

  return (
    <article className="monograph">
      <ReadingProgress />

      <header className="monograph__head wrap">
        <Link href="/#volumes" className="label monograph__back">
          All the work
        </Link>
        <p className="monograph__numeral" aria-hidden>
          {volume.numeral}
        </p>
        <p className="label">
          {plain(volume.field)}
        </p>
        <h1 className="monograph__title">{volume.title}</h1>
        <p className="monograph__dek">{volume.dek}</p>

        <dl className="monograph__brief">
          <div>
            <dt className="label">Problem</dt>
            <dd>{volume.problem}</dd>
          </div>
          <div>
            <dt className="label">Outcome</dt>
            <dd>{volume.outcome}</dd>
          </div>
        </dl>

{hasScan(volume.slug) && (
        <figure className="monograph__figure">
          <Image
            src={volume.cover}
            alt={`Photocopied scene: ${volume.problem}`}
            width={1600}
            height={1200}
            sizes="(max-width: 1560px) 100vw, 1464px"
            priority
          />
        </figure>
        )}

        <dl className="monograph__register">
          <div>
            <dt className="label">Principal</dt>
            <dd>
              {volume.principalUrl ? (
                <a href={volume.principalUrl} target="_blank" rel="noreferrer">
                  {plain(volume.principal)}
                </a>
              ) : (
                plain(volume.principal)
              )}
            </dd>
          </div>
          <div>
            <dt className="label">My role</dt>
            <dd>{plain(volume.role, " and ")}</dd>
          </div>
          <div>
            <dt className="label">Period</dt>
            <dd>{span(volume.period)}</dd>
          </div>
          <div>
            <dt className="label">Tech used</dt>
            <dd>{volume.instruments.join(", ")}</dd>
          </div>
        </dl>
      </header>

      <div className="monograph__body wrap">
        <aside className="monograph__margin">
          <nav aria-label="Chapters" className="monograph__toc">
            <p className="label">Contents</p>
            <ol>
              {chapters.map((c, i) => (
                <li key={c.key}>
                  <a href={`#${c.key}`}>
                    <span className="numeral">{i + 1}</span> {c.plain}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <div className="monograph__laws">
            <p className="label">Doctrine applied</p>
            <ul>
              {applied.map((l) => (
                <li key={l.numeral}>
                  <DoctrineTrigger law={l.numeral} className="law-chip">
                    <span className="numeral">{l.numeral}</span> {l.name}
                  </DoctrineTrigger>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <div className="monograph__text">
          {chapters.map((c, i) => (
            <Reveal as="section" key={c.key} className="chapter">
              <h2 id={c.key} className="chapter__title">
                <span className="label">
                  {c.plain}
                </span>
                {c.title}
              </h2>
              {c.body.map((p, j) => (
                <p key={j} className={i === 0 && j === 0 ? "dropcap chapter__lede" : undefined}>
                  {p}
                </p>
              ))}
              {c.key === "friction" && (
                <blockquote className="pullquote">
                  <p>&ldquo;{volume.friction.quote}&rdquo;</p>
                </blockquote>
              )}
              {c.key === "monument" && (
                <dl className="metrics">
                  {volume.monument.metrics.map((m) => (
                    <div key={m.label}>
                      <dt>{m.value}</dt>
                      <dd className="label">{m.label}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </Reveal>
          ))}
        </div>
      </div>

      <nav className="monograph__sequel wrap" aria-label="Other volumes">
        {prev ? (
          <Link href={`/volumes/${prev.slug}`} className="sequel">
            <span className="label">Previous</span>
            <span className="sequel__title">{prev.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={`/volumes/${next.slug}`} className="sequel sequel--next">
            <span className="label">Next</span>
            <span className="sequel__title">{next.title}</span>
          </Link>
        ) : (
          <Link href="/#commission" className="sequel sequel--next">
            <span className="label">{site.lexicon.commission} →</span>
            <span className="sequel__title">Commission the next volume</span>
          </Link>
        )}
      </nav>
    </article>
  );
}
