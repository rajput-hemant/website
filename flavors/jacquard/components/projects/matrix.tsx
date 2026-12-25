import Link from "next/link";
import { encodeWeave, twillWeave } from "@/flavors/jacquard/lib/scene/poses";
import { cn } from "@/flavors/jacquard/lib/utils";
import {
  kindNames,
  pickFor,
  yarnClass,
  type Draft,
} from "@/flavors/jacquard/lib/weave";

import { projectStatusLabels } from "@/lib/data/labels";
import type { Project } from "@/lib/data/types";
import { pad2 } from "@/lib/pad2";
import { forwardTypes } from "@/lib/showcase/view-transition";

import { LazyMatrixControls } from "./lazy-matrix-controls";

const ORDERS = [
  { by: "accession", label: "Accession" },
  { by: "ends", label: "Fullest stack" },
  { by: "name", label: "Name" },
];

/**
 * The projects index as the draft's drawdown (docs/flavors/jacquard.md): a
 * real table, rows are projects in accession order, columns are the warp
 * ends (every technology), and a filled square where a project uses one.
 * It answers "what has been built with X" at a glance. Server-rendered and
 * complete without script: the row headers are the links, the column
 * headers are sort buttons that `MatrixControls` wires up after idle.
 * `WeaveFocus` lights a row's ends or a column's picks, and the cloth with
 * them; dwelling on a row re-weaves the cloth from that project alone.
 */
export function Matrix({
  projects,
  draft,
  numbers,
}: {
  /** In accession order. */
  projects: readonly Project[];
  draft: Draft;
  numbers: Map<string, string>;
}) {
  const totals = draft.ends.map(
    (end) => draft.raised.filter((row) => row[end.index]).length
  );
  return (
    <div className="matrix-wrap draft min-w-0">
      <LazyMatrixControls />
      <div
        role="group"
        aria-label="Order the rows"
        className="mb-5 flex flex-wrap items-center gap-x-1 gap-y-2"
      >
        <span className="mr-3 label">Order</span>
        {ORDERS.map((order) => (
          <button
            key={order.by}
            type="button"
            data-sort={order.by}
            aria-pressed={order.by === "accession"}
            className="press inline-flex min-h-9 items-center rounded-[2px] border border-rule-strong px-3 text-sm text-ink-soft transition-colors duration-(--duration-ui) ease-out aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-ground fine:hover:text-ink fine:aria-pressed:hover:text-ground"
          >
            {order.label}
          </button>
        ))}
        <label className="ml-3 inline-flex min-h-9 items-center gap-2 md:hidden">
          <span className="label">Built with</span>
          <span className="relative inline-flex">
            <select
              data-sort-select
              defaultValue=""
              className="press min-h-9 max-w-[11rem] appearance-none rounded-[2px] border border-rule-strong bg-ground pr-7 pl-3 text-sm text-ink-soft"
            >
              <option value="">Anything</option>
              {[...draft.ends]
                .sort((a, b) => a.tech.localeCompare(b.tech, "en"))
                .map((end) => (
                  <option key={end.index} value={end.index}>
                    {end.tech}
                  </option>
                ))}
            </select>
            <span
              aria-hidden
              className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[0.625rem] text-ink-soft"
            >
              ▾
            </span>
          </span>
        </label>
        <span
          data-sort-status
          aria-live="polite"
          className="ml-3 font-mono text-[0.6875rem] tracking-[0.06em] text-ink-soft uppercase"
        />
      </div>
      {/* The drawdown fits 29 ends at 1440; narrower, it scrolls sideways
          (labelled, focusable, its hidden edges faded) from md, and below md
          each project carries its own punched strip instead. */}
      <div
        role="region"
        aria-label="Drawdown, projects by technology"
        tabIndex={0}
        data-edges="none"
        className="matrix-scroll relative overflow-x-auto pb-2 outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus max-md:hidden"
      >
        <table
          data-matrix
          aria-describedby="matrix-readout"
          className="matrix w-max border-separate border-spacing-0 text-left"
        >
          <caption className="sr-only">
            Projects by technology: a filled square where a project uses a
            technology. Column buttons bring the projects using it to the top.
          </caption>
          <thead>
            <tr>
              <th
                scope="col"
                data-sort-col="accession"
                className="sticky left-0 z-10 bg-ground pr-4 align-bottom"
              >
                <span className="block pb-2 label">
                  Pick · accession · project
                </span>
              </th>
              {draft.ends.map((end) => (
                <th
                  key={end.index}
                  scope="col"
                  data-weave-end={end.index}
                  data-sort-col={end.index}
                  className={cn("p-0 align-bottom", yarnClass[end.kind])}
                >
                  <button
                    type="button"
                    data-sort-end={end.index}
                    aria-pressed="false"
                    className="end-head group flex h-[8.5rem] w-6 flex-col items-center justify-end gap-1.5 pb-2 outline-offset-0"
                  >
                    <span className="sr-only">
                      Sort by {end.tech}, {kindNames[end.kind]},
                    </span>
                    <span
                      aria-hidden
                      className="rotate-180 font-mono text-[0.6875rem] leading-none tracking-[0.04em] whitespace-nowrap text-ink-soft transition-colors duration-(--duration-ui) ease-out [writing-mode:vertical-rl] group-aria-pressed:text-ink fine:group-hover:text-ink"
                    >
                      {end.tech}
                    </span>
                    <i
                      aria-hidden
                      className="yarn block h-1.5 w-3 rounded-[2px]"
                    />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => {
              const pick = pickFor(draft, project.slug);
              const status = projectStatusLabels[project.status];
              return (
                <tr
                  key={project.id}
                  data-row={project.slug}
                  data-ends={pick?.ends.length ?? 0}
                  data-name={project.name}
                  data-weave-pick={pick?.index}
                  data-board={
                    pick ? encodeWeave(twillWeave(draft, pick)) : undefined
                  }
                  className="matrix-row"
                >
                  <th
                    scope="row"
                    className="sticky left-0 z-10 w-[12.5rem] max-w-[16.5rem] min-w-[12.5rem] border-t border-rule bg-ground py-2.5 pr-4 font-normal"
                  >
                    <span className="block font-mono text-[0.625rem] tracking-[0.08em] text-ink-faint uppercase">
                      {pick ? `Pick ${pad2(pick.index + 1)}` : "Not woven"} ·{" "}
                      {numbers.get(project.slug)}
                    </span>
                    <Link
                      href={`/projects/${project.slug}`}
                      transitionTypes={forwardTypes()}
                      className="mt-0.5 inline-flex min-h-6 items-center font-display text-[1.25rem] leading-tight transition-colors duration-(--duration-ui) ease-out fine:hover:text-madder"
                    >
                      {project.name}
                    </Link>
                    <span className="line-clamp-2 block text-[0.8125rem] leading-snug text-ink-soft">
                      {project.tagline}
                    </span>
                    <span className="block font-mono text-[0.625rem] tracking-[0.06em] text-ink-faint uppercase">
                      {project.year ?? "Undated"} · {status}
                    </span>
                  </th>
                  {draft.ends.map((end) => {
                    const on = pick?.ends.includes(end.index) ?? false;
                    return (
                      <td
                        key={end.index}
                        className={cn(
                          "border-t border-rule p-0 text-center align-middle",
                          yarnClass[end.kind]
                        )}
                      >
                        {on ? (
                          <span
                            data-e={end.index}
                            data-p={pick?.index}
                            data-tech={end.tech}
                            data-kind={kindNames[end.kind]}
                            className="cell mx-auto block size-4 rounded-[1px]"
                          >
                            <span className="sr-only">Uses {end.tech}</span>
                          </span>
                        ) : (
                          <span
                            aria-hidden
                            className="mx-auto block size-1 rounded-full bg-rule-strong"
                          />
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <th
                scope="row"
                className="sticky left-0 z-10 border-t border-rule-strong bg-ground pt-2 pr-4 text-left font-normal"
              >
                <span className="label">Projects using it</span>
              </th>
              {totals.map((total, i) => (
                <td
                  key={i}
                  className="border-t border-rule-strong pt-2 text-center font-mono text-[0.6875rem] text-ink-soft"
                >
                  {total}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      <ol data-matrix-strips className="grid gap-y-1 md:hidden">
        {projects.map((project) => {
          const pick = pickFor(draft, project.slug);
          const used = draft.ends.filter((end) =>
            pick?.ends.includes(end.index)
          );
          return (
            <li
              key={project.id}
              data-strip-row={project.slug}
              data-weave-pick={pick?.index}
              className="border-t border-rule py-3"
            >
              <p className="font-mono text-[0.625rem] tracking-[0.08em] text-ink-faint uppercase">
                {pick ? `Pick ${pad2(pick.index + 1)}` : "Not woven"} ·{" "}
                {numbers.get(project.slug)} · {project.year ?? "Undated"}
              </p>
              <Link
                href={`/projects/${project.slug}`}
                transitionTypes={forwardTypes()}
                className="inline-flex min-h-11 items-center font-display text-[1.375rem] leading-tight"
              >
                {project.name}
              </Link>
              <p className="text-[0.875rem] leading-snug text-ink-soft">
                {project.tagline}
              </p>
              {/* The row of the drawdown as one punched strip: every end, a
                  hole in its yarn where this project raises it. */}
              <div
                aria-hidden
                className="mt-2.5 flex h-4 gap-px rounded-[2px] border border-rule-strong bg-panel p-0.5"
              >
                {draft.ends.map((end) => (
                  <i
                    key={end.index}
                    data-e={
                      pick?.ends.includes(end.index) ? end.index : undefined
                    }
                    className={cn(
                      "min-w-0 flex-1 rounded-[1px]",
                      pick?.ends.includes(end.index)
                        ? cn("yarn", yarnClass[end.kind])
                        : "bg-rule"
                    )}
                  />
                ))}
              </div>
              <p className="mt-1.5 font-mono text-[0.6875rem] leading-snug tracking-[0.03em] text-ink-soft">
                {used.length > 0
                  ? `Built with ${used.map((end) => end.tech).join(", ")}`
                  : "No recorded stack"}
              </p>
            </li>
          );
        })}
      </ol>
      <p
        id="matrix-readout"
        data-draft-readout
        data-rest="Point at a row to re-weave the cloth from that project alone, or at a column to light every project using it."
        aria-live="polite"
        className="mt-4 min-h-[2.9em] max-w-[70ch] text-sm leading-snug text-ink-soft"
      >
        Point at a row to re-weave the cloth from that project alone, or at a
        column to light every project using it.
      </p>
    </div>
  );
}
