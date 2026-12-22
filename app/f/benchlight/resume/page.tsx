import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/benchlight/components/resume/resume-document";
import { ShopHead } from "@/flavors/benchlight/components/shop/shop-head";
import { Page } from "@/flavors/benchlight/components/site/page";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The curriculum vitae: a job ticket clipped to the bench, ready to be
 * printed and kept. The bench is the page; the ticket is the resume.
 */
export default async function ResumePage() {
  const resume = await loadResumeData();
  return (
    <Page className="bn-bench-top">
      <div data-print="hide">
        <ShopHead
          line={["Curriculum vitae", "On the bench"]}
          title={page.title}
          lede={page.description}
        />
      </div>
      <ResumeDocument {...resume} />
    </Page>
  );
}
