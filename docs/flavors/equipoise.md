# Equipoise

Last updated: 2026-12-23.

The Equipoise edition (registry id `equipoise`) hangs the whole portfolio on one kinetic sculpture: a mobile in the modernist tradition, wire and steel arms carrying flat painted sheets, one sheet per project. It is shown the way a museum shows one, on a warm white wall with a catalogue beside it. The mobile is not an illustration of the data; it is computed from it, and it really balances.

| Equipoise convention | Carries                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------- |
| Element              | One painted sheet per project, numbered in catalogue order (`01`, oldest at the top)                    |
| Paint                | Status: red active, blue maintained, yellow in progress, black archived, white for an unknown status    |
| Area                 | Years in the collection: `1 + 0.45 x span`, span capped at 10; a year that is not a number counts as 0  |
| Silhouette           | Cut from the slug: disc, leaf, teardrop, kidney, crescent or fin, each scaled to unit area, hung plumb  |
| Arms                 | Pivots solved from the weights (sheets weigh their area, rods 0.06 a unit) so every arm hangs level     |
| Selection            | Pointing at a sheet, or at its row in the checklist, turns that sheet square to you and shows its label |
| Push                 | Pressing on a sheet holds it: it follows the hand up its branch, and let go it swings back into the rig |
| Weights              | On a project page, one small black weight per tool balances the sheet; taking one off tips the arm      |
| Wall label           | Every page with the mobile captions it like a museum label: who, what, when, materials                  |
| Parts                | The mobile, Elements, Chronology, Studies, Biography, In the studio, Correspondence, Curriculum vitae   |

## The model (`flavors/equipoise/lib/mobile`)

Pure, deterministic and tested (`lib/__tests__/mobile.test.ts`); the poster, the labels, the picker tile and the scene all read the same model.

- `hash.ts`: FNV-1a over code points and mulberry32, so unicode and empty slugs hash.
- `silhouette.ts`: six families, 48-point outlines, unit area, the hole above the centroid so a sheet hangs plumb.
- `elements.ts`: paint, span and area from a project (`plausibleYear` accepts 1950 to 2200, as a number or a four-digit string).
- `balance.ts`: a cascade. Each arm carries a head (a sheet or a small sub-mobile) and the rest of the tail; the arm is long enough that the two never touch, side by side or stacked, and the pivot sits where the torques cancel (`pivot`). A frontier of up to 8 layouts per subtree is kept and the root picks the one closest to the frame's 5:6 aspect. Arms bend slightly, as rolled steel does.
- `rig.ts`: the motion. Per node yaw, two swings and the arm's pitch in `Float64Array`s, a fixed 1/120 s step (at most 8 a frame), semi-implicit Euler. Damping depends on amplitude: light while a turn or swing is big enough to read (a push rings for four or five seconds and sheets yaw through edge on, up to a half turn and more), firm (critical) once it is too small to see, so everything is at rest in under eight seconds and then snaps below 3e-3. The nodes are coupled: a child's yaw is dragged by its parent's turn, a parent's swing reacts to its children's (weighted by their share of its load), and a child's swing lags its parent's, so a push counter-swings through the structure before it settles. `push` sends a push up a sheet's branch (halving at each pivot); `grip` holds a sheet where the hand has it, the offset shared up its branch by each pivot's lever (clamped, the parent's turn undone) with the arm rocked by the vertical part, the held nodes following on a stiff critically damped spring, and `letGo` hands them back to the free rig, which rings out and settles as after a push (tested); `tipArms` gives every arm the rest pitch its remaining loads make when some leaves are taken off (clamped to 0.42 rad, keeled by the arm's bend). A facing target turns the chosen sheet's world yaw to 0 (mod a whole turn, so its painted front comes round) while the others get a little extra damping.
- `alone.ts`: a sheet hung alone, the project page's mobile. The sheet keeps its size from the whole mobile; the tools hang as black discs sharing half its weight, balanced by the same cascade. `tipped` draws the poster with some weights off and the arms at their tip; `tipDegrees` reads the top arm's tip toward the sheet.
- `board.ts`: what the page tells the scene (`data-scene-board`): the sources, the facing element, the frame shapes the page offers (the scene builds the layout nearest its view: the hall on `/projects` is 5:6 on phones and 2.1:1 from 64rem) and, for a sheet hung alone, its tools, which are off and the newest year.
- `frame.ts`: the camera (FOV 24), a fit of the rest pose into the frame with a 7% margin, and the light that throws the shadows on the wall.
- `labels.ts`: the labels, placed in passes in frame units against each sheet's outline as drawn at rest: first right beside it (at most 1.2 em away, never with its middle clearly nearer another sheet), then out on free wall with a short leader line to the nearest point of its outline (crossing no other sheet, label or leader), then the full name wrapped on two lines at its most even break (`wrapName`), beside and then with a leader, then a name cut from the project's own (`shortNames`: the first word with its bracketed aside, then the first word alone, without a trailing domain), then the figure alone. A cut is used only when no other sheet's name cuts to the same words or reads as it (`distinctShortNames`), so two projects that share a first word (JioSaavn API and JioSaavn API (Rust)) are never labelled alike in any layout; they wrap instead (tested for both layouts). A label is left out only when the frame has no free spot at all. Each label records the side it sits on and CSS pins the edge facing the sheet, so a face narrower than the estimate never drifts away from it. Leaders fade while the mobile moves (`data-eq-moving` on the frame).
- `roles.ts`: the register as sheets: one a role, oldest first, its area its length (`span` overrides the years since it was made), red while running, blue full-time, yellow part-time, contract or freelance.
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

- **Home:** the name and line, availability, then the mobile in its frame with the wall label. Home hangs its own pose, not the hall's: a taller 7:10 layout (all names in full) turned so the newest sheet still moving (`newestMoving`) faces you, and the wall label names it; Experience in rods (every role on one time scale, a rod from start to end weighted by a disc, red while running); the key: a compact tile per sheet (specimen, figure, name, status and year), linking to the full checklist on /projects rather than repeating it. In print the frame shares the first leaf with the name, and the key prints whole on the second (never split across pages).
- **Projects (the mobile itself):** on phones the hall runs edge to edge above the catalogue, and below 64rem its frame is capped at 80svh tall (centred on the wall), so the whole hall is on screen at once; from 64rem the mobile (a 1.2:1 layout) is held in view, sticky, beside the catalogue, so pointing at a row turns its sheet in plain sight. The catalogue: title, the paint legend and "Give it a push", a wall label (the general one carries the wall text and fills its cell, so no band opens under it) that swaps to the plaque of the selected element (all plaques in one grid cell, so nothing shifts), and the checklist (a container query sets its columns): `ProjectList` (`ol#projects[data-project-list]`), server-rendered, each row with its specimen. Hovering or focusing a row selects its sheet (`ListBridge` in deferred layers). Without the scene (motion off, 3D off, no WebGL, or after it steps down) the hall still answers: each sheet of the elevation drawing is a real link to its project (`links` on `MobileFrame`, out of the tab order, the checklist being the list), pointing at a sheet or a row hangs its plaque and marks its sheet (`ListBridge` sets `data-scene-active` itself while the scene is not live), and the scene's host lets presses through to the drawing until it draws. On touch, a first tap on a sheet selects it and shows its label, a second opens it: the choosing tap does not push, and for 1.5 s a second tap within 56 px of the chosen sheet takes it even if it swung; a miss keeps the choice for 2 s before it clears. A tap that lands just beside a fingertip-wide sheet takes the nearest one within 24 px. The hall hangs the layout the page shows at the 64rem breakpoint (`matchMedia`, in both directions; `data-eq-hung` on the frame says which) and its camera takes the slot's measured shape, so after a resize the labels stay by their sheets. The hints name only what works: "Give it a push" and the hall's "Push a sheet" show only while the scene is live (`.eq-live-only`, under `html[data-scene-live]`), and the plaque's hint swaps between a live and a still wording, each in a pointer and a touch version ("Tap a sheet and its label hangs here; tap it again to open it."). Hints never print.
- **Project (hung alone):** the catalogue heading first (a phone opens on the title), then the sheet hung by itself with one weight per tool, sticky beside a catalogue raisonné entry: catalogue number, title, year, line, Medium (paint and family, then the stack), Dimensions (units of sheet and years in the collection), Status, Seen at (live and source), the image if any, and the notes as numbered sections (`loadProjectShowcase`). The weights are native toggle buttons (`aria-pressed`) in a fieldset; taking one off tips the arm (the scene swings to it; without motion the poster is redrawn tipped) and a live line says how far and quotes the first sentence of the entry naming that tool, or says the entry does not name it. Nothing is invented. Then the neighbouring elements on their wires and "The whole mobile". On paper the sheet hangs alone at a little over half the width beside its entry, on one leaf, nothing under 8pt (its labels and the entry's terms included).
- **Experience (the hung register):** beside the heading, the same career hung in the live mobile: one sheet a role, area its length; choosing a sheet finds its card, and pointing at a card turns its sheet (and outlines the card). Below, every role on one cascade, newest at the top. Each arm carries one role at one end and every earlier role at the other, and its pivot sits where they balance, weighed in months (`lib/register.ts`, tested). From 64rem the roles hang either side of the zigzag; on phones the arms fold and every role hangs from one wire down the right edge. Cards sway on hover or focus.
- **About (the studio wall):** the biography pinned as a sheet of paper, the materials as pinned cards each with a pencil study of a small mobile (one disc per skill), training as ruled index cards, and correspondence as a postcard. Pins and tilts come from a hash of each id.
- **Now (the drying line):** what is in hand pegged to a sagging wire (each sheet hangs at the parabola's depth; on phones the line scrolls sideways with snap, natively, so vertical swipes still scroll the page), then the day book: every dated entry by year on ruled paper, dates in pencil. `/changelog` redirects to `/now#log`.
- **Ask (the correspondence desk):** the heading and how it works held in a letter rack on the left, the letter paper and the letters received on the right; a thread page is one letter on paper with its replies.
- **Lab (the picture rail):** each study's still hung by two cords from a hook on a rail, with its wall label beneath; a study page hangs the live stage the same way beside its label. The rail is as wide as its bays (one study hangs one bay wide, centred), not the full page.
- **Resume:** the studio wall again: the chronology in pencil (every role as a bar on one time scale, hatched while running) beside the CV pinned as a sheet. In print only the sheet remains, black on white, on one A4 page with its sizes set in points (body 9.25pt, nothing under 8pt, highlights in two columns, each role's dates at the right of its title); the site URL shows, on screen and on paper, only for a public host. Link preview cards open for external links only, so an internal link never opens a card naming the local host.
- **Owner:** the sign-in, on the correspondence desk. The passphrase input has no `name` (read through a ref), so a submit before hydration cannot put it in a URL.
- **404 (the index's empty state):** the wire comes down to an empty hook, the arm lies tipped and its sheets are on the floor; every page still hangs from one rod below, in balanced rows (at most seven a row, rows as even as they divide), so no page hangs alone.

## Motion and interaction

- **The mobile (the signature).** On arrival the whole turns and the camera comes round from about 24 degrees to the side, so the depth shows before it settles face on. Under a fine pointer the camera keeps a few degrees of parallax. Choosing a sheet fades the others a little toward the wall. The pointer is a breath of air: its speed pushes what hangs near it, falling off with distance. Pointing at a sheet or at its row in the key (`data-scene-item="el:<n>"`) turns that sheet to face you and the label's figure turns red; a click on a sheet opens its project (taps too). Every movement comes to rest and the shared clock sleeps: measured, zero draw calls in two idle seconds after arrival, after a stir and after a selection.
- **Holding and pushing.** Press on a sheet and move: the sheet is held and follows the hand (the motion spread up its branch, the arm above it rocking), and the rest of the mobile answers through the coupled rig; let go (pointerup or pointercancel on the window, or a move with no button held) and it swings back and rings out. It leaves with the speed it had in the hand, so a quick fling swings harder than a slow drag. Pressing the wall beside the sheets and moving stirs the air instead, the size of the gesture (movement is summed per pointer event, a quick one counts a little more). For a moment after a push, hovering does not choose, so a push is not calmed by its own selection. "Give it a push" (shown only while the scene is live and motion is on) pushes the whole mobile through edge on.
- **No scroll traps.** The frame listens to `pointerdown`, `pointermove`, `pointerup`, `pointercancel`, `pointerleave` and `click`, all passive, with `touch-action: pan-y`; it never captures the pointer or prevents a default, so a vertical swipe over it scrolls. A press that moved more than 6 px is a push, not a click. A press released off the frame still ends: `pointerup` and `pointercancel` are heard on the window while pressed, a mouse move with no button held counts as the lost release, `dragstart` is cancelled, and the frame sets `user-select: none`, so a push that ends outside selects nothing.
- **Hover sway.** Hovering or focusing a hung thing (a card, a neighbour's mark, a picture on the rail, a sheet on the drying line, a label on the 404) sets `data-sway` on what hangs (`components/site/hover-sway.ts`, one delegated listener, no frames); the swing runs its whole 1.8 s and its own end takes the attribute off, so leaving early eases it back instead of snapping. With motion off nothing is set.
- **Motion off or reduced:** the scene never mounts (and unmounts if motion is turned off later): the elevation drawing is the same balanced mobile, still. Page changes crossfade. If the world ever runs with motion off, the rig snaps to its target instead of swinging.
- **Page changes:** view transitions named `eq-header`, `eq-canvas`, `eq-page-in` and `eq-page-out`.

## 3D

Plain three.js in the shared session root in viewport mode (`lib/scene/session.tsx`): view 0 on the root camera, lent to whichever frame is on the page (`data-scene-slot`), z-index 10 under the labels.

- Four draws: every sheet in one indexed mesh, every wire, arm and edge as camera-facing ribbons of fixed pixel width in another, and the same two again as shadows projected onto the wall (tier 2 only). Geometry is built once per set of projects; a frame only rewrites positions in place, with no allocations.
- Every sheet's cut edge is drawn too (a shade under its paint), so a sheet edge on is a line of steel, not nothing. The paint shader lights the side facing the camera: the front carries the status colour, the back is painted by age (pale when new, darker with the years); a key light, a sheen (a broad highlight where a sheet faces the light, and a bright rim as it turns edge on, so a sheet reads as steel plate with thickness), and a little shade toward edge on.
- Custom `ShaderMaterial`s (paint, rods with per-vertex tone, shadow) end with `colorspace_fragment`. After hours the shadows are faint (alpha 0.12), so they never read as more black sheets. Colours come from the CSS tokens and follow the theme (`watchTheme`).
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
