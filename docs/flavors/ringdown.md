# Ringdown

Last updated: 2026-12-23.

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
| Pen time            | On a project page the reader's scroll is the pen's time: 0 at the top, and the pen lifts at "The pen lifts"    |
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
- `envelope.ts`: the project page's oscillogram and decay envelope as SVG paths; `shares` (each section's share of pen time from its weight: its height on the page, or an estimate from its length before the page is measured), `starts`, `sectionSwings` (the swings a section spans), `penTime` (straight from the top of the page to the lift) and `sectionAt`.
- `pen-clock.ts`: the page's own drawing has one clock, whoever draws it. `swingsAfter` is the pace in closed form (1.6 swings a second, easing to 7.5 between 2.5 s and 7 s); the poster starts the clock when the page opens, the scene takes it where the poster has got to (`sceneTakes`) and writes its time back each frame (`sceneHolds`), and a step-down hands the poster the scene's time. A hover, a push or a dial setting ends the page's drawing (`penDone`, keyed by board so a scene still on the last page cannot end this one's).
- `path.ts` also gives `arcProfile` and `arcAt`: the share of a figure's line drawn by each share of its time. The scene inks by time and the poster by length (`pathLength`), so the poster maps time through the profile to stay at the same place on the figure.
- `pendulum.ts`: the About page's tuning pendulum: notch lengths 0.25 m to 1 m, `period` (2π√(L/g)), the bob's place on the rod.

Odd data is covered: no projects, one project, unknown statuses, implausible or missing years, unicode, and empty and duplicate slugs.

## Tokens (`flavors/ringdown/styles.css`)

- **Paper** (light): page `#f1ede4`, ink `#1c1a17`, plates on good paper `#fbf9f3` inside a platemark.
- **Night** (dark): the same instrument at night, with white ink on a black card. Page `#101113`, plates `#070708`, ink `#ece7dc`.
- One accent, aniline violet: `#5a3d98` on paper, `#b9a3ef` at night. It marks the current nav item, the pointed or current plate, the figure a push draws, and focus. Nothing else is coloured.
- The instrument has one palette, the engraving's (`--color-eng-*`, the card `--color-card`): the poster draws with it and the live scene reads the same tokens, so the two are one drawing. At night the engraving's tones are lifted off the page black and the stage carries a faint pool of lamplight (`--color-stage-glow`). `--color-brass` and `--color-steel` remain for the CSS brass of the dials, the bob and the weights. All are `light-dark()` pairs pinned by `data-theme`, and print resolves to the light values.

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

- **Home:** the title block, Figure 1 (the instrument on Plate I), the plates (three columns from md), then Experience as the instrument's record (each role a swing ringing down on one time scale from the month it began, one cycle for every two months it ran, the pen lifting where it ended; the running role still swings, in violet) and availability.
- **Projects (parameter space):** the counts, then the plot. Each plate is a point at its ratio and damping (Roman numeral, filled for active work, ringed for featured). Under it a console: the **Ratio** and **Damping** brass dials (native range inputs, dragged round on a fine pointer or by keys), and between them a small card that draws the dials' figure. Turning the dials walks a crosshair and reticle over the plot; the nearest plate's point and row light up, and at a plate's exact setting the read says "Found · Plate N" with a link, and the card draws that plate's own figure. A click on a point turns both dials to it (a 520 ms ease, instant with motion off). The instrument stands beside the plot (sticky from lg) and draws the dials' figure live, debounced. "Key to the plot" sits under the dials, in the column beside the sticky instrument. Below, the plates in catalogue order (`ProjectList`, `[data-project-list]`), each with its numeral, thumbnail and numbers; pointing at a row lights its point, draws the plate on the instrument and puts its line in Fig. 3's caption (`FigureHover` marks the caption from the page hover, whoever set it). Print drops the plot, dials, read-out and instrument and sets a plain list: numeral and plate, the name with its year and its line at full width, the numbers, then the key. On a phone the plot and dials come first, the list right after.
- **Project (pen time):** the title block first (above the instrument on a phone, at the head of the story's column from lg), then the instrument standing on this plate, sticky beside the story from lg, without the lettered parts (their key is Home's), with the **envelope** under it: the across swing against time inside its decay envelope, the story's sections marked on it as links, a cursor at the reader's place and "Lift" at the end. Scrolling the story moves the pen: at the top of the page the pen is down on a blank card (0), every pixel read moves it the same, so each section takes the share of the figure its height earns, and the pen lifts (1) as "The pen lifts" (`[data-pen-lift]`) comes to the reading line. The envelope's divisions are placed by the measured shares and move by translate, so nothing shifts; the sections' swing labels follow. The card's ghost shows the whole figure faint underneath. The sections come from `loadProjectShowcase`/`projectSections`, each headed with its mark number and the swings it spans. On a phone a slim bar sticks under the header with the plate's card and the envelope. The story ends at "The pen lifts" (the facts and "Made with"), then the neighbouring plates. Print shows the title first, the engraving at 40% beside the story, the whole figure, the links as text with their hosts, and no envelope.
- **Experience (the weights):** the roles hang as brass weights on a rod, each weight's height from the months the role ran, sticky beside the specs; the current role's weight is marked as the reader scrolls (`useSectionProgress`). Each role is a numbered spec with a table (length, terms, where, maker), its note, story and highlights, and the role it continued from or into. From md, the column the text leaves holds the role's own figure (`RoleTrace`, made by `figureFor` like a plate: the ratio steps up from 2 : 1 with each highlight, ten swings more for each year it ran, a running role lifted while its swing is wide), sticky beside the role and drawn by a scroll-driven CSS stroke (`view-timeline`) as the role is read: no script, no frame loop, whole with motion off and hidden on paper.
- **About (the tuning pendulum):** the particulars of the maker, then the pendulum: a rod with a notch per skill group and a brass bob that slides between them (a native range input, dragged on the bob or by keys, or by the "tune" button on each group). A finger slides the bob up and down the rod, as it hangs: its grip alone has `touch-action: none` (a margin round the 68 x 80 px bob), so a swipe anywhere else scrolls. The tuned group lights; the readout gives its length and period (a longer rod swings slower: 0.25 m is 1.00 s, 1 m is 2.01 s). With motion on the bob swings at that period. Then education as a maker's plate, and correspondence.
- **Now (on the bench):** the card on the table (a figure seeded by the date it was set down) beside what is in hand. The card is a control (`BenchCard`): drag along it, or the rule under it, or use the keys on its range input, to wind the pen back through the figure and forward to the lift (a CSS stroke cut by `--pen-t`, nothing runs between changes), then "The swing record": the log by year, each year with a vertical oscillogram.
- **Ask (the letter book):** the book's title page across the sheet (part, title, then how the book is kept, its counts and RSS, set in three columns from lg), then the letters in one column at reading measure: the composer on a ruled blank card inside a platemark, then the letters received. The thread and earlier-letters pages use the same book. The owner page is its key.
- **Lab (the notebook):** each experiment as a numbered entry with its still, aim, apparatus and result. An experiment's page puts the stage wide and its protocol (aim, method, apparatus, result) beside it.
- **Resume:** its own head ("The last plate"), then the sheet inside a platemark. It prints black on white on one balanced A4 sheet (`.rd-cv`): print sets the type in points, the body at 9.25pt and nothing under 8pt, with the highlights in two columns and each role's dates at the right of its title. The site's host shows, on screen and paper, only when it is public (`lib/host.ts`). The owner passphrase input has no `name` and is read through a ref.
- **404:** the index's empty state: the plot of parameter space with the crosshair at a setting where no plate stands, a blank card stamped "Blank" in violet, and every page listed by its numeral (the landmark "Every part of the catalogue", apart from the ruler's "Pages"). Static, so it needs no scene.

## Motion and interaction

- **Drawing (the signature).** When the page opens, the pen draws the page's figure on the page's pen clock (`pen-clock.ts`). With motion on the engraving's card opens blank (CSS, before any script) and the poster inks the figure itself (`PosterPen`, a Web Animation on the stroke, paused while the scene is shown); the scene picks the clock up where the poster has got to, and if it steps down mid-figure the poster carries on from the scene's time. Either way the figure is never swapped for a finished one or a blank card. The pace is 1.6 swings a second at first, so the first loops can be followed, and quickens smoothly to 7.5 between 2.5 s and 7 s. When the pen lifts, the remaining swing fades out (about 2.6 per second), and then the world calls `settle(false)`, so the clock is idle. Without script or with motion off the card shows the finished figure.
- **Pushing.** On a fine pointer, a click on the instrument pushes from the centre toward the pointer, and a drag pushes along the drag. On touch only a drag pushes (a tap does nothing, so stopping a scroll never pushes) (`touch-action: pan-y`, so a vertical swipe still scrolls). The release is heard on the window while a press is open: a press let go off the stage is withdrawn and ends there, so hovering back moves nothing. The stage takes no text selection or native drag. The button "Set the pendulums swinging" pushes from the keyboard. The new figure starts from where the pen is, draws in violet over the first, and dies away in turn.
- **Selection.** Hovering or focusing a plate (`data-scene-item="figure:<n>"`) shows its figure on the card and its line in the caption, and the scene draws that figure. The marks follow the page (`FigureHover`, `data-hover`), not the scene, so they hold with motion off, without WebGL and while the scene sleeps. The scene follows the page's hover through `hover.ts`, never the shared store's `hovered`. Tested in the browser: home, projects, a plate, the next plate, home.
- **Dials.** The dials' figure reaches the scene through `dial.ts`. The page hover outranks it, and it outranks the page's own figure; clearing it gives the page's figure back.
- **Scrub.** On a project page the reader's scroll writes pen time through `scrub.ts`. While it is set the world holds the pen there instead of running the clock: the head follows the scroll, and at the end the pen lifts (eased). Scrolling wakes the shared clock; when the scroll stops the world settles and the clock sleeps again. With motion off the envelope cursor and section marks step by section and the scene does not mount.
- **Motion off or reduced:** the scene never mounts. The poster is the same instrument with every figure drawn complete from the same model.

## 3D

R3F runs in the shared session root in slot mode (`createSessionScene`), mounted lazily into the stage's slot.

- **Three draws at most.** Every solid of the instrument (table, legs, gimbals, the three pendulums, the card, the pen and its arms) is one merged geometry drawn with one `ShaderMaterial`. Each vertex names its rig (an index into a `uRig` array of eight matrices: table, the three pendulums, the card, the pen, each arm), its tone and how its edges are inked. The ink is a screen-space ribbon, one mesh for the figure and one for a push (hidden until there is one). Measured: 2 draws a frame while drawing, 3 after a push.
- **The engraving's look, baked into the shader.** No textures, no environment map and no lights. Tones are the engraving's tokens; the wood is hatched at 38 degrees in screen space at the poster's own pitch and weight (5 drawing units, 0.55 wide, scaled to the canvas), the apron's end grain closer, and crossed in the shade; turned brass and steel carry the engraving's band from the light edge to the shaded one; every box edge, turning end, cap rim and silhouette is a fine ink line (from the UVs and the view angle, about a pixel wide by `fwidth`); the arms and pen are drawn in ink. The poster and the live instrument are the same drawing.
- The ink ribbon: lines thinner than 1.2 px are widened and faded a little by coverage, so fine lines stay crisp at any zoom. The reveal is a uniform on a preallocated buffer of 6,400 points, with a wet head at the pen. Both shaders end with `colorspace_fragment`.
- `frame()` writes poses, the rig matrices, uniforms and buffers in place, with no allocations per frame. The active item's string is made only when the figure changes. The camera (and the key light in view space) is placed only when the frame changes.
- `attach` builds the mesh and subscribes to the store, the page hover, the nudge requests, the dials, the scrub and the theme. `detach` unsubscribes and frees every geometry and material. `components/scene/__tests__/harmonograph-world.test.ts` attaches, detaches and attaches again, counts the three meshes and their disposals, checks that the drawing settles, that page focus and hover are followed while the store's `hovered` is ignored, that a push from the page and from the pointer each start a new figure, that the dials' figure is drawn over the page's and given back, that the pen follows a scrub, and that the scene picks the page's drawing up from the poster's clock and gives it back.
- **Its own monitor** (`RingdownMonitor`, logic in `frame-monitor.ts`, tested): it times the real gap between rendered frames, ignores the first second after a mount or wake (shader compiles, the first upload) and any gap long enough to be the clock asleep, so the slow opening swings are never read as slowness. Two slow one-second windows in a row (under 30 fps) step the pixel ratio down, 1.5 to 1 to 0.75, and only a scene still under 18 fps at 0.75 goes to the poster, which takes the drawing over at the same pen time. Context loss or tier 0 brings the poster back.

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

- In software WebGL (SwiftShader, 1440 x 900) the scene runs at about 30 to 45 fps at DPR 1 and the monitor settles at DPR 0.75 rather than giving up; with the CPU throttled 12 times it steps to the poster, which carries on the drawing from the scene's pen time. The drawing, the push (drag and the button) and plate hover redrawing were verified live.
- The figure paths are inline SVG, defined once per page. Home and Projects carry all nine (about 54 KB gzipped in the HTML).
- The dials' figure on the index card is traced on the main thread on each change (up to 6,400 points, about a millisecond); the scene is told after 160 ms of stillness.
- The e2e suite is `e2e/contract-ringdown.spec.ts`: the shared contract plus the dials, a point turning the dials, list hover, pen time, the pendulum, the weights, the ruler, the 404 and print (one resume page, its sizes read under print), no preview card on an internal link (previews are for external links only, kept clear of the header) and no key hints on a touch phone; then the gestures: the bob slid by a finger without scrolling, Fig. 3's caption following a row, the projects index printed as a list, each role's figure and the Now card's pen. `e2e/contract-ringdown-live.spec.ts` launches its own browser with SwiftShader for the live scene: press on the instrument, leave the stage, release, hover back, and no draw follows (it skips if the scene could not stay live on the machine).
