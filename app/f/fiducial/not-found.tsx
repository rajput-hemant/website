import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/fiducial/components/site/page";
import { ScanTable } from "@/flavors/fiducial/components/table/scan-table";
import { pages } from "@/flavors/fiducial/content";

export const metadata: Metadata = {
  title: "Not found",
  robots: { index: false },
};

/**
 * A 404 is the scanning table's empty state: a blank frame laid on the
 * table, the beams gone straight through, and no event at these
 * coordinates. The log beside it lists every page there is instead.
 */
export default function NotFound() {
  return (
    <Page>
      <section aria-labelledby="blank-title" className="fd-table">
        <div className="fd-table-inner">
          <div className="fd-table-head is-blank">
            <h1 id="blank-title" className="fd-table-title">
              No event at these coordinates
            </h1>
            <p className="fd-table-lede">
              The beam went straight through and nothing happened at this
              address. The scanner has marked the frame blank. Every page
              that remains is in the log.
            </p>
            <dl className="fd-table-counts">
              <div>
                <dt>Status</dt>
                <dd>404</dd>
              </div>
              <div>
                <dt>Events</dt>
                <dd>0</dd>
              </div>
            </dl>
          </div>
          <div className="fd-table-work">
            <ScanTable
              sources={[]}
              events={[]}
              label="Scanning table: a blank frame"
              idPrefix="blank"
              empty={
                <p aria-hidden className="fd-blank">
                  <span>Blank</span>
                  <span>404</span>
                </p>
              }
            />
            <nav aria-labelledby="pages-heading" className="fd-log">
              <h2 id="pages-heading" className="fd-log-heading">
                <span>Every page</span>
                <span aria-hidden className="figures">
                  {pages.length}
                </span>
              </h2>
              <ul className="fd-log-pages">
                {pages.map((entry, i) => (
                  <li key={entry.href}>
                    <Link href={entry.href} className="fd-log-page">
                      <span aria-hidden className="figures">
                        {String(i).padStart(2, "0")}
                      </span>
                      {entry.label}
                      <span aria-hidden className="label">
                        {entry.part}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </section>
    </Page>
  );
}
