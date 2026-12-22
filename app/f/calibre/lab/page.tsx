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
      <Container className="mt-10 md:mt-14">
        <ol className="grid gap-16">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            const href = `/lab/${experiment.slug}`;
            // A watch is regulated in positions; a trial is run in these.
            const positions = [
              { mark: "I", name: "Pointer", reading: experiment.hint },
              {
                mark: "II",
                name: "Out of view",
                reading: "Paused: it draws nothing while off screen.",
              },
              {
                mark: "III",
                name: "Reduced motion",
                reading: "A still poster, never a running scene.",
              },
            ];
            return (
              <li
                key={experiment.slug}
                className="grid items-center gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]"
              >
                <Link
                  href={href}
                  aria-hidden
                  tabIndex={-1}
                  className="group block rounded-[1.75rem] bg-bezel p-2.5 shadow-[inset_0_0_0_1px_var(--color-line-strong),0_24px_44px_-30px_rgb(0_0_0/0.6)]"
                >
                  <span className="block aspect-video overflow-hidden rounded-[1.25rem] ring-steel transition-shadow duration-(--duration-ui) fine:group-hover:ring-2">
                    <Poster />
                  </span>
                </Link>
                <div className="min-w-0">
                  <p className="spec">
                    Trial {pad2(i + 1)} · {experiment.year} ·{" "}
                    <span className="text-ink">
                      {labStatusLabels[experiment.status]}
                    </span>
                  </p>
                  <h2 className="mt-2 font-display text-[clamp(2.25rem,1.6rem+2vw,3.5rem)] leading-[1]">
                    <Link
                      href={href}
                      className="underline decoration-transparent underline-offset-[0.16em] transition-[text-decoration-color] duration-(--duration-ui) fine:hover:decoration-steel"
                    >
                      {experiment.title}
                    </Link>
                  </h2>
                  <p className="mt-3 max-w-[48ch] text-lead text-soft">
                    {experiment.description}
                  </p>
                  <table className="mt-6 w-full border-t border-line-strong text-sm">
                    <caption className="sr-only">
                      How {experiment.title} runs, by position
                    </caption>
                    <tbody>
                      {positions.map((position) => (
                        <tr
                          key={position.mark}
                          className="border-b border-line align-baseline"
                        >
                          <th
                            scope="row"
                            className="w-[11.5rem] py-2.5 pr-3 text-left font-normal whitespace-nowrap"
                          >
                            <span className="mr-2 inline-block w-6 numeral-italic text-soft">
                              {position.mark}
                            </span>
                            <span className="spec text-ink">
                              {position.name}
                            </span>
                          </th>
                          <td className="py-2.5 text-soft">
                            {position.reading}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="mt-4 spec">
                    Complications · {experiment.tags.join(" · ")}
                  </p>
                  <p className="mt-5">
                    <Link
                      href={href}
                      className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-steel px-5 spec text-spec-lg text-ground transition-[background-color] duration-(--duration-ui) fine:hover:bg-ink"
                    >
                      Put it on the bench <span aria-hidden>→</span>
                      <span className="sr-only">: {experiment.title}</span>
                    </Link>
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </Container>
    </Page>
  );
}
