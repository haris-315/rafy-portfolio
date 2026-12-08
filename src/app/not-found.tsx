import Link from "next/link";
import { Note } from "@/components/Marginalia";
import { site } from "@/lib/content";

export default function NotFound() {
  return (
    <section className="wrap lost">
      <p className="label">Erratum · 404</p>
      <h1 className="lost__title">This volume was never written.</h1>
      <p>The page you followed does not exist in the archive.</p>
      <Note arrow="none" tilt={-3} delay={600}>
        {site.marginalia.notFound}
      </Note>
      <Link href="/#volumes" className="button">
        Return to the Volumes →
      </Link>
    </section>
  );
}
