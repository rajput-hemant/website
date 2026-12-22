export type StackCount = { name: string; count: number };

/** Stacks shared by at least two projects, most used first: the ones worth filtering by. */
export function sharedStacks(
  projects: readonly { stack: readonly string[] }[]
): StackCount[] {
  const counts = new Map<string, number>();
  for (const project of projects)
    for (const name of new Set(project.stack))
      counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts]
    .filter(([, count]) => count > 1)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
