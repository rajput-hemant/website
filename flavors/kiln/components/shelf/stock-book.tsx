import { catalogueNo, type Piece } from "@/flavors/kiln/lib/catalogue";

const volume = (ml: number) =>
  ml >= 1000 ? `${(ml / 1000).toFixed(1)} l` : `${ml} ml`;

/**
 * The stock book: every piece on the shelf as one ruled line of
 * measurements, as a studio keeps them for a sale. Every figure is measured
 * from the generated section or counted from the data.
 */
export function StockBook({ pieces }: { pieces: readonly Piece[] }) {
  return (
    <section aria-labelledby="stock-heading" className="min-w-0">
      <h2 id="stock-heading" className="label">
        The stock book <span aria-hidden>·</span> measured from each section
      </h2>
      {/* Focusable, so a narrow screen can scroll the table by keyboard. */}
      <p aria-hidden className="mt-1 text-sm text-soft md:hidden">
        Swipe sideways for every figure <span className="text-accent">→</span>
      </p>
      <div
        className="stock-scroll mt-4 overflow-x-auto"
        tabIndex={0}
        role="region"
        aria-label="Every lot as a table, scrolls sideways"
      >
        <table className="w-full min-w-[40rem] border-collapse text-sm">
          <thead>
            <tr className="border-b border-line-strong text-left">
              <th scope="col" className="py-2 pr-3 label">
                Lot
              </th>
              <th scope="col" className="py-2 pr-3 label">
                Piece
              </th>
              <th scope="col" className="py-2 pr-3 label">
                Clay and glaze
              </th>
              <th scope="col" className="py-2 pr-3 label">
                Firing
              </th>
              <th scope="col" className="py-2 pr-3 text-right label">
                H mm
              </th>
              <th scope="col" className="py-2 pr-3 text-right label">
                Ø mm
              </th>
              <th scope="col" className="py-2 text-right label">
                Holds
              </th>
            </tr>
          </thead>
          <tbody>
            {pieces.map((piece) => (
              <tr key={piece.slug} className="border-b border-line">
                <td className="py-2.5 pr-3 label text-ink figures">
                  {catalogueNo(piece.n)}
                </td>
                <th scope="row" className="py-2.5 pr-3 text-left font-normal">
                  <span className="font-display text-[1.125rem] font-semibold">
                    {piece.name}
                  </span>
                  <span className="block text-soft">{piece.form}</span>
                </th>
                <td className="py-2.5 pr-3 text-soft">
                  {piece.clay}, {piece.glaze.toLowerCase()}
                </td>
                <td className="py-2.5 pr-3 text-soft">{piece.cone}</td>
                <td className="py-2.5 pr-3 text-right figures">
                  {piece.height}
                </td>
                <td className="py-2.5 pr-3 text-right figures">
                  {piece.diameter}
                </td>
                <td className="py-2.5 text-right figures">
                  {volume(piece.capacity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
