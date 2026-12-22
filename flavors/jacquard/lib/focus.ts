import { pad2 } from "@/lib/pad2";

import { count } from "./text";
import { kindNames, type Draft, type Kind } from "./weave";

/** What the draft is pointing at: one pick (a project) or one end (a technology). */
export type Focus = { type: "pick" | "end"; i: number } | null;

/** The draft reduced to what the page script needs to describe it. */
export type DraftSummary = {
  picks: { name: string; year: number | null; ends: number[] }[];
  ends: { tech: string; kind: Kind }[];
};

export function summarize(draft: Draft): DraftSummary {
  return {
    picks: draft.picks.map((pick) => ({
      name: pick.project.name,
      year: pick.project.year,
      ends: pick.ends,
    })),
    ends: draft.ends.map((end) => ({ tech: end.tech, kind: end.kind })),
  };
}

export const sameFocus = (a: Focus, b: Focus) =>
  a === b || (!!a && !!b && a.type === b.type && a.i === b.i);

/** The scene item the cloth answers to for a focus. */
export const sceneId = (focus: Focus) =>
  focus ? `${focus.type}:${focus.i}` : null;

/** The draft's caption line for a focus, or null to show the resting caption. */
export function readout(summary: DraftSummary, focus: Focus): string | null {
  if (!focus) return null;
  if (focus.type === "pick") {
    const pick = summary.picks[focus.i];
    if (!pick) return null;
    const techs = pick.ends.map((e) => summary.ends[e]?.tech ?? "").join(", ");
    const year = pick.year === null ? "" : `, ${pick.year}`;
    const n = pick.ends.length;
    return `Pick ${pad2(focus.i + 1)} · ${pick.name}${year} · ${n} ${n === 1 ? "end" : "ends"} raised: ${techs}.`;
  }
  const end = summary.ends[focus.i];
  if (!end) return null;
  const on = summary.picks.filter((pick) => pick.ends.includes(focus.i));
  return `End ${pad2(focus.i + 1)} · ${end.tech} · ${kindNames[end.kind]} · raised in ${on.length} of ${count(summary.picks.length, "pick")}: ${on.map((p) => p.name).join(", ")}.`;
}

/** Whether an end is raised by the focus: the pick's own ends, or the end itself. */
export function raises(summary: DraftSummary, focus: Focus, end: number) {
  if (!focus) return false;
  return focus.type === "pick"
    ? (summary.picks[focus.i]?.ends.includes(end) ?? false)
    : focus.i === end;
}

/** What the warp-end slider says for an end: its number, technology and shaft. */
export function endText(
  summary: { ends: readonly { tech: string; kind: Kind }[] },
  i: number
): string {
  const end = summary.ends[i];
  return end
    ? `End ${pad2(i + 1)} of ${summary.ends.length}, ${end.tech}, ${kindNames[end.kind]}`
    : "";
}

/**
 * A kept pick outlives the page that kept it: it is remembered by its
 * project's name, not its row, so a draft that lists the same projects on
 * another page (or after a client navigation back) finds the same pick.
 */
export function pinKey(summary: DraftSummary, focus: Focus): string | null {
  return focus?.type === "pick" ? (summary.picks[focus.i]?.name ?? null) : null;
}

/** The kept pick named by `key` in this draft, or null when it has none. */
export function pinFrom(summary: DraftSummary, key: string | null): Focus {
  if (!key) return null;
  const i = summary.picks.findIndex((pick) => pick.name === key);
  return i >= 0 ? { type: "pick", i } : null;
}
