import type { Metadata } from "next";
import { SiteIndex } from "@/flavors/maquette/components/model/site-index";
import { Page } from "@/flavors/maquette/components/site/page";
import { Container } from "@/flavors/maquette/components/ui/container";
import {
  dimensions,
  encodeBoard,
  pieces,
  sitePlan,
} from "@/flavors/maquette/lib/model";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";
import { forwardTypes } from "@/lib/showcase/view-transition";
import { ProjectList } from "@/components/semantic/showcase/project-list";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The catalogue as the site model: every piece on the plinth in its own
 * material, a vitrine beside it for the piece in focus, and the schedule of
 * pieces under it, the page's one list of links.
 */
export default async function ProjectsPage() {
  const ordered = orderProjectsForCatalog(await getProjects());
  const all = pieces(ordered, new Date());
  const storeys = all.reduce((sum, p) => sum + p.storeys, 0);
  const bays = all.reduce((sum, p) => sum + p.bays, 0);
  const bySlug = new Map(all.map((p) => [p.project.slug, p]));
  // The vitrine opens on the newest piece still standing in white card, or the first featured.
  const standing = all.filter((p) => p.finish.material === "card");
  const newest = standing.reduce<(typeof all)[number] | undefined>(
    (best, p) =>
      !best || (p.project.year ?? 0) > (best.project.year ?? 0) ? p : best,
    undefined
  );
  const pick = newest ?? all.find((p) => p.featured);
  const opening = pick ? Math.max(0, all.indexOf(pick)) : 0;

  return (
    <Page>
      <Container className="pt-[clamp(1.5rem,0.75rem+2.5vw,3rem)]">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 border-b border-line pb-5">
          <div>
            <p className="caps">Room 01 · The site model</p>
            <h1 className="mt-3 -ml-[0.04em] text-display tracking-[-0.035em]">
              {page.title}
            </h1>
          </div>
          <p className="max-w-[38ch] font-display text-lead tracking-[-0.005em]">
            {all.length} pieces, {storeys} storeys and {bays} bays at 1:100. One
            storey for every year since the first commit, one bay for every
            tool.
          </p>
        </div>
      </Container>

      <Container className="mt-6">
        <SiteIndex
          opening={opening}
          board={encodeBoard(sitePlan(all, { allFinished: true }))}
          pins={all.map((piece) => ({
            id: piece.project.slug,
            n: piece.n,
            name: piece.project.name,
          }))}
          pieces={all.map((piece) => ({
            slug: piece.project.slug,
            n: piece.n,
            name: piece.project.name,
            tagline: piece.project.tagline,
            year: piece.project.year,
            material: piece.finish.material,
            word: piece.finish.word,
            meaning: piece.finish.meaning,
            size: dimensions(piece),
            stack: piece.project.stack,
          }))}
        >
          <h2 id="schedule-heading" className="caps">
            Schedule of pieces
          </h2>
          <ProjectList
            projects={ordered}
            label="Schedule of pieces"
            transitionTypes={forwardTypes()}
            className="mq-schedule-list mt-4 border-t border-line-strong"
            classNames={{
              item: "mq-schedule-row",
              link: "mq-schedule-link",
              name: "mq-schedule-name",
              tagline: "mq-schedule-tagline",
              year: "num",
              status: "num",
            }}
            renderExtra={(project) => {
              const piece = bySlug.get(project.slug);
              return piece ? (
                <span className="mq-schedule-cut num">
                  {piece.finish.word}, {dimensions(piece)}
                </span>
              ) : null;
            }}
          />
        </SiteIndex>
      </Container>
    </Page>
  );
}
