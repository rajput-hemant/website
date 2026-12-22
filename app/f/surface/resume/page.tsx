import type { Metadata } from "next";
import {
  ResumeDocument,
  resumeSections,
} from "@/flavors/surface/components/resume/resume-document";
import {
  ChannelHead,
  KnobModule,
} from "@/flavors/surface/components/site/channel-page";
import { Page } from "@/flavors/surface/components/site/page";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The resume as the session's printed track sheet: one track per section,
 * the knob beside it turning through the tracks, and Print feeding the
 * paper roll. It prints as a plain two-page resume.
 */
export default async function ResumePage() {
  const data = await loadResumeData();
  const tracks = resumeSections(data);

  return (
    <Page className="px-4 md:px-6 lg:px-12">
      <ChannelHead
        ch="07"
        name="Track sheet"
        aside="Printable"
        title="Resume"
        lede={page.description}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19.5rem] print:block">
        <div className="min-w-0">
          <ResumeDocument {...data} />
        </div>
        <aside
          aria-label="Track control"
          data-print="hide"
          className="lg:sticky lg:top-[calc(var(--header-height)+1.5rem)]"
        >
          <KnobModule
            items={tracks.map((track) => ({
              label: track.title,
              href: `#${track.id}`,
            }))}
            unit="Track"
            label="Track selector"
          />
        </aside>
      </div>
    </Page>
  );
}
