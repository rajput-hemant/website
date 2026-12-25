import type { Metadata } from "next";
import { WeaveFocus } from "@/flavors/jacquard/components/draft/weave-focus";
import { Matrix } from "@/flavors/jacquard/components/projects/matrix";
import { CardHead } from "@/flavors/jacquard/components/site/card-head";
import { Page } from "@/flavors/jacquard/components/site/page";
import { SceneSlot } from "@/flavors/jacquard/components/site/scene-slot";
import { summarize } from "@/flavors/jacquard/lib/focus";
import { draftWeave } from "@/flavors/jacquard/lib/scene/poses";
import { count } from "@/flavors/jacquard/lib/text";
import { cn } from "@/flavors/jacquard/lib/utils";
import {
  accessions,
  buildDraft,
  byYear,
  kindNames,
  KINDS,
  yarnClass,
} from "@/flavors/jacquard/lib/weave";

import { sitePage } from "@/content/site";
import { getProjects, getSiteIdentity } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The index as the draft's drawdown: every project a row, every technology a
 * column, the cloth hanging on the loom beside it. The page's punched card
 * is the warp itself, one hole per end in its kind's yarn.
 */
export default async function ProjectsPage() {
  const site = await getSiteIdentity();
  const projects = await getProjects();
  const draft = buildDraft(projects);
  const numbers = accessions(projects, site.initials);
  const ordered = byYear(projects);

  return (
    <Page>
      <WeaveFocus summary={summarize(draft)} />
      <CardHead
        card={2}
        kicker="Drawdown"
        title={page.title}
        lede="Every project is a pick across the same warp. Read across a row for what it was built with, or down a column for everything built with one thing."
        ends
        compact
        holes={draft.ends.map((end) => ({ on: true, kind: end.kind }))}
        facts={[
          count(projects.length, "project"),
          `${count(draft.ends.length, "end")} of warp`,
          draft.years ? `${draft.years.from} to ${draft.years.to}` : "Undated",
        ]}
      />
      <div className="mx-auto mt-12 grid w-full max-w-[90rem] gap-x-8 gap-y-8 px-gutter lg:mt-8 xl:grid-cols-[minmax(15rem,18rem)_minmax(0,1fr)]">
        <aside
          aria-label="The cloth on the loom"
          className="xl:sticky xl:top-6 xl:self-start"
        >
          <SceneSlot
            route="projects"
            weave={draftWeave(draft)}
            caption="The whole draft as cloth. Rest on a row and it re-weaves from that project's pick alone."
            className="w-full max-w-[14rem] sm:max-w-[17rem] xl:max-w-none"
          />
          <ul className="mt-6 grid gap-1.5 border-t border-rule pt-4">
            {KINDS.map((kind) => (
              <li
                key={kind}
                className={cn(
                  "flex items-center gap-2.5 font-mono text-[0.6875rem] tracking-[0.04em] text-ink-soft",
                  yarnClass[kind]
                )}
              >
                <i aria-hidden className="yarn h-1.5 w-4 rounded-[2px]" />
                {kindNames[kind]}
              </li>
            ))}
          </ul>
        </aside>
        <Matrix projects={ordered} draft={draft} numbers={numbers} />
      </div>
    </Page>
  );
}
