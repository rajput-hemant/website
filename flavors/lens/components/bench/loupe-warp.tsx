import { CLEAR, GLASS_MAG } from "@/flavors/lens/lib/scene/aperture";

/**
 * The drawn glass's one continuous bend, as an SVG filter on the loupe.
 *
 * The loupe's copy of the plate is magnified evenly (by `GLASS_MAG`) about
 * the glass's centre. Inside the clear aperture the filter leaves it so,
 * pixel for pixel. From the aperture out to the edge it reads the copy
 * further and further out, along the radius, until at the edge it reads
 * the plate at its own size, where the plate beyond the glass takes over.
 * So the magnification falls smoothly from `GLASS_MAG` to 1 across the
 * rim, as the live glass's does where its surface turns away: a line of
 * type carried under the edge is pressed together there, never cut,
 * dropped or doubled.
 *
 * The bend is a displacement map built from three images: a ramp across
 * (red), a ramp down (green) and the rim's profile (a smoothstep from the
 * clear aperture to the glass's own outline, grey). Composited, each pixel's red and
 * green say how far out along its radius to read: `0.5 + 0.5 * u * s(ρ)`,
 * with `u` the pixel's offset from the centre in half-widths and `s` the
 * profile, so the reading point is `r * (1 + (GLASS_MAG - 1) * s(ρ))`.
 * Everything is in the loupe's own box (objectBoundingBox), so one filter
 * fits any glass at any size, and the profile follows the glass's own
 * outline as the poster draws it, so the plate meets itself at the edge.
 */

/** A share of the box to four places, without the leading zero. */
const short = (v: number) =>
  String(Math.round(v * 1e4) / 1e4).replace(/^(-?)0\./, "$1.");

/** The rim's profile at `t` of the way from the clear aperture to the edge. */
const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * An SVG image as a `data:` URL, escaping only what a URL or an attribute
 * needs: escaping it all would treble its size.
 */
export const svg = (body: string) =>
  `data:image/svg+xml,${`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" preserveAspectRatio="none" width="64" height="64">${body}</svg>`.replace(
    /[%#<>"]/g,
    encodeURIComponent
  )}`;

const ramp = (x2: number, y2: number, color: string) =>
  svg(
    `<linearGradient id="g" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="${color}"/></linearGradient><rect width="1" height="1" fill="url(#g)"/>`
  );

/** The ramp across, in red. */
const ACROSS = ramp(1, 0, "#f00");
/** The ramp down, in green. */
const DOWN = ramp(0, 1, "#0f0");
/** Bands in the drawn profile, which a blur then melts into one slope. */
const BANDS = 24;

/**
 * The profile for one glass: black inside `from` of its outline (its
 * clear aperture, by default), rising smoothly to white at the outline
 * itself (and white beyond), whatever its shape. `outline` is the glass's silhouette in its box, 0 to 1 across and
 * down. The outline is drawn once and stamped smaller toward the centre,
 * band by band, then blurred a band's width so the steps melt.
 */
export function profileImage(
  outline: readonly [number, number][],
  from = CLEAR
): string {
  const d =
    outline
      .map(([x, y], i) => `${i ? "L" : "M"}${short(x)} ${short(y)}`)
      .join("") + "Z";
  const band = (1 - from) / BANDS;
  // The outline, centred on the box's middle (`c`), is stamped at each
  // band's scale about that middle.
  const stamps = Array.from({ length: BANDS + 1 }, (_, i) => {
    // From the outline in: band i spans scales 1 - i*band to 1 - (i+1)*band.
    // The outermost band is white, so the softening blur cannot pull the
    // profile under 1 at the outline itself, where the plate must meet.
    const k = 1 - i * band;
    const grey =
      i === BANDS ? 0 : Math.round(smooth(1 - i / (BANDS - 1)) * 255);
    const hex = grey.toString(16).padStart(2, "0");
    return `<use href="#c" fill="#${hex}${hex}${hex}" transform="scale(${short(k)})"/>`;
  }).join("");
  return svg(
    `<defs><path id="o" d="${d}"/><g id="c" transform="translate(-.5 -.5)"><use href="#o"/></g><filter id="b" x="-.1" y="-.1" width="1.2" height="1.2"><feGaussianBlur stdDeviation="${short(band * 0.6)}"/></filter></defs><rect width="1" height="1" fill="#fff"/><g filter="url(#b)"><g transform="translate(.5 .5)">${stamps}</g></g>`
  );
}

/** How far past the loupe's box the filter may read: the edge reads `GLASS_MAG` out. */
const REACH = (GLASS_MAG - 1) / 2 + 0.02;

/**
 * The rim's softening, as a share of the glass's height (about two pixels
 * on a desktop glass), where the rim presses the plate hardest.
 */
const SOFT = 0.003;

/**
 * How much of the softened copy the rim shows, by the profile: none over
 * the clear aperture, all of it mid rim, where the plate is pressed
 * hardest, and none again at the outline, where the plate is at its own
 * size and must meet the sharp plate beyond the glass in weight.
 */
const RIM_SOFT = "0 0.8 1 1 1 0.8 0";

/**
 * Carried, the glass no longer holds the title clear: like the live one,
 * whose face then magnifies by how squarely it meets the eye, it eases
 * down from this share of its outline, so the slope is gentle and a word
 * crossing the rim is only pressed, not crushed.
 */
export const CARRIED_FROM = 0.6;

/**
 * The warp for one glass at rest (`id`), even over the clear aperture. The
 * wider, gentler one for a carried glass (`${id}-carried`) is made from it
 * the first time the glass is picked up (`carried-warp.ts`): served too, it
 * would double every bench's weight.
 */
export function LoupeWarp({
  id,
  outline,
  stretch = 1,
  deferred = false,
}: {
  id: string;
  /** The glass's silhouette in its (square) box, 0 to 1 across and down. */
  outline: readonly [number, number][];
  /** The glass's width over its height: the box is that many heights tall. */
  stretch?: number;
  /**
   * Leave the profile out of the page: the client draws it from the loupe's
   * outline on hydration (`carried-warp.ts`). For the 404, whose bench is
   * in every page's data: until then the loupe magnifies evenly to its
   * edge, as a plain loupe does, with the title well inside it.
   */
  deferred?: boolean;
}) {
  return (
    <svg aria-hidden focusable="false" className="loupe-warp-defs">
      <WarpFilter
        id={id}
        profile={deferred ? null : profileImage(outline)}
        soft={Math.round((SOFT / stretch) * 1e5) / 1e5}
      />
    </svg>
  );
}

function WarpFilter({
  id,
  profile,
  soft,
}: {
  id: string;
  profile: string | null;
  soft: number;
}) {
  return (
    <filter
      id={id}
      data-warp=""
      filterUnits="objectBoundingBox"
      primitiveUnits="objectBoundingBox"
      x={-REACH}
      y={-REACH}
      width={1 + 2 * REACH}
      height={1 + 2 * REACH}
      colorInterpolationFilters="sRGB"
    >
      <feImage
        href={ACROSS}
        x="0"
        y="0"
        width="1"
        height="1"
        preserveAspectRatio="none"
        result="across"
      />
      <feImage
        href={DOWN}
        x="0"
        y="0"
        width="1"
        height="1"
        preserveAspectRatio="none"
        result="down"
      />
      <feComposite
        in="across"
        in2="down"
        operator="arithmetic"
        k2="1"
        k3="1"
        x="0"
        y="0"
        width="1"
        height="1"
        result="ramp"
      />
      <feImage
        data-profile=""
        {...(profile ? { href: profile } : {})}
        x="0"
        y="0"
        width="1"
        height="1"
        preserveAspectRatio="none"
        result="profile"
      />
      {/* 0.5 + (ramp - 0.5) * profile, in each channel; alpha stays 1. */}
      <feComposite
        in="ramp"
        in2="profile"
        operator="arithmetic"
        k1="1"
        k3="-0.5"
        k4="0.5"
        x="0"
        y="0"
        width="1"
        height="1"
        result="map"
      />
      {/* At the edge (u = 1, s = 1) read GLASS_MAG - 1 half-widths out. */}
      <feDisplacementMap
        in="SourceGraphic"
        in2="map"
        scale={GLASS_MAG - 1}
        xChannelSelector="R"
        yChannelSelector="G"
        result="sharp"
      />
      {/* Across the rim the plate is pressed together, so a stroke read
            there would break into dots: the rim reads a softened copy
            instead, most where it presses hardest, like the live rim's blur. */}
      <feGaussianBlur
        data-soft=""
        in="SourceGraphic"
        stdDeviation={soft}
        result="soft"
      />
      <feDisplacementMap
        in="soft"
        in2="map"
        scale={GLASS_MAG - 1}
        xChannelSelector="R"
        yChannelSelector="G"
        result="pressed"
      />
      <feColorMatrix in="profile" type="luminanceToAlpha" result="depth" />
      <feComponentTransfer in="depth" result="rim">
        <feFuncA type="table" tableValues={RIM_SOFT} />
      </feComponentTransfer>
      <feComposite in="pressed" in2="rim" operator="in" result="edge" />
      <feMerge>
        <feMergeNode in="sharp" />
        <feMergeNode in="edge" />
      </feMerge>
    </filter>
  );
}
