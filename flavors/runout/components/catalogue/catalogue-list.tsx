import Link from "next/link";
import { SleeveArt } from "@/flavors/runout/components/art/stage-art";
import type { ArtSpec } from "@/flavors/runout/lib/art";
import {
  allTracks,
  yearLabel,
  type Release,
} from "@/flavors/runout/lib/release";
import { releaseItem } from "@/flavors/runout/lib/stage";

/**
 * The catalogue as a list, the way a label's back pages run: number, a
 * thumbnail sleeve, title and tagline, year and pressing. Each row is one
 * link; hover or focus puts its record on the stage.
 */
export function CatalogueList({
  releases,
  specs,
}: {
  releases: readonly Release[];
  specs: readonly ArtSpec[];
}) {
  return (
    <ol className="border-t border-line-strong">
      {releases.map((release, i) => {
        const spec = specs[i];
        const tracks = allTracks(release).length;
        return (
          <li key={release.key} className="border-b border-line">
            <Link
              href={`/projects/${release.slug}`}
              data-scene-item={releaseItem(release.key)}
              data-voice="sleeve"
              className="group grid grid-cols-[4rem_minmax(0,1fr)] items-start gap-x-4 gap-y-1 py-5 sm:grid-cols-[5.5rem_4.5rem_minmax(0,1fr)_7.5rem] sm:items-center sm:gap-x-6"
            >
              <span className="hidden mono text-ink sm:block">
                {release.catalogue}
              </span>
              <span className="sleeve-edge row-span-2 block aspect-square w-16 bg-sunk sm:row-span-1 sm:w-[4.5rem]">
                {spec ? (
                  <SleeveArt spec={spec} className="block size-full" />
                ) : null}
              </span>
              <span className="min-w-0">
                <span className="block mono sm:hidden">
                  <span className="text-ink">{release.catalogue}</span> ·{" "}
                  {yearLabel(release.year)}
                </span>
                <span className="mt-1 block text-[clamp(1.375rem,1.1rem+0.9vw,1.875rem)] leading-[1.1] font-light tracking-[-0.025em] [overflow-wrap:anywhere] transition-colors duration-(--duration-ui) group-data-scene-active:text-accent sm:mt-0 fine:group-hover:text-accent">
                  {release.title}
                </span>
                <span className="mt-1 block text-sm text-soft">
                  {release.tagline}
                </span>
              </span>
              <span className="col-start-2 sm:col-start-auto sm:text-right">
                <span className="hidden mono sm:block">
                  {yearLabel(release.year)}
                </span>
                <span className="block mono" title={release.pressing.meaning}>
                  {release.pressing.word}
                  <span className="sm:hidden">
                    {" "}
                    · {tracks} {tracks === 1 ? "credit" : "credits"}
                  </span>
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
