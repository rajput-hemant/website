import type { Education, Experience, Project } from "@/lib/data/types";
import { parseIsoDate } from "@/lib/format";

/** One negative on a strip in the sleeve: a school, a role begun or a project shot. */
export type SleeveFrame = {
  key: string;
  kind: "school" | "role" | "frame";
  title: string;
  detail: string;
  /** Where the frame opens: a role on /work, a project's page; a school opens nowhere. */
  href: string | null;
};

/** One pocket of the sleeve page: a period of life and the strip filed in it. */
export type SleeveStrip = {
  /** The period written in pen on the pocket: `2019 to 2023`, `2024`. */
  period: string;
  /** What the pocket holds, in words, from the data. */
  note: string;
  frames: SleeveFrame[];
};

const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

/**
 * The about page as a negative sleeve page, filed oldest first: one pocket
 * for the schooling, then one per year with the roles begun and the
 * projects shot that year. Every frame and every note comes from the data.
 */
export function sleevePage(
  education: readonly Education[],
  experience: readonly Experience[],
  projects: readonly Project[]
): SleeveStrip[] {
  const strips: SleeveStrip[] = [];
  if (education.length > 0) {
    const from = Math.min(...education.map((e) => e.startYear ?? e.endYear));
    const to = Math.max(...education.map((e) => e.endYear));
    strips.push({
      period: from === to ? String(to) : `${from} to ${to}`,
      note: plural(education.length, "school"),
      frames: [...education]
        .sort((a, b) => a.endYear - b.endYear)
        .map((entry) => ({
          key: `school-${entry.id}`,
          kind: "school",
          title: entry.degree,
          detail: entry.institution,
          href: null,
        })),
    });
  }

  const years = new Map<number, { roles: Experience[]; shots: Project[] }>();
  const at = (year: number) => {
    const entry = years.get(year) ?? { roles: [], shots: [] };
    years.set(year, entry);
    return entry;
  };
  for (const role of experience) at(parseIsoDate(role.startDate).year).roles.push(role);
  for (const project of projects) {
    if (project.year !== null) at(project.year).shots.push(project);
  }

  for (const year of [...years.keys()].sort((a, b) => a - b)) {
    const { roles, shots } = at(year);
    const notes = [
      roles.length ? `${plural(roles.length, "role")} begun` : "",
      shots.length ? `${plural(shots.length, "frame")} shot` : "",
    ].filter(Boolean);
    strips.push({
      period: String(year),
      note: notes.join(", "),
      frames: [
        ...[...roles]
          .sort((a, b) => a.startDate.localeCompare(b.startDate))
          .map(
            (role): SleeveFrame => ({
              key: `role-${role.id}`,
              kind: "role",
              title: role.company,
              detail: role.title,
              href: `/work#${role.id}`,
            })
          ),
        ...shots.map(
          (project): SleeveFrame => ({
            key: `frame-${project.slug}`,
            kind: "frame",
            title: project.name,
            detail: project.tagline,
            href: `/projects/${project.slug}`,
          })
        ),
      ],
    });
  }
  return strips;
}
