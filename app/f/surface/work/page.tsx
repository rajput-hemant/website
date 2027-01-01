import type { Metadata } from "next";
import { TenureMeter } from "@/flavors/surface/components/instruments/meter";
import { TapeReels } from "@/flavors/surface/components/instruments/reels";
import {
  ChannelBody,
  ChannelHead,
  KnobModule,
  Rail,
} from "@/flavors/surface/components/site/channel-page";
import { Page } from "@/flavors/surface/components/site/page";
import { KeyLink } from "@/flavors/surface/components/ui/primitives";
import { Readout } from "@/flavors/surface/components/ui/readout";
import { pad2 } from "@/flavors/surface/components/ui/seg";
import { Multitrack } from "@/flavors/surface/components/work/multitrack";
import { RoleStrip } from "@/flavors/surface/components/work/role-strip";
import { VerticalTape } from "@/flavors/surface/components/work/vertical-tape";
import { clipEnds, layTape, tenureMonths } from "@/flavors/surface/lib/tape";

import { experiencePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = experiencePage;

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * Every role as a channel strip, with the multitrack stood on end in the
 * rail beside them (on phones it runs across the top). The knob steps
 * through the tracks and the rail's clip for the track in view lights.
 */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const since = Math.min(
    today.getFullYear(),
    ...experience.map((role) => Number(role.startDate.slice(0, 4)))
  );
  const ongoing = experience.filter((role) => !role.endDate).length;
  const tape = layTape(experience, today);

  const items = experience.map((role) => ({
    label: role.company,
    href: `#${role.id}`,
  }));

  return (
    <Page className="px-4 md:px-6 lg:px-12">
      <ChannelHead
        ch="02"
        name="Experience"
        aside="Newest first"
        title="Experience"
        lede={`${experience.length} ${experience.length === 1 ? "role" : "roles"} on one tape, newest first.`}
        extra={
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4 lg:justify-end">
            <Readout
              fields={[
                { label: "Roles", value: pad2(experience.length) },
                { label: "Since", value: String(since) },
                { label: "Ongoing", value: pad2(ongoing) },
              ]}
            />
            <TapeReels stops={clipEnds(tape)} rest={tape.now} follow="knob" />
          </div>
        }
      />
      <ChannelBody>
        <div className="min-w-0">
          <Multitrack
            roles={experience}
            today={today}
            hrefFor={(role) => `#${role.id}`}
            detents
            className="mb-10 lg:hidden"
          />

          <ol className="grid gap-4">
            {experience.map((role, i) => (
              <li key={role.id} className="print:break-inside-avoid">
                <RoleStrip role={role} track={i + 1} today={today} />
              </li>
            ))}
          </ol>

          <p className="seam-t mt-12 flex flex-wrap items-center gap-4 pt-6 text-ink-2">
            Skills and education are on the About channel.
            <KeyLink href="/about" size="sm">
              Open About
            </KeyLink>
          </p>
        </div>
        <Rail label="Experience control">
          <KnobModule items={items} unit="Track" label="Track selector" />
          <div className="mod flex justify-center p-2.5 max-lg:hidden">
            <TenureMeter tenures={tenureMonths(experience, today)} />
          </div>
          <VerticalTape
            roles={experience}
            today={today}
            className="flex-1 max-lg:hidden"
          />
        </Rail>
      </ChannelBody>
    </Page>
  );
}
