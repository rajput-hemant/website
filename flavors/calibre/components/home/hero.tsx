import Link from "next/link";
import {
  jewelCount,
  TurnCaption,
} from "@/flavors/calibre/components/case/turn-caption";
import { Bezel } from "@/flavors/calibre/components/dial/bezel";
import { PowerReserve } from "@/flavors/calibre/components/dial/power-reserve";
import { ServiceRecord } from "@/flavors/calibre/components/dial/service-record";
import { TechnicalSheet } from "@/flavors/calibre/components/dial/technical-sheet";
import {
  SceneSlot,
  type Tag,
} from "@/flavors/calibre/components/site/scene-slot";
import {
  actionLinkClass,
  quietLinkClass,
} from "@/flavors/calibre/components/ui/link-class";
import { RichText } from "@/flavors/calibre/components/ui/rich-text";
import type {
  ServiceRecord as Record,
  Sheet,
} from "@/flavors/calibre/lib/movement";
import { bezelPrints, calibre } from "@/flavors/calibre/lib/movement";

import { getSiteIdentity } from "@/lib/data";
import type { Profile } from "@/lib/data/types";

/**
 * The first view, set like a catalogue spread: the identity and the power
 * reserve on the left, the movement behind its caseback in the centre, the
 * technical sheet and the service record on the right.
 */
export async function Hero({
  profile,
  sheet,
  record,
  board,
  tags,
}: {
  profile: Profile;
  sheet: Sheet;
  record: Record;
  board: string;
  tags: readonly Tag[];
}) {
  const site = await getSiteIdentity();
  const [first, ...rest] = profile.name.split(" ");
  const last = rest.join(" ");
  return (
    <section
      aria-labelledby="name"
      className="mx-auto grid max-w-[96rem] gap-x-10 gap-y-12 px-gutter pt-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)_minmax(0,3.4fr)] lg:pt-10"
    >
      {/* Three columns on one row: each side runs from the case's top to
          its bottom, so the identity and the sheet start level and the
          reserve and the record end on the same rule. */}
      <div className="flex min-w-0 flex-col justify-between gap-10">
        <div>
          <p className="spec">
            Calibre {calibre(site.initials)} · Fullstack · {profile.location}
          </p>
          <h1
            id="name"
            className="mt-6 text-name tracking-[-0.03em] lg:mt-8 lg:text-[clamp(3.75rem,7.2vw,7.5rem)]"
          >
            {first}
            {last ? (
              <>
                <br />
                <em className="ml-[0.4em]">{last}</em>
              </>
            ) : null}
          </h1>
          <p className="mt-7 max-w-[22ch] text-[clamp(1.25rem,1.1rem+0.5vw,1.4375rem)] leading-[1.3] font-medium">
            {profile.headline.replace(/\.?$/, ".")}
          </p>
          <RichText
            value={profile.bio}
            className="mt-4 max-w-[38ch] text-soft"
          />
          <p className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
            <a href="#jewels" className={actionLinkClass}>
              See the jewels
            </a>
            <Link href="/ask" className={quietLinkClass}>
              Ask a question
            </Link>
          </p>
        </div>
        {/* The service record, last in the source, sets the row's height: it
            and the reserve hold back until it is parsed, or a slow parse
            would show both of them move. */}
        <PowerReserve
          availability={profile.availability}
          email={profile.email}
          className="border-t border-line-strong pt-5 [section:not(:has(>[data-hero-end]))_&]:invisible"
        />
      </div>
      <figure className="m-0 flex min-w-0 flex-col justify-start">
        <Bezel
          prints={bezelPrints(sheet.jewels, profile.location, site.initials)}
          className="mx-auto max-w-[37rem]"
        >
          <SceneSlot route="home" board={board} tags={tags} />
        </Bezel>
        <TurnCaption lead={jewelCount(sheet.jewels)} className="mt-5" />
      </figure>
      <div className="flex min-w-0 flex-col justify-between gap-10">
        <TechnicalSheet
          sheet={sheet}
          availability={profile.availability}
          location={profile.location}
        />
        <ServiceRecord
          record={record}
          hrefFor={(id) => `/work#${id}`}
          className="border-t border-line-strong pt-5 [section:not(:has(>[data-hero-end]))_&]:invisible"
        />
      </div>
      <span hidden data-hero-end />
    </section>
  );
}
