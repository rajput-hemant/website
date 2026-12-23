import { abbe, glasses } from "@/flavors/lens/lib/optics";

import { projectStatusLabels } from "@/lib/data/labels";
import type { ProjectStatus } from "@/lib/data/types";

/**
 * The glasses the plates are cut from, each drawn as the fan of colour a
 * prism of it throws: the fan's width is the glass's real dispersion
 * (nF minus nC), so the dense flint spreads widest and silica barely parts.
 */
export function Glasses({ statuses }: { statuses: readonly ProjectStatus[] }) {
  const widest = Math.max(
    ...statuses.map((status) => glasses[status].nF - glasses[status].nC)
  );
  return (
    <section
      aria-labelledby="glasses-heading"
      className="print-keep mx-auto max-w-[100rem] px-gutter pt-section"
    >
      <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div>
          <h2 id="glasses-heading" className="text-h2">
            The <em>glasses</em>
          </h2>
          <p className="mt-5 max-w-[38ch] text-soft">
            Each plate is cut from the glass that suits its state. Denser glass
            bends light harder and parts it into more colour; the lower the Abbe
            number V, the wider the fan.
          </p>
        </div>
        <dl className="grid content-start">
          {statuses.map((status) => {
            const glass = glasses[status];
            const spread = (glass.nF - glass.nC) / widest;
            return (
              <div
                key={status}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 border-t border-line py-5 last:border-b sm:grid-cols-[10rem_minmax(0,1fr)_9rem]"
              >
                <dt className="micro">{projectStatusLabels[status]}</dt>
                <dd className="col-span-2 sm:col-span-1 sm:col-start-2 sm:row-start-1">
                  <span className="block text-lead">{glass.name}</span>
                  <span className="block text-sm text-soft">
                    {glass.family}
                  </span>
                </dd>
                <dd className="col-start-2 row-start-1 grid justify-items-end gap-2 sm:col-start-3">
                  <Fan spread={spread} />
                  <span className="figure text-sm">
                    n {glass.nd.toFixed(3)} · V {abbe(glass).toFixed(1)}
                  </span>
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}

/** White light into a prism, three colours out, parted by `spread` (0 to 1). */
function Fan({ spread }: { spread: number }) {
  const out = (k: number) => (14 + k * spread * 10).toFixed(2);
  return (
    <svg aria-hidden viewBox="0 0 128 28" className="h-7 w-32 overflow-visible">
      <path d="M0 14H58" className="stroke-ink" strokeWidth="1" />
      <path
        d="M58 4L68 24H48Z"
        className="fill-ground stroke-line-strong"
        strokeWidth="1"
      />
      {[
        ["var(--color-red)", -1],
        ["var(--color-green)", 0],
        ["var(--color-violet)", 1],
      ].map(([colour, k]) => (
        <path
          key={String(k)}
          d={`M62 14L128 ${out(Number(k))}`}
          style={{ stroke: String(colour) }}
          strokeWidth="1.25"
        />
      ))}
    </svg>
  );
}
