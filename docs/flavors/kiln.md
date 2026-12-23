# Kiln Book

Last updated: 2026-12-23 on `design/flavor-ceramics-3d` (showcase rework: every page its own layout; review fixes: the live cut face, absolute chart reading, distinct tiles, shelf drag and print; second round: a shelf drag that ends wherever it is released, the bay in the first view, a maker's stamp and keyboard turning, a readable chart on a phone, the resume clip and the step-down handoff; third round: the studio's own frame monitor, a throw a hand can hold, a plate lit by the shader's own sums, one cut model on paper and live, figures that follow the wire, and a two-sheet print of a piece).

The Kiln Book edition (registry id `kiln`) presents the portfolio as a ceramics studio catalogue. Every project is a thrown vessel: its profile is generated, deterministically, from the project's own data, and it is glazed according to the project's character. Selecting a piece throws it on a slowly turning wheel, rising from a lump of clay, then fires the glaze and sets it on the shelf under soft studio light. The same project always throws the same pot; two projects never share one.

| Studio convention | Carries                                                                                                                                |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Catalogue number  | `No. 03`, the project's place in the catalogue order                                                                                   |
| Form              | The family (cup, bowl, cylinder, jar, vase, bottle, moon jar), chosen by the number of distinct tools in the stack, then seeded        |
| Height            | Seasons on the wheel: years from the project's start to the catalogue's latest dated piece, inclusive, clamped 1 to 12; undated is one |
| Finish            | Active = gloss ("In the kiln"), maintained = satin ("Fired, in use"), archived = crackle ("Crazed, retired"), in progress = raw        |
| Glaze             | One of eight recipes (celadon, tenmoku, shino, ash, chun, tin, kaki, dolomite) drawn from those the finish allows                      |
| Clay body         | Porcelain, stoneware, speckled stoneware or earthenware, by form and the glaze's atmosphere                                            |
| Firing cone       | Cone 04 for earthenware, Cone 6 for oxidation glazes, Cone 10 for reduction                                                            |
| Glaze recipe      | The stack as parts per hundred, the first tool weighing most; the parts always add to 100                                              |
| Dimensions        | Height, widest diameter and rim in millimetres, capacity to the brim in ml, all measured from the generated section                    |
| Kiln log          | Experience as firings, newest first, numbered from the oldest; the current role is still in the kiln (accent)                          |

Every label is a metaphor kept honest: the numbers in a caption are measured from the generator or counted from the data (`lib/catalogue.ts`, `lib/vessel/*`), never typed in. The catalogue is counted against its own latest dated piece (`catalogueYear`), never the clock, so a static page built next year draws the same pots as one built today.

## The generator (`flavors/kiln/lib/vessel`)

- `random.ts`: FNV-1a over the NFC-normalised slug seeds a mulberry32 generator; no `Math.random` anywhere in a pot.
- `form.ts`: `readSource` turns whatever the CMS sends into a clean input (a non-numeric or out-of-range year is undated, an unknown status is `unknown`, blank or repeated stack entries are dropped, an empty slug is `vessel`). `vesselParams` picks the family, proportions, a seeded control polygon, glaze, clay, the dipped glaze line (three waves and four drips) and the crackle scale. `encodeVessel`/`decodeVessel` round-trip the input through `data-scene-board` as `k1|year|parts|status|now|slug` (slug URI-encoded, so unicode survives). `edgeAt` is the dipped edge; the shader computes the same sum.
- `profile.ts`: `throwSection` runs a centripetal Catmull-Rom spline through the control polygon and builds a closed section (foot ring, outside wall, lip, inside wall, floor) with wall thickness, arc length, smoothed curvature (where glaze pools and breaks) and capacity.
- `lathe.ts`: `latheBuffers` spins the section into flat typed arrays once, with every vertex's position on the lump beside its thrown position.
- `plate.ts`: `drawPlate` projects the same section with the scene's camera elevation into an SVG plate: body, glaze over the dipped edge, mouth, banded shading, throwing rings, speckle, crackle, crawl islands and the contact shadow. The silhouette stops at the crown of the lip, and the mouth shows the far inside wall, so no pot reads as lidded. This is the poster, the shelf thumbnail, the print plate and the tier-0 fallback. It is lit by the shader's own sums rather than by eye: each band's glaze colour is multiplied, in linear light, by the window key (wrapped) and the floor-to-sky hemisphere at that height's wall slope, on the side the key falls most squarely; the fall of light round the pot is a multiply gradient computed from the same sums; the window's reflection is a white veil whose strength by height comes from the shader's reflection and Fresnel terms on that glaze's darkness; the dip's mottling is a turbulence filter at the shader's noise scale; and the inside takes the shader's occlusion. The dark theme's dimmer studio is one multiply over the plate (`--color-plate-room`, the ratio of the two lights). So a tenmoku plate is deep and glossy with a hard window streak, and a shino plate is the bright peach of the live pot; the step-down from live to plate is no longer a change of material.

Covered by `lib/vessel/__tests__/vessel.test.ts` (determinism, variety, odd data, board round-trip, lathe buffers) and `lib/__tests__/catalogue.test.ts`.

## Tokens (`flavors/kiln/styles.css`)

- **Studio** (light): limewashed wall `#ebe5db`, raised card `#f4efe7`, ink `#262019`, soft `#51483e`.
- **Kiln** (dark): the kiln room at night `#1a1714`, ink `#ece4d8`, soft `#c2b8aa`.
- **One accent:** celadon, `#2f5d4c` by day and `#95c4ae` at night, for links, focus, the selected piece and what is still in the kiln. Glaze and clay colours belong to the pots only.
- Shelf, shelf edge and wall tones draw the stage the pot stands on; the scene reads its light from `--color-scene-*` through `tokenColor` and re-reads them on a theme change.

## Type

- **Cormorant Garamond** (variable) for titles, names and catalogue numbers; its italic, not preloaded, for the second word of a title.
- **Ysabeau Office** (variable), the humanist sans by the same designer, for everything you read and the small tracked labels.

## Layout and chrome

- **Header.** The name in Cormorant with "Kiln Book"; the four pages numbered 01 to 04, the current one underlined in celadon; then Resume, the Search trigger (`use-command-trigger`), Studio/Kiln and Customize (`use-trigger-toggle`, Base UI popover). Below `md` the nav takes its own row.
- **Maker's stamps.** The footer's nav (`components/site/stamps.tsx`, landmark "Maker's stamps"): one chop per page pressed into the clay (a round K, a jar, a bent cone, a tile, a hand, a spiral, a jug, ruled lines), the current page glazed celadon with `aria-current="page"`. It is every page's way out, as well as the header.
- **Stage.** `components/vessel/stage.tsx`: the wall and shelf drawn in CSS, the poster plate, then the live canvas over it. `bare` drops the wall for a stage inside another frame (the shelf rail). It also carries `entrance` (throw or present), `dipped` (a glaze id) and `cut` (0 to 1) to the studio through `lib/studio-bus.ts`.
- **No shared page header.** No page uses `PageHeader` or `SectionHead`; each page sets its own title block.
- **Footer.** The stamps, correspondence, social links, the colophon and "Change edition".

## Pages

- **Home:** the maker and up to five pieces on the wheel (the featured ones; four with the fallback content) (toggle buttons, `aria-pressed`), the kiln log with its heading in a side column, and the full shelf with its caption below it, as a shelf label.
- **Projects (the shelf rail):** one long studio shelf scrolled sideways (native horizontal scroll with snap, in catalogue order, every pot to one millimetre scale against a 300 mm ruler). The pot nearest the centre is marked `data-centre`, its lot card rises and, once the scroll settles (180 ms), the live studio is lent to that bay and presents the pot by turning it to its best side. Every other bay is an SVG plate. Previous and next buttons step the rail and announce the piece; keyboard focus (`:focus-visible` only, so a mouse press never jumps the rail) scrolls a card to the centre, and Left and Right on a card move the focus and the shelf together; with Shift they turn the live middle pot an eighth of a turn instead (a short glide, or a step with motion off). From `lg` the wall before the first pot carries the shelf's label (count, years, the tallest lot, the finishes and a drag hint), and the plank runs under it. A mouse drags the plank (snap off while held, a short carry on release, then it snaps to the nearest lot; the click that ends a drag opens nothing, and only a mouse drag released on the rail sets that, cleared on the next press). The release is heard on the window, so a press that leaves the shelf and is let go elsewhere ends the gesture, and a move with no button held is taken as a lost release; nothing follows the hover afterwards and, once the scene is live, turns the middle pot by a drag on it (a plain click still opens the piece); a finger scrolls natively and never turns it. Over the shelf, with the previous and next keys, a position rule (one tick per lot, the middle one marked) moves the shelf on a press or drag. From `md` the pots scale to what the screen's height leaves (down to a floor), so at 1440x900 the whole bay, card and caption, and the rule are in the first view. Below: the legend of finishes and the stock book (a table of every lot in a focusable scroll region).
- **Project (on the wheel):** the stage with the cutting wire (a range: the live pot is cut by a vertical plane and its cut face capped, and the poster draws the same plane where it stands, `planePaths` in `lib/vessel/cut.ts`, so the cut is one idea live and on paper; the wall and lip figures are read where the wire meets them, thicker on a slant and true at the axis, `wallAt`, with the base and depth) and the glaze test tiles (a radio group, one tile per material in the stack, drawn on the server; choosing one dips the pot in that tile's glaze and quotes the clause of the maker's notes that names the material, the name underlined, or says the notes do not name it). Each tile's glaze is seeded by the material's name and walks the shelf to the next glaze that is neither the pot's own nor already on the rack; no clause is quoted on two tiles, so a material named only beside another ("Next.js 14 and TypeScript") points to that tile instead. The quotes are drawn on the server, like the tiles. The title block, maker's notes in numbered parts, the firing record, the studio photograph and the neighbours with the way back to the shelf.
- **Experience (/work):** the kiln log as a ledger, one ruled line per firing with its cone pack (guide, firing and guard cones; down once a firing is done, bending with the months while it is in the kiln) and the notes folded under each line in a `<details>`; the current firing starts open.
- **About:** the career as one firing on pyrometer paper (`lib/firing-curve.ts`): schooling is the bisque, then the heat counts the roles in the kiln at once (1080 °C for one, 80 °C more for each beside it), so the curve climbs where roles overlap and holds while the load stays the same; a cone marks each role's start. Press or drag on the chart to read the month under the pointer (absolute, through the chart's own scale: `monthAt` in `lib/firing-curve.ts`; a finger reads only once its move is mostly sideways, past 8 px, or on a tap, so a vertical swipe scrolls and leaves the reading alone; a release lost off the chart ends the read), or use the native range underneath with the keys: heat, cone and the roles inside. The first glaze month is labelled on the year axis, and the first cone stands clear of the trace's climb. Below a 52rem chart (a container query) the paper's own labels would shrink with it, so HTML labels at 11px stand in: three heats inside the plot and the years under it; the cone names are left to the reading. On paper the instruction and the range stay off. Then the maker's statement, the materials store (skills as labelled bins), the training and commissions.
- **Now:** a ware board of what is drying (one bat each), then the studio diary (the changelog on ruled paper, a section a year, with a year index; `#log` kept for `/changelog`).
- **Resume:** a docket beside the sheet clipped to the studio board, the sheet's head starting under the clip so the clip covers no words; only the sheet prints. The site's address shows at the sheet's foot only when it is a public host (`lib/host.ts`), never localhost.
- **Ask (the visitors' book):** the book open at a spread, how it works on the left leaf, the composer on the ruled right leaf, then the entries.
- **Ask, earlier leaves (`/ask/page/<n>`):** the leaf number set large in the margin, a running head with the entry range, the entries behind a red margin rule.
- **Ask, one thread (`/ask/<slug>`):** a correspondence card with its postmark, who wrote it and to whom, and the letters beneath. The maker is named by name, never by handle. Both ask subpages are render-tested against a fixture (`components/ask/__tests__/ask-pages.test.tsx`), since the fallback content has no published threads.
- **Lab:** the test tile board, each experiment hung on a pegboard with its tag card. **Lab item:** the live piece under the lamp with its firing card pinned beside it; the hint line is reserved so WebGL arriving shifts nothing.
- **Owner:** the maker's door; the sign-in reads its passphrase through a ref (no `name` attribute).
- **404:** a waster: a pot that cracked in the kiln (a fracture clip over a generated plate), with every page listed.

## Motion and interaction

- **The throw (the signature).** The previous pot is reclaimed (0.55 s), a lump drops onto the wheel head (0.42 s), and the wall rises from the lump over 2.5 s: the shader mixes each vertex from its lump position to its thrown position with a staggered ease, so the foot is set first and the lip last, with a slight wobble that dies away. The glaze then fires (1.45 s, colour and gloss developing from dull raw glaze), the wheel slows over 1.6 s and sinks away, and the pot rests at an angle that turns its drips to the light.
- **Turning.** A sideways drag turns the pot; a vertical drag is left to the page. No wheel or touch handlers; the host is `touch-action: pan-y`. Letting go mid-move flings the pot (its release speed, capped at 14 rad/s), and it slows to a stop in about two seconds; letting go after holding still (more than 80 ms since the last move) does not coast. A held pot lets the clock sleep, since each move kicks it, and lost pointer capture ends the drag.
- **Present.** On the shelf the centred pot turns from a side angle to its best side (about a second) and stops.
- **Maker's stamp.** A body of revolution looks the same at every angle, so each pot carries a stamp low on its back (a ring with a bar through it, in the shader): glaze pools in it and bare clay darkens, so a turn shows. It sits out of the plate's view at rest, so the poster and the resting pot still agree.
- **Cut and dip.** The cutting wire eases the plane to the chosen depth; a dip sweeps the new glaze down from the rim. Both settle and let the clock sleep; neither allocates per frame (the section is triangulated once; per cut each triangle is clipped to the plane's reach, `r >= depth`, and only then mapped onto the plane, into a preallocated buffer, so no point the plane misses drags a sliver along the axis). The frame-rate sampler rests for 1.6 s after any wire or tile input, and while a hand or a key turns the pot and for 1.6 s after it lets go (`turnBy` tells it, as a hand's turn does): those short bursts between still gaps would otherwise read as a slow device.
- **The studio's own monitor.** `components/scene/frame-monitor.ts` (plain logic, tested) and `kiln-monitor.tsx` replace the shared `SceneMonitor`, which wanted about 50 frames a second and had nothing between a ratio of 1 and the poster, so on a software GL the six-second throw lost the live pot for the visit. This one reads the real gap between frames, skips the grace after a mount, a wake or a step and any gap long enough to be the clock asleep, and steps the pixel ratio 1.25, 1, 0.75, 0.5 (dropping `HQ` under 1) before it gives up; only a pot under 10 frames a second at 0.5 goes to the poster. The throw is not rested: it is the one long, even run of frames, so it is the fair measure. On SwiftShader at 1440x900 the pot now stays live through three home picks, two throws again, a held throw and six keyboard turns, at a ratio of 0.75.
- **A throw a hand can hold.** "Throw it again" with a mouse or pen is a hand on the clay: while the button is held the wall rises, let go and it stands where it is (the wheel runs down and the clock sleeps), press again and it carries on; once the wall is up the kiln takes it. A tap, a touch or a key throws it whole. The press is heard on the window, so a release off the button lets go; a touch never arms anything. A fine pointer sees ", or hold it" beside the label. On the poster (motion off, no WebGL, a slow device) the button stays and draws the plate up from its foot again (a fade with reduced motion). While a pot is thrown again the cut waits; it comes off the wheel whole and the wire, still set, draws through it again. The bench hands the stage a deferred cut, so a dragged wire renders the latest value, not every input.
- **Throwing lines.** Wet throwing rings and a slick sheen follow the wheel's speed (smoothed into `uSpin`) and fade as it stops.
- **Zero idle frames.** `settle(studio.frame(...))` keeps the shared clock awake only while throwing, firing, turning or reframing, and the session runs with `sleepWhenIdle`, so a page at rest runs no frame callback at all (0 rAF, 0 draws).
- **Reduced motion, 3D off, low power, no WebGL:** the loader is never mounted and the SVG plate stands alone. A board change without motion shows the next pot at once.

## 3D: the studio

One persistent R3F scene through the shared session (`lib/scene`), in viewport mode: a fixed canvas tracks the stage's slot (`data-scene-slot`) and the scene board says which pot to show.

- `components/scene/vessel-material.ts`: one `ShaderMaterial` per pot. Throw, fire and wobble are uniforms; the fragment shader layers clay, glaze thickness (pooling in recesses, breaking thin on rims and ridges), sparse iron speckle, a few crawl islands, crackle (stained Voronoi hairlines at tier 2), gloss and a soft studio light; mid-firing the glaze warms with the kiln's heat (most where it is thick) rather than turning flat orange; and ends with `tonemapping_fragment` and `colorspace_fragment` so the live pot matches the sRGB poster.
- `components/scene/vessel-material.ts` also takes `uCut` (fragments in front of the plane are discarded) and `uSpin`; `capMaterial()` shades the cut face as raw clay with grog, ending with `colorspace_fragment`.
- `components/scene/studio.ts`: the pot cache (LRU of 4, disposing geometry and material on eviction), the wheel head, the contact shadow, timing, turning and camera framing (only when the span or aspect changes). No allocations per frame.
- `components/scene/bind-studio.ts`: subscribes to the board, the theme and "Throw it again" on mount and detaches all three on cleanup, disposing the GPU resources (tested under a StrictMode double mount).
- Context loss drops the session to tier 0 and the poster returns (checked by forcing `WEBGL_lose_context`; navigation afterwards stays on posters with no errors).
- The stage (`view-transition-name: stage`) and the session canvas (`scene`) are named apart, so page transitions never snapshot two elements under one name.
- The shader's quality (`HQ`: Voronoi crackle, three-octave noise) follows the tier: `bind-studio.ts` subscribes to it, and on a step down every cached pot's material swaps its defines and recompiles on its next draw (`Studio.setQuality`), while later pots are thrown at the lighter detail. Tier 0 hands the slot back to the poster at full strength at once (the poster has no fade of its own; the shared handoff fades it only on the first live frame), so a step-down never shows a half-faded, pale plate. The poster is the graceful state: the live host's `grab` cursor goes with the scene, and every control (wire, tiles, keys, links) still drives the plate.
- The canvas is `aria-hidden`; everything it shows is in HTML.

## Sound

Synthesized by the shared engine; `flavors/kiln/lib/sound/voices.ts`.

| Voice   | Sound                             | Plays on                |
| ------- | --------------------------------- | ----------------------- |
| `tap`   | A fingernail on a glazed rim      | Links                   |
| `set`   | A pot set down on a board         | Buttons                 |
| `lid`   | A lid seated                      | Switches, radios, theme |
| `wheel` | The wheel's bearing               | Disclosures             |
| `ping`  | A glaze crazing in a cooling kiln | Copy email              |
| `latch` | The kiln door latched             | An enquiry sent (Ask)   |

## Print

Print hides the canvas and the chrome and forces the poster plate visible with no fade (a page printed while the live pot hid the plate would otherwise print it translucent), so each piece prints as a catalogue plate with its caption, recipe and firing record, standing on a hairline at the shelf line. On a piece, the wire, the tile rack and its reading stay off paper; the recipe prints as a plain parts table and the links as text with their address. "Throw it again" and the closing shelf stay off paper. The shelf prints three bays to a row at one smaller scale, rows of equal height, no lot raised, without its buttons, position rule, label or instructions. The resume prints as a plain curriculum on one A4 page, its sizes set in points: body 9.25pt, nothing under 8pt, highlights in two columns and each role's dates at the right of its title. On a piece the stage prints 8.5cm wide and whole, so the notes begin under it on the first sheet, and the recipe and the firing record print side by side: a piece is two sheets. Paper is light whatever the screen's theme: print pins the light color-scheme on the root, so printing from the dark theme with background graphics on gives white margins. Link preview cards open for external links only, so an internal link never opens a card naming the local host.

## Picker tile

The `/flavors` tile (`flavors/picker/specimens.tsx`) draws three real pots from the generator at one scale on a shelf, so the tile previews the edition's own plates.

## Budgets

Measured with `node node_modules/next/dist/bin/next build && bun run budget` (fallback content), 2026-12-23:

| Route                  |   Initial JS (gz) | Ceiling |
| ---------------------- | ----------------: | ------: |
| Home                   |          175.7 KB |  180 KB |
| Text pages             | 164.1 to 168.4 KB |  180 KB |
| `/projects`            |          164.5 KB |  180 KB |
| `/projects/<slug>`     |          175.5 KB |  180 KB |
| `/ask`                 |          179.4 KB |  240 KB |
| `/lab/signature-field` |          166.9 KB |  170 KB |
| Fonts                  |        2 preloads |       3 |

The scene loader, the shelf rail's driver and the command dialog are lazy. The project page was at 179.5 KB: its studio photograph now renders as a plain `<img>` with the Sanity CDN's own widths (`lib/cdn-image.ts`) instead of `next/image`, whose client runtime cost about 5 KB on that route alone. The test tiles are drawn on the server for the same reason, and anything new there should be too.

## Tests

- Unit: `lib/vessel/__tests__/cut.test.ts` (cut depth, chord width, reading, the wall as the wire reads it, the plane drawn on paper, and the cut face against the true cut sampled on a grid at four depths: area within 3%, every corner on clay, nothing above the clay the plane meets), `lib/__tests__/tiles.test.ts` (tile glazes without repeats or the pot's own, clauses never quoted twice, sentence splitting, whole-name matching), `lib/__tests__/catalogue.test.ts` (the catalogue year comes from the content), `lib/__tests__/host.test.ts`, `lib/__tests__/firing-curve.test.ts` (holds tile the span, heat equals load, bisque before the glaze firing, `monthAt` reads the column under the pointer), `components/log/__tests__/cone-pack.test.ts`, `lib/__tests__/cdn-image.test.ts`, `components/scene/__tests__/frame-monitor.test.ts` (steps the ratio before the poster, ignores the grace and the clock asleep), `components/scene/__tests__/turn.test.ts` (a key's turn rests the sampler), and `components/scene/__tests__/studio.test.ts` (present, dip and cut each settle and let the clock sleep; a held throw rises only while held, rests, picks up where it stood and runs on to the firing).
- e2e: `e2e/contract-kiln.spec.ts` runs the shared showcase contract on `[data-project-list]` and the edition's own checks: the rail steps and marks its centre, a pot's link reaches its wheel, the wire and tiles work, every tile has its own glaze and its own words, a mouse drags the shelf without opening a piece, print drops the shelf's and the wheel's controls, a press released off the shelf leaves nothing following the hover, a press on the chart reads the month under it, a vertical swipe over it leaves the reading, its labels are 11px or more on a phone, the resume clip covers no words, the resume shows no local address, a forced no-WebGL run keeps every drawing and control, the stamps mark the current page, the pyrometer reads, the ledger opens, and the live pages load with layout shift under 0.01.

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.kb.prefs`), `lib/scene/*` and `components/semantic/scene/*`, `lib/command/*` with `use-command-trigger` and `use-trigger-toggle`, the shared shortcut hint, `getSiteIdentity`, `ClickSound` with `voiceFor` and `onToggle`, the ask hooks and loaders, `lib/data/project-page.ts`, `lib/resume/load.ts`, the lab shader and accent hook; from the showcase layer, `ProjectList`, `loadProjectShowcase` and `blockText`. Shared change: the opt-in clock sleep (`lib/scene/clock.ts`, `lib/scene/session.tsx`, cherry-picked from 204a244 without its Device opt-in), off for every edition that does not pass `sleepWhenIdle`.
