/**
 * The skills test jig on the spec sheet: one probe per skill, pressed onto
 * a board with one pad per program. A pad makes contact when the program's
 * stack lists the skill, so every lit pad is a fact from the catalogue.
 */
import type { Project, SkillGroup } from "@/lib/data/types";

/** "Next.js", "next js" and "NextJS" are one part number; "CSS" is not "Tailwind CSS". */
export const partKey = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9+#]/g, "");

export type JigProgram = { no: number; slug: string; name: string };

export type Probe = {
  /** Stable and unique across groups: the group's id and the skill's key. */
  id: string;
  name: string;
  group: string;
  /** Indices into the jig's programs whose stack lists this skill. */
  contacts: number[];
};

export type ProbeBank = { id: string; title: string; probes: Probe[] };

export type Jig = {
  programs: JigProgram[];
  banks: ProbeBank[];
  /** The probe pressed first: the one with the most contacts, earliest on a tie. */
  first: string;
};

export function jigOf(
  skills: readonly SkillGroup[],
  projects: readonly Project[]
): Jig {
  const programs = projects.map((project, i) => ({
    no: i + 1,
    slug: project.slug,
    name: project.name,
  }));
  const stacks = projects.map((project) => new Set(project.stack.map(partKey)));
  const seen = new Set<string>();
  let first = "";
  let most = -1;
  const banks = skills
    .map((group) => {
      const probes: Probe[] = [];
      for (const name of group.items) {
        const key = partKey(name);
        const id = `${group.id}-${key}`;
        if (!key || seen.has(id)) continue;
        seen.add(id);
        const contacts = stacks.flatMap((stack, i) =>
          stack.has(key) ? [i] : []
        );
        if (contacts.length > most) {
          most = contacts.length;
          first = id;
        }
        probes.push({ id, name, group: group.title, contacts });
      }
      return { id: group.id, title: group.title, probes };
    })
    .filter((bank) => bank.probes.length > 0);
  return { programs, banks, first };
}

/** The readout under the board: "Contact 4 of 9" or "Open, no program lists it". */
export function contactLine(probe: Probe, programs: number): string {
  return probe.contacts.length > 0
    ? `Contact ${probe.contacts.length} of ${programs}`
    : "Open: no program in the catalogue lists it";
}
