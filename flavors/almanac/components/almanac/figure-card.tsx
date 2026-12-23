import Link from "next/link";
import { FigureGlyph } from "@/flavors/almanac/components/plate/figure-glyph";
import { StateMark } from "@/flavors/almanac/components/plate/state-mark";
import {
  formatDec,
  formatMag,
  formatRa,
  type Constellation,
} from "@/flavors/almanac/lib/sky";
import { cn } from "@/flavors/almanac/lib/utils";

/**
 * A catalogue entry as a card: the figure drawn alone, its designation and
 * abbreviation, the name and tagline, and its place on the sky. Pointing at
 * it lights the figure on the plate (`data-scene-item`).
 */
export function FigureCard({
  figure,
  tagline,
  className,
}: {
  figure: Constellation;
  tagline: string;
  className?: string;
}) {
  return (
    <Link
      href={`/projects/${encodeURIComponent(figure.slug)}`}
      data-scene-item={`con:${figure.slug}`}
      className={cn(
        "group grid content-start gap-3 print:break-inside-avoid",
        className
      )}
    >
      <div className="relative aspect-square border border-line-strong bg-raise text-ink transition-colors duration-(--duration-ui) fine:group-hover:border-ink">
        <FigureGlyph
          figure={figure}
          className="absolute inset-[12%] size-[76%]"
        />
        <span className="absolute top-2 left-2.5 mono text-faint">
          {figure.designation}
        </span>
        <span className="absolute top-2 right-2.5 mono text-faint">
          {figure.abbr}
        </span>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-h3 underline decoration-transparent underline-offset-[0.18em] transition-[text-decoration-color] duration-(--duration-ui) fine:group-hover:decoration-accent">
          {figure.name}
        </h3>
        <StateMark status={figure.status} className="shrink-0 caps text-ink" />
      </div>
      <p className="text-soft">{tagline}</p>
      <dl className="grid grid-cols-3 gap-2 border-t border-line pt-2 mono text-faint">
        <div>
          <dt className="sr-only">Right ascension</dt>
          <dd>α {formatRa(figure.ra)}</dd>
        </div>
        <div>
          <dt className="sr-only">Declination</dt>
          <dd>δ {formatDec(figure.dec)}</dd>
        </div>
        <div className="text-right">
          <dt className="sr-only">Brightest magnitude</dt>
          <dd>m {formatMag(figure.mag)}</dd>
        </div>
      </dl>
    </Link>
  );
}
