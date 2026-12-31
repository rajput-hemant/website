import { Art } from "@/flavors/darkroom/components/ui/art";
import {
  CropMarks,
  GreaseRing,
} from "@/flavors/darkroom/components/ui/grease-ring";
import {
  development,
  edgeCodes,
  ROLL,
  sheetLayout,
  STOCK,
  type Frame,
} from "@/flavors/darkroom/lib/roll";
import { cssVars } from "@/flavors/darkroom/lib/utils";

import type { ProjectStatus } from "@/lib/data/types";
import { forwardTypes, transitionName } from "@/lib/showcase/view-transition";
import { ProjectList } from "@/components/semantic/showcase/project-list";
import { SharedTransition } from "@/components/semantic/showcase/view-transition";

import { Loupe, type LoupeFrame } from "./loupe";

/** The view-transition name a frame's picture shares with its work print. */
export const printName = (slug: string) => transitionName("print", slug);

const STAGES: ProjectStatus[] = ["active", "maintained", "wip", "archived"];

/**
 * The projects index: the whole roll printed on one contact sheet, lying on
 * the light table. The sheet is the shared semantic list of projects (each
 * frame a link named by its caption, with its line, year and status for a
 * screen reader), so it is the first paint, the no-script page and the
 * reduced-motion page. A loupe runs over it, a wax pencil circles frames by
 * status (radios and CSS, no script), and `x` crosses a frame as the
 * reader's own select.
 */
export function LightTable({ frames }: { frames: readonly Frame[] }) {
  const layout = sheetLayout(frames.length);
  const stages = STAGES.filter((status) =>
    frames.some((frame) => frame.project.status === status)
  );
  const notes: LoupeFrame[] = frames.map(({ project, n, select }) => ({
    slug: project.slug,
    n,
    name: project.name,
    tagline: project.tagline,
    year: project.year,
    word: development[project.status].word,
    meaning: development[project.status].meaning,
    stack: project.stack.slice(0, 5),
    select,
  }));

  return (
    <div className="light-table">
      <fieldset
        data-print="hide"
        className="wax-filter flex flex-wrap items-center gap-x-1 gap-y-1"
      >
        <legend className="float-left mr-3 flex min-h-11 items-center edge">
          Circle in wax
        </legend>
        {[
          { value: "all", label: "Every frame" },
          ...stages.map((status) => ({
            value: status,
            label: development[status].word,
          })),
          { value: "mine", label: "Your crosses" },
        ].map((option) => (
          <label key={option.value} className="wax-option">
            <input
              type="radio"
              name="wax"
              value={option.value}
              defaultChecked={option.value === "all"}
              data-voice="relay"
              className="sr-only"
            />
            <span>{option.label}</span>
            <svg
              aria-hidden
              viewBox="0 0 100 40"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 size-full overflow-visible"
            >
              <path
                pathLength={1}
                className="grease"
                d="M10 29C0 20 5 6 32 4c27-2 60-1 63 13 3 14-22 20-50 20C22 37 8 31 8 19"
              />
            </svg>
          </label>
        ))}
      </fieldset>

      <Loupe frames={notes} className="mt-6">
        <div
          className="sheet-paper rounded-[2px] bg-paper px-3 pt-7 pb-8 shadow-sheet sm:px-8 sm:pt-10 sm:pb-11 xl:px-6 xl:pt-8 xl:pb-9"
          data-blank-phone={layout.blank.phone || undefined}
          data-blank-wide={layout.blank.wide || undefined}
          style={cssVars({
            "--strip": String(layout.strip),
            "--blank-phone": String(layout.blank.phone),
            "--blank-wide": String(layout.blank.wide),
          })}
        >
          <p
            aria-hidden
            className="flex justify-between pb-5 edge text-[0.6875rem] text-edge-ink"
          >
            <span>
              {STOCK} / Roll {ROLL}
            </span>
            <span>Contact, grade 2</span>
          </p>
          <ProjectList
            projects={frames.map((frame) => frame.project)}
            label={`Roll ${ROLL}, frames 1 to ${frames.length}`}
            transitionTypes={forwardTypes()}
            statusLabel={(status) =>
              `${development[status].word} (${development[status].meaning.toLowerCase()})`
            }
            className="grid grid-cols-3 gap-y-8 md:grid-cols-[repeat(var(--strip),minmax(0,1fr))] md:gap-y-9"
            classNames={{
              item: "frame table-frame",
              link: "frame-link",
              name: "frame-caption",
              tagline: "sr-only",
              year: "sr-only",
              status: "sr-only",
            }}
            renderExtra={(project, i) => {
              const frame = frames[i];
              if (!frame) return null;
              const { n, select } = frame;
              const codes = edgeCodes(n, i === frames.length - 1);
              const odd = n % 2 === 1;
              return (
                <>
                  <span aria-hidden className="frame-band top">
                    <span>{odd ? STOCK : ""}</span>
                    {odd ? <span className="dx" /> : <span>▸</span>}
                  </span>
                  <SharedTransition name={printName(project.slug)}>
                    <span
                      aria-hidden
                      data-develops
                      style={cssVars({
                        "--dd": `${(i % layout.strip) * 80}ms`,
                      })}
                      className="frame-pic relative block aspect-[3/2] bg-img-lo"
                    >
                      <Art archetype={frame.archetype} seed={frame.seed} />
                      {select ? <CropMarks /> : null}
                      <GreaseRing n={n} />
                      {/* The camera's data back: the year and what it was
                          shot on, printed into the corner too small to read
                          on the sheet. Only the loupe brings it up. */}
                      <span aria-hidden className="loupe-fine">
                        <span className="truncate">
                          {project.stack.slice(0, 3).join(" · ")}
                        </span>
                        {project.year !== null ? (
                          <span className="loupe-date">
                            &rsquo;{String(project.year).slice(-2)}
                          </span>
                        ) : null}
                      </span>
                      <svg
                        viewBox="0 0 150 100"
                        preserveAspectRatio="none"
                        className="frame-cross pointer-events-none absolute inset-0 size-full overflow-visible"
                      >
                        <path
                          pathLength={1}
                          className="grease"
                          d="M30 18C60 42 92 66 122 86M118 16C88 40 60 64 28 84"
                        />
                      </svg>
                    </span>
                  </SharedTransition>
                  <span aria-hidden className="frame-band bot">
                    <span className="frame-code">{codes.arrow}</span>
                    <span className="frame-code">{codes.half}</span>
                  </span>
                  {select ? (
                    <span
                      aria-hidden
                      className="tag pointer-events-none absolute -top-4 right-1.5 z-[2] -rotate-5 hand text-[0.75rem] leading-none"
                    >
                      {development[project.status].tag}
                    </span>
                  ) : null}
                </>
              );
            }}
          />
        </div>
      </Loupe>
    </div>
  );
}
