import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/broadside/components/site/page";
import { SceneSlot } from "@/flavors/broadside/components/site/scene-slot";
import { pages } from "@/flavors/broadside/content";
import { COVER, coverPlate } from "@/flavors/broadside/lib/plates";
import { cssVars, fitChars } from "@/flavors/broadside/lib/utils";

export const metadata: Metadata = {
  title: "Misprint",
  robots: { index: false },
};

/** The plate this address would have printed: nothing on it but the word. */
const BLANK = [coverPlate("", "Misprint")];

/**
 * A 404 as the type sheet's empty state: the plate came off the press blank,
 * and every sheet that does exist is set below it as a line of type, the
 * same way the projects index sets the work.
 */
export default function NotFound() {
  return (
    <Page>
      <div className="mx-auto max-w-[110rem] px-gutter pt-[clamp(1rem,0.5rem+2vw,2.5rem)]">
        <header className="border-b-[6px] border-double border-ink pb-5">
          <p className="meta text-ink">Misprint · 404</p>
          <h1 className="misregister mt-3 text-[clamp(3rem,1rem+7vw,8.5rem)] leading-[0.86]">
            Nothing is set <em>here</em>
          </h1>
          <p className="mt-4 max-w-[48ch] text-lead text-soft">
            This address came off the press blank. Every sheet that exists is
            set below.
          </p>
        </header>
        <div className="type-sheet">
          <nav aria-label="Every sheet">
            <ol className="type-list">
              {pages.map((entry) => (
                <li
                  key={entry.href}
                  className="type-line"
                  style={cssVars({
                    "--chars": String(fitChars(entry.label, 6)),
                  })}
                >
                  <Link href={entry.href} className="type-link">
                    <span className="type-name">{entry.label}</span>
                  </Link>
                  <span aria-hidden className="type-n">
                    {entry.n}
                  </span>
                </li>
              ))}
            </ol>
          </nav>
          <div className="type-dock" aria-hidden>
            <div className="type-dock-inner">
              <div className="plate-follower">
                <SceneSlot
                  route="notfound"
                  lit={COVER}
                  plates={BLANK}
                  className="size-full"
                />
              </div>
              <p className="mt-4 meta">The blank plate</p>
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
}
