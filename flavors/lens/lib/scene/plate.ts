import {
  indexForm,
  indexGlass,
  type Form,
  type Glass,
} from "@/flavors/lens/lib/optics";

/**
 * The plate in the DOM is the scene's only input for what to show: it
 * carries the lens's form and glass as data attributes, and the world reads
 * them (and photographs the plate's type) whenever the plate changes. These
 * encode and parse those attributes; anything malformed falls back to the
 * index plate, so a bad attribute never breaks the scene.
 */

const round = (n: number) => String(Math.round(n * 1000) / 1000);

export function encodeForm(form: Form): string {
  return [form.sides, form.round, form.depth, form.crown, form.twist]
    .map(round)
    .join(" ");
}

const numbers = (value: string | null | undefined, count: number) => {
  if (!value) return null;
  const parts = value.trim().split(/\s+/).map(Number);
  if (parts.length !== count || parts.some((n) => !Number.isFinite(n))) {
    return null;
  }
  return parts;
};

export function parseForm(value: string | null | undefined): Form {
  const n = numbers(value, 5);
  if (!n) return indexForm;
  const [sides = 6, roundness = 0, depth = 0.5, crown = 0.5, twist = 0] = n;
  return {
    sides: Math.max(0, Math.min(12, Math.round(sides))),
    round: Math.max(0, Math.min(1, roundness)),
    depth: Math.max(0.2, Math.min(1, depth)),
    crown: Math.max(0, Math.min(1, crown)),
    twist: Math.max(-1, Math.min(1, twist)),
  };
}

export function encodeGlass(glass: Glass): string {
  return [glass.nC, glass.nd, glass.nF].map(String).join(" ");
}

/** The three indices the shader needs, C, d and F. */
export type Indices = { nC: number; nd: number; nF: number };

export function parseGlass(value: string | null | undefined): Indices {
  const n = numbers(value, 3);
  if (!n) return indexGlass;
  const [nC = 1.5, nd = 1.5, nF = 1.5] = n;
  if (nC < 1 || nd < 1 || nF < 1 || nC > 3 || nd > 3 || nF > 3) {
    return indexGlass;
  }
  return { nC, nd, nF };
}

/** Whether two forms are the same cut, so a repeat selection does not re-form. */
export const sameForm = (a: Form, b: Form) => encodeForm(a) === encodeForm(b);

/**
 * The title's size on the plate, in container-width units: long titles get
 * smaller so every title stays on one line inside the plate.
 */
export function titleFit(title: string): number {
  const chars = Math.max(4, [...title].length);
  return Math.round(Math.min(26, 152 / chars) * 10) / 10;
}

/** What one plate shows: its micro type, its title, and the glass it is seen through. */
export type PlateView = {
  /** The scene item id that selects it, or the page's own id. */
  id: string;
  /** Top left, e.g. "Plate 04 / 09". */
  kicker: string;
  /** Top right: the glass readout. */
  readout: string;
  /** The one line of large type the glass refracts. */
  title: string;
  /** Bottom left and right. */
  left: string;
  right: string;
  /** `encodeForm` and `encodeGlass`, for the scene. */
  form: string;
  glass: string;
};
