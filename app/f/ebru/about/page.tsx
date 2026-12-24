import type * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Endpaper } from "@/flavors/ebru/components/book/endpaper";
import {
  TestDish,
  type DishDrop,
} from "@/flavors/ebru/components/dish/test-dish";
import { CopyEmail } from "@/flavors/ebru/components/site/copy-email";
import { Page } from "@/flavors/ebru/components/site/page";
import { ExternalLink } from "@/flavors/ebru/components/ui/external-link";
import { linkClass } from "@/flavors/ebru/components/ui/link-class";
import { RichText } from "@/flavors/ebru/components/ui/rich-text";
import { pad2 } from "@/flavors/ebru/lib/collection";
import { PAPERS, PIGMENTS } from "@/flavors/ebru/lib/marbling/pigments";
import { cssVars } from "@/flavors/ebru/lib/utils";

import { sitePage } from "@/content/site";
import { getEducation, getProfile, getSkills } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/** The pots on the shelf, in the order a set is ground: one a group of skills. */
const POTS = [
  PIGMENTS.madder,
  PIGMENTS.indigo,
  PIGMENTS.ochre,
  PIGMENTS.verdigris,
  PIGMENTS.umber,
  PIGMENTS.lapis,
  PIGMENTS.sap,
  PIGMENTS.bole,
];

/**
 * The dish as the book leaves it: every pot thrown once, in shelf order,
 * the first three at the middle (so they open into rings), the rest along
 * a golden walk; each drop a little smaller than the one before.
 */
function openingDrops(count: number): DishDrop[] {
  const pots = Array.from(
    { length: Math.max(1, count) },
    (_, i) => POTS[i % POTS.length] ?? PIGMENTS.madder
  );
  const drops: DishDrop[] = [];
  // Every pot once at the middle, widest first: they open into rings.
  pots.forEach((ink, i) =>
    drops.push({ x: 300, y: 200, r: 70 - i * 6, hex: ink.hex })
  );
  // Then each again, twice, scattered along a golden walk, smaller.
  for (let k = 0; k < pots.length * 2; k++) {
    const ink = pots[(k * 3) % pots.length] ?? PIGMENTS.madder;
    drops.push({
      x: 50 + ((k * 0.618034 + 0.31) % 1) * 500,
      y: 45 + ((k * 0.381966 + 0.17) % 1) * 310,
      r: 34 - (k % 4) * 4,
      hex: ink.hex,
    });
  }
  return drops;
}

/** The papers, one a course of study, as a recipe book lists its stock. */
const PAPER_STOCK = [PAPERS.laid, PAPERS.wove, PAPERS.buff, PAPERS.kozo];

/** A leaf of the recipe book: its running head, its folio at the foot. */
function Leaf({
  id,
  head,
  folio,
  title,
  children,
  className,
}: {
  id: string;
  head: string;
  folio: number;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section aria-labelledby={id} className={`eb-leaf ${className ?? ""}`}>
      <p aria-hidden className="eb-leaf-head">
        <span>{head}</span>
        <span>The marbler&rsquo;s recipe book</span>
      </p>
      <h2 id={id} className="eb-leaf-title">
        {title}
      </h2>
      {children}
      <p aria-hidden className="eb-folio">
        {folio}
      </p>
    </section>
  );
}

/**
 * About as the marbler's recipe book: the biography is its foreword, then
 * the size (where and how to reach the marbler), the pots (the skills,
 * one pot a group) and the papers (the training). Leaves of one book,
 * each with a running head and a folio.
 */
export default async function AboutPage() {
  const [profile, skills, education] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
  ]);
  const papersFolio = skills.length > 0 ? 4 : 3;
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <Page>
      <div className="eb-book">
        <header className="eb-book-cover">
          <Endpaper binding="about" className="mb-8" />
          <p className="label">About the marbler</p>
          <h1 className="mt-4 text-title">
            The recipe book
            <span className="sr-only">: about {profile.name}</span>
          </h1>
          <p className="mt-4 max-w-[36ch] text-lead text-soft">
            {page.description}
          </p>
          <ol aria-label="In this book" className="eb-contents">
            <li>
              <a href="#foreword">Foreword</a>
              <span aria-hidden>1</span>
            </li>
            <li>
              <a href="#size">The size</a>
              <span aria-hidden>2</span>
            </li>
            {skills.length > 0 ? (
              <li>
                <a href="#pots">The pots</a>
                <span aria-hidden>3</span>
              </li>
            ) : null}
            {education.length > 0 ? (
              <li>
                <a href="#papers">The papers</a>
                <span aria-hidden>{papersFolio}</span>
              </li>
            ) : null}
          </ol>
        </header>

        <Leaf id="foreword" head="Foreword" folio={1} title="Foreword">
          <RichText
            value={profile.bio}
            className="eb-foreword mt-6 text-[clamp(1.25rem,1rem+0.9vw,1.75rem)] leading-[1.45]"
          />
          <p className="mt-8 text-right caption text-lead italic">
            {profile.name}, {profile.location}
          </p>
        </Leaf>

        <Leaf id="size" head="I" folio={2} title="The size">
          <p className="mt-3 text-soft">
            What everything floats on: where the marbler works, and how to
            write.
          </p>
          <dl className="eb-recipe-list mt-6">
            <div>
              <dt>Based in</dt>
              <dd>{profile.location}</dd>
            </div>
            {profile.availability ? (
              <div>
                <dt>On the bench</dt>
                <dd>{profile.availability}</dd>
              </div>
            ) : null}
            <div>
              <dt>Letters</dt>
              <dd>
                <a
                  href={`mailto:${profile.email}`}
                  className={`${linkClass} [overflow-wrap:anywhere]`}
                >
                  {profile.email}
                </a>{" "}
                <CopyEmail
                  email={profile.email}
                  className="inline-flex min-h-11 items-center label fine:hover:text-ink"
                />
              </dd>
            </div>
            {profile.links.map((link) => (
              <div key={link.url}>
                <dt>{link.label}</dt>
                <dd>
                  <ExternalLink
                    href={link.url}
                    className="inline-flex min-h-11 items-center"
                  >
                    {link.label}
                  </ExternalLink>
                </dd>
              </div>
            ))}
            <div>
              <dt>In public</dt>
              <dd>
                <Link href="/ask" className={linkClass}>
                  Ask a question
                </Link>{" "}
                or read the{" "}
                <Link href="/resume" className={linkClass}>
                  resume
                </Link>
                .
              </dd>
            </div>
          </dl>
        </Leaf>

        {skills.length > 0 ? (
          <Leaf
            id="pots"
            head="II"
            folio={3}
            title="The pots"
            className="eb-leaf-wide"
          >
            <p className="mt-3 text-soft">
              {total} pigments ground into {skills.length} pots, each kept for
              one kind of work.
            </p>
            <ul className="eb-pots mt-8">
              {skills.map((group, i) => {
                const ink = POTS[i % POTS.length] ?? PIGMENTS.madder;
                return (
                  <li
                    key={group.id}
                    className="eb-pot-card"
                    style={cssVars({ "--pot-ink": ink.hex })}
                  >
                    <span aria-hidden className="eb-pot eb-pot-big">
                      <span className="eb-pot-body" />
                      <span className="eb-pot-ink" />
                    </span>
                    <h3 className="mt-3 text-h3">{group.title}</h3>
                    <p className="label">
                      Pot {pad2(i + 1)} · {ink.name}
                    </p>
                    <ul className="eb-pot-items mt-3 text-soft">
                      {group.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
            <div
              data-print="hide"
              className="eb-pots-dish mt-12 grid items-start gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"
            >
              <TestDish
                w={600}
                h={400}
                drops={openingDrops(skills.length)}
                pots={skills.map(
                  (_, i) => POTS[i % POTS.length] ?? PIGMENTS.madder
                )}
                label="The test dish"
              />
              <div className="max-lg:order-first">
                <h3 className="text-h3">The test dish</h3>
                <p className="mt-2 text-soft">
                  Every pot above, thrown once into a dish of size, as a marbler
                  tries a set before a sheet. Choose a pot and let a drop fall
                  where you like; draw through the size to comb it. Each drop
                  pushes the ones before it into rings, and keeps their area, as
                  real ink does.
                </p>
              </div>
            </div>
          </Leaf>
        ) : null}

        {education.length > 0 ? (
          <Leaf id="papers" head="III" folio={papersFolio} title="The papers">
            <p className="mt-3 text-soft">
              The stock the work is pulled on: the training, the newest first.
            </p>
            <ol className="mt-6 grid gap-4">
              {education.map((entry, i) => {
                const paper =
                  PAPER_STOCK[i % PAPER_STOCK.length] ?? PAPERS.laid;
                return (
                  <li key={entry.id} className="eb-paper-slip">
                    <span
                      aria-hidden
                      className="eb-paper-swatch"
                      style={{ backgroundColor: paper.hex }}
                    />
                    <span className="grid gap-0.5">
                      <span className="label">
                        {years(entry.startYear, entry.endYear)}
                        {entry.score ? ` · ${entry.score}` : ""}
                      </span>
                      <b className="text-lead font-normal">{entry.degree}</b>
                      <span className="text-sm text-soft">
                        {entry.institution}, {entry.location}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </Leaf>
        ) : null}
      </div>
    </Page>
  );
}
