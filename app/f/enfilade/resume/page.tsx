import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/enfilade/components/resume/resume-document";
import { Page } from "@/flavors/enfilade/components/site/page";

import { sitePage } from "@/content/site";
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
  const resume = await loadResumeData();
  return (
    <Page>
      <ResumeDocument {...resume} />
    </Page>
  );
}
