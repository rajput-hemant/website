import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CopyEmail } from "@/flavors/broadside/components/site/copy-email";
import { Page } from "@/flavors/broadside/components/site/page";
import { SceneSlot } from "@/flavors/broadside/components/site/scene-slot";
import { KineticHeading } from "@/flavors/broadside/components/type/kinetic-heading";
import { ExternalLink } from "@/flavors/broadside/components/ui/external-link";
import { RichText } from "@/flavors/broadside/components/ui/rich-text";
import {
  COVER,
  coverPlate,
  plateItem,
  platesOf,
} from "@/flavors/broadside/lib/plates";
import { cn, cssVars, fitChars, pad2 } from "@/flavors/broadside/lib/utils";
import { toPlainText } from "@portabletext/toolkit";

import { sitePage } from "@/content/site";
import { getEducation, getProfile, getProjects, getSkills } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/** A boxed notice in the classifieds: a ruled head and its matter. */
function Notice({
  id,
  title,
  children,
  className,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn("mb-6 break-inside-avoid border border-ink p-4", className)}
    >
      <h3
        id={id}
        className="border-b-[5px] border-double border-current pb-2 text-center text-[1.375rem] leading-none tracking-[0.02em] uppercase [font-stretch:72%]"
      >
        {title}
      </h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

/**
 * Sheet 04, set like the front of a paper: the name as the flag between two
 * ears (where it is printed, and what this edition holds), the dateline,
 * the manifesto in columns, the run (every plate as a 3D stack of paper
 * that fans open as it is scrolled to, beside the list of plates), then
 * the skills, the schooling and the address as boxed notices in the
 * classifieds.
 */
export default async function AboutPage() {
  const [profile, skills, education, projects] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
    getProjects(),
  ]);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);
  const plates = platesOf(
    coverPlate(profile.name, profile.location),
    orderProjectsForCatalog(projects)
  );
  const flag = profile.name.trim();
  // A drop cap only when the first word has a second letter to run on to:
  // "I'm" would leave the apostrophe inside the cap. Otherwise the opening
  // line is set in capitals, the other way a paper opens a column.
  const opening = toPlainText(profile.bio).trimStart();
  const cap = /^\p{L}\p{L}/u.test(opening) ? "letter" : "line";
  const at = profile.email.indexOf("@");
  const emailLocal = at > 0 ? profile.email.slice(0, at) : profile.email;
  const emailDomain = at > 0 ? profile.email.slice(at) : "";
  const emailChars = Math.max(8, emailLocal.length, emailDomain.length);

  return (
    <Page>
      <div className="mx-auto max-w-[110rem] px-gutter pt-[clamp(1rem,0.5rem+2vw,2.5rem)]">
        <header className="about-mast grid items-center gap-x-8 gap-y-6 border-b border-ink pb-6 lg:grid-cols-[11rem_minmax(0,1fr)_11rem]">
          <div className="order-2 border border-ink p-3 text-center lg:order-1">
            <p className="meta text-ink">Printed in</p>
            <p className="mt-1 serif text-[1.375rem] leading-tight">
              {profile.location}
            </p>
            {profile.availability ? (
              <p className="mt-2 inline-flex items-center gap-2 meta text-ink">
                <span
                  aria-hidden
                  className="size-2 rounded-full bg-signal shadow-[0_0_0_1px_var(--color-line-strong)]"
                />
                {profile.availability}
              </p>
            ) : null}
          </div>
          <KineticHeading
            lines={[{ text: flag }]}
            style={cssVars({
              "--chars": String(
                Math.max(8, fitChars(flag.replace(/\s/g, "x")))
              ),
            })}
            className="order-1 text-center text-[length:min(10rem,calc(var(--span)/(var(--chars)*0.6)))] leading-[0.86] [--span:calc(100vw-2*var(--spacing-gutter))] lg:order-2 lg:[--span:calc(100vw-2*var(--spacing-gutter)-26rem)]"
          />
          <div className="order-3 border border-ink p-3 text-center max-lg:hidden">
            <p className="meta text-ink">In this edition</p>
            <p className="mt-1 serif text-[1.375rem] leading-tight">
              {projects.length} plates and a cover
            </p>
            <a
              href="#the-run"
              className="mt-1 inline-flex min-h-11 items-center meta text-ink underline decoration-signal-ink decoration-2 underline-offset-[0.4em]"
            >
              See the run <span aria-hidden>&nbsp;↓</span>
            </a>
          </div>
        </header>
        <p className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b-[6px] border-double border-ink py-2 meta text-ink">
          <span>Sheet 04 · About</span>
          <span className="max-md:hidden">{page.description}</span>
          <span>
            {total} tools · {pad2(education.length)} schools
          </span>
        </p>

        <section
          aria-labelledby="manifesto-heading"
          className="about-manifesto mt-[clamp(2.5rem,1.5rem+3vw,5rem)] grid gap-x-10 gap-y-8 lg:grid-cols-12"
        >
          <h2
            id="manifesto-heading"
            className="text-[clamp(2.25rem,1.2rem+3.6vw,5.5rem)] leading-[0.92] lg:col-span-12"
          >
            {profile.headline.replace(/\.?$/, ".")}
          </h2>
          <div data-cap={cap} className="manifesto lg:col-span-12">
            <RichText
              value={profile.bio}
              className="text-[clamp(1.1875rem,1rem+0.6vw,1.5rem)] leading-[1.45] [&_p+p]:mt-4"
            />
          </div>
          <p className="serif text-[1.5rem] leading-tight text-soft lg:col-span-12 lg:text-right">
            {profile.name}
            <br />
            {profile.location}
          </p>
        </section>

        <section
          id="the-run"
          data-run
          aria-labelledby="run-heading"
          className="mt-[clamp(3rem,2rem+4vw,7rem)] scroll-mt-24 border-t-[6px] border-double border-ink pt-4"
        >
          <h2
            id="run-heading"
            className="flex items-baseline justify-between gap-6 meta font-sans text-ink"
          >
            <span>The run</span>
            <span aria-hidden className="text-faint max-sm:hidden">
              Every plate pulled, the last on top
            </span>
          </h2>
          <div className="mt-6 grid items-center gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <ol className="run-list order-2 border-t border-ink lg:order-1">
              {plates.map((plate, i) => (
                <li
                  key={plate.slug}
                  data-scene-item={plateItem(plate.slug)}
                  data-run-i={i}
                  className="run-row border-b border-line-strong"
                >
                  {plate.slug === COVER ? (
                    <p className="flex min-h-11 items-baseline gap-4 py-2">
                      <span data-run-n className="w-12 shrink-0 meta">
                        Nº {plate.n}
                      </span>
                      <span
                        data-run-title
                        className="serif text-[1.375rem] leading-tight text-soft"
                      >
                        The cover
                      </span>
                    </p>
                  ) : (
                    <Link
                      href={`/projects/${plate.slug}`}
                      data-cursor="Read"
                      className="run-link flex min-h-11 items-baseline gap-4 py-2"
                    >
                      <span data-run-n className="w-12 shrink-0 meta">
                        Nº {plate.n}
                      </span>
                      <span
                        data-run-title
                        className="min-w-0 font-display text-[clamp(1.25rem,1rem+0.8vw,1.75rem)] leading-[1.05] font-extrabold tracking-[-0.02em] [font-stretch:88%]"
                      >
                        {plate.title}
                      </span>
                      <span className="ml-auto shrink-0 meta">
                        {plate.year}
                      </span>
                    </Link>
                  )}
                </li>
              ))}
            </ol>
            {/* The slot's own scroll opens the fan: the 3D stack reads it through data-scene-section, the poster through a view timeline. */}
            <div data-print="hide" className="order-1 grid gap-3 lg:order-2">
              <div
                data-scene-section
                data-run-fan
                className="run-slot aspect-[4/3] w-full sm:aspect-[3/2]"
              >
                <SceneSlot
                  route="about"
                  lit={COVER}
                  plates={plates}
                  className="size-full"
                />
              </div>
              {/* Its room is kept from the first paint; it shows once the run is wired: what the fan lifted. */}
              <p
                data-run-caption
                data-idle="Tap or click a plate in the fan to lift it out."
                aria-live="polite"
                className="run-caption min-h-11 meta text-soft"
              >
                Tap or click a plate in the fan to lift it out.
              </p>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="classifieds-heading"
          className="mt-[clamp(3rem,2rem+4vw,7rem)] border-t-[6px] border-double border-ink pt-4 print:break-before-page"
        >
          <h2
            id="classifieds-heading"
            className="flex items-baseline justify-between gap-6 meta font-sans text-ink"
          >
            <span>Classifieds</span>
            <span aria-hidden className="text-faint">
              Skills, schooling, address
            </span>
          </h2>
          <div className="about-classifieds mt-6 gap-6 [column-rule:1px_solid_var(--color-line-strong)] sm:columns-2 lg:columns-3">
            {skills.map((group) => (
              <Notice
                key={group.id}
                id={`skill-${group.id}`}
                title={group.title}
              >
                <p className="text-center font-display text-[1.25rem] leading-[1.3] font-bold [font-stretch:88%]">
                  {group.items.map((item, i) => (
                    <React.Fragment key={item}>
                      {i > 0 ? (
                        <>
                          <span className="sr-only">,</span>{" "}
                          <span aria-hidden className="text-signal-ink">
                            ✦
                          </span>{" "}
                        </>
                      ) : null}
                      <span className="whitespace-nowrap">{item}</span>
                    </React.Fragment>
                  ))}
                </p>
              </Notice>
            ))}
            {education.length > 0 ? (
              <Notice id="school-heading" title="Education">
                <ol className="grid gap-3">
                  {education.map((entry) => (
                    <li
                      key={entry.id}
                      className="border-b border-line pb-3 text-center last:border-0 last:pb-0"
                    >
                      <span className="meta text-ink">
                        {years(entry.startYear, entry.endYear)}
                      </span>
                      <b className="mt-1 block leading-snug font-semibold">
                        {entry.degree}
                      </b>
                      <span className="block text-sm text-soft">
                        {entry.institution}, {entry.location}
                      </span>
                      {entry.score ? (
                        <span className="mt-1 block meta">{entry.score}</span>
                      ) : null}
                    </li>
                  ))}
                </ol>
              </Notice>
            ) : null}
            <Notice
              id="reach-heading"
              title="Where to write"
              className="border-on-signal bg-signal text-on-signal"
            >
              {/*
               * The address breaks only at its @, never inside a word, and is
               * set no larger than its longer half fits the notice's width.
               */}
              <p
                className="[container-type:inline-size] text-center"
                style={cssVars({ "--chars": String(emailChars) })}
              >
                <a
                  href={`mailto:${profile.email}`}
                  className="font-display text-[length:min(1.25rem,calc(100cqi/(var(--chars)*0.68)))] font-extrabold [overflow-wrap:normal] underline decoration-2 underline-offset-[0.2em]"
                >
                  {emailLocal}
                  {emailDomain ? (
                    <>
                      <wbr />
                      {emailDomain}
                    </>
                  ) : null}
                </a>
              </p>
              <p className="text-center">
                <CopyEmail
                  email={profile.email}
                  className="inline-flex min-h-11 items-center text-[0.8125rem] font-semibold tracking-[0.14em] uppercase"
                />
              </p>
              <ul className="mt-2 flex flex-wrap justify-center gap-x-5">
                {profile.links.map((link) => (
                  <li key={link.url}>
                    <ExternalLink
                      href={link.url}
                      className="inline-flex min-h-11 items-center font-semibold"
                    >
                      {link.label}
                    </ExternalLink>
                  </li>
                ))}
                <li>
                  <Link
                    href="/resume"
                    className="inline-flex min-h-11 items-center font-semibold underline underline-offset-[0.2em]"
                  >
                    The resume
                  </Link>
                </li>
                <li>
                  <Link
                    href="/ask"
                    className="inline-flex min-h-11 items-center font-semibold underline underline-offset-[0.2em]"
                  >
                    Ask in public
                  </Link>
                </li>
              </ul>
            </Notice>
          </div>
        </section>
      </div>
    </Page>
  );
}
