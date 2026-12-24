"use client";

import * as React from "react";
import { pad2 } from "@/flavors/enfilade/lib/gallery";
import { conditionNote, LIGHTS, type Light } from "@/flavors/enfilade/lib/hang";
import { cn } from "@/flavors/enfilade/lib/utils";

export type TableStudy = {
  slug: string;
  title: string;
  year: number;
  tags: readonly string[];
  status: string;
  label: string;
  hint: string;
  /** The study's poster, drawn by the server. */
  poster: React.ReactNode;
};

/**
 * The conservator's light table: a study laid on the glass under a lamp
 * that turns through four lights, each showing a different part of its
 * record. Daylight shows it as it hangs; raking light picks out the
 * surface and the note says how it is handled; transmitted light, from
 * the glass below, shows what it depicts; ultraviolet makes its media
 * fluoresce as stamps on the sheet. Pick a light with its button, the
 * arrow keys or the number keys 1 to 4. The lights cross-fade in CSS and
 * settle, so the table draws nothing at rest; with motion off they switch.
 */
export function LightTable({ studies }: { studies: readonly TableStudy[] }) {
  const [light, setLight] = React.useState<Light>("daylight");
  const [at, setAt] = React.useState(0);
  const lamps = React.useRef<HTMLDivElement>(null);
  const study = studies[at] ?? studies[0];
  if (!study) return null;
  const index = LIGHTS.findIndex((l) => l.id === light);

  const turn = (i: number, focus = false) => {
    const next = LIGHTS[(i + LIGHTS.length) % LIGHTS.length];
    if (!next) return;
    setLight(next.id);
    if (focus)
      lamps.current
        ?.querySelectorAll<HTMLButtonElement>("[role=radio]")
        [LIGHTS.indexOf(next)]?.focus({ preventScroll: true });
  };

  return (
    <section
      aria-labelledby="table-heading"
      data-print="hide"
      className="mx-auto mt-section w-full max-w-[100rem] px-gutter"
    >
      <div className="grid gap-6 border-b border-line-strong pb-5 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <p className="smallcaps">
            The conservation studio <span aria-hidden>·</span> on the table
          </p>
          <h2 id="table-heading" className="mt-3 text-h2">
            Under four lights
          </h2>
        </div>
        <p className="max-w-[46ch] text-soft lg:col-span-5">
          A conservator reads a work by changing the light. Turn the lamp and
          each light shows another part of the study&rsquo;s record.
        </p>
      </div>

      {studies.length > 1 ? (
        <div
          role="group"
          aria-label="Study on the table"
          className="mt-6 flex flex-wrap gap-2"
        >
          {studies.map((s, i) => (
            <button
              key={s.slug}
              type="button"
              aria-pressed={i === at}
              className="rail-hang"
              onClick={() => setAt(i)}
            >
              {pad2(i + 1)} {s.title}
            </button>
          ))}
        </div>
      ) : null}

      <div className="table-bench mt-8" data-light={light}>
        <div className="table-glass">
          <div className="table-sheet">
            <div aria-hidden className="table-poster">
              {study.poster}
            </div>
            <span aria-hidden className="table-rake" />
            <p aria-hidden className="table-verso">
              {study.label}
            </p>
            <ul aria-hidden className="table-stamps">
              {study.tags.map((tag, i) => (
                <li
                  key={tag}
                  style={{ rotate: `${(i % 2 ? 1 : -1) * (3 + i * 2)}deg` }}
                >
                  {tag}
                </li>
              ))}
            </ul>
          </div>
          <span aria-hidden className="table-tag">
            {study.title} <span>·</span> {study.year}
          </span>
        </div>

        <div className="table-side">
          <div
            ref={lamps}
            role="radiogroup"
            aria-label="Light on the table"
            className="table-lamps"
            onKeyDown={(event) => {
              const key = event.key;
              const byNumber = LIGHTS.findIndex((l) => l.key === key);
              if (byNumber !== -1) {
                event.preventDefault();
                turn(byNumber, true);
              } else if (key === "ArrowRight" || key === "ArrowDown") {
                event.preventDefault();
                turn(index + 1, true);
              } else if (key === "ArrowLeft" || key === "ArrowUp") {
                event.preventDefault();
                turn(index - 1, true);
              } else if (key === "Home" || key === "End") {
                event.preventDefault();
                turn(key === "Home" ? 0 : LIGHTS.length - 1, true);
              }
            }}
          >
            {LIGHTS.map((l, i) => (
              <button
                key={l.id}
                type="button"
                role="radio"
                aria-checked={l.id === light}
                tabIndex={l.id === light ? 0 : -1}
                className={cn("table-lamp", `is-${l.id}`)}
                onClick={() => turn(i)}
              >
                <span aria-hidden className="table-lamp-key">
                  {l.key}
                </span>
                {l.name}
              </button>
            ))}
          </div>
          <div className="table-note">
            <p className="smallcaps">Condition note</p>
            <p aria-live="polite" className="mt-2 text-lead">
              {conditionNote(study, light)}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
