import type { ReactNode } from "react";
import { LooseTitle } from "./Loose";
import { Reveal } from "./Reveal";

/** Section titles set in the display face; a leading "The" drops into the italic serif. */
export function SectionHead({
  numeral,
  kicker,
  title,
  id,
  size = "l",
  children,
}: {
  numeral: string;
  /** A plain-language label (e.g. "Selected work") so scanners know what the section holds. */
  kicker?: string;
  title: string;
  id: string;
  size?: "l" | "m";
  children: ReactNode;
}) {
  const [article, rest] = title.startsWith("The ") ? ["The", title.slice(4)] : [null, title];
  return (
    <Reveal as="header" className={`section-head section-head--${size}`}>
      <p className="label section-head__numeral">
        {numeral}
        {kicker && <span className="section-head__kicker"> · {kicker}</span>}
      </p>
      <h2 id={id} className="section-head__title">
        {article && <em className="section-head__article">{article}</em>}
        {/* Each title's tilt differs a little, so the loose letters don't look stamped out. */}
        <LooseTitle text={rest} rest={8 + (rest.length % 5) * 2.5} />
      </h2>
      <p className="section-head__dek">{children}</p>
    </Reveal>
  );
}
