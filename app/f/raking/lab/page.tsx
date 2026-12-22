import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/raking/components/lab/experiments";
import { Page } from "@/flavors/raking/components/site/page";
import { capital, pad2, spell } from "@/flavors/raking/lib/collection";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * Studies on staggered shelves (chigaidana), as an alcove keeps its small
 * things: each study's still on the upper board, its name and note on the
 * lower one beside it. Each runs on its own page; here only the stills.
 */
export default function LabPage() {
  return (
    <Page>
      <header className="rl-room-head">
        <div className="min-w-0">
          <p className="label">
            Studies · {capital(spell(labExperiments.length))} on the shelves
          </p>
          <h1 className="mt-6 text-title">{page.title}</h1>
        </div>
        <p className="max-w-[38ch] text-lead text-soft">{page.description}</p>
      </header>

      <ul className="rl-shelves mt-14 px-gutter">
        {labExperiments.map((experiment, i) => {
          const Poster = posters[experiment.slug];
          return (
            <li key={experiment.slug} className="rl-shelf">
              <Link
                href={`/lab/${experiment.slug}`}
                className="rl-shelf-link group"
              >
                <span className="rl-shelf-upper">
                  <span className="rl-shelf-still">
                    <Poster />
                  </span>
                  <span aria-hidden className="rl-shelf-board" />
                </span>
                <span className="rl-shelf-lower">
                  <span className="label">
                    Study {pad2(i + 1)} · {experiment.year} ·{" "}
                    {labStatusLabels[experiment.status]}
                  </span>
                  <span className="mt-3 block font-display text-h2 underline decoration-transparent decoration-1 underline-offset-[0.18em] transition-[text-decoration-color] duration-(--duration-ui) fine:group-hover:decoration-accent">
                    {experiment.title}
                  </span>
                  <span className="mt-3 block max-w-[40ch] text-soft">
                    {experiment.description}
                  </span>
                  <span className="mt-4 block label">
                    {experiment.tags.join(" / ")}
                  </span>
                  <span aria-hidden className="rl-shelf-board" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Page>
  );
}
