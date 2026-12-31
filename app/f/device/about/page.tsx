import type { Metadata } from "next";
import Link from "next/link";
import { CopyEmail } from "@/flavors/device/components/site/copy-email";
import { Page } from "@/flavors/device/components/site/page";
import { SpecTable } from "@/flavors/device/components/site/spec-table";
import {
  TeardownLever,
  TeardownPoster,
} from "@/flavors/device/components/teardown/teardown";
import { ExternalLink } from "@/flavors/device/components/ui/external-link";
import { actionLinkClass } from "@/flavors/device/components/ui/link-class";
import { RichText } from "@/flavors/device/components/ui/rich-text";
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
  const model = designation(site.initials);
  const callouts: Callout[] = layers.map((layer, i) => ({
    anchor: layer.anchor,
    n: i + 1,
    dir: layer.dir,
  }));

  return (
    <Page>
      <UnitProvider programs={programs}>
        <section
          aria-labelledby="page-title"
          className="mx-auto grid max-w-[96rem] gap-x-10 gap-y-8 px-gutter pt-6 lg:grid-cols-12 lg:pt-8"
        >
          <header className="lg:col-span-4 lg:col-start-9 lg:row-start-1">
            <p className="flex items-center justify-between border-b border-line-strong pb-2 label">
              <span className="flex items-center gap-3">
                <span className="figure text-ink">04</span> Datasheet
              </span>
              <span>Model {model}</span>
            </p>
            <h1
              id="page-title"
              className="mt-5 text-title leading-none tracking-[-0.04em] narrow"
            >
              {page.title}
            </h1>
            <p className="mt-4 max-w-[38ch] text-soft">{page.description}</p>
          </header>

          <figure className="m-0 lg:col-span-8 lg:row-span-2 lg:row-start-1">
            <div className="teardown-bench rounded-[16px] px-3 pt-3 pb-5 sm:px-6">
              <p className="flex items-center justify-between label">
                <span>Exploded view</span>
                <span>Fig. 1</span>
              </p>
              <UnitSlot
                route="about"
                callouts={callouts}
                poster={<TeardownPoster />}
                className="mx-auto max-w-[40rem]"
              />
              <TeardownLever
                layers={layers.map((layer) => layer.part).reverse()}
                className="mx-auto max-w-[28rem]"
              />
            </div>
            <figcaption className="sr-only">
              The unit opened into its {layers.length} layers, each named after
              a group of skills listed beside it. The separation control opens
              and closes it.
            </figcaption>
          </figure>

          <section
            aria-labelledby="layers-heading"
            className="lg:col-span-4 lg:col-start-9 lg:row-start-2"
          >
            <h2
              id="layers-heading"
              className="flex items-center justify-between border-b border-line-strong pb-2 label"
            >
              <span>Layers, top down</span>
              <span className="figure">{total} parts</span>
            </h2>
            <ol>
              {skills.map((group, i) => {
                const layer = layers[i];
                return (
                  <li
                    key={group.id}
                    className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 border-b border-line py-4"
                  >
                    <span
                      aria-hidden
                      className={
                        layer
                          ? "callout-mark translate-y-[0.15rem] text-ink"
                          : "translate-y-[0.15rem] figure text-label text-faint"
                      }
                    >
                      {pad2(i + 1)}
                    </span>
                    <div className="min-w-0">
                      <h3 className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <span className="font-medium">{group.title}</span>
                        <span className="label">
                          {layer ? layer.part : "Accessory"}
                        </span>
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-soft">
                        {group.items.join(", ")}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        </section>

        <section
          aria-labelledby="general-heading"
          className="mx-auto mt-section grid max-w-[96rem] gap-x-10 gap-y-6 px-gutter lg:grid-cols-12"
        >
          <h2
            id="general-heading"
            className="label lg:col-span-3 lg:border-t lg:border-line-strong lg:pt-3"
          >
            <span className="figure text-ink">1</span> General description
          </h2>
          <RichText
            value={profile.bio}
            className="text-h3 leading-[1.25] lg:col-span-8 lg:col-start-5 [&_p+p]:mt-6"
          />
        </section>

        <section
          aria-labelledby="facts-heading"
          className="mx-auto mt-section max-w-[96rem] px-gutter"
        >
          <h2
            id="facts-heading"
            className="border-b border-line-strong pb-2 label"
          >
            <span className="figure text-ink">2</span> Characteristics
          </h2>
          <dl className="grid grid-cols-2 sm:grid-cols-4">
            {[
              { label: "Model", value: model },
              { label: "Based in", value: profile.location.split(",")[0] },
              { label: "Parts", value: pad2(total) },
              {
                label: "In service",
                value: `${yearsShipping(experience, new Date())} yr`,
              },
            ].map((fact) => (
              <div
                key={fact.label}
                className="grid gap-1 border-b border-line py-4 pr-4"
              >
                <dt className="label">{fact.label}</dt>
                <dd className="figure text-h3">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {education.length > 0 ? (
          <section
            aria-labelledby="cert-heading"
            className="mx-auto mt-section max-w-[96rem] break-inside-avoid px-gutter"
          >
            <h2
              id="cert-heading"
              className="border-b border-line-strong pb-2 label"
            >
              <span className="figure text-ink">3</span> Certifications
            </h2>
            <ol className="mt-6 grid gap-4 md:grid-cols-3 print:grid-cols-3">
              {education.map((entry) => (
                <li
                  key={entry.id}
                  className="grid break-inside-avoid content-start gap-3 rounded-[12px] border border-line-strong p-5"
                >
                  <p className="flex items-center justify-between gap-3 label">
                    <span className="grid size-10 place-items-center rounded-full border border-current figure text-ink">
                      {String(entry.endYear).slice(2)}
                    </span>
                    {entry.score ? <span>{entry.score}</span> : null}
                  </p>
                  <h3 className="text-lead leading-snug font-medium">
                    {entry.degree}
                  </h3>
                  <p className="text-sm text-soft">
                    {entry.institution}, {entry.location}
                  </p>
                  <p className="label">
                    {years(entry.startYear, entry.endYear)}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        <section
          aria-labelledby="order-heading"
          className="mx-auto mt-section grid max-w-[96rem] gap-x-10 gap-y-8 px-gutter lg:grid-cols-12"
        >
          <div className="lg:col-span-5">
            <h2
              id="order-heading"
              className="border-b border-line-strong pb-2 label"
            >
              <span className="figure text-ink">4</span> Ordering information
            </h2>
            <div className="mt-6 grid gap-1">
              <a
                href={`mailto:${profile.email}`}
                className="inline-flex min-h-11 items-center text-h3 break-all fine:hover:text-signal-ink"
              >
                {profile.email}
              </a>
              <CopyEmail
                email={profile.email}
                className="inline-flex min-h-11 w-fit items-center font-mono text-label-lg tracking-[0.06em] text-soft uppercase print:hidden fine:hover:text-ink"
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
        </section>
      </UnitProvider>
    </Page>
  );
}
