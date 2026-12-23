import type { ElementSource, KnownStatus } from "./elements";

/** What a role lends the register's mobile. */
export type RoleSource = {
  id: string;
  company: string;
  startDate: string;
  endDate?: string | undefined;
  employmentType: string;
};

/** Months from a `YYYY-MM...` date, or null when it does not read as one. */
function monthOf(date: string | undefined): number | null {
  const match = /^(\d{4})-(\d{2})/.exec(date ?? "");
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  return month >= 1 && month <= 12 ? year * 12 + month - 1 : null;
}

/**
 * The paint a role hangs in: red while it runs, blue for a full-time role
 * that ended, yellow for part-time, contract or freelance work.
 */
export function rolePaint(role: RoleSource): KnownStatus {
  if (!role.endDate) return "active";
  return role.employmentType === "full-time" ? "maintained" : "wip";
}

/**
 * Every role as a sheet for the mobile, oldest first (catalogue order, so
 * `01` is the first role): its area is its length in years, its outline is
 * cut from its id, its paint from {@link rolePaint}. `now` is the month a
 * running role is counted to, as `YYYY-MM`.
 */
export function roleSources(
  roles: readonly RoleSource[],
  now: string
): ElementSource[] {
  const today = monthOf(now);
  return [...roles]
    .map((role) => {
      const start = monthOf(role.startDate);
      const end = role.endDate ? monthOf(role.endDate) : today;
      const months =
        start !== null && end !== null ? Math.max(1, end - start + 1) : 1;
      return {
        start: start ?? 0,
        source: {
          slug: role.id,
          name: role.company,
          status: rolePaint(role),
          year: start !== null ? Math.floor(start / 12) : null,
          span: months / 12,
        },
      };
    })
    .sort((a, b) => a.start - b.start)
    .map((entry) => entry.source);
}
