import { toPlainText } from "@portabletext/toolkit";

import type { Experience, Project, SkillGroup } from "@/lib/data/types";

import type { Flight } from "./flight";

/**
 * Qualifications cross-referenced with the flight: a system is "flown" when
 * a mission carried it (in its stack) or a phase's briefing names it. Pure,
 * for the dossier's lamps and the tests.
 */

export type Use = { code: string; name: string; href: string };
export type Qualification = { name: string; uses: Use[] };
export type QualificationGroup = {
  id: string;
  title: string;
  items: Qualification[];
};

/** `Next.js` and `next`, `Drizzle ORM` and `Drizzle`, read as one system. */
export const systemKey = (name: string) =>
  name
    .toLowerCase()
    .replace(/\.js$|\s+orm$/, "")
    .replace(/[^a-z0-9+#]/g, "");

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function qualifications(
  skills: readonly SkillGroup[],
  projects: readonly Project[],
  experience: readonly Experience[],
  flight: Flight,
  codes: ReadonlyMap<string, string>
): QualificationGroup[] {
  const phaseOf = new Map(flight.phases.map((p) => [p.id, p]));
  const roleText = experience.map((role) => ({
    role,
    text: [
      role.title,
      role.note ?? "",
      toPlainText(role.body),
      ...role.highlights,
    ].join(" "),
  }));
  return skills.map((group) => ({
    id: group.id,
    title: group.title,
    items: group.items.map((name) => {
      const key = systemKey(name);
      const missions: Use[] = projects
        .filter((p) => p.stack.some((tech) => systemKey(tech) === key))
        .map((p) => ({
          code: codes.get(p.id) ?? p.slug,
          name: p.name,
          href: `/projects/${p.slug}`,
        }));
      // Briefings name a system in passing; only names of three letters or
      // more, matched whole and in their own case, so "Go" never reads "go".
      const word =
        name.length >= 3
          ? new RegExp(`(^|[^A-Za-z0-9])${escape(name)}($|[^A-Za-z0-9])`)
          : null;
      const phases: Use[] = word
        ? roleText
            .filter(({ text }) => word.test(text))
            .map(({ role }) => ({
              code: phaseOf.get(role.id)?.code ?? "",
              name: role.company,
              href: `/work#${role.id}`,
            }))
        : [];
      return { name, uses: [...missions, ...phases] };
    }),
  }));
}
