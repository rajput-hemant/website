import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/drawing-set/components/resume/resume-document";
import { Page } from "@/flavors/drawing-set/components/site";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(sitePage("/resume"));
}

/** Sheet 07: the resume as the About sheet's facts at print scale, on the board. */
export default async function ResumePage() {
  const data = await loadResumeData();

  return (
    <Page>
      <ResumeDocument {...data} />
    </Page>
  );
}
