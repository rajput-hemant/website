import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/calibre/components/resume/resume-document";
import { Page } from "@/flavors/calibre/components/site/page";
import { calibre } from "@/flavors/calibre/lib/movement";

import { sitePage } from "@/content/site";
import { getProjects, getSiteIdentity } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The chronometer certificate: the resume as one sheet, printed to keep. */
export default async function ResumePage() {
  const [resume, site, projects] = await Promise.all([
    loadResumeData(),
    getSiteIdentity(),
    getProjects(),
  ]);
  // The serial: the calibre, then the movement's jewel count.
  const serial = `${calibre(site.initials)}-${String(projects.length).padStart(4, "0")}`;
  return (
    <Page className="pt-8 md:pt-12 print:pt-0">
      <ResumeDocument {...resume} serial={serial} />
    </Page>
  );
}
