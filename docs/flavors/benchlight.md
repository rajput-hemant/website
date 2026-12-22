# Benchlight

A neon bender's bench at night. Every project is a sign, bent by hand in glass over its full-size paper pattern: the name in one continuous tube from a single-line letter, the runs between letters dropped behind the face and painted out, an electrode welded at each end. By day the signs lie cold on their patterns; by night they are lit. Pointing at a project fires its sign up on the bench with the stutter a real tube makes when it strikes.

The edition lives in `flavors/benchlight/` and `app/f/benchlight/`; its id is `benchlight`, its class prefix `bn-`, its preferences key `hr.bn.prefs`.

## The shop, briefly

Notes from how signs are made, which the edition keeps to:

- The bender works over a pattern drawn in reverse on paper (the sign is bent face down) and heats the tube on a ribbon burner for long curves and on a crossfire for sharp bends. A sign's spec lists both.
- A legend is usually one tube per line, run continuously from letter to letter. Where the tube passes behind the face between strokes it is painted out with blockout, a black paint on the glass.
- Each unit has an electrode at each end, a sleeved cap with its lead running back through the backing.
- Neon in clear glass is red-orange and strikes at once (a stutter, then full). Argon with a drop of mercury strikes dim and lilac and comes up to its colour over a second or two as the mercury vaporises. Phosphor-coated glass and tinted (canary) glass change the colour the gas gives.

## The model (`flavors/benchlight/lib/neon`)

| File         | What it does                                                                                                                                                                 |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `font.ts`    | A hand-built single-line lowercase alphabet, digits and `. - + ?`, in x-height units: moves, lines and arcs.                                                                 |
| `path.ts`    | Samples strokes, rounds corners to the tube's bend radius (quadratic fillets) and counts the sharp bends left for the crossfire.                                             |
| `sign.ts`    | `signFor(project, index)`: legend, gas and glass, bore, units, runs (lit or painted), box and stats. Pure and deterministic.                                                 |
| `tube.ts`    | The mesh: a parallel-transport tube along each unit (glass and painted runs), lathed electrodes lying along the bench, copper leads down to the paper. One `BufferGeometry`. |
| `svg.ts`     | The same runs as SVG paths for the drawn signs; `benchDrawingOf` projects the mesh's own 3D centre line through the bench's eye for the poster.                              |
| `view.ts`    | The bench's eye per sign (shared by the live camera and the poster), the lens for a frame's aspect, a phone's aspect and the paper the frame sees.                           |
| `pattern.ts` | The paper pattern (guides, the charcoal centre line, back-bends dashed, electrode rings, the job written on it) and the light map the bench and halo read.                   |
| `ignite.ts`  | `glowAt(t, gas, seed)`: the strike as a pure function of time since the switch, seeded per sign; `coolAt` for the switch-off.                                                |
| `power.ts`   | The transformer switch (`auto`, `on`, `off`) and `isLit(power, pointed, night)`; it goes back to `auto` when the page goes.                                                  |
| `hover.ts`   | The page's pointed sign, written by `SignHover` from DOM events.                                                                                                             |
| `board.ts`   | The stage's `data-scene-board`: each sign's source and the page's own.                                                                                                       |

The project picks its sign deterministically:

| Project             | Sign                                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------- |
| Status `active`     | Neon in clear glass, red-orange                                                                         |
| Status `maintained` | Argon-mercury in clear glass, blue                                                                      |
| Status `wip`        | Argon-mercury through a warm white phosphor (milky glass by day)                                        |
| Status `archived`   | Argon-mercury in canary glass, green                                                                    |
| Tools, 0 to 2       | 10 mm tube                                                                                              |
| Tools, 3 to 4       | 12 mm tube                                                                                              |
| Tools, 5 or more    | 15 mm tube (and wider letter spacing, so the glass never touches)                                       |
| Featured            | The most elaborate sign: a swash under the name in the second gas, a second unit and pair of electrodes |
| Name                | One line, or two of up to 12 letters; longer than that, a larger monogram of its initials               |

Unit tests cover the poster's projection against a three.js camera at every aspect (so poster and live bench line up), the paper covering the frame, name cleaning (accents, `&`, hyphen breaks), determinism, that every unit is one continuous tube (each run starts where the last ended, lit and painted runs alternate, both ends lit), legends and monograms, gas and bore, the mesh (all kinds present, indices in range, finite, repeatable), the strike (stutters before it holds, settles, same for the same sign) and the board.

## Tokens (`flavors/benchlight/styles.css`)

Day is the workshop by daylight: a warm grey ground, near-black ink, a burnt neon-orange accent. Night is the shop after hours: near-black ground, warm off-white ink, a brighter orange accent. Text always sits on the ground, a card, or a paper ticket, never over glow: the job tickets on the bench are paper in both themes (a shade warmer by night) with their own fixed ink.

Contrast (WCAG 2.x), all text pairs:

| Theme | Pair                              | Colours                | Ratio |
| ----- | --------------------------------- | ---------------------- | ----- |
| Day   | ink on ground                     | `#16181b` on `#e8e5df` | 14.15 |
| Day   | soft on ground                    | `#43464b` on `#e8e5df` | 7.54  |
| Day   | faint on ground                   | `#585b61` on `#e8e5df` | 5.42  |
| Day   | faint on a sunk panel             | `#585b61` on `#dcd8d0` | 4.79  |
| Day   | faint on a card                   | `#585b61` on `#f4f2ec` | 6.08  |
| Day   | accent on ground                  | `#a8330d` on `#e8e5df` | 5.31  |
| Day   | danger on ground                  | `#a3170f` on `#e8e5df` | 6.22  |
| Night | ink on ground                     | `#ece7de` on `#0e1012` | 15.48 |
| Night | soft on ground                    | `#bdb7ad` on `#0e1012` | 9.57  |
| Night | faint on ground                   | `#9b968d` on `#0e1012` | 6.48  |
| Night | faint on a raised panel           | `#9b968d` on `#15181b` | 6.06  |
| Night | accent on ground                  | `#ff8257` on `#0e1012` | 7.79  |
| Night | danger on ground                  | `#ff8f7a` on `#0e1012` | 8.59  |
| Both  | ticket ink on the day ticket      | `#16181b` on `#f6f3ec` | 16.05 |
| Both  | ticket ink on the night ticket    | `#16181b` on `#ece4d2` | 14.06 |
| Both  | ticket accent on the night ticket | `#9e300c` on `#ece4d2` | 5.76  |

Axe (serious and critical) runs clean over every route in both themes, desktop and phone.

## Type

Archivo (variable, with its width axis) for everything set: headings slightly extended, labels condensed and tracked, the way a shop stencils its drawers. IBM Plex Mono for the work order: tickets, specs and numbers. Both through `next/font`; only Archivo preloads.

## Layout and chrome

Every page is a room of the shop; none uses the shared `PageHeader` or `SectionHead` (the edition's copies in `components/ui` are left as they are, unused). Rooms open with `ShopHead` (a stencilled line, the title, a lede, and the room's own small sign above where it has one); home's sections open with `Strip`, a ringed letter on a double rule.

- Header: a switchboard (`nav-links.tsx`), one numbered, labelled toggle per page; the current page's bat is thrown up with its pilot lit (`aria-current`). It scrolls sideways on its own row below `xl`. ⌘K and Customize (both close on a second press, with `aria-expanded`) and the Day and Night toggle sit beside it, also on phones.
- Home: the name, the bench (2:1 from `md`; on phones framed to the page's sign, an aspect from 1.5 to 3.2) with its ticket and caption, then every sign as a card, then the bender's years. The ticket steps aside on a stage under 11rem tall; the caption below says the same.
- Projects: the back wall at night (`components/wall`), dark in both themes. The shared `ProjectList` is the signs' paper tags (name, line, year, status; the tag is the link and covers its sign); each sign hangs above its tag, unlit, in a salon hang whose spans come from the sign's own aspect (`lib/wall.ts`). A pull chain hangs at the top right and the work order (how a sign is specified, read from the data) folds away at the foot.
- A project: off and on. A job line and the name, the bench, then the transformer. Off, the page reads as the pattern drawn full size, the work order and its spec (gas, glass, bore, tube, bends, electrodes), the stack as chips and the sections about how it was made. On, it reads as what the work does and what came of it: those sections, the links, the image and figures. Sections fall to a reading by heading or text (`lib/reading.ts`); nothing is written for them. Neighbours are small signs.
- About: the bender's job ticket clipped to the bench (fields, the brief, materials ticked, training) with a perforated stub that says where to send the next job.
- Resume: the same ticket sheet, clipped, with its band; it prints as the plain resume on one page. The site's address shows only for a public host (`lib/host.ts`), never localhost.
- Experience: time cards in a rack, each punched in and out with an ink stamp (red while on the clock), with time, terms and place.
- Now: the lit "now" sign over a felt letter board of what is in hand, and a ruled day book with a red margin rule, by year.
- Ask: an order pad at the counter and a card on how it works; the letters on a spike.
- Lab: test pieces hung on a pegboard; each piece's page sets its stage on a test bench.
- 404: the wall's bare hooks with a dead `404` propped below.

## Motion and interaction

- The wall (`wall-light.tsx`, after idle): the reader's light is the only light. A mouse or pen carries a torch, a warm screen-blended pool written straight to its transform at most once a frame and never while still; each sign's drop shadow swings away from the torch by how far it stands from it. Keyboard focus carries the torch to the focused tag. On a touch screen the sign crossing the middle of the screen is lit (`data-lit`, an IntersectionObserver). The sign under the light strikes by its gas in CSS (neon stutters and holds; argon-mercury warms from lilac), its electrodes spark, and its glow bounces off the brick behind it (an additive radial halo, no postprocessing). Then it holds still.
- The pull chain (`pull-chain.tsx`, a button with `aria-pressed`): a click, a key, or a mouse or pen drag past its throw lights every sign in a staggered sequence (`--bn-delay`); a touch only taps, so the page still scrolls. Its label stays "Light every sign"; the On/Off pilot is hidden from assistive tech.
- The transformer (`transformer.tsx`) shares the bench's power: by night it starts on, by day off. The first reading is picked in CSS from the theme, so the first paint is final; turning it sets `data-reading` and plays a short turn of the page (motion on only). Without scripts both readings show and the transformer is hidden.
- Pointing at a card (mouse or pen hover, or keyboard focus) is page state: `SignHover` marks the card's sign on the bench, its ticket and its caption line (`data-hover`) and tells the bench which sign to fire up. It survives client-side navigation (the arriving page owns the marks), and hover follows the pointer actually in use: a touch turns hover off, a real mouse or pen movement turns it back on.
- The pointer over the bench is a hand lamp (a warm pool of light that eases in and out). A click, or a tap that never moved, throws the transformer switch; "Light the sign" does the same from the keyboard (`aria-pressed` is whether the sign is lit). A vertical swipe scrolls the page (`touch-action: pan-y`); nothing drags.
- The strike: neon stutters two or three times and holds, a touch over, then settles; argon-mercury strikes dim and lilac and warms to its colour. A swash strikes a beat after the legend. Another sign: the lit one dies, the glass is changed, the new one strikes.
- Motion off: the strike is immediate, the lamp does not follow, the hint is hidden and gives up its space.

## 3D

- One mesh for the sign (glass, paint, electrodes and leads, told apart by a vertex attribute), one plane for the bench and paper, one additive plane for the halo: three draw calls.
- The glass is thin-walled: Fresnel, the paper seen through it refracted and tinted, the walls darker at the silhouette, the room's light battens and a window glint in it, and the gas column inside lit by the strike. Phosphor tubes are milky; canary glass is tinted. Paint is a satin black; electrodes are sleeved metal caps.
- The glow reaches the paper and the bench through a light map painted once per sign (soft legend glow, soft swash glow, a tight halo mask), blurred with the 2D canvas's own filter: the cheap bloom.
- One eye per sign (`view.ts`): the camera stays where the sign puts it and a frame of another shape only changes the lens, a uniform zoom about the centre. That is what `xMidYMid meet` does to an SVG, so one projected poster fits every breakpoint, and the paper is laid under all the frame sees (it never shows an edge).
- The poster (`BenchDrawing`) is the same 3D centre line as the mesh (drops, electrode housings and leads included) projected through that eye, over the pattern projected the same way. It lies over the canvas with `pointer-events: none` and fades off it, so the hand-off is a cross-fade of two images that line up (checked by overlaying screenshots of both at 1440 and 390). The first sign the live bench shows is laid as the poster drew it: lit by night, not struck again.
- Warm-up, after Ebru: the bench stays hidden (the poster stays opaque by CSS) until `compileAsync` (parallel compile where the GL has it) has finished, both textures are uploaded and one draw into a 1x1 target has run, each step a frame apart behind a WebGL2 fence. Only then does the root get `data-bn-bench` and the poster fade.
- Idle: the world calls `settle(false)` whenever nothing moves; zero WebGL draws were counted over 3 s idle after load and after the lamp settled, by day and by night.
- The monitor's tier step-down finishes any strike at once (`hurry`); no wall clock is read. Tier 1 uses fewer sides on the tube and a smaller paper texture.
- WebGL context loss: the session falls back to the poster (tier 0); the world does nothing while the context is lost and frees everything on detach.
- Paint (blockout) starts halfway down a drop, so stroke ends stay clear glass and a short stroke such as the dot of an i is not swallowed. The job is written on the pattern (live and drawn) only on a stage at least 896 px wide, where it is large enough to read.
- Card drawings draw a back-bend as a draughtsman draws what lies behind, a light narrow line, and smaller electrodes, so a small sign reads as its letters; the bench draws the paint at full weight.
- The mesh is rebuilt with the tier's sides when the monitor changes the tier.
- Without WebGL, or with motion reduced, the drawn bench is the same geometry as SVG, lit or cold as the live one would be (night lit, the pointed sign lit, the switch obeyed). A day hover strikes the drawn sign with a CSS flicker when motion is on.
- The wall is not WebGL: its signs are the drawn SVG (cold, or lit with the stylesheet's glow), so it costs no canvas and nothing runs while nothing moves.
- Print: the wall prints as ink on paper, both readings of a project print, signs as line drawings (no glow, no canvas), buttons as outlines, hints hidden, cards never split; the resume prints on one page.

## Shared code this edition uses

`lib/scene` (session, clock, store), `components/semantic/scene` (monitor, mount, loader), `useRootData`, `getSiteIdentity`, the CMS loaders and the showcase layer (`ProjectList`, `loadProjectShowcase`, `forwardTypes`), unchanged. `e2e/contract-benchlight.spec.ts` runs the shared edition contract and the edition's own tests.

## Budgets

Bundle (first load, gzipped), `bun run budget`:

| Route                               | First load | Ceiling |
| ----------------------------------- | ---------- | ------- |
| `/f/benchlight`                     | 161.0 KB   | 180 KB  |
| `/f/benchlight/projects`            | 159.9 KB   | 180 KB  |
| `/f/benchlight/projects/[slug]`     | 166.7 KB   | 180 KB  |
| `/f/benchlight/about`               | 158.8 KB   | 180 KB  |
| `/f/benchlight/owner`               | 163.1 KB   | 180 KB  |
| `/f/benchlight/ask`                 | 174.1 KB   | 240 KB  |
| `/f/benchlight/lab/signature-field` | 161.5 KB   | 170 KB  |
| `/f/benchlight/resume`              | 159.4 KB   | 180 KB  |

Three.js loads only when the bench nears the viewport, through the shared loader.

| Scene budget | Target                                                              |
| ------------ | ------------------------------------------------------------------- |
| Draw calls   | Three (bench and paper, sign, halo)                                 |
| Sign mesh    | About 16k vertices and 32k triangles for the largest sign at tier 2 |
| Textures     | Paper up to 2048 px wide (1280 at tier 1), light map 384 px wide    |
| Idle frames  | Zero (measured: no draws over 3 s idle)                             |
| Per frame    | No allocation: uniforms and colours are set in place                |
| Main thread  | No task over about 0.28 s on SwiftShader (below)                    |

Long tasks, headless Chromium on SwiftShader, production build, three runs each: home load until the bench is shown, then "Light the sign" thrown (by night that puts it out), then a client-side visit to Projects with six cards hovered (desktop):

| Theme, width | Load, longest | Load, next | Switch frames (median, worst) | Projects visit, longest |
| ------------ | ------------- | ---------- | ----------------------------- | ----------------------- |
| Day, 1440    | 216 to 219 ms | 168, 170   | 83 to 100 ms, 183 ms          | 117 to 123 ms           |
| Night, 1440  | 238 to 271 ms | 168, 175   | 17 ms, 167 ms                 | 112 to 117 ms           |
| Day, 390     | 186 to 200 ms | 162, 175   | 17 ms, 83 ms                  | 63 ms                   |
| Night, 390   | 193 to 199 ms | 158, 160   | 17 ms, 50 ms                  | none over 50 ms         |

The longest tasks fall before the bench is shown: evaluating the scene's chunk and the software GL compiling and uploading at warm-up. While a sign strikes on a wide stage, each frame on SwiftShader is a task of about 80 to 120 ms; on a GPU these are a few milliseconds. A strike's clock advances at most 1/20 s a frame, so on so slow a GL a mercury strike takes longer than its 2.4 s. Zero WebGL draws were counted over 3 s once the bench had settled, by day and by night, at both widths.

The drawn bench is server-rendered SVG: the home page's nine posters, simplified to under half a pixel, carry about as much path data as the flat drawings they replace (45 k characters).

## Known limits

- The single-line alphabet is lowercase only: a name is lowercased, its accents taken off (cafe for Café), `&` and `@` spelled out (and, at), ß as ss, dashes as the hyphen and separators as spaces; anything else (an apostrophe, an emoji, another script) is left out, and a name with nothing left falls back to its slug, then to "sign". A long word breaks before a full stop or after a hyphen.
- The poster draws the tube with a constant stroke width; the live tube is foreshortened a few per cent toward the back of the bench, and its glass is shaded where the drawing is flat. The cross-fade covers both.
- The touch wall lights the sign in the middle band only once the page has gone idle and `WallLight` has mounted; before that every sign is cold.
- The torch's shadow angles are measured on the first move and on resize; a layout change without a resize (fonts swapping late) leaves them a little off until then.
- On phones the hero bench framed to a long name is short (about 110 px at 390 wide): the sign fills it, at the cost of size.
- Checked in headless Chromium on SwiftShader only, not on real phone GPUs; the parallel-compile path is untested, as SwiftShader has no `KHR_parallel_shader_compile`.
- `lib/cn-tables.ts` is generated by the shared `bun run cn:tables` script and, like every edition's copy, uses non-null assertions; it is not edited by hand.
