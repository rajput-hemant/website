import type { Metadata } from "next";
import Link from "next/link";
import { FilmRoll } from "@/flavors/darkroom/components/roll/film-roll";
import { RollGate } from "@/flavors/darkroom/components/roll/roll-gate";
import { Page } from "@/flavors/darkroom/components/site/page";
import { TitleRow } from "@/flavors/darkroom/components/site/title-row";
import { Container } from "@/flavors/darkroom/components/ui/container";
import { ExternalLink } from "@/flavors/darkroom/components/ui/external-link";
import { linkClass } from "@/flavors/darkroom/components/ui/link-class";
import { RichText } from "@/flavors/darkroom/components/ui/rich-text";
import { filmRoll } from "@/flavors/darkroom/lib/roll";

import { sitePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

const page = sitePage("/work");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The film roll: one frame per role, then each frame's notes, newest first. */
export default async function WorkPage() {
  const experience = await getExperience();
  const frames = filmRoll(experience, new Date());
  const first = frames.find((frame) => frame.n === 1)?.role;
  const longest = frames.reduce<(typeof frames)[number] | undefined>(
    (best, frame) => (!best || frame.months > best.months ? frame : best),
    undefined
  );

  const facts = [
    { label: "Frames", value: `${frames.length} roles` },
    ...(first
      ? [{ label: "First frame", value: formatMonthYear(first.startDate) }]
      : []),
    ...(longest
      ? [
          {
            label: "Longest",
            value: `${longest.role.company}, ${longest.tenure}`,
          },
        ]
      : []),
  ];

  return (
    <Page>
      <TitleRow
        frame="▸02"
        kicker="In the gate"
        title="Experience"
        lede="Where I've worked and what I built there: one frame per role, each as wide as it lasted. Scroll the notes and the roll advances through the gate."
        facts={facts}
        className="pb-6"
      />

      <div className="roll-gated z-10 border-y border-line bg-ground/94 backdrop-blur-sm lg:sticky lg:top-0">
        <Container>
          <FilmRoll
            frames={frames}
            hrefFor={(id) => `#${id}`}
            compact
            className="pt-1 pb-0"
          />
        </Container>
        <RollGate ids={frames.map((frame) => frame.role.id)} />
      </div>

      <Container
        as="section"
        aria-labelledby="notes-heading"
        className="mt-4"
      >
        <h2 id="notes-heading" className="sr-only">
          Notes on every frame, newest first
        </h2>
        <ol>
          {frames.map(({ role, n, code, tenure, current }) => (
            <li
              key={role.id}
              id={role.id}
              data-scene-item={`role:${role.id}`}
              className="grid scroll-mt-8 gap-x-10 gap-y-5 border-b border-line py-10 lg:scroll-mt-56 lg:grid-cols-12"
            >
              <div className="lg:col-span-4">
                <p className="edge">
                  ▸ Frame {pad2(n)} / {code} /{" "}
                  {current ? (
                    <b className="text-grease">On the drying line</b>
                  ) : (
                    "Fixed"
                  )}
                </p>
                <h3 className="mt-3 text-[clamp(2rem,1.3rem+2.4vw,3.25rem)] leading-[0.92]">
                  {role.company}
                </h3>
                <p className="mt-3 text-lead font-medium">{role.title}</p>
                <dl className="mt-5 grid grid-cols-[5.5rem_1fr] gap-y-1.5 text-sm">
                  <dt className="edge">Dates</dt>
                  <dd>
                    {formatMonthYear(role.startDate)} to{" "}
                    {role.endDate ? formatMonthYear(role.endDate) : "now"}
                  </dd>
                  <dt className="edge">Length</dt>
                  <dd>{tenure}</dd>
                  <dt className="edge">Terms</dt>
                  <dd>
                    {role.employmentNote ??
                      employmentLabels[role.employmentType]}
                  </dd>
                  <dt className="edge">Where</dt>
                  <dd>
                    {role.remote ? `Remote, ${role.location}` : role.location}
                  </dd>
                </dl>
                {role.companyUrl ? (
                  <p className="mt-4">
                    <ExternalLink
                      href={role.companyUrl}
                      className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold"
                    >
                      {role.company}
                    </ExternalLink>
                  </p>
                ) : null}
              </div>
              <div className="min-w-0 lg:col-span-7 lg:col-start-6">
                {role.note ? (
                  <p className="text-[clamp(1.25rem,1rem+0.8vw,1.625rem)] leading-snug font-medium tracking-[-0.015em]">
                    {role.note}
                  </p>
                ) : null}
                <RichText value={role.body} className="mt-5 text-soft" />
                {role.highlights.length > 0 ? (
                  <ul className="mt-6 grid gap-2.5">
                    {role.highlights.map((highlight) => (
                      <li
                        key={highlight}
                        className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-2 leading-snug"
                      >
                        <span aria-hidden className="edge text-grease">
                          ▸
                        </span>
                        {highlight}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {role.continuedFrom || role.continuedInto ? (
                  <p className="mt-6 text-sm text-soft">
                    {role.continuedFrom ? (
                      <>
                        Continued from{" "}
                        <a
                          href={`#${role.continuedFrom.id}`}
                          className={`text-ink ${linkClass}`}
                        >
                          {role.continuedFrom.company}
                        </a>
                        {role.continuedFrom.note
                          ? `, ${role.continuedFrom.note}`
                          : ""}
                        .{" "}
                      </>
                    ) : null}
                    {role.continuedInto ? (
                      <>
                        Continued into{" "}
                        <a
                          href={`#${role.continuedInto.id}`}
                          className={`text-ink ${linkClass}`}
                        >
                          {role.continuedInto.company}
                        </a>
                        {role.continuedInto.note
                          ? `, ${role.continuedInto.note}`
                          : ""}
                        .
                      </>
                    ) : null}
                  </p>
                ) : null}
                {role.endNote ? (
                  <p className="mt-2 text-sm text-soft">
                    Ended: {role.endNote}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-soft">
          Skills and schooling are filed on the{" "}
          <Link href="/about" className={`text-ink ${linkClass}`}>
            sleeve page
          </Link>
          .
        </p>
      </Container>
    </Page>
  );
}
