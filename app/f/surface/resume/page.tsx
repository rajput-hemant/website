import type { Metadata } from "next";
import {
  ResumeDocument,
  resumeSections,
} from "@/flavors/surface/components/resume/resume-document";
import {
  ChannelBody,
  ChannelHead,
  KnobModule,
  Rail,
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
      <ChannelBody>
        <div className="min-w-0">
          <ResumeDocument {...data} />
        </div>
        <Rail label="Track control">
          <KnobModule
            items={tracks.map((track) => ({
              label: track.title,
              href: `#${track.id}`,
            }))}
            unit="Track"
            label="Track selector"
          />
          <nav aria-label="Tracks" className="mod p-4 max-lg:hidden">
            <p className="legend mb-3 text-[0.6875rem]">Cue list</p>
            <ol className="grid gap-1.5">
              {tracks.map((track, i) => (
                <li key={track.id}>
                  <a
                    href={`#${track.id}`}
                    data-knob-mirror={i}
                    className="cue-row"
                  >
                    <span className="track-no">
                      Trk {String(i + 1).padStart(2, "0")}
                    </span>
                    {track.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </Rail>
      </ChannelBody>
    </Page>
  );
}
