import type { Metadata } from "next";
import Link from "next/link";
import { CloudChamber } from "@/flavors/nephele/components/chamber/cloud-chamber";
import { posters } from "@/flavors/nephele/components/lab/experiments";
import { Page } from "@/flavors/nephele/components/site/page";
import { pad2 } from "@/flavors/nephele/lib/collection";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { labStatusLabels, projectStatusLabels } from "@/lib/data/labels";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The instrument room: each study is an instrument kept in its case, a
 * still of it behind the glass and its card beside it (what it measures,
 * when it was made, whether it runs). Each runs on its own page.
 */
export default async function LabPage() {
  const works = orderProjectsForCatalog(await getProjects()).map((p) => ({
    slug: p.slug,
    name: p.name,
    year: p.year,
    status: p.status,
    href: `/projects/${p.slug}`,
    state: projectStatusLabels[p.status].toLowerCase(),
  }));
  return (
    <Page>
      <div className="nf-room">
        <header className="nf-room-head">
          <div>
            <p className="label">The instrument room</p>
            <h1 className="mt-5 text-title">{page.title}</h1>
            <p className="mt-5 max-w-[38ch] text-lead text-soft">
              {page.description}
            </p>
            <p className="mt-6 label">
              {pad2(labExperiments.length)} in the cabinet
            </p>
          </div>
          <CloudChamber studies={labExperiments} works={works} />
        </header>
        <ol className="nf-cases">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li
                key={experiment.slug}
                className="nf-case"
                data-track-for={experiment.slug}
              >
                <Link href={`/lab/${experiment.slug}`} className="nf-case-link">
                  <span className="nf-case-glass">
                    <span className="nf-case-still">
                      <Poster />
                    </span>
                  </span>
                  <span className="nf-case-card">
                    <span className="label">
                      Instrument No. {pad2(i + 1)} ·{" "}
                      {labStatusLabels[experiment.status]}
                    </span>
                    <span className="nf-case-title text-h2">
                      {experiment.title}
                    </span>
                    <span className="text-soft">{experiment.description}</span>
                    <span className="nf-case-rows">
                      <span>
                        <span className="label">Measures</span>{" "}
                        {experiment.tags.join(", ")}
                      </span>
                      <span>
                        <span className="label">Made</span>{" "}
                        <span className="figures">{experiment.year}</span>
                      </span>
                    </span>
                    <span className="nf-case-open label">
                      Take it out of its case
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </Page>
  );
}
