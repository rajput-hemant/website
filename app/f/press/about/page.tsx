import type { Metadata } from "next";
import Link from "next/link";
import {
  BooksPoster,
  TinsPoster,
} from "@/flavors/press/components/scene/view-posters";
import { ViewSlot } from "@/flavors/press/components/scene/view-slot";
import { InnerSheet } from "@/flavors/press/components/sheet/inner-sheet";
import { SheetHead } from "@/flavors/press/components/sheet/sheet-head";
import { Page } from "@/flavors/press/components/site/page";
import { ExternalLink } from "@/flavors/press/components/ui/external-link";
import { RegMark } from "@/flavors/press/components/ui/reg-mark";
import { RichText } from "@/flavors/press/components/ui/rich-text";
import { packSheet, tailSpan } from "@/flavors/press/lib/make-ready";
import {
  dominantInk,
  inkFor,
  separate,
  type Ink,
} from "@/flavors/press/lib/proof";
import { ITEM, VIEW, viewData } from "@/flavors/press/lib/scene/views";
import { cn } from "@/flavors/press/lib/utils";

import { sitePage } from "@/content/site";
import { getEducation, getProfile, getSkills } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

/** A drawdown's columns on the six-column sheet, as whole class names. */
const SPAN_CLASS: Record<number, string> = {
  1: "md:col-span-1",
  2: "md:col-span-2",
  3: "md:col-span-3",
  4: "md:col-span-4",
  5: "md:col-span-5",
  6: "md:col-span-6",
};

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const INK_SWATCH = {
  p1: "bg-pink",
  p2: "bg-blue",
  both: "overprint",
} satisfies Record<Ink, string>;

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

const pct = (n: number, total: number) =>
  `${total > 0 ? ((n / total) * 100).toFixed(2) : 0}%`;

/**
 * Sheet 5, the colophon: who printed this, set as a book's colophon; the
 * inks on hand as a make-ready sheet of drawdowns, one per skill group,
 * each pulled in its plates' proportions; the imprint history (education)
 * at the foot as an edition notice; and where else the press can be reached.
 */
export default async function AboutPage() {
  const [profile, skills, education] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
  ]);
  const all = skills.flatMap((group) => group.items);
  const totals = separate(all);
  // Each tin is striped in the plate most of its group prints on.
  const packed = packSheet(skills.map((group) => group.items.length));
  const sheet = packed.flat();
  const tail = tailSpan(packed);
  const tins = skills.map((group) => {
    const plate: "p1" | "p2" = dominantInk(group.items) === "p2" ? "p2" : "p1";
    return { id: group.id, plate };
  });

  return (
    <Page>
      <InnerSheet
        route="about"
        sheet={5}
        head={
          <SheetHead
            sheet={5}
            job="Colophon"
            title={page.title}
            lede={page.description}
            facts={[
              { label: "Printed in", value: profile.location },
              { label: "Inks on hand", value: all.length },
              {
                label: "P1 / P2 / both",
                value: `${totals.p1.length} / ${totals.p2.length} / ${totals.both.length}`,
              },
            ]}
          />
        }
      >
        <section
          aria-labelledby="colophon-heading"
          className="mx-auto mt-[clamp(3rem,2rem+3vw,5rem)] max-w-[46rem] text-center"
        >
          <RegMark className="mx-auto size-6" />
          <h2 id="colophon-heading" className="mt-4 slug text-ink!">
            Colophon
          </h2>
          <RichText
            value={profile.bio}
            className="mx-auto mt-5 max-w-[40ch] text-[clamp(1.25rem,1rem+0.9vw,1.75rem)] leading-[1.3] font-medium tracking-[-0.012em] [&_p+p]:mt-5"
          />
          <p className="mx-auto mt-6 max-w-[48ch] slug">
            Set in Libre Franklin and Martian Mono. Two plates: P1 pink for
            interface, P2 blue for systems; P3 yellow marks only what is
            current. Printed in {profile.location}.
          </p>
        </section>

        {skills.length > 0 ? (
          <section aria-labelledby="inks-heading" className="mt-part">
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b border-ink pb-2">
              <h2 id="inks-heading" className="text-h2">
                Make-ready sheet
              </h2>
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 slug">
                <span className="flex items-center gap-1.5">
                  <i aria-hidden className="size-2.5 bg-pink" /> P1 interface
                </span>
                <span className="flex items-center gap-1.5">
                  <i aria-hidden className="overprint size-2.5" /> Both
                </span>
                <span className="flex items-center gap-1.5">
                  <i aria-hidden className="size-2.5 bg-blue" /> P2 systems
                </span>
              </p>
            </div>
            <p className="mt-3 max-w-[58ch] text-ink-soft">
              The inks on hand, one drawdown per group: each strip is pulled in
              the proportion of the group that prints on each plate.
            </p>

            <div className="make-ready crop-marks mt-8">
              {/* Laid out by ink count: a long group runs the sheet's width,
                  short ones share a row, so no drawdown sits beside an
                  empty cell (`packSheet`). */}
              <ul className="grid gap-x-10 gap-y-9 md:grid-cols-6">
                {sheet.map(({ index, span }) => {
                  const group = skills[index];
                  if (!group) return null;
                  const plates = separate(group.items);
                  const n = group.items.length;
                  return (
                    <li
                      key={group.id}
                      data-scene-item={`skills:${group.id}`}
                      data-scene-label={group.title}
                      data-scene-weight={n}
                      className={cn("drawdown", SPAN_CLASS[span])}
                    >
                      <div aria-hidden className="drawdown-strip">
                        <i
                          className="bg-pink"
                          style={{ width: pct(plates.p1.length, n) }}
                        />
                        <i
                          className="overprint"
                          style={{ width: pct(plates.both.length, n) }}
                        />
                        <i
                          className="bg-blue"
                          style={{ width: pct(plates.p2.length, n) }}
                        />
                      </div>
                      <h3 className="mt-3 flex items-baseline justify-between gap-4 text-h3">
                        {group.title}
                        <span className="slug">
                          {plates.p1.length} / {plates.both.length} /{" "}
                          {plates.p2.length}
                        </span>
                      </h3>
                      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                        {group.items.map((item) => (
                          <li
                            key={item}
                            className="inline-flex items-center gap-1.5"
                          >
                            <i
                              aria-hidden
                              className={cn("size-2", INK_SWATCH[inkFor(item)])}
                            />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
                <li
                  aria-hidden
                  className={cn("grid content-end", SPAN_CLASS[tail])}
                >
                  <figure className="border-t border-rule pt-3">
                    <ViewSlot
                      id={VIEW.tins}
                      data={viewData<typeof VIEW.tins>({ groups: tins })}
                      className="h-28 w-full"
                      poster={<TinsPoster plates={tins.map((t) => t.plate)} />}
                    />
                    <figcaption className="mt-2 slug">
                      Fig. 1 &nbsp;The tins, one a group, lidded in its main
                      plate
                    </figcaption>
                  </figure>
                </li>
              </ul>
            </div>
          </section>
        ) : null}

        {education.length > 0 ? (
          <section
            aria-labelledby="imprint-heading"
            className="mt-part grid gap-x-10 gap-y-6 md:grid-cols-[minmax(0,1fr)_12rem]"
          >
            <div>
              <h2 id="imprint-heading" className="slug text-ink!">
                Imprint history &nbsp;/&nbsp; education
              </h2>
              <ol className="mt-4 grid gap-4 border-t border-rule pt-4">
                {education.map((entry, i) => (
                  <li
                    key={entry.id}
                    data-scene-item={`${ITEM.edu}:${i}`}
                    className="grid gap-x-6 sm:grid-cols-[8rem_minmax(0,1fr)]"
                  >
                    <span className="slug text-ink!">
                      {i === education.length - 1
                        ? "First impression"
                        : "Reprinted"}
                      <br />
                      {years(entry.startYear, entry.endYear)}
                    </span>
                    <span className="leading-snug">
                      <b className="font-extrabold">{entry.degree}</b>,{" "}
                      {entry.institution}, {entry.location}
                      {entry.score ? (
                        <span className="slug">
                          {" "}
                          &nbsp;/&nbsp; {entry.score}
                        </span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <figure aria-hidden className="self-end">
              <ViewSlot
                id={VIEW.books}
                data={viewData<typeof VIEW.books>({ count: education.length })}
                className="h-24 w-full"
                poster={<BooksPoster count={education.length} />}
              />
              <figcaption className="mt-2 slug">
                Fig. 2 &nbsp;One volume an imprint
              </figcaption>
            </figure>
          </section>
        ) : null}

        <section
          aria-labelledby="reach-heading"
          className="mt-part border-t-2 border-ink pt-4"
        >
          <h2 id="reach-heading" className="slug text-ink!">
            Elsewhere on the press
          </h2>
          {/* The address and its copy button are the site footer's, just below. */}
          <ul className="mt-3 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {profile.links.map((link) => (
              <li key={link.url}>
                <ExternalLink
                  href={link.url}
                  className="inline-flex min-h-11 items-center text-lead font-bold"
                >
                  {link.label}
                </ExternalLink>
              </li>
            ))}
            <li>
              <Link
                href="/resume"
                className="inline-flex min-h-11 items-center text-lead font-bold underline decoration-pink decoration-2 underline-offset-[0.2em]"
              >
                The job ticket (resume)
              </Link>
            </li>
            <li>
              <Link
                href="/ask"
                className="inline-flex min-h-11 items-center text-lead font-bold underline decoration-pink decoration-2 underline-offset-[0.2em]"
              >
                Send a query in public
              </Link>
            </li>
          </ul>
        </section>
      </InnerSheet>
    </Page>
  );
}
