# Device

Last updated: 2026-12-16.

The Device edition (registry id `device`) presents the portfolio as a piece of industrial hardware and its product page: one control unit, model `<initials> 1` (`designation`), drawn in the manner of a Braun or Teenage Engineering datasheet. The unit is the signature: a procedural 3D instrument whose controls are real. Turning the dial or pressing a key selects a program (a project), the dot-matrix display and three motorised faders follow it, and the open key goes to the program's page. Around it, a strict datasheet system: section numbers, spec tables, numbered balloon callouts, a revision chart, one signal colour.

It is not a watch (Calibre), a model (Maquette), a printed sheet (Broadside), a gallery (Enfilade) or a grey faceplate of knobs (Control Surface): it is a whole consumer product, shown from outside, opened up on About, and documented like one.

| Device convention | Carries                                                                                                     |
| ----------------- | ----------------------------------------------------------------------------------------------------------- |
| Programs          | One per project in catalogue order (`programsOf`), numbered `P01`; the presets hold the first four featured |
| Production states | In production = active, Supported = maintained, Engineering sample = in progress, Discontinued = archived   |
| Faders            | Year in the span of years, stack depth against the deepest, state (`levelsFor`)                             |
| Display           | 48 by 14 dots (`lib/display.ts`): program number, a signature seeded by the slug, an index strip            |
| Revisions         | One per role, lettered from the oldest (`Rev A`); the newest is current                                     |
| Datasheet layers  | About's exploded view: top plate, logic board, cell, shell, each named after a skill group                  |
| Firmware          | Now's notes, versioned by the date they were updated (`v2026.12`)                                           |
| Support           | Ask, as numbered tickets (`Ticket 014`)                                                                     |
| Prototypes        | Lab experiments as `EVT-01`                                                                                 |
| Spec sheet        | The resume, one white datasheet, black on white in print                                                    |

Every figure is counted from the data (`lib/product.ts`), never typed in.

## Tokens (`flavors/device/styles.css`)

- **Ivory** (light): warm white ABS, ground `#eeede9`, raised `#f8f7f4`, ink `#141414`.
- **Graphite** (dark): anodised black, ground `#111111`, ink `#ecebe6`.
- **Signal** `#ff4f00` (dark `#ff5b14`) marks only: the LED, the dial index, the open key, the selected program. Text and focus use the deeper `signal-ink` (`#b33800` / `#ff7a3d`), AA on both grounds. Faint text is 4.6:1 or better.
- The display glass and its warm dots are their own tokens; the scene reads `--color-scene-*` through `tokenColor` and re-reads them on a theme flip.

## Type

- **Instrument Sans** (variable, width axis) for names, titles and reading; the hero name and 404 title use the narrow cut (`narrow`, wdth 80).
- **Geist Mono** for every legend, figure, model number and readout (`label` and `figure` utilities).
- Two families, preloaded by `next/font`.

## Layout and chrome

- **Header:** the name and the model badge, the four sections with their numbers and an LED on the current one, then Resume, search (⌘K with the shared shortcut hint), the Ivory/Graphite slide switch and Customize. Below `lg` the sections take their own row.
- **Page header:** a rule with the section number and part ("02 Revision history") and the model, the title, the lede and a row of figures.
- **Footer:** the address and Copy email, the other pages, RSS and socials, then the rating plate: model, where it was designed, the typefaces, units in the field (visitor count) and Change edition.

## The unit

- **Model** (`lib/scene/model.ts`): plain data, no three.js. Parts are rounded boxes and cylinders in four layers. The poster (`components/unit/unit-poster.tsx`) projects the same parts with the same camera maths (`lib/scene/poses.ts` `projector`), so the drawing and the first 3D frame line up.
- **World** (`components/scene/world.tsx`): imperative three.js inside the shared session (`createSessionScene`, viewport mode, z-10, view transition name `unit-canvas`). Extruded rounded boxes, one instanced draw for the 672 display dots, one for the grille, one for the dial's knurl. About 35 draw calls. Damped camera, explode, dial, keys and faders; `settle` reports convergence so the shared clock sleeps when nothing moves. No per-frame allocation; the callout points (`[data-anchor]`) are written only when they move. The world wires itself to the theme, both stores and the picker in `attach()`, which the effect runs and undoes, so a StrictMode or Activity remount listens again; every geometry, material, texture and instance buffer is disposed on unmount (three.js re-uploads them if the same world mounts again). WebGL context loss drops to the poster (shared session). MSAA stays on for phones (`antialias: "always"`): without it the 672 display dots shimmer at DPR 1. A back light read from `--color-scene-rim` lifts the far edges off the Graphite ground. Every pose keeps the visible contact shadow (`SHADOW`) inside its slot, which clips the canvas; a test checks it.
- **Input** (`components/scene/unit-input.ts`): a reused raycaster on pointer events only. Hover lifts a key a hair and ticks; a key goes down on press and acts on release over the same key; a drag on the dial turns it one detent per 26px (touch keeps vertical scroll); the wheel over the dial steps, but only once the pointer has moved onto it, so a page scrolling under a still pointer keeps scrolling; the display and open key open the program.
- **HTML twin** (`components/unit/control-panel.tsx`): the same store (`lib/unit-store.ts`). A `role="slider"` program dial (arrows go round as the dial does; Page Up and Down move three and stop at the ends; Home, End; Enter opens), back and forward keys, four presets with `aria-pressed`, the open link, and the display as a readout. A separate polite region says only the program ("P03, Lipi") when a key or the unit changes it, and stays quiet while the dial has focus, since the slider already announces its value. The canvas is `aria-hidden`; everything it shows is here. Pointing at a row in a program table tunes the unit to it.
- **Sound** (`lib/sound/voices.ts`): key switch, encoder detent, slide switch, fader motor, piezo beep. Only after a gesture, with sound on and the tab visible.
- **Fallbacks:** 3D off, no WebGL, save-data and print show the poster: a full SVG drawing of the unit whose display, dial index and faders still follow the HTML controls. Reduced motion keeps the 3D unit but snaps every change (no easing, no lean).

## Pages

- **Home:** the product page. Name, headline and bio beside the unit with five numbered callouts and their legend; key specifications beside the control panel; featured programs; the latest three revisions.
- **Projects:** the unit at a higher angle with the control panel, then the full program table.
- **Project:** the unit tuned to this program, program notes, specifications, the parts list (stack) and the neighbouring programs.
- **Experience (/work):** the revision chart (a bar per revision on the span of years; each year tick marks its January, and a start part-way through a year is labelled by its month) and each revision's notes. A revision's length counts both end months, as the resume does.
- **About:** the datasheet. The unit exploded into its layers, each named after a skill group; general description; bill of materials; certifications; ordering information.
- **Now:** firmware release notes and the change log by year. `/changelog` redirects to `/now#log`.
- **Ask:** support tickets, the composer, moderation for the author, pagination, OG images.
- **Lab:** prototypes on the bench; each runs on its own page.
- **Resume:** the spec sheet, printable.
- **Owner:** service mode sign-in. The passphrase input has no `name`; the shared hook reads it by ref.
- **404:** no signal: the display shows a flat line, every section is listed.

## Tests

- `flavors/device/lib/__tests__`: display, product vocabulary, unit store, scene projection and drawing bounds, prefs.
- `flavors/device/components/command/__tests__`: actions and go keys.
- `e2e/editions.spec.ts` (`device` shape: Customize group "Finish", dark "Graphite"; header button "Switch to the Graphite finish").
