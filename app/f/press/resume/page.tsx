import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/press/components/resume/resume-document";
import { InnerSheet } from "@/flavors/press/components/sheet/inner-sheet";
import { SheetHead } from "@/flavors/press/components/sheet/sheet-head";
import { Page } from "@/flavors/press/components/site/page";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The job ticket: the order the whole run was made for, and the final
 * print it asks for. On screen the ticket's head sits over the sheet; on
 * paper only the sheet prints.
 */
export default async function ResumePage() {
  const resume = await loadResumeData();
  return (
    <Page>
      <InnerSheet
        route="resume"
        sheet={8}
        caption="Fig. 1  The final print comes off the press."
        head={
          <div data-print="hide">
            <SheetHead
              sheet={8}
              job="Job ticket"
              title={page.title}
              lede={page.description}
              facts={[
                { label: "Stock", value: "A4 or Letter" },
                { label: "Inks", value: "One" },
                { label: "Run", value: "Final print" },
              ]}
            />
          </div>
        }
      >
        <ResumeDocument {...resume} />
      </InnerSheet>
    </Page>
  );
}
