import Link from "next/link";
import { SleeveArt } from "@/flavors/runout/components/art/stage-art";
import type { ArtSpec } from "@/flavors/runout/lib/art";
import { yearLabel, type Release } from "@/flavors/runout/lib/release";
import { releaseItem } from "@/flavors/runout/lib/stage";
import { cn } from "@/flavors/runout/lib/utils";

/**
 * One release as its sleeve: the generated cover, then the catalogue number,
 * title and pressing, set small under it like a shop's browser card. Hover
 * or focus puts the record on the stage above.
 */
export function SleeveCard({
  release,
  spec,
  className,
}: {
  release: Release;
  spec: ArtSpec;
  className?: string;
}) {
  return (
    <Link
      href={`/projects/${release.slug}`}
      data-scene-item={releaseItem(release.key)}
      data-voice="sleeve"
      className={cn("group block outline-offset-4", className)}
    >
      <div className="sleeve-card sleeve-edge aspect-square w-full bg-sunk">
        <SleeveArt spec={spec} className="block size-full" />
      </div>
      <p className="mt-4 flex justify-between gap-3 mono">
        <span className="text-ink">{release.catalogue}</span>
        <span>{yearLabel(release.year)}</span>
      </p>
      <h3 className="mt-1.5 text-h3 [overflow-wrap:anywhere] transition-colors duration-(--duration-ui) group-data-scene-active:text-accent fine:group-hover:text-accent">
        {release.title}
      </h3>
      <p className="mt-2 max-w-[36ch] text-sm text-soft">{release.tagline}</p>
      <p className="mt-3 mono" title={release.pressing.meaning}>
        {release.pressing.word}
      </p>
    </Link>
  );
}
