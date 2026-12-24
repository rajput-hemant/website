# Herbarium

Last updated: 2026-12-24 on `design/flavor-herbarium-3d` (the showcase rework on the shared showcase layer, cherry-picked at `0759532`, then the review fixes: print, the lens, the bed poster, the packet, phones and raking light, and the third round: the pressing seen whole on every screen, a smooth leaf edge and an uneven net under the lens, the plate's own lens detail, and tighter prints; the fourth: the label card in view on a phone, rounded leaf bases, a seedling's plate as detailed as a grown one's, the collector's mark under the lens, and a sprig on Now and Resume).

The Herbarium edition (registry id `herbarium`) presents the portfolio as a natural-history specimen archive. Every project is a pressed plant, mounted on its own sheet with a label, an accession number and a barcode. The plant is not drawn by hand: it is grown, deterministically, from the project's own data, so two projects never share a plant and the same project always grows the same one.

| Herbarium convention | Carries                                                                                                        |
| -------------------- | -------------------------------------------------------------------------------------------------------------- |
| Sheet (Tab. II)      | One per project, in catalogue order, numbered in Roman numerals                                                |
| Accession            | `HR 00002`, the catalogue position; the barcode encodes the same number                                        |
| Binomial             | Genus from the project's name, epithet from its habit ("oppositifolia", "rosulata", "nascens"), authority H.R. |
| Height               | Seasons since the project began (year inclusive, clamped 1 to 8); a seedling grows a shorter season            |
| Nodes                | One per technology in the stack (plus three, clamped 4 to 11); the Habitat list on a sheet names them          |
| Branching            | Whether the plant branches, by age                                                                             |
| Phenology            | In leaf = maintained, Seedling = in progress, In seed = archived, In flower = active; anything else is in leaf |
| Habit and leaf       | Chosen from the slug's seed: erect, opposite or rosette; lanceolate, ovate or elliptic                         |
| Field record         | Experience as phenology bars per station, the current one in flower (accent)                                   |
| Flora                | The profile's town: "Flora of Mathura"                                                                         |

Every label is a metaphor kept honest: the numbers on a sheet are counted from the data (`lib/herbarium.ts`, `lib/specimen/grow.ts`), never typed in.

## The generator (`flavors/herbarium/lib/specimen`)

- `random.ts`: a seeded PRNG (FNV-1a hash of the slug seeding a small 32-bit generator). No `Math.random` anywhere in growth.
- `grow.ts`: `growthParams(project, year)` maps real data to an age, node count, branching order, phenology, habit and leaf shape. CMS data is not checked at runtime, so a non-finite year counts as this season and an unknown status grows a plant in leaf, rather than an undecodable board and an empty sheet. `encodeGrowth`/`decodeGrowth` round-trip them as a compact `g1.` string. `growSpecimen(params)` grows a plant as a list of stem segments (each with a birth and death time on a 0..1 growth axis), leaf blades with outline and vein, roots, cotyledons and, by phenology, buds, flowers or seed heads. The plant is **pressed**, as a mounted specimen is: `press()` folds each leaf's and branch's depth into the sheet's plane and every blade lies face up, so no leaf is seen edge on; rosettes fan out across the sheet and flowers are mounted face up as a flat star. It keeps a little depth, so the plant still turns in the jar.
- `buffers.ts`: turns a specimen into flat typed arrays once (lines, blade triangles, stem tubes), each vertex carrying the time it appears and a tone (stem, leaf, vein, root, accent, plus a `SWAY` flag for parts that flutter). Blade vertices also carry where on the blade they are (`leaf`: along the midrib, across it, and the blade's count of side veins), for the raking light.
- `plate.ts`: the same specimen projected with the scene's camera into a 2D SVG plate (`drawPlate`, `plateOfBoard`, and `plateParts` for any projection). This is the poster, the thumbnail, the print plate and the tier-0 fallback, so the flat and the live plant are the same plant.
- `bed-layout.ts` and `bed-plate.ts`: the bed of every specimen in one row. `bedShape` measures the row once (heights, stem places, and how far the leaves reach either side); `bedFit` frames it for a slot (writing into a reused object, as the scene calls it every frame it draws). `drawBed` draws the bed's poster through the scene's own projection (each plant's turn and place, the bed's scale, the soil line and the view's pitch), so the poster is the live bed at rest, at true relative size on the same soil. When the key determines a plant it is lifted out of both beds and the row stays whole, its place left empty.
- `sow.ts`: a tiny listener set the "Sow again" button uses to ask the scene to regrow.

Determinism and the parameter mapping are covered by `lib/specimen/__tests__/grow.test.ts` and `plate.test.ts`.

## Raking light (`components/scene/relief.ts`)

How a conservator reads a pressed specimen: a lamp held low across the sheet, so every vein throws a shadow. The blades' fragment shader (the single specimen and the bed alike) raises the midrib, the side veins (running out and up from it, as the plate draws them) and the lamina between them from each blade's `leaf` coordinates, works out the slope in closed form (smooth however the blade is cut into triangles), and shades it against the lamp: the shade side darker and denser, the lit side paler. The slope is measured per blade width on screen, so the relief reads the same at any zoom of the hand lens, and at x3 and beyond the veins stand up from the leaf. The lamp rests low at the upper left; while the pointer is over the sheet it swings round to the pointer's side (critically damped, `Lamp`, no allocation per frame), so moving over the plant rakes the light across it. It settles with everything else, after which no frame is drawn. The SVG posters, print and the no-WebGL fallback keep the flat ink plate.

Past x3 the lens finds more (`DETAIL` in `components/scene/specimen-mesh.ts`, faded in by the `uZoom` uniform, the lens's scale, and skipped below it): tertiary veins crossing each field between the side veins, a net of areoles (warped by a slow wobble, finer toward the midrib and opening out toward the margin, its walls of uneven weight), and hairs fringing the margin (each its own length, one in five missing, curling toward the tip), all in the blade's own coordinates and a few pixels wide at any zoom. Each blade is cut in 24 steps along its midrib (`BLADE_STEPS`), spaced closer together at the base and the tip (`bladeU`, a cosine spacing shared by the mesh and the plate), so its margin is a curve and not a polygon at x6 (no step turns more than 20 degrees, tested) and the base runs round into the petiole with no straight cut. The stem opens from an ink line into a pressed stem, a green-brown body inside its ink outline with fibres down it. Stem pieces overlap at their joints (`OVERLAP` in `buffers.ts`), so no seam opens at x6. The SVG plate's outlines divide by the lens (`--lens`), so the poster and the fallback stay hairline at any zoom. The plate has its own lens detail: hairline tertiary veins (rungs across each field and the looping vein inside the margin, `fineVeins`, laid on at least five fields a side whatever the blade's own laterals, the extra laterals drawn as fine veins, so a seedling's round leaves hold a net too) and hairs along each margin (a few hundred to a plant: 16 a margin on a seedling's leaves, fewer on a plant with many), that come up between x2.4 and x4, and its stems drawn as one filled outline (`stemFill`), each piece tapered from its own radius to the next with rounded ends, so no step shows where two pieces meet. Blade outlines take 18 steps on the full plate. Thumbnails keep stroked stems and no fine veins.

## Tokens (`flavors/herbarium/styles.css`)

- **Daylight** (light): laid-paper ground `#ebe7dc`, mounting sheet a shade lighter, ink `#1f2620`, faint `#5a6156`.
- **Lamplight** (dark): cabinet green-black `#131711`, ink `#e7e3d5`, faint `#9d9b8e`.
- **One accent:** a herbarium violet, `#5b3f8f` by day and `#b9a6ec` by lamplight, for links, focus, the current station and the accession stamp. Leaf green (`#6c8757`/`#93ab7c`) and dried ochre (`#a08350`/`#c4a874`) belong to the plants only.
- Each colour is one `light-dark()` pair, flipped by `data-theme`. Text pairs are AA on both grounds.
- The scene reads its own tokens (`--color-scene-*`) through `tokenColor` and re-reads them when the theme changes.
- The body carries a faint laid-paper chain line pattern (a background gradient, no fixed layer).

## Type

- **Source Serif 4** (variable, roman preloaded) for everything you read and every title; its italic for binomials and the second word of a title ("Where the work _grew_"). The italic is not preloaded.
- **IBM Plex Mono** 400 and 500 for labels, accession numbers, tags and figures (the `label` utility), tracked small caps style.
- Three preloads in all.

## Layout and chrome

No page uses the old shared `PageHeader` or `SectionHead` (the files stay in `components/ui`, unused, as that folder is not edited). Each page sets its own title and furniture.

- **Header.** The name and "Herb. HR", then Search (`use-command-trigger`), Daylight/Lamplight and Customize. No page links: those are the tabs.
- **Cabinet index tabs (the nav).** `components/site/cabinet-tabs.tsx`, `<nav aria-label="Cabinet">`, one tab per page (Flora/Home, The key/Projects, Field record/Experience, Glasshouse/Lab, The collector/About, This season/Now, Letters/Ask, Vitae/Resume), the open page's tab in the folder's own paper with `aria-current="page"`. At 80rem wide and 48rem tall they run down the right edge as vertical folder tabs (fixed, the body keeps 3.5rem clear; their padding tightens with the window's height so all eight fit a 1280 by 800 laptop window); below that they are a row of tabs along the top of the folder that scrolls sideways and opens centred on the current tab. Every page is also in ⌘K and on `g` keys.
- **Sheet.** `components/specimen/specimen-sheet.tsx` (home, and static on the key page with `scene={false}`) and the full-height `components/sheet/deep-sheet.tsx` (project pages).
- **Footer.** Correspondence (address and Copy email), RSS and socials, then the imprint and "Change edition".

## Pages

- **Home:** the specimen index (four sheets on the bench, toggle buttons, the live sheet grows the chosen plant; stacked on a phone or a narrow window, a pick brings the sheet up into view so the plant is seen growing), then the field record on a sheet and the collection as a drawer of small plates under numbered flora heads (`flora-head`), and this season's notes.
- **Projects: a dichotomous key.** `lib/key.ts` builds a real identification key from the projects' own data (phenology, year collected, stack size, technologies, live site, and the common name only as a last resort): at each couplet the character that halves the remaining specimens most evenly, couplets numbered depth first as an indented key prints them. Every lead is true of every specimen under it (tested in `lib/__tests__/key.test.ts`). `components/key/key-explorer.tsx` works it one couplet at a time: two lead buttons ("1a. In leaf ... Go to 2, 5 specimens"), the path so far as steps you can go back to, focus moved to the new couplet, and a live count. Each answer wilts the ruled-out specimens in the bed (`lib/bed.ts`, a tiny store plus `data-wilted` on the list items). With one left it is "Determined": the plant is lifted out of the bed (a wilt below 0 in the bed's shader, `data-lifted` on the poster, both at once) and its sheet is laid out with the stamp and the way to its full sheet, its plate flown from where the plant stood in the bed to its place on the paper in one move (a FLIP on the compositor, matched by the stems; none with motion off). Its shadow on the paper closes as it comes down and is gone when it lies flat; the sheet's furniture and stamp come up as it lands, then the label card is written in, line by line. Before the flight the page scrolls so the pressing is seen whole (`bringIntoView`): the foot of the bed and the plate, and the label too (from lg the whole sheet; narrower, the label card under the plate, as far as the plate's top allows, so on a 390 by 844 phone the plate lands at y 240 and the card is written in at y 670 to 828); where they cannot all fit the sheet wins. Smoothly with motion on (bed and sheet are both in the page's flow, so the flight and the scroll run together and the plant is followed down to its sheet), at once without it. The count line then reads "<name> pressed", and the bed eases back to the whole row with the plant's place empty, in the live scene and its poster alike. From lg the key's column is held in view while the key is worked (`.key-hold`); once a plant is determined it lets go and scrolls with the page, so the sheet's label can always be reached. The bed is the shared `ProjectList` (every sheet a link, server-rendered, in the tab order) styled as plots: each plot's plate falls back into the soil in CSS 3D, dries and fades as it is excluded. Beside the key on wide screens, over the plots, and just above the couplet on a phone (so every answer is seen to wilt it), the bed in the round (`components/key/bed-stage.tsx`): the live scene draws every specimen in one row, set down grown over its poster with one settling sway, wilting as the key rules plants out. Its poster is the same row at true size on the same soil (`drawBed`), so the swap does not jump; with motion off, 3D off or no WebGL the poster follows the key too: the ruled-out plants dry and fade (and lean, with motion on) and the determined one is lifted out. Below, the whole key printed as a flora prints it (`printed-key.tsx`), indented with leader dots, each lead linking to its couplet or its sheet, readable without a click.
- **Project: the specimen sheet under a hand lens.** The sheet stands at full height (sticky on wide screens). Its mount is a `usePanZoom` viewport: drag moves the sheet, pinch or Ctrl/Cmd and the wheel zoom to leaf level (to 6x), + - 0 on the focused mount, and the lens buttons. The whole sheet has nowhere to pan, so the first drag at x1 brings the lens in round the point pressed as the pointer travels (to x1.6 over about 100px, pointer driven, no animation of its own) and the same drag goes on to move the magnified sheet; "Whole sheet" or 0 puts it back. The plate is SVG so it stays sharp; the live plant reads the same lens (`lib/specimen/lens.ts`) and frames its camera to the same region, and a pan pushes it so it lags and sways. Determination slips pinned round the plant are the sections (`loadProjectShowcase`): each pin links to its slip in the reading column (`:target` rings it); pins counter-scale so they stay readable at any zoom. The fragment packet glued to the sheet is a native `<details>` holding the habitat (stack) and links: its envelope's flap is a real fold of card (outside and inside faces a hair apart with two layers of cut edge between them, so it shows its thickness edge on) that swings up and back on its crease, and the slip is drawn out of the pocket below it, in the flow of the sheet's foot, so it covers nothing that can be pressed (the foot also makes room for the open flap under the lens's tools). Escape (focus back on the packet) or a press anywhere off it puts the slip back. The lens has one find: pencilled tiny on the largest leaf not lying under another, as a collector marks a specimen, "leg." with the collector's initials and the project's year, and the first technology in its stack (`.leaf-mark` in the pins layer, so it lies over the live plant and the plate alike and grows with the lens: a fleck at x1, legible from about x3). The first zoom from the + button or key at x1 lands on that leaf, not on the paper at the middle (tested). Facts, links, the slips, field photographs (the image and authored figures) and the neighbouring sheets in the cabinet follow.
- **Experience (/work): the field record strung on a stem.** The phenology chart on a sheet (its labels wrap, never cut), then each station on one stem down the page: dates and terms in the margin, a node per station (a flower for the one still open), the stem growing and each leaf unfurling as it scrolls in (CSS scroll-driven animation, no script; flat with motion off).
- **About: the collector's field notebook.** Ruled leaves with a margin line in a native sideways scroller with snap points (two leaves a spread on wide screens): the field note (bio), the collecting kit (skills as a packing list with ticks), the schooling as dated entries, and "If found, please return to" (address, email, links). Leaves bend over in 3D as they turn (scroll-driven); "Turn back" and "Turn over" (`notebook-turn.tsx`) scroll it; a swipe or trackpad turns it too. The turner rides the foot of the screen (sticky) while the book is in view, and a turn brings the book's top back into view. With one leaf in view (below 64rem) each leaf is as tall as its writing and the book takes the height of the leaf open (of the two in view while it turns), so a short leaf is not a long blank. On paper it takes two pages: the leaves set closer, the field note and the collecting kit across the page (the kit may run over a page between its bags, never through one), the schooling and the return address side by side as a spread.
- **Now: sown this season.** Beside the heading (from md), a sprig: the collection's newest sheet drawn small with a strap of linen across its stem, "Last pressed, Tab. N, binomial", the link to its sheet (`components/specimen/sprig.tsx`, server drawn). Each item in a seed packet whose flap lifts on hover or focus; the log is the accessions ledger, a ruled ledger by year with year tabs, its date gutter one fixed width for every year.
- **Ask: letters to the herbarium.** The composer on a ruled letter sheet ("Dear <name>,"), a postal notice with a postmark of the count, and the box of filed letters. **/ask/page/N:** the box's end label ("Box 2 of 2, letters 007 to 001"), sticky beside its letters. **/ask/<slug>:** the envelope's face (sender, postmark, posted, replies filed with it) beside the letter on a ruled sheet. Messages name the owner by name, not handle.
- **Lab: cuttings under glass.** Each experiment in a cold frame whose glass lid lifts on hover or focus, with a pot label. **A cutting:** the stage in a glass propagation case, its pot label below.
- **Resume:** a pasted label ("Field notebook, fair copy") over the vitae, the same sprig beside it from lg (screen only). The site's host is shown only when it is a public one (never localhost), on screen and on paper.
- **Owner:** the curator's door: a short note beside the sign-in on a sheet; the passphrase input has no `name`.
- **404:** the key's dead end ("404a. The page is filed in this cabinet ... below / b. never collected ... Not accessioned"), every page listed, and the empty sheet with its seed.

## Sound

Synthesized by the shared engine; `flavors/herbarium/lib/sound/voices.ts`. A cabinet room: paper, card, a clasp, one glass bell.

| Voice    | Sound                       | Plays on                       |
| -------- | --------------------------- | ------------------------------ |
| `rustle` | A sheet drawn from a folder | Links                          |
| `thock`  | A card set down             | Buttons                        |
| `clasp`  | A folder clasp              | Switches, radios, theme toggle |
| `leaf`   | A page turned               | Disclosures                    |
| `bell`   | A glass bell jar touched    | Copy email                     |
| `sealed` | An envelope sealed          | A letter sent (Ask)            |

## Print

Print hides the canvas and forces the poster plate visible, so each sheet prints as an ink botanical plate. The skip link stays off paper and the ink button prints outlined. Nothing prints under 8pt. Paper is light whatever the screen's theme: print pins the light color-scheme on the root, so printing from the dark theme with background graphics on gives white margins, not black. Link preview cards open for external links only, so an internal link never opens a card naming the local host.

- **Resume:** one balanced A4 page, body at 9.4pt (the root at 10pt), the mono meta at 8.1pt, the contact details in one row, side by side lists for highlights and projects.
- **Project:** two pages. The sheet is the whole first page (150mm wide, the mount capped at 140mm, the plate in place, the packet's habitat printed under its envelope, its links left to the reading column), then the reading column on page two, every slip and the neighbouring sheets kept whole, the neighbours set close as a footnote.
- **Key:** three pages. The page prints in flow (the screen's grid is set as blocks, since a grid row is not split by a page break and left half a page blank), the couplet's buttons stay off paper (the key in full stands for them), so the bed in the round and the first row of plots share page one. The bed's heading goes over with the first row of plots, never alone at a page foot. The plots print in flex rows, which break between rows and never through a plot, squarer than on screen, flat (no CSS 3D) and with borders rather than shadows or outlines, so a plant always prints over its own name. The key in full is kept whole on its own page.

## Picker tile

The `/flavors` tile (`flavors/picker/specimens.tsx`) draws a real specimen from the generator (`drawPlate` on a fixed seed, server-rendered), so the tile previews the edition's own plates.

## Budgets

Measured with `node node_modules/next/dist/bin/next build && bun run budget` (fallback content) on this branch:

| Route                  |   Initial JS (gz) | Ceiling |
| ---------------------- | ----------------: | ------: |
| Text pages             | 158.8 to 163.1 KB |  180 KB |
| Home                   |          169.6 KB |  180 KB |
| `/projects`            |          173.2 KB |  180 KB |
| `/projects/<slug>`     |          177.6 KB |  180 KB |
| `/ask`                 |          173.9 KB |  240 KB |
| `/lab/signature-field` |          161.5 KB |  170 KB |
| Fonts                  |        3 preloads |       3 |

The scene loader and the ⌘K dialog are lazy; the bed and the lens live in the lazy scene chunk.

## Measured

Idle (a 5 s window after 9 s at rest): zero rAF callbacks and zero WebGL draw calls on every route with a scene, because the edition opts in to the shared clock's `sleepWhenIdle`. After a hover (the sway and the lamp), a key choice, the first drag of the lens or opening the packet, the scene draws while it settles and is back to 0 rAF and 0 draws within about 6 s (the last GSAP ticks end at its next sleep check). Layout shift over a visit: 0.0014 at most (most routes 0); the sheet page's foot is top-aligned and the authority sits on its own line, so the serif's arrival does not move the label (0.0002 at most on a cold load). With WebGL disabled the posters stand in, nothing draws, and layout shift stays at 0.0006 or under.

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.hb.prefs`), `lib/scene/*` and `components/semantic/scene/*`, `lib/command/*` with `use-command-trigger` and `use-trigger-toggle`, the shared shortcut hint (`ShortcutLabel`), `getSiteIdentity`, `ClickSound` with `voiceFor` and `onToggle`, the ask hooks and loaders, `lib/data/project-page.ts`, `lib/resume/load.ts`, the lab shader and accent hook. Plus the showcase layer: `ProjectList`, `usePanZoom` (with the shared fix that a touch pan no longer eats the next tap: the click swallow is armed only by a mouse or pen drag and cleared on every fresh press; the release is heard on the window, and a move with no button held ends a lost one), `loadProjectShowcase` and `e2e/support/edition-contract.ts` (`e2e/contract-herbarium.spec.ts`).

Shared code it changed: one opt-in, additive change in `b6ef3f3`, `lib/scene/clock.ts` (a `sleep` option for `startClock`: the tick leaves the GSAP ticker while the scene is idle and every wake source puts it back) and `lib/scene/session.tsx` (the `sleepWhenIdle` session option that passes it on), with its tests in `lib/scene/__tests__/clock.test.ts`. Off by default, so every other edition behaves as before; Herbarium turns it on in `components/scene/scene-root.tsx`.
