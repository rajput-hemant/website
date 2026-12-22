import type { Metadata } from "next";
import Link from "next/link";
import { posters } from "@/flavors/fiducial/components/lab/experiments";
import { FrameTitle } from "@/flavors/fiducial/components/site/frame-title";
import { Page } from "@/flavors/fiducial/components/site/page";
import { pad2 } from "@/flavors/fiducial/lib/collection";

import { labExperiments } from "@/content/lab";
import { sitePage } from "@/content/site";
import { labStatusLabels } from "@/lib/data/labels";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/lab");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * Test exposures: the studies printed as a contact sheet, each a frame of
 * the strip with its number on the film's edge. The index shows static
 * posters only; each study runs on its own page.
 */
export default function LabPage() {
  return (
    <Page>
      <FrameTitle
        path="/lab"
        title={page.title}
        lede={<p>{page.description}</p>}
        aside={
          <dl className="fd-window-figures">
            <div>
              <dt>Test exposures</dt>
              <dd>{pad2(labExperiments.length)}</dd>
            </div>
          </dl>
        }
      />
      <div className="fd-contact">
        <ul className="fd-contact-sheet">
          {labExperiments.map((experiment, i) => {
            const Poster = posters[experiment.slug];
            return (
              <li key={experiment.slug} className="fd-contact-frame">
                <p aria-hidden className="fd-contact-edge">
                  <span>{pad2(i + 1)}A</span>
                  <span>{experiment.year}</span>
                </p>
                <div className="fd-contact-print">
                  <Poster />
                </div>
                <div className="fd-contact-caption">
                  <h2 className="fd-contact-title">
                    <Link
                      href={`/lab/${experiment.slug}`}
                      className="fd-contact-link"
                    >
                      {experiment.title}
                    </Link>
                  </h2>
                  <p className="fd-contact-meta">
                    Exposure {pad2(i + 1)} ·{" "}
                    {labStatusLabels[experiment.status]}
                  </p>
                  <p className="fd-contact-note">
                    {experiment.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Page>
  );
}
