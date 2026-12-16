/**
 * The trim marks: four crop marks at the corners of the viewport and a
 * hairline down the right edge that fills as the page is read. Decoration
 * only; the rail needs scroll-driven animation and hides without it.
 */
export function Frame() {
  return (
    <div aria-hidden data-print="hide">
      <i className="crop" data-at="tl" />
      <i className="crop" data-at="tr" />
      <i className="crop" data-at="bl" />
      <i className="crop" data-at="br" />
      <i className="rail" />
    </div>
  );
}
