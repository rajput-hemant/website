import type { Metadata } from "next";
import Link from "next/link";
import { PlateDrawing } from "@/flavors/raking/components/garden/plate-drawing";
import { Page } from "@/flavors/raking/components/site/page";
import { pages } from "@/flavors/raking/content";
import { emptyBayDrawing } from "@/flavors/raking/lib/garden/bay";

export const metadata: Metadata = {
  title: "Not found",
  robots: { index: false },
};

const empty = emptyBayDrawing();

/**
 * A 404 as the veranda's empty bay: the screen is drawn back on raked
 * gravel with nothing standing in it, the rings still going round where a
 * stone was lifted out; the screens either side stay shut. Static, so it
 * needs no scene and prints.
 */
export default function NotFound() {
  return (
    <Page>
      <div className="rl-lost">
        <div className="rl-lost-text">
          <p className="label">Not found · 404</p>
          <h1 className="mt-6 max-w-[14ch] text-title">
            Only the rings are left here
          </h1>
          <p className="mt-7 max-w-[38ch] text-lead text-soft">
            Whatever stood at this address has been lifted out of the garden,
            though the rake still goes round where it lay. Every page that
            remains is on the path below.
          </p>
        </div>
        <div aria-hidden className="rl-lost-bays">
          <span className="rl-lost-bay rl-lost-shut" />
          <span className="rl-lost-bay">
            <PlateDrawing
              drawing={empty}
              id="missing-bay"
              className="size-full"
            />
            <span className="rl-lost-screen" />
          </span>
          <span className="rl-lost-bay rl-lost-shut" />
        </div>
      </div>
      <nav aria-label="Pages that remain" className="mt-14 px-gutter">
        <ul className="grid border-t border-line-strong sm:grid-cols-2 sm:gap-x-12 lg:grid-cols-4">
          {pages.map((entry) => (
            <li key={entry.href}>
              <Link
                href={entry.href}
                className="flex min-h-14 items-center justify-between gap-3 border-b border-line text-lead transition-colors duration-(--duration-ui) fine:hover:text-accent"
              >
                {entry.label}
                <span aria-hidden className="label">
                  {entry.part}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </Page>
  );
}
