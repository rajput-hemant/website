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
| `svg.ts`     | The same runs as SVG paths for the drawn signs.                                                                                                                              |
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

Unit tests cover determinism, that every unit is one continuous tube (each run starts where the last ended, lit and painted runs alternate, both ends lit), legends and monograms, gas and bore, the mesh (all kinds present, indices in range, finite, repeatable), the strike (stutters before it holds, settles, same for the same sign) and the board.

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

- Home: the name, the bench (2:1 from `md`, 3:2 on phones) with its ticket and caption, then every sign as a card.
- Projects: the work order (how a sign is specified, read from the data) and the bench pinned beside the cards from `lg`, kept inside the viewport height.
- A project: its sign on the bench, its story, its work order (gas, glass, bore, tube, bends, electrodes) and its pattern drawn full width, with its neighbours as small signs.
- About, Ask, Lab, Now, Experience and the 404 each carry a small sign of their own word (`404` is a dead tube).
- The header carries ⌘K and Customize (both close on a second press, with `aria-expanded`) and the Day and Night toggle, also on phones.

## Motion and interaction

- Pointing at a card (mouse or pen hover, or keyboard focus) is page state: `SignHover` marks the card's sign on the bench, its ticket and its caption line (`data-hover`) and tells the bench which sign to fire up. It survives client-side navigation (the arriving page owns the marks), and hover follows the pointer actually in use: a touch turns hover off, a real mouse or pen movement turns it back on.
- The pointer over the bench is a hand lamp (a warm pool of light that eases in and out). A click, or a tap that never moved, throws the transformer switch; "Light the sign" does the same from the keyboard (`aria-pressed` is whether the sign is lit). A vertical swipe scrolls the page (`touch-action: pan-y`); nothing drags.
- The strike: neon stutters two or three times and holds, a touch over, then settles; argon-mercury strikes dim and lilac and warms to its colour. A swash strikes a beat after the legend. Another sign: the lit one dies, the glass is changed, the new one strikes.
- Motion off: the strike is immediate, the lamp does not follow, the hint is hidden and gives up its space.

## 3D

- One mesh for the sign (glass, paint, electrodes and leads, told apart by a vertex attribute), one plane for the bench and paper, one additive plane for the halo: three draw calls.
- The glass is thin-walled: Fresnel, the paper seen through it refracted and tinted, the walls darker at the silhouette, the room's light battens and a window glint in it, and the gas column inside lit by the strike. Phosphor tubes are milky; canary glass is tinted. Paint is a satin black; electrodes are sleeved metal caps.
- The glow reaches the paper and the bench through a light map painted once per sign (soft legend glow, soft swash glow, a tight halo mask), blurred with the 2D canvas's own filter: the cheap bloom.
- The paper runs past the frame on every side, so the tilted camera never shows its edge; a tall frame fits the sign's width and never crops it.
- Warm-up, after Ebru: the bench stays hidden (the poster stays opaque by CSS) until `compileAsync` (parallel compile where the GL has it) has finished, both textures are uploaded and one draw into a 1x1 target has run, each step a frame apart behind a WebGL2 fence. Only then does the root get `data-bn-bench` and the poster fade.
- Idle: the world calls `settle(false)` whenever nothing moves; zero WebGL draws were counted over 3 s idle after load and after the lamp settled, by day and by night.
- The monitor's tier step-down finishes any strike at once (`hurry`); no wall clock is read. Tier 1 uses fewer sides on the tube and a smaller paper texture.
- WebGL context loss: the session falls back to the poster (tier 0); the world does nothing while the context is lost and frees everything on detach.
- Without WebGL, or with motion reduced, the drawn bench is the same geometry as SVG, lit or cold as the live one would be (night lit, the pointed sign lit, the switch obeyed). A day hover strikes the drawn sign with a CSS flicker when motion is on.
- Print: signs as line drawings (no glow, no canvas), buttons as outlines, hints hidden, cards never split; the resume prints on one page.

## Shared code this edition uses

`lib/scene` (session, clock, store), `components/semantic/scene` (monitor, mount, loader), `useRootData`, `getSiteIdentity` and the CMS loaders, unchanged.

## Budgets

Bundle (first load, gzipped), `bun run budget`:

| Route                               | First load | Ceiling |
| ----------------------------------- | ---------- | ------- |
| `/f/benchlight`                     | 161.0 KB   | 180 KB  |
| `/f/benchlight/projects`            | 161.0 KB   | 180 KB  |
| `/f/benchlight/projects/[slug]`     | 166.2 KB   | 180 KB  |
| `/f/benchlight/about`               | 158.8 KB   | 180 KB  |
| `/f/benchlight/owner`               | 163.1 KB   | 180 KB  |
| `/f/benchlight/ask`                 | 174.1 KB   | 240 KB  |
| `/f/benchlight/lab/signature-field` | 161.6 KB   | 170 KB  |
| `/f/benchlight/resume`              | 159.4 KB   | 180 KB  |

Three.js loads only when the bench nears the viewport, through the shared loader.

| Scene budget | Target                                                              |
| ------------ | ------------------------------------------------------------------- |
| Draw calls   | Three (bench and paper, sign, halo)                                 |
| Sign mesh    | About 16k vertices and 32k triangles for the largest sign at tier 2 |
| Textures     | Paper up to 2048 px wide (1280 at tier 1), light map 384 px wide    |
| Idle frames  | Zero (measured: no draws over 3 s idle)                             |
| Per frame    | No allocation: uniforms and colours are set in place                |
| Main thread  | No task over about 0.31 s on SwiftShader (below)                    |

Long tasks, headless Chromium on SwiftShader, production build, three runs each, home load then a client-side visit to Projects with six cards hovered:

| Theme, width | Longest task  | Next longest |
| ------------ | ------------- | ------------ |
| Day, 1440    | 242 to 263 ms | 226, 206 ms  |
| Day, 390     | 259 to 311 ms | 209, 187 ms  |
| Night, 1440  | 257 to 278 ms | 209, 182 ms  |
| Night, 390   | 248 to 302 ms | 209, 206 ms  |

The longest tasks fall before the bench is shown: evaluating the scene's chunk (about 135 ms, attributed by Long Animation Frames) and the software GL compiling and uploading at warm-up. While a sign strikes, each frame on SwiftShader is a task of about 80 to 120 ms; on a GPU these are a few milliseconds.

## Known limits

- The single-line alphabet is lowercase only; capitals in a name are bent as lowercase, and characters outside the alphabet are dropped (a name with none left falls back to its slug, then to "sign").
- The drawn bench is seen from straight above and the live bench from a slight tilt, so at the hand-off the sign settles a few pixels; both share the same geometry and margins.
- On phones the bench is 3:2 and a long single-line sign fills its width, so paper shows above and below it; that space carries the pattern's guides and the written job.
- Checked in headless Chromium on SwiftShader only, not on real phone GPUs; the parallel-compile path is untested, as SwiftShader has no `KHR_parallel_shader_compile`.
- `lib/cn-tables.ts` is generated by the shared `bun run cn:tables` script and, like every edition's copy, uses non-null assertions; it is not edited by hand.
