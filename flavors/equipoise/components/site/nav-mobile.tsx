/**
 * The small mobile in the header's corner: its four sheets are the four
 * primary pages, and it tilts toward the page you are on (and, under a
 * pointer, toward the page you point at), then swings to rest. Drawn, not
 * rendered: CSS reads the nav's `aria-current` and `:hover` through `:has`
 * (styles.css `.eq-navmobile`), so it needs no script. Decoration only;
 * the links beside it are the nav.
 */
export function NavMobile() {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 80 46"
      className="eq-navmobile h-[2.375rem] w-auto shrink-0 overflow-visible"
    >
      <path className="nm-wire" d="M40 -12 V6" />
      <g className="nm-root">
        <path className="nm-arm" d="M15 9.5 Q40 4.5 65 8.5" />
        <path className="nm-wire" d="M15 9.5 V17 M65 8.5 V19" />
        <g className="nm-l">
          <path className="nm-arm" d="M4 18 Q15 15.5 29 17" />
          <path className="nm-wire" d="M4 18 V24 M29 17 V25" />
          <circle
            className="nm-sheet"
            data-page="projects"
            cx="4"
            cy="29"
            r="5"
          />
          <circle className="nm-sheet" data-page="work" cx="29" cy="29" r="4" />
        </g>
        <g className="nm-r">
          <path className="nm-arm" d="M52 20 Q65 17.5 77 19.5" />
          <path className="nm-wire" d="M52 20 V30 M77 19.5 V25" />
          <circle className="nm-sheet" data-page="lab" cx="52" cy="34" r="4" />
          <circle
            className="nm-sheet"
            data-page="about"
            cx="77"
            cy="30"
            r="5"
          />
        </g>
      </g>
    </svg>
  );
}
