# Maquette

Last updated: 2026-12-22 on `lane/fix-maquette` (showcase redesign on the shared layer, `0759532`).

The Maquette edition (registry id `maquette`) presents the portfolio as a study model on a basswood plinth. A study model proves a plan can be built, and is honest about what is finished and what is still frame. That fits a body of work where some pieces are maintained, one is still going up and some are shelved. Every piece is cut to one rule, so its size and material are facts from the data, and the whole model is lit by the real sun over Mathura.

| Maquette convention | Carries                                                                                                                    |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Storeys             | One per year since the first commit (`pieces` in `lib/model.ts`), at least one                                             |
| Bays                | One per technology in the stack; a row up to five, then two rows                                                           |
| Material            | White card = maintained or active, basswood frame with the top storey open = in progress, grey card = archived             |
| Foam context blocks | On the home model, every project that is not featured: its real footprint, one storey high                                 |
| Plaques and pins    | Every piece carries a pin with its catalogue number and name; the pins ride the model in HTML, the poster draws its own    |
| The phasing plan    | Every role as a dated phase on one axis from the first start to now, one hairline per month; the current phase is basswood |
| The phasing model   | `/work`: the career as one building, a storey per role (`towerBoard`), oldest at the foot, the current role in basswood     |
| The section cut     | `/projects/<slug>`: the piece alone on a turntable (`soloBoard`), cut by a vertical plane; the cut face shows years and tools |
| The shadow study    | The sun over Mathura (27.49° N) on 26 September 2026, 07:00 to 17:30 IST, from NOAA's solar geometry (`lib/sun.ts`)        |
| Revisions           | `/now`: each now item a lettered sheet of tracing paper laid over the last, the current one square on top                  |
| Comment cards       | `/ask`: each question on a card pinned to the board, numbered `Card 014`                                                   |
| Room numbers        | Page kickers print `Room 01` to `Room 07`; `g` then the number jumps there, `g h` goes home                                |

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
- **No shared page header.** Each room sets its own head; none puts the model in a right-hand header column. `PageHeader` remains only on the scene-less utility pages (a lab experiment, an ask thread, older ask boards, owner).
- **Footer.** The address and Copy email, the other pages, RSS and socials, "Card, basswood and foam. Built in Mathura, 27.49° N.", then the imprint: scale, typefaces, visitors to the room and "Change edition".

## Pages

- **Home:** the name, line, bio and facts left; the site model right with a plaque per featured piece; under them the phasing plan and the shadow study. Below, the selected pieces in vitrines.
- **Projects (the site model):** every piece in its own material on a plinth that fills the stage, a vitrine to its right and the schedule of pieces under it (the shared `ProjectList`, the page's one list of links, numbered by a CSS counter, with material and size per row). Previous and Next piece (and the arrow keys on them), or focusing a row, choose a piece: the camera dollies in (`boundsOf(board, dolly)`), the piece lifts, its pin shows its name, the scale figure stands beside it and the vitrine sets out its facts with a "Cut it open" button. "Whole site" pulls back. The material filter (native radios) fades every other piece to foam in the scene and dims the other rows.
- **Project (the section cut):** a compact head (number, name, line, links, four facts), then the piece alone on a turntable, sticky beside the story on `lg`. A vertical section plane cuts it: storeys are its years, bays its tools, so the cut face is a diagram. The plane belongs to a native range input; the plan strip under the stage drags it (`useDragValue`), and each part of the story (`loadProjectShowcase`, `splitSections`, numbered "Cut 01 of 03") moves it a step deeper as it is read (`useSectionProgress`, `cutStop`). The live scene clips the piece with a capped, hatched poché and pins the years and the cut bay's tools to the face; the readout says the same in text; the poster draws the cut face hatched and the part cut away in dashed hidden line. Then the bays, the elevation and plan, the image, and the pieces either side. Print: the head, links with their URLs, the story, the bays and the drawing.
- **Work (the phasing model):** a compact head, then the tower sticky on the left with the sun dial under it (a half-round dial over a native range input: drag round it, or the keys, to move the shadow study), and on the right the phasing plan and the notes, newest first. As the notes are read the building comes down to the storey being read, as it stood then (`setBuilt`); back at the top it stands whole.
- **About (the model shop):** the wall label (bio on a card with a visible edge) beside the title, the skills as sample boards of card, basswood and grey card leaning back on the bench in CSS 3D (they stand up on hover or focus), education in strata (most recent on top, each as thick as its years), and the studio door (contact). No WebGL.
- **Now:** revisions on tracing paper, then the log filed by year.
- **Ask:** its own head, the composer, then comment cards pinned to the board.
- **Lab:** its own head; each experiment's poster set in a foam block.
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

One persistent R3F scene through the shared session root (`lib/scene/session.tsx`, slot mode), loader, store, clock and tiers. One model per page where a room has one: home, projects, a project, work and the 404. About, Now, Ask, Lab and Resume have none.

- Procedural geometry only, on one shared unit box: the plinth, the site card, card slabs with a recessed reveal under each storey (so storeys can be counted), basswood frames (columns on the bay grid, a slab per storey, the top left open), foam context, six dowel trees and one scale figure.
- The board (`data-scene-board`, `encodeBoard` in `lib/model.ts`) says what stands where on the 16 by 11 bay grid and which piece is lifted. `sitePlan` places featured pieces near the middle and the foam round the edge, one bay apart; `towerBoard` stacks the roles on `/work`; `soloBoard` stands one piece a bay clear on its own small site; `dropBoard` is the 404's foam. A board may carry its own site (`|WxD`) and a block its base storey; the plinth, card, trees and camera fit follow the site.
- The section plane: the renderer's local clipping is on (`clipping: true`); the project page's piece gets its own clone of its material with the plane and `clipShadows`, and hatched caps (a canvas texture drawn once, slightly emissive so the poché reads under any light) follow the plane. The plane's place lives in `lib/model-store.ts` with the material filter, the work page's built storeys and the 404's drops.
- Light: a hemisphere fill plus a directional sun with soft PCF shadows (2048 map at tier 2, 1024 at tier 1) on the site, the plinth and a shadow-only floor, with a contact pool under the plinth; neutral tone mapping. The lights ride the plinth, so the sun stays where it is over the site whichever way the model turns. At night one spotlight replaces the sun.
- Inspect controls (wired, `lib/scene/inspect.ts`): the site model is the object; pitch is limited to half a radian either way, zoom 0.8 to 1.8. The route pose still sets the eye. Drag turns it a full 360 degrees (on touch after a sideways move or with two fingers, so the page still scrolls), pinch or ctrl/cmd + scroll zooms, a plain wheel scrolls the page, a double click or tap resets, and the keyboard twin and one-time hint sit beside the host. Reduced motion snaps the drag and drops the coast; once settled the clock sleeps.
- Pins over the featured pieces, and the section's labels (`data-mq-cut`), are HTML moved by the scene when the view changes; there is no canvas text. The label climb only ever moves a label up, so two labels that rounding leaves touching cannot loop.
- Idle: zero frames. The clock wakes only while the sun, a lift, the turn or the pointer is settling.
- Fallback: `ScenePoster` draws the same board in parallel projection from the camera's angle (`lib/scene/axo.ts`), with the study's resting sun and its shadows and the same pins. It is the poster until WebGL is ready and the permanent scene on tier 0. The slot's aspect ratio is fixed per breakpoint, so CLS stays 0.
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

Measured with `bun run build && bun run budget` (fallback content, no Sanity env) on `portfolio-3d` at `0f3c391` plus this edition:

| Route                  | Initial JS (gz) | Ceiling |
| ---------------------- | --------------: | ------: |
| Home                   |        169.2 KB |  180 KB |
| Text pages             |        157.2 KB |  180 KB |
| `/projects`            |        171.3 KB |  180 KB |
| `/projects/<slug>`     |        177.1 KB |  180 KB |
| `/work`                |        171.6 KB |  180 KB |
| `/owner`               |        171.4 KB |  180 KB |
| `/ask`                 |        172.5 KB |  240 KB |
| `/lab/signature-field` |        168.3 KB |  170 KB |
| Fonts                  |      2 preloads |       3 |

- The scene loader, the author's moderation queue and message menu, and the ⌘K dialog are all lazy, so none of them is in the initial chunks.
- Home and the catalogue carry the shadow study's small store (`lib/sun-store.ts`), which is why they sit a few KB above the text pages.
- Idle is zero frames, with motion on and reduced, before and after hovering a plaque and moving the sun (draw calls counted in headless Chromium).

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.mq.prefs`), `lib/scene/*` and `components/semantic/scene/*`, `lib/command/standard-actions.ts` with `use-command-dialog` and `use-command-menu`, `ClickSound` with `voiceFor` and `onToggle`, `TouchHaptics`, the ask hooks and loaders, `lib/data/project-page.ts`, `lib/resume/load.ts`, the lab shader and accent hook, `use-link-preview`, `use-visitor-count` and `use-copy-email`, and from the showcase layer `ProjectList`, `loadProjectShowcase` (`splitSections`), `useDragValue`, `useSectionProgress` and the view-transition types. It adds nothing to shared code. `e2e/contract-maquette.spec.ts` runs the shared edition contract plus the edition's own checks (the step keys and vitrine, the filter, the section plane, the sun dial, the lift panel, the resume's first screen and the 404's blocks).
