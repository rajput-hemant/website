import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/calibre/components/lab/experiments";
import { Page } from "@/flavors/calibre/components/site/page";
import { PageHead } from "@/flavors/calibre/components/site/page-head";
import { Container } from "@/flavors/calibre/components/ui/container";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The regulation bench: each experiment runs on its own page; the index shows static posters only. */
export default function LabPage() {
  return (
    <Page>
      <Container className="pt-10 md:pt-16">
        <PageHead
          hour="VI"
          kicker="Regulation bench"
          title={page.title}
          lede={page.description}
          meta={[
            { label: "On the bench", value: String(labExperiments.length) },
          ]}
        />
      </Container>
      <Container className="mt-12">
        <ol className="grid">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li key={experiment.slug} className="border-b border-line">
                <Link
                  href={`/lab/${experiment.slug}`}
                  className="group grid items-center gap-x-10 gap-y-5 py-8 md:grid-cols-[4.5rem_minmax(0,20rem)_minmax(0,1fr)_auto]"
                >
                  <span
                    aria-hidden
                    className="hidden numeral-italic text-[2.75rem] leading-none text-soft md:block"
                  >
                    {pad2(i + 1)}
                  </span>
                  <div className="rounded-[1.25rem] bg-bezel p-2 shadow-[inset_0_0_0_1px_var(--color-line-strong)]">
                    <div className="aspect-video overflow-hidden rounded-[0.875rem] ring-steel transition-shadow duration-(--duration-ui) fine:group-hover:ring-2">
                      <Poster />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="spec">
                      Trial {pad2(i + 1)} · {experiment.year}
                    </p>
                    <h2 className="mt-2 font-display text-[clamp(1.75rem,1.3rem+1.4vw,2.5rem)] leading-[1.05] underline decoration-transparent underline-offset-[0.18em] transition-[text-decoration-color] duration-(--duration-ui) fine:group-hover:decoration-steel">
                      {experiment.title}
                    </h2>
                    <p className="mt-2 max-w-[52ch] text-soft">
                      {experiment.description}
                    </p>
                  </div>
                  <span className="spec md:text-right">
                    {labStatusLabels[experiment.status]}{" "}
                    <span aria-hidden>→</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </Container>
    </Page>
  );
}
