# Muhammad Rafy — Portfolio

A case file for an engineering manager: typewriter black on manila, one red rubber stamp per screen, eight Zylo products, The Canon (six rules for projects that land), and a typed kickoff checklist. Cloned from the haris-monograph zine and re-themed.

```bash
npm run dev     # http://localhost:3000
npm run build
```

## Editing content

All copy lives in `src/content/` — no component changes needed.

| File | What it holds |
| --- | --- |
| `volumes.json` | The Volumes (projects). One object per monograph. |
| `site.json` | Author, thesis, site vocabulary (`lexicon`), Chronicle, Instruments, Dispatches, Commission, and The Doctrine. |

### Adding a Volume

Append an object to `volumes.json`. Its page is generated at `/volumes/<slug>`.

```json
{
  "slug": "url-safe-name",
  "numeral": "IX",
  "title": "The Title",
  "dek": "One-sentence standfirst shown in the index and page header.",
  "principal": "Client name",
  "principalUrl": "https://optional.link",
  "field": "Domain · Subdomain",
  "period": "2026",
  "role": "Office held",
  "instruments": ["Flutter", "FastAPI"],
  "doctrine": ["II", "IV"],
  "featured": true,
  "problem": "One plain sentence: what was broken.",
  "outcome": "One plain sentence: what works now.",
  "highlight": { "value": "Headline", "label": "what it means" },
  "cover": "/covers/url-safe-name.webp",
  "thesis": ["The systemic flaw the industry gets wrong."],
  "catalyst": ["The principal and the stakes."],
  "friction": { "body": ["The hard moment and the decision."], "quote": "Pull quote." },
  "monument": {
    "body": ["The lasting impact."],
    "metrics": [{ "value": "3x", "label": "What the number means" }]
  }
}
```

`doctrine` lists the law numerals the volume demonstrates; they appear as chips on the page and as "Demonstrated in" links inside The Doctrine panel.

The Doctrine can be deep-linked: `/#doctrine` or `/#doctrine-iv`.

### Project diagrams

Each volume has a `cover` diagram in `public/covers/`. To make one for a new volume, describe the problem in
`scripts/covers/prompts/<slug>.txt`, then run `scripts/covers/generate.sh <slug>` (needs the Antigravity `agy` CLI and ImageMagick).
The shared style in `scripts/covers/style.txt` keeps every diagram on-palette and free of text.

### Section figures

The plates in Thesis, Chronicle and Instruments live in `public/visuals/` and are made the same way:
`scripts/covers/generate.sh <slug> visuals` with the subject in `scripts/covers/prompts/<slug>.txt`.
Their captions and alt text are in `site.json` under `plates`.

