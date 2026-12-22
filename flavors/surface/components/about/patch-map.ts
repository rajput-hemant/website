import { blockText } from "@/lib/data/sections";
import type { Experience, Project, SkillGroup } from "@/lib/data/types";

/** One lamp on the patch bay's output side: a project or a role. */
export type PatchOutput = {
  id: string;
  kind: "project" | "role";
  label: string;
  /** A second line: the project's tagline or the role's title. */
  detail: string;
  href: string;
};

export type PatchMap = {
  groups: { id: string; title: string; jacks: string[] }[];
  outputs: PatchOutput[];
  /** For each jack (skills in group order, flattened), the outputs it lights. */
  lights: number[][];
};

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Whether `text` names `skill` as a word of its own. Short names (Go, Bun)
 * must match their case, so ordinary words never light them; longer ones
 * match in any case.
 */
export function mentions(text: string, skill: string): boolean {
  const name = skill.trim();
  if (!name) return false;
  const flags = name.length > 3 ? "i" : "";
  return new RegExp(`(^|[^\\w.+#/-])${escape(name)}(?![\\w+#])`, flags).test(
    text
  );
}

const roleText = (role: Experience) =>
  [
    role.title,
    role.companyBlurb ?? "",
    role.note ?? "",
    ...role.highlights,
    ...role.body.map(blockText),
  ].join("\n");

/**
 * The back panel's wiring, worked out on the server from the content: a
 * skill lights a project that lists it in its stack, and a role whose own
 * words name it. Nothing is lit that the content does not say.
 */
export function patchMap(
  skills: readonly SkillGroup[],
  projects: readonly Project[],
  roles: readonly Experience[]
): PatchMap {
  const outputs: PatchOutput[] = [
    ...projects.map((project): PatchOutput => ({
      id: project.slug,
      kind: "project",
      label: project.name,
      detail: project.tagline,
      href: `/projects/${project.slug}`,
    })),
    ...roles.map((role): PatchOutput => ({
      id: role.id,
      kind: "role",
      label: role.company,
      detail: role.title,
      href: `/work#${role.id}`,
    })),
  ];
  const stacks = projects.map((project) =>
    project.stack.map((item) => item.trim().toLowerCase())
  );
  const texts = roles.map(roleText);
  const lights: number[][] = [];
  for (const group of skills) {
    for (const skill of group.items) {
      const key = skill.trim().toLowerCase();
      const lit: number[] = [];
      stacks.forEach((stack, i) => {
        if (stack.includes(key)) lit.push(i);
      });
      texts.forEach((text, i) => {
        if (mentions(text, skill)) lit.push(projects.length + i);
      });
      lights.push(lit);
    }
  }
  return {
    groups: skills.map((group) => ({
      id: group.id,
      title: group.title,
      jacks: [...group.items],
    })),
    outputs,
    lights,
  };
}
