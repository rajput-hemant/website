# Ringdown

Last updated: 2026-12-22.

The Ringdown edition (registry id `ringdown`) presents the portfolio as the catalogue of a harmonograph. A harmonograph is the Victorian drawing table where damped pendulums move a pen across a card. As the swing dies away, the pen draws a Lissajous figure that shrinks toward rest. Each project is one figure, printed as a plate with its caption (ratio, phase, damping), as in a nineteenth-century scientific instrument catalogue. The instrument itself sits at the head of the page: turned wood, brass weights and steel rods, with the pen arm and the card on the table. When the page opens it draws the page's figure in real time. Once the pendulums come to rest the clock stops. A visitor can push the pendulums to set them swinging again, and the new figure overlays the first in violet and dies away in turn.

| Ringdown convention | Carries                                                                                                        |
| ------------------- | -------------------------------------------------------------------------------------------------------------- |
| Plate               | One per project, in catalogue order, numbered in Roman (`Pl. IV`)                                              |
| Ratio               | From the stack: one tool swings in unison (1 : 1), more tools give harder ratios, up to 7 : 4                  |
| Mistuning           | A small detune from the slug hash, so the figure turns as it shrinks (the drawings' characteristic weave)      |
| Damping             | From the status: active lifts the pen with 46% of the swing left, in progress 30%, maintained 20%, archived 6% |
| Length              | From the years the project has run: 30 swings plus 10 a year, up to 6 years                                    |
| Phase               | From the slug hash: a figure is always drawn the same                                                          |
| Third pendulum      | A featured project hangs the table on a rotary pendulum too: loops within the loops                            |
| Selection           | Pointing at or focusing a plate draws its figure on the instrument's card and names it in the caption          |
| Parameter space     | The projects index plots every plate by ratio (across) and damping (up, log); two brass dials walk the plot    |
| Pen time            | On a project page the reader's scroll is the pen's time: the figure is drawn by the end of the story           |
| Parts               | Title page, The plates, Particulars, Experiments, Biography, On the bench, Correspondence, Curriculum vitae    |

## The model (`flavors/ringdown/lib/harmonograph`)

The model is pure, deterministic and tested (`lib/__tests__/harmonograph.test.ts`). The poster, the plates, the labels, the picker tile and the scene all read it.

- `hash.ts`: FNV-1a and mulberry32.
- `figure.ts`: turns a project into a `Figure`. A figure has two lateral swings (x, y), each with an amplitude, frequency, phase and damping, plus an optional rotary table swing, a length in swings, and a reach that keeps the whole figure on the card. `positionAt` writes the pen, the table and the card point for a time in swings into a caller's array. `traceInto` fills a preallocated buffer, so nothing is allocated. `nudged` gives the swing after a push: the pen stays exactly where it was, the push adds speed, and only the push is limited so the figure stays on the card. Caption text comes from `ratioText`, `phaseText`, `dampingText` and `roman`.
- `path.ts`: Douglas-Peucker simplification and a compact SVG path (absolute move, then relative lines to 0.1). The nine sample figures come to about 54 KB gzipped. They are written once per page in `FigureDefs` and placed by `<use>`.
- `instrument.ts`: the instrument as solids (boxes and turned cylinders) in table coordinates: the legs, apron and top, the two pen pendulums with their gimbals, the table pendulum, the card platform and the pen arms. It also holds two camera frames, wide (2:1 from 768 px: the table across most of the width, legs cropped by the frame) and tall (4:5: the whole instrument standing, feet to pendulum tops), and `project`, which uses the same pinhole math as three's `PerspectiveCamera` (tested against it).
- `engraving.ts`: the static instrument as an engraving. Each solid's outline is projected and its convex hull filled in painter's order, in three layers: under the table, the table, on the table. The card's plane comes out as an affine matrix, so a figure drawn in card units lands exactly on the card. `placeLabels` sets the lettered parts A to E. Each anchor is on a part that holds still or nearly so (A and B on the outer edge of their gimbal plates, C on the flank of its weight, D on the arm, E on the card's corner), so the letters stay on their parts while the live instrument swings. It tries sixteen directions around each anchor, starting from the preferred one, at growing gaps. A letter must stay inside the frame, never touch another letter or any anchor, and sit nearer its own anchor than any other by a clear margin. Tests cover both frames and crowded, collinear and ringed anchors.
- `board.ts`: `encodeBoard` and `decodeBoard` for the scene store (anything malformed reads as an empty table), `figureItem` and `itemFigure`.
- `hover.ts`: the page's hover, written by `FigureHover` from the plates and read by the scene.
- `nudge.ts`: the "Set the pendulums swinging" button's request to the scene.
- `space.ts`: parameter space. Ratio runs 0.94 to 2.06 across (linear), damping 0.008 to 0.1 up (log). `pointsOf` places every figure (two figures at the same setting are set a hair apart, seeded, so each stays findable), `nearest` and `found` (within 0.03 of a point), `dialFigure` (a found plate's own figure, or a new one at the dials' ratio and damping with the nearest plate's phases, so walking toward a plate morphs into it), `labelSide` (a crowded point's numeral goes below, one near the right edge to the left).
- `dial.ts` and `scrub.ts`: the dials' figure and the reader's pen time, as small channels the scene subscribes to.
- `envelope.ts`: the project page's oscillogram and decay envelope as SVG paths, `sectionSwings` (the swings a section spans) and `penTime` (the reader's place against the sections' tops, as 0 to 1).
- `pendulum.ts`: the About page's tuning pendulum: notch lengths 0.25 m to 1 m, `period` (2π√(L/g)), the bob's place on the rod.

Odd data is covered: no projects, one project, unknown statuses, implausible or missing years, unicode, and empty and duplicate slugs.

## Tokens (`flavors/ringdown/styles.css`)

- **Paper** (light): page `#f1ede4`, ink `#1c1a17`, plates on good paper `#fbf9f3` inside a platemark.
- **Night** (dark): the same instrument at night, with white ink on a black card. Page `#101113`, plates `#070708`, ink `#ece7dc`.
- One accent, aniline violet: `#5a3d98` on paper, `#b9a3ef` at night. It marks the current nav item, the pointed or current plate, the figure a push draws, and focus. Nothing else is coloured.
- The engraving has its own tokens (`--color-eng-*`), and so does the 3D (`--color-wood`, `brass`, `steel`, `card`, `light`). All are `light-dark()` pairs pinned by `data-theme`, and print resolves to the light values.

## Type

- **Old Standard TT** 400, roman and italic, for names, titles, reading and captions: a nineteenth-century modern.
- **Instrument Sans** for the interface, labels and the figures' numbers.
- Three preloads, within the limit.

## Layout and chrome

- **Header.** The name and "Ringdown" in small capitals, Ctrl K, "Night" or "Paper", and Customize, over the **plate ruler** (`PlateRuler`): an engraved scale across the page with a division for every part (I Home to VIII Resume), each numbered in Roman with its label and its part in italic, and a violet index that slides to the current part. It is the `Pages` navigation landmark and holds every page. On a phone the scale is wider than the screen and scrolls sideways, the current part kept in view.
- **The instrument** (`Instrument`): a stage at 2:1 (wide) or 4:5 (tall). It holds the engraving as the poster, a lettered overlay (A to E, with leaders, positioned by CSS custom properties from the model, so nothing shifts when the scene arrives) and the live scene's slot. The caption gives the figure number, what is on the table, the key to the parts, and the push hint. The hint shows only while the scene is live and motion is on.
- **Plates** (`FigurePlate`): a square of paper with a platemark, its figure in fine ink and `Pl. N`, then the name, the line, the numbers (ratio, phase, damping), and the status, year and pendulum count.
- **Footer.** Email and Copy email, the other pages and socials, then the colophon.

## Pages

No page uses the shared `PageHeader` or `SectionHead`: every page has its own head in the catalogue's language (a part label, a title, a lede).

- **Home:** the title block, Figure 1 (the instrument on Plate I), the plates (three columns from md), then Experience and availability.
- **Projects (parameter space):** the counts, then the plot. Each plate is a point at its ratio and damping (Roman numeral, filled for active work, ringed for featured). Under it a console: the **Ratio** and **Damping** brass dials (native range inputs, dragged round on a fine pointer or by keys), and between them a small card that draws the dials' figure. Turning the dials walks a crosshair and reticle over the plot; the nearest plate's point and row light up, and at a plate's exact setting the read says "Found · Plate N" with a link, and the card draws that plate's own figure. A click on a point turns both dials to it (a 520 ms ease, instant with motion off). The instrument stands beside the plot (sticky from lg) and draws the dials' figure live, debounced. Below, the plates in catalogue order (`ProjectList`, `[data-project-list]`), each with its numeral, thumbnail and numbers; pointing at a row lights its point. Then "Key to the plot". On a phone the plot and dials come first, the list right after.
- **Project (pen time):** the instrument standing on this plate, sticky beside the story from lg, with the **envelope** under it: the across swing against time inside its decay envelope, the story's sections marked on it as links, a cursor at the reader's place and "Lift" at the end. Scrolling the story moves the pen: at the top the figure is wide and barely begun, by the last section it has shrunk to rest, and at the end the pen lifts. The card's ghost shows the whole figure faint underneath. The sections come from `loadProjectShowcase`/`projectSections`, each headed with its mark number and the swings it spans. On a phone a slim bar sticks under the header with the plate's card and the envelope. The story ends at "The pen lifts" (the facts and "Made with"), then the neighbouring plates. Print shows the whole figure and hides the envelope.
- **Experience (the weights):** the roles hang as brass weights on a rod, each weight's height from the months the role ran, sticky beside the specs; the current role's weight is marked as the reader scrolls (`useSectionProgress`). Each role is a numbered spec with a table (length, terms, where, maker), its note, story and highlights, and the role it continued from or into.
- **About (the tuning pendulum):** the particulars of the maker, then the pendulum: a rod with a notch per skill group and a brass bob that slides between them (a native range input, dragged on the bob or by keys, or by the "tune" button on each group). The tuned group lights; the readout gives its length and period (a longer rod swings slower: 0.25 m is 1.00 s, 1 m is 2.01 s). With motion on the bob swings at that period. Then education as a maker's plate, and correspondence.
- **Now (on the bench):** the card on the table (a figure seeded by the date it was set down) beside what is in hand, then "The swing record": the log by year, each year with a vertical oscillogram.
- **Ask (the letter book):** a spine on the left (part, title, how the book is kept, counts, RSS), sticky from lg, and the letters on the right: the composer on a ruled leaf, then the letters received. The thread and earlier-letters pages use the same book. The owner page is its key.
- **Lab (the notebook):** each experiment as a numbered entry with its still, aim, apparatus and result. An experiment's page puts the stage wide and its protocol (aim, method, apparatus, result) beside it.
- **Resume:** its own head ("The last plate"), then the sheet inside a platemark. It prints black on white on one A4 sheet (`.rd-cv`; print sets the root at 9.75px). The owner passphrase input has no `name` and is read through a ref.
- **404:** the index's empty state: the plot of parameter space with the crosshair at a setting where no plate stands, a blank card stamped "Blank" in violet, and every page listed by its numeral. Static, so it needs no scene.

## Motion and interaction

- **Drawing (the signature).** When the scene mounts, the pendulums swing and the pen draws the page's figure. The pace is 1.6 swings a second at first, so the first loops can be followed, and quickens smoothly to 7.5 between 2.5 s and 7 s. When the pen lifts, the remaining swing fades out (about 2.6 per second), and then the world calls `settle(false)`, so the clock is idle.
- **Pushing.** On a fine pointer, a click on the instrument pushes from the centre toward the pointer, and a drag pushes along the drag. On touch only a drag pushes (a tap does nothing, so stopping a scroll never pushes) (`touch-action: pan-y`, so a vertical swipe still scrolls). The button "Set the pendulums swinging" pushes from the keyboard. The new figure starts from where the pen is, draws in violet over the first, and dies away in turn.
- **Selection.** Hovering or focusing a plate (`data-scene-item="figure:<n>"`) shows its figure on the card and its line in the caption, and the scene draws that figure. The marks follow the page (`FigureHover`, `data-hover`), not the scene, so they hold with motion off, without WebGL and while the scene sleeps. The scene follows the page's hover through `hover.ts`, never the shared store's `hovered`. Tested in the browser: home, projects, a plate, the next plate, home.
- **Dials.** The dials' figure reaches the scene through `dial.ts`. The page hover outranks it, and it outranks the page's own figure; clearing it gives the page's figure back.
- **Scrub.** On a project page the reader's scroll writes pen time through `scrub.ts`. While it is set the world holds the pen there instead of running the clock: the head follows the scroll, and at the end the pen lifts (eased). Scrolling wakes the shared clock; when the scroll stops the world settles and the clock sleeps again. With motion off the envelope cursor and section marks step by section and the scene does not mount.
- **Motion off or reduced:** the scene never mounts. The poster is the same instrument with every figure drawn complete from the same model.

## 3D

R3F runs in the shared session root in slot mode (`createSessionScene`), mounted lazily into the stage's slot.

- The instrument's solids are cylinder and box geometries, merged per moving rig and material: table, pendulum A, pendulum B, the table pendulum and card, plus the pen and its two arms. The materials are `MeshStandardMaterial`. Its colours come from CSS tokens and follow the theme (`watchTheme`).
- Lighting and surfaces (`components/scene/surfaces.ts`): a warm key from high on the left, a cool fill from behind on the right for the rims, and a low hemisphere so the shadow sides stay dark. The wood carries a seeded, tiling grain drawn once on a 512 px canvas (close, wandering lines like an engraver's cut, as `map` and a light `bumpMap`), running along the top and along each turning. The brass and steel reflect a small equirectangular room (a window high on the left, a paler wall, the bench below) that the renderer prefilters once, so metal reads as turned brass rather than brown plastic. Both textures are made on `attach` and disposed on `detach`; nothing is made per frame.
- The ink is a screen-space ribbon, one mesh for the figure and one for a push. Lines thinner than 1.2 px are widened and faded by coverage, so fine lines stay crisp at any zoom. The reveal is a uniform on a preallocated buffer of 6,400 points, with a wet head at the pen. The shader ends with `colorspace_fragment`.
- `frame()` writes poses, uniforms and buffers in place, with no allocations per frame. The active item's string is made only when the figure changes. The camera is placed only when the frame changes.
- `attach` makes the textures, builds the meshes and subscribes to the store, the page hover, the nudge requests and the theme. `detach` unsubscribes and frees every geometry and material. `components/scene/__tests__/harmonograph-world.test.ts` attaches, detaches and attaches again, counts the disposals, and checks that the drawing settles. It also checks that page focus and hover are followed while the store's `hovered` is ignored, and that a push from the page and from the pointer each start a new figure. It also checks that the dials' figure is drawn over the page's and given back, and that the pen follows a scrub forward and back.
- `SceneMonitor` steps down tiers. Context loss or tier 0 brings the poster back.

## Sound

The shared engine (`lib/sound/voices.ts` in this edition) provides `tap`, `pluck`, `lamp`, `draught`, `chime` and `hang`, described as the instrument cabinet's small sounds.

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.rd.prefs`), the shared showcase layer (`ProjectList`, `useDragValue`, `useSectionProgress`, `loadProjectShowcase`, the edition contract), `lib/scene/*` and `components/semantic/scene/*`, the shared command, ask, resume, lab and link-preview hooks, `ClickSound`, `TouchHaptics` and `use-copy-email`. It adds nothing to shared code. The picker tile draws three plates from the sample projects.

## Budgets

Measured with `bun run budget` after a production build (first-load JS, gzip):

| Route                             | Measured | Ceiling |
| --------------------------------- | -------- | ------- |
| `/f/ringdown`                     | 162.0 KB | 180 KB  |
| `/f/ringdown/projects`            | 168.0 KB | 180 KB  |
| `/f/ringdown/projects/[slug]`     | 168.0 KB | 180 KB  |
| `/f/ringdown/about`               | 163.3 KB | 180 KB  |
| `/f/ringdown/work`                | 161.8 KB | 180 KB  |
| `/f/ringdown/owner`               | 164.8 KB | 180 KB  |
| `/f/ringdown/ask`                 | 175.7 KB | 240 KB  |
| `/f/ringdown/lab/signature-field` | 163.2 KB | 170 KB  |

Three font preloads (Old Standard TT roman and italic, Instrument Sans), within the limit of three.

## Known limits

- In software WebGL (SwiftShader), the performance monitor can drop the scene to the poster a few seconds in. The drawing, the push and the idle clock were verified with the monitor held.
- The figure paths are inline SVG, defined once per page. Home and Projects carry all nine (about 54 KB gzipped in the HTML).
- The dials' figure on the index card is traced on the main thread on each change (up to 6,400 points, about a millisecond); the scene is told after 160 ms of stillness.
- The e2e suite is `e2e/contract-ringdown.spec.ts`: the shared contract plus the dials, a point turning the dials, list hover, pen time, the pendulum, the weights, the ruler, the 404 and print.
