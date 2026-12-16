import Link from "next/link";
import {
  catalogueNumber,
  collections,
  medium,
  type Exhibit,
} from "@/flavors/enfilade/lib/gallery";
import { workItem } from "@/flavors/enfilade/lib/scene/hall";
import { cn } from "@/flavors/enfilade/lib/utils";

import { safeHref } from "@/lib/safe-href";

/** The collection word, with its plain meaning a hover or a screen reader away. */
export function Collection({
  status,
  className,
}: {
  status: Exhibit["project"]["status"];
  className?: string;
}) {
  const collection = collections[status];
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span
        aria-hidden
        data-material={collection.material}
        className="size-2 shrink-0 rounded-full bg-current data-[material=basalt]:bg-transparent data-[material=basalt]:ring-1 data-[material=basalt]:ring-current data-[material=frame]:bg-[linear-gradient(90deg,currentColor_50%,transparent_50%)] data-[material=frame]:ring-1 data-[material=frame]:ring-current data-[material=plaster]:opacity-60"
      />
      <abbr title={collection.meaning} className="no-underline">
        {collection.word}
      </abbr>
      <span className="sr-only"> ({collection.meaning})</span>
    </span>
  );
}

/**
 * A work's wall label, as a museum sets one: the catalogue number, the title
 * in italic, the year, the medium (its stack), where it sits in the
 * collection, then a few lines of wall text and the way into its entry.
 */
export function WallLabel({
  exhibit,
  headingLevel = "h3",
  className,
}: {
  exhibit: Exhibit;
  headingLevel?: "h2" | "h3";
  className?: string;
}) {
  const { project, n } = exhibit;
  const Heading = headingLevel;
  return (
    <article
      aria-labelledby={`work-${project.slug}`}
      data-scene-item={workItem(n)}
      className={cn(
        "panel grid gap-5 p-[clamp(1.25rem,0.8rem+1.6vw,2.25rem)]",
        className
      )}
    >
      <p className="flex items-center justify-between gap-4 smallcaps">
        <span>{catalogueNumber(n)}</span>
        <Collection status={project.status} className="text-soft" />
      </p>
      <div>
        <Heading
          id={`work-${project.slug}`}
          className="work-title text-[clamp(2.25rem,1.6rem+2.2vw,3.5rem)] leading-[0.98]"
        >
          {project.name}
        </Heading>
        <p className="mt-3 text-sm text-soft">
          {project.year ?? "Undated"}
          <span aria-hidden> · </span>
          <span className="sr-only">. Medium: </span>
          {medium(project.stack)}
        </p>
      </div>
      <p className="border-t border-line pt-4 text-[1.0625rem] leading-relaxed">
        {project.tagline}
      </p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
        <Link
          href={`/projects/${project.slug}`}
          className="group inline-flex min-h-11 items-center gap-2 font-medium text-patina"
        >
          <span className="underline decoration-current/40 underline-offset-[0.3em] transition-[text-decoration-color] duration-(--duration-ui) fine:group-hover:decoration-current">
            Read the catalogue entry
          </span>
          <span
            aria-hidden
            className="transition-transform duration-(--duration-ui) fine:group-hover:translate-x-0.5"
          >
            →
          </span>
          <span className="sr-only"> for {project.name}</span>
        </Link>
        {project.live ? (
          <a
            href={safeHref(project.live)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center text-sm text-soft underline decoration-line-strong underline-offset-[0.3em] fine:hover:text-ink"
          >
            Visit the work<span aria-hidden> ↗</span>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : null}
      </div>
    </article>
  );
}
