# Almanac

Last updated: 2026-12-23.

The Almanac edition (registry id `almanac`) presents the portfolio as a star atlas and its almanac. Every project is a named constellation on one night sky; the pages around the sky are set like the tables of a nautical almanac: catalogue designations, an ephemeris of roles, an epoch, fine double rules and tabular figures. In the light theme the sky is a printed atlas plate (ink on paper); in the dark theme it is the night sky itself. Nothing on a plate is drawn by hand: one pure generator (`lib/sky.ts`) makes the sky from the data, and both the live scene and the static plate draw from it.

| Almanac convention | Carries                                                                                             |
| ------------------ | --------------------------------------------------------------------------------------------------- |
| Constellation      | One per project, in catalogue order, with a unique three-letter abbreviation and designation `C 01` |
| Stars              | One per stack item, lettered alpha, beta, gamma by brightness; an empty stack gives one star        |
| Magnitude          | From status: active (Rising) brightest, then maintained (Fixed), in progress (Nova), archived (Set) |
| Right ascension    | From the start year: one slot of the 24 hours per year, undated projects in a last slot             |
| Declination        | A band per status (risen figures stand high, set ones below the equator), with seeded jitter        |
| Ephemeris          | One row per role: rising, setting, months above the horizon (`transit`)                             |
| Visibility chart   | Each role as a band across the years it was up, this year at the right                              |
| Plates             | Header nav as the outer scale of a date ring, plates I to VII; `g` then 1 to 7 jumps, `g h` home    |
| Epoch              | Today as a decimal Julian year (`J2026.96`), in the corner of each plate                            |

## Tokens (`flavors/almanac/styles.css`)

Light: paper `#f2ede1`, ink `#191f2e`, a vermilion accent `#a3361f` for the chosen figure (the red of a printed chart's overprint). Dark: night `#0b1120`, starlight `#ebe4d1`, a lamplit gold `#e0b15a`. The sky has its own tokens (`--color-sky-ink`, `--color-sky-ground`, `--color-sky-accent`) read by both the SVG plate and the shaders (`tokenColor`), so live and static match. Print forces ink on white from either theme.

## Type

EB Garamond (roman preloaded, italic not) for text and figures, with `tabular-nums` and old-style figures in prose; Fragment Mono, small, for coordinates and designations. Small caps (`caps`) for running heads and table heads.

## Layout and chrome

A masthead with the name and "Almanac for {year}" over a double rule, and under it the nav as the outer scale of a date ring: a fine tick scale with a major tick and roman numeral per plate, and an accent index triangle over the current one (`components/site/nav-links.tsx`). Each inner page opens with a running head (`components/site/running-head.tsx`: "Plate IV · The observer" on the left, the epoch or a folio on the right, over a hairline) and then sets its own title and layout; there is no shared page header.

## Pages

Every page has its own layout:

- Home: the frontispiece (name, headline, counts), a plate centred on the latest featured figure with a finder, where the reader can also turn the dome (`look`). On a wide screen "Step outside" (`outside`, a pressed button) lets the plate leave its column and open across the page above the name, as large as the window lets a 4:3 sky stand with its caption in view (same drawing and aspect, so names and poster keep their places), and "Back to the desk" returns it; either way the plate's top is scrolled into view. Then the figures in view as cards and the ephemeris table, each under its own ruled head.
- Projects (`/projects`): the planisphere (`components/planisphere/`). A star-finder disc in SVG, complete at first paint: the sky turns under a fixed horizon window cut for latitude 40° N, and the date ring carries one slot per start year (plus the undated). Dragging the disc round, the range under it, or the earlier and later buttons turns it, and the ring has no ends: dragging past the last year, or pressing past either end of the range, comes round to the first (the planisphere keeps an unfolded turn so the disc always eases the short way). It opens on the year with the most figures, turned so their middle crosses the meridian. Figures above the horizon light, and their catalogue rows show a lit dot. Names are not on the turning disc: `placeNames` (`lib/planisphere.ts`) sets them on the fixed cover for the ring's setting through the plate's `placeLabels`, inside the horizon window (`coverAltitude` tests every corner), clear of the cardinal points and of each other, nearest the meridian first, in two sizes (desktop and a larger one for phones). A name with no clear place is left off and the catalogue names it; after a turn the names fade back once the disc rests. Picking a figure that is up opens it. Figures are drawn enlarged, so their spreads overlap and no area of one may stand for another: the pointer picks by the nearest star in the window (within 20px for a mouse, 30px for a finger), a star right under it first, then a name on the cover, then the nearest star in reach. Names keep a full line of leading from each other. The index frames the instrument (`PLANI_FRAME`): the cover's empty upper half is cropped, so the window's sky fills the frame, while the whole disc stays square inside it so a drag still turns about the pole; on desktop the frame, ring and readout are sticky beside the catalogue. Hovering a catalogue row lights its figure, and on desktop scrolling the catalogue turns the ring: when the scroll pauses (one 140ms timer, no frames), the row at the middle of the screen brings its figure over the meridian. Where the page ends before the last row can reach the middle (1440x900), the reading line slides down over the last half screen of scroll so it meets that row as the page stops (`slideLine`); rows pass it in order, none skipped. The catalogue (the shared `ProjectList`) sits beside the disc with designations and coordinates.
- A project: the data-first entry. The chart across the page with overlay toggles (figure lines, boundaries, grid, magnitudes) and, with the live sky, a "turn the dome" control: drag (all the way round east and west, 60 degrees up and down), pinch or a trackpad pinch to open the field from 0.75 to 2.2 times the plate's own (up to 110 degrees, where the gnomonic projection curves the parallels like a dome), or three ranges; "Back to the figure" resets both. The caption says "Turned away from" while the view is off its figure. Choosing a figure in the finder brings the view back to it. Then the almanac tables first (designation, the stars as the stack, rising and setting on the date ring), and the prose as numbered notes beside them, then neighbours in the catalogue.
- Experience (`/work`): "The ephemeris". The visibility chart with a transit needle the reader drags (or steps with the range) through the months; the roles up in that month light and are read out. Then the table of risings and settings and every role in full.
- About: "The observer". The bio as the observer's account beside a small orrery of instruments (`components/almanac/orrery.tsx`): a planet per skill group on tilted orbits, a moon per skill, Kepler-like periods. Dragging round the sun or the range turns it, and whichever case the turn brings to the front (`frontPlanet`) is read out, so turning is how you browse the instruments. The outer cases turn slowly and can hold the front for most of a turn, so an arrow key steps straight to the next case round (`frontRuns`, `stepCase`); a case that only grazes the front for under a tenth of a turn folds into its longer neighbour for stepping (`stepRuns`), so every step turns the planets visibly as the reading changes, each stopping in the middle of its own case's longest stretch (a folded case is still read on the way when dragging, and by its radio); radios (or clicking a planet) read any case directly. Then the instruments table, the training (education) and the station (contact).
- Now: "The observing log". The current items beside the observation stamp (date, epoch, and the moon's computed phase as a glyph, `lib/moon.ts`), then the log book by year with a sticky year index and a moon glyph per entry with a day-precision date.
- Lab: the register of instruments (poster, number, state, year, mounting, operation). A lab item: the instrument mounted across the page, then its trial sheet.
- Ask: the correspondence desk. The composer on a sticky left column with the house rules, the register of letters received on the right. Later pages (`/ask/page/n`) are register folios: the folio's roman number large in the margin and roman folio pagination above and below. A thread (`/ask/<slug>`) is a letter laid open: the register's entry in the margin (number, from, received, moon that night, replies), a postmark with the epoch, and the letter on a sheet. The owner is shown by name, never handle.
- Resume: "The abstract" head over the printable sheet; the site host prints only when it is public. It prints on one balanced A4 leaf with its sizes set in points: body 9.25pt, nothing under 8pt, highlights in two columns and each role's dates at the right of its title. Link preview cards open for external links only, so an internal link never opens a card naming the local host.
- Owner: one narrow column, a notice and the passphrase form.
- 404: the planisphere with no figures on it, turned to an empty hour, printed on the server, with every plate listed.

## Motion and interaction

- The dome's own drag (`useLookDrag` in `scene-loader.tsx`) listens for the release on the window from the press until the gesture ends, ends a gesture when a mouse comes back with no button held, cancels native drags and sets `user-select: none` on the plate, so a press that leaves the plate never sticks or selects the page.
- The planisphere, the transit needle and the orrery use the shared `useDragValue`: pointer drag on the drawing and a visible range input for keys and assistive tech, each with an `aria-valuetext` and a polite readout. Nothing moves unless the reader moves it. A mouse press on the dome cancels its default, so a press that wanders off the plate's top edge before the drag is taken never starts a text selection in the page.
- The plate's finder is a fieldset of radios: choosing one slews the sky and announces it once. Hovering a figure's name lights its lines.
- The pointer leans the observer a little (parallax). On the chart and the home plate the reader can drag the dome to look around it (touch drags horizontally only, so the page still scrolls).
- Print hides the skip link, the overlay and dome controls and the link buttons (a project's links print as their addresses), keeps heads with what follows and short tables whole. A plate never breaks across leaves (a fragment of its chart prints as an empty frame); the home plate prints at nine tenths width, so it shares the first leaf with the name and its names print at 8pt; a figure card never splits. A project prints on two leaves: its chart as a 3:1 strip and all three of the entry's tables on the first leaf (9.5pt, labels 8pt), then the notes and the neighbours in right ascension. Work prints on four leaves, each role's notes in two columns beside its head, and a role's facts column and link never split from it (the account alone may break). About prints on two: the account beside the orrery (its names at 8pt), the orrery's controls left off, then the instruments, training and station. The served EB Garamond has no small-caps glyphs, so `font-variant-caps` was synthesised at 0.7 of the size and printed labels came out near 5pt; print sets `.caps` as plain capitals at no less than 8pt instead, and the visibility chart and planisphere print their names and years at 8pt or more. Every printed label measures 8pt or more in the PDF.
- On a phone the plates' scale scrolls sideways: the current plate is brought into view and a fade marks whichever end hides more plates. The work chart has a phone cut with each role's name set over its band.
- Reduced motion, 3D off, low power, no WebGL, a lost context and print all get the static plate (`components/plate/plate-svg.tsx`), drawn by `layoutPlate` from the same sky and projection; overlays work on it too. The dome controls stay in place, disabled, so nothing shifts when the live sky arrives or never does.

## 3D: the sky

`components/scene/sky-world.ts` is framework-free; `world.tsx` mounts it in the shared viewport session (view 0 of the session canvas).

- One `Points` draw for every star: figure stars first, then the field (3,600 stars, brightest first; T1 draws the brightest 1,600), so a lower tier draws a prefix (`FIELD_PER_TIER`). A size-attenuation shader sizes each star from its magnitude and distance.
- One `LineSegments` for every figure; each vertex carries its figure and its order along the figure, so the chosen figure draws itself in from a uniform.
- One `LineSegments` for the graticule: hour circles, parallels, the equator and the ecliptic (dashed, as on the plate).
- Geometry is built once per catalogue; frames write a few uniforms and the camera, and allocate nothing. The slew drives the two axes of an equatorial mount, right ascension the shorter way round (across 0h when nearer) and declination straight, so north stays up and no path crosses a pole, where a look-at camera would spin; the shared clock's tween is not used for it, and the clock sleeps on arrival.
- Every shader ends with `colorspace_fragment` and premultiplied alpha.
- Subscriptions (scene store, sky store, theme) attach on mount and detach on cleanup; `dispose` frees every geometry and material.
- Constellation labels (and magnitudes, when that overlay is on) are HTML spans positioned on settle only, never per frame.
- Field stars twinkle only while the sky is moving (a slew, a look, the parallax): `uTwinkle` eases to zero at rest, and only then does the clock sleep.
- The session opts into `sleepWhenIdle`, so a settled page runs no frame callbacks; measured 0 rAF in 3 s at rest and after scrolling the live sky into view and back.
- Boundaries are one more `LineSegments` (an RA/Dec box round each figure, `figureBounds`); the overlays toggle object visibility from the sky store.

## Figure names

`placeLabels` (`lib/plate.ts`) sets every name the way an atlas does: under its figure, else over it, else beside it, always wholly inside the view, clear of the corner prints and of every other name, and off the figure lines where it can be. The chosen figure is named first and always; a name with no clear place is left off. The poster sets two sets of names (the 4:3 plate from `sm` up and its middle square on phones, at a larger size so they read at the live sky's size), and CSS shows the one that matches the slot. The live sky runs the same function in plate units, with the poster's size for the cut, the same room (`plateLabelRoom`: gap, margin and a clear space between names) and the corner prints read from the slot, so on home a name stands where the poster set it and does not jump when the sky arrives. Names keep off the figures' stars as well as their lines where they can, and a field opened to 75 degrees reruns the placement on settle, so no two names touch. Names carry a knock-out in the sky's ground colour: the poster's as a stroke under the letters, the live names as a ground painted over the glyphs' band (the corner prints' treatment), so no field star shows inside a name. The plate's view-transition-name makes it a stacking context; once a live frame covers the poster it lifts above the fixed sky canvas (z 10) and turns transparent, so names and corner prints sit over the stars, never under them.

## Sound

Six voices in `lib/sound/voices.ts`: quill (links), vernier (sliders), clamp (toggles and the finder), shutter, chime (copy) and seal (sending a letter).

## Budgets

Measured with `bun run build && bun run budget` (fallback content, no Sanity env) on this branch:

| Route                         | Initial JS (gz) | Ceiling |
| ----------------------------- | --------------: | ------: |
| Text pages (now, lab, resume) |  161.9 to 162.5 |  180 KB |
| About (orrery), Work (needle) | 165.6, 165.7 KB |  180 KB |
| Home                          |        169.8 KB |  180 KB |
| `/projects` (planisphere)     |        172.0 KB |  180 KB |
| `/projects/<slug>`            |        175.0 KB |  180 KB |
| `/owner`                      |        166.2 KB |  180 KB |
| `/ask`                        |        177.1 KB |  240 KB |
| `/lab/signature-field`        |        164.7 KB |  170 KB |
| Fonts                         |      2 preloads |       3 |

- The plate (generator, layout and finder) ships only with the pages that show it. The 404 prints its planisphere on the server (`components/planisphere/planisphere-svg.tsx` is pure): `not-found.tsx` sits in the layout's boundary, so a client drawing there would ship with every page.
- The scene chunk, the moderation queue, the message menu and the ⌘K dialog are lazy.

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.al.prefs`), `lib/scene/*` and `components/semantic/scene/*`, `lib/command/standard-actions.ts` with `use-command-dialog` and `use-command-menu`, `ClickSound` with `voiceFor`, `TouchHaptics`, the ask hooks and loaders, `lib/data/project-page.ts`, `lib/resume/load.ts`, the lab shader and accent hook, `use-link-preview`, `use-visitor-count` and `use-copy-email`, and the showcase layer (`ProjectList`, `useDragValue`, `loadProjectShowcase`, the edition contract). It adds nothing to shared code of its own; it carries the shared opt-in clock sleep (`lib/scene/clock.ts`, `lib/scene/session.tsx`), cherry-picked from the shared lane.
