# Nephele

Last updated: 2026-12-17.

The Nephele edition (registry id `nephele`) presents the portfolio as a register of clouds, in the manner of the meteorological atlases of the late nineteenth and early twentieth centuries: Howard's classification and the international plates, each cloud drawn alone in its sky with its genus, species and heights. Every project is one cloud, classified from the project's own data and catalogued as a plate. At the head of the page is the sky itself, rendered live: a soft volumetric cloud lit by the sun (or by night, the moon) at the visitor's local hour, with a small altitude scale true to the plate and an observer's lettered parts. The pointer is a gentle wind. The cloud drifts and leans with it, then settles back to stillness, and the clock goes fully idle.

| Nephele convention | Carries                                                                                                                       |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Plate              | One per project, in register order, numbered in Roman (`Pl. IV`), abbreviated as the atlases do (`Cu con.`)                   |
| Genus              | From the status: active is cumulus, in progress altocumulus, maintained stratocumulus, archived cirrus, anything else stratus |
| Species            | From the stack: few tools give the plainest species (humilis, stratiformis, fibratus), more the heaped, the most the towering |
| Extent             | From the years the project has run: a cloud spreads further across the sky for each                                           |
| Form               | From the slug hash: where each mass sits, so a plate is always drawn the same                                                 |
| Featured           | Grows a size: stratocumulus heaps into cumulus congestus, others tower into cumulonimbus with an anvil; cirrus stays          |
| Selection          | Pointing at or focusing a plate forms its cloud in the sky and names it under the stage                                       |
| Parts              | The register, The plates, The observer, Field notes, Ask, Lab, Curriculum vitae                                               |

## The model (`flavors/nephele/lib/atlas`)

The model is pure, deterministic and tested (`lib/__tests__/atlas.test.ts`). The live sky, the posters, the plates, the labels and the picker tile all read it.

- `cloud.ts`: turns a project into a `Cloud`: genus, species, étage, base and summit in km, extent, and up to 24 masses (ellipsoids in km). Cumulus is a heap from a flat base, rows of heads narrowing as they rise, with smaller heads boiling on the crowns; each heap takes its own habit from the slug (how far the tower leans, where the main updraught stands, how unevenly the heads sit), so two plates of one species never match. Cumulonimbus is a broad column of heads, three abreast, up to the tropopause, where its shoulders flare into the anvil: a flat-topped lens pressed against the tropopause, thick over the tower and thinning downwind, overhanging the clear air on both sides, with a dome overshooting it over the updraught and fibres (`fibrous` masses, four for capillatus, two otherwise) streaming and drooping off its downwind edge. Altocumulus is a field of cells or stacked lenses, stratocumulus a broken layer with turrets for castellanus, cirrus long streaks with hooks, stratus a veil. `noteOf` writes the observer's note that explains a plate from its project.
- `frame.ts`: fits a cloud into a frame (wide 2:1, tall 4:5, plate 1:1; always 1000 units tall) with margins per shape and a height per étage. A low, wide cloud is lowered toward the foot of the frame so the ground stays a strip. `placeLabels` sets the lettered parts (a summit, b base, c the cloud's feature). It tries sixteen directions around each anchor at growing gaps. A letter must stay in the frame, clear of the altitude scale, of other letters and of every anchor, and sit nearer its own anchor than any other by a clear margin. Tests cover every sample plate in every frame and crowded, collinear and ringed anchors. `axisFor` rules the altitude scale true to the fit (ticks, the cloud's base and summit, the ground when in frame). `riseOf` gives a letter's anchor its height through the cloud, 0 at the base and 1 at the summit, the share of the wind's lean it takes.
- `light.ts`: the light at a local hour, by day or at night: its side, elevation and the glow's place in the sky. Before the visitor's clock is known (the server's poster) the hour is 10:30.
- `volume.ts`: bakes a cloud into a 64 x 40 x 24 two-channel volume (density, and the light reaching each cell through the cloud with a multiple-scattering approximation), and a 32-cube tiling Worley and value noise for the billows. Both run on the CPU, once per cloud, into preallocated arrays.
- `board.ts`, `hover.ts`, `gust.ts`, `observer.ts`: the scene store's board (malformed reads as an empty sky), the page's hover, the "Let the wind blow" request, and the visitor's clock as an external store.
- `carry.ts`: how far the wind is carrying the live cloud (drift, shear and lift, in stage widths), written by the world each frame it draws and read by the stage's `CarriedParts`. Its listeners are a plain array walked by index, so a frame allocates nothing.

Odd data is covered: no projects, one project, unknown statuses, implausible or missing years, unicode, and empty and duplicate slugs.

## Tokens (`flavors/nephele/styles.css`)

- **Day** (light): a printed plate in daylight. Page `#f1efe8`, ink `#1b2026`, plates on paper `#faf9f5` inside a platemark, a sky from a clear zenith `#86a9ca` to a paler horizon.
- **Night** (dark): the same sky by moonlight. Page `#0d1014`, ink `#e7e4dc`, a sky from `#060b15` to a dim horizon.
- One accent, vermilion: `#ad4126` by day, `#f0946f` at night. It marks the current nav item, the bracket of the cloud's heights on the scale, the current plate, and focus. Nothing else is coloured.
- Contrast. Vermilion on the bare zenith by day is 2.4:1, so nothing in the accent is set straight on the sky: a plate's number and genus sit on a slip of paper (90%) in the corners of its printed sky, the bracket is drawn over a paper casing (85%), and the 404's stamp has a paper ground (86%). Measured over the zenith, the horizon and the glow, in both themes: the vermilion on a slip 5.2:1 by day and 8.1:1 at night at the least, the bracket 5.0:1 and 7.8:1, the axis figures 5.4:1 and 5.4:1, the letters on their rings 13:1 and 9.3:1; the vermilion on the page 5.1:1 and 8.3:1.
- The drawn clouds have their own tokens (`--color-cloud-lit`, `-litlow`, `-high`, `-shade-draw`, `-deep-draw`), and so does the live sky (`--color-sun`, `--color-cloud-sky`, `-shade`, `-deep`). All are `light-dark()` pairs pinned by `data-theme`; print resolves to the light values.

## Type

- **EB Garamond** 400, roman and italic, for names, titles, reading and the Latin of the classifications.
- **IBM Plex Sans Condensed** 400 for the interface, labels, plate numbers and the scale.
- Three preloads, within the limit.

## Layout and chrome

- **Header.** The name and "Nephele" in small capitals, Resume, Ctrl K, "Night" or "Day", and Customize. Below 64rem the four primary pages take their own row; from 64rem they move to the ladder.
- **The altitude ladder** (`Ladder` in `components/site/nav-links.tsx`): a landmark nav ("Pages") fixed to the right edge from 64rem, a rail with the étage boundaries ruled at 2 and 7 km and every page as a rung at its height (`km` in `content.ts`: Home 0, Projects 1, Experience 2.5, About 4, Now 5.5, Ask 7, Lab 9.5, Resume 11.5). The page you stand at carries the accent bar and a small cloud, and `aria-current="page"`. It sits outside the view transition.
- **The sky** (`Sky`): a stage at 2:1 (wide) or 4:5 (tall) holding the poster (the same clouds drawn in SVG), the altitude scale, the lettered overlay (positioned by CSS custom properties from the model, so nothing shifts when the scene arrives) and the live scene's slot. While the wind carries the live cloud, the letters and their leaders ride with it: `CarriedParts` writes the carry onto the stage (`--nf-drift`, `--nf-shear`, `--nf-lift`) in steps of 0.0004 stage widths from a table of strings made once, only when a value moves a step, and each letter and leader translates by its anchor's `--h` (and its square), the shader's own terms. At rest the carry is 0 and they sit on the model's places. The wind hint shows only while the scene is live and motion is on.
- **Plates** (`Plates`, home only): a square of paper with a platemark and the cloud drawn in washes, then the name, the line, the classification, base, top and extent, and the status and year.
- **Binders** (`components/site/showcase-binders.tsx`): every page is whole as server HTML. The behaviours (the climb, the tissue, the leaves, the register, the barograph, the field notes' key) are small imperative modules imported after idle by `DeferredLayers`, bound to their markup on each navigation and cleaned up on the next; the bound element gets `data-bound`. So first-load JS is what it was before the rebuild.
- **Footer.** Email and Copy email, the other pages and socials, then the colophon.

## Pages

- **Home:** the title block, Figure 1 (the sky on the first featured plate), the register of plates (three columns from md), then the observer (experience).
- **Projects, the ascent** (`components/ascent`, `lib/ascent.ts`): a climb up a column of air. The projects (`ProjectList`, server rendered) are ordered by the middle of their cloud's height, so the stratus near the ground come first and the cirrus last, with air between them in proportion to the climb and the étage boundary named where a band crosses it. A sticky window (full height beside the list from 64rem, the top 46svh on a phone) holds the altimeter's tape, the étage lines, the ground, a ring at each plate's height and the tall sky. As the reader scrolls, `bindAscent` measures the bands against a reading line, writes the altitude (`--alt-km`, the reading, the étage), marks the band in hand (`data-current`, its ring and its cloud's marks) and tells the cloud world where the climb is (`lib/atlas/climb.ts`). The page's facts: plates, genera, the climb's range, the years. On paper the column is left off and the bands print as a list.
- **Project, the atlas spread** (`components/spread`): the plate on the left (the verso), under a tissue guard with the key to its parts printed on it, and the text on the right (the recto) on leaves that turn. The tissue is ten CSS 3D strips, laid flat side by side and each turned on its own hinge: `lib/tissue.ts` chains the hinges (`tissuePoses`), so a fold travels from the free edge to the spine and the sheet rolls up against the spine rather than standing out of the plate. The key printed on a strip fades as the strip turns past edge-on, and the paper itself by the time it lies against the spine, so a lifted tissue leaves the plate clear (no line across the text page, nothing above the book). The perspective sits on the tissue's own box, so a strip never leaves its plate and the spread clips anything that would. The pointer is read by a flat overlay over the plate (`data-tissue-hit`), never by the turning strips, so the hit area does not change with the pose: lift by hand, lay back with the button, and it answers the pointer again. "Lift the tissue" (`aria-pressed`) lifts or lays it, eased over 760 ms or at once with motion off; on a pointer the tissue can be drawn back by hand, and a finger moving mostly up or down is left to scroll. The leaves are a native horizontal scroller with scroll snap: the observation first, then the story's sections from `loadProjectShowcase` and "Made with", bound onto leaves in order by `lib/leaves.ts` (as many parts to a leaf as fill it, costed in characters, so no leaf is a heading on blank paper), "Turn back" and "Turn the leaf" and a "Leaf n of m" count; with scroll-driven animations and motion on, the leaf turns in as it arrives. One page at a time on a phone. Then the neighbouring plates.
- **About, the station log:** the observer's particulars, the remarks (the bio, ruled), the register (a table, one row per group of skills, its cover in oktas drawn as the station model draws cloud, each entry a toggle that shows in a live region the plates whose stack names it, by `lib/station.ts`), the training and the correspondence.
- **Experience, the barograph** (`components/barograph`, `lib/barograph.ts`): the record wound on a drum of 24 paper facets in CSS 3D, the pen tracing how many roles were held at once each month. A native range ("Wind the drum to a month", with `aria-valuetext`) or drawing the paper sideways turns the drum, and the panel beside it lists the roles held that month. Then the record in full, newest first.
- **Now, field notes:** the present weather (what is in hand, stamped with its date), then the diary by year, each entry marked with its sign (`NoteSymbol`); the key's toggles keep one kind or several, and a year with nothing left folds away. All entries stay in the HTML.
- **Lab, the instrument room:** each study in its glass case with its card (what it measures, when it was made, its state). **A study** stands on the bench in a bezel beside its card.
- **Ask:** correspondence: the letter form on paper, how letters are kept, and the letters received. **Owner** and **Resume** have their own heads; the resume prints black on white on one A4 sheet (`.nf-cv`), its body at about 9 pt, headings 10 pt and the dates and notes 8 pt, the skills and the education side by side so the sheet is full; a project prints in two pages, the plate small beside its key. The owner passphrase input has no `name` and is read through a ref.
- **404:** "A clear sky": the ascent's window empty at 404 m, stamped "Sky clear, 0 oktas", and every page at its height.

## Motion and interaction

- **Forming (the signature).** The first cloud the scene shows takes over from the poster fully formed, so there is no clear sky between the two; after that, a cloud condenses out of clear air over about 2.6 s (later changes 1.5 s, the previous cloud clearing in 0.8 s), its billows rising as it forms. Then the world calls `settle(false)` and the clock is idle. When `SceneMonitor` steps the scene down a tier (a device that cannot keep up), whatever is condensing or clearing finishes on the next frame, so the page is freed instead of crawling. A brief stall (a tab switch, a GC pause, a bake) is not a verdict: scene time is capped per frame by the shared clock and the world never reads the wall clock.
- **Wind.** On a fine pointer, moving across the sky is a breeze along the movement: the cloud is carried, its upper parts lean further (shear), the billows are advected, and springs bring it back to rest; the wind dies away (about 2.4 per second) and the scene sleeps. On touch only a sideways drag blows (`touch-action: pan-y`, so a vertical swipe scrolls, and a tap does nothing). "Let the wind blow" sends a gust from the keyboard.
- **The climb.** On the ascent every cloud is drawn at the altimeter's scale (`ASCENT_KM`, 7.5% of the window's height to a kilometre, the same as the tape): its base and top sit at their heights on the tape, so a low cloud never falls below the ground line. Each cloud's marks carry its level (`--lvl`) and the column carries the reading (`--alt-km`); the poster, the leaders and the letters sink by their difference in CSS alone, and the cloud world sinks the live cloud by the same amount (`uSink`, from the climb store's `alt`). With motion off the window steps from cloud to cloud, each at its reading.
- **The eye and the stir (live only).** On a fine pointer the view turns a little toward where the pointer hovers over the sky: the rays through the volume lean, so the near billows slide over the far ones and the cloud shows its depth, and a spring brings the view back when the pointer leaves (`pointerleave` wakes the clock for that). Moving through the cloud stirs it: an eddy turns the billows around the pointer and dies away in about a second. The climb also turns the view a little and changes the light: the sun whitens and the sky above deepens as the reader climbs (by night only the brightness). The poster has none of this. Every one of these is a spring that settles; then the clock sleeps (0 frames, 0 draws, measured).
- **Selection.** Hovering or focusing a plate (`data-scene-item="cloud:<n>"`) marks its cloud on the poster and its line under the stage, and the scene forms that cloud. The marks follow the page (`CloudHover`, `data-hover`), not the scene, so they hold with motion off, without WebGL and while the scene sleeps. The scene follows the page's hover through `hover.ts`, never the shared store's `hovered`. On the ascent the band in hand is marked the same way.
- **Motion off or reduced, or no WebGL:** the scene never mounts. The poster is the same sky drawn in SVG from the same model, with the sky's glow placed by the visitor's hour.

## 3D

R3F runs in the shared session root in slot mode (`createSessionScene`), mounted lazily into the stage's slot.

- The world (`components/scene/cloud-world.ts`) is plain three.js: two screen-space quads (front and back, for the crossfade), each placed by the vertex shader over its cloud's fit rect, so the live cloud lands exactly where the poster drew it.
- The fragment shader marches front to back through the baked volume: 36 steps at tier 2, 24 at tier 1, from a start jittered by interleaved gradient noise. The two layers are marched into their own buffer (an sRGB render target, no depth) at 1 pixel per CSS pixel at tier 2 and 0.6 at tier 1, then laid over the canvas by a composite quad covering only the shown clouds' rects, with four bilinear taps a little under a texel apart (a tent over the nine nearest rays), so the neighbouring jittered starts average into a smooth tone instead of reading as grain. No history, so nothing smears in the wind. The renderer's target, clear colour and auto-clear are restored after the march. Past the tower, an anvil's billows are stretched along the wind and squeezed up and down (`uFibre`, where its fibrous masses begin), so its edge streams in fibres. Density and the sun reaching each cell come from one texture read; billows and erosion from two reads of the tiling noise, carried by the wind. Lighting is the baked sun, falling off steeply into the cloud so the faces turned to it are brilliant and the folds grey, with a powder term (so sunlit edges read as heaps), an ambient from the sky above to the shadowed base, crevice darkening and a cool shadow at the base. The shader ends with `colorspace_fragment`. Colours come from CSS tokens and follow the theme; a low sun warms them.
- `frame()` writes uniforms in place, with no allocations per frame; the active item's string is made only when the cloud changes. Volumes are baked once per cloud and cached while attached.
- Measured in SwiftShader (the bench drives `frame()` and a render per sample; lower is cheaper), before and after the buffer, home and the cumulonimbus: at 1440, tier 2 295 and 197 ms down to 246 and 158, tier 1 83 and 66 down to 75 and 58; at 390 (3x), tier 2 73 and 86 down to 41 and 48, tier 1 17.7 and 19.9 down to 15.8 and 17.3.
- `attach` builds the quads and the noise and subscribes to the store, the page hover, the gusts and the theme. `detach` unsubscribes, puts the carry back to rest and frees every geometry, material, texture and the buffer. `components/scene/__tests__/cloud-world.test.ts` attaches, detaches and attaches again, counts the disposals, checks that the cloud condenses and the clock sleeps, that a tier step-down from the monitor (and not a few slow frames) forms it at once, that page hover is followed while the store's `hovered` is ignored, that a gust and the pointer's wind drift, shear and settle (and the carry the letters read follows them and rests at 0), and that the march draws into its buffer only while a cloud is shown and leaves the renderer as it found it. `components/atlas/__tests__/carried-parts.test.tsx` checks the steps, the writes and the clean-up.
- `SceneMonitor` steps down tiers. Context loss or tier 0 brings the poster back. A window resize wakes the clock for a few frames, so a canvas the browser cleared is drawn again while the scene sleeps.
- The cumulonimbus is a tower leaning into the wind with flared shoulders and an overshooting dome, under an anvil that spreads both ways and streams fibres downwind (`lib/atlas/cloud.ts`, 24 billows at most).

## Sound

The shared engine (`lib/sound/voices.ts` in this edition) provides `tap`, `pluck`, `lamp`, `draught`, `chime` and `hang`, described as a pencil on the register, a breath of wind and a vane.

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.nf.prefs`), `lib/scene/*` and `components/semantic/scene/*`, the shared command, ask, resume, lab and link-preview hooks, `ClickSound`, `TouchHaptics` and `use-copy-email`. It adds nothing to shared code. The showcase layer (`ProjectList`, `loadProjectShowcase`, the edition contract) was cherry-picked as the brief asks. The picker tile draws three plates from the sample projects.

## Budgets

Measured with `bun run budget` after a production build (first-load JS, gzip):

| Route                            | Measured | Ceiling |
| -------------------------------- | -------- | ------- |
| `/f/nephele`                     | 162.1 KB | 180 KB  |
| `/f/nephele/projects`            | 162.1 KB | 180 KB  |
| `/f/nephele/projects/[slug]`     | 167.3 KB | 180 KB  |
| `/f/nephele/about`               | 159.1 KB | 180 KB  |
| `/f/nephele/work`                | 159.1 KB | 180 KB  |
| `/f/nephele/owner`               | 166.4 KB | 180 KB  |
| `/f/nephele/ask`                 | 174.4 KB | 240 KB  |
| `/f/nephele/lab/signature-field` | 161.9 KB | 170 KB  |

Three font preloads (EB Garamond roman and italic, IBM Plex Sans Condensed), within the limit of three.

## Known limits

- In software WebGL (SwiftShader), the performance monitor drops the scene to the poster a few seconds in. The forming, the wind and the idle clock were verified with the monitor held.
- On the ascent a tall cloud is drawn small: the tape covers about 13 km, so a 1 km stratus is a thin line and only the cumulonimbus fills the window.
- The eye and the stir could only be checked in SwiftShader with the monitor holding the tier; how strong they look on a real GPU is not measured.
- Mid-lift, the tissue's strips show faint seams where neighbours meet at an angle.
- The volume bake runs on the main thread, about 45 ms for the largest cloud, once per cloud shown.
