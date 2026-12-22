import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/broadside/components/lab/experiments";
import { Page } from "@/flavors/broadside/components/site/page";
import { pad2 } from "@/flavors/broadside/lib/plates";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * Sheet 03, set as a founder's specimen sheet: each experiment is one
 * specimen, its name cut large across a static proof of it, numbered and
 * captioned like a fount. Each one runs on its own page.
 */
export default function LabPage() {
  return (
    <Page>
      <div className="mx-auto max-w-[110rem] px-gutter pt-[clamp(1rem,0.5rem+2vw,2.5rem)]">
        <header className="border-b-[6px] border-double border-ink pb-5">
          <div>
            <p className="meta text-ink">
              Sheet 03 · {page.title} · {pad2(labExperiments.length)}{" "}
              {labExperiments.length === 1 ? "specimen" : "specimens"}
            </p>
            <h1 className="mt-2 text-[length:min(10rem,calc((100vw-2*var(--spacing-gutter))/10))] leading-[0.82] [font-stretch:150%]">
              Specimens
            </h1>
          </div>
          <p className="mt-4 max-w-[52ch] serif text-[clamp(1.25rem,1rem+0.8vw,1.75rem)] leading-snug text-soft">
            {page.description}
          </p>
        </header>
        <ol className="mt-10 grid gap-12">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li key={experiment.slug}>
                <Link
                  href={`/lab/${experiment.slug}`}
                  data-cursor="Run"
                  className="group grid gap-x-10 gap-y-5 lg:grid-cols-12"
                >
                  <div className="lg:col-span-4">
                    <p className="flex items-baseline justify-between border-b border-ink pb-2 meta text-ink">
                      <span>Specimen {pad2(i + 1)}</span>
                      <span>
                        {experiment.year} · {labStatusLabels[experiment.status]}
                      </span>
                    </p>
                    <h2 className="mt-5 text-[clamp(2.25rem,1rem+3vw,4.25rem)] leading-[0.88] underline decoration-transparent decoration-[0.06em] underline-offset-[0.12em] transition-[text-decoration-color] duration-(--duration-ui) fine:group-hover:decoration-signal-ink">
                      {experiment.title}
                    </h2>
                    <p className="mt-4 max-w-[40ch] text-soft">
                      {experiment.description}
                    </p>
                    <p className="mt-4 meta">{experiment.tags.join(" / ")}</p>
                  </div>
                  <div className="relative lg:col-span-8">
                    <div className="aspect-video overflow-hidden shadow-[0_0_0_1px_var(--color-ink)] transition-shadow duration-(--duration-ui) fine:group-hover:shadow-[0_0_0_4px_var(--color-signal)]">
                      <Poster />
                    </div>
                    <span
                      aria-hidden
                      className="absolute -bottom-3 left-4 bg-signal px-2 py-1 meta text-on-signal"
                    >
                      Proof · runs on its own page →
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </Page>
  );
}
