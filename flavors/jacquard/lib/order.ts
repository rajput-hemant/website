import type { Experience } from "@/lib/data/types";

/** Roles oldest first by start date; ties keep the order given. */
export function byStart(roles: readonly Experience[]): Experience[] {
  return roles
    .map((role, i) => ({ role, i }))
    .sort(
      (a, b) => a.role.startDate.localeCompare(b.role.startDate) || a.i - b.i
    )
    .map(({ role }) => role);
}
