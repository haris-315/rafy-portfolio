import Image from "next/image";
import { CopyEmail } from "@/components/CopyEmail";
import { DoctrineTrigger } from "@/components/Doctrine";
import { GravityPile } from "@/components/GravityPile";
import { Hero } from "@/components/Hero";
import { Loose } from "@/components/Loose";
import { LocalTime, Note, Signature } from "@/components/Marginalia";
import { RuleCards } from "@/components/RuleCards";
import { Spread, type SpreadLayout } from "@/components/Spread";
import { Surprises } from "@/components/Surprises";
import { laws, plain, site, span, volumes } from "@/lib/content";
import { hasScan } from "@/lib/scans";
import "./zine.css";

/** Each product gets its own page shape, so eight case studies never read as one repeated row. */
const LAYOUTS: SpreadLayout[] = ["left", "full", "half", "half", "right", "full", "half", "half", "left", "right"];

export default function Home() {
  const { chronicle, commission, marginalia, author, workshop, zine, pile, clock } = site;
  const email = commission.channels[0];

  // Tells search engines who this page is about, so the profiles below are tied to this site.
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: author.name,
    url: site.seo.url,
    image: `${site.seo.url}${author.portrait}`,
    jobTitle: site.seo.jobTitle,
    description: site.seo.description,
    email: email.href,
    address: { "@type": "PostalAddress", addressLocality: "Lahore", addressCountry: "PK" },
    knowsAbout: site.seo.knowsAbout,
    sameAs: commission.channels
      .filter((c) => c.href.startsWith("https://www.linkedin") || c.href.startsWith("https://github"))
      .map((c) => c.href),
  };

  // Group the work into the page shapes: single spreads, and pairs printed side by side.
  const groups: { layout: SpreadLayout; items: typeof volumes }[] = [];
  volumes.forEach((v, i) => {
    const layout = LAYOUTS[i] ?? "left";
    const last = groups[groups.length - 1];
    if (layout === "half" && last?.layout === "half" && last.items.length < 2) last.items.push(v);
    else groups.push({ layout, items: [v] });
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
      <Hero />
      <Surprises lines={zine.whispers} />

      {/* ── Thesis ── */}
      <section id="thesis" className="sheet thesis" data-tone="light" aria-labelledby="thesis-heading">
        <div className="frame thesis__grid">
          <h2 id="thesis-heading" className="headline thesis__head">
            {zine.thesis.head}
          </h2>
          <figure className="thesis__scan scan scan--tilt-r">
            <Image src="/scans/thesis.webp" alt="A phone on a lit stage, and the same phone out in the rain: the demo, and the real world it has to survive" width={1600} height={1200} sizes="(max-width: 960px) 100vw, 620px" />
          </figure>
          <p className="thesis__statement">{zine.thesis.statement}</p>
          <p className="thesis__facts">{zine.thesis.facts}</p>
          <Note className="thesis__invite" arrow="up-left" tilt={-3} delay={1600}>
            {zine.thesis.invite}
          </Note>
        </div>
      </section>

      {/* ── The work ── */}
      <section id="volumes" className="sheet work" data-tone="light" aria-labelledby="work-heading">
        <div className="frame">
          <header className="work__head">
            <h2 id="work-heading" className="headline">
              {zine.work.head}
            </h2>
            <p className="work__line">{zine.work.line}</p>
          </header>
          {groups.map((g) =>
            g.layout === "half" ? (
              <div key={g.items[0].slug} className="spread-pair">
                {g.items.map((v) => (
                  <Spread key={v.slug} volume={v} layout="half" mark={volumes.indexOf(v)} />
                ))}
              </div>
            ) : (
              <Spread key={g.items[0].slug} volume={g.items[0]} layout={g.layout} mark={volumes.indexOf(g.items[0])} />
            ),
          )}
        </div>
      </section>

      {/* ── The team ── */}
      <section id="team" className="sheet team" data-tone="light" aria-labelledby="team-heading">
        <div className="frame">
          <h2 id="team-heading" className="headline">
            {zine.team.head}
          </h2>
          <p className="team__line">{zine.team.line}</p>
          <ul className="team__list">
            {zine.team.members.map((m, i) => (
              <li key={m.name} className="team__member">
                <figure className={`team__photo scan ${i % 2 ? "scan--tilt-r" : "scan--tilt-l"}`}>
                  <Image src={m.photo} alt={`Portrait of ${m.name}`} width={800} height={800} sizes="(max-width: 960px) 80vw, 400px" />
                </figure>
                <h3 className="team__name">{m.name}</h3>
                <p className="team__role">{m.role}</p>
                {"url" in m && m.url && (
                  <a href={m.url} target="_blank" rel="noreferrer" className="text-link team__site" data-cursor="Visit">
                    {m.site}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── AI-assisted engineering, printed on black ── */}
      <section id="workshop" className="sheet sheet--black workshop" data-tone="dark" aria-labelledby="workshop-heading">
        <div className="frame">
          <h2 id="workshop-heading" className="headline maxim">
            {workshop.maxim}
          </h2>
          <p className="workshop__dek">{zine.workshop.dek}</p>
          <div className="workshop__grid">
            <figure className="workshop__scan log scan--tilt-l" aria-label="A typed kickoff checklist">
              <pre>
                {zine.workshop.log.map((l, i) => (
                  <span key={i} className={l.startsWith("✓") ? "log__ok" : i === 0 ? "log__cmd" : undefined}>
                    {l}
                    {"\n"}
                  </span>
                ))}
              </pre>
            </figure>
            <div className="workshop__steps">
              <h3 className="subhead">{zine.workshop.steps}</h3>
              <ol className="steps">
                {zine.steps.map((f) => (
                  <li key={f.step}>
                    <strong>{f.step}.</strong> {f.text}
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <h3 className="subhead">{zine.workshop.tools}</h3>
          <ul className="desk">
            {workshop.tools.map((t) => (
              <li key={t.name}>
                <strong>{t.name}.</strong> {t.use}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Method ── */}
      <section id="method" className="sheet method" data-tone="light" aria-labelledby="method-heading">
        <div className="frame">
          <h2 id="method-heading" className="headline">
            {zine.method.head}
          </h2>
          <p className="method__line">{zine.method.line}</p>
          <RuleCards laws={laws} note={marginalia.doctrine} />
        </div>
      </section>

      {/* ── Experience ── */}
      <section id="chronicle" className="sheet record" data-tone="light" aria-labelledby="record-heading">
        <div className="frame">
          <h2 id="record-heading" className="headline">
            {zine.record.head}
          </h2>
          <ol className="record__list">
            {chronicle.map((c) => (
              <li key={c.house + c.period} className="record__item">
                <p className="record__when">{span(c.period)}</p>
                <h3 className="record__house">
                  {"url" in c && c.url ? (
                    <a href={c.url as string} target="_blank" rel="noreferrer">
                      {c.house}
                    </a>
                  ) : (
                    c.house
                  )}
                </h3>
                <p className="record__office">
                  {c.office}, {plain(c.mode).toLowerCase()}
                </p>
                <p className="record__text">{c.record}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── The stack, loose ── */}
      <section id="instruments" className="sheet stack" data-tone="light" aria-labelledby="stack-heading">
        <div className="frame">
          <h2 id="stack-heading" className="headline">
            {zine.stack.head}
          </h2>
        </div>
        <GravityPile items={pile.items as { label: string; tone?: "ghost" | "signal" }[]} hint={zine.stack.hint} />
      </section>

      {/* ── Contact, printed on orange ── */}
      <section id="commission" className="sheet contact" data-tone="light" aria-labelledby="commission-heading">
        <div className="frame">
          <h2 id="commission-heading" className="headline contact__head">
            When everyone&rsquo;s busy and nothing{" "}
            <Loose rest={7}>
              <span>ships.</span>
            </Loose>
          </h2>
          <div className="contact__grid">
            <div className="contact__reach">
              <p className="contact__question">{commission.question}</p>
              <a href={email.href} className="contact__email" data-cursor="Write">
                <span className="stroke" data-mark="1">
                  {email.value}
                </span>
              </a>
              <div className="contact__actions">
                <CopyEmail email={email.value} {...commission.copy} />
                {commission.channels.slice(1).map((c) => (
                  <a key={c.label} href={c.href} target="_blank" rel="noreferrer" className="text-link">
                    {c.label}
                  </a>
                ))}
              </div>
              <p className="contact__permission">{commission.permission}</p>
              <Signature name={author.signature} className="contact__signature" />
            </div>
            {hasScan("call") && (
              <figure className="contact__scan scan scan--tilt-r">
                <Image src="/scans/call.webp" alt="An old telephone ringing on a bare table" width={1600} height={1200} sizes="(max-width: 960px) 100vw, 560px" />
              </figure>
            )}
          </div>
          <dl className="contact__facts">
            <div>
              <dt>Local time</dt>
              <dd>
                <LocalTime timeZone={author.timeZone} place={author.location} moods={clock} />
              </dd>
            </div>
            <div>
              <dt>Availability</dt>
              <dd>{author.availability}</dd>
            </div>
            <div>
              <dt>{commission.language.label}</dt>
              <dd>{plain(commission.language.value, "; ")}</dd>
            </div>
            <div>
              <dt>GitHub</dt>
              <dd>{commission.channels[2].value}</dd>
            </div>
          </dl>
          <h3 className="subhead">{zine.contact.doubts}</h3>
          <ol className="doubts">
            {commission.objections.map((o) => (
              <li key={o.doubt}>
                <p className="doubts__doubt">&ldquo;{o.doubt}&rdquo;</p>
                <p className="doubts__answer">{o.answer}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
