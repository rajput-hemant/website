import type * as React from "react";
import { Pull } from "@/flavors/broadside/components/interaction/pull";

/**
 * A specimen's proof on the press bed: the proof lies face up over the
 * type that printed it, and the roller parked at its edge draws it back
 * (drag, or the slider's keys), lifting the sheet off to show the forme
 * beneath, the same picture cut in reverse and inked. Laid down, it is
 * the specimen's poster as before; the forme is a mirror of it, so both
 * are real. On bone the proof is pulled in solid black on bone stock, and
 * by either light the roller leaves a wet edge of ink where it stands. On
 * paper and with no script, the proof lies down.
 */
export function Forme({
  title,
  year,
  number,
  children,
}: {
  title: string;
  year: number;
  /** The specimen's number on the sheet, "01". */
  number: string;
  /** The poster: printed twice, on the proof and, mirrored, as the type. */
  children: React.ReactNode;
}) {
  return (
    <figure className="forme">
      <Pull axis="x" initial={1} say="proof" className="forme-press">
        <div data-pull-run className="forme-bed">
          <div aria-hidden className="forme-type">
            <div className="forme-mirror">
              {children}
              <span className="forme-slug">
                {number} {title} {year}
              </span>
            </div>
          </div>
          <div className="forme-sheet">
            <div data-pull-grab className="forme-proof">
              {children}
              <span aria-hidden className="forme-slug">
                {number} {title} {year}
              </span>
            </div>
            <span aria-hidden className="forme-wet" />
          </div>
          <div
            role="slider"
            tabIndex={0}
            data-pull-handle
            data-pull-grab
            aria-label={`Lift the proof of ${title} off its type`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={100}
            aria-valuetext="The proof lies on its forme"
            aria-orientation="horizontal"
            className="forme-roller"
          />
        </div>
      </Pull>
      <figcaption className="mt-5 meta">
        Proof {number}.
        <span data-print="hide">
          {" "}
          Draw the roller back to lift it off the type that printed it.
        </span>
      </figcaption>
    </figure>
  );
}
