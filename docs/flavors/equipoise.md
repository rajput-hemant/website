# Equipoise

Last updated: 2026-12-22.

The Equipoise edition (registry id `equipoise`) hangs the whole portfolio on one kinetic sculpture: a mobile in the modernist tradition, wire and steel arms carrying flat painted sheets, one sheet per project. It is shown the way a museum shows one, on a warm white wall with a catalogue beside it. The mobile is not an illustration of the data; it is computed from it, and it really balances.

| Equipoise convention | Carries                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------- |
| Element              | One painted sheet per project, numbered in catalogue order (`01`, oldest at the top)                    |
| Paint                | Status: red active, blue maintained, yellow in progress, black archived, white for an unknown status    |
| Area                 | Years in the collection: `1 + 0.45 x span`, span capped at 10; a year that is not a number counts as 0  |
| Silhouette           | Cut from the slug: disc, leaf, teardrop, kidney, crescent or fin, each scaled to unit area, hung plumb  |
| Arms                 | Pivots solved from the weights (sheets weigh their area, rods 0.06 a unit) so every arm hangs level     |
| Selection            | Pointing at a sheet, or at its row in the checklist, turns that sheet square to you and shows its label |
| Push                 | Pressing on a sheet and moving pushes it; the push travels up its branch and the whole mobile answers   |
| Weights              | On a project page, one small black weight per tool balances the sheet; taking one off tips the arm      |
| Wall label           | Every page with the mobile captions it like a museum label: who, what, when, materials                  |
| Parts                | The mobile, Elements, Chronology, Studies, Biography, In the studio, Correspondence, Curriculum vitae   |

## The model (`flavors/equipoise/lib/mobile`)

Pure, deterministic and tested (`lib/__tests__/mobile.test.ts`); the poster, the labels, the picker tile and the scene all read the same model.

- `hash.ts`: FNV-1a over code points and mulberry32, so unicode and empty slugs hash.
- `silhouette.ts`: six families, 48-point outlines, unit area, the hole above the centroid so a sheet hangs plumb.
- `elements.ts`: paint, span and area from a project (`plausibleYear` accepts 1950 to 2200, as a number or a four-digit string).
- `balance.ts`: a cascade. Each arm carries a head (a sheet or a small sub-mobile) and the rest of the tail; the arm is long enough that the two never touch, side by side or stacked, and the pivot sits where the torques cancel (`pivot`). A frontier of up to 8 layouts per subtree is kept and the root picks the one closest to the frame's 5:6 aspect. Arms bend slightly, as rolled steel does.
- `rig.ts`: the motion. Per node yaw, two swings and the arm's pitch in `Float64Array`s, a fixed 1/120 s step (at most 8 a frame), semi-implicit Euler, damping floored so every mode dies in a few seconds, and a snap to rest below 1e-3. The nodes are coupled: a child's yaw is dragged by its parent's turn, a parent's swing reacts to its children's (weighted by their share of its load), and a child's swing lags its parent's, so a push counter-swings through the structure before it settles. `push` sends a push up a sheet's branch (halving at each pivot); `tipArms` gives every arm the rest pitch its remaining loads make when some leaves are taken off (clamped to 0.42 rad, keeled by the arm's bend). A facing target turns the chosen sheet's world yaw to 0 (mod half a turn) while the others get extra damping.
- `alone.ts`: a sheet hung alone, the project page's mobile. The sheet keeps its size from the whole mobile; the tools hang as black discs sharing half its weight, balanced by the same cascade. `tipped` draws the poster with some weights off and the arms at their tip; `tipDegrees` reads the top arm's tip toward the sheet.
- `board.ts`: what the page tells the scene (`data-scene-board`): the sources, the facing element, the frame shapes the page offers (the scene builds the layout nearest its view: the hall on `/projects` is 5:6 on phones and 2.1:1 from 64rem) and, for a sheet hung alone, its tools, which are off and the newest year.
- `frame.ts`: the camera (FOV 18), a fit of the rest pose into the frame with a 7% margin, and the light that throws the shadows on the wall.
- `labels.ts`: the labels, placed greedily in frame units beside each sheet's actual outline (at rest and turned square), clear of every sheet, wire and arm and of each other, and never with its middle clearly nearer another sheet than its own (half the distance or less), so a label cannot name the wrong sheet; a name that does not fit is dropped to its figure, a figure that does not fit is left out (the key below carries every name).
- `elevation.ts`: the static drawing: wires, bent arms, sheets and their shadow, as SVG paths.

Odd data is covered: no projects (an empty hook), one, two, forty, zero durations, unknown statuses, non-numeric years, unicode and empty slugs. Each case balances, fits the frame and places its labels without collisions.

## Tokens (`flavors/equipoise/styles.css`)

- **Day** (light): warm white `#f4f1ea`, ink `#141413`. **After hours** (dark): the same room with the lights down, `#141412` and `#ece8de`, one radial pool of light on the wall behind the mobile.
- Paint: red `#c8281e`, blue `#1f3f9e`, yellow `#e8b417`, black and white. The primaries belong to the sheets; elsewhere red marks one thing a page (the current nav item, a running role, a hover), never decoration. Text reds and blues are separate, AA-checked pairs.
- Every colour is one `light-dark()` pair pinned by `data-theme`. After hours a black sheet keeps a thin lit edge so it does not vanish.

## Type

- **Inter Tight** (variable) for everything: tight display titles, the name, the text.
- **Source Serif 4** italic 400 for captions only: the wall label, the label names on the mobile, the page parts on the 404.
- Two preloads.

## Layout and chrome

- **Header.** The name and "Equipoise" in the caption italic, the four primary pages (a red disc marks the current one), Resume, ⌘K, "Lights down" or "Lights up", Customize. At 390 the nav takes its own row and the theme lives in Customize.
- **The nav mobile.** Beside the name, a small mobile drawn in SVG whose four discs are the four primary pages; it tilts toward the current one (CSS `:has()` on the nav's `aria-current`), and under a fine pointer a hovered page tips it the same way. Damped CSS `linear()` easing; still with motion off.
- **No shared page header.** Each page sets its own heading in its own furniture (a wall label, a catalogue entry, a register, a letter rack); `PageHeader` and `SectionHead` are not used.
- **Footer.** Email and Copy email, the other pages and socials, then the colophon.

## Pages

- **Home:** the name and line, availability, then the mobile in its frame with the wall label; Experience in rods (every role on one time scale, a rod from start to end weighted by a disc, red while running); the key.
- **Projects (the mobile itself):** the mobile across the page (`.eq-hall`, wide layout from 64rem), the wall text (counts, how it is made, the paint legend, "Give it a push"), a wall label that swaps to the plaque of the selected element (all plaques in one grid cell, so nothing shifts), and the checklist: `ProjectList` (`ol#projects[data-project-list]`), server-rendered, each row with its specimen. Hovering or focusing a row selects its sheet (`ListBridge` in deferred layers). On touch, a first tap on a sheet selects it and shows its label, a second opens it.
- **Project (hung alone):** the sheet hung by itself with one weight per tool, sticky beside a catalogue raisonné entry: catalogue number, title, year, line, Medium (paint and family, then the stack), Dimensions (units of sheet and years in the collection), Status, Seen at (live and source), the image if any, and the notes as numbered sections (`loadProjectShowcase`). The weights are native toggle buttons (`aria-pressed`) in a fieldset; taking one off tips the arm (the scene swings to it; without motion the poster is redrawn tipped) and a live line says how far and quotes the first sentence of the entry naming that tool, or says the entry does not name it. Nothing is invented. Then the neighbouring elements on their wires and "The whole mobile".
- **Experience (the hung register):** every role on one cascade, newest at the top. Each arm carries one role at one end and every earlier role at the other, and its pivot sits where they balance, weighed in months (`lib/register.ts`, tested). From 64rem the roles hang either side of the zigzag; on phones the arms fold and every role hangs from one wire down the right edge. Cards sway on hover or focus.
- **About (the studio wall):** the biography pinned as a sheet of paper, the materials as pinned cards each with a pencil study of a small mobile (one disc per skill), training as ruled index cards, and correspondence as a postcard. Pins and tilts come from a hash of each id.
- **Now (the drying line):** what is in hand pegged to a sagging wire (each sheet hangs at the parabola's depth; on phones the line scrolls sideways with snap, natively, so vertical swipes still scroll the page), then the day book: every dated entry by year on ruled paper, dates in pencil. `/changelog` redirects to `/now#log`.
- **Ask (the correspondence desk):** the heading and how it works held in a letter rack on the left, the letter paper and the letters received on the right; a thread page is one letter on paper with its replies.
- **Lab (the picture rail):** each study's still hung by two cords from a hook on a rail, with its wall label beneath; a study page hangs the live stage the same way beside its label.
- **Resume:** the studio wall again: the chronology in pencil (every role as a bar on one time scale, hatched while running) beside the CV pinned as a sheet. In print only the sheet remains, black on white; the site URL prints only for a public host.
- **Owner:** the sign-in, on the correspondence desk. The passphrase input has no `name` (read through a ref), so a submit before hydration cannot put it in a URL.
- **404 (the index's empty state):** the wire comes down to an empty hook, the arm lies tipped and its sheets are on the floor; every page still hangs from one rod below.

## Motion and interaction

- **The mobile (the signature).** On arrival it turns a little and settles in about four seconds. The pointer is a breath of air: its speed pushes what hangs near it, falling off with distance. Pointing at a sheet or at its row in the key (`data-scene-item="el:<n>"`) turns that sheet to face you and the label's figure turns red; a click on a sheet opens its project (taps too). Every movement comes to rest and the shared clock sleeps: measured, zero draw calls in two idle seconds after arrival, after a stir and after a selection.
- **Pushing.** Press on a sheet and move: the push goes up its branch and the coupled rig counter-swings the rest. "Give it a push" (shown only while the scene is live and motion is on) pushes the whole mobile.
- **No scroll traps.** The frame listens to `pointerdown`, `pointermove`, `pointerup`, `pointercancel`, `pointerleave` and `click`, all passive, with `touch-action: pan-y`; it never captures the pointer or prevents a default, so a vertical swipe over it scrolls. A press that moved more than 6 px is a push, not a click.
- **Motion off or reduced:** the scene never mounts (and unmounts if motion is turned off later): the elevation drawing is the same balanced mobile, still. Page changes crossfade. If the world ever runs with motion off, the rig snaps to its target instead of swinging.
- **Page changes:** view transitions named `eq-header`, `eq-canvas`, `eq-page-in` and `eq-page-out`.

## 3D

Plain three.js in the shared session root in viewport mode (`lib/scene/session.tsx`): view 0 on the root camera, lent to whichever frame is on the page (`data-scene-slot`), z-index 10 under the labels.

- Four draws: every sheet in one indexed mesh, every wire, arm and edge as camera-facing ribbons of fixed pixel width in another, and the same two again as shadows projected onto the wall (tier 2 only). Geometry is built once per set of projects; a frame only rewrites positions in place, with no allocations.
- Custom `ShaderMaterial`s (matte paint, ink, shadow) end with `colorspace_fragment`. Colours come from the CSS tokens and follow the theme (`watchTheme`).
- `attach` subscribes to the store and the theme; `detach` unsubscribes, frees the geometry and the programs. The remount test attaches, detaches and attaches again and counts the subscriptions.
- Context loss drops to tier 0 and the poster (the elevation drawing) comes back at full opacity. Tier changes toggle the shadows.

## Sound

Synthesized by the shared engine (`lib/sound/voices.ts`): `tap` (links), `pluck` (buttons, a steel wire), `lamp` (switches and the theme), `draught` (disclosures), `chime` (copy email, two sheets touching), `hang` (a letter sent).

## Budgets

Measured with `next build` and `bun run budget` (fallback content):

| Route                  | Initial JS (gz) | Ceiling |
| ---------------------- | --------------: | ------: |
| Home and text pages    |        158.9 KB |  180 KB |
| `/projects`            |        159.4 KB |  180 KB |
| `/projects/<slug>`     |        166.8 KB |  180 KB |
| `/owner`               |        162.9 KB |  180 KB |
| `/ask`                 |        173.9 KB |  240 KB |
| `/lab/signature-field` |        161.4 KB |  170 KB |
| Fonts                  |      2 preloads |       3 |

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.eq.prefs`), `lib/scene/*` and `components/semantic/scene/*`, `lib/command/standard-actions.ts` with `use-command-dialog` and `use-command-menu`, `use-command-trigger`, `use-trigger-toggle`, `ClickSound`, `TouchHaptics`, the ask hooks and loaders (and `visitorName` from `lib/ask/format.ts`), `lib/resume/load.ts`, the lab shader and accent hook, `use-link-preview`, `use-copy-email`. The showcase layer: `ProjectList` (`components/semantic/showcase`), `loadProjectShowcase` (`lib/data/project-page.ts`), `forwardTypes`/`backTypes` for view transitions. It adds nothing to shared code. `e2e/contract-equipoise.spec.ts` runs the shared edition contract (held to `[data-project-list]`) and the edition's own checks (weights, nav mobile, register, 404). The picker tile is drawn by this edition's own generator from the sample projects.
