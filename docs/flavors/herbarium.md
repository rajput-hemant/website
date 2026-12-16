# Herbarium

Last updated: 2026-12-16 on `design/flavor-herbarium-3d` from `8a75859` (reviewed and refined the same day).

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

- **Header.** The name and "Herb. HR"; the four pages numbered 01 to 04, the current one underlined in violet; then Resume, the Search trigger (`use-command-trigger`), Daylight/Lamplight and Customize (`use-trigger-toggle`, Base UI popover). Below `md` the nav takes its own row.
- **Sheet.** `components/specimen/specimen-sheet.tsx`: the mounting sheet with the herbarium heading, "Tab. II", the plant (poster SVG, then the live canvas), a scale bar of one season beside its label (a CSS bar sized in container units to the plate's fitted scale), the label card (binomial, authority, common name, collected, phenology), the accession stamp and the barcode. A sr-only paragraph describes the plant in words.
- **Page header.** A mono label, the title, a lede and key facts in a ruled table; an optional aside (the sheet on a project).
- **Footer.** Correspondence (address and Copy email), the other pages and socials, then the imprint and "Change edition".

## Pages

- **Home:** the specimen index. Identity and availability on the left with four sheets "on the bench" (toggle buttons, `aria-pressed`) and the live sheet on the right; selecting one grows its plant. Then the field record, every specimen as a thumbnail grid with the phenology legend, and this season's notes.
- **Projects:** the accessions register, a table of every sheet; hovering or focusing a row previews its plant on a sticky compact sheet.
- **Project:** the full sheet beside the header, collector's notes, the image as a field photograph, the habitat (stack) list and neighbouring sheets.
- **Experience (/work):** the field record enlarged, then each station.
- **About, Now, Ask, Lab, Resume, Owner:** the same label/title/ruled-facts header; Ask is correspondence ("letters"), the owner sign-in reads its passphrase through a ref (no `name` attribute).
- **404:** an empty sheet with a single seed, stamped "Not accessioned", every page listed.

## Motion and interaction

- **Growth (the signature).** Selecting a specimen retracts the current plant (0.42 s), then grows the new one from seed along a logistic curve over 2.3 to 3.4 s depending on age: roots first, then the hypocotyl, cotyledons, and each node in turn, leaves unfurling as their node arrives. "Sow again" regrows the same plant.
- **Stirring.** Moving the pointer over the sheet pushes an underdamped spring; the stem bends in proportion to height squared, and leaves and flowers flutter (the `SWAY` flag) while the stem tubes stay whole. The plant also turns a few degrees toward the pointer with a critically damped yaw. It settles within about a second, after which the clock sleeps.
- **Zero idle frames.** The scene asks the shared clock for frames only while growing, retracting or settling (`settle(garden.frame(...))`).
- **No scroll traps.** No wheel or touch handlers; the scene host is `touch-action: pan-y` and a swipe across the sheet only sways the plant for a moment as the page scrolls.
- **Reduced motion, 3D off, low power, no WebGL:** the loader is never mounted and the SVG plate stands alone. Page changes crossfade.

## 3D: the bell jar

One persistent R3F scene through the shared session (`lib/scene`), in viewport mode: a fixed canvas tracks the sheet's slot (`data-scene-slot`), and the scene board (`data-scene-board`) says which specimen to show.

- `components/scene/specimen-mesh.ts`: three materials sharing one set of uniforms (lines, translucent blades, stem tubes). Growth is a single `uGrow` uniform: each vertex compares its own birth time, so no geometry changes per frame. Bend and flutter are in the vertex shader. The fragment shaders end with `colorspace_fragment`, so the live plant matches its sRGB poster.
- `components/scene/garden.ts`: the specimen cache (LRU of 6, disposing geometry on eviction), growth and retract timing, the stir spring, yaw and camera framing (`setViewOffset` only when the frame changes). No allocations per frame.
- `components/scene/bind-garden.ts`: subscribes to the scene store, the theme and sow requests on mount and detaches on cleanup (tested under a StrictMode double mount).
- Context loss drops the session to tier 0 and the poster returns.
- The canvas is `aria-hidden`; everything it shows is in HTML.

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

Measured with `node node_modules/next/dist/bin/next build && bun run budget` (fallback content):

| Route                  | Initial JS (gz) | Ceiling |
| ---------------------- | --------------: | ------: |
| Home and text pages    |        169.4 KB |  180 KB |
| `/projects/<slug>`     |        173.8 KB |  180 KB |
| `/ask`                 |        173.8 KB |  240 KB |
| `/lab/signature-field` |        161.5 KB |  170 KB |
| Fonts                  |      3 preloads |       3 |

The scene loader and the ⌘K dialog are lazy.

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.hb.prefs`), `lib/scene/*` and `components/semantic/scene/*`, `lib/command/*` with `use-command-trigger` and `use-trigger-toggle`, the shared shortcut hint (`ShortcutLabel`), `getSiteIdentity`, `ClickSound` with `voiceFor` and `onToggle`, the ask hooks and loaders, `lib/data/project-page.ts`, `lib/resume/load.ts`, the lab shader and accent hook. It adds nothing to shared code.
