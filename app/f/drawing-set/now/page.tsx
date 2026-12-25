import type { Metadata } from "next";
import { Log } from "@/flavors/drawing-set/components/now/log";
import { NowSheet } from "@/flavors/drawing-set/components/now/now-sheet";
import { SheetHead } from "@/flavors/drawing-set/components/sheet/sheet-head";
import { Page } from "@/flavors/drawing-set/components/site";
import { Container, SheetHeading } from "@/flavors/drawing-set/components/ui";
import { pageLede, sheetFor } from "@/flavors/drawing-set/content";

import { sitePage } from "@/content/site";
import { getChangelog, getNow } from "@/lib/data";
import { groupByYear } from "@/lib/data/group-by-year";
import { formatRevision } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/now");
const sheet = sheetFor(page.path)?.sheet ?? "05";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

export default async function NowPage() {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  const withRev = changelog.map((entry, index) => ({
    ...entry,
    rev: changelog.length - index,
  }));
  const years = groupByYear(withRev);

  const rev = formatRevision(now.updatedAt);
  const latest = withRev.slice(0, 4);
  const label =
    "font-mono text-mono-xs tracking-[0.08em] text-ink-faint uppercase";

  return (
    <Page>
      <Container className="pb-section">
        <SheetHead
          kind="Revision sheet"
          sheet={sheet}
          title={page.title}
          note={pageLede(page.path, page.description)}
          facts={[
            { label: "Current rev", value: rev },
            { label: "Revisions", value: String(changelog.length) },
          ]}
        />

        {/* The current revision clouded on the sheet, the revision block down its right edge. */}
        <div className="mt-14 grid border border-line-strong md:mt-20 lg:grid-cols-12">
          <section
            aria-labelledby="current-heading"
            className="p-5 sm:p-8 lg:col-span-8 lg:p-10"
          >
            <h2
              id="current-heading"
              className="flex items-baseline gap-3 border-b border-line pb-3 font-mono text-mono-xs tracking-[0.08em] text-ink-soft uppercase"
            >
              <span className="text-accent">Rev {rev}</span> Current revision
            </h2>
            <div className="mt-10">
              <NowSheet items={now.items} rev={rev} />
            </div>
          </section>
          <aside
            aria-labelledby="rev-block"
            className="border-t border-line-strong lg:col-span-4 lg:border-t-0 lg:border-l"
          >
            <h2
              id="rev-block"
              className="border-b border-line-strong px-5 py-3 font-mono text-mono-xs tracking-[0.08em] text-ink-soft uppercase sm:px-8"
            >
              Revision block
            </h2>
            <ol>
              {latest.map((entry) => (
                <li
                  key={entry.id}
                  className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-3 border-b border-line px-5 py-3 sm:px-8"
                >
                  <span className="font-display text-[1.375rem] leading-none text-accent [font-stretch:72%] tabular-nums">
                    {entry.rev}
                  </span>
                  <span>
                    <span className={label}>{formatRevision(entry.date)}</span>
                    <span className="mt-1 line-clamp-2 block min-h-[2lh] text-sm text-ink">
                      {entry.text}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="px-5 py-4 sm:px-8">
              <a
                href="#log"
                className="inline-flex min-h-11 items-center font-mono text-mono-xs tracking-[0.08em] whitespace-nowrap text-ink-soft uppercase fine:hover:text-accent"
              >
                Full revision history ↓
              </a>
            </p>
          </aside>
        </div>

        <section id="log" aria-labelledby="log-heading" className="mt-section">
          <SheetHeading n="02" title="Revision history" id="log-heading" />
          <p className="mt-4 max-w-[60ch] text-ink-soft">
            A running record of what changed: work, projects, this site, and the
            odd bit of life.
          </p>
          <div className="mt-6">
            <Log years={years} />
          </div>
        </section>
      </Container>
    </Page>
  );
}
