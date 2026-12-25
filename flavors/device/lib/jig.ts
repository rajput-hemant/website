/**
 * The skills test jig on the spec sheet: one probe per skill, pressed onto
 * a board with one pad per program. A pad makes contact when the program's
 * stack lists the skill, so every lit pad is a fact from the catalogue.
 */
import type { Project, SkillGroup } from "@/lib/data/types";

/** "Next.js", "next js" and "NextJS" are one part number; "CSS" is not "Tailwind CSS". */
export const partKey = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9+#]/g, "");

export type JigProgram = {
  no: number;
  slug: string;
  name: string;
  stack: string[];
  /** The probes (skills on the sheet) this program's stack lists, by id. */
  parts: string[];
};

export type Probe = {
  /** Stable and unique across groups: the group's id and the skill's key. */
  id: string;
  name: string;
  group: string;
  /** Indices into the jig's programs whose stack lists this skill. */
  contacts: number[];
};

export type ProbeBank = { id: string; title: string; probes: Probe[] };

/**
 * Skills on the sheet that no catalogued program's stack lists, by group.
 * They are shown by name, off the board, never as a probe that reads zero.
 */
export type OffBoard = { id: string; title: string; names: string[] };

export type Jig = {
  programs: JigProgram[];
  /** Probes that touch at least one pad, most contacts first in each bank. */
  banks: ProbeBank[];
  offBoard: OffBoard[];
  /** The probe pressed first: the one with the most contacts, earliest on a tie. */
  first: string;
};

export function jigOf(
  skills: readonly SkillGroup[],
  projects: readonly Project[]
): Jig {
  const programs: JigProgram[] = projects.map((project, i) => ({
    no: i + 1,
    slug: project.slug,
    name: project.name,
    stack: [...project.stack],
    parts: [],
  }));
  const stacks = projects.map((project) => new Set(project.stack.map(partKey)));
  const seen = new Set<string>();
  let first = "";
  let most = -1;
  const offBoard: OffBoard[] = [];
  const banks = skills
    .map((group) => {
      const probes: Probe[] = [];
      const off: string[] = [];
      for (const name of group.items) {
        const key = partKey(name);
        const id = `${group.id}-${key}`;
        if (!key || seen.has(id)) continue;
        seen.add(id);
        const contacts = stacks.flatMap((stack, i) =>
          stack.has(key) ? [i] : []
        );
        if (contacts.length === 0) {
          off.push(name);
          continue;
        }
        if (contacts.length > most) {
          most = contacts.length;
          first = id;
        }
        for (const i of contacts) programs[i]?.parts.push(id);
        probes.push({ id, name, group: group.title, contacts });
      }
      if (off.length > 0) {
        offBoard.push({ id: group.id, title: group.title, names: off });
      }
      // Most contacts first; the sheet's own order on a tie.
      probes.sort((a, b) => b.contacts.length - a.contacts.length);
      return { id: group.id, title: group.title, probes };
    })
    .filter((bank) => bank.probes.length > 0);
  return { programs, banks, offBoard, first };
}

/**
 * The readout for a pressed pad: how many of the sheet's probes answer it,
 * or, when none does, the stack it has instead.
 */
export function padLine(program: JigProgram): string {
  const n = program.parts.length;
  if (n === 0) {
    const { stack } = program;
    if (stack.length === 0) return "No probe on the sheet answers";
    const none = ["is not", "neither is", "none is"][
      Math.min(stack.length, 3) - 1
    ];
    return stack.length === 1
      ? `Stack ${stack[0]} ${none} on this sheet`
      : `Stack ${stack.join(", ")}: ${none} on this sheet`;
  }
  return `${n} ${n === 1 ? "probe answers" : "probes answer"}`;
}

/** The readout under the board: "Contact 4 of 9" or "Open, no program lists it". */
export function contactLine(probe: Probe, programs: number): string {
  return probe.contacts.length > 0
    ? `Contact ${probe.contacts.length} of ${programs}`
    : "Open: no program in the catalogue lists it";
}
