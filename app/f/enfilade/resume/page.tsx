import type { Metadata } from "next";
import Image from "next/image";
import { PictureRail } from "@/flavors/enfilade/components/resume/picture-rail";
import { ResumeDocument } from "@/flavors/enfilade/components/resume/resume-document";
import { Page } from "@/flavors/enfilade/components/site/page";
import { WorkFigure } from "@/flavors/enfilade/components/works/work-figure";
import { exhibits, medium, workName } from "@/flavors/enfilade/lib/gallery";
import { frameWidth } from "@/flavors/enfilade/lib/hang";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The curriculum vitae, as the desk by the door offers a room sheet: one
 * sheet standing in an acrylic holder, "take one", printed to keep.
 */
export default async function ResumePage() {
  const [resume, projects] = await Promise.all([
    loadResumeData(),
    getProjects(),
  ]);
  // The works keep the numbers and heights they have in the walk.
  const works = exhibits(orderProjectsForCatalog(projects))
    .filter((exhibit) => exhibit.project.featured)
    .map((exhibit) => ({
      id: exhibit.project.id,
      n: exhibit.n,
      name: exhibit.project.name,
      year: exhibit.project.year,
      tools: exhibit.tools,
      height: exhibit.height,
      material: exhibit.material,
      work: workName(exhibit),
      medium: medium(exhibit.project.stack),
      tagline: exhibit.project.tagline,
      href: `/projects/${exhibit.project.slug}`,
      width: frameWidth(exhibit.tools),
      picture: exhibit.project.image ? (
        <Image
          src={exhibit.project.image.url}
          alt=""
          width={exhibit.project.image.width}
          height={exhibit.project.image.height}
          sizes="(min-width: 64rem) 20rem, 30vw"
          className="rail-photo"
        />
      ) : (
        <WorkFigure
          form={exhibit.form}
          material={exhibit.material}
          height={exhibit.height}
          tools={exhibit.tools}
          patina={exhibit.patina}
          className="rail-work"
        />
      ),
    }));
  return (
    <Page>
      <ResumeDocument {...resume} />
      <PictureRail
        works={works}
        className="mx-auto mt-section w-full max-w-[100rem] px-gutter"
      />
    </Page>
  );
}
