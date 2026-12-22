import Link from "next/link";
import type { SheetData } from "@/flavors/herbarium/lib/herbarium";
import type { Couplet, KeyLead } from "@/flavors/herbarium/lib/key";
import { depthOf } from "@/flavors/herbarium/lib/key-data";
import { cssVars } from "@/flavors/herbarium/lib/utils";

const SIDES: readonly ("a" | "b")[] = ["a", "b"];

/**
 * The whole key as a flora prints it: an indented list of couplets, each
 * lead ending in a run of leader dots and either the couplet to go to or
 * the specimen it names. It reads without any script, prints, and is where
 * the interactive key above takes its words from.
 */
export function PrintedKey({
  couplets,
  sheets,
}: {
  couplets: readonly Couplet[];
  sheets: readonly SheetData[];
}) {
  const bySlug = new Map(sheets.map((sheet) => [sheet.slug, sheet]));
  const end = (lead: KeyLead) => {
    if (lead.to !== null) {
      return (
        <a href={`#couplet-${lead.to}`} className="key-line__to">
          <span className="sr-only">go to couplet </span>
          {lead.to}
        </a>
      );
    }
    const sheet = lead.slugs[0] ? bySlug.get(lead.slugs[0]) : undefined;
    if (!sheet) return null;
    return (
      <Link href={`/projects/${sheet.slug}`} className="key-line__end">
        <span className="binomial">
          {sheet.genus} {sheet.epithet}
        </span>{" "}
        <span className="text-soft">({sheet.name})</span>
      </Link>
    );
  };

  return (
    <ol className="printed-key">
      {couplets.map((couplet) => (
        <li
          key={couplet.n}
          id={`couplet-${couplet.n}`}
          className="printed-key__couplet"
          style={cssVars({ "--depth": String(depthOf(couplets, couplet.n)) })}
        >
          {SIDES.map((side) => {
            const lead = couplet[side];
            return (
              <p key={side} className="key-line">
                <span className="key-line__no figures">
                  {side === "a" ? couplet.n : ""}
                  {side}.
                </span>
                <span className="key-line__text">
                  {lead.text}
                  <span className="key-line__gloss"> ({lead.gloss})</span>
                </span>
                <span aria-hidden className="key-line__dots" />
                {end(lead)}
              </p>
            );
          })}
        </li>
      ))}
    </ol>
  );
}
