import type { Metadata } from "next";
import Link from "next/link";
import { BandLettering } from "@/flavors/survey/components/sheet/band-lettering";
import { GroundBand } from "@/flavors/survey/components/sheet/ground-band";
import { SheetHead } from "@/flavors/survey/components/sheet/sheet-head";
import { Page } from "@/flavors/survey/components/site/page";
import { Container } from "@/flavors/survey/components/ui/container";
import { RoleTransect } from "@/flavors/survey/components/work/role-transect";
import {
  CutMark,
  SectionCut,
} from "@/flavors/survey/components/work/section-cut";
import { isoMonth } from "@/flavors/survey/lib/relief";
import { getRelief } from "@/flavors/survey/lib/sheet";

import { experiencePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { formatMonthYear } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = experiencePage;

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** Experience as transects: one cross-section along each summit's ridge, newest first. */
export default async function WorkPage() {
  const [experience, relief] = await Promise.all([
    getExperience(),
    getRelief(),
  ]);
  const byId = new Map(relief.summits.map((s) => [s.id, s]));
  const tallest = relief.summits.reduce<
    (typeof relief.summits)[number] | undefined
  >((top, s) => (!top || s.h > top.h ? s : top), undefined);

  return (
    <Page>
      <SheetHead
        current="/work"
        place="Transects"
        title="Experience"
        lede="Where I've worked and what I built there, newest first: each role a hill as high as its months."
        facts={[
          { label: "Summits", value: relief.summits.length },
          {
            label: "Most at once",
            value: `${relief.peak.count}, from ${formatMonthYear(isoMonth(relief.peak.month))}`,
          },
          ...(tallest
            ? [
                {
                  label: "Highest",
                  value: `${tallest.company}, ${tallest.h} months`,
                },
              ]
            : []),
        ]}
      />
      <Container className="mt-8">
        <GroundBand
          relief={relief}
          route="work"
          caption="The employment massif, rows 05 to 09"
          overlay={
            <>
              <BandLettering relief={relief} years={false} />
              <CutMark relief={relief} />
            </>
          }
        />
        {/* The key to the live relief's cutting face, which stands on the ridge of the transect in view. */}
        <p className="caps mt-2 flex items-center gap-2 text-ink-faint">
          <span
            aria-hidden
            className="inline-block h-3 w-6 shrink-0 border-b-2 border-water bg-[repeating-linear-gradient(-45deg,var(--color-ink-faint)_0_1px,transparent_1px_4px)]"
          />
          Hatched face: the ridge of the role in view, cut along its length
        </p>
        <SectionCut relief={relief} />
      </Container>
      <Container
        as="section"
        aria-labelledby="transects-heading"
        className="mt-section"
      >
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-b-[1.5px] border-rule-strong pb-3">
          <h2
            id="transects-heading"
            className="spaced text-h3 tracking-[0.2em]"
          >
            Every ridge, newest first
          </h2>
          <p className="max-w-[44ch] font-serif text-sm text-ink-soft italic">
            Shading beyond a role&apos;s outline is another role running
            alongside
          </p>
        </div>
        <div>
          {experience.map((role) => {
            const summit = byId.get(role.id);
            return summit ? (
              <RoleTransect
                key={role.id}
                role={role}
                summit={summit}
                relief={relief}
              />
            ) : null;
          })}
        </div>
        <p className="mt-10 text-ink-soft">
          Skills and education are in the{" "}
          <Link
            href="/about"
            className="-my-3 inline-flex min-h-11 items-center text-ink underline decoration-contour underline-offset-[0.35em] fine:hover:text-water"
          >
            survey history
          </Link>
          .
        </p>
      </Container>
    </Page>
  );
}
