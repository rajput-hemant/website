import type { Metadata } from "next";
import Link from "next/link";
import { Caption } from "@/flavors/kiln/components/catalogue/caption";
import { FinishChip } from "@/flavors/kiln/components/catalogue/finish-chip";
import { Shelf } from "@/flavors/kiln/components/catalogue/shelf";
import { Page } from "@/flavors/kiln/components/site/page";
import { Container } from "@/flavors/kiln/components/ui/container";
import { PageHeader } from "@/flavors/kiln/components/ui/page-header";
import { SectionHead } from "@/flavors/kiln/components/ui/section-head";
import { VesselPlate } from "@/flavors/kiln/components/vessel/vessel-plate";
import { roomOf } from "@/flavors/kiln/content";
import { catalogue, finishesIn } from "@/flavors/kiln/lib/catalogue";
import { finishes } from "@/flavors/kiln/lib/vessel/glaze";
import { drawPlate } from "@/flavors/kiln/lib/vessel/plate";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The pieces: every project on the shelves at one scale, then the
 * catalogue entries gathered by how far through the kiln each one is.
 */
export default async function ProjectsPage() {
  const projects = await getProjects();
  const pieces = catalogue(
    orderProjectsForCatalog(projects),
    new Date().getFullYear()
  );
  const groups = finishesIn(pieces).map((finish) => ({
    finish,
    pieces: pieces.filter((p) => p.finish === finish),
  }));
  const glazesUsed = new Set(pieces.map((p) => p.glaze)).size;
  const years = pieces.flatMap((p) => (p.year === null ? [] : [p.year]));

  return (
    <Page>
      <PageHeader
        room={roomOf("/projects")}
        title={page.title}
        lede={page.description}
        meta={[
          { label: "Pieces", value: pieces.length },
          { label: "Glazes", value: glazesUsed },
          {
            label: "Thrown",
            value: years.length
              ? `${Math.min(...years)} to ${Math.max(...years)}`
              : "Undated",
          },
        ]}
      />

      <Container className="mt-14">
        <Shelf pieces={pieces} idPrefix="projects-shelf" />
      </Container>

      {groups.map(({ finish, pieces: group }) => (
        <Container
          key={finish}
          as="section"
          aria-labelledby={`${finish}-heading`}
          className="mt-section"
        >
          <SectionHead
            id={`${finish}-heading`}
            kicker={finishes[finish].firing}
            title={finishes[finish].word}
            aside={`${group.length} ${group.length === 1 ? "piece" : "pieces"}`}
          />
          <ul className="grid gap-x-10 gap-y-14 pt-10 sm:grid-cols-2 xl:grid-cols-3">
            {group.map((piece) => (
              <li key={piece.slug} id={piece.slug} className="scroll-mt-8">
                <Link
                  href={`/projects/${piece.slug}`}
                  className="group grid gap-5"
                >
                  <span className="stage block overflow-hidden">
                    <VesselPlate
                      plate={drawPlate(piece.params, 40)}
                      id={`entry-${piece.n}`}
                      className="absolute inset-0 size-full transition-transform duration-500 ease-(--ease-out) motion:fine:group-hover:scale-[1.03]"
                    />
                  </span>
                  <Caption piece={piece} heading="h3" />
                  <span className="flex items-center gap-2 text-sm text-soft">
                    <FinishChip piece={piece} />
                    <span className="[overflow-wrap:anywhere]">
                      {piece.tagline}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      ))}
    </Page>
  );
}
