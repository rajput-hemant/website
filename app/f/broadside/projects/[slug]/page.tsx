import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FoldedSheet } from "@/flavors/broadside/components/fold/folded-sheet";
import { Page } from "@/flavors/broadside/components/site/page";
import { coverPlate, platesOf } from "@/flavors/broadside/lib/plates";

import { getProfile } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = projectStaticParams;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return projectMetadata((await params).slug);
}

/**
 * One project as a broadside folded in panels: the title arrives open, and
 * each part unfolds from its crease as it is read, until the whole sheet
 * lies flat and can be seen at once.
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectShowcase(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index, previous, next, sections, figures } =
    result;
  const profile = await getProfile();
  const plates = platesOf(coverPlate(profile.name, profile.location), projects);

  return (
    <Page>
      <div className="mx-auto max-w-[110rem] px-gutter pt-[clamp(1rem,0.5rem+2vw,2.5rem)]">
        <FoldedSheet
          project={project}
          sections={sections}
          figures={figures}
          index={index}
          total={projects.length}
          previous={previous}
          next={next}
          plates={plates}
        />
      </div>
    </Page>
  );
}
