import type { Metadata } from "next";
import Link from "next/link";
import { StudyCard } from "@/flavors/drawing-set/components/lab/study-card";
import { SheetHead } from "@/flavors/drawing-set/components/sheet/sheet-head";
import { Page } from "@/flavors/drawing-set/components/site";
import { Container } from "@/flavors/drawing-set/components/ui";
import { sheetFor } from "@/flavors/drawing-set/content";
import { cn } from "@/flavors/drawing-set/lib/utils";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

const page = sitePage("/lab");
const labSheet = sheetFor(page.path)?.sheet ?? "03";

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
          sheet={labSheet}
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

        {/* The detail schedule: every study's materials, operation and status, as the sheet's key. */}
        <section aria-labelledby="detail-schedule" className="mt-16">
          <h2
            id="detail-schedule"
            className="flex items-baseline gap-3 border-b border-line-strong pb-3 font-mono text-mono-xs tracking-[0.08em] text-ink-soft uppercase"
          >
            <span className="text-accent">K</span> Detail schedule
          </h2>
          <div className="relative overflow-x-auto">
            <table className="finish-schedule detail-schedule">
              <thead>
                <tr>
                  <th scope="col">Detail</th>
                  <th scope="col">Title</th>
                  <th scope="col">Materials</th>
                  <th scope="col">Operation</th>
                  <th scope="col" className="count">
                    Year
                  </th>
                </tr>
              </thead>
              <tbody>
                {labExperiments.map((experiment, i) => (
                  <tr key={experiment.slug} data-used>
                    <td className="mark">
                      {pad2(i + 1)}/{labSheet}
                    </td>
                    <th scope="row">
                      <Link
                        href={`/lab/${experiment.slug}`}
                        className="inline-flex min-h-6 items-center underline decoration-line underline-offset-4 fine:hover:text-accent"
                      >
                        {experiment.title}
                      </Link>
                    </th>
                    <td>{experiment.tags.join(" · ")}</td>
                    <td className="whitespace-normal">{experiment.hint}</td>
                    <td className="count">{experiment.year}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </Container>
    </Page>
  );
}
