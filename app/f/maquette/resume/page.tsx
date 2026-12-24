import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/maquette/components/resume/resume-document";
import { Page } from "@/flavors/maquette/components/site/page";
import { Container } from "@/flavors/maquette/components/ui/container";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The spec sheet: no model here, only the title, a line on what it is and
 * the sheet itself, which starts inside the first screen.
 */
export default async function ResumePage() {
  const resume = await loadResumeData();
  return (
    <Page>
      <Container
        data-print="hide"
        className="flex flex-wrap items-baseline gap-x-6 gap-y-2 pt-[clamp(1.25rem,0.75rem+1.5vw,2.25rem)]"
      >
        <p className="caps max-sm:w-full">Room 07 · Spec sheet</p>
        <h1 className="font-display text-h2 tracking-[-0.025em]">
          {page.title}
        </h1>
        <p className="text-soft">{page.description}</p>
      </Container>
      <ResumeDocument {...resume} />
    </Page>
  );
}
