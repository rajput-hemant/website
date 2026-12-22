import { toPlainText } from "@portabletext/toolkit";

import type { Experience, SkillGroup } from "@/lib/data/types";

import { byStart } from "./order";
import { kindFor, type Kind } from "./weave";

/**
 * About as a full weaving draft (docs/flavors/jacquard.md): the skills are the
 * warp, threaded on one shaft per group; the roles are the treadles; the
 * tie-up says which shafts each treadle lifts, and the treadling is the
 * roles in the order they were worked. The drawdown is what that loom would
 * weave: a role lifts every skill on a shaft it is tied to.
 *
 * A role is tied to a group when its own words (title, note, body,
 * highlights) name the group or one of its skills. Nothing is invented: a
 * role that names none is a treadle tied to nothing.
 */
export type ThreadingEnd = { skill: string; shaft: number; kind: Kind };

export type Treadle = {
  role: Experience;
  /** Shafts (group indices) this role's treadle lifts. */
  lifts: number[];
  /** Skills the role names, by end index. */
  named: number[];
};

export type LoomDraft = {
  shafts: SkillGroup[];
  ends: ThreadingEnd[];
  /** Roles oldest first: the order the treadles are pressed. */
  treadles: Treadle[];
  /** `drawdown[treadle][end]`: the end is lifted when that treadle is pressed. */
  drawdown: boolean[][];
};

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whether `text` names `term` as a whole word (or a whole name like "Next.js"). */
export function names(text: string, term: string): boolean {
  const t = term.trim();
  if (!t) return false;
  return new RegExp(`(^|[^\\w])${escape(t)}(?![\\w])`, "i").test(text);
}

function roleText(role: Experience): string {
  return [
    role.title,
    role.note ?? "",
    role.companyBlurb ?? "",
    toPlainText(role.body),
    ...role.highlights,
  ].join("\n");
}

/** Group titles name a whole shaft by their first word: "Frontend", "Databases" as "database". */
function groupTerms(group: SkillGroup): string[] {
  const title = group.title.toLowerCase();
  const singular = title.replace(/s$/, "");
  return [...new Set([title, singular])];
}

export function loomDraft(
  groups: readonly SkillGroup[],
  roles: readonly Experience[]
): LoomDraft {
  const shafts = groups.filter((group) => group.items.length > 0);
  const ends = shafts.flatMap((group, shaft) =>
    group.items.map((skill) => ({ skill, shaft, kind: kindFor(skill) }))
  );
  const treadles = byStart(roles).map((role) => {
    const text = roleText(role);
    const named = ends.flatMap((end, i) => (names(text, end.skill) ? [i] : []));
    const lifts = shafts.flatMap((group, shaft) =>
      groupTerms(group).some((term) => names(text, term)) ||
      named.some((i) => ends[i]?.shaft === shaft)
        ? [shaft]
        : []
    );
    return { role, lifts, named };
  });
  return {
    shafts,
    ends,
    treadles,
    drawdown: treadles.map((treadle) =>
      ends.map((end) => treadle.lifts.includes(end.shaft))
    ),
  };
}
