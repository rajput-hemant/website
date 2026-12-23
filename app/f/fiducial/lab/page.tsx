import type { Metadata } from "next";
import Link from "next/link";
import { ContactLoupe } from "@/flavors/fiducial/components/lab/contact-loupe";
import { posters } from "@/flavors/fiducial/components/lab/experiments";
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
  const blanks = Math.max(0, 3 - (labExperiments.length % 3 || 3));
  const sheet = (copy: boolean) => (
    <ul className="fd-contact-sheet">
      {labExperiments.map((experiment, i) => {
        const Poster = posters[experiment.slug];
        return (
          <li
            key={experiment.slug}
            data-contact-frame=""
            className="fd-contact-frame"
          >
            <p aria-hidden className="fd-contact-edge">
              <span>{pad2(i + 1)}A</span>
              <span>{experiment.year}</span>
            </p>
            <div className="fd-contact-print">
              <Poster />
            </div>
            <div className="fd-contact-caption">
              <h2 className="fd-contact-title">
                {copy ? (
                  <span className="fd-contact-link">{experiment.title}</span>
                ) : (
                  <Link
                    href={`/lab/${experiment.slug}`}
                    className="fd-contact-link"
                  >
                    {experiment.title}
                  </Link>
                )}
              </h2>
              <p className="fd-contact-meta">
                Exposure {pad2(i + 1)} · {labStatusLabels[experiment.status]}
              </p>
              <p className="fd-contact-note">{experiment.description}</p>
            </div>
          </li>
        );
      })}
      {Array.from({ length: blanks }, (_, k) => (
        <li
          key={`blank-${k}`}
          aria-hidden
          className="fd-contact-frame is-blank"
        >
          <p className="fd-contact-edge">
            <span>{pad2(labExperiments.length + k + 1)}A</span>
            <span>Unexposed</span>
          </p>
          <div className="fd-contact-print" />
        </li>
      ))}
    </ul>
  );
  return (
    <Page>
      <section aria-labelledby="lab-title" className="fd-contact-table">
        <div className="fd-contact-head">
          <h1 id="lab-title" className="fd-contact-heading">
            {page.title}
          </h1>
          <p className="fd-contact-lede">{page.description}</p>
          <p aria-hidden className="fd-contact-count">
            Test exposures {pad2(labExperiments.length)} · loupe on the sheet
          </p>
        </div>
        <div className="fd-contact">
          <ContactLoupe copy={sheet(true)}>{sheet(false)}</ContactLoupe>
        </div>
      </section>
    </Page>
  );
}
