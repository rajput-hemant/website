# Herbarium

Last updated: 2026-12-22 on `design/flavor-herbarium-3d` (the showcase rework on the shared showcase layer, cherry-picked at `0759532`).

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
- `buffers.ts`: turns a specimen into flat typed arrays once (lines, blade triangles, stem tubes), each vertex carrying the time it appears and a tone (stem, leaf, vein, root, accent, plus a `SWAY` flag for parts that flutter).
- `plate.ts`: the same specimen projected with the scene's camera into a 2D SVG plate (`drawPlate`, `plateOfBoard`). This is the poster, the thumbnail, the print plate and the tier-0 fallback, so the flat and the live plant are the same plant.
- `sow.ts`: a tiny listener set the "Sow again" button uses to ask the scene to regrow.

Determinism and the parameter mapping are covered by `lib/specimen/__tests__/grow.test.ts` and `plate.test.ts`.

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
- **Cabinet index tabs (the nav).** `components/site/cabinet-tabs.tsx`, `<nav aria-label="Cabinet">`, one tab per page (Flora/Home, The key/Projects, Field record/Experience, Glasshouse/Lab, The collector/About, This season/Now, Letters/Ask, Vitae/Resume), the open page's tab in the folder's own paper with `aria-current="page"`. At 80rem wide and 46rem tall they run down the right edge as vertical folder tabs (fixed, the body keeps 3.5rem clear); below that they are a row of tabs along the top of the folder that scrolls sideways and opens centred on the current tab. Every page is also in ⌘K and on `g` keys.
- **Sheet.** `components/specimen/specimen-sheet.tsx` (home, and static on the key page with `scene={false}`) and the full-height `components/sheet/deep-sheet.tsx` (project pages).
- **Footer.** Correspondence (address and Copy email), RSS and socials, then the imprint and "Change edition".

## Pages

- **Home:** the specimen index (four sheets on the bench, toggle buttons, the live sheet grows the chosen plant), then the field record on a sheet and the collection as a drawer of small plates under numbered flora heads (`flora-head`), and this season's notes.
- **Projects: a dichotomous key.** `lib/key.ts` builds a real identification key from the projects' own data (phenology, year collected, stack size, technologies, live site, and the common name only as a last resort): at each couplet the character that halves the remaining specimens most evenly, couplets numbered depth first as an indented key prints them. Every lead is true of every specimen under it (tested in `lib/__tests__/key.test.ts`). `components/key/key-explorer.tsx` works it one couplet at a time: two lead buttons ("1a. In leaf ... Go to 2, 5 specimens"), the path so far as steps you can go back to, focus moved to the new couplet, and a live count. Each answer wilts the ruled-out specimens in the bed (`lib/bed.ts`, a tiny store plus `data-wilted` on the list items). With one left it is "Determined": its sheet is laid out with the stamp and the way to its full sheet. The bed is the shared `ProjectList` (every sheet a link, server-rendered, in the tab order) styled as plots: each plot's plate falls back into the soil in CSS 3D, dries and fades as it is excluded. Above it on wide screens, the bed in the round (`components/key/bed-stage.tsx`): the live scene grows every specimen in one row. Below, the whole key printed as a flora prints it (`printed-key.tsx`), indented with leader dots, each lead linking to its couplet or its sheet, readable without a click.
- **Project: the specimen sheet under a hand lens.** The sheet stands at full height (sticky on wide screens). Its mount is a `usePanZoom` viewport: drag moves the sheet, pinch or Ctrl/Cmd and the wheel zoom to leaf level (to 6x), + - 0 on the focused mount, and the lens buttons. The plate is SVG so it stays sharp; the live plant reads the same lens (`lib/specimen/lens.ts`) and frames its camera to the same region, and a pan pushes it so it lags and sways. Determination slips pinned round the plant are the sections (`loadProjectShowcase`): each pin links to its slip in the reading column (`:target` rings it); pins counter-scale so they stay readable at any zoom. The fragment packet glued to the sheet is a native `<details>` whose envelope flap folds back in 3D, holding the habitat (stack) and links. Facts, links, the slips, field photographs (the image and authored figures) and the neighbouring sheets in the cabinet follow.
- **Experience (/work): the field record strung on a stem.** The phenology chart on a sheet, then each station on one stem down the page: dates and terms in the margin, a node per station (a flower for the one still open), the stem growing and each leaf unfurling as it scrolls in (CSS scroll-driven animation, no script; flat with motion off).
- **About: the collector's field notebook.** Ruled leaves with a margin line in a native sideways scroller with snap points (two leaves a spread on wide screens): the field note (bio), the collecting kit (skills as a packing list with ticks), the schooling as dated entries, and "If found, please return to" (address, email, links). Leaves bend over in 3D as they turn (scroll-driven); "Turn back" and "Turn over" (`notebook-turn.tsx`) scroll it; a swipe or trackpad turns it too. It prints as plain leaves.
- **Now: sown this season.** Each item in a seed packet whose flap lifts on hover or focus; the log is the accessions ledger, a ruled ledger by year with year tabs.
- **Ask: letters to the herbarium.** The composer on a ruled letter sheet ("Dear <name>,"), a postal notice with a postmark of the count, and the box of filed letters. **/ask/page/N:** the box's end label ("Box 2 of 2, letters 007 to 001"), sticky beside its letters. **/ask/<slug>:** the envelope's face (sender, postmark, posted, replies filed with it) beside the letter on a ruled sheet. Messages name the owner by name, not handle.
- **Lab: cuttings under glass.** Each experiment in a cold frame whose glass lid lifts on hover or focus, with a pot label. **A cutting:** the stage in a glass propagation case, its pot label below.
- **Resume:** a pasted label ("Field notebook, fair copy") over the vitae.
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

Print hides the canvas and forces the poster plate visible, so each sheet prints as an ink botanical plate; the resume prints as a plain vitae. The skip link stays off paper and the ink button prints outlined.

## Picker tile

The `/flavors` tile (`flavors/picker/specimens.tsx`) draws a real specimen from the generator (`drawPlate` on a fixed seed, server-rendered), so the tile previews the edition's own plates.

## Budgets

Measured with `node node_modules/next/dist/bin/next build && bun run budget` (fallback content) on this branch:

| Route                  |   Initial JS (gz) | Ceiling |
| ---------------------- | ----------------: | ------: |
| Text pages             | 158.8 to 163.1 KB |  180 KB |
| Home                   |          169.5 KB |  180 KB |
| `/projects`            |          171.2 KB |  180 KB |
| `/projects/<slug>`     |          175.8 KB |  180 KB |
| `/ask`                 |          173.9 KB |  240 KB |
| `/lab/signature-field` |          161.5 KB |  170 KB |
| Fonts                  |        3 preloads |       3 |

The scene loader and the ⌘K dialog are lazy; the bed and the lens live in the lazy scene chunk.

## Measured

Idle (a 3 s window after 8 s, and again after scrolling the whole page through and stopping, 1440 and 390): zero WebGL draw calls on every route. On pages with a live scene the shared clock's GSAP ticker keeps ticking (about 60 rAF callbacks a second) without drawing; that is the shared clock's design. Layout shift over a visit: 0.0014 at most (most routes 0); the sheet page's foot is top-aligned and the authority sits on its own line, so the serif's arrival does not move the label (0.0002 at most on a cold load). With WebGL disabled the posters stand in, nothing draws, and layout shift stays at 0.0006 or under.

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.hb.prefs`), `lib/scene/*` and `components/semantic/scene/*`, `lib/command/*` with `use-command-trigger` and `use-trigger-toggle`, the shared shortcut hint (`ShortcutLabel`), `getSiteIdentity`, `ClickSound` with `voiceFor` and `onToggle`, the ask hooks and loaders, `lib/data/project-page.ts`, `lib/resume/load.ts`, the lab shader and accent hook. Plus the showcase layer: `ProjectList`, `usePanZoom`, `loadProjectShowcase` and `e2e/support/edition-contract.ts` (`e2e/contract-herbarium.spec.ts`). It adds nothing to shared code.
