"use client";

import * as React from "react";
import {
  BRIDGES,
  encodeBoard,
  withBridge,
} from "@/flavors/calibre/lib/scene/poses";

import { useDisclosureGroup } from "@/components/semantic/showcase/use-disclosure-group";

/** One bridge of the service sheet: its label and the section under it. */
export type BridgePart = {
  id: string;
  /** "Bridge I", and the section's own heading when it has one. */
  label: string;
  heading?: string | undefined;
  body: React.ReactNode;
};

/**
 * The project's story as the movement's bridges. Each section sits under a
 * bridge held by a blued screw: unscrew it (the button) and the bridge
 * lifts off the plate in the case, the screws turning out, and the section
 * beneath reads. The first is open on arrival. With every bridge off the
 * movement is laid bare and "Reassemble" seats them all again. The case
 * hears it all through the slot's board (`open`), so the 3D and the text
 * stay one thing.
 */
export function Bridges({
  parts,
  jewels,
  lit,
}: {
  parts: readonly BridgePart[];
  /** The board the case shows: the jewel count and this project's jewel. */
  jewels: number;
  lit: number;
}) {
  const first = parts[0]?.id;
  const [open, setOpen] = React.useState<string[]>(first ? [first] : []);
  const group = useDisclosureGroup({
    multiple: true,
    open,
    onChange: setOpen,
    closedAs: "inert",
  });

  // The bridges the 3D lifts: the first BRIDGES sections, one each.
  React.useEffect(() => {
    const slot = document.querySelector<HTMLElement>("[data-scene-slot]");
    if (!slot) return;
    let mask = 0;
    parts.forEach((part, i) => {
      if (i < BRIDGES) mask = withBridge(mask, i, open.includes(part.id));
    });
    slot.dataset.sceneBoard = encodeBoard({
      jewels,
      lit,
      open: mask,
      focus: true,
    });
  }, [open, parts, jewels, lit]);

  const all = parts.length > 0 && parts.every((part) => open.includes(part.id));
  const lifted = parts.filter((part) => open.includes(part.id)).length;

  return (
    <div>
      <ol className="border-t border-line-strong">
        {parts.map((part, i) => {
          const isOpen = group.isOpen(part.id);
          return (
            <li
              key={part.id}
              id={part.id}
              className="scroll-mt-24 border-b border-line"
            >
              <h3>
                <button
                  {...group.getTriggerProps(part.id)}
                  data-voice="ratchet"
                  className="group/bridge flex min-h-14 w-full items-center gap-4 py-3 text-left"
                >
                  <span
                    aria-hidden
                    className="bridge-screw"
                    data-open={isOpen ? "" : undefined}
                  />
                  <span className="grid min-w-0 flex-1">
                    <span className="spec">
                      {part.label}
                      {i < BRIDGES ? null : " · under the last bridge"}
                    </span>
                    <span className="truncate font-display text-lead">
                      {part.heading ?? `Section ${i + 1} of ${parts.length}`}
                    </span>
                  </span>
                  <span className="spec text-steel transition-[color] duration-(--duration-ui) fine:group-hover/bridge:text-ink">
                    {isOpen ? "Seat it" : "Unscrew"}
                  </span>
                </button>
              </h3>
              <div {...group.getPanelProps(part.id)} className="bridge-panel">
                <div className="min-h-0 overflow-hidden">
                  <div className="pt-1 pb-8 pl-12">{part.body}</div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      {parts.length > 1 ? (
        <p className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="spec" aria-live="polite">
            {lifted} of {parts.length} bridges off
          </span>
          <button
            type="button"
            data-voice="ratchet"
            onClick={() => {
              setOpen(all ? [] : parts.map((part) => part.id));
            }}
            className="press inline-flex min-h-11 items-center rounded-full px-4 spec text-spec-lg text-ink shadow-[inset_0_0_0_1px_var(--color-line-strong)] transition-[box-shadow] duration-(--duration-ui) fine:hover:shadow-[inset_0_0_0_1px_var(--color-ink)]"
          >
            {all ? "Reassemble" : "Lift every bridge"}
          </button>
        </p>
      ) : null}
    </div>
  );
}
