import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/runout/components/resume/resume-document";
import { Page } from "@/flavors/runout/components/site/page";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The one-sheet: the promo sheet a label posts with a record, here the
 * resume, with the experience set as the discography. It lies on the desk
 * beside its title and the print button, and prints alone on A4.
 */
export default async function ResumePage() {
  const resume = await loadResumeData();
  return (
    <Page>
      <div className="mx-auto w-full max-w-[96rem] px-gutter pt-[clamp(1.5rem,1rem+2vw,3rem)]">
        <header data-print="hide" className="one-sheet-title">
          <h1 className="text-title">One-sheet</h1>
          <p className="max-w-[36ch] text-soft">{page.description}</p>
        </header>
        <ResumeDocument {...resume} />
      </div>
    </Page>
  );
}
