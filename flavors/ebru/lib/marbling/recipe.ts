import type { Op } from "./marble";
import type { Sheet } from "./sheet";

/** The four movements of a sheet's making, after the clean bath. */
export type StepKind = "skim" | "ground" | "colours" | "comb" | "pull";

/**
 * One step of a sheet's recipe: what the marbler does, how many of the
 * sheet's operations are in the bath once it is done (`upTo`), and a line
 * on it read from the sheet itself (never from anything else).
 */
export type RecipeStep = {
  kind: StepKind;
  title: string;
  /** The sheet's operations made once this step is done. */
  upTo: number;
  /** How many operations this step adds. */
  adds: number;
  line: string;
};

const isDrop = (op: Op | undefined) => op?.kind === "drop";

/** How many leading drops share the first drop's ink: the ground. */
export function groundDrops(ops: readonly Op[]): number {
  const first = ops[0];
  if (!first || first.kind !== "drop") return 0;
  let n = 0;
  for (const op of ops) {
    if (op.kind !== "drop" || op.ink !== first.ink) break;
    n++;
  }
  return n;
}

/** Where the drops end and the tools begin. */
export function dropsEnd(ops: readonly Op[]): number {
  let n = 0;
  while (n < ops.length && isDrop(ops[n])) n++;
  return n;
}

const floats = (s: Pick<Sheet, "family">) =>
  s.family === "suminagashi" || s.family === "nest";

const listed = (names: readonly string[]) =>
  names.length <= 1
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1) ?? ""}`;

/**
 * The sheet's recipe: skim the size, throw the ground, drop the colours,
 * draw the comb (or stir, for floating ink), pull the sheet. Each step's
 * `upTo` is where the bath holds once it is done, so a reader at that step
 * sees exactly that much of the sheet made.
 */
export function recipeOf(
  sheet: Pick<
    Sheet,
    "ops" | "inks" | "paper" | "family" | "passes" | "pitch" | "drops"
  >
): RecipeStep[] {
  const count = sheet.ops.length;
  const ground = Math.min(count, groundDrops(sheet.ops));
  const drops = Math.max(ground, Math.min(count, dropsEnd(sheet.ops)));
  const groundInk = sheet.inks[0]?.name ?? "the first pot";
  const colours = sheet.inks.slice(1).map((ink) => ink.name.toLowerCase());
  const tools = count - drops;
  const stir = floats(sheet);
  const toolLine =
    tools === 0
      ? "No comb: a stone is left as it was thrown."
      : stir
        ? `${sheet.passes} ${sheet.passes === 1 ? "stir" : "stirs"} of the stylus and a breath across the bath: the rings turn and lean.`
        : `${sheet.passes} ${sheet.passes === 1 ? "pass" : "passes"} of the rake${sheet.pitch !== null ? `, tines ${sheet.pitch} mm apart` : ""}.`;
  return [
    {
      kind: "skim",
      title: "Skim the size",
      upTo: 0,
      adds: 0,
      line: `A clean bath of size, and a sheet of ${sheet.paper.name.toLowerCase()} alumed and waiting.`,
    },
    {
      kind: "ground",
      title: stir ? "Touch the first ring" : "Throw the ground",
      upTo: ground,
      adds: ground,
      line: `${ground} ${ground === 1 ? "drop" : "drops"} of ${groundInk.toLowerCase()}, spread to the walls.`,
    },
    {
      kind: "colours",
      title: stir ? "Ring inside ring" : "Drop the colours",
      upTo: drops,
      adds: drops - ground,
      line:
        colours.length > 0
          ? `${drops - ground} more drops from ${colours.length} ${colours.length === 1 ? "pot" : "pots"}: ${listed(colours)}.`
          : `${drops - ground} more drops.`,
    },
    {
      kind: "comb",
      title: stir ? "Stir and breathe" : "Draw the comb",
      upTo: count,
      adds: tools,
      line: toolLine,
    },
    {
      kind: "pull",
      title: "Pull the sheet",
      upTo: count,
      adds: 0,
      line: "Lay the paper on the size, lift it with the pattern, hang it to dry.",
    },
  ];
}
