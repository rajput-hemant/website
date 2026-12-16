import Image from "next/image";
import { SceneView } from "@/flavors/drawing-set/components/site/scene-view";
import { DividersPoster } from "@/flavors/drawing-set/components/site/view-posters";
import { MetaList, RichText } from "@/flavors/drawing-set/components/ui";

import type { Profile } from "@/lib/data/types";
import { pad2 } from "@/lib/format";

/**
 * "General notes": the bio as numbered notes, one per paragraph block, the
 * way a drawing's general notes are genuinely numbered. An avatar (only
 * when the profile has one) sits as a small framed print beside them.
 */
export function GeneralNotes({ profile }: { profile: Profile }) {
  return (
    <header className="grid gap-6 sm:grid-cols-[1fr_auto] sm:items-start">
      <div className="max-w-[64ch]">
        <div className="relative lg:pl-14">
          {/* Dividers that step off the notes in the gutter (B1). */}
          <SceneView
            id="dividers"
            className="pointer-events-none absolute inset-y-0 left-0 hidden w-12 lg:block"
            poster={<DividersPoster />}
          />
          <ol className="grid gap-4">
            {profile.bio.map((block, index) => (
              <li key={block._key ?? index} data-note className="flex gap-3">
                <span
                  aria-hidden
                  className="pt-[0.3em] font-mono text-mono-xs text-ink-faint tabular-nums"
                >
                  {pad2(index + 1)}
                </span>
                <RichText value={[block]} className="max-w-none" />
              </li>
            ))}
          </ol>
        </div>
        <MetaList
          className="mt-6"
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
    </header>
  );
}
