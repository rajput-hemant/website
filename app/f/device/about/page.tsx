import type { Metadata } from "next";
import Link from "next/link";
import { CopyEmail } from "@/flavors/device/components/site/copy-email";
import { Page } from "@/flavors/device/components/site/page";
import { PageHeader } from "@/flavors/device/components/site/page-header";
import { SpecTable } from "@/flavors/device/components/site/spec-table";
import { Container } from "@/flavors/device/components/ui/container";
import { ExternalLink } from "@/flavors/device/components/ui/external-link";
import { actionLinkClass } from "@/flavors/device/components/ui/link-class";
import { RichText } from "@/flavors/device/components/ui/rich-text";
import { SectionHead } from "@/flavors/device/components/ui/section-head";
import { Legend } from "@/flavors/device/components/unit/legend";
import { UnitProvider } from "@/flavors/device/components/unit/unit-provider";
import {
  UnitSlot,
  type Callout,
} from "@/flavors/device/components/unit/unit-slot";
import {
  designation,
  pad2,
  programsOf,
  yearsShipping,
} from "@/flavors/device/lib/product";
import type { AnchorId } from "@/flavors/device/lib/scene/model";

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
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/** The exploded layers, top down, and the part each names. */
const LAYERS: readonly {
  anchor: AnchorId;
  part: string;
  dir: "up" | "down";
}[] = [
  { anchor: "plate", part: "Top plate", dir: "up" },
  { anchor: "board", part: "Logic board", dir: "up" },
  { anchor: "cell", part: "Cell", dir: "down" },
  { anchor: "shell", part: "Shell", dir: "down" },
];

/**
 * The datasheet: the unit opened up, each layer named after a group of
 * skills (the bill of materials), then the general description, the
 * certifications and how to order.
 */
export default async function AboutPage() {
  const [site, profile, skills, education, experience, projects] =
    await Promise.all([
      getSiteIdentity(),
      getProfile(),
      getSkills(),
      getEducation(),
      getExperience(),
      getProjects(),
    ]);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);
  const programs = programsOf(orderProjectsForCatalog(projects));
  const layers = LAYERS.slice(0, Math.max(1, Math.min(4, skills.length)));
  const callouts: Callout[] = layers.map((layer, i) => ({
    anchor: layer.anchor,
    n: i + 1,
    dir: layer.dir,
  }));

  return (
    <Page>
      <UnitProvider programs={programs}>
        <PageHeader
          href="/about"
          title={page.title}
          lede={page.description}
          meta={[
            { label: "Model", value: designation(site.initials) },
            { label: "Based in", value: profile.location.split(",")[0] },
            { label: "Skills", value: pad2(total) },
            {
              label: "In service",
              value: `${yearsShipping(experience, new Date())} yr`,
            },
          ]}
        />

        <Container
          as="section"
          aria-labelledby="exploded-heading"
          className="mt-12 grid gap-x-10 gap-y-8 lg:grid-cols-12 lg:items-center"
        >
          <figure className="m-0 lg:col-span-7">
            <UnitSlot
              route="about"
              callouts={callouts}
              className="mx-auto max-w-[44rem]"
            />
          </figure>
          <div className="lg:col-span-5">
            <h2
              id="exploded-heading"
              className="border-b border-line-strong pb-3 label"
            >
              Exploded view, {layers.length} layers
            </h2>
            <Legend
              label="Layers of the unit"
              className="mt-0 border-t-0"
              items={layers.map((layer, i) => ({
                n: i + 1,
                name: `${layer.part}.`,
                note: skills[i]
                  ? `${skills[i].title}: ${skills[i].items.slice(0, 4).join(", ")}`
                  : "",
              }))}
            />
          </div>
        </Container>

        <Container
          as="section"
          aria-labelledby="general-heading"
          className="mt-section grid gap-x-10 gap-y-8 lg:grid-cols-12"
        >
          <div className="lg:col-span-4">
            <h2
              id="general-heading"
              className="border-b border-line-strong pb-3 label"
            >
              1 General description
            </h2>
          </div>
          <RichText
            value={profile.bio}
            className="text-h3 leading-[1.25] lg:col-span-8 [&_p+p]:mt-6"
          />
        </Container>

        {skills.length > 0 ? (
          <Container
            as="section"
            aria-labelledby="bom-heading"
            className="mt-section"
          >
            <SectionHead
              id="bom-heading"
              kicker="2 Bill of materials"
              title="Skills"
              aside={`${total} parts in ${skills.length} groups`}
            />
            <dl className="grid md:grid-cols-[4rem_14rem_minmax(0,1fr)] md:gap-x-6">
              {skills.map((group, i) => (
                <div key={group.id} className="contents">
                  <dd
                    aria-hidden
                    className="hidden border-b border-line py-5 figure text-label-lg text-faint md:block"
                  >
                    {pad2(i + 1)}
                  </dd>
                  <dt className="pt-5 pb-1 text-lead font-medium md:border-b md:border-line md:py-5">
                    {group.title}
                  </dt>
                  <dd className="flex flex-wrap gap-x-5 gap-y-2 border-b border-line pt-1 pb-5 md:py-5">
                    {group.items.map((item) => (
                      <span key={item} className="text-lead text-soft">
                        {item}
                      </span>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </Container>
        ) : null}

        {education.length > 0 ? (
          <Container
            as="section"
            aria-labelledby="cert-heading"
            className="mt-section"
          >
            <SectionHead
              id="cert-heading"
              kicker="3 Certifications"
              title="Education"
            />
            <ol>
              {education.map((entry) => (
                <li
                  key={entry.id}
                  className="grid gap-x-6 gap-y-1 border-b border-line py-5 sm:grid-cols-[9rem_minmax(0,1fr)_auto]"
                >
                  <span className="figure text-label-lg">
                    {years(entry.startYear, entry.endYear)}
                  </span>
                  <span>
                    <b className="block text-lead font-medium">
                      {entry.degree}
                    </b>
                    <span className="text-soft">
                      {entry.institution}, {entry.location}
                    </span>
                  </span>
                  {entry.score ? (
                    <span className="label sm:text-right">{entry.score}</span>
                  ) : null}
                </li>
              ))}
            </ol>
          </Container>
        ) : null}

        <Container
          as="section"
          aria-labelledby="order-heading"
          className="mt-section grid gap-x-10 gap-y-8 lg:grid-cols-12"
        >
          <div className="lg:col-span-5">
            <SectionHead
              id="order-heading"
              kicker="4 Ordering information"
              title="Contact"
            />
            <div className="mt-6 grid gap-1">
              <a
                href={`mailto:${profile.email}`}
                className="inline-flex min-h-11 items-center text-h3 break-all fine:hover:text-signal-ink"
              >
                {profile.email}
              </a>
              <CopyEmail
                email={profile.email}
                className="inline-flex min-h-11 w-fit items-center font-mono text-label-lg tracking-[0.06em] text-soft uppercase fine:hover:text-ink"
              />
            </div>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <SpecTable
              rows={[
                ...profile.links.map((link) => ({
                  label: link.label,
                  value: (
                    <ExternalLink
                      href={link.url}
                      className="inline-flex min-h-11 items-center font-sans font-medium"
                    >
                      {link.url.replace(/^https?:\/\/(www\.)?/, "")}
                    </ExternalLink>
                  ),
                })),
                {
                  label: "Spec sheet",
                  value: (
                    <Link href="/resume" className={actionLinkClass}>
                      Resume
                    </Link>
                  ),
                },
                {
                  label: "Support",
                  value: (
                    <Link href="/ask" className={actionLinkClass}>
                      Ask in public
                    </Link>
                  ),
                },
              ]}
            />
          </div>
        </Container>
      </UnitProvider>
    </Page>
  );
}
