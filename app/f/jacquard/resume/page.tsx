import type { Metadata } from "next";
import { ResumeDocument } from "@/flavors/jacquard/components/resume/resume-document";
import { CardHead } from "@/flavors/jacquard/components/site/card-head";
import { Page } from "@/flavors/jacquard/components/site/page";
import { SceneSlot } from "@/flavors/jacquard/components/site/scene-slot";
import { draftWeave } from "@/flavors/jacquard/lib/scene/poses";
import { count } from "@/flavors/jacquard/lib/text";
import { buildDraft } from "@/flavors/jacquard/lib/weave";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { loadResumeData } from "@/lib/resume/load";

const page = sitePage("/resume");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The pattern card: the resume as one printable card. */
export default async function ResumePage() {
  const resume = await loadResumeData();
  const draft = buildDraft(resume.projects);
  return (
    <Page>
      <div data-print="hide">
        <CardHead
          card={8}
          kicker="Pattern card"
          title={page.title}
          lede={page.description}
          facts={[
            count(resume.experience.length, "role"),
            count(resume.projects.length, "selected project"),
          ]}
        />
      </div>
      <ResumeDocument {...resume} />
      <section
        data-print="hide"
        aria-label="The cloth this card weaves"
        className="mx-auto mt-section grid w-full max-w-[90rem] items-end gap-x-10 gap-y-6 px-gutter sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]"
      >
        <SceneSlot
          route="resume"
          weave={draftWeave(draft)}
          caption="The draft of the selected projects on this card, hanging still."
          className="w-full max-w-[12rem]"
        />
        <p className="max-w-[46ch] pb-12 text-ink-soft">
          A loom reads one card per pick; this one carries{" "}
          {count(draft.ends.length, "end")} of warp across{" "}
          {count(resume.projects.length, "pick")}.
        </p>
      </section>
    </Page>
  );
}
