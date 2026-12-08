import { existsSync } from "node:fs";
import { join } from "node:path";

/**
 * Whether a photocopied scene exists for this slug in public/scans. Read at build time, so a page without its scene
 * prints as type until scripts/scans/generate.sh makes one; no stand-in picture is ever shown.
 */
export function hasScan(slug: string) {
  return existsSync(join(process.cwd(), "public", "scans", `${slug}.webp`));
}
