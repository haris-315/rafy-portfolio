import Link from "next/link";
import { site } from "@/lib/content";
import { DoctrineTrigger } from "./Doctrine";
import { MastheadTone } from "./MastheadTone";
import { MobileMenu } from "./MobileMenu";

const { lexicon, author, nav, navContact, commission } = site;

export function Masthead() {
  return (
    <header className="masthead">
      <MastheadTone />
      <div className="masthead__inner">
        <Link href="/" className="masthead__mark" aria-label={`${author.name}, home`}>
          {author.mark}
          <span className="masthead__est">Est. {author.established}</span>
        </Link>
        <nav className="masthead__nav" aria-label="Sections">
          {nav.map((s) => (
            <Link key={s.href} href={s.href}>
              {s.label}
            </Link>
          ))}
        </nav>
        <DoctrineTrigger className="masthead__doctrine">
          {lexicon.doctrine}
        </DoctrineTrigger>
        <Link href="/#commission" className="masthead__contact">
          {navContact}
        </Link>
        <MobileMenu
          nav={nav}
          contact={{ label: navContact, href: "/#commission" }}
          canon={lexicon.doctrine}
          email={commission.channels[0].value}
        />
      </div>
    </header>
  );
}
