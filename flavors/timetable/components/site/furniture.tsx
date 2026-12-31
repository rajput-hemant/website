import * as React from "react";
import Link from "next/link";
import { SplitHeading } from "@/flavors/timetable/components/motion/split-heading";
import { LazySceneLoader } from "@/flavors/timetable/components/scene/lazy-scene-loader";
import {
  SceneSlot,
  type SceneRoute,
} from "@/flavors/timetable/components/site/scene-slot";
import { Container } from "@/flavors/timetable/components/ui/container";
import {
  MetaList,
  type MetaListItem,
} from "@/flavors/timetable/components/ui/meta-list";
import { platforms } from "@/flavors/timetable/content";
import { indicatorShown } from "@/flavors/timetable/lib/scene/poses";
import { cn } from "@/flavors/timetable/lib/utils";

/**
 * The edition's own page furniture, in place of a generic page header and
 * section heading: a platform's canopy (the platform block on the beam, the
 * indicator hanging under it, then the platform's name) and the enamel
 * fascia sign that heads each section.
 */

/** A platform number in a big enamel block, the way a station numbers its platforms. */
export function PlatformBlock({
  n,
  className,
}: {
  n: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-grid size-12 flex-none place-items-center rounded-[4px] bg-sign pt-1 font-sans text-[1.75rem] leading-none font-extrabold text-on-sign sm:size-14 sm:text-[2rem] dark:shadow-[0_0_0_1px_var(--color-rule)]",
        className
      )}
    >
      {n}
    </span>
  );
}

export type CanopyProps = {
  /** The platform number from `platforms` in content.ts. */
  platform: string;
  kicker?: string | undefined;
  title: string;
  lede?: React.ReactNode;
  meta?: MetaListItem[] | undefined;
  /** The indicator's route state; `null` leaves the canopy without it. */
  scene: SceneRoute | null;
  /** What the indicator reads at rest on this page, `"TOP|BOTTOM|TAG"`. */
  board?: string | undefined;
  /** Replaces the default indicator, for a page whose board depends on client state. */
  sceneSlot?: React.ReactNode;
  /** Let the indicator follow the reader into the page's `SceneDockTarget`. */
  dock?: boolean | undefined;
  /** `false` draws the indicator without the live scene (see SceneSlot). */
  live?: boolean | undefined;
  className?: string;
  children?: React.ReactNode;
};

/**
 * A platform's canopy: the platform block on the canopy beam with the
 * kicker, the indicator hanging from the beam (in the right-hand column at
 * `lg`, below the name and lede on a phone), then the platform's name, its
 * lede and the facts in one timetable row.
 */
export function Canopy({
  platform,
  kicker,
  title,
  lede,
  meta,
  scene,
  board,
  sceneSlot,
  dock,
  live,
  className,
  children,
}: CanopyProps) {
  // A platform that leads with its own object keeps no indicator: its
  // canopy only hosts the session canvas (bare) for the page's views.
  const hangs =
    scene !== null && (sceneSlot !== undefined || indicatorShown(scene));
  const host = scene !== null && !hangs && live !== false ? scene : null;
  return (
    <header
      data-canopy
      className={cn(
        "relative pt-[clamp(1.25rem,0.5rem+2vw,2.5rem)]",
        className
      )}
    >
      {host ? (
        <div
          aria-hidden
          data-scene-slot
          data-scene-route={host}
          data-print="hide"
          className="pointer-events-none absolute inset-0 select-none"
        >
          <LazySceneLoader route={host} bare />
        </div>
      ) : null}
      <Container>
        <div className="flex items-center gap-4">
          <PlatformBlock n={platform} />
          <p className="grid gap-1 font-mono text-mono-sm leading-none font-bold tracking-[0.08em] uppercase">
            <span>Platform {platform}</span>
            {kicker ? (
              <span className="font-semibold text-ink-soft">{kicker}</span>
            ) : null}
          </p>
          <span aria-hidden className="h-[3px] min-w-6 flex-1 bg-rule-strong" />
          <PlatformArrows platform={platform} />
        </div>
        <div
          className={cn(
            hangs &&
              "max-sm:flex max-sm:flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start lg:gap-x-10"
          )}
        >
          {scene && hangs ? (
            // On a phone the beam has no room to hang a board legibly: it
            // hangs below the name and lede at full width, above the facts.
            <div className="mt-2 max-w-[38rem] max-sm:order-1 max-sm:mt-7 max-sm:max-w-none lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:mt-4 lg:max-w-none">
              {sceneSlot ?? (
                <SceneSlot
                  route={scene}
                  board={board}
                  dock={dock}
                  live={live}
                  size="mini"
                />
              )}
            </div>
          ) : null}
          <SplitHeading
            as="h1"
            className={cn(
              "-ml-[0.04em] max-w-[18ch] text-display font-extrabold tracking-[-0.035em] break-words",
              hangs
                ? "mt-5 max-sm:mt-6 lg:col-start-1 lg:row-start-1 lg:mt-5"
                : "mt-6"
            )}
          >
            {title}
          </SplitHeading>
          {lede ? (
            <div className="mt-4 max-w-[46ch] text-statement font-medium tracking-[-0.012em] text-ink lg:col-start-1">
              {lede}
            </div>
          ) : null}
          {meta?.length ? (
            <MetaList
              items={meta}
              className="mt-6 border-t border-rule pt-4 max-sm:order-2 sm:gap-x-14 lg:col-start-1"
            />
          ) : null}
        </div>
        {children}
      </Container>
    </header>
  );
}

/**
 * The arrow pictograms at the canopy beam's end: the platform below and the
 * platform above this one, the way a station signs its neighbours.
 */
function PlatformArrows({ platform }: { platform: string }) {
  const i = platforms.findIndex((entry) => entry.platform === platform);
  if (i < 0) return null;
  const previous = platforms[i - 1];
  const next = platforms[i + 1];
  const arrow =
    "grid size-11 place-items-center rounded-[4px] border-[2.5px] border-rule-strong text-lg font-extrabold transition-colors fine:hover:border-signal fine:hover:bg-signal fine:hover:text-signal-ink";
  return (
    <nav
      aria-label="Neighbouring platforms"
      data-print="hide"
      className="flex gap-2"
    >
      {previous ? (
        <Link
          href={previous.href}
          data-transition="back"
          aria-label={`Previous: platform ${previous.platform}, ${previous.label}`}
          title={`Platform ${previous.platform}: ${previous.label}`}
          className={arrow}
        >
          <span aria-hidden>←</span>
        </Link>
      ) : null}
      {next ? (
        <Link
          href={next.href}
          data-transition="forward"
          aria-label={`Next: platform ${next.platform}, ${next.label}`}
          title={`Platform ${next.platform}: ${next.label}`}
          className={arrow}
        >
          <span aria-hidden>→</span>
        </Link>
      ) : null}
    </nav>
  );
}

export type FasciaProps = {
  /** A platform number in the fascia's yellow end panel, if the section has one. */
  platform?: string | undefined;
  kicker?: string | undefined;
  title: React.ReactNode;
  /** A count or note on the sign's right; links go after the fascia, not on it. */
  aside?: React.ReactNode;
  as?: "h2" | "h3";
  id?: string | undefined;
  className?: string;
};

/**
 * A section's fascia: an enamel sign in the sign band's colours, with an
 * arrow pictogram (or the platform number) in a yellow end panel, the
 * heading, a mono kicker above it and a note on the right.
 */
export function Fascia({
  platform,
  kicker,
  title,
  aside,
  as: Heading = "h2",
  id,
  className,
}: FasciaProps) {
  // A plain note is printed on the sign; anything richer (a link, a small
  // 3D object) stands beside it on the page's own ground.
  const onSign = typeof aside === "string" || typeof aside === "number";
  const sign = (
    <div
      data-fascia
      className="flex min-w-0 flex-1 items-stretch overflow-hidden rounded-[5px] bg-sign text-on-sign dark:shadow-[0_0_0_1px_var(--color-rule)]"
    >
      <span
        aria-hidden
        className="grid w-11 flex-none place-items-center bg-signal pt-0.5 font-mono text-base font-bold text-signal-ink sm:w-13 sm:text-lg"
      >
        {platform ?? "→"}
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap items-end justify-between gap-x-6 gap-y-1 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          {kicker ? (
            <p className="font-mono text-mono-xs leading-none font-semibold tracking-[0.1em] text-on-sign-soft uppercase">
              {kicker}
            </p>
          ) : null}
          <Heading
            id={id}
            className={cn(
              "scroll-mt-[calc(var(--header-height)+1rem)] font-extrabold tracking-[-0.02em]",
              Heading === "h2" ? "text-h3" : "text-lead",
              kicker && "mt-2"
            )}
          >
            {title}
          </Heading>
        </div>
        {aside && onSign ? (
          <div className="pb-0.5 font-mono text-mono-sm text-on-sign-soft">
            {aside}
          </div>
        ) : null}
      </div>
    </div>
  );
  if (!aside || onSign) return <div className={className}>{sign}</div>;
  return (
    // On wide screens, two sign lengths only: full width, or short of a
    // fixed column for what stands beside it, so signs end on two lines.
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_18rem]",
        className
      )}
    >
      {sign}
      <div className="flex min-w-0 flex-none lg:justify-end">{aside}</div>
    </div>
  );
}

export type PlatformSectionProps = {
  id?: string;
  platform?: string;
  kicker?: string;
  title?: React.ReactNode;
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
};

/** A page section headed by its fascia. */
export function PlatformSection({
  id,
  platform,
  kicker,
  title,
  aside,
  className,
  children,
}: PlatformSectionProps) {
  const headingId = id ? `${id}-heading` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      className={cn(
        "mt-section scroll-mt-[calc(var(--header-height)+1rem)] print:mt-6",
        className
      )}
    >
      <Container>
        {title ? (
          <Fascia
            id={headingId}
            platform={platform}
            kicker={kicker}
            title={title}
            aside={aside}
          />
        ) : null}
        <div className={title ? "mt-10 print:mt-3" : undefined}>{children}</div>
      </Container>
    </section>
  );
}
