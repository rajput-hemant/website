# Ebru

A marbler's sample book. Every project is a sheet pulled from a size bath, pasted into the book with a numbered ticket, its pots of ink beside it and a line on how it was made. The signature is the bath itself: a live tray of size on the home page, the project list and each project page, where the page's sheet is made drop by drop and rake by rake, and where the visitor can draw a stylus or a comb through the ink and let drops fall.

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
| Parts           | Title leaf, The samples, The marbler, Trials, About the marbler, On the bench, Correspondence, Curriculum vitae                                                                                                     |

## The model (`flavors/ebru/lib/marbling`)

- `marble.ts` is mathematical marbling after Jaffer and Lu. A drop at C of radius r maps every point outside it to `C + (P - C) * sqrt(1 + r^2 / |P - C|^2)`, which keeps area exactly. A tine moves points along its line by `z * exp(-d / lambda)`; a rake sums its two nearest tines, alternating sign for gel-git and chevrons. Waves shear, a vortex turns by `angle * exp(-h / lambda)`, and the serpentine rake (bouquet) is a tine pass along a sine.
- Every operation is packed into eight floats (`OP_FLOATS`). A pixel is rendered by walking the operations backwards from the finished sheet: each is undone in turn until the point lands inside a drop, whose ink it takes, or runs out, and shows paper. The walk is exact at any resolution, so a plate, a thumbnail and the live bath show the same sheet. The serpentine is undone by an eight-step fixed point (exact to a thousandth of the bath height); everything else is closed form.
- A frame part way through the making is rendered exactly too: the first `done` operations in full and the next at `partial` strength (a drop at `r * sqrt(t)`, a rake at `t * z`).
- `sheet.ts` reads a project into a `Sheet`: the family, the inks and paper, the operations, the counts for the caption (`162 drops, 2 rakes, tines at 20 mm`) and a marbler's note. A stone ground first floats the set's ground pot over the whole bath and a margin (one drop wider than the field), as the first colour on fresh size spreads furthest; every later colour is sprinkled over it on a shuffled jittered grid, so the earlier ink closes to veins and no paper is left bare. A combed ground throws 1.7 times the area in even drops and is capped at 440 drops (past that its stones grow). A plain stone (battal) spends up to 496 drops: about a fifth on the middle colours, thrown wide and thin, and the rest on the last colour packed edge to edge on a near-regular grid (radius 0.62 of the spacing), so each stone is pressed by its neighbours into a polygon with a thin vein of the earlier colours around it. A newer sheet throws fewer, broader stones. Every sheet fits the shader's 512 operations.
- The bouquet takes a finer ground (0.75 of the stone size) and, after the nonpareil comb, a swinging comb along the stripes: tines three nonpareil rows apart, reach (lambda) half a row, a swing every four rows. The swing is set so `z / lambda * amp * 2 pi / period` is 0.85: the map stays one to one (no fan folds over itself) and the serpentine's fixed point converges, so the walk back is exact. That catches each run of arches on a tine and opens it into a fan.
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

- Home: the title leaf (name, a lede, three part links), the bath as Fig. 1 (2:1 from md, 4:5 below), the samples in a 1, 2 or 3 column grid, the chronology.
- Projects: the key ("How a sheet is made") beside the header; a tall bath pinned beside a two column grid from lg (`.eb-pinned`, kept under the viewport height so the sheet in the bath is always on screen while you point at samples).
- Project page: the marbler's note and the sheet's facts beside the header, the bath, the story and stack, the pulled sheet with its named pots, and the neighbouring samples as small tipped sheets.
- About, Ask, Lab, Now and Work carry an endpaper strip beside their header: each section is bound in its own pattern (battal, gel-git, nonpareil, suminagashi, a featured chevron).
- 404: "A clean bath", the size skimmed and nothing on it.
- The header keeps the theme toggle on phones (the word "Daylight" or "Lamplight" hides; the mark and its label stay). The ⌘K trigger and Customize both toggle shut on a second click and carry `aria-expanded`.

## Motion and interaction

- Hover and selection belong to the page: `SheetHover` sets `data-hover` on the sample's marks and publishes the index through `hover.ts`; the world reads it from there, never from the scene store, so it is right after client-side navigation. Pointer hover is heard only while the last pointer that really moved (a `pointermove` with movement) was a mouse or a pen: from the start where the main pointer hovers, and on a touch-first device once a trackpad or mouse moves. A touch turns it off again, so a tap's `pointerover` (or the one a scroll sends under a resting finger) never selects; a touch selects by focus.
- The Customize trigger does not use the shared `useTriggerToggle`: that reads the state in React's capture phase, but Base UI's outside press listens on the document in the capture phase (which runs first) and closes on a touch's `pointerdown`, so React can re-render in between and the button would reopen the popover. The trigger reads the state in a window capture listener instead, ahead of both.
- A fine pointer is a stylus: moving draws the size along, pressing and moving draws a five-tine comb, a click that did not wander drops ink. On touch the stage has `touch-action: pan-y`: a vertical swipe scrolls the page, a finger draws only after an 8 px sideways move, and a tap that never moved drops ink. A tap never drags.
- The bath's buttons do the same from the keyboard.
- With reduced motion (or Motion off in Customize) the hints and buttons hide, there is no canvas, and every sheet is still there, painted exactly.

## 3D

- `components/scene/bath-world.ts` is plain three.js under the shared session root (slot mode). Passes: the exact pattern into the dye at the making's current point; a stable-fluids step at low resolution (64 or 96 rows: advect, divergence, 10 or 20 Jacobi iterations, gradient subtract, damping 2.6 per second); dye advection; a drop pass that grows a drop by the exact area it gained since the last frame; the composite.
- The composite lights the size like a liquid: a height from the pressure field, a meniscus at the rim, a dimple under the stylus, a window's reflection with Fresnel, and the paper laid and peeled at a page change. The window is seen out of focus: soft edges, brighter toward its head, bars only a shade, and faint (2 percent) where the size lies flat, so at rest it is a sheen and the ripples catch it. Every shader ends with `#include <colorspace_fragment>`.
- Phases: idle, lay (0.32 s), peel (0.5 s), make (the drops over 1.1 to 2 s, then each rake). While a sheet is being made every frame walks the whole sheet again, so the making is drawn into a half-density target the composite shows meanwhile, one sample a pixel (an eighth of the walk; a zero `px` asks `sheetColour` for the centre sample alone); the finished sheet is drawn once at full density into the dye. `sheetColour` takes its samples in one loop so the op walk is compiled once (inlined four times it cost a software GL several seconds of compile on first paint). A pointed-at sample makes 2.6 times faster. When the energy drops under 0.004 the flow is zeroed and the world calls `settle(false)`: no frames while idle.
- `SceneMonitor` steps the tier down 2, 1, 0. A step-down finishes any making at once (`hurry`), so a slow device never watches a sheet being made slowly; there is no wall-clock skip. Tier 0 leaves the poster.
- The poster is the same sheet painted by `components/book/painter.ts`: a raw WebGL2 program with the same GLSL (at most 1600 px, DPR 2), or `pull` on the CPU when WebGL2 is missing (at most 420 px, in idle callbacks). Paints are queued and time-boxed: a sheet is pulled in bands of rows sized from the measured cost of the last band to fit 8 ms a frame, into a scratch canvas copied over whole when done, so even a software GL that takes seconds a sheet never holds the main thread for more than a band. Once a band of a row or two takes over 40 ms (a very slow device) the rest wait for idle moments, so input is never stuck behind the queue. They are lazy (600 px root margin), repainted only when a canvas grows by a quarter, flushed before print, and the context is lost after five idle seconds (a lost context clears only itself, so a late loss event never orphans a newer context). A pull whose GL context was lost falls back to script at the script's density, not the GPU's.
- Per-frame code allocates nothing: uniforms are set in place, ops are uploaded only when the sheet changes, and the stylus is a fixed probe.

## Shared code this edition uses

`lib/scene` (session, clock, store, `SceneMonitor`, `useSceneMount`, colours), `getSiteIdentity`, the CMS loaders, the shared lab experiment, `cmdk` for the command menu. Nothing shared was changed.

## Budgets

First-load JS from `bun run budget` (production build, this branch):

| Route                         | Measured | Ceiling |
| ----------------------------- | -------- | ------- |
| `/f/ebru`                     | 164.1 KB | 180 KB  |
| `/f/ebru/projects`            | 164.1 KB | 180 KB  |
| `/f/ebru/projects/[slug]`     | 169.3 KB | 180 KB  |
| `/f/ebru/about`               | 159.7 KB | 180 KB  |
| `/f/ebru/owner`               | 163.1 KB | 180 KB  |
| `/f/ebru/ask`                 | 174.8 KB | 240 KB  |
| `/f/ebru/lab/signature-field` | 161.5 KB | 170 KB  |
| `/f/ebru/resume`              | 159.4 KB | 180 KB  |

Three.js loads only when the bath nears the viewport, through the shared loader. Three font preloads.

| Scene budget      | Target                                                                |
| ----------------- | --------------------------------------------------------------------- |
| Draw calls        | One composite plus about 30 passes into small targets                 |
| Idle frames       | Zero (the world settles; the shared clock sleeps)                     |
| Shader operations | At most 512 per sheet (tested over every status and size)             |
| Plate paint       | 8 ms a frame on the GPU; idle moments only on a slow GL or on the CPU |

## Known limits

- The bouquet now opens its arches into fans, but the gel-git's large Vs still show through at plate size; a true peacock (a second comb drawn back between the fans) is not modelled.
- Battal stones are pressed polygons with veins, but the last-thrown stones keep a round side, and a broad (newest) stone throws only about 300 drops, so its stones are still large on a small plate.
- Bouquet and old battal sheets walk about 165 to 500 operations a pixel (before: about 140 and 440); the painter now pulls in timed bands, so the cost spreads over frames instead of one long task; checked on SwiftShader only.
- The live bath and the plate painter were checked in headless Chromium on SwiftShader only, not on real phone GPUs.
