# Maquette

Last updated: 2026-12-25 on `lane/orig-round7-o1` (round seven: the dolly frames the piece's quarter of the plinth; the server poster draws the pins, trees, figure and the project's cut as the live scene does; Now has its own view; Lab and Ask stand on a site cut to fit).

The Maquette edition (registry id `maquette`) presents the portfolio as a study model on a basswood plinth. A study model proves a plan can be built, and is honest about what is finished and what is still frame. That fits a body of work where some pieces are maintained, one is still going up and some are shelved. Every piece is cut to one rule, so its size and material are facts from the data, and the whole model is lit by the real sun over Mathura.

| Maquette convention | Carries                                                                                                                       |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Storeys             | One per year since the first commit (`pieces` in `lib/model.ts`), at least one                                                |
| Bays                | One per technology in the stack; a row up to five, then two rows                                                              |
| Material            | White card = maintained or active, basswood frame with the top storey open = in progress, grey card = archived                |
| Foam context blocks | On the home model, every project that is not featured: its real footprint, one storey high                                    |
| Plaques and pins    | Every piece carries a pin with its catalogue number and name; the pins ride the model in HTML, the poster draws its own       |
| The phasing plan    | Every role as a dated phase on one axis from the first start to now, one hairline per month; the current phase is basswood    |
| The phasing model   | `/work`: the career as one building, a storey per role (`towerBoard`), oldest at the foot, the current role in basswood       |
| The section cut     | `/projects/<slug>`: the piece alone on a turntable (`soloBoard`), cut by a vertical plane; the cut face shows years and tools |
| The shadow study    | The sun over Mathura (27.49° N) on 26 September 2026, 07:00 to 17:30 IST, from NOAA's solar geometry (`lib/sun.ts`)           |
| Revisions           | `/now`: each now item a lettered sheet of tracing paper laid over the last, the current one square on top                     |
| Comment cards       | `/ask`: each question on a card pinned to the board, numbered `Card 014`                                                      |
| Room numbers        | Page kickers print `Room 01` to `Room 07`; `g` then the number jumps there, `g h` goes home                                   |

## Tokens (`flavors/maquette/styles.css`)

- **Day** (light): the model room `#e3e4e1`, vitrines `#ecedea`, graphite ink `#202326`, card `#fafaf8`, grey card `#b3b6b3`, foam `#d6d7d3`, basswood `#d2b386`, and the cut edge `#76552a` for links and focus.
- **Night** (dark): the room goes to `#101113` under one spotlight. Ink `#e8e7e3`, the cut edge `#d8b98a`. The model keeps its materials; only the light changes.
- Each colour is one `light-dark()` pair. `data-theme` pins `color-scheme` (the shared `color-scheme.css`), so an explicit choice wins over the OS in both directions and every token flips together. Without the pre-paint script the OS decides.
- The scene reads its own tokens (`--color-scene-*`) through `tokenColor`: card, foam, grey, wood, plinth, the ground bounce, and the sun's warm low and white high colours.
- Scrollbars are a strip of the room with a card-edge thumb that turns basswood on hover.
- The room's light is a radial gradient on the body background (a north window by day, the lamp's pool at night), so it scrolls with the page and costs no fixed layer.

## Type

- **Jost** for display and engraved plaque caps (the `caps` utility), in the Futura line of model-shop lettering. Headings are 300; plaque names 400 and 500.
- **Albert Sans** for everything you read.
- **Chivo Mono** for readouts (the `num` utility): dates, dimensions, the clock. It is not preloaded, so the page keeps two font preloads.

## Layout and chrome

- **Header.** The name and "Model room, 1:100", the four rooms (the current one over a basswood rule, each with its floor number, `1F` to `4F`), the lift panel (a section through a four-floor building whose car stands at the current floor and rides there on a page change; empty off the plan), then Resume, ⌘K, the lamp and Customize. Below `lg` the nav drops to its own row and the lift panel hides.
- **No shared page header.** Each room sets its own head; none puts the model in a right-hand header column. The sheets off the main rooms (a lab test, an ask thread, older ask boards, owner) share the edition's `TitleBlock` (`components/site/title-block.tsx`): the title and lede on the left and, on the right, a drawing's title block, the ruled box that gives the sheet, the room, the scale and the sheet's facts. No page imports `PageHeader` or `SectionHead`.
- **Footer.** The address and Copy email, the other pages, RSS and socials, "Card, basswood and foam. Built in Mathura, 27.49° N.", then the imprint: scale, typefaces, visitors to the room and "Change edition".

## Pages

- **Home:** the name, line, bio and facts left; the site model right with a plaque per featured piece; under them the phasing plan and the shadow study. Below, the selected pieces in vitrines.
- **Projects (the site model):** every piece in its own material on a plinth that fills the stage, the vitrine sticky to its right and the schedule of pieces under the stage (the shared `ProjectList`, the page's one list of links, numbered by a CSS counter, with material and size per row). The vitrine is never empty: it opens on the newest piece still standing in white card (else the first featured), named on the model, with the whole site in view. Previous and Next piece (and the arrow keys on them), or focusing a row, choose a piece: the camera dollies in on the piece with the whole quarter of the plinth it stands in, the nearer corner and both its edges out to the middle, so it reads as a piece on the site rather than a crop and the plinth's edges leave the stage only half way along (`boundsOf(board, dolly)`, clamped to the plinth; the poster frames the same bounds) and swings toward it (`focusYaw`, at most 0.38 rad), the other pieces are set back as translucent foam, only the chosen piece keeps its pin, a basswood footing marks its plot, the card cut-out scale figure stands beside it and the vitrine sets out its facts with a "Cut it open" button. On a phone, where the vitrine is below the fold, the piece's name and its "Cut it open" button sit right under the stage. "Whole site" pulls back. The material filter (native radios) fades every other piece to foam in the scene and dims the other rows.
- **Project (the section cut):** a compact head (number, name, line, links, four facts), then the piece alone on a turntable, sticky beside the story on `lg`. A vertical section plane cuts it: storeys are its years, bays its tools, so the cut face is a diagram. The plane belongs to a native range input; the plan strip under the stage drags it (`useDragValue`), and each part of the story (`loadProjectShowcase`, `splitSections`, numbered "Cut 01 of 03") moves it a step deeper as it is read (`useSectionProgress`, `cutStop`). The live scene clips the piece with a capped, hatched poché and pins the years and the cut bay's tools to the face; the readout says the same in text; the poster, server-drawn at the opening cut (`openCut`, the first section's stop) for each breakpoint's frame (`CUT_FRAMES`), draws the same storeys, the cut face hatched with its years and the bay's callout, and the part cut away in dashed hidden line, so the swap to the live piece does not pop. On a phone, where the model scrolls away above the story, a strip stays at the top of the screen while the story is read (`CutStrip`): a small elevation of the piece, its kept part in card, the part cut away in dashes, the plane at A, and the bay it cuts with its tools. The section and the strip hydrate from their own chunk (`lazy-section-cut.tsx`): the server's drawing is on screen from the first paint, and the controls arrive after the page's first load. Then the bays, the elevation and plan (a basswood piece's plan shadow is its columns and slabs, not a solid block), the image, and the pieces either side. Print: the head, links with their URLs, the story, the bays and the drawing.
- **Work (the phasing model):** a compact head, then the tower sticky on the left with the sun dial under it (a half-round dial over a native range input: drag round it, or the keys, to move the shadow study), and on the right the phasing plan and the notes, newest first. As the notes are read the building comes down to the storey being read, as it stood then (`setBuilt`); back at the top it stands whole. Without WebGL the drawing does the same: the storeys above the one being read are drawn in dashed hidden line, with no faces, shadows or pins (`drawModel`'s `built`).
- **About (the model shop):** the wall label (bio on a card with a visible edge) beside the title, then the bench as a model: a review table of the sample boards (one block per skill group, in card, basswood, grey card and foam in turn, as tall as its skills), pointing at a board's card lifts its block, then the skills as sample boards of card, basswood and grey card leaning back on the bench in CSS 3D (they stand up on hover or focus), education in strata (most recent on top, each as thick as its years), and the studio door (contact).
- **Now:** the head beside the site as it stands this month, seen from nearly overhead as a plan (its own pose, unlike Home and Projects), the pieces still going up in basswood in their material and pinned by name, every other piece set back as translucent foam (`litOf`), then the current revisions as sheets of tracing paper fanned across the table, each lettered and all at full strength (stacked inside the page on a phone, never wider than it), then the log as a drawing register filed by year: each entry lettered (the oldest A), dated, described and classed.
- **Ask (the review table):** its own head, then the composer and how the cards work on the left with the board's cards set out on a review table of their own on the right, both in the first screen on `lg` (the table above the feed on a phone), then the feed: an answered card stands two storeys of white card, one still waiting is a one-storey basswood frame, each with a pin numbered as the feed numbers it (`tableBoard`). Pointing at or focusing a card in the feed lifts it on the model; clicking a card on the model brings its thread into view and focus, marked a moment. An empty board shows its one blank card; the feed then says so in a single line, so the table's blank card is the only empty state. A legend counts the answered and the waiting. Older boards (`/ask/page/<n>`) have the same table.
- **Lab (the test bench):** its own head, then the tests as blocks on a bench (foam while live, a basswood frame in progress, grey card once shelved), each pinned with its name, beside the list; clicking a block on the model runs its test. Each experiment's poster is set on the front of a foam block in CSS 3D, its top and east side showing; pointing or focus picks it up and turns it.
- The tables (Ask, Lab and About) load lazily (`lazy-review-table.tsx`), server-rendered but out of the first load. The live scene ray-casts a click on a block; the drawing finds the block under the pointer (`data-mq-block`). The list stays the control; the click is a shortcut.
- **Resume:** no model: the title and a line in one row, then the sheet, which starts in the first screen.
- **404:** "Site cleared": the bare plinth, where a click sets a foam block down where it lands (ray-cast in the live scene, `unproject` through the same camera on the poster), five at most; "Set a block down" and "Clear the site" do the same from the keyboard, with a live count. The 404's model loads lazily (`lazy-drop-site.tsx`): a not-found boundary's client code ships with every page under it.

## Motion and interaction

- **The shadow study.** Moving a mouse across the hero sets the time of day (07:00 at the left edge, 17:30 at the right); the slider does the same from the keyboard or touch, with an `aria-valuetext` that reads the time and the sun's height and bearing. The sun eases across the model (a damped approach, about 300 ms) and every plan shadow in every vitrine follows at once (`lib/sun-store.ts`). At night the slider swings the one spotlight, held at 50°.
- **The poster follows the sun.** Without WebGL the poster redraws from the same slider (`lib/sun-store.ts`), so its shadows and face shading move with the study as the scene's do.
- **Lifting.** Pointing at or focusing a plaque, a vitrine or a schedule row lifts its piece 0.16 units off the site, and its pin turns basswood. The project page cuts its piece instead of lifting it.
- **Dropping.** A storey not yet built on `/work`, and a new foam block on the 404, hang above their place and ease down onto it; with motion off they appear in place.
- **Vitrines** rise 4px with a longer shadow on hover or focus (400 ms, `--ease-lift`).
- **Page changes** set the new sheet down on the table (View Transitions: the old lifts 6px and fades in 140 ms, the new rises 10px in 300 ms); the header and the model stay put.
- **Buttons** press to 0.97 on `:active`. UI transitions stay under 300 ms with custom ease-out curves.
- **⌘K** opens without motion from the keyboard (⌘K, `/`, or Enter on the trigger) and with a short fade and scale only from a pointer click on the trigger.
- **Motion off or reduced:** no travel. The sun jumps to the slider's time instead of easing, the pointer no longer sweeps the day (the slider still works), pieces lift at once, page changes crossfade in 140 ms, and dragging still turns the model (direct manipulation, snapped).

## 3D: the site model

One persistent R3F scene through the shared session root (`lib/scene/session.tsx`, slot mode), loader, store, clock and tiers. One model per page where a room has one: home, projects, a project, work, now, about, ask, lab and the 404. Resume has none.

- Procedural geometry only, on one shared unit box: the plinth, the site card, card slabs with a recessed reveal under each storey (so storeys can be counted), basswood frames (columns on the bay grid, a slab per storey, the top left open), foam context, six dowel trees and one scale figure, a grey card cut-out of a person (an extruded silhouette).
- The board (`data-scene-board`, `encodeBoard` in `lib/model.ts`) says what stands where on the 16 by 11 bay grid and which piece is lifted. `sitePlan` places featured pieces near the middle and the foam round the edge, one bay apart; `towerBoard` stacks the roles on `/work`; `soloBoard` stands one piece a bay clear on its own small site; `dropBoard` is the 404's foam; `tableBoard` sets out Ask's cards and Lab's tests in rows on a site cut to fit them (a bay round them, so one card or one test stands on a small plinth rather than alone on a big one). A board may carry its own site (`|WxD`) and a block its base storey; the plinth, card, trees and camera fit follow the site.
- The section plane: a basswood frame cut through shows the plane as a sheet of tracing tinted basswood with its slabs' end grain hatched on it (in the scene and in the poster), so an open frame has a cut face too. The renderer's local clipping is on (`clipping: true`); the project page's piece gets its own clone of its material with the plane and `clipShadows`, and hatched caps (a canvas texture drawn once, slightly emissive so the poché reads under any light, more so at night, when the lamp leaves the cut face in shade) follow the plane. The drawing's hatching is dark ink (`--color-scene-hatch`) on a warm poché in both themes, and the years on the cut face sit on a small backing. The plane's place lives in `lib/model-store.ts` with the material filter, the work page's built storeys and the 404's drops.
- Light: a hemisphere fill plus a directional sun with soft shadows (`PCFSoftShadowMap` at tier 2, PCF at tier 1; 2048 map at tier 2, 1024 at tier 1) on the site, the plinth and a shadow-only floor, with a contact pool under the plinth; neutral tone mapping. The lights ride the plinth, so the sun stays where it is over the site whichever way the model turns. At night one warm spotlight replaces the sun (its shadow map as large as the sun's, with a soft radius and a small normal bias, so its edges are not grainy), the hemisphere turns a cool night sky at 0.62, a weak cool rim light comes from across the room, and every material glows a tenth of its own colour, so no face goes pure black.
- Inspect controls (wired, `lib/scene/inspect.ts`): the site model is the object; pitch is limited to half a radian either way, zoom 0.8 to 1.8. The route pose still sets the eye. Drag turns it a full 360 degrees (on touch after a sideways move or with two fingers, so the page still scrolls), pinch or ctrl/cmd + scroll zooms, a plain wheel scrolls the page, a double click or tap resets, and the keyboard twin and one-time hint sit beside the host. Reduced motion snaps the drag and drops the coast; once settled the clock sleeps.
- Pins over the featured pieces, and the section's labels (`data-mq-cut`), are HTML moved by the scene when the view changes; there is no canvas text. Before any label climbs, crowded heads are spread sideways (`spreadPins`: nearest piece first, the first of 0, ±14, ±28 and ±36 px that keeps 28 px from every head placed, staying on the stage) and the stem slants back to its roof (`stemStyle`); a name that would still cover another pin's head shows its number alone. The label climb only ever moves a label up, so two labels that rounding leaves touching cannot loop.
- Idle: zero frames. The clock wakes only while the sun, a lift, the turn or the pointer is settling.
- Fallback: `ScenePoster` draws the same board through the scene's own camera (`lib/scene/axo.ts`), with the study's resting sun and its shadows, the same dowel trees and scale figure (`treesOf`, `figureAt`) and the same pins. On the server it draws one copy per breakpoint frame (`frames`), each shown at its widths, pins placed by fraction; once measured it draws one. It is the poster until WebGL is ready and the permanent scene on tier 0. The slot's aspect ratio is fixed per breakpoint, so CLS stays 0.
- The loader itself is lazy, so the scene store and mount hook are out of the initial chunks too.

## Sound

On by default and silent until the first click, synthesized by the shared engine (`lib/sound.ts`); the recipes and `voiceFor` are in `flavors/maquette/lib/sound/voices.ts`, passed to the shared `ClickSound`. A quiet model shop bench: short, dry and woody.

| Voice   | Sound                                               | Plays on                                  |
| ------- | --------------------------------------------------- | ----------------------------------------- |
| `card`  | A fingertip on mount card: a soft papery tick       | Links (pointer only)                      |
| `knife` | A scalpel scoring card along a steel rule           | Buttons                                   |
| `lamp`  | The desk lamp's push switch: a click and its catch  | Switches, radios, the lamp                |
| `slide` | A foam block slid across the site                   | Disclosures opening or closing            |
| `dowel` | Two basswood dowels knocked together                | Copy email                                |
| `pin`   | A map pin pushed through a card into the foam board | A question or reply sent (plays on touch) |

No stamp (Press owns it) and no pencil or graphite (Drawing Set owns it). Turning sound on in Customize plays the lamp, and that click is the gesture that unlocks audio. Keyboard link activation is silent; hover never sounds.

Touch taps buzz instead through the shared `TouchHaptics` in `site/deferred-layers.tsx` (on by default; a Haptics switch sits under Sound in Customize on coarse pointers).

## Budgets

Measured with `bun run build && bun run budget` (fallback content, no Sanity env) on `portfolio-3d` at `00d1511` plus this edition:

| Route                  | Initial JS (gz) | Ceiling |
| ---------------------- | --------------: | ------: |
| Home                   |        169.9 KB |  180 KB |
| Text pages             |        157.3 KB |  180 KB |
| `/lab`                 |        158.0 KB |  180 KB |
| `/projects`            |        171.9 KB |  180 KB |
| `/projects/<slug>`     |        165.3 KB |  180 KB |
| `/work`                |        172.2 KB |  180 KB |
| `/owner`               |        161.6 KB |  180 KB |
| `/ask`                 |        173.1 KB |  240 KB |
| `/lab/signature-field` |        158.7 KB |  170 KB |
| Fonts                  |      2 preloads |       3 |

- The project page's section, its strip and their drawing load from their own chunk (`lazy-section-cut.tsx`), which took the page from 178.8 KB to 165.3 KB. Ask's and Lab's review tables and the 404's site load the same way.
- The scene loader, the author's moderation queue and message menu, and the ⌘K dialog are all lazy, so none of them is in the initial chunks.
- Home and the catalogue carry the shadow study's small store (`lib/sun-store.ts`), which is why they sit a few KB above the text pages.
- Idle is zero frames, with motion on and reduced, before and after hovering a plaque and moving the sun (draw calls counted in headless Chromium). `e2e/contract-maquette.spec.ts` measures it on every room with a model (home, projects, a project, work, lab, ask, the 404): it counts WebGL draw calls from before the first script, waits for a second without one, then holds 3 s and expects none. Last run, all seven live: 536, 680, 136, 336, 72, 56 and 136 draws to settle, then 0.

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.mq.prefs`), `lib/scene/*` and `components/semantic/scene/*`, `lib/command/standard-actions.ts` with `use-command-dialog` and `use-command-menu`, `ClickSound` with `voiceFor` and `onToggle`, `TouchHaptics`, the ask hooks and loaders, `lib/data/project-page.ts`, `lib/resume/load.ts`, the lab shader and accent hook, `use-link-preview`, `use-visitor-count` and `use-copy-email`, and from the showcase layer `ProjectList`, `loadProjectShowcase` (`splitSections`), `useDragValue`, `useSectionProgress` and the view-transition types. It adds nothing to shared code. `e2e/contract-maquette.spec.ts` runs the shared edition contract plus the edition's own checks (the step keys and vitrine, the filter, the section plane, the sun dial, the lift panel, the resume's first screen and the 404's blocks).

## Print

The resume prints on one A4 or Letter page with no type under 8pt, light in either theme, and shows the site address only when it is a public host. `e2e/contract-print.spec.ts` checks it.

A project page prints legibly from either theme: filled buttons print outlined, since paper drops their fill.
