import dynamic from "next/dynamic";
import { Overprint } from "@/flavors/press/components/print/overprint";
import { PlatesPoster } from "@/flavors/press/components/scene/view-posters";
import { ViewSlot } from "@/flavors/press/components/scene/view-slot";
import { RegMark } from "@/flavors/press/components/ui/reg-mark";
import {
  inkFor,
  printStatus,
  separate,
  type Ink,
} from "@/flavors/press/lib/proof";
import { ITEM, VIEW } from "@/flavors/press/lib/scene/views";
import type { Note, Patch } from "@/flavors/press/lib/separations";
import { cn } from "@/flavors/press/lib/utils";

import type { Project } from "@/lib/data/types";
import { pad2 } from "@/lib/pad2";
import { transitionName } from "@/lib/showcase/view-transition";
import { SharedTransition } from "@/components/semantic/showcase/view-transition";

import { InkedLine, InkedText } from "./inked-text";
import { StatusStamp } from "./status-stamp";

/** Keys 1 to 4 and the loupe: a small island, loaded after the proof is on screen. */
const ProofTools = dynamic(() =>
  import("./proof-tools").then((mod) => mod.ProofTools)
);

export const PLATES = [
  { value: "p1", label: "P1", name: "Interface" },
  { value: "p2", label: "P2", name: "Systems" },
  { value: "both", label: "P1 + P2", name: "In register" },
  { value: "stamp", label: "Stamp", name: "OK to print" },
] satisfies { value: string; label: string; name: string }[];

const INK_NAME: Record<Ink, string> = {
  p1: "P1 interface",
  p2: "P2 systems",
  both: "P1 + P2",
};

const SWATCH: Record<Patch["swatch"], string> = {
  p1: "bg-pink",
  p2: "bg-blue",
  both: "overprint",
  p3: "bg-yellow",
  paper: "bg-sheet shadow-[inset_0_0_0_1px_var(--color-rule)]",
};

/**
 * The case study as a progressive proof you operate. The plate selector
 * (radios, keys 1 to 4) chooses which separation the proof shows: P1 the
 * interface notes and inks, P2 the systems ones, both in register, or the
 * OK-to-print stamp over it all. Switching is CSS on the radios, so it costs
 * nothing; every note stays in the text in every state, only its ink
 * changes. A loupe reads the control strip: each patch is a fact.
 */
export function Separations({
  project,
  sig,
  notes,
  patches,
}: {
  project: Project;
  sig: number;
  notes: Note[];
  patches: Patch[];
}) {
  const plates = separate(project.stack);
  const initial = project.name.charAt(0).toUpperCase();
  const inks: { ink: Ink; items: string[] }[] = [
    { ink: "p1", items: plates.p1 },
    { ink: "p2", items: plates.p2 },
    { ink: "both", items: plates.both },
  ];

  return (
    <section
      aria-labelledby="proof-heading"
      data-separations
      data-scene-section
      className="separations"
    >
      <h2 id="proof-heading" className="sr-only">
        The proof, plate by plate
      </h2>
      <div
        data-print="hide"
        className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3"
      >
        <fieldset className="flex flex-wrap items-center gap-1">
          <legend className="mb-2 slug">
            Plates{" "}
            <span className="max-sm:hidden">&nbsp;/&nbsp; keys 1 to 4</span>
          </legend>
          {PLATES.map((plate, i) => (
            <label
              key={plate.value}
              data-scene-item={
                plate.value === "p1" || plate.value === "p2"
                  ? `${ITEM.plate}:${plate.value}`
                  : undefined
              }
              className="plate-chip"
            >
              <input
                type="radio"
                name="plate"
                value={plate.value}
                defaultChecked={plate.value === "both"}
                aria-keyshortcuts={String(i + 1)}
                className="sr-only"
              />
              <i
                aria-hidden
                className={cn(
                  "size-3",
                  plate.value === "p1" && "bg-pink",
                  plate.value === "p2" && "bg-blue",
                  plate.value === "both" && "overprint",
                  plate.value === "stamp" &&
                    "border-[1.5px] border-current bg-transparent"
                )}
              />
              <b>{plate.label}</b>
              <span className="font-medium max-sm:sr-only">{plate.name}</span>
            </label>
          ))}
        </fieldset>
        <ProofTools />
      </div>

      <div data-proof className="proof-sheet crop-marks mt-6">
        <RegMark className="proof-reg top-2 left-1/2 -ml-[9px]" />
        <RegMark className="proof-reg bottom-2 left-1/2 -ml-[9px]" />
        <RegMark className="proof-reg top-1/2 left-2 -mt-[9px]" />
        <RegMark className="proof-reg top-1/2 right-2 -mt-[9px]" />

        <div className="proof-body">
          <div
            data-proof-art
            data-print="hide"
            aria-hidden
            className="proof-art"
          >
            <span className="slug">
              Sig. {pad2(sig)} &nbsp;/&nbsp; {project.name}
            </span>
            <SharedTransition
              name={transitionName("sig", project.slug)}
              share="sig-morph"
            >
              <span className="proof-initial">
                <Overprint>{initial}</Overprint>
              </span>
            </SharedTransition>
            {project.stack.length > 0 ? (
              // The job's own plate: its stack set solid, each tool in the
              // ink it prints on, so P1 and P2 pull their own words.
              <p className="proof-type" data-proof-type>
                {project.stack.map((tech) => (
                  <span key={tech} data-ink={inkFor(tech)}>
                    {tech}
                  </span>
                ))}
              </p>
            ) : (
              <>
                <span className="proof-tint" />
                <span className="proof-rules" />
              </>
            )}
            <figure className="proof-plates">
              {/* The plates exploded: the selector and the inks pull them forward. */}
              <ViewSlot
                id={VIEW.plates}
                className="h-44 w-full"
                poster={<PlatesPoster />}
              />
              <figcaption className="mt-1 slug">
                Fig. 1 &nbsp;The plates: P1, P2, the composite
              </figcaption>
            </figure>
            <div className="proof-ok">
              <span>OK to print</span>
              <StatusStamp status={project.status} />
              <span>
                Sig. {pad2(sig)}
                {project.year != null ? (
                  <> &nbsp;/&nbsp; {project.year}</>
                ) : null}
              </span>
            </div>
          </div>

          <div className="proof-notes">
            {notes.map((note, i) => (
              <article key={note.id} data-ink={note.ink} className="proof-note">
                <p className="slug">
                  <span className="proof-mark" aria-hidden>
                    {i + 1}
                  </span>
                  Note {pad2(i + 1)} &nbsp;/&nbsp; {INK_NAME[note.ink]}
                  {note.names.length > 0 ? (
                    <> &nbsp;/&nbsp; names {note.names.join(", ")}</>
                  ) : null}
                </p>
                {note.heading ? (
                  <h3 className="mt-2 text-h3">
                    <InkedLine text={note.heading} stack={project.stack} />
                  </h3>
                ) : null}
                <InkedText
                  value={note.body}
                  stack={project.stack}
                  className="mt-2 text-lead"
                />
              </article>
            ))}

            <div className="proof-inks">
              <h3 className="slug">
                Inks &nbsp;/&nbsp; {project.stack.length} on this job
              </h3>
              <div className="mt-3 grid gap-x-6 gap-y-4 sm:grid-cols-3">
                {inks.map(({ ink, items }) => (
                  <div
                    key={ink}
                    data-ink={ink}
                    data-scene-item={
                      ink === "both" ? undefined : `${ITEM.plate}:${ink}`
                    }
                    className="proof-ink border-t border-rule pt-2"
                  >
                    <p className="flex items-center gap-2 text-sm font-bold">
                      <i
                        aria-hidden
                        className={cn(
                          "size-3",
                          ink === "p1" && "bg-pink",
                          ink === "p2" && "bg-blue",
                          ink === "both" && "overprint"
                        )}
                      />
                      {INK_NAME[ink]}
                    </p>
                    {items.length > 0 ? (
                      <ul className="mt-1.5 grid gap-0.5">
                        {items.map((item) => (
                          <li key={item} className="font-semibold">
                            {item}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1.5 text-ink-soft">None on this plate</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="proof-strip">
          <span aria-hidden className="slug">
            Control strip
          </span>
          <ul aria-label="Control strip" className="flex">
            {patches.map((patch) => (
              <li
                key={patch.id}
                data-patch={patch.id}
                data-fact={`${patch.name}: ${patch.fact}`}
                title={`${patch.name}: ${patch.fact}`}
                className="proof-patch"
              >
                <i
                  aria-hidden
                  className={cn("block size-full", SWATCH[patch.swatch])}
                />
                <span className="sr-only">
                  {patch.name}: {patch.fact}
                </span>
              </li>
            ))}
          </ul>
          <span aria-hidden className="slug max-sm:hidden">
            {printStatus[project.status].label}
          </span>
        </div>
      </div>
    </section>
  );
}
