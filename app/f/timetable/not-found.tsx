import type { Metadata } from "next";
import Link from "next/link";
import { Canopy } from "@/flavors/timetable/components/site/furniture";
import { Page } from "@/flavors/timetable/components/site/page";
import { SceneView } from "@/flavors/timetable/components/site/scene-view";
import { BufferPoster } from "@/flavors/timetable/components/site/view-posters";
import { Container } from "@/flavors/timetable/components/ui";
import { platforms } from "@/flavors/timetable/content";
import { notInService } from "@/flavors/timetable/lib/not-in-service";

export const metadata: Metadata = notInService;

/**
 * A 404 as the network's empty state: the indicator says "not in service",
 * the line runs past every platform that exists (each a station you can
 * take), and "you are here" sits on a disused spur that ends at the buffer
 * stop.
 */
export default function NotFound() {
  return (
    <Page>
      <Canopy
        platform="–"
        kicker="Not in service"
        title="This service does not run"
        lede="There is no page at this address. Every platform that exists is on the line below."
        scene="notfound"
      />
      <Container className="mt-14">
        <nav aria-label="Platforms">
          <ol className="relative grid grid-cols-2 gap-x-4 sm:grid-cols-4 lg:grid-cols-8">
            <span
              aria-hidden
              className="absolute top-[0.9375rem] right-[6.25%] left-[6.25%] h-2 rounded-full bg-ink max-lg:hidden"
            />
            {platforms.map((item) => (
              <li key={item.href} className="relative">
                <Link
                  href={item.href}
                  data-scene-item={`platform:${item.href}`}
                  data-scene-label={item.board.join("|")}
                  className="group grid min-h-24 justify-items-center gap-2 rounded-md pt-1 text-center fine:hover:bg-surface"
                >
                  <span
                    aria-hidden
                    className="grid size-7 place-items-center rounded-full border-[4px] border-ink bg-surface pt-px font-mono text-xs font-bold group-focus-visible:bg-signal fine:group-hover:bg-signal"
                  >
                    {item.platform}
                  </span>
                  <span className="font-bold">{item.label}</span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>
        <div className="mt-6 grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          <p className="flex items-center gap-3 font-mono text-mono-sm font-bold tracking-[0.08em] uppercase">
            <span
              aria-hidden
              className="h-0 min-w-10 flex-1 border-t-4 border-dashed border-ink-faint"
            />
            You are here: on a disused spur
          </p>
          <SceneView
            id="buffer"
            poster={<BufferPoster />}
            className="aspect-[32/9] w-full cursor-grab touch-pan-y active:cursor-grabbing"
          />
        </div>
      </Container>
    </Page>
  );
}
