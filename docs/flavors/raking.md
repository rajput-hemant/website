# Raking Light

Last updated: 2026-12-23.

The Raking Light edition (registry id `raking`) sets the whole portfolio as one dry stone garden in the karesansui manner, seen from a low veranda: a field of raked gravel, a few set stones, each stone a project, raked round in concentric rings. The visitor can rake the gravel with the pointer, and the light on it is the light where the visitor is, at their own time of day. The page around it is quiet and editorial, with a lot of empty ground.

| Raking Light convention | Carries                                                                                                        |
| ----------------------- | -------------------------------------------------------------------------------------------------------------- |
| Stone                   | One per project, numbered in garden order (`01`)                                                               |
| Form                    | Status and featured: standing, arching, reclining or table stone                                               |
| Size                    | `0.12 + 0.017 x stack` metres of mean radius, plus 0.05 for a featured project                                 |
| Stretch, angle, surface | From the slug hash: plan-view ellipse ratio, the turn on the ground, three octaves of lumps shaped by the form |
| Groups                  | Odd groups only (`9 -> 5, 3, 1`), placed on asymmetric anchors and relaxed apart, never centred                |
| Rings                   | Four rings at a 0.068 m pitch round each group, joined by a smooth union; straight rows everywhere else        |
| Light                   | The visitor's local hour: low raking light at morning and evening, flat at noon, moonlight in the dark theme   |
| Selection               | Pointing at a row in the key, or the project's own page, rings that stone in the one accent colour             |
| Parts                   | The garden, The stones, Chronology, Studies, Biography, In the studio, Correspondence, Curriculum vitae        |

## The model (`flavors/raking/lib/garden`)

Pure, deterministic and tested (`lib/__tests__/garden.test.ts`); the poster, the labels, the picker tile and the scene all read the same model.

- `hash.ts`: FNV-1a and mulberry32.
- `stones.ts`: a project to a stone (form, size, stretch, angle, seed); `withArticle`, `plausibleYear`.
- `layout.ts`: `groupSizes` (odd parts, largest first), the anchors per frame shape, 60 rounds of relaxation and a final hard clamp into the safe band, `groupsInWords` for the caption.
- `frame.ts`: two frames, wide (2:1 from 768 px, FOV 19) and tall (4:5, FOV 30), the projection to screen and its inverse onto the ground (`groundAt`), fog distances scaled to the garden's reach.
- `field.ts`: a smooth-union ellipse distance field that defines the rings. The same function exists in TypeScript and in GLSL (`GARDEN_FIELD_GLSL`), so the drawing and the shader agree to the pixel. `rakedHeight` gives the gravel's height anywhere.
- `surface.ts`: value noise and the stone surface.
- `light.ts`: `lightAt(hour, dark)`: the sun crosses behind the garden from left to right, its elevation `lerp(10, 64, sin(pi t)^1.4)` degrees; at night (dark theme) a cool moon at 19 degrees. `phaseOf` names it for the caption.
- `model.ts`: `gardenModel(sources, shape)`, `encodeBoard`/`decodeBoard` for the scene store, `stoneItem` and `figureOf`.
- `drawing.ts`: the static drawing: rows (never closer than about 3px as shown, so the far rows do not fill in), ring contours (marching squares, simplified), stone silhouettes (convex hulls of the projected surface), foot shadows, the focus ring and the labels. Each figure goes on a hairline above its stone, or, where that would land on another stone or figure, level to its left or right or below its foot (`placeLabels`, nearer stones first, measured in the tag's own em); the side is per plate shape (`data-wside`, `data-tside`).
- `rake.ts`: the visitor's raking as a 192 x 144 RGBA float map (freshness, stroke direction, signed offset across the stroke), stamped along strokes and settled on an exponential (four seconds to a third). Stones block the rake.

Odd data is covered: no projects (an empty raked garden), one, two, many (up to 24 in the shader), unknown statuses, non-numeric years, unicode and empty slugs.

## Tokens (`flavors/raking/styles.css`)

- **Daylight** (light): paper `#efede7`, ink `#1c1c1a`, gravel `#dad6cb`. **Moonlight** (dark): `#101214`, `#e4e2dc`, a blue-grey gravel `#59626c`.
- One accent, bengara red: `#a33a22` by day, `#e48a6c` by moonlight. It marks the current nav item, the active link, the ring round a chosen stone and focus. Nothing else is coloured.
- Every colour is one `light-dark()` pair pinned by `data-theme`; print resolves to the daylight values.

## Type

- **Hedvig Letters Serif** (variable, weight 400 only) for display and reading text.
- **Red Hat Text** 500 for the interface, labels and small caps.
- Two preloads.

## Layout and chrome

- **The path (nav).** Stepping stones down the left edge, one per page (`components/site/stepping-stones.tsx`, `lib/garden/stepping.ts`): each stone is cut from its page's address, so it never changes, set to alternate sides of the line with uneven gaps, as a garden path is. The current page's stone is darker and ringed in the accent; hover and focus draw one ring. It is a `nav` labelled "Pages" with an ordered list of real links and `aria-current`. From 64rem it is a fixed rail (`--rail: 9.5rem`, `.rl-body` pads for it); below that it runs as a row under the header that scrolls sideways inside itself.
- **Header.** The name and "Raking Light", Resume, ⌘K, "Moonlight" or "Daylight", Customize. At 390 the theme lives in Customize.
- **Room heads.** No page uses the shared `PageHeader` or `SectionHead`. Each page opens with `.rl-room-head` (its small-caps word, the title, its line to the right) and then its own room.
- **The garden plate.** A full-bleed band, 2:1 wide and 4:5 tall, with labels placed by custom properties from the model, so nothing shifts when the scene arrives.
- **The hour.** `lib/garden/hour.ts` holds the hour the garden is lit at: the visitor's own, or one the light dial holds for the visit (not stored). The live scene relights from it, and `SunSync` (deferred) writes `--rl-cast-x/y/o` and `--rl-day` on the root, which the drawn shadows on the handscroll band and the sun glow in the screens' paper read. The **light dial** (`components/garden/light-dial.tsx`) is a sun on an arc from 06:00 to 18:00: point at a place on the arc, or drag along it, and the sun goes there (`lib/garden/dial.ts`, `faceFraction`: above the ground line, `arcFraction`, the arc point on the ray from a pivot under the face through the pointer, so a pointer on the arc puts the sun under it; on or under the ground line only the press's across counts, so a press on an hour figure gives exactly that hour, on the first press even where the slider already rests (before 06:00 the sun waits at 6, and a press on the 6 holds 06:00); a finger moves it once it travels sideways, or on a tap), or use the visually hidden native range input under it ("Hour of the light", valuetext "07:30, morning light"). "Your own hour" lets it go; it sits under the reading, clear of the arc (its row is kept while hidden), so a press anywhere on the face always sets an hour and holding one moves nothing round the dial. It sits on home, in the veranda's tools and in the sky of each project's garden plate.
- **Footer.** Email and Copy email, the other pages and socials, then the colophon.

## Pages

- **Home:** the name, the line and three links, the garden with its caption and the light dial, Chronology, and the key to the stones.
- **Projects: the veranda** (`components/veranda`). A row of paper screens, one per project, each bay a server-drawn view of its stone in raked gravel (`lib/garden/bay.ts`, `bayDrawing`), and no two alike: each form is seen as a gardener looks at it (a standing stone from low down, an arching one from its open side, a table stone from above, a reclining one along its length), the bed is raked as the project's state asks (active in waves, in progress raked across, maintained in rows, archived in a chequer; the label under the form says which), and the stone is ringed once per tool it names (two to six). Opened, a bay shows the work behind the paper: a slip hung in it carries the opening sentence of the project's own first part, word for word, under that part's heading when it has one (`openingLine` in `lib/collection.ts`, tested; four lines, three in a phone's narrow bay), and under it what the rings stand for, the project's tools from its own stack, one to a ring, "and n more" past the last ring (a phone's narrow bay keeps them to one fading line). The screen is a panel with weight: sliding, it turns a few degrees in its track about its far stile, its leading edge toward the room, and throws its shadow on the gravel ahead of that edge, longer as the sun moves west (`--rl-day`); transitions only. The screen is washi on a kumiko lattice with `backdrop-filter`, so the stone shows through as a silhouette before it is opened. Slide a screen aside by dragging it, clicking it, Space or Enter (it is a toggle button with `aria-pressed`); the arrow keys, Home and End walk the row with one tab stop. Open screens stay open for the visit (`sessionStorage` `hr.rl.screens`), so the reader composes their own view; "Open every screen" and "Close them all" sit beside a live count. On a touch screen an open screen keeps a 2.75rem strip of paper in its bay, with its pull, so a tap there closes it (with a mouse the strip is 0.7rem). The bays run in rows of whole bays (2, 3, 4, 5 or 6 across by width); a short last row is centred under the one above, as a second, shorter veranda. The list itself is `ProjectList` (`ol[data-project-list]`, server-rendered), its name, year, status and line under the sill; focusing a project's link opens its screen most of the way. Below: the whole garden as a plate, and the four forms in words.
- **Project: the handscroll** (`components/handscroll`, `lib/handscroll.ts`). From 64rem with motion on, the page unrolls sideways: a band of garden runs along the top (`lib/garden/band.ts`, `PlanBand`), seen from above, rows raked the length of the scroll and parting round this stone and, at the far end, the next one; their shadows fall with the hour. Each panel's stretch of the band holds its own piece of garden (`BandFeature`): moss over the plate, a different raking pattern over each part (waves, an ichimatsu chequer, a slant, in turn) with the part's numeral cut in the gravel at its foot, rings raked round a pebble over a figure, the rake left lying over the materials. Below it, fixed-width panels: the opening (facts and links), the garden plate with this stone ringed and the light dial in its sky, one panel per `projectSections` section (numbered I, II, III; a section with no heading is led by a short, complete phrase of its own text set as a run-in, the paragraph running on after it so nothing is said twice: its first clause where that is short, else the noun phrase its first sentence opens with, else its first clause up to a comma (`leadPhrase`, `dropLead`); a part with no such phrase is named by its numeral, with "Section n" for screen readers), its figures, the materials (two columns), and the end (the seal, the next stone drawn large with its name and line, the stone before and the way back). The end panel takes the width the view has left beside the materials (or the whole view, where the two do not fit), so the scroll comes to rest on whole panels and ends on a wooden roller, and the counter reads the last part there. Native horizontal scroll with snap and a focusable region; the buttons step from where the scroll actually is, to the next or previous resting stop (`stepStop`), and at the end, where the last panels share one stop, the reading says so ("Parts 5 and 6 of 6"), so every press moves and every part is named on the way; "Roll back", the rod that tracks progress (`scroll-timeline`), the hint, "Part n of m" and "Unroll" lie directly under the band, so they are always in view; the paper fades at an edge with more to come, with an arrow at the right. A plain vertical wheel unrolls the scroll while at least 80% of it is in view and it has further to go that way; at either end the wheel scrolls the page again, so the reader is never held. Shift and the wheel, a trackpad, the arrow keys and dragging the band (mouse or pen) unroll it too. Under 50rem of height the band slims to 6.5rem. A fine pointer over the band rakes it (`band-rake.tsx`, a 2D canvas whose frame loop runs only while strokes fade). On phones, under reduced motion and in print it is a plain vertical page with a short band that holds just this stone. Every fact comes from `loadProjectShowcase`.
- **About: a hanging scroll** (`components/kakejiku`). Tall and narrow in an alcove: cord, rod, silk mount, paper, roller; the biography, materials, training and the name with a seal (`Seal`, the initials from `getSiteIdentity`'s name). It unrolls once on arrival (clip-path, roller by transform) and, with a fine pointer and motion on, sways a little when the pointer passes (`Sway`, a damped spring that stops at rest). Correspondence sits beside it. On the other side, a cedar-framed side window (sticky from 64rem) looks down from the upper window onto a courtyard of the garden's first three stones, raked in waves: the live scene seen from nearly overhead (`GardenPlate shape="tall" view="above"`), lazy-loaded, rakeable, lit by the hour, with the drawn plate as its poster and the fallback for reduced motion and no WebGL. It does not print.
- **Resume:** the same hanging scroll, wide, holding the resume sheet; print drops the mount and prints black on white on one balanced A4 sheet (measured, fallback content): the type in points, the body at 9.25pt and nothing under 8pt, the highlights in two columns and each role's dates at the right of its title. The site's host shows, on screen and paper, only when it is public. Link previews are for external links only and keep clear of the header.
- **Experience: the raked bed** (`components/work/raked-bed.tsx`). The years as a strip of gravel, one groove of three tines per role from its first month to its last, with a stone where it ended (red while it runs); each groove links to the role. Then the ledger: each role with its years down the margin, its note, body, highlights, continuity and facts.
- **Now:** what is in hand as ema (wooden plaques) on one rail, each a little askew and swinging when the pointer passes (CSS only); then the garden diary, the year large and sticky, the dated entries beside it.
- **Ask:** a letter on a low desk: the composer on manuscript paper, the house rules on a slip beside it, then the letters received. Its sub-pages use room heads too. The owner is named by name, not handle.
- **Lab:** staggered shelves (chigaidana), each study's still on the upper board and its name on the lower one, alternating sides. A **study** is framed as a window under a cedar name plaque, its note on the sill.
- **Owner:** a room head and the sign-in; the passphrase input has no `name`.
- **404:** "Only the rings are left here": three veranda bays, the middle one opened on gravel raked round nothing (`emptyBayDrawing`), and every page that remains.

## Motion and interaction

- **Raking (the signature).** A fine pointer moving over the gravel rakes it; on touch, a drag rakes (`touch-action: pan-y`, so a vertical swipe still scrolls). The map is uploaded only while it changes; once it is clear the world calls `settle()` and the shared clock sleeps. The map settles by the wall clock, not by frames, so on a slow device a stroke still clears in seconds. The performance sampler is held while the rake is moving (`SceneMonitor paused`, from `setRaking` in `components/scene/pointer.ts`, through 400 ms after the last change), so the stroke's own burst of uploads never reads as a slow device; the settling gravel is still judged.
- **Raking the drawn plate.** Where the scene cannot run (no WebGL, or the monitor stepped the device down to the poster) the drawing takes the rake (`components/garden/poster-rake.tsx`, mounted by the scene loader at tier 0): the same gesture smooths the old rows under and cuts four soft furrows on a 2D canvas over the poster, each lit on the wall that faces the hour's sun and shaded on the wall turned from it, with lit crests between them (the light's heading and relief from `furrowLight` in `lib/garden/furrow.ts`, tested; they follow the dial and the theme, and light along a furrow models it less than light across it): one continuous curve per furrow (no joints), two passes of shade per trough, a fixed grain punched out so it reads as gravel, spaced by the plate's depth, cut away over the stones, and a head that keeps its heading on a reversal (`rakeHead`), so the tines pull back over their own furrows instead of crossing; a stroke turned back on itself (`reverses`) starts afresh at the turn, its smoothing laid over what it crosses, so a reversal re-rakes cleanly instead of piling up. A stroke settles as one, four seconds after its last touch. Its frame loop runs only while a stroke is fresh, so a still page draws nothing. So raking never ends for the visit.
- **Screens, the dial, the scroll.** All CSS transforms and native controls: a screen is a button, the dial a range input, the scroll a native scroller. Screen drags use pointer capture on the screen only, with `touch-action: pan-y`, so vertical swipes scroll the page.
- **Pointer gestures.** Every press (a screen, the band, the gravel) ends on a `pointerup` or `pointercancel` heard on the window, so a press released off its surface never leaves a drag running; the band also drops a gesture that moves with no button held. Surfaces take `user-select: none` and cancel `dragstart`. The click a mouse drag leaves is swallowed, but only for a mouse or pen, and every press clears the flag; a finger's tap on a screen toggles on its release, so a tap right after a touch drag is never lost.
- **Print.** Home prints on three A4 sheets (the chronology runs on from the plate, a role never split; the key two abreast, each stone with its state and year). The plate's figures print at 8pt, the band's at 8.5pt; every bay prints open, with its slip, and a row of bays is never cut across two sheets (`/projects` on three). A project prints on one A4 sheet where it fits (eight of the nine fallback projects): the panels two abreast and set close, the parts as run-ins, the materials in three columns and free to break between tools, and the close beside them, compact (a small seal, the next stone small beside its name); the stone before and the way back are for the screen and stay off paper. No control prints (the dial, the scroll's tools, buttons, Copy email, the rake captions); a button-like link prints as a ruled box in ink with its address after it; the About window stays off paper.
- **Deferred.** `SunSync` loads through `deferred-layers.tsx`; the band rake loads with `next/dynamic` only on a wide screen with motion on.
- **Selection.** Hovering or focusing a key row or a veranda bay (`data-scene-item="stone:<n>"`) rings that stone in the live scene and marks its figure on the plate (`PlateHover`).
- **Motion off or reduced:** the scene never mounts (poster), the handscroll stacks, the scroll does not unroll, screens slide without transition, nothing sways or swings.

## 3D

R3F in the shared session root in slot mode (`createSessionScene`), mounted lazily into the plate's slot. One garden, three places to stand (`lib/garden/view.ts`, carried on the board as `v`): `garden`, seated on the veranda, the whole garden (home, the projects index); `stone`, kneeling by the one stone a project is about, the camera turned round it until no neighbour stands in the way (`stoneFrame`), only that stone named (the handscroll plate); `above`, from the upper window nearly straight down on a bed raked in waves (`aboveFrame`; the gravel shader's `uWave`), the About window. The stones lie where the veranda sets them in every view; only the eye moves, and the poster is drawn through the same frame.

- **The poster** (`PlateDrawing`) is drawn under the scene's afternoon sun (`lightAt(15.5)`): each stone dark rock with its lit faces (hulls of the surface points the eye sees, by brightness, softened and clipped to the silhouette) and the shadow it casts across the gravel; each crest three times from one set of paths (`<use>`), a soft shade in its trough, a lit edge and the crest, so the rows read as low ridges, as the live gravel does.

- Two draws: the gravel (one plane out to the fog distance) and every stone in one merged geometry (icosahedron detail 9, displaced by the model's surface).
- Gravel `ShaderMaterial`: vertex displacement from the raked height plus the rake map; in the fragment, finite-difference normals, one self-shadow sample, an ellipsoid shadow ray per stone faded by reach, contact occlusion, grain, the accent ring, fog. The stone material adds mottling, bump, rim and bounce. Both end with `colorspace_fragment`.
- Colours come from CSS tokens and follow the theme (`watchTheme`); the light is recomputed on attach and on theme change.
- `frame()` writes uniforms in place; there are no allocations per frame.
- `attach` subscribes to the store and the theme; `detach` unsubscribes and frees both geometries, the rake texture and both materials (`components/scene/__tests__/garden-world.test.ts` attaches, detaches and attaches again and counts the disposals).
- `GardenMonitor` (`components/scene/garden-monitor.tsx`, `frame-monitor.ts`, the edition's own copy of the kiln edition's pattern) steps the pixel ratio down a notch at a time (1.25, 1, 0.75, 0.5) on two slow one-second windows in a row, reading the real gap between frames after a grace at mount, wake and each step, and only a garden still under 10 frames a second at 0.5 goes to the poster. It rests through a stroke. Context loss or tier 0 brings the poster back.

## Sound

The shared engine (`lib/sound/voices.ts` in this edition): `tap`, `pluck`, `lamp`, `draught`, `chime`, `hang`, pitched lower and drier, wood and stone.

## Budgets

Measured with `next build` and `bun run budget` (fallback content):

| Route                  | Initial JS (gz) | Ceiling |
| ---------------------- | --------------: | ------: |
| Home                   |        163.2 KB |  180 KB |
| Text pages             |  159.3 to 160.5 |  180 KB |
| `/projects`            |        164.5 KB |  180 KB |
| `/projects/<slug>`     |        170.1 KB |  180 KB |
| `/owner`               |        163.6 KB |  180 KB |
| `/ask`                 |        174.5 KB |  240 KB |
| `/lab/signature-field` |        162.0 KB |  170 KB |
| Fonts                  |      2 preloads |       3 |

## Tests

- `flavors/raking/lib/__tests__/edition.test.ts`: the hour (quarters, holding, shadows), the handscroll measure and numerals, the band, bays, stepping stones and seal letters.
- `e2e/contract-raking.spec.ts`: the shared `editionContract` on `[data-project-list]`, then the screens (toggle, keys, persistence, names in the server HTML), the handscroll (unrolls on desktop; controls in the first view; the wheel unrolls it to the last part, then scrolls the page; stacks under reduced motion), the path's `aria-current`, the light dial and the 404.

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.rl.prefs`), `lib/scene/*` and `components/semantic/scene/*`, the showcase layer (`ProjectList`, `useDragValue`, `loadProjectShowcase`, `projectSections`), the shared command, ask, resume, lab and link-preview hooks, `ClickSound`, `TouchHaptics`, `use-copy-email`.

One shared change: `perf(scene): opt-in clock sleep` (`lib/scene/clock.ts`, `lib/scene/session.tsx`, with tests) adds a `sleepWhenIdle` option to `createSessionScene`. It is off by default, so every other edition behaves as before; this edition turns it on.

## Known limits

- The veranda's paper uses `backdrop-filter`; where it is unsupported the stone shows through the paper's own translucency only.
- The handscroll's band is laid out on the server to fixed panel widths in rem, so its stones line up with their panels at any root font size, but the band is not redrawn if a panel's content is wider than its slot. Past the drawn band (a widened end panel) the rows continue as a CSS gradient.
- At 1280x720 the tallest panel still runs about 60px below the fold; the controls stay in view and the wheel still engages.
- In software WebGL (SwiftShader) the performance monitor can still drop the scene to the poster while the gravel settles after a stroke (the stroke itself is held); from then on the drawn plate takes the rake, so the visitor can still rake. Measured on SwiftShader: three strokes in a row, the first live, later ones on the poster, 0 rAF at rest. Not verified on a real GPU.
