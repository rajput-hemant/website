import Link from "next/link";
import { TippedSheet } from "@/flavors/ebru/components/book/plates";
import type { Plate } from "@/flavors/ebru/lib/collection";
import { capital, pad2, plural } from "@/flavors/ebru/lib/collection";
import {
  FAMILIES,
  sampleNo,
  STATUS_READING,
  type Family,
} from "@/flavors/ebru/lib/marbling/sheet";

import { LeafHand } from "./leaf-hand";

/** The families in the book's order: the combed line, then the floated. */
const ORDER = Object.keys(FAMILIES).filter((k): k is Family => k in FAMILIES);

export type PatternLeaf = { family: Family; plates: Plate[] };

/** The patterns the samples were pulled in, a leaf each, in the book's order. */
export function patternLeaves(plates: readonly Plate[]): PatternLeaf[] {
  return ORDER.map((family) => ({
    family,
    plates: plates.filter((p) => p.sheet.family === family),
  })).filter((leaf) => leaf.plates.length > 0);
}

function Leaf({ leaf, n, of }: { leaf: PatternLeaf; n: number; of: number }) {
  const info = FAMILIES[leaf.family];
  const [first] = leaf.plates;
  const statuses = [...new Set(leaf.plates.map((p) => p.sheet.status))];
  return (
    <article aria-labelledby={`leaf-${leaf.family}`} className="eb-pb-page">
      {first ? <TippedSheet plate={first} className="eb-pb-plate" /> : null}
      <div className="eb-pb-text">
        <p className="label">
          Leaf {pad2(n)} of {pad2(of)} · {plural(leaf.plates.length, "sample")}
        </p>
        <h3
          id={`leaf-${leaf.family}`}
          className="mt-3 text-h2 font-normal italic"
        >
          {info.name}
        </h3>
        <p className="mt-3 max-w-[40ch] text-soft">{info.gloss}</p>
        {statuses.map((status) => (
          <p key={status} className="mt-2 caption text-sm text-soft italic">
            {STATUS_READING[status] ?? ""}
          </p>
        ))}
        <ul aria-label={`Pulled in ${info.name}`} className="eb-pb-samples">
          {leaf.plates.map((plate) => (
            <li key={plate.sheet.slug}>
              <Link href={plate.href} draggable={false}>
                <span className="eb-numbers">
                  No. {sampleNo(plate.sheet.index)}
                </span>{" "}
                {plate.sheet.name || "Untitled"}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

/**
 * The pattern book on the trial board: every pattern the samples were
 * pulled in, a leaf each, the first sample of it tipped in beside what
 * the pattern is and the samples pulled in it. The leaves are bound at
 * the left and turned by hand (`leaf-hand.tsx`): a sideways drag on the
 * leaf, the buttons, or a pattern's ribbon. Drawn from the projects, so a
 * pattern no project has is left out of the book.
 */
export function PatternBook({ plates }: { plates: readonly Plate[] }) {
  const leaves = patternLeaves(plates);
  if (leaves.length === 0) return null;
  return (
    <section aria-labelledby="pattern-book-heading" className="eb-pbook-wrap">
      <div className="grid gap-x-12 gap-y-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
        <div>
          <p className="label">The pattern book</p>
          <h2 id="pattern-book-heading" className="mt-3 text-h2">
            Every pattern in the book, tried
          </h2>
        </div>
        <p className="max-w-[46ch] text-soft">
          {capital(plural(leaves.length, "pattern"))} the samples are pulled in,
          a leaf each, with the samples it made.{" "}
          <span data-print="hide">Turn a leaf by drawing it aside.</span>
        </p>
      </div>
      <LeafHand
        titles={leaves.map((leaf) => FAMILIES[leaf.family].name)}
        leaves={leaves.map((leaf, i) => (
          <Leaf key={leaf.family} leaf={leaf} n={i + 1} of={leaves.length} />
        ))}
      />
    </section>
  );
}
