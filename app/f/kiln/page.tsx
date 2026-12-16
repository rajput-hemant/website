import type { Metadata } from "next";
import Link from "next/link";
import { KilnLog } from "@/flavors/kiln/components/catalogue/kiln-log";
import { OnTheWheel } from "@/flavors/kiln/components/catalogue/on-the-wheel";
import { Shelf } from "@/flavors/kiln/components/catalogue/shelf";
import { Page } from "@/flavors/kiln/components/site/page";
import { Container } from "@/flavors/kiln/components/ui/container";
import { actionLinkClass } from "@/flavors/kiln/components/ui/link-class";
import { SectionHead } from "@/flavors/kiln/components/ui/section-head";
import { catalogue, kilnLog } from "@/flavors/kiln/lib/catalogue";

import {
  getExperience,
  getProfile,
  getProjects,
  getSiteIdentity,
} from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteIdentity();
  return pageMetadata({ description: site.description, path: "/" });
}

/**
 * The catalogue's opening spread: who made it and a few pieces on the
 * wheel, then the kiln log (the experience), then every piece on the
 * studio shelves.
 */
export default async function HomePage() {
  const [profile, experience, projects] = await Promise.all([
    getProfile(),
    getExperience(),
    getProjects(),
  ]);
  const today = new Date();
  const pieces = catalogue(
    orderProjectsForCatalog(projects),
    today.getFullYear()
  );
  const featured = pieces.filter((p) => p.featured);
  const onTheWheel = (featured.length > 0 ? featured : pieces).slice(0, 5);
  const firings = kilnLog(experience, today);
  const since = firings.at(-1)?.role.startDate.slice(0, 4);

  return (
    <Page>
      <Container className="pt-[clamp(2rem,1rem+3vw,4rem)]">
        <OnTheWheel
          pieces={onTheWheel}
          intro={
            <div>
              <p className="label">
                Kiln Book <span aria-hidden>·</span> a catalogue of works
              </p>
              <h1 className="mt-5 -ml-[0.04em] text-display">{profile.name}</h1>
              <p className="mt-6 max-w-[34ch] text-lead text-soft">
                {profile.headline}
              </p>
              {profile.availability ? (
                <p className="mt-5 inline-flex items-center gap-2.5 text-sm font-medium">
                  <span aria-hidden className="size-2 rounded-full bg-accent" />
                  {profile.availability}
                </p>
              ) : null}
            </div>
          }
        />
      </Container>

      <Container
        as="section"
        aria-labelledby="log-heading"
        className="mt-section"
      >
        <SectionHead
          id="log-heading"
          kicker={`Experience${since ? `, ${firings.length} firings since ${since}` : ""}`}
          title={
            <>
              The kiln <em>log</em>
            </>
          }
          action={
            <Link href="/work" className={actionLinkClass}>
              Every firing in detail
            </Link>
          }
        />
        <KilnLog firings={firings} className="mt-4" />
      </Container>

      <Container
        as="section"
        aria-labelledby="shelf-heading"
        className="mt-section"
      >
        <SectionHead
          id="shelf-heading"
          kicker={`Projects, ${pieces.length} pieces drawn to one scale`}
          title={
            <>
              On the studio <em>shelves</em>
            </>
          }
          action={
            <Link href="/projects" className={actionLinkClass}>
              The whole catalogue
            </Link>
          }
        />
        <Shelf pieces={pieces} className="mt-10" idPrefix="home-shelf" />
      </Container>
    </Page>
  );
}
