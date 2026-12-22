/** Names a skill schedule and a project stack spell differently for the same thing. */
const ALIASES: Record<string, string> = { "drizzle orm": "drizzle" };

const norm = (name: string) => {
  const key = name.trim().toLowerCase();
  return ALIASES[key] ?? key;
};

/**
 * For each skill, which drawings (projects, in register order) list it in
 * their stack: the cross-reference a finish schedule keeps against the
 * sheets a finish is used on. Matches whole names, case aside.
 */
export function skillUse(
  skills: readonly string[],
  projects: readonly { slug: string; stack: readonly string[] }[]
): Map<string, boolean[]> {
  const stacks = projects.map((p) => new Set(p.stack.map(norm)));
  return new Map(
    skills.map((skill) => [skill, stacks.map((s) => s.has(norm(skill)))])
  );
}
