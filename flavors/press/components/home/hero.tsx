import Link from "next/link";
import { StampIn } from "@/flavors/press/components/home/stamp-in";
import { Overprint } from "@/flavors/press/components/print/overprint";
import { ProofStamp } from "@/flavors/press/components/print/proof-stamp";
import {
  LoupePoster,
  StampPoster,
} from "@/flavors/press/components/scene/view-posters";
import { ViewSlot } from "@/flavors/press/components/scene/view-slot";
import { ProofDate } from "@/flavors/press/components/site/proof-date";
import { SceneSlot } from "@/flavors/press/components/site/scene-slot";
import { Container } from "@/flavors/press/components/ui/container";
import { ExternalLink } from "@/flavors/press/components/ui/external-link";
import { RichText } from "@/flavors/press/components/ui/rich-text";
import { SHEET_COUNT } from "@/flavors/press/content";
import { separate } from "@/flavors/press/lib/proof";
import { ITEM, VIEW } from "@/flavors/press/lib/scene/views";

import { getSiteIdentity } from "@/lib/data";
import type { Experience, Profile, SkillGroup } from "@/lib/data/types";
import { pad2 } from "@/lib/pad2";

const SOCIAL = new Set(["GitHub", "LinkedIn"]);

/**
 * The title sheet: the headline in two plates, 6px out of register until the
 * pointer finds it, the press beside it, the separations (the stack split
 * into its two plates) and the proof stamp with the current state of the run.
 */
export async function Hero({
  profile,
  current,
  skills,
}: {
  profile: Profile;
  current: Experience | undefined;
  skills: SkillGroup[];
}) {
  const site = await getSiteIdentity();
  const plates = separate(skills.flatMap((group) => group.items));
  const social = profile.links.filter((link) => SOCIAL.has(link.label));
  const status = profile.availability
    ? { lead: "OK to print:", text: profile.availability }
    : current
      ? { lead: "On press:", text: `${current.title}, ${current.company}` }
      : null;

  return (
    <Container
      as="section"
      aria-labelledby="hero-heading"
      className="grid gap-x-6 gap-y-8 pt-4 pb-6 lg:grid-cols-12 lg:grid-rows-[auto_auto_1fr] lg:gap-y-6 lg:pt-3"
    >
      {/* The sheet's slug rule, as on every inner sheet: number, job, then the register. */}
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 border-b border-ink pb-2 slug lg:col-span-12 lg:row-start-1">
        <span className="text-ink">
          Sheet 01 of {pad2(SHEET_COUNT)} &nbsp;/&nbsp; Title sheet
        </span>
        <span>
          {site.handle} &nbsp;/&nbsp; {profile.location}
        </span>
        {/* Pointing pulls the headline in, so the register only shows for a fine pointer. */}
        <span aria-hidden className="hidden fine:inline">
          <b className="font-semibold text-ink">Register</b> &nbsp;{" "}
          <span className="in-[:root:has([data-register]:hover)]:hidden">
            6 px out &nbsp;/&nbsp; point at the headline to pull it in
          </span>
          <span className="hidden in-[:root:has([data-register]:hover)]:inline">
            0 px &nbsp;/&nbsp; in register
          </span>
        </span>
      </div>

      <SceneSlot
        route="home"
        className="w-full max-lg:order-2 lg:col-span-5 lg:col-start-8 lg:row-start-2"
      />

      <div className="min-w-0 max-lg:order-1 lg:col-span-7 lg:col-start-1 lg:row-start-2">
        <Overprint
          as="h1"
          id="hero-heading"
          data-register
          data-scene-item="register"
          className="-ml-[0.05em] max-w-[15ch] cursor-crosshair pb-[0.08em] text-[clamp(3rem,1rem+5.4vw,6.75rem)] leading-[0.86] tracking-[-0.05em]"
        >
          {profile.headline}
        </Overprint>
      </div>

      <div className="max-lg:order-3 lg:col-span-5 lg:col-start-1 lg:row-start-3">
        <RichText
          value={profile.bio}
          className="max-w-[44ch] text-lead leading-snug"
        />
        <p className="mt-6 flex flex-wrap gap-x-6 gap-y-1 text-sm font-semibold">
          <Link
            href="/projects"
            className="inline-flex min-h-11 items-center underline decoration-pink decoration-2 underline-offset-[0.3em] fine:hover:decoration-blue"
          >
            See the work
          </Link>
          <a
            href={`mailto:${profile.email}`}
            className="inline-flex min-h-11 min-w-0 items-center wrap-anywhere underline decoration-pink decoration-2 underline-offset-[0.3em] fine:hover:decoration-blue"
          >
            {profile.email}
          </a>
          {social.map((link) => (
            <ExternalLink
              key={link.url}
              href={link.url}
              arrow={false}
              className="inline-flex min-h-11 items-center underline-offset-[0.3em]"
            >
              {link.label}
            </ExternalLink>
          ))}
        </p>
      </div>

      <div className="max-lg:order-4 lg:col-span-3 lg:col-start-6 lg:row-start-3 lg:self-end">
        <h2 className="mb-3 slug">Separations</h2>
        <div className="relative">
          <ul className="text-sm">
            {[
              {
                key: "p1",
                swatch: "bg-pink",
                name: "P1 Interface",
                list: plates.p1.slice(0, 4).join(", "),
              },
              {
                key: "p2",
                swatch: "bg-blue",
                name: "P2 Systems",
                list: plates.p2.slice(0, 4).join(", "),
              },
              {
                key: "both",
                swatch: "overprint",
                name: "P1 + P2 in register",
                list: plates.both.slice(0, 4).join(", ") || "Fullstack",
              },
              {
                key: "p3",
                swatch: "bg-yellow",
                name: "P3 Current",
                list: "Marks what is current",
              },
            ].map((plate) => (
              <li
                key={plate.name}
                data-scene-item={`${ITEM.plate}:${plate.key}`}
                className="grid grid-cols-[1.375rem_1fr] gap-x-2.5 border-t border-rule py-2"
              >
                <i
                  aria-hidden
                  className={`row-span-2 mt-0.5 size-4 ${plate.swatch}`}
                />
                <b className="leading-tight font-bold">{plate.name}</b>
                <span className="leading-snug text-ink-soft">{plate.list}</span>
              </li>
            ))}
          </ul>
          {/* A linen tester over the swatches: it slides to the row you point at. */}
          <ViewSlot
            id={VIEW.loupe}
            className="absolute inset-y-0 -left-2 w-10"
            poster={<LoupePoster />}
          />
        </div>
      </div>

      {status ? (
        <div className="flex items-end gap-1 max-lg:order-5 max-lg:ml-1 lg:col-span-3 lg:col-start-10 lg:row-start-3 lg:self-end lg:justify-self-end">
          {/* A rubber stamp beside the proof stamp; clicking it stamps again. */}
          <ViewSlot
            id={VIEW.stamp}
            className="pointer-events-auto size-14 shrink-0 cursor-pointer"
            poster={<StampPoster />}
          />
          <StampIn>
            <ProofStamp
              title="Press proof"
              date={<ProofDate printed={new Date().toISOString()} />}
              ticked={0}
              signed
              options={[
                <>
                  {status.lead} <mark>{status.text}</mark>
                </>,
                "OK with corrections",
                "New proof needed",
              ]}
            />
          </StampIn>
        </div>
      ) : null}
    </Container>
  );
}
