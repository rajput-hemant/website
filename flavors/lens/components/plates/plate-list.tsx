import Link from "next/link";
import {
  formName,
  pad2,
  plateItem,
  type Plate,
} from "@/flavors/lens/lib/optics";
import { cn } from "@/flavors/lens/lib/utils";

import type { Project } from "@/lib/data/types";

/**
 * The projects as a list of plates: number, name, what it is, and the glass
 * it is cut from. Pointing at or focusing a row puts its plate on the bench
 * and re-forms the glass; the row is a plain link either way.
 */
export function PlateList({
  plates,
  projects,
  headingLevel = 3,
  className,
}: {
  plates: readonly Plate[];
  projects: readonly Project[];
  headingLevel?: 2 | 3;
  className?: string;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const taglines = new Map(projects.map((p) => [p.slug, p.tagline]));
  return (
    <ol className={cn("border-b border-line", className)}>
      {plates.map((plate) => (
        <li key={plate.id} className="border-t border-line">
          <Link
            href={`/projects/${plate.slug}`}
            data-scene-item={plateItem(plate.slug)}
            data-scene-label={plate.title}
            className="group/plate grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-4 gap-y-1.5 py-5 outline-offset-4 sm:grid-cols-[3rem_minmax(0,1fr)_auto] sm:items-baseline sm:py-6"
          >
            <span className="pt-[0.6em] micro sm:pt-0">{pad2(plate.n)}</span>
            <span className="min-w-0">
              <Heading className="text-h3 font-light transition-[color,translate] duration-(--duration-ui) ease-(--ease-out) group-hover/plate:text-beam group-data-scene-active/plate:text-beam motion:fine:group-hover/plate:translate-x-1.5">
                {plate.title}
              </Heading>
              <span className="mt-1.5 block max-w-[52ch] text-[0.9375rem] leading-snug text-soft">
                {taglines.get(plate.slug)}
              </span>
            </span>
            <span className="col-start-2 micro sm:col-start-3 sm:text-right">
              {plate.glass.name}
              <span aria-hidden> · </span>
              <span className="sr-only">, </span>
              {formName(plate.form)}
              {plate.year !== null ? (
                <>
                  <span aria-hidden> · </span>
                  <span className="sr-only">, </span>
                  {plate.year}
                </>
              ) : null}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
