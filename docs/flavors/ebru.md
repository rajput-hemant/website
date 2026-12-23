# Ebru

A marbler's sample book. Every project is a sheet pulled from a size bath, pasted into the book with a numbered ticket, its pots of ink beside it and a line on how it was made. The signature is the bath itself: a live tray of size on the home page and on each project page, where the page's sheet is made drop by drop and rake by rake, and where the visitor can draw a stylus or a comb through the ink and let drops fall. The projects index is a sample fan, and each project page is that sheet's recipe, made in the bath step by step as it is read.

The name is the Turkish word for the craft (from the Persian _ebrî_, "cloud-like"). The edition id is `ebru`, the CSS prefix `eb-`, the prefs key `hr.eb.prefs`.

| Ebru convention | Carries                                                                                                                                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sample          | One per project, in catalogue order, numbered `No. 01`, with a pasted ticket naming its pattern                                                                                                                     |
| Pattern family  | From the status: archived is a plain stone (battal), maintained is combed going and coming (gel-git, or chevron with three tools or more), active is combed fine (nonpareil), work in progress floats (suminagashi) |
| A step further  | Five tools or more, or a feature, carry a sheet one rung up the ladder: nonpareil becomes bouquet; a featured work in progress is turned into the nightingale's nest (bülbül yuvası)                                |
| Comb pitch      | From the tools: tines 15 mm apart with none, down to 8 mm with eight or more                                                                                                                                        |
| Stone size      | From the years: every year a project sits before the newest, its stone is thrown finer (more stones, smaller)                                                                                                       |
| Pots and paper  | From the slug hash and the sample's place on the shelf, so neighbours rarely share a palette and a sheet is always pulled the same; a stone also takes its set's ground pot, which ends in the veins                |
| Selection       | Pointing at or focusing a sample lays its sheet on the bath, lifts the old one, and makes the new one in the clean size                                                                                             |
| Parts           | Title leaf, The samples, The marbler, Trials, The recipe book, On the bench, Correspondence, Curriculum vitae                                                                                                       |

## The model (`flavors/ebru/lib/marbling`)

- `marble.ts` is mathematical marbling after Jaffer and Lu. A drop at C of radius r maps every point outside it to `C + (P - C) * sqrt(1 + r^2 / |P - C|^2)`, which keeps area exactly. A tine moves points along its line by `z * exp(-d / lambda)`; a rake sums its two nearest tines, alternating sign for gel-git and chevrons. Waves shear, a vortex turns by `angle * exp(-h / lambda)`, and the serpentine rake (bouquet) is a tine pass along a sine.
- Every operation is packed into eight floats (`OP_FLOATS`). A pixel is rendered by walking the operations backwards from the finished sheet: each is undone in turn until the point lands inside a drop, whose ink it takes, or runs out, and shows paper. The walk is exact at any resolution, so a plate, a thumbnail and the live bath show the same sheet. The serpentine is undone by an eight-step fixed point (exact to a thousandth of the bath height); everything else is closed form.
- A frame part way through the making is rendered exactly too: the first `done` operations in full and the next at `partial` strength (a drop at `r * sqrt(t)`, a rake at `t * z`).
- `sheet.ts` reads a project into a `Sheet`: the family, the inks and paper, the operations, the counts for the caption (`162 drops, 2 rakes, tines at 20 mm`) and a marbler's note. A stone ground first floats the set's ground pot over the whole bath and a margin (one drop wider than the field), as the first colour on fresh size spreads furthest; every later colour is sprinkled over it on a shuffled jittered grid, so the earlier ink closes to veins and no paper is left bare. A combed ground throws 1.7 times the area in even drops and is capped at 440 drops (past that its stones grow). A plain stone (battal) is thrown as Turkish stone paper is: after the ground, its last three colours are each sprinkled over the whole field in turn, the first wide and loose, each later one a little smaller and more even (shares of the area 0.65, 0.6 and 0.55, jitter 0.8 to 0.45), so later stones press the earlier into veins and polygons and no one colour floods the sheet. Any earlier colours are thin veins (an eighth of the drops). Measured over the sheet, the ground keeps about a fifth and the three stone colours about 16, 26 and 40 percent (before: the last colour took about 70). A newer sheet throws fewer, broader stones. Every sheet fits the shader's 512 operations.
- The bouquet takes a finer ground (0.75 of the stone size) and, after the nonpareil comb, a swinging comb along the stripes: tines three nonpareil rows apart, reach (lambda) half a row, a swing every four rows. The swing is set so `z / lambda * amp * 2 pi / period` is 0.85: the map stays one to one (no fan folds over itself) and the serpentine's fixed point converges, so the walk back is exact. That catches each run of arches on a tine and opens it into a fan. Two gentle seeded waves follow (one along the stripes, a long swell; one across, a slow drift), so the fans lean and breathe a little from row to row instead of standing in a regular grid; both are shears, undone exactly.
- `dish.ts` is the same marbling worked on outlines instead of pixels, for the test dishes: every ink is a closed outline, a new drop moves every point outside it by the drop map above (so area is kept and older inks open into rings), a comb carries points along a stroke falling off as `exp(-d / reach)` from the nearest tine, long edges are split as outlines stretch (at most 1400 points an ink, 120 inks a dish). A drop grows as one drop of the final size (r1 then r2 is sqrt(r1^2 + r2^2)), which is how it is animated. Drawn as SVG paths, oldest first.
- `raster.ts` pulls a sheet into RGB bytes on the CPU (one sample per pixel, three on edges). `preview.ts` uses it on the server for tiny PNG data URLs (24 by 24 for a plate, 32 by 16 for the bath): the ground under every painted canvas, and what shows with no script.
- `glsl.ts` is the same walk in GLSL, shared by the plate painter and the live bath.
- `board.ts` encodes the page's sheets for `data-scene-board` and each plate's `pull`. `hover.ts` is the page's own hover (DOM state). `requests.ts` carries the bath's buttons ("Drop ink", "Draw the comb", "Pull again") to the world.

## Tokens (`flavors/ebru/styles.css`)

A bookbinder's palette: a warm laid-paper ground and a near-black ink by day, a green-black board and cream ink by lamplight, and a madder accent that warms to a coral in the dark. Text never sits on raw ink: names, numbers and patterns are set on paper tickets (`--color-ticket`, always light, with its own ink and accent) or on the page's ground.

| Pair                    | Light              | Dark  |
| ----------------------- | ------------------ | ----- |
| Ink on ground           | 13.60              | 14.53 |
| Soft on ground          | 7.55               | 9.45  |
| Faint on ground         | 5.34               | 6.38  |
| Faint on leaf           | 5.89               | 5.70  |
| Accent on ground        | 6.50               | 8.28  |
| Ticket ink on ticket    | 15.39              | 12.89 |
| Ticket accent on ticket | 6.81 (dark ticket) |       |

## Type

- Libre Caslon Text (400, roman and italic) for the book: names, ledes, captions, the pattern names in italic as a marbler's ticket writes them.
- Instrument Sans (variable, width axis) for labels, numbers and the chrome, set a little condensed (`font-stretch: 88%`) and tracked like a binder's stamped labels.
- Three font preloads, within the budget.

## Layout and chrome

No route uses the edition's `PageHeader` or `SectionHead` any more; each page is laid out as a piece of the marbler's studio (`flavors/ebru/showcase.css`).

- Navigation: a rack of ink pots along the top (`nav-links.tsx`), one pot for every page in that page's own ink, with its word under it. The current page's pot has its brush standing in it (`aria-current="page"`). The rack scrolls sideways on a phone if it must; the page never does.
- Home: the title leaf, the bath as Fig. 1, the samples shelf and the chronology, each shelf with its own label and a link onward.
- Projects (`components/fan`): the sample fan. Every project is a blade riveted at one corner, rendered by the shared `ProjectList` on the server (an `ol` of links in catalogue order), turned in CSS 3D (`rotate` by `--i` times `--step`, a `translateZ` per blade). Beside it the reading for the lifted blade (name, tagline, pattern, pots, "Open sample No. NN"), and the key to the fan below. On paper the fan is the plate and every reading is set under it, two to a row.
- Project page: the recipe. The bath sticks beside the text from lg (above it, sticky, below lg). The text is the marbler's card and five steps (`lib/marbling/recipe.ts`): skim the size, throw the ground, drop the colours, draw the comb, pull the sheet. Each step has a test pull (120 to 170 px) beside that part of the project's own sections; a step with no part of the story is a short beat (38svh from lg, 30svh below), a step with words 56svh; the last step lists the stack, the sheet as the book keeps it, and the reader's pull.
- About: the recipe book. Contents with leader dots and folios, then leaves: the foreword (the bio), the size (where and how to write), the pots (one pot of a named pigment per skill group, its pigments run on as a list) with the test dish beside them, and the papers (the training, each with a paper swatch).
- Work: the drying line. The chronology is the line; every role hangs under its own sheet (from the role's dates and highlights) on two pegs, with the role on the leaf beneath. A running role is combed fine; ended roles take the book's other families in turn (gel-git, a plain stone, floated rings).
- Now: the bench. What is in hand is a row of pinned tickets on a board of floated rings the width of the bench (a test dish, so it takes drops and the comb); the changelog is the bench book, a ledger by year with year tabs in the margin.
- Resume: the card on screen; on paper one A4 sheet at about 9pt body and nothing under 8pt, the roles down a wide column, skills and schooling beside them, the projects two to a row across the foot. The site's host is shown only when it is public (`lib/host.ts`). Link previews open for external links only, never over the header.
- Ask: a letter on marbled letterhead (the composer) with a postscript on how letters are answered, then the letters received. A thread is the letter on its own; older pages are the letter file.
- Lab: the trial board, a small tray per experiment, and trays still skimmed and waiting up to three. A trial's page has its notes in the margin and the tray beside them.
- 404: the fan's empty state, a fan of blank cards (each with a stripe of its page's ink), one for every page of the book, each a link.
- The header keeps the theme toggle on phones (the word "Daylight" or "Lamplight" hides; the mark and its label stay). The ⌘K trigger and Customize both toggle shut on a second click and carry `aria-expanded`.

- A project on paper is two sheets: the bath is Fig. 1, set into the head of the recipe at a third of the width, the title and lede beside it and the marbler's card under it; the steps follow with small test tiles. Fig. 1 prints the sheet the screen has already painted (whichever crop is painted, cropped to the plate), never the small pull; with nothing painted it is left off the paper.

## Motion and interaction

- The fan (`fan-hand.tsx`, loaded when the browser is idle): a native range (`Spread the fan`) sets `--spread`, and `useDragValue` lets a sideways drag on the fan do the same (`touch-action: pan-y`, so a vertical swipe scrolls). A press on a blade's name or tip drags the fan, not the link (`dragstart` is prevented on the fan and the links are `-webkit-user-drag: none`; before, the link's native drag took the pointer and the browser cancelled it). Let go of a moving drag and the spread runs on and slows (a fling, frames only while it runs). On a container under 480 px the fan opens all the way, the blades are longer (80 percent of the container) and the names a size down, set from the blade's tip, so every name is whole at 390. On a wide screen the range and its hint share one row under the fan, and the fan's length leaves room for them, so both are in the first view at 1440 by 900. The blades are board: a stacked edge shows their thickness, a sheen lies on the faces turned toward the window (the cosine of the blade's angle), a lifted blade turns on its long edge and a pulled one springs out. A sideways wheel swipe spreads it; an up or down wheel scrolls the page. A mouse or pen lifts the blade under it, found by its angle about the rivet (`lib/fan.ts`, closed form). A blade's link is its tip and its named edge, so no link hides under the next blade; a click anywhere else on a blade opens the same link. On touch the first tap pulls a blade free and shows its reading, the second opens it; Escape puts it back. Focus lifts the blade, and the arrow keys, Home and End walk the blades.
- The recipe (`components/recipe`, loaded when idle): `useSectionProgress` over the steps sets `aria-current="step"` on the one being read and tells the bath how much of the sheet to make (`recipe-store.ts`). The bath holds the making at that operation: reading on makes on from where it stands; reading back lays a sheet on, lifts it and makes again to that step. The still poster follows the same limit, so with no WebGL, at tier 0, or with motion off the bath still shows each step. A reader who drops ink or draws the comb takes the bath: the recipe waits until "Pull again" hands it back.
- "Pull the sheet" (shown only while the live bath is there) lays the paper on the size and lifts it. Pressed while the sheet is still being made, the pull is kept: the making is finished at once and the pull follows; meanwhile the button reads "Pulling when it is made" (`aria-disabled`), a status line says why, and the clock stays awake for it. The pull, once hung, is scrolled into view. The pull: the world renders one flat frame (no height, no window, no meniscus) the same frame the paper goes down, copies it into a PNG the reader can keep ("Save your sheet"), and leaves the size clean.
- Hover and selection belong to the page: `SheetHover` sets `data-hover` on the sample's marks and publishes the index through `hover.ts`; the world reads it from there, never from the scene store, so it is right after client-side navigation. Pointer hover is heard only while the last pointer that really moved (a `pointermove` with movement) was a mouse or a pen: from the start where the main pointer hovers, and on a touch-first device once a trackpad or mouse moves. A touch turns it off again, so a tap's `pointerover` (or the one a scroll sends under a resting finger) never selects; a touch selects by focus.
- The Customize trigger does not use the shared `useTriggerToggle`: that reads the state in React's capture phase, but Base UI's outside press listens on the document in the capture phase (which runs first) and closes on a touch's `pointerdown`, so React can re-render in between and the button would reopen the popover. The trigger reads the state in a window capture listener instead, ahead of both.
- Every pointer gesture ends however it is let go: the dish (`dish-hand.tsx`), the bath's stylus (`scene/pointer.ts`) and the fan (`useDragValue`) listen for `pointerup` and `pointercancel` on the window while a press is held, end a mouse press at a move with no button held, prevent `dragstart` and set `user-select: none` on their surface. A tap after a touch comb or spread works (the dish drops on `pointerup`, not on a click; the fan's own capture listener handles a touch's tap ahead of the drag's click swallow). A drop falls only where the press is let go on the surface.
- A fine pointer is a stylus: moving draws the size along, pressing and moving draws a five-tine comb, a click that did not wander drops ink. On touch the stage has `touch-action: pan-y`: a vertical swipe scrolls the page, a finger draws only after an 8 px sideways move, and a tap that never moved drops ink. A tap never drags.
- The bath's buttons do the same from the keyboard.
- The test dishes (`components/dish`, About and Now): the SVG is drawn on the server from the dish's opening drops; the hand arrives when idle. Choose a pot (a group of `aria-pressed` buttons), click or tap to drop its ink where it lands, press and drag (a sideways drag on touch) to comb; "Drop", "Draw the comb" and "Skim it clean" do the same from the keyboard, and a status line counts the drops and passes. A drop spreads over 460 ms and the comb crosses in 900 ms; frames run only while one does. With motion off a drop lies at its full size at once.
- The drying line (`work/sway-hand.tsx`, idle-loaded): a pointer passing over a pegged sheet (or a tap on one) pushes it, and it swings out of the line about its pegs (`rotateX` under perspective, darkening as its foot turns from the light) and settles; each sheet is a damped spring and frames run only while one moves. Off with motion off.
- With reduced motion (or Motion off in Customize) the hints and buttons hide, there is no canvas, and every sheet is still there, painted exactly.

## 3D

- `components/scene/bath-world.ts` is plain three.js under the shared session root (slot mode). Passes: the exact pattern into the dye at the making's current point; a stable-fluids step at low resolution (64 or 96 rows: advect, divergence, 10 or 20 Jacobi iterations, gradient subtract, damping 2.6 per second); dye advection; a drop pass that grows a drop by the exact area it gained since the last frame; the composite.
- The composite lights the size like a liquid: a height from the pressure field, a meniscus at the rim, a dimple under the stylus, a window's reflection with Fresnel, and the paper laid and peeled at a page change. The paper is rolled out over the size from one corner along a slant and peeled back the same way: the unlaid (or lifted) part is a roll, a cylinder of paper seen from above, lit across its curve with a highlight at its crown, a crease of shade where it meets the flat sheet and a soft shadow on the size ahead of it; the peeled roll shows the paper's back (lay 0.55 s, peel 0.7 s). The window is seen out of focus: soft edges, brighter toward its head, bars only a shade, and faint (2 percent) where the size lies flat, so at rest it is a sheen and the ripples catch it. Every shader ends with `#include <colorspace_fragment>`.
- Phases: idle, lay (0.32 s), peel (0.5 s), make (the drops over 1.1 to 2 s, then each rake). While a sheet is being made every frame walks the whole sheet again, so the making is drawn into a half-density target the composite shows meanwhile, one sample a pixel (an eighth of the walk; a zero `px` asks `sheetColour` for the centre sample alone); the finished sheet is drawn once at full density into the dye. `sheetColour` takes its samples in one loop so the op walk is compiled once (inlined four times it cost a software GL several seconds of compile on first paint). A pointed-at sample makes 2.6 times faster. When the energy drops under 0.004 the flow is zeroed and the world calls `settle(false)`: no frames while idle.
- The still poster is lit as the live bath is: the room's light (`--color-bath-room`, a shade under full) is multiplied over it, so lamplit the still bath is the same tan size and the hand-off does not jump. While the reader works the bath, the frame is copied as it is lit every half second and when it stills (`lib/marbling/kept.ts`); should the device step the bath down to the poster, the poster shows that copy, so the reader's strokes stay, and a note on the stage says the bath is still on this device.
- `SceneMonitor` steps the tier down 2, 1, 0. A step-down finishes any making at once (`hurry`), so a slow device never watches a sheet being made slowly; there is no wall-clock skip. A step from 2 to 1 (or a resize) only makes new targets: the materials and their compiled programs are kept. Tier 0 leaves the poster.
- Nothing the bath does holds the main thread on the GPU. A software GL (SwiftShader, headless Chromium) composites in software and reads the WebGL canvas back at each frame's commit, so a frame waits for everything queued on the one GPU thread; a shader is compiled at its first draw. So:
  - Warm-up, before the bath is shown: `compileAsync` (it polls `KHR_parallel_shader_compile` where there is one), then, between frames (`setTimeout`, polling a WebGL2 fence, never waiting on it), the pattern drawn one pixel, the other passes drawn one pixel each, and the page's sheet drawn rough into the making target. Only then is the stage shown (`data-eb-bath` on the root); until then the poster stays at full opacity.
  - The made sheet is drawn at full density into the dye in bands of rows between frames, each band fenced; the composite shows the rough sheet until the last band is done.
  - Band size (`lib/bands.ts`, shared with the painter): about 16 thousand pixels first; a band seen done at the first look after it was drawn, and quickly (under 20 ms), doubles the next; one still drawing at the first look and slow (over 40 ms) halves it; anything else keeps it. Where every frame waits on the GPU, a band is always seen done at the first look but never quickly, so it keeps its size rather than growing until one band holds a frame up, or collapsing to a row.
- The poster is the same sheet painted by `components/book/painter.ts`: a raw WebGL2 program with the same GLSL (at most 1600 px, DPR 2), or `pull` on the CPU when WebGL2 is missing (at most 420 px, in idle callbacks). Paints are queued. On the GPU a sheet is drawn in scissored bands of rows into the painter's GL canvas, each band fenced and the fence polled once a frame (never `readPixels`, never `finish`), sized by `lib/bands.ts` as the bath's are; when the last band is done the sheet is copied to the plate's canvas with one `drawImage`. A program is linked in the background where `KHR_parallel_shader_compile` is there. In script, bands are sized from the measured cost of the last to fit 8 ms and run in idle callbacks, into a scratch canvas copied over whole when done. They are lazy (1800 px root margin, so a sheet is painted before a quick scroll reaches it; until then the small pull shows blurred well past its pixels as a soft wash, never a mosaic), repainted only when a canvas grows by a quarter (a repaint first reads one pixel of the GL buffer back, and if the buffer was dropped the plate keeps its paint and is pulled again in script; a first pull never reads back), flushed before print, and the context is lost after five idle seconds (a lost context clears only itself, so a late loss event never orphans a newer context). A pull whose GL context was lost falls back to script at the script's density, not the GPU's.
- The pull as an object (`components/lift`): on a project's last step the sheet is shown in the marbler's tray in true perspective (plain three.js on its own small canvas, `lift-world.ts`): a wooden tray at an angle, the size standing in it with a meniscus up each wall (`lib/lift.ts` `meniscus`), and the sheet, its underside printed with the plate's own painting, peeled up from its near edge round a bend of fixed length (`liftPoint`, which keeps the paper's length; `liftAngle` gives the normals in closed form, so nothing is recomputed per vertex but the turn). It lifts as the figure climbs the view (`liftForScroll`), eased, with frames only while it moves: at rest it draws nothing. Loaded with `next/dynamic` once the figure is within 300 px of the view and its plate is painted; only on a device detected at the full tier (so not on a phone or a small device) and only while the bath is live; it hands back to the still figure if the bath steps down to its poster, or if its own context is lost; never with motion off or without WebGL. The still figure (the tray in CSS, the sheet tipped in it) is the fallback and stays under the canvas; on paper the figure is left out, as Fig. 1 already prints the sheet.
- Per-frame code allocates nothing: uniforms are set in place, ops are uploaded only when the sheet changes, and the stylus is a fixed probe.

## Shared code this edition uses

`lib/scene` (session, clock, store, `SceneMonitor`, `useSceneMount`, colours), the showcase layer (`ProjectList`, `useDragValue`, `useSectionProgress`, `SharedTransition`, `loadProjectShowcase`, `useIdleReady`), `getSiteIdentity`, the CMS loaders, the shared lab experiment, `cmdk` for the command menu. Shared code changed by this edition: only Ebru's own test in `e2e/editions.spec.ts` (it starts on home's shelf now that the index is a fan). The edition's contract and its own e2e tests are in `e2e/contract-ebru.spec.ts`.

## Budgets

First-load JS from `bun run budget` (production build, this branch):

| Route                         | Measured | Ceiling |
| ----------------------------- | -------- | ------- |
| `/f/ebru`                     | 165.0 KB | 180 KB  |
| `/f/ebru/projects`            | 160.5 KB | 180 KB  |
| `/f/ebru/projects/[slug]`     | 170.8 KB | 180 KB  |
| `/f/ebru/about`               | 160.1 KB | 180 KB  |
| `/f/ebru/work`                | 160.0 KB | 180 KB  |
| `/f/ebru/now`                 | 159.4 KB | 180 KB  |
| `/f/ebru/lab`                 | 158.9 KB | 180 KB  |
| `/f/ebru/owner`               | 163.2 KB | 180 KB  |
| `/f/ebru/ask`                 | 174.9 KB | 240 KB  |
| `/f/ebru/lab/signature-field` | 161.7 KB | 170 KB  |
| `/f/ebru/resume`              | 159.5 KB | 180 KB  |

The projects index no longer loads the bath (or three.js) at all: the fan is CSS 3D, and its hand is a small idle-loaded chunk.

The long-task figures below were measured before the fan and the recipe (when `/projects` still had a bath); they were not re-measured.

Long tasks, headless Chromium on SwiftShader at 1440x900, three loads each, 9 s after load:

| Route       | Longest task, before | Longest task, after | Blocking time, before | after          |
| ----------- | -------------------- | ------------------- | --------------------- | -------------- |
| Home        | 3462, 3418, 3431 ms  | 307, 297, 309 ms    | about 6.1 s           | 1.36 to 1.56 s |
| `/projects` | 730, 699 ms          | 313, 344, 330 ms    | 1.57 s                | 0.57 to 0.66 s |

The remaining tasks of about 0.3 s are SwiftShader compiling a shader (the op walk) at its first draw, which a software GL does on the thread the page waits on; on a GPU with parallel compile they go away.

Three.js loads only when the bath nears the viewport, through the shared loader. Three font preloads.

| Scene budget      | Target                                                              |
| ----------------- | ------------------------------------------------------------------- |
| Draw calls        | One composite plus about 30 passes into small targets               |
| Idle frames       | Zero (the world settles; the shared clock sleeps)                   |
| Shader operations | At most 512 per sheet (tested over every status and size)           |
| Plate paint       | Fenced GPU bands, polled a frame apart; 8 ms idle slices on the CPU |
| Main thread       | No task over about 0.35 s on SwiftShader (see below)                |

## Known limits

- At its narrowest spread (the range's low end) the blades lie almost on each other and only the topmost tips can be pointed at; the arrow keys and the list still reach every one. Without script, only a blade's tip and named edge are a link.
- The pull's capture reads the WebGL canvas the same frame it is drawn; it was checked on SwiftShader only. On a device where the bath dropped to the poster there is no pull (the button hides).
- The recipe holds the making at operation boundaries; a step that adds many rakes (a bouquet's comb) is made as one step.
- The bouquet now opens its arches into fans, but the gel-git's large Vs still show through at plate size; a true peacock (a second comb drawn back between the fans) is not modelled.
- Battal stones are pressed polygons with veins in three colours, but the last-thrown stones keep a round side, and a broad (newest) stone is still large on a small plate.
- On a slow device the monitor steps the bath to tier 1 (the canvas at DPR 1 to 1.25, the dye at its density up to 420 thousand pixels), so a large bath there is a little softer than the plates beside it; a phone's strip is drawn at full density. At the capped frame step a making also takes longer in wall time there.
- The phone's recipe strip is still 2:1 (about 350 by 175 px at 390); a taller strip would need its own crop.
- The test dishes' comb is a hand comb (points carried along the stroke), not the exact rake the sheets use; it keeps the look, not the area, exactly.
- Bouquet and old battal sheets walk about 165 to 500 operations a pixel (before: about 140 and 440); the painter now pulls in timed bands, so the cost spreads over frames instead of one long task; checked on SwiftShader only.
- The live bath and the plate painter were checked in headless Chromium on SwiftShader only, not on real phone GPUs; the parallel-compile path is untested, as SwiftShader has no `KHR_parallel_shader_compile`.
