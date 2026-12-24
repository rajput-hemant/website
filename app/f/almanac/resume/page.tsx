import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/almanac/components/resume/resume-document";
import { Sextant } from "@/flavors/almanac/components/resume/sextant";
import { Page } from "@/flavors/almanac/components/site/page";
import { RunningHead } from "@/flavors/almanac/components/site/running-head";
import { arcSpan, sightsFor } from "@/flavors/almanac/lib/sextant";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The abstract: the resume as one sheet, printed to keep. Above it, on
 * screen only, the sextant: every dated line of the sheet a sight on its
 * limb, read by swinging the index arm.
 */
export default async function ResumePage() {
  const resume = await loadResumeData();
  const today = new Date();
  const now =
    today.getFullYear() + (today.getMonth() + today.getDate() / 31) / 12;
  const sights = sightsFor(resume);
  const span = arcSpan(sights, now);
  return (
    <Page>
      <div
        data-print="hide"
        className="mx-auto w-full max-w-[90rem] px-gutter pt-[clamp(1.25rem,0.8rem+1.6vw,2.5rem)]"
      >
        <RunningHead href="/resume" folio="One leaf, A4" />
        <div className="mt-6 grid gap-x-12 gap-y-3 border-b-2 border-ink pb-6 lg:grid-cols-12 lg:items-end">
          <h1 className="text-display lg:col-span-6">
            The <em>abstract</em>
          </h1>
          <p className="max-w-[40ch] italic-serif text-lead text-soft lg:col-span-6 lg:pb-2">
            {page.description} The whole almanac, reduced to what a reader needs
            in one sitting.
          </p>
        </div>
        {sights.length > 0 ? (
          <section aria-labelledby="sextant-heading" className="mt-10 pb-4">
            <h2 id="sextant-heading" className="rule-double caps">
              The sextant
            </h2>
            <Sextant sights={sights} span={span} className="mt-5" />
          </section>
        ) : null}
      </div>
      <ResumeDocument {...resume} />
    </Page>
  );
}
