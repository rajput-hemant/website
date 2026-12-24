/**
 * One cabinet, one state: the instruments on different pages share what
 * the reader last did with them. A fork struck on the resume names its
 * group of skills, and the About pendulum, on the reader's next visit
 * there, hangs its bob at that group's notch. Kept for the tab's session
 * only (sessionStorage), and silently forgotten where storage is refused.
 */

const KEY = "hr.rd.cabinet";

type Cabinet = { group?: string };

function read(): Cabinet {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object" && "group" in parsed) {
      const { group } = parsed;
      return typeof group === "string" ? { group } : {};
    }
  } catch {
    // Storage refused or malformed: an empty cabinet.
  }
  return {};
}

/** A fork of group `id` was struck. */
export function strikeGroup(id: string) {
  try {
    window.sessionStorage.setItem(
      KEY,
      JSON.stringify({ ...read(), group: id })
    );
  } catch {
    // Storage refused: the pendulum keeps its own setting.
  }
}

/** The group of the fork last struck this session, if any. */
export const struckGroup = (): string | null => read().group ?? null;
