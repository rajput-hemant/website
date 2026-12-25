import * as React from "react";
import { HourNote } from "@/flavors/nephele/components/site/hour-note";
import { monthName } from "@/flavors/nephele/lib/barograph";
import {
  burningAt,
  cardOf,
  fullestBurns,
  GROOVE_NAMES,
  GROOVES,
  NARROW,
  readingOf,
  rowNames,
  spanOf,
  WIDE,
  xAt,
  type Burn,
  type Card,
  type Geometry,
  type Groove,
} from "@/flavors/nephele/lib/sunshine";

import { formatMonthYear } from "@/lib/format";
import type { ResumeData } from "@/lib/resume/load";

/** A row of a groove, in card units. */
const ROW = 28;
/** The card's top edge, and where its grooves begin under the years. */
const CARD_TOP = 118;
const GROOVE_TOP = 166;
const GROOVE_GAP = 10;

type Entry = { burn: Burn; title: string; detail: string; mark: string };

/** The line each burn reads as, from the resume entry it burns for. */
function entriesOf(
  burns: readonly Burn[],
  {
    experience,
    education,
    projects,
  }: Pick<ResumeData, "experience" | "education" | "projects">
): Entry[] {
  return burns.flatMap((burn): Entry[] => {
    if (burn.groove === "work") {
      const role = experience.find((r) => r.id === burn.id);
      if (!role) return [];
      return [
        {
          burn,
          title: `${role.title}, ${role.company}`,
          detail: `${formatMonthYear(role.startDate)} to ${role.endDate ? formatMonthYear(role.endDate) : "now"}`,
          mark: role.company,
        },
      ];
    }
    if (burn.groove === "study") {
      const entry = education.find((e) => e.id === burn.id);
      if (!entry) return [];
      return [
        {
          burn,
          title: `${entry.degree}, ${entry.institution}`,
          detail: entry.startYear
            ? `${entry.startYear} to ${entry.endYear}`
            : String(entry.endYear),
          mark: entry.degree.split(",")[0] ?? entry.degree,
        },
      ];
    }
    const project = projects.find((p) => p.id === burn.id);
    if (!project) return [];
    return [
      {
        burn,
        title: project.name,
        detail: `A plate of ${project.year ?? ""}`,
        mark: project.name,
      },
    ];
  });
}

/** The card, its burns and the glass, drawn to one geometry. */
function CardFigure({
  geo,
  variant,
  card,
  entries,
  on,
}: {
  geo: Geometry;
  variant: "wide" | "narrow";
  card: Card;
  entries: readonly Entry[];
  on: ReadonlySet<Burn>;
}) {
  const top: Record<Groove, number> = { work: 0, study: 0, plates: 0 };
  let y = GROOVE_TOP;
  for (const g of GROOVES) {
    top[g] = y;
    y += card.rows[g] * ROW + GROOVE_GAP;
  }
  const bottom = y + 4;
  const height = bottom + 16;
  const rowY = (b: Burn) => top[b.groove] + b.row * ROW + ROW / 2;
  const x = (m: number) => xAt(m, card, geo);
  const focus = x(card.now).toFixed(1);
  const left = geo.x0 - (variant === "wide" ? 74 : 100);
  const right = geo.x1 + 18;
  const id = (name: string) => `nf-sun-${name}-${variant}`;
  // On the narrow card every other year is named, so the figures never touch.
  const named = (year: number) =>
    variant === "wide" || (year - (card.years[0] ?? 0)) % 2 === 0;

  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox={`0 0 ${geo.w} ${height}`}
      className="nf-sun-svg"
      data-sun-card
      data-variant={variant}
      data-x0={geo.x0}
      data-x1={geo.x1}
      data-w={geo.w}
    >
      <defs>
        <radialGradient id={id("glass")} cx="38%" cy="34%" r="70%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#dfe9ee" stopOpacity="0.55" />
          <stop offset="0.8" stopColor="#8aa3b3" stopOpacity="0.45" />
          <stop offset="1" stopColor="#3f5361" stopOpacity="0.75" />
        </radialGradient>
        <radialGradient id={id("ember")}>
          <stop offset="0" stopColor="#fff6d8" />
          <stop offset="0.35" stopColor="#ffb347" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ff7a1a" stopOpacity="0" />
        </radialGradient>
        <clipPath id={id("burnt")}>
          <rect x="0" y="0" width={focus} height={height} data-sun-clip />
        </clipPath>
      </defs>

      {/* The card in its brass clips. */}
      <rect
        x={left}
        y={CARD_TOP}
        width={right - left}
        height={bottom - CARD_TOP}
        className="nf-sun-paper"
      />
      {[left - 12, right - 6].map((cx) => (
        <rect
          key={cx}
          x={cx}
          y={CARD_TOP - 6}
          width="18"
          height={bottom - CARD_TOP + 12}
          rx="2"
          className="nf-sun-clip"
        />
      ))}

      {/* The years ruled across it, a tick at each quarter. */}
      {card.years.map((year) => {
        const yx = x(year * 12);
        return (
          <g key={year}>
            <path
              d={`M${yx.toFixed(1)} ${CARD_TOP + 10}V${bottom - 4}`}
              className="nf-sun-year"
            />
            {[3, 6, 9]
              .map((m) => year * 12 + m)
              .filter((m) => m <= card.now)
              .map((m) => (
                <path
                  key={m}
                  d={`M${x(m).toFixed(1)} ${GROOVE_TOP - 12}V${bottom - 4}`}
                  className="nf-sun-quarter"
                />
              ))}
            {named(year) ? (
              <text
                x={(yx + 5).toFixed(1)}
                y={CARD_TOP + 28}
                className="nf-sun-num"
              >
                {year}
              </text>
            ) : null}
          </g>
        );
      })}
      <path
        d={`M${geo.x1} ${CARD_TOP + 10}V${bottom - 4}`}
        className="nf-sun-year"
      />

      {/* The grooves, each named in the margin. */}
      {GROOVES.map((g) => (
        <g key={g}>
          <path
            d={`M${left} ${top[g] - GROOVE_GAP / 2}H${right}`}
            className="nf-sun-groove"
          />
          <text x={left + 12} y={top[g] + ROW / 2 + 6} className="nf-sun-name">
            {GROOVE_NAMES[g]}
          </text>
        </g>
      ))}

      {/* What has burned by the glass's month. */}
      <g clipPath={`url(#${id("burnt")})`}>
        {entries.map(({ burn }, i) => {
          const by = rowY(burn);
          const x0 = x(burn.from);
          const x1 = Math.max(x(Math.min(burn.to + 1, card.now)), x0 + 2);
          if (burn.pin) {
            const cx = ((x0 + x1) / 2).toFixed(1);
            return (
              <g key={`${burn.id}-${i}`}>
                <circle cx={cx} cy={by} r="6.5" className="nf-sun-scorch" />
                <circle cx={cx} cy={by} r="3" className="nf-sun-char" />
              </g>
            );
          }
          const d = `M${x0.toFixed(1)} ${by}H${x1.toFixed(1)}`;
          return (
            <g key={`${burn.id}-${i}`}>
              <path d={d} className="nf-sun-scorch" />
              <path d={d} className="nf-sun-char" />
            </g>
          );
        })}
      </g>

      {/* Each trace's name, written on once its burn has begun. */}
      {variant === "narrow"
        ? rowNames(entries, card, geo).map(({ row, end, names }) => (
            <text
              key={row}
              x={end.toFixed(1)}
              y={top.work + row * ROW + ROW / 2 + 6}
              textAnchor="end"
              className="nf-sun-mark"
            >
              {names.map(({ burn, mark }, i) => (
                <tspan key={`${burn.id}-${i}`} data-sun-mark={burn.from}>
                  {i > 0 ? `, ${mark}` : mark}
                </tspan>
              ))}
            </text>
          ))
        : null}
      {variant === "wide"
        ? entries.map(({ burn, mark }, i) => {
            const x0 = x(burn.from);
            const x1 = x(Math.min(burn.to + 1, card.now));
            if (burn.pin || x1 - x0 < mark.length * 7.2 + 12) return null;
            return (
              <text
                key={`${burn.id}-${i}`}
                x={(x0 + 2).toFixed(1)}
                y={rowY(burn) - 8}
                className="nf-sun-mark"
                data-sun-mark={burn.from}
              >
                {mark}
              </text>
            );
          })
        : null}

      {/* The glass on its ring, its light and an ember on each burn under it. */}
      <g data-sun-glass transform={`translate(${focus} 0)`}>
        <path d={`M0 ${CARD_TOP}V${bottom}`} className="nf-sun-beam" />
        <path d="M-38 70L0 116L38 70" className="nf-sun-ray" />
        <path d="M-20 94L0 116L20 94" className="nf-sun-ray" />
        <circle cx="0" cy="58" r="49" className="nf-sun-ring" />
        <circle
          cx="0"
          cy="58"
          r="42"
          fill={`url(#${id("glass")})`}
          className="nf-sun-sphere"
        />
        <ellipse cx="-14" cy="41" rx="11" ry="6" className="nf-sun-glint" />
        <circle cx="0" cy="116" r="8" fill={`url(#${id("ember")})`} />
        {entries.map(({ burn }, i) => (
          <circle
            key={`${burn.id}-${i}`}
            cx="0"
            cy={rowY(burn)}
            r="10"
            fill={`url(#${id("ember")})`}
            className="nf-sun-ember"
            data-sun-ember={i}
            data-on={on.has(burn) ? "" : undefined}
          />
        ))}
      </g>
    </svg>
  );
}

/** Today's card's own units: the hours ruled on it, and where. */
const TODAY_FROM = 7;
const TODAY_TO = 17;
const TODAY_X0 = 14;
const TODAY_X1 = 226;

/**
 * Today's card: the recorder's ordinary day card, ruled in the hours of
 * light (07 to 17, as the plates hold the sun), burned from the first
 * hour to the station's hour as the visitor's clock reads it. It marks
 * the clock, not the weather: no sunshine is recorded, only how much of
 * the day has gone by. Unread (before the clock is known), it is blank.
 */
function TodayCard() {
  const hours = Array.from(
    { length: TODAY_TO - TODAY_FROM + 1 },
    (_, k) => TODAY_FROM + k
  );
  const at = (h: number) =>
    TODAY_X0 +
    ((h - TODAY_FROM) / (TODAY_TO - TODAY_FROM)) * (TODAY_X1 - TODAY_X0);
  return (
    <div className="nf-sun-today">
      <span className="label">Today&rsquo;s card, 07 to 17</span>
      <svg
        aria-hidden
        focusable="false"
        viewBox="0 0 240 44"
        className="nf-sun-today-svg"
      >
        <rect x="4" y="6" width="232" height="22" className="nf-sun-paper" />
        {hours.map((h) => (
          <g key={h}>
            <path
              d={`M${at(h).toFixed(1)} 6V${h % 5 === 2 ? 28 : 12}`}
              className="nf-sun-quarter"
            />
            {h % 5 === 2 ? (
              <text
                x={at(h).toFixed(1)}
                y="41"
                textAnchor="middle"
                className="nf-sun-today-num"
              >
                {String(h).padStart(2, "0")}
              </text>
            ) : null}
          </g>
        ))}
        <path d={`M${TODAY_X0} 17H${TODAY_X1}`} className="nf-sun-today-burn" />
        <circle cx={TODAY_X0} cy="17" r="4" className="nf-sun-today-ember" />
      </svg>
    </div>
  );
}

/**
 * The sunshine card: a Campbell-Stokes recorder's glass over a card ruled
 * in years, every role, course and featured plate on the resume burned
 * on it in its own groove. The glass stands at this month, so the card
 * is burned in full; the slider under it, drawing the glass along the
 * card or a tap on it moves the glass back through the years, and the
 * card shows only what had burned by then, with what was under the sun
 * listed beside it and marked on the sheet. For the screen only: the
 * sheet prints alone.
 */
export function SunshineCard(
  resume: Pick<ResumeData, "experience" | "education" | "projects">
) {
  const card = cardOf(
    {
      roles: resume.experience,
      study: resume.education,
      plates: resume.projects,
    },
    new Date()
  );
  const entries = entriesOf(card.burns, resume);
  const span = spanOf(card);
  const reading = readingOf(card.burns, card.now);
  const on = new Set(burningAt(card.burns, card.now));

  return (
    <section
      aria-labelledby="sun-heading"
      className="nf-sun"
      data-print="hide"
      data-sunshine
      data-start={card.start}
      data-now={card.now}
    >
      <div className="nf-sun-head">
        <p className="label">
          The observer&rsquo;s instruments · Campbell‑Stokes pattern
        </p>
        <h2 id="sun-heading" className="mt-3 text-h2">
          The sunshine card
        </h2>
        <p className="mt-3 max-w-[62ch] text-soft">
          The recorder&rsquo;s glass sphere burns a trace on its card for every
          hour of sun. This card is ruled in years: each role, course and
          featured plate on the sheet below has burned its own. Move the glass
          back to read the card as it stood in any month.
        </p>
      </div>
      <div className="nf-sun-figure" data-sun-surface>
        <CardFigure
          geo={WIDE}
          variant="wide"
          card={card}
          entries={entries}
          on={on}
        />
        <CardFigure
          geo={NARROW}
          variant="narrow"
          card={card}
          entries={entries}
          on={on}
        />
      </div>
      <div className="nf-sun-controls">
        <div className="grid content-start gap-3">
          <label className="nf-sun-range">
            <span className="label">Move the glass along the years</span>
            <input
              type="range"
              min={0}
              max={span}
              step={1}
              defaultValue={span}
              aria-valuetext={reading}
              data-sun-range
            />
            <span className="nf-sun-ends label" aria-hidden>
              <span>{card.years[0]}</span>
              <span>{monthName(card.now)}</span>
            </span>
          </label>
          <TodayCard />
          <p className="text-sm text-soft">
            <HourNote lead="The glass in the sun today:" />
          </p>
        </div>
        <div className="nf-sun-panel">
          <div aria-live="polite">
            <p className="nf-sun-when" data-sun-when>
              {monthName(card.now)}
            </p>
            <ul className="nf-sun-list">
              {entries.map(({ burn, title, detail }, i) => (
                <li
                  key={`${burn.id}-${i}`}
                  data-from={burn.from}
                  data-to={burn.to}
                  data-cv-ref={burn.id}
                  data-groove={burn.groove}
                  hidden={!on.has(burn)}
                >
                  <span className="label">{GROOVE_NAMES[burn.groove]}</span>
                  <a href={`#cv-${burn.id}`}>{title}</a>
                  <span className="text-sm text-soft">{detail}</span>
                </li>
              ))}
            </ul>
            <p data-sun-none className="text-sm text-soft" hidden={on.size > 0}>
              No sun on the card this month.
            </p>
          </div>
          {fullestBurns(card).map((set, n) => (
            <div key={n} aria-hidden inert className="nf-sun-ghost">
              <p className="nf-sun-when">{monthName(card.now)}</p>
              <ul className="nf-sun-list">
                {entries
                  .filter(({ burn }) => set.includes(burn))
                  .map(({ burn, title, detail }, i) => (
                    <li key={`${burn.id}-${i}`}>
                      <span className="label">{GROOVE_NAMES[burn.groove]}</span>
                      <span className="nf-sun-title">{title}</span>
                      <span className="text-sm text-soft">{detail}</span>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
