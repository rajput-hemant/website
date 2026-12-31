import type { Metadata } from "next";
import Link from "next/link";
import {
  BenchTray,
  type TrayCompartment,
} from "@/flavors/calibre/components/bench/bench-tray";
import { ServiceDial } from "@/flavors/calibre/components/dial/service-record";
import { CopyEmail } from "@/flavors/calibre/components/site/copy-email";
import { Page } from "@/flavors/calibre/components/site/page";
import { Container } from "@/flavors/calibre/components/ui/container";
import { ExternalLink } from "@/flavors/calibre/components/ui/external-link";
import { RichText } from "@/flavors/calibre/components/ui/rich-text";
import { calibre, serviceRecord, span } from "@/flavors/calibre/lib/movement";

import { sitePage } from "@/content/site";
import {
  getEducation,
  getExperience,
  getProfile,
  getProjects,
  getSiteIdentity,
  getSkills,
} from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { stackSlug } from "@/lib/data/stack-slug";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/**
 * The watchmaker's bench notes. The service record is the main figure, the
 * bio is engraved beside it, the skills are tools in a fitted tray (each
 * shows the jewels it is set in), the schooling is struck as hallmarks, and
 * the address is a service request.
 */
export default async function AboutPage() {
  const site = await getSiteIdentity();
  const [profile, skills, education, projects, experience] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
    getProjects(),
    getExperience(),
  ]);
  const record = serviceRecord(experience, new Date());
  const catalogue = orderProjectsForCatalog(projects);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);
  const compartments: TrayCompartment[] = skills.map((group) => ({
    id: group.id,
    title: group.title,
    tools: group.items.map((name) => {
      const slug = stackSlug(name);
      return {
        name,
        jewels: catalogue.flatMap((project, i) =>
          project.stack.some((item) => stackSlug(item) === slug)
            ? [{ n: i + 1, slug: project.slug, name: project.name }]
            : []
        ),
      };
    }),
  }));

  return (
    <Page>
      <Container className="pt-10 md:pt-16">
        <div className="grid items-start gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] print:grid-cols-[minmax(0,1fr)_70mm] print:gap-x-6">
          <div>
            <p className="spec">
              <span className="font-display-italic text-base tracking-normal normal-case">
                IX
              </span>{" "}
              · Bench notes · Calibre {calibre(site.initials)}
            </p>
            <h1 className="mt-4 font-display text-[clamp(3.25rem,2rem+5vw,7rem)] leading-[0.9]">
              {page.title}
            </h1>
            <div className="engraving mt-10 rounded-[3px] px-[clamp(1.25rem,0.6rem+2.4vw,3rem)] py-[clamp(1.5rem,1rem+2vw,3rem)]">
              <h2 className="spec">On the bench</h2>
              <RichText
                value={profile.bio}
                className="mt-5 max-w-[42ch] font-display text-[clamp(1.375rem,1rem+1.2vw,2.125rem)] leading-[1.24]"
              />
              <p className="mt-8 numeral-italic text-[1.25rem] text-soft">
                {profile.name}, {profile.location}
              </p>
            </div>
          </div>

          {/* The main figure: the service record, every role an arc. */}
          <figure className="mx-auto w-full max-w-[30rem] lg:sticky lg:top-24 print:static print:max-w-[70mm]">
            <div className="rounded-full bg-raise p-[7%] shadow-[inset_0_0_0_1px_var(--color-line-strong),0_24px_50px_-36px_rgb(0_0_0/0.6)]">
              <ServiceDial record={record} />
            </div>
            <figcaption className="mt-6">
              <p className="spec">
                Service record · {record.months} months, newest outermost
              </p>
              <ol className="mt-3 grid text-sm">
                {record.arcs.map((arc) => (
                  <li
                    key={arc.role.id}
                    className="flex items-baseline justify-between gap-3 border-b border-line py-1"
                  >
                    <Link
                      href={`/work#${arc.role.id}`}
                      className="block min-h-6 min-w-0 truncate py-0.5 font-medium fine:hover:text-steel"
                    >
                      {arc.role.company}
                    </Link>
                    <span className="shrink-0 text-soft tabular-nums">
                      {span(arc.role)}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-4">
                <Link
                  href="/work"
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium underline decoration-line-strong underline-offset-4 fine:hover:decoration-steel"
                >
                  Wind the record <span aria-hidden>→</span>
                </Link>
              </p>
            </figcaption>
          </figure>
        </div>
      </Container>

      {skills.length > 0 ? (
        <Container
          as="section"
          aria-labelledby="tray-heading"
          className="mt-section print:break-inside-avoid"
        >
          <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
            <h2
              id="tray-heading"
              className="font-display text-[clamp(2rem,1.4rem+2vw,3rem)] leading-none"
            >
              The bench <em className="font-display-italic">tray</em>
            </h2>
            <p className="spec">
              {total} tools in {skills.length} compartments
            </p>
          </div>
          <BenchTray compartments={compartments} jewels={catalogue.length} />
        </Container>
      ) : null}

      {education.length > 0 ? (
        <Container
          as="section"
          aria-labelledby="school-heading"
          className="mt-section print:break-inside-avoid"
        >
          <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
            <h2
              id="school-heading"
              className="font-display text-[clamp(2rem,1.4rem+2vw,3rem)] leading-none"
            >
              Where the trade was{" "}
              <em className="font-display-italic">learned</em>
            </h2>
            <p className="spec">Struck as hallmarks</p>
          </div>
          <ol className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3">
            {education.map((entry) => (
              <li
                key={entry.id}
                className="grid break-inside-avoid content-start gap-4"
              >
                <span aria-hidden className="hallmark w-28">
                  <span className="numeral-italic text-[1.375rem] leading-none tabular-nums">
                    {String(entry.endYear).slice(2)}
                  </span>
                </span>
                <div>
                  <p className="spec">
                    {years(entry.startYear, entry.endYear)}
                  </p>
                  <h3 className="mt-2 text-lead font-medium">{entry.degree}</h3>
                  <p className="mt-1 text-soft">
                    {entry.institution}, {entry.location}
                  </p>
                  {entry.score ? (
                    <p className="mt-2 spec">{entry.score}</p>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </Container>
      ) : null}

      <Container
        as="section"
        aria-labelledby="reach-heading"
        className="mt-section"
      >
        <div className="engraving grid gap-x-12 gap-y-8 rounded-[3px] px-[clamp(1.25rem,0.6rem+2.4vw,3rem)] py-[clamp(1.75rem,1rem+2vw,3rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
          <div>
            <p className="spec">Service request</p>
            <h2
              id="reach-heading"
              className="mt-3 font-display text-[clamp(2rem,1.4rem+2vw,3rem)] leading-none"
            >
              Send the watch <em className="font-display-italic">in</em>
            </h2>
            <p className="mt-5 max-w-[46ch] text-lead text-soft">
              Write to the bench, or leave a request in the open book where the
              answer is kept for everyone.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/ask"
                className="press inline-flex min-h-11 items-center gap-2 rounded-[3px] bg-ink px-5 font-medium text-ground transition-[background-color] duration-(--duration-ui) fine:hover:bg-steel"
              >
                Write a service request <span aria-hidden>→</span>
              </Link>
              <CopyEmail
                email={profile.email}
                className="press inline-flex min-h-11 items-center rounded-[3px] px-5 font-medium shadow-[inset_0_0_0_1px_var(--color-line-strong)] transition-[box-shadow] duration-(--duration-ui) fine:hover:shadow-[inset_0_0_0_1px_var(--color-ink)]"
              />
            </div>
          </div>
          <ul className="grid content-start border-t border-line lg:border-t-0 lg:border-l lg:pl-10">
            {profile.links.map((link) => (
              <li key={link.url} className="border-b border-line">
                <ExternalLink
                  href={link.url}
                  className="flex min-h-12 items-center justify-between gap-4 font-medium fine:hover:text-steel"
                >
                  {link.label}
                </ExternalLink>
              </li>
            ))}
            <li className="border-b border-line">
              <Link
                href="/resume"
                className="flex min-h-12 items-center justify-between gap-4 font-medium fine:hover:text-steel"
              >
                The certificate <span className="spec">Resume</span>
              </Link>
            </li>
          </ul>
        </div>
      </Container>
    </Page>
  );
}
