# Equipoise

Last updated: 2026-12-17.

The Equipoise edition (registry id `equipoise`) hangs the whole portfolio on one kinetic sculpture: a mobile in the modernist tradition, wire and steel arms carrying flat painted sheets, one sheet per project. It is shown the way a museum shows one, on a warm white wall with a catalogue beside it. The mobile is not an illustration of the data; it is computed from it, and it really balances.

| Equipoise convention | Carries                                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------------------ |
| Element              | One painted sheet per project, numbered in catalogue order (`01`, oldest at the top)                   |
| Paint                | Status: red active, blue maintained, yellow in progress, black archived, white for an unknown status   |
| Area                 | Years in the collection: `1 + 0.45 x span`, span capped at 10; a year that is not a number counts as 0 |
| Silhouette           | Cut from the slug: disc, leaf, teardrop, kidney, crescent or fin, each scaled to unit area, hung plumb |
| Arms                 | Pivots solved from the weights (sheets weigh their area, rods 0.06 a unit) so every arm hangs level    |
| Selection            | Pointing at a sheet, or at its row in the key, turns that sheet square to you and the others settle    |
| Wall label           | Every page with the mobile captions it like a museum label: who, what, when, materials                 |
| Parts                | The mobile, Elements, Chronology, Studies, Biography, In the studio, Correspondence, Curriculum vitae  |

## The model (`flavors/equipoise/lib/mobile`)

Pure, deterministic and tested (`lib/__tests__/mobile.test.ts`); the poster, the labels, the picker tile and the scene all read the same model.

- `hash.ts`: FNV-1a over code points and mulberry32, so unicode and empty slugs hash.
- `silhouette.ts`: six families, 48-point outlines, unit area, the hole above the centroid so a sheet hangs plumb.
- `elements.ts`: paint, span and area from a project (`plausibleYear` accepts 1950 to 2200, as a number or a four-digit string).
- `balance.ts`: a cascade. Each arm carries a head (a sheet or a small sub-mobile) and the rest of the tail; the arm is long enough that the two never touch, side by side or stacked, and the pivot sits where the torques cancel (`pivot`). A frontier of up to 8 layouts per subtree is kept and the root picks the one closest to the frame's 5:6 aspect. Arms bend slightly, as rolled steel does.
- `rig.ts`: the motion. Per node yaw, two swings and the arm's pitch in `Float64Array`s, a fixed 1/120 s step (at most 8 a frame), semi-implicit Euler, damping floored so every mode dies in a few seconds, and a snap to rest below 1e-3. A facing target turns the chosen sheet's world yaw to 0 (mod half a turn) while the others get extra damping.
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
- **Page header.** The part of the catalogue in small caps, the title, a lede, the key facts as a definition list.
- **Footer.** Email and Copy email, the other pages and socials, then the colophon.

## Pages

- **Home:** the name and line, availability, then the mobile in its frame with the wall label; Chronology (every role on one time scale, a rod from start to end weighted by a disc, red while running); the key (every element with its specimen, number, name, line, status and year).
- **Projects:** the mobile, the counts (elements, still moving, years) and a short note on how it is made; the full key with a paint legend.
- **Project:** the facts (made, status, the first three of the stack), the same mobile with this element turned to face you, the story, the wall label (the specimen, the family and size in words, the stack), and the elements either side.
- **Experience:** the chronology, then every role in full.
- **About:** the biography, materials (skills), training, contact.
- **Now:** what is in hand, then the log by year. `/changelog` redirects to `/now#log`.
- **Ask:** correspondence, letters numbered `Letter 014`.
- **Lab:** studies, each on its own page.
- **Resume:** the curriculum vitae, one sheet, black on white in print.
- **Owner:** the sign-in. The passphrase input has no `name` (read through a ref), so a submit before hydration cannot put it in a URL.
- **404:** "Nothing hangs here": a static drawing of an arm out of balance, an empty hook, and its red sheet on the floor.

## Motion and interaction

- **The mobile (the signature).** On arrival it turns a little and settles in about four seconds. The pointer is a breath of air: its speed pushes what hangs near it, falling off with distance. Pointing at a sheet or at its row in the key (`data-scene-item="el:<n>"`) turns that sheet to face you and the label's figure turns red; a click on a sheet opens its project (taps too). Every movement comes to rest and the shared clock sleeps: measured, zero draw calls in two idle seconds after arrival, after a stir and after a selection.
- **No scroll traps.** The frame listens to `pointermove` (fine pointers), `pointerleave` and `click` only, all passive; it never captures the pointer or prevents a default, so a swipe over it scrolls.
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
| `/projects/<slug>`     |        164.2 KB |  180 KB |
| `/owner`               |        162.9 KB |  180 KB |
| `/ask`                 |        173.9 KB |  240 KB |
| `/lab/signature-field` |        161.4 KB |  170 KB |
| Fonts                  |      2 preloads |       3 |

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.eq.prefs`), `lib/scene/*` and `components/semantic/scene/*`, `lib/command/standard-actions.ts` with `use-command-dialog` and `use-command-menu`, `use-command-trigger`, `use-trigger-toggle`, `ClickSound`, `TouchHaptics`, the ask hooks and loaders (and `visitorName` from `lib/ask/format.ts`), `lib/resume/load.ts`, the lab shader and accent hook, `use-link-preview`, `use-copy-email`. It adds nothing to shared code. The picker tile is drawn by this edition's own generator from the sample projects.
