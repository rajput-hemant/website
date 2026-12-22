import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/lens/components/lab/experiments";
import { Page } from "@/flavors/lens/components/site/page";
import { pad2 } from "@/flavors/lens/lib/optics";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The slide box: each trial a 35mm slide in its mount, held up to the
 * light; the label written on the mount. A trial runs on its own page;
 * this box shows its still only.
 */
export default function LabPage() {
  return (
    <Page>
      <header className="mx-auto grid max-w-[100rem] gap-x-16 gap-y-5 px-gutter pt-[clamp(2.5rem,1rem+5vw,6rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-end">
        <div>
          <p className="micro">
            <span className="text-ink">Plate 03</span> · The slide box ·{" "}
            {labExperiments.length}{" "}
            {labExperiments.length === 1 ? "trial" : "trials"}
          </p>
          <h1 className="mt-5 -ml-[0.05em] text-title">{page.title}</h1>
        </div>
        <p className="text-soft lg:pb-3">{page.description}</p>
      </header>
      <ul className="slide-box mx-auto mt-14 max-w-[100rem] px-gutter">
        {labExperiments.map((experiment, i) => {
          const Poster = posters[experiment.slug];
          return (
            <li key={experiment.slug}>
              <Link href={`/lab/${experiment.slug}`} className="lab-slide">
                <span aria-hidden className="lab-slide-mount">
                  <span className="lab-slide-window">
                    <Poster />
                  </span>
                  <span className="lab-slide-edge micro">
                    Trial {pad2(i + 1)} · {experiment.year}
                  </span>
                </span>
                <span className="grid gap-2">
                  <span className="micro">
                    Trial {pad2(i + 1)} · {labStatusLabels[experiment.status]}
                  </span>
                  <span className="lab-slide-title text-h2">
                    {experiment.title}
                  </span>
                  <span className="max-w-[40ch] text-soft">
                    {experiment.description}
                  </span>
                  <span className="micro">{experiment.tags.join(" / ")}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Page>
  );
}
