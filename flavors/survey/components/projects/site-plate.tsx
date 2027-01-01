import { SheetGround } from "@/flavors/survey/components/relief/sheet-ground";
import { LazySceneLoader } from "@/flavors/survey/components/scene/lazy-scene-loader";
import { RidgeGlyph } from "@/flavors/survey/components/work/ridge-glyph";
import { POSTER_BOX } from "@/flavors/survey/components/work/ridge-poster";
import {
  labelBox,
  monthLabel,
  screenY,
  type Relief,
  type Site,
} from "@/flavors/survey/lib/relief";
import {
  blockFrame,
  blockPoster,
  RIDGE_VIEW,
  siteSpec,
} from "@/flavors/survey/lib/ridge-block";
import {
  cropStyle,
  cropTo,
  encodeBoard,
  fit,
  poseFor,
  withProps,
  type SheetWindow,
} from "@/flavors/survey/lib/scene/poses";
import { cn, type CssVars } from "@/flavors/survey/lib/utils";

/** The plate is 2:1 from `sm`; a phone shows a 4:3 cut of it round the site. */
export const PLATE_ASPECT = 2;
const PHONE_ASPECT = 4 / 3;
/** Sheet units of the plate's height: the site's row and the ground north of it. */
const PLATE_H = 330;

/** The plate's window: the site a third of the way in, the lowland at its foot and the hills north and east of it. */
export function plateWindow(
  site: Pick<Site, "x" | "p">,
  near: readonly Pick<Site, "p">[] = []
): SheetWindow {
  const w = PLATE_H * PLATE_ASPECT;
  // The foot of the plate clears the southernmost of the site and its neighbours.
  const south = Math.min(
    Math.max(site.p + 62, ...near.map((s) => s.p + 30)),
    site.p + 150
  );
  return fit(
    {
      cx: site.x + w * 0.18,
      cy: screenY(south) - PLATE_H / 2,
      w,
      h: PLATE_H,
    },
    PLATE_ASPECT
  );
}

const pct = (v: number) => `${(v * 100).toFixed(2)}%`;

/** Where a site's name is lettered against its sign, on the side the sheet chose. */
const SIDE: Record<Site["side"], string> = {
  r: "translate-x-3 -translate-y-1/2",
  l: "-translate-x-[calc(100%+0.75rem)] -translate-y-1/2",
  a: "-translate-x-1/2 -translate-y-[calc(100%+0.75rem)]",
  b: "-translate-x-1/2 translate-y-2",
};

/** The drawing at the plate's full width inside the phone's cut, offset to it. */
const cropped = "max-sm:right-auto max-sm:left-(--crop-l) max-sm:w-(--crop-w)";

/**
 * A site report's plate, in two panels. The map: the site, the sites either
 * side and the ground north and east of it, framed with a neat line, a
 * north arrow and a scale bar, every site and summit in it lettered over
 * the relief (the flat sheet is the poster; the session's relief flies in
 * over it with the sight lines to the neighbours). The block: the ground
 * from the site east to the coast cut out and stood up, a live model the
 * reader turns, with the site's own sign on it. All of it is read off the
 * sheet: roles as hills, months as heights.
 */
export function SitePlate({
  relief,
  site,
  className,
}: {
  relief: Relief;
  site: Site;
  className?: string;
}) {
  const sheet = withProps(relief, "project", site.slug);
  const pose = poseFor(relief, "project", site.slug);
  const i = relief.sites.indexOf(site);
  const either = [relief.sites[i - 1], relief.sites[i + 1]].filter(
    (s): s is Site => s !== undefined
  );
  const win = plateWindow(site, either);
  // A phone's cut puts the site a quarter of the way in, the hills east of it in view.
  const narrow = cropTo(
    win,
    PHONE_ASPECT,
    site.x + win.h * PHONE_ASPECT * 0.25
  );
  const crop = cropStyle(win, narrow);
  const vars: CssVars = { "--crop-w": crop.width, "--crop-l": crop.left };
  const { cx, cy, w, h } = win;
  const box = `${cx - w / 2} ${cy - h / 2} ${w} ${h}`;
  const left = cx - w / 2;
  const top = cy - h / 2;
  const inside = (x: number, y: number) =>
    x > left + 12 && x < left + w - 12 && y > top + 16 && y < top + h - 12;
  const near = either.filter((s) => inside(s.x, screenY(s.p)));
  // A summit is lettered only when its whole name fits on the plate.
  const summits = relief.summits.filter((s) => {
    const b = labelBox(s);
    return inside(b.x0, b.y0) && inside(b.x1, b.y1);
  });
  const bar = (span: number) => pct(relief.yearW / 4 / span);

  const block = siteSpec(relief, site);
  const poster = blockPoster(block, {
    ...RIDGE_VIEW,
    ...blockFrame(block, POSTER_BOX.w / POSTER_BOX.h),
    ...POSTER_BOX,
  });
  const east = relief.summits.filter(
    (s) => s.x >= block.x0 && s.x <= block.x1
  ).length;

  return (
    <div
      className={cn(
        "grid gap-x-8 gap-y-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]",
        className
      )}
    >
      <figure className="m-0">
        <div
          data-scene-slot
          data-scene-route="project"
          data-scene-board={encodeBoard(
            sheet,
            { ...pose, window: win },
            narrow
          )}
          style={vars}
          className="relative aspect-[4/3] w-full overflow-hidden border-[1.5px] border-rule-strong bg-ground sm:aspect-[2/1]"
        >
          <div
            data-scene-poster
            aria-hidden
            className={cn(
              "absolute inset-0 transition-opacity duration-300",
              cropped
            )}
          >
            <svg
              viewBox={box}
              preserveAspectRatio="xMidYMid slice"
              className="size-full"
            >
              <SheetGround relief={sheet} id={`plate-${site.slug}`} />
            </svg>
          </div>
          <LazySceneLoader route="project" window={win} focus={pose.focus} />
          <div
            aria-hidden
            className={cn("pointer-events-none absolute inset-0", cropped)}
          >
            {summits.map((s) => (
              <span key={s.id}>
                <span
                  className={cn(
                    "absolute size-1 -translate-1/2 rounded-full",
                    s.current ? "bg-revision" : "bg-ink"
                  )}
                  style={{
                    left: pct((s.x - left) / w),
                    top: pct((screenY(s.p, s.h) - top) / h),
                  }}
                />
                <span
                  className={cn(
                    "halo absolute -translate-x-1/2 -translate-y-[85%] font-display text-[0.625rem] tracking-[0.18em] whitespace-nowrap uppercase sm:text-[0.6875rem]",
                    s.current ? "text-revision" : "text-ink"
                  )}
                  style={{
                    left: pct((s.x + s.label.dx - left) / w),
                    top: pct((screenY(s.p, s.h) + s.label.dy - top) / h),
                  }}
                >
                  {s.company}{" "}
                  <span className="font-sans font-semibold tracking-normal tabular-nums">
                    {s.h}
                  </span>
                </span>
              </span>
            ))}
            {[site, ...near].map((s) => {
              const here = s === site;
              return (
                <span
                  key={s.slug}
                  className={cn(
                    "halo absolute font-serif whitespace-nowrap italic",
                    SIDE[s.side],
                    here
                      ? "text-base text-water sm:text-xl"
                      : "text-xs text-ink sm:text-base"
                  )}
                  style={{
                    left: pct((s.x - left) / w),
                    top: pct((screenY(s.p) - top) / h),
                  }}
                >
                  {s.name}
                </span>
              );
            })}
          </div>
          {/* The scale bar and north arrow sit on the slot, at type size on any screen. */}
          <div
            aria-hidden
            className="pointer-events-none absolute bottom-2.5 left-3 grid w-full justify-items-start gap-1"
          >
            <span
              className="flex h-1 border border-ink max-sm:hidden"
              style={{ width: bar(w) }}
            >
              <span className="w-1/2 bg-ink" />
            </span>
            <span
              className="flex h-1 border border-ink sm:hidden"
              style={{ width: bar(narrow.w) }}
            >
              <span className="w-1/2 bg-ink" />
            </span>
            <span className="halo caps text-[0.625rem] text-ink">3 months</span>
          </div>
          <svg
            aria-hidden
            viewBox="-8 -36 16 40"
            className="pointer-events-none absolute right-3 bottom-3 h-9 w-4 stroke-ink"
          >
            <path d="M0 0V-26" strokeWidth="1" />
            <path d="M0 -26L-4 -15H0Z" className="fill-ink" />
            <text
              y="-29"
              textAnchor="middle"
              stroke="none"
              className="fill-ink font-sans text-[11px] font-semibold"
            >
              N
            </text>
          </svg>
        </div>
        <figcaption className="caps mt-2 flex flex-wrap justify-between gap-x-6 gap-y-1 text-ink-faint">
          <span>Plate · {site.name}, its neighbours and the ground north</span>
          <span className="text-water tabular-nums">Grid {site.ref}</span>
        </figcaption>
      </figure>

      {/* On paper the block prints as its drawn poster, half the page wide. */}
      <figure className="m-0 break-inside-avoid print:w-1/2">
        <div className="border-[1.5px] border-rule-strong bg-sheet px-4 pt-3 pb-2">
          <RidgeGlyph spec={block} poster={poster} className="w-full" />
        </div>
        <figcaption className="mt-2 grid gap-1">
          <span className="caps text-ink-faint">
            Block · {site.year} east to the coast, {monthLabel(relief.today)}
          </span>
          <span className="font-serif text-sm text-ink-soft italic">
            {east
              ? `The ground ${site.name} stands on, cut out east to the coast: ${east} role${east === 1 ? "" : "s"} as hills, each as high as its months.`
              : `The ground ${site.name} stands on, cut out east to the coast: level own-work lowland.`}
            <span className="print:hidden"> Drag to turn it.</span>
          </span>
        </figcaption>
      </figure>
    </div>
  );
}
