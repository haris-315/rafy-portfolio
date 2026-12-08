import { site } from "@/lib/content";

export function Colophon() {
  const { author, lexicon } = site;
  return (
    <footer className="colophon" data-tone="dark">
      <div className="wrap colophon__inner">
        <p className="label">{lexicon.colophon}</p>
        <p className="colophon__text">
          Set in Antonio, Newsreader and Caveat. Pictures made with Antigravity and put through a photocopier. Composed and engineered by{" "}
          {author.name} in {author.location}. No templates were harmed.
        </p>
        <p className="label colophon__year">© 2026 {author.name}</p>
      </div>
    </footer>
  );
}
