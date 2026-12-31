# Jacquard

Last updated: 2026-12-22.

The Jacquard edition (registry id `jacquard`) presents the portfolio as a sample book. Jacquard's punched cards were the first stored programs, and this work is woven the same way: technologies are the warp, set up once and reused, and each project is one pick across them. Every device on the page is built from the data. The mock is `docs/mocks/jacquard.html` with notes in `docs/mocks/jacquard.md`.

| Loom convention  | Carries                                                                                      |
| ---------------- | -------------------------------------------------------------------------------------------- |
| Warp ends        | Every technology in a recorded stack, in the order it first appears (`buildDraft`)           |
| Shafts           | The end's kind: language, interface, data and state, runtime and tooling, 3D (`kindFor`)     |
| Weft picks       | Every project with a stack, oldest first; projects without a stack are left out and counted  |
| Drawdown         | A filled square where a project uses a technology                                            |
| Card chain       | One card per pick, where the treadling would sit; every page is a card too (`Card 02 of 08`) |
| Swatch           | A project's own pick stepped one end per row, the way a twill steps (`twill`)                |
| Accession number | `HR 2023.2`: the year, then the project's place in that year's intake (`accessions`)         |
| Threads          | Roles over time; a role that `continuedInto` another is the same thread (`loomThreads`)      |
| Loom log         | One pick per changelog entry, in its category's yarn (`categoryYarn`)                        |

All of it is in `flavors/jacquard/lib/weave.ts` (pure, tested in `lib/__tests__/weave.test.ts`).

## Tokens (`flavors/jacquard/styles.css`)

- **Day loom** (light): loom-state greige ground `#d7d8d3`, panel `#e2e3de`, charcoal warp ink `#1e2125`, soft `#474c53`, faint `#565b62` (AA on the ground).
- **Night loom** (dark): the same cloth under indigo. Ground `#0e1427`, panel `#141b31`, ink `#dad8cf`; every dye lifts to read on the dark ground.
- **Dyes**, one per kind, each a `light-dark()` pair: woad `#2e4380` / `#8fa5ea` (language), madder `#9b2d3b` / `#e06a74` (interface, and the accent), weld `#94730f` / `#d8b44c` (data), walnut `#6b4a2e` / `#c0916a` (runtime), orchil `#5e3a78` / `#b48cd6` (3D).
- The swatches are cloth, lit the same in both themes: charcoal `#24272c` with the yarns spun brighter. `.swatch` redefines the five dye tokens inside itself, so the same `yarnClass` works on the page and on the cloth.
- `data-theme` pins `color-scheme`, so an explicit choice wins over the OS in both directions. Without the pre-paint script the OS decides.
- The ground carries a faint warp and weft (two repeating gradients on `body`).
- **Scrollbars** are a warp thread: a twisted yarn thumb in soft ink on the ground, dyed madder under the pointer. Browsers without the WebKit scrollbar pseudo-elements get the standard `scrollbar-color` instead (setting it in Chromium would switch the yarn off, so it sits behind `@supports not selector(::-webkit-scrollbar)`).

## Type

- **Tenor Sans** for the name, titles and museum-label caps (one weight).
- **Hanken Grotesk** 400 to 600 for reading.
- **Chivo Mono** for draft numbers, accession numbers, labels and the selvedge (the `label` utility).
- All three are preloaded.

## Layout and chrome

Each showcase page has its own form, after the plan in the showcase brief ("Jacquard: the draft"): the index is a drawdown matrix, a project is cloth woven by scroll, about is a threading draft and tie-up, and the nav is a chain of punched cards.

- **Header.** The twill mark and the name in label caps, then Resume, the ⌘K chip, the loom switch ("Night loom" / "Day loom") and Customize. The page links are not here: they are the card chain.
- **Card chain** (`components/site/card-chain.tsx`, the Primary nav). One punched card per page, laced together, each punched with its number in binary (`holes` in `lib/cards.ts`) and its `g` key. From `lg` the chain hangs down a 6.75rem rail on the left edge: the current card sits raised against the reading cylinder, the rest stay flat and full size, readable at any distance, and the chain's turn is in the lacing: each card steps 2px further out and 3px further back per card from the current one (capped at four), never tipped away from the reader. Navigating advances the chain in 520ms. Every label fits its card ("Experience" included). At 600px tall every card still sits on the rail at 24px or more (e2e). Below `lg` it runs across under the header and scrolls sideways to the current card. With motion off it moves without transition.
- **Card head** (`components/site/card-head.tsx`, in place of a page header). The page's punched card across the top (on the index it is the whole warp, one hole per end in its kind's yarn; on a project, that project's pick), then `Card 02 of 08`, what the page is, the title, the facts in mono and a lede. No scene beside it: each page hangs its cloth where its own layout needs it.
- **Band head** (`components/site/band-head.tsx`). A selvedge tab with the band's number, the section title and its catalogue line. Home's sections and the project page's bands use the same tab.
- **Footer.** The address, the other cards, RSS and socials, then the maker's line: handle, "Woven in Mathura", the typefaces, visitors and "Change edition".
- **Print.** Always the day loom on white; the card chain, the pager and every scene figure are hidden.

## Pages

- **Home:** the title page. The name and an object label on the left; on the right the cloth stacked over the weaving draft. On a phone the cloth comes straight under the name and headline, so the first screen holds it, then the bio, the object label and the draft (one grid, placed by `lg` rows on a wide screen). Then Experience as threads, four selected swatches and what is on the loom, each a numbered band.
- **The draft** (`components/draft/`): server-rendered SVG. Threading rows at the top, the drawdown below, the card chain beside it, and a live caption. `WeaveFocus` is the page script: point at a pick or a thread and the drawdown re-weaves and the cloth re-dyes. Clicking a pick keeps it (`aria-pressed`), by project name, across client navigation and a reload (session storage, with a module copy when storage is blocked); Escape lets go. A warp-end slider over the threading (`role="slider"`, arrows, Home, End, PageUp, PageDown) is the keyboard's way to point at one end. Under a finger the draft answers too: a tap chooses the thread or pick under it, a sideways drag past 8px runs along the threads, an upright swipe scrolls the page and chooses nothing (the grid is `touch-pan-y`; the press ends on a window `pointerup` or `pointercancel`, or on a move with no buttons held). A finger has no hover, so what it chose stays in the readout until it chooses again or is set down off the draft. The slider's value follows the end in focus however it was chosen.
- **Projects** (`components/projects/matrix.tsx`): the head is compact from `lg` (a 4rem title, the lede in body type), so at 1440 the matrix and more than two rows show on the first screen. The drawdown is a real `<table>`, projects by technologies. Row headers are the pick, accession, name, tagline and status, linking to the project; each column header is a vertical technology name over its yarn and a button that brings the projects using it to the top (`aria-sort`). The Order group sorts by accession, fullest stack or name (`sortRows` in `lib/matrix.ts`; the server's table is the data, `matrix-controls.tsx` only reorders it). Resting on a row for 220ms, or focusing its link, re-weaves the cloth in the sticky aside from that row's pick alone. Pressing a filled cell names that one interlacement in the readout ("Lipi over Supabase", `crossingText`) and lights its end in the cloth. Totals per end sit in the footer. All 29 ends fit at 1440 (24px columns, a 12.5rem project column, an 18rem aside); narrower, the table scrolls inside a labelled, focusable region ("Drawdown, projects by technology") whose right edge fades while columns still lie beyond it (`hiddenEdges`, `data-edges`). Below `md` the table is replaced, for sighted readers, by one punched strip per project: every end in order, punched in its yarn where the project uses it, then "Built with ..." in words, with a "Built with" select that sorts the strips and the table together.
- **Project:** the cloth in a sticky aside is woven by scroll: it starts with a tenth of its picks and the fell reaches the hem as the reader reaches the end (`scrollWoven`), the shuttle crossing once per pick. Drag the cloth round to see the floats on its back. Sections (`loadProjectShowcase`) are numbered bands with a selvedge label; the band being read takes the madder label and fills the gauge (`band-progress.tsx`, `useSectionProgress`). Each band is at least `max(12rem, 110vh / bands)` tall from `lg`, so a short story still weaves over about a screen of reading. The selvedge tab sizes to its label (ink on ground, so it turns light by night). On a phone the cloth stays with the text: the aside becomes a sticky strip under the top of the screen, a small cloth beside the gauge, and the materials move below the bands. Then figures, "Fell · N bands woven" and the neighbouring cards in accession order; at either end of the chain a blank card says "The chain starts here" or "ends here".
- **Experience (/work):** a thread strip (every role on one month axis, carries drawn as the thread crossing) sticks under the header while the entries scroll; the role being read lights on the strip and in the cloth (`thread-reader.tsx`). Between entries, a line says when a thread carried on into the next role.
- **About:** the threading draft and tie-up (`lib/tie-up.ts`, `components/about/loom-draft-figure.tsx`). Skill groups are the shafts and their skills the ends; each role is a treadle tied to the groups its own text names, pressed in the order the roles were worked, and the drawdown is what those presses weave. Pointing at a role lifts its treadle, ties and pick; pointing at a skill lights its end down the draft (`draft-lift.tsx`). Then the curator's note, the object label, the object (a cloth woven from that drawdown), provenance, condition report and enquiries.
- **Now:** the fell (what is on the loom now, each with a shuttle in its yarn), then the loom log by year beside a sticky cloth; every entry carries a float strip in its category's float length.
- **Ask:** the sampler board. The composer is a blank sampler on the left with the cloth as one small tile; pinned questions hang in masonry columns, each a little off true on its pin, answered ones with a woad stitched border. Empty, it shows one blank pinned card ("Sample 001 · yours?").
- **Lab:** trial pieces on small looms (`components/lab/trial-loom.tsx`): a warp beam, the warp running into the piece, and the ends below by status (tied short when live, long and loose with the shuttle resting when in progress, knotted and faded when archived). With fewer than three trials each loom gets a wide bench with its notes beside it.
- **Resume:** the pattern card, one ink on a clean card in both themes, black on white in print; the cloth of its projects hangs below it on screen.
- **404:** a broken end: the cloth with one warp end snapped and hanging, the address as a blank card with no holes punched (no row in the drawdown), and every card in the chain.

## Motion and interaction

The frequency gate decides what moves: nothing idles, and what happens often is short.

- **The draft weaves in** on first paint, end by end and pick by pick: each cell rises into place 260ms after the one before it (delay `14ms` per end and `24ms` per pick), CSS only, so first paint is never blocked.
- **Hover and focus** answer in 200ms with the custom ease-out `cubic-bezier(0.23, 1, 0.32, 1)`. The shuttle crosses a pick in 280ms, only when the pointer chose it; keyboard focus re-weaves without the shuttle.
- **Buttons** dip to `scale(0.97)` on `:active`.
- **⌘K** opens without its entrance when the keyboard opened it (`useCommandMenu` `instant`).
- **Page changes** drop the next card in: 140ms out, 260ms in, 10px. The header and the cloth stay put.
- **The touch tip.** On a phone the thumb covers the draft, so while a finger taps a pick or runs along the threads, what it points at is written just under the grid (`[data-draft-tip]`, `aria-hidden`; the caption's live line says it for assistive tech). It clears 1.6s after the finger lifts, and at once on a scroll swipe.
- **Motion off or reduced:** gentler, not zero. Nothing translates or scales; the drawdown fades in once without the stagger, page changes are a 160ms crossfade, colour and opacity still change, and the cloth holds a still pose.

## 3D: the cloth

One canvas, lent to each page's scene slot through the shared loader (`components/semantic/scene/use-scene-mount`) and the shared clock, DOM contract, store and tiers in `lib/scene/`. Plain three.js on the shared clock, like Field Survey, so no R3F in the chunk.

- Loom-state cloth hanging from a rod. The fragment shader weaves it cell by cell from the page's weave (a small `DataTexture`), tiled per route, with a sewn madder label near the hem. The weave rides on the slot's `data-scene-board` (`encodeWeave` in `lib/scene/poses.ts`): the whole draft on most pages, the project's own twill on a project, the roles as bands on /work, the log on /now.
- The vertex shader drapes it: pleats deepen toward the hem, the pointer sends a ripple through it, and the normals come from the same function. Drag turns it a full 360 degrees on its rod (the inspect controls, below).
- Pointing at a pick, an end, a material or a role re-dyes the matching ends (`hotIds`): only a 36-byte row is uploaded.
- A route change re-weaves the cloth from the rod down in 900ms and turns it to the page's pose; a walnut shuttle crosses the fell on each pick (three throws on a re-weave). On a project the weaving follows scroll instead (the pose's `scrolled` flag), and the shuttle hides once the cloth is fully woven.
- **Relaxation** (`lib/scene/relax.ts`, tested): the cloth hangs from a rigid rod, so turning it (a route's pose, a drag) twists the hem behind the turn and lets it swing back, a damped torsion pendulum (about 1.1 swings a second, damping ratio 0.3); a cloth just off the loom drops and bounces on its weight. Integrated in fixed sub-steps, stable at the clock's longest frame, and exactly at rest once settled, so the clock sleeps (an e2e test counts zero draw calls after a drag settles). The twist and sag are two uniforms in the vertex shader's `drape()`; at rest they are 0, so the poster still matches. Reduced motion: none.
- **Heddle frame**: while a cloth is woven (a re-weave, or a project page read by scroll) two shafts of wire heddles in walnut frames ride just below the fell. Each pick lifts one shaft forward and drops the other to open the shed the shuttle crosses, then closes it. One instanced mesh per shaft, laid out once; a pick only moves the two shaft groups. Put away with the shuttle when the cloth is finished.
- Dyed weaves (`dyed`): twills, threads and the log show their yarn without a pointer, the draft shows charcoal until something is pointed at. One character per id, 64 slots (`MAX_IDS`); a weave with more ids keeps 63 and folds the rest into a shared "other" thread (`slots`, `folded`), which lights when any of them is pointed at, so nothing drops off the cloth.
- The back face shows the floats: a raised cell on the front is a sunk one behind.
- Bare warp below the fell has its own colour (`uLoose`): the charcoal warp by day, a pale `#c9ccd6` by night, so the unwoven part of a project's cloth reads on the indigo ground. The sewn label is only drawn once the fell has passed it, never on bare warp.
- Idle: zero frames. The frame loop reports when yaw, drape, ripple and the re-weave have settled, and the shared clock sleeps.
- Reduced motion or motion off: a static pose, no ripple or re-weave; dragging still turns it, without easing.
- Inspect controls (wired, `lib/scene/inspect.ts`): the cloth is the object; pitch is limited to 1 radian either way, zoom 0.8 to 1.8. Drag turns it a full 360 degrees (on touch after a sideways move or with two fingers, so the page still scrolls), pinch or ctrl/cmd + scroll zooms, a plain wheel scrolls the page, a double click or tap resets, and the keyboard twin sits beside the host. The one-time hint ("drag to turn · ctrl + scroll zooms") is never on the cloth: it is portalled into the slot's own line under the figure (`data-scene-hint`), one line, truncated rather than wrapped, and with a fine pointer shown only while the figure is hovered or focused. Reduced motion snaps the drag and drops the coast; once settled the clock sleeps.
- Fallback: `ScenePoster` draws the cloth in SVG from the same weave, in the live camera's projection (`lib/scene/projection.ts`: strips of affine-mapped triangles), so the poster's corners and rod land within half a unit of the canvas on every route (tested). It is the poster until WebGL is ready and the permanent scene on tier 0. The canvas, host and poster are `aria-hidden`; there is no canvas text (the label is stitched, not lettered). On the project page the poster opens on the loom as the live cloth does: woven to its first tenth (`scrollWoven(0, rows)`), bare warp below the fell, the shuttle on the fell and the heddle frame's bar below it; with motion off the live cloth is whole, and so is the poster (the two states switch on the `motion` variant). By night the poster takes the live cloth's light as a tint (`facingLight("dark")` in `lib/scene/light.ts`, an SVG colour matrix in linear light), so the hand-off to the canvas does not jump in colour.
- Meshes: cloth, rod, two finials, the shuttle and the two heddle shafts (instanced, shown only while weaving); the 404 adds the snapped end.

## Sound

On by default and silent until the first click, synthesized by the shared engine (`lib/sound.ts`) through `ClickSound` with this edition's `voiceFor` and `onToggle` (`flavors/jacquard/lib/sound/voices.ts`). The loom room: wood and cotton.

| Voice         | Where                              | Recipe                                                         |
| ------------- | ---------------------------------- | -------------------------------------------------------------- |
| Shuttle throw | Links                              | Bandpassed noise sweeping 3.2k to 1.1k Hz, then a wooden catch |
| Heddle lift   | Buttons                            | Triangle 420 to 540 Hz, 35ms, with a dry click                 |
| Beater thud   | Copy email, send a question        | Sine 118 to 64 Hz and lowpassed noise, felted                  |
| Card advance  | A disclosure opening               | Two highpassed clicks 34ms apart                               |
| Bobbin wind   | Switches (up for on, down for off) | Lowpassed sawtooth sweeping up or down, 120ms                  |
| Selvedge snip | A disclosure closing               | A bright noise tick and a short metallic blade                 |

Never on hover, never on keyboard link activation, and UI clicks stay silent on touch. Turning sound on in Customize previews the bobbin winding up, which is also the gesture that unlocks audio. No stamp (Press owns it) and no pencil or graphite (Drawing Set owns them).

Touch taps buzz instead through the shared `TouchHaptics` (on by default; a Haptics switch sits under Sound in Customize on coarse pointers).

## Budgets

- Text pages stay under the 180 KB gz cap (`/ask` 240 KB), checked by `bun run budget`; the draft script is the only client code the home page adds to its first chunks; the scene loader (with the inspect controls) loads lazily.
- Scene chunk: three.js and the world, loaded after load and idle, only above tier 0.
- Fonts: 3 preloads.

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.jq.prefs`), `lib/command/standard-actions.ts` and `components/semantic/command/use-command-dialog.ts`, `useCommandMenu` with `instant`, `lib/scene/{clock,dom,store,tier,colors}.ts` and `useSceneMount`, `ClickSound` with `voiceFor` and `onToggle`, the ask hooks and loaders, `loadProjectPage`, `loadResumeData`, `useLinkPreview`, `useVisitorCount`, `useCopyEmail`, `SmoothScroll`, `loadProjectShowcase`, `useSectionProgress` and the showcase `editionContract` (`e2e/contract-jacquard.spec.ts`, which also holds the phone checks: the draft under a finger, the cloth on the first screen). Nothing shared was changed for it. Edition e2e: `e2e/jacquard.spec.ts` (card chain, matrix sort, fit at 1440 and the scroller's fade, cell press, phone strips and select, warp slider and Escape, bands and tab fit, the chain's end stub, the phone cloth strip, footer name, tie-up, the hint line, the cloth at rest, print).

## Print

The resume prints on one A4 or Letter page with no type under 8pt, light in either theme, and shows the site address only when it is a public host. `e2e/contract-print.spec.ts` checks it.

A project page prints a still of its own cloth beside the card head, and the drawdown prints as each project's punched strip so the page is not shrunk to fit 29 columns.

## Late faces and phones

The "Jacquard ... Fit" stand-ins cover the three families (Chivo Mono against a
monospace) and the lab poster's word. On a phone the about draft is drawn wider
and scrolls, so its lettering stays at 10px.
