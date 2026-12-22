import type * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Endpaper } from "@/flavors/ebru/components/book/endpaper";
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
                    <ul className="mt-3 grid gap-0.5 text-soft">
                      {group.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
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
