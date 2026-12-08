import Image from "next/image";
import { Reveal } from "./Reveal";

/** A numbered figure that carries a section's idea in one picture and one line, for readers who only scan. */
export function Plate({
  src,
  alt,
  caption,
  figure,
  className = "",
}: {
  src: string;
  alt: string;
  caption: string;
  figure: string;
  className?: string;
}) {
  return (
    <Reveal className={`plate ${className}`}>
      <figure>
        <div className="plate__frame">
          <Image src={src} alt={alt} width={1600} height={900} sizes="(max-width: 960px) 100vw, 1200px" className="plate__image" />
        </div>
        <figcaption className="plate__caption">
          <span className="label">Fig. {figure}</span>
          <span className="plate__text">{caption}</span>
        </figcaption>
      </figure>
    </Reveal>
  );
}
