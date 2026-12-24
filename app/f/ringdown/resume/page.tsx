import type { Metadata } from "next";
import { ForkRack } from "@/flavors/ringdown/components/resume/fork-rack";
import { ResumeDocument } from "@/flavors/ringdown/components/resume/resume-document";
import { Page } from "@/flavors/ringdown/components/site/page";
import { trace } from "@/flavors/ringdown/lib/harmonograph/figure";
import {
  forkFigure,
  forkIntervalText,
  forkRatioText,
  forksFor,
} from "@/flavors/ringdown/lib/harmonograph/forks";
import { figurePath } from "@/flavors/ringdown/lib/harmonograph/path";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The curriculum vitae: the last plate of the catalogue, the resume pulled
 * as one sheet on good paper inside its platemark, ready to print. Above
 * it, on screen only, the rack of tuning forks, one for each group of
 * skills, each drawing its figure against the reference when struck.
 */
export default async function ResumePage() {
  const resume = await loadResumeData();
  const forks = forksFor(
    resume.skills.map((g) => ({
      id: g.id,
      title: g.title,
      count: g.items.length,
    }))
  ).map((f, i) => ({
    id: f.id,
    title: f.title,
    count: f.count,
    tine: f.tine,
    reference: f.reference,
    ratio: forkRatioText(f),
    pitch: f.ratio,
    interval: forkIntervalText(f),
    d: figurePath(trace(forkFigure(f, i))),
  }));
  return (
    <Page>
      <header data-print="hide" className="rd-cv-head">
        <p className="label">Part VIII · The last plate</p>
        <h1 className="rd-cv-title">{page.title}</h1>
        <p className="rd-cv-lede">{page.description}</p>
      </header>
      {forks.length > 0 ? (
        <section
          data-print="hide"
          aria-label="The tuning forks"
          className="rd-forks-bench"
        >
          <ForkRack forks={forks} />
        </section>
      ) : null}
      <ResumeDocument {...resume} />
    </Page>
  );
}
