import Image from "next/image";
import { SceneView } from "@/flavors/drawing-set/components/site/scene-view";
import { DividersPoster } from "@/flavors/drawing-set/components/site/view-posters";
import { MetaList, RichText } from "@/flavors/drawing-set/components/ui";

import type { Profile } from "@/lib/data/types";
import { pad2 } from "@/lib/pad2";

/**
 * "General notes": the bio as numbered notes, one per paragraph block, the
 * way a drawing's general notes are genuinely numbered, with a pair of
 * dividers stepping down the gutter beside them. An avatar (only when the
 * profile has one) sits as a small framed print beside them.
 */
export function GeneralNotes({ profile }: { profile: Profile }) {
  return (
    <div className="grid gap-6 sm:grid-cols-[1fr_auto] sm:items-start">
      <div className="flex max-w-[64ch] flex-col">
        <div className="relative md:pl-16">
          {/* Dividers that step off the notes in the gutter; a floor height keeps them for a one-note bio. */}
          <SceneView
            id="dividers"
            className="pointer-events-none absolute top-0 left-0 hidden h-full min-h-48 w-12 md:block"
            poster={<DividersPoster />}
          />
          <ol className="grid min-h-48 content-start gap-5">
            {profile.bio.map((block, index) => (
              <li key={block._key ?? index} data-note className="flex gap-3">
                <span className="pt-[0.35em] font-mono text-mono-xs text-accent tabular-nums">
                  <span className="sr-only">Note </span>N.{pad2(index + 1)}
                </span>
                <RichText
                  value={[block]}
                  className="max-w-none lg:[&_p]:text-[1.5rem] lg:[&_p]:leading-snug"
                />
              </li>
            ))}
          </ol>
        </div>
        <MetaList
          className="mt-auto pt-8 md:ml-16"
          items={[
            ...(profile.location
              ? [{ label: "Location", value: profile.location }]
              : []),
            ...(profile.availability
              ? [
                  {
                    label: "Availability",
                    value: (
                      <>
                        <span
                          aria-hidden
                          className="mr-2 inline-block size-1.5 rounded-full bg-accent align-[0.1em]"
                        />
                        {profile.availability}
                      </>
                    ),
                  },
                ]
              : []),
          ]}
        />
      </div>
      {profile.avatar && (
        <div className="order-first justify-self-start border border-line p-1.5 sm:order-none sm:justify-self-end">
          <Image
            src={profile.avatar.url}
            alt={profile.avatar.alt}
            width={96}
            height={96}
            placeholder={profile.avatar.blurDataUrl ? "blur" : "empty"}
            {...(profile.avatar.blurDataUrl !== undefined && {
              blurDataURL: profile.avatar.blurDataUrl,
            })}
            className="size-24 object-cover grayscale"
          />
        </div>
      )}
    </div>
  );
}
