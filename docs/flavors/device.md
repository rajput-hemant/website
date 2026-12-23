# Device

Last updated: 2026-12-22.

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

- **Header:** the name and the model badge, then the four sections as the unit's **function keys**: keycaps in the same soft square style as the keys on the unit and its panel, labelled F1 to F4. The current page's key stays down (`data-pressed`, `aria-current="page"`) with its LED lit. Then Resume, search (⌘K), the Ivory/Graphite slide switch and Customize. Below `lg` the keys take their own row of four.
- **No shared page header.** There is no `PageHeader` or `SectionHead` any more: every page sets its own title furniture (below).
- **Footer:** the address and Copy email, the other pages, RSS and socials, then the rating plate: model, where it was designed, the typefaces, units in the field (visitor count) and Change edition.

## The unit

- **Model** (`lib/scene/model.ts`): plain data, no three.js. Parts are rounded boxes and cylinders in four layers. The poster (`components/unit/unit-poster.tsx`) projects the same parts with the same camera maths (`lib/scene/poses.ts` `projector`), so the drawing and the first 3D frame line up.
- **World** (`components/scene/world.tsx`): imperative three.js inside the shared session (`createSessionScene`, viewport mode, z-10, view transition name `unit-canvas`). Extruded rounded boxes, one instanced draw for the 672 display dots, one for the grille, one for the dial's knurl. About 35 draw calls. Damped camera, explode, dial, keys and faders; `settle` reports convergence so the shared clock sleeps when nothing moves. No per-frame allocation; the callout points (`[data-anchor]`) are written only when they move. The world wires itself to the theme, both stores and the picker in `attach()`, which the effect runs and undoes, so a StrictMode or Activity remount listens again; every geometry, material, texture and instance buffer is disposed on unmount (three.js re-uploads them if the same world mounts again). WebGL context loss drops to the poster (shared session). MSAA stays on for phones (`antialias: "always"`): without it the 672 display dots shimmer at DPR 1. A back light read from `--color-scene-rim` lifts the far edges off the Graphite ground. Every pose keeps the visible contact shadow (`SHADOW`) inside its slot, which clips the canvas; a test checks it.
- **Input** (`components/scene/unit-input.ts`): a reused raycaster on pointer events only. Hover lifts a key a hair and ticks; a key goes down on press and acts on release over the same key; a drag on the dial turns it one detent per 26px (touch keeps vertical scroll); the wheel over the dial steps, but only once the pointer has moved onto it, so a page scrolling under a still pointer keeps scrolling; the display and open key open the program. A tap that misses every part is tried again a few pixels round it (`TOUCH_SLOP`), so the preset keys take a thumb on a phone.
- **Turning the unit** (`lib/scene/orbit.ts`): on the configurator and the teardown a drag anywhere off the controls orbits the camera round the unit, within soft limits (about 40 degrees round, 17 up or down, `softLimit`), and a flick glides on for 140 ms of its speed, then the eases settle and the clock sleeps. A finger turns it only sideways; vertical swipes stay the page's scroll (`touch-action: pan-y`). The offset rides on the pose and drops when the route or the project page's view changes; reduced motion follows the hand with no glide. The cursor is `grab` off the controls there.
- **HTML twin** (`components/unit/control-panel.tsx`): the same store (`lib/unit-store.ts`). A `role="slider"` program dial (arrows go round as the dial does; Page Up and Down move three and stop at the ends; Home, End; Enter opens), back and forward keys, four presets with `aria-pressed`, the open link, and the display as a readout. A separate polite region says only the program ("P03, Lipi") when a key or the unit changes it, and stays quiet while the dial has focus, since the slider already announces its value. The canvas is `aria-hidden`; everything it shows is here. Pointing at a row in a program table tunes the unit to it.
- **Sound** (`lib/sound/voices.ts`): key switch, encoder detent, slide switch, fader motor, piezo beep. Only after a gesture, with sound on and the tab visible.
- **Fallbacks:** 3D off, no WebGL, save-data and print show the poster: a full SVG drawing of the unit whose display, dial index and faders still follow the HTML controls. Reduced motion keeps the 3D unit but snaps every change (no easing, no lean).

## Pages

Each page has its own layout; the unit is the interface on the index, the project page, About and the 404.

- **Home:** the product page. Name, headline and bio beside the unit with five numbered callouts and their legend; key specifications beside the control panel; featured programs; the latest three revisions.
- **Projects: the configurator.** The unit fills the middle of the page (`UnitSlot fill`, pose `projects`; a square stage on a phone, so the controls sit above the fold, with the loaded program's number and name captioned on the stage, `StageReadout`). Turning its dial, pressing a preset or pointing at a row loads a program. On the left a slim readout (`configurator/readout.tsx`) says what the display shows: number, name, tagline, year, stack, state and the Open key. On the right the **memory** is the shared `ProjectList` (server rendered, every row a link); `configurator/memory.tsx` marks the loaded row (`data-current`) and tunes the unit when a mouse points at a row (focus does not, so tabbing never swaps the readout under a keyboard user). The strip under the unit is the HTML twin of the controls (`ControlPanel variant="strip"`). The production-state counts sit under the memory, each with its plain meaning, the one place it is given: everywhere else a state is its product word (In production, Supported, Engineering sample, Discontinued).
- **Project: the product page with callouts.** The unit stands on a sticky stage, a studio sweep, in the middle column; the program's features alternate left and right of it (under it on a phone, where the stage is the top 46% of the screen). `lib/features.ts` turns the page into features: the overview (display), one per program note (`loadProjectShowcase` sections; dial, keys and display in turn), specifications (faders, with the three levels they show), the parts list (logic board, half opened), connections (the port; only with a live site or source) and the rating plate (the underside, with feet and a label that only the 3D unit draws). `product/product-leader.tsx` watches which feature is being read (`useSectionProgress`), turns the unit to its view (`stageStore.view`, `views` in `lib/scene/poses.ts`) and draws one leader from the part to the text. The scene moves a zero-sized probe in the slot (`LeaderProbe`) only when the part moves; the leader is an overlay over the stage and both text columns (z 12, above the canvas, outside the stage's clip), measured on a probe mutation, a scroll or a resize, never per frame. Its geometry (`lib/leader.ts`) runs from the part to a shoulder level with the section's part label, then across to the label itself; the leader's own label sits on the shoulder inside the stage. On a phone it drops to the stage's foot. It shows only over the live unit; the drawn poster keeps the `project` pose. A note without a heading is titled by its own first clause (`noteTitle`). Features are 58% of the screen tall (46% on a phone).
- **Experience (/work): change notices.** A sticky revision chart on the left (a bar per revision on the span of years); on the right each role as an engineering change notice: a ruled form (notice, supersedes, effective dates, status), the company and role, the notes and "changes in this revision". `site/section-spy.tsx` lights the chart row of the notice being read.
- **About: the teardown.** The unit on a ruled bench mat, opened into its layers, each named after a skill group (callouts 01 to 04). The **separation lever** (`teardown/teardown.tsx`, a native range under `useDragValue`) opens and closes it (`stageStore.explode`); detents click as each layer passes. The drag span is the track's measured length, so the cap stays under the hand; below 25% open the layers' balloons hide, since closed they would stack on one corner. Without the 3D unit the drawn poster redraws at the lever's opening in tenths and the callouts follow it. Beside it the layers list every skill group (groups past four are accessories); then the general description, characteristics, certifications as marks, and ordering information.
- **Now: the firmware screen.** The version is the title on a glass display with the release notes as its lines and a verified progress bar; the change log below is flash memory: a bank per year with a sticky year and an address per entry, and bank keys that light as each year is read.
- **Ask: the support desk.** A glass status panel (desk open, tickets, feed); the ticket form held at the left while the support log scrolls beside it. **Earlier pages** are an archive: a rail with the page number, the range of tickets and a keypad of pages (`PageKeys`), the tickets beside it. **A ticket** is a printed service ticket: perforation, the number large, filed, replies and status fields, a torn foot. The owner is named by name, not handle.
- **Lab: the bench.** Prototypes as boards on a cutting mat, each tagged EVT-01 with a status LED. **A prototype** sits in a test jig: a dark bezel with four screws, and beside it its board tag, year and tags as test points (TP1, TP2).
- **Resume:** a document-control strip, then the spec sheet, printable. The site host prints only when it is public (`lib/public-host.ts`).
- **Print:** paper is Ivory and white whatever the finish (the print block resolves every light-dark() token light and whitens the grounds, so background graphics print no dark surround). The spec sheet prints on one A4 page with its sizes set in points: body at 9.25 pt, nothing under 8 pt, highlights in two columns and each role's dates at the right of its title. Its site host shows, on screen and on paper, only when it is a public one. Link preview cards open for external links only, so no card names the local host. On a coarse pointer the header keeps the search key without the ⌘K or Ctrl K hint, and the skip link never prints. The product page prints its links' addresses instead of buttons.
- **Owner:** service mode: a glass status line over one sign-in panel. The passphrase input has no `name`; the shared hook reads it by ref.
- **404: the configurator with nothing loaded.** The unit's display shows a flat line, the readout says no signal, and the memory holds the manual's pages.

## Scene states

- `stageStore` (`lib/stage-store.ts`): `view` (a project page view) and `explode` (the teardown's opening), both null for the route's own pose. Pages that set them reset it on unmount.
- The world eases the target's x and z as well as y, so views can frame any part; the floor shadow hides when the camera is below the plate.
- The clock sleeps when idle (`sleepWhenIdle`): a page at rest runs no frame callback at all.
- On a slow device `SceneMonitor` drops to the poster as before; the close views cost the same pixels as the others (the canvas covers the viewport). Under software WebGL (SwiftShader) at 1440x900 the product page steps down during the first close-up: measured, it is sustained fill rate (about 23 to 26 frames a second through each two-second camera ease, with no frame over 100 ms), not a spike from a view change or a first-time upload; at 1100x700 it stays live throughout.

## Tests

- `flavors/device/lib/__tests__`: display, product vocabulary, unit store, scene projection and drawing bounds, prefs, product features (order, sides, every part framed inside its view, the leader's anchor per view, note titles), the leader's geometry, the orbit's limits, the public host.
- `e2e/contract-device.spec.ts`: the shared edition contract, plus the function keys, the configurator's dial, readout and memory, the product page's features and leader (each feature's leader and label drawn whole above the stage, ending at its text, under reduced motion so a software renderer stays live), the teardown lever and its 1:1 drag, the 404 configurator and the spec sheet's host.
- `flavors/device/components/command/__tests__`: actions and go keys.
- `e2e/editions.spec.ts` (`device` shape: Customize group "Finish", dark "Graphite"; header button "Switch to the Graphite finish").
