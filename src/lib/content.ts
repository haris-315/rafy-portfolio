import siteData from "@/content/site.json";
import volumesData from "@/content/volumes.json";

export type Metric = { value: string; label: string };

export type Volume = {
  slug: string;
  numeral: string;
  title: string;
  dek: string;
  principal: string;
  principalUrl?: string;
  field: string;
  period: string;
  role: string;
  /** One plain sentence each, shown on the work card for scanning. */
  problem: string;
  outcome: string;
  /** The headline figure on the work card. */
  highlight: Metric;
  /** An explanatory diagram of the problem, shown on the card and the case study. */
  cover: string;
  instruments: string[];
  /** Numerals of the doctrine laws this volume demonstrates. */
  doctrine: string[];
  featured: boolean;
  /** An optional handwritten margin note shown beside the volume in the index. */
  note?: string;
  thesis: string[];
  catalyst: string[];
  friction: { body: string[]; quote: string };
  monument: { body: string[]; metrics: Metric[] };
};

export type Law = {
  numeral: string;
  name: string;
  maxim: string;
  practice: string;
  yields: string;
};

export const site = siteData;
export const volumes: Volume[] = volumesData;
export const laws: Law[] = siteData.doctrine.laws;

export function getVolume(slug: string) {
  return volumes.find((v) => v.slug === slug);
}

export function getNeighbours(slug: string) {
  const i = volumes.findIndex((v) => v.slug === slug);
  return {
    prev: i > 0 ? volumes[i - 1] : undefined,
    next: i < volumes.length - 1 ? volumes[i + 1] : undefined,
  };
}

/** Splits "plain <em>accent</em> plain <u>marked</u>" into segments for word-by-word rendering. */
export function toSegments(html: string): { text: string; em?: boolean; u?: boolean }[] {
  return html
    .split(/(<em>.*?<\/em>|<u>.*?<\/u>)/)
    .filter(Boolean)
    .map((part) => {
      if (part.startsWith("<em>")) return { text: part.slice(4, -5), em: true };
      if (part.startsWith("<u>")) return { text: part.slice(3, -4), u: true };
      return { text: part };
    });
}

/** "2025 — 2026" reads as "2025 to 2026": dates on the page never carry dashes. */
export function span(period: string) {
  return period.replace(/\s*[—–-]\s*/g, " to ");
}

/** Content strings joined with middle dots ("Tier75 · continued as independent research") read as plain prose on the page. */
export function plain(text: string, joiner = ", ") {
  return text.replace(/\s*·\s*/g, joiner);
}
