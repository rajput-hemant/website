import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Plate } from "@/flavors/almanac/components/plate/plate";
import { StateMark } from "@/flavors/almanac/components/plate/state-mark";
import { Page } from "@/flavors/almanac/components/site/page";
import { PlainImage } from "@/flavors/almanac/components/site/plain-image";
import { RunningHead } from "@/flavors/almanac/components/site/running-head";
import { buttonClass } from "@/flavors/almanac/components/ui/button";
import { RichText } from "@/flavors/almanac/components/ui/rich-text";
import { catalogue, stateOf } from "@/flavors/almanac/lib/almanac";
import { cdnSrcSet } from "@/flavors/almanac/lib/cdn-image";
import {
  hoursUp,
  LATITUDE,
  ringReading,
  ringSlots,
  riseSet,
} from "@/flavors/almanac/lib/planisphere";
import {
  epoch,
  formatDec,
  formatMag,
  formatRa,
  generateSky,
} from "@/flavors/almanac/lib/sky";

import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import { safeHref } from "@/lib/safe-href";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = projectStaticParams;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return projectMetadata((await params).slug);
}

const th = "py-1.5 pr-4 text-left align-baseline caps font-normal";
const td = "py-1.5 text-right align-baseline";
const caption = "pb-2 text-left italic-serif text-lead text-ink";

/**
 * One figure as an atlas entry, data first: the chart with its overlays
 * across the page, then the entry set as almanac tables (designation, the
 * stars as the stack, rising and setting), with the account as numbered
 * notes beside them.
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const page = await loadProjectShowcase(slug, orderProjectsForCatalog);
  if (!page) notFound();
  const { project, projects, index, sections, figures } = page;
  const prev = page.previous;
  const next = page.next;
  const cat = catalogue(projects);
  const sky = generateSky(cat);
  const figure =
    sky.constellations.find((c) => c.slug === project.slug) ??
    sky.constellations[index];
  if (!figure) notFound();
  const state = stateOf(project.status);
  const slots = ringSlots(sky);
  const rs = riseSet(figure.ra, figure.dec);
  const up = hoursUp(rs);

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  const designation: [string, string][] = [
    ["Number", figure.designation],
    ["Abbreviation", figure.abbr],
    ["Begun", figure.year !== null ? String(figure.year) : "Undated"],
    ["Right ascension", formatRa(figure.ra)],
    ["Declination", formatDec(figure.dec)],
    ["Brightest", `m ${formatMag(figure.mag)}`],
    ["Stars", `${figure.stars.length}, one per tool`],
  ];
  const rising: [string, string][] =
    rs.kind === "rises"
      ? [
          ["Rises", ringReading(slots, rs.rise)],
          ["Transits", ringReading(slots, rs.transit)],
          ["Sets", ringReading(slots, rs.set)],
          ["Above the horizon", `${Math.round((up / 24) * 100)}% of a turn`],
        ]
      : rs.kind === "circumpolar"
        ? [["Never sets", "circumpolar, always up"]]
        : [["Never rises", "always below the horizon"]];

  return (
    <Page>
      <div className="mx-auto w-full max-w-[90rem] px-gutter pt-[clamp(1.25rem,0.8rem+1.6vw,2.5rem)]">
        <RunningHead
          href="/projects"
          part={`Catalogue · ${figure.designation} · ${figure.abbr}`}
          folio={`Chart ${index + 1} of ${sky.constellations.length}`}
        />

        <div className="mt-6 grid gap-x-10 gap-y-4 lg:grid-cols-12 lg:items-end">
          <h1 className="text-display [overflow-wrap:anywhere] lg:col-span-7">
            {project.name}
          </h1>
          <p className="max-w-[40ch] italic-serif text-lead text-soft lg:col-span-5 lg:pb-2">
            {project.tagline}
          </p>
        </div>

        <section
          aria-labelledby="chart-heading"
          className="print-wide-chart mt-8"
        >
          <h2 id="chart-heading" className="sr-only">
            The chart of {figure.name}
          </h2>
          <Plate
            projects={cat}
            route="project"
            slug={figure.slug}
            plate={`I.${index + 1}`}
            epoch={epoch(new Date())}
            overlays
            look
            slotClassName="aspect-square sm:aspect-[16/10] lg:aspect-[2/1]"
          />
        </section>

        <div className="mt-section grid gap-x-14 gap-y-14 lg:grid-cols-12">
          <section
            aria-labelledby="entry-heading"
            className="grid min-w-0 content-start gap-10 lg:col-span-5 print:grid-cols-2 print:gap-x-8 print:gap-y-4"
          >
            <h2
              id="entry-heading"
              className="rule-double caps print:col-span-2"
            >
              The entry
            </h2>

            <table className="w-full border-collapse figures">
              <caption className={caption}>Designation</caption>
              <tbody className="border-t border-ink">
                {designation.map(([label, value]) => (
                  <tr key={label} className="border-b border-line">
                    <th scope="row" className={th}>
                      {label}
                    </th>
                    <td className={td}>{value}</td>
                  </tr>
                ))}
                <tr className="border-b border-line">
                  <th scope="row" className={th}>
                    State
                  </th>
                  <td className={td}>
                    <StateMark status={project.status} />
                  </td>
                </tr>
              </tbody>
            </table>

            <table className="w-full border-collapse figures">
              <caption className={caption}>Its stars, by brightness</caption>
              <thead className="border-b border-ink">
                <tr>
                  <th
                    scope="col"
                    className="py-1.5 pr-3 text-left caps font-normal"
                  >
                    Star
                  </th>
                  <th
                    scope="col"
                    className="py-1.5 pr-3 text-left caps font-normal"
                  >
                    Tool
                  </th>
                  <th
                    scope="col"
                    className="py-1.5 pr-3 text-right caps font-normal"
                  >
                    Mag.
                  </th>
                  <th
                    scope="col"
                    className="py-1.5 text-right caps font-normal max-sm:hidden"
                  >
                    Place
                  </th>
                </tr>
              </thead>
              <tbody>
                {figure.stars.map((star, i) => (
                  <tr
                    key={`${star.bayer}-${i}`}
                    className="border-b border-line align-baseline"
                  >
                    <td className="py-1.5 pr-3 whitespace-nowrap">
                      <span className="italic-serif text-[1.25rem] text-accent">
                        {star.bayer}
                      </span>{" "}
                      <span className="mono text-faint">{figure.abbr}</span>
                    </td>
                    <th
                      scope="row"
                      className="py-1.5 pr-3 text-left text-[1.125rem] font-normal"
                    >
                      {star.name}
                    </th>
                    <td className="py-1.5 pr-3 text-right">
                      {formatMag(star.mag)}
                    </td>
                    <td className="py-1.5 text-right mono whitespace-nowrap text-faint max-sm:hidden">
                      {formatRa(star.ra)} {formatDec(star.dec)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* On paper the reading note stands beside its table. */}
            <div className="print:col-span-2 print:grid print:grid-cols-2 print:items-start print:gap-x-8">
              <table className="w-full border-collapse figures">
                <caption className={caption}>
                  Rising and setting, on the date ring at {LATITUDE}° N
                </caption>
                <tbody className="border-t border-ink">
                  {rising.map(([label, value]) => (
                    <tr key={label} className="border-b border-line">
                      <th scope="row" className={th}>
                        {label}
                      </th>
                      <td className={td}>{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-3 text-[1rem] text-faint">
                Read off the planisphere, whose ring is a circle: after the last
                year comes the first again. A figure transits in the year it was
                begun, and its state sets how high it rides.
              </p>
            </div>
          </section>

          <section
            aria-labelledby="notes-heading"
            className="min-w-0 lg:col-span-7"
          >
            <h2 id="notes-heading" className="rule-double caps">
              Notes
            </h2>
            <ol className="mt-4">
              {sections.map((section, i) => (
                <li
                  key={section.id}
                  id={section.id}
                  className="grid scroll-mt-8 grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 border-b border-line py-5 print:break-inside-avoid"
                >
                  <span
                    aria-hidden
                    className="italic-serif text-h3 text-accent"
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    {section.heading ? (
                      <h3 className="mb-2 text-h3">{section.heading}</h3>
                    ) : null}
                    <RichText
                      value={section.body}
                      className="max-w-[60ch] text-lead"
                    />
                  </div>
                </li>
              ))}
              <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 py-5">
                <span aria-hidden className="italic-serif text-h3 text-accent">
                  {sections.length + 1}
                </span>
                <p className="italic-serif text-lead text-soft">
                  {state.word}: {state.note}.
                </p>
              </li>
            </ol>
            {project.image ? (
              <figure className="mt-6 border border-line-strong bg-raise p-[clamp(0.5rem,0.3rem+1vw,1.25rem)]">
                <PlainImage
                  src={project.image.url}
                  {...cdnSrcSet(project.image.url)}
                  sizes="(min-width: 64rem) 55vw, 100vw"
                  alt={project.image.alt}
                  width={project.image.width}
                  height={project.image.height}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full"
                  style={
                    project.image.blurDataUrl
                      ? {
                          backgroundImage: `url(${project.image.blurDataUrl})`,
                          backgroundSize: "cover",
                        }
                      : undefined
                  }
                />
              </figure>
            ) : null}
            {figures.map((fig) => (
              <figure
                key={fig.id}
                className="mt-6 border border-line-strong bg-raise p-[clamp(0.5rem,0.3rem+1vw,1.25rem)]"
              >
                <PlainImage
                  src={fig.image.url}
                  {...cdnSrcSet(fig.image.url)}
                  sizes="(min-width: 64rem) 55vw, 100vw"
                  alt={fig.image.alt}
                  width={fig.image.width}
                  height={fig.image.height}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full"
                />
                {fig.caption ? (
                  <figcaption className="mt-2 italic-serif text-soft">
                    {fig.caption}
                  </figcaption>
                ) : null}
              </figure>
            ))}
            {links.length > 0 ? (
              <ul data-print="show" className="mt-6 hidden">
                {links.map((link) => (
                  <li key={link.href}>
                    {link.label}: {link.href.replace(/^https?:\/\//, "")}
                  </li>
                ))}
              </ul>
            ) : null}
            {links.length > 0 ? (
              <div data-print="hide" className="mt-8 flex flex-wrap gap-3">
                {links.map((link, i) => (
                  <a
                    key={link.href}
                    href={safeHref(link.href)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClass({
                      variant: i === 0 ? "ink" : "outline",
                    })}
                  >
                    {link.label} <span aria-hidden>↗</span>
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ))}
              </div>
            ) : null}
          </section>
        </div>

        {/* Printed too: the neighbours close the second leaf. */}
        <nav
          aria-label="Neighbouring figures"
          className="mt-section print:mt-8 print:break-inside-avoid"
        >
          <h2 className="rule-double caps">Neighbours in right ascension</h2>
          <ul className="mt-2">
            {[
              { label: "Preceding", p: prev },
              { label: "Following", p: next },
            ].map(({ label, p }) => {
              const c = p
                ? sky.constellations.find((x) => x.slug === p.slug)
                : null;
              return (
                <li
                  key={label}
                  className="grid grid-cols-[7rem_minmax(0,1fr)_auto] items-baseline gap-x-4 border-b border-line py-2"
                >
                  <span className="caps">{label}</span>
                  {p ? (
                    <Link
                      href={`/projects/${encodeURIComponent(p.slug)}`}
                      className="inline-flex min-h-11 items-baseline gap-3 text-lead underline decoration-transparent underline-offset-[0.2em] transition-[text-decoration-color] duration-(--duration-ui) fine:hover:decoration-accent"
                    >
                      <span className="mono text-faint">{c?.designation}</span>
                      {p.name}
                    </Link>
                  ) : (
                    <span className="italic-serif text-soft">
                      None, the {label === "Preceding" ? "first" : "last"}{" "}
                      figure
                    </span>
                  )}
                  <span className="mono text-faint max-sm:hidden">
                    {c ? `α ${formatRa(c.ra)}` : ""}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-4" data-print="hide">
            <Link
              href="/projects"
              className="inline-flex min-h-11 items-center caps text-accent underline decoration-current/40 underline-offset-[0.35em]"
            >
              Back to the planisphere
            </Link>
          </p>
        </nav>
      </div>
    </Page>
  );
}
