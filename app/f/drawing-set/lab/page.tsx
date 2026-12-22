import type { Metadata } from "next";
import { StudyCard } from "@/flavors/drawing-set/components/lab/study-card";
import { SheetHead } from "@/flavors/drawing-set/components/sheet/sheet-head";
import { Page } from "@/flavors/drawing-set/components/site";
import { Container } from "@/flavors/drawing-set/components/ui";
import { cn } from "@/flavors/drawing-set/lib/utils";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

const page = sitePage("/lab");

const GLYPH_SLOTS: readonly ("a" | "b" | "c")[] = ["a", "b", "c"];

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: page.title,
    description: page.description,
    path: page.path,
  });
}

/**
 * The lab index: a dated grid of experiment tiles. Each poster is the same
 * static fallback the experiment itself falls back to, so the index never
 * loads three.js just to show a preview.
 */
export default function LabPage() {
  return (
    <Page>
      <Container className="pb-section">
        <SheetHead
          sheet="03"
          kind="Detail sheet"
          title={page.title}
          note={page.description}
        />

        {/* One detail sheet: the studies as numbered details in a grid of viewports sharing their rules. */}
        <ul
          className={cn(
            "mt-14 grid grid-cols-1 border-t border-l border-line-strong md:mt-20",
            labExperiments.length > 1 && "sm:grid-cols-2 lg:grid-cols-3"
          )}
        >
          {labExperiments.map((experiment, i) => (
            <li
              key={experiment.slug}
              className="border-r border-b border-line-strong"
            >
              <StudyCard
                experiment={experiment}
                n={pad2(i + 1)}
                glyph={GLYPH_SLOTS[i]}
                wide={labExperiments.length === 1}
              />
            </li>
          ))}
        </ul>
      </Container>
    </Page>
  );
}
