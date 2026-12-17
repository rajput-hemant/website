import type { Metadata } from "next";
import Link from "next/link";
import { FigureGlyph } from "@/flavors/almanac/components/plate/figure-glyph";
import { Plate } from "@/flavors/almanac/components/plate/plate";
import {
  StateLegend,
  StateMark,
} from "@/flavors/almanac/components/plate/state-mark";
import { Page } from "@/flavors/almanac/components/site/page";
import { Container } from "@/flavors/almanac/components/ui/container";
import { PageHeader } from "@/flavors/almanac/components/ui/page-header";
import { SectionHead } from "@/flavors/almanac/components/ui/section-head";
import { capital, catalogue, spell } from "@/flavors/almanac/lib/almanac";
import {
  epoch,
  formatDec,
  formatMag,
  formatRa,
  generateSky,
} from "@/flavors/almanac/lib/sky";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The catalogue of figures: the plate with a finder, then every figure in order of right ascension. */
export default async function ProjectsPage() {
  const projects = await getProjects();
  const cat = catalogue(projects);
  const sky = generateSky(cat);
  const taglines = new Map(projects.map((p) => [p.slug, p.tagline]));
  const stars = sky.constellations.reduce((n, c) => n + c.stars.length, 0);

  return (
    <Page>
      <PageHeader
        href="/projects"
        title={page.title}
        lede={page.description}
        meta={[
          { label: "Figures", value: String(sky.constellations.length) },
          { label: "Stars", value: `${stars}, one per tool in a stack` },
          {
            label: "Right ascension",
            value: "from the year begun, west to east",
          },
          { label: "Declination", value: "from the state, north to south" },
        ]}
        aside={
          <Plate
            projects={cat}
            route="projects"
            slug={sky.constellations[0]?.slug ?? null}
            plate="I"
            epoch={epoch(new Date())}
            finder
          />
        }
      />

      <Container
        as="section"
        aria-labelledby="catalogue-heading"
        className="mt-section"
      >
        <SectionHead
          id="catalogue-heading"
          kicker="In order of right ascension"
          title={
            <>
              The <em>catalogue</em>
            </>
          }
          aside={`${capital(spell(sky.constellations.length))} figures`}
        />
        <StateLegend
          statuses={sky.constellations.map((c) => c.status)}
          className="flex flex-wrap gap-x-8 gap-y-1 py-4 text-[1rem]"
        />
        {sky.constellations.length === 0 ? (
          <p className="py-10 italic-serif text-soft">
            The catalogue is empty for now: no figures have been charted.
          </p>
        ) : (
          <ol className="border-t border-ink">
            {sky.constellations.map((c) => (
              <li key={c.index} className="border-b border-line">
                <Link
                  href={`/projects/${encodeURIComponent(c.slug)}`}
                  data-scene-item={`con:${c.slug}`}
                  className="group grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-5 gap-y-1 py-4 sm:grid-cols-[3.5rem_4.5rem_minmax(0,1fr)_auto] lg:grid-cols-[3.5rem_4.5rem_minmax(0,1.4fr)_minmax(0,1fr)_8rem]"
                >
                  <span className="mono text-faint">
                    {c.designation}
                    <span className="block">{c.abbr}</span>
                  </span>
                  <FigureGlyph
                    figure={c}
                    className="size-[4.5rem] text-ink max-sm:hidden"
                  />
                  <span className="min-w-0">
                    <span className="block text-h3 underline decoration-transparent underline-offset-[0.18em] transition-[text-decoration-color] duration-(--duration-ui) fine:group-hover:decoration-accent">
                      {c.name}
                    </span>
                    <span className="mt-1 block text-soft">
                      {taglines.get(c.slug) ?? ""}
                    </span>
                  </span>
                  <span className="col-start-2 flex flex-wrap gap-x-5 gap-y-0.5 mono text-faint *:whitespace-nowrap sm:col-start-3 lg:col-start-4 lg:row-start-1">
                    <span>α {formatRa(c.ra)}</span>
                    <span>δ {formatDec(c.dec)}</span>
                    <span>
                      {c.stars.length} {c.stars.length === 1 ? "star" : "stars"}
                      , m {formatMag(c.mag)}
                    </span>
                  </span>
                  <StateMark
                    status={c.status}
                    className="col-start-2 caps text-ink sm:col-start-4 sm:row-start-1 sm:justify-self-end lg:col-start-5"
                  />
                </Link>
              </li>
            ))}
          </ol>
        )}
      </Container>
    </Page>
  );
}
