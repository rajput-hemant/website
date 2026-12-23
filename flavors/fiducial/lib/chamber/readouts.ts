import { sectionTracks } from "./reconstruction";

/**
 * What the project page reads off its reconstruction, from the project's own
 * content and nothing else: one readout per story track (the project's
 * sections, in order, dealt over its prongs), one for the tools (the stack,
 * which is what sets how many prongs there are), one for the beam (the year
 * and status, which set how the tracks curl) and, for a featured project,
 * the V (where it went: the published links). No figure here is measured.
 */
export type Readout =
  | {
      kind: "story";
      id: string;
      /** The badge, as the tracks are numbered on the picture. */
      label: string;
      /** Indexes into the project's sections. */
      sections: number[];
      /** Prong labels lit while it is read. */
      tracks: string[];
    }
  | { kind: "tools"; id: "tools"; label: string; tracks: string[] }
  | { kind: "beam"; id: "beam"; label: "B"; tracks: string[] }
  | { kind: "vee"; id: "vee"; label: "V"; tracks: string[] };

/** A range of track labels as the badge prints it: "3", "3 to 6". */
export function labelRange(labels: readonly string[]): string {
  const first = labels[0];
  const last = labels.at(-1);
  if (!first || !last) return "";
  return first === last ? first : `${first} to ${last}`;
}

/**
 * Deals the readouts over an event's tracks. `prongs` are the prong labels
 * in order ("1".."6"), `legs` the V's ("V+", "V-"), empty without a V.
 * Prongs no section is read along go to the tools; with no tools named,
 * they are left unlit and no tools readout is made.
 */
export function readoutsFor({
  sections,
  prongs,
  legs,
  tools,
}: {
  sections: number;
  prongs: readonly string[];
  legs: readonly string[];
  tools: number;
}): Readout[] {
  const out: Readout[] = [];
  const onTrack = sectionTracks(sections, prongs.length);
  const used = new Set<number>();
  prongs.forEach((label, t) => {
    const mine = onTrack.flatMap((k, i) => (k === t ? [i] : []));
    if (mine.length === 0) return;
    used.add(t);
    out.push({
      kind: "story",
      id: `track-${label}`,
      label,
      sections: mine,
      tracks: [label],
    });
  });
  const rest = prongs.filter((_, t) => !used.has(t));
  if (tools > 0) {
    const lit = rest.length > 0 ? rest : [...prongs];
    out.push({
      kind: "tools",
      id: "tools",
      label: labelRange(lit),
      tracks: lit,
    });
  }
  out.push({ kind: "beam", id: "beam", label: "B", tracks: ["beam"] });
  if (legs.length > 0)
    out.push({ kind: "vee", id: "vee", label: "V", tracks: [...legs] });
  return out;
}

/** Which readout lights each track label: the inverse of `tracks`. */
export function readoutOfTrack(
  readouts: readonly Readout[]
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const r of readouts) for (const t of r.tracks) map[t] ??= r.id;
  return map;
}
