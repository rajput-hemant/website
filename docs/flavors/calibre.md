# Calibre

Last updated: 2026-12-31 on `lane/orig-round7-o1` (round seven: a band drag may start on a stone, a finger swipes a stone per stone's width, the crown is a fine-pointer control, the poster's wheels in brass).

The Calibre edition (registry id `calibre`) presents the portfolio as one watch movement, Calibre HR-26. "Pixel-perfect" and "fast" are the same promise a watchmaker makes with tolerances and rate, and a movement is a record where every part is accounted for. So every figure on the page is true: each one is counted from the data (`lib/movement.ts`), never typed in.

| Calibre convention | Carries                                                                                                  |
| ------------------ | -------------------------------------------------------------------------------------------------------- |
| Jewels             | One per project, in catalogue order (`jewels`), numbered from 1: "Jewel 03 of 9"                         |
| Jewels in view     | Featured projects, set as cards on the home page                                                         |
| Jewel map          | On every card, one chaton per project round a ring, this project's set in ruby                           |
| States             | In service = maintained, In assembly = in progress, Retired = archived, Running = active                 |
| Frequency          | 3 Hz, one hertz per stack (web, server, mobile), so 21,600 vph; the sheet counts the projects on each    |
| Complications      | One per skill group (`technicalSheet`)                                                                   |
| Power reserve      | Fully wound when the profile has an availability line, wound down (booked) when it has none              |
| Service record     | A subdial spanning whole years back from this month, one arc per role, newest outermost                  |
| Bezel prints       | "Calibre HR-26", the jewel count in words, "21,600 vph" and the town, between the hour marks             |
| Hour marks         | The nav, on a bezel framing the viewport: XII Projects, III Experience, VI Lab, IX About; `g` 1 to 7     |
| Lume pip           | The current page's hour mark glows (`.lume[data-on]`)                                                    |
| The register       | The projects index: every jewel set in a gem-set bezel, turned by the crown; the one at XII is selected  |
| Bridges            | A project's sections, one bridge each (three in the movement; past three, the rest share the last)       |
| The movement       | One jewel per project on the plate, two of them on the pallet fork, this page's lit (`data-scene-board`) |
| Jewel tags         | Each jewel's name, in HTML over the movement; only the lit one at rest, the others on hover or nearby    |

The mock printed "Fourteen jewels" and "14 projects". The fallback content has 9 projects, so a fixed 14 would have been false; every count, the spelled one on the bezel included (`spell`), now follows the data. The "11" the old handoff saw in the mock's script is the hairspring's coil count, not a project readout.

## Tokens (`flavors/calibre/styles.css`)

- **Dial** (light): salmon ground `#e9c2ae`, dial ink `#221c1a`, blued steel `#1c3491` for hands, links and focus. Ruby `#8e1a36` is kept for jewels only and rose gold `#b07a55` for chatons.
- **Caseback** (dark): rhodium night `#15171a`, ink `#ebe5df`, blued steel lifted to `#a9b9f2`, ruby `#f07c96`, rose gold `#d2a07f`. The same watch seen from the back.
- Each colour is one `light-dark()` pair. `data-theme` pins `color-scheme` (the shared `color-scheme.css`), so an explicit choice wins over the OS in both directions and every token flips together. Without the pre-paint script the OS decides. Every text pair is AA or better on both grounds (faint is 4.7:1 on the dial, 5.5:1 on the caseback).
- The scene reads its own tokens (`--color-scene-*`) through `tokenColor`: plate, bridges, gold train, blued screws, ruby, case, sky and floor.
- Scrollbars are a rhodium band with a faint thumb that turns blued steel on hover.
- A sunburst finish (a fine `repeating-conic-gradient`) sits on the body background behind the hero, so it scrolls with the page and costs no fixed layer.

## Type

- **Bodoni Moda**, the dial printer's Didone, for the name, titles, numerals and Roman hour marks. Its italic takes the second word of a title ("Selected _projects_", "Hemant _Rajput_").
- **Alegreya Sans** 400 and 500 for everything you read.
- **Alegreya Sans SC** 500 and 700 for the technical sheet's small caps (the `spec` utility, 14px): lining, tabular figures, tracked. No small caps legend is set below that; the jewel tags and the power reserve's figures are 12px.
- Three preloads: Bodoni upright (one variable file) and Alegreya Sans 400 and 500. The Bodoni italic and the small caps are not preloaded. No 600 or 700 of Alegreya Sans is loaded, so the edition never asks for one (it would be faked).

## Layout and chrome

- **The case frame (the nav).** The viewport is the watch: a fixed `.case-window` (a rounded window cut in a 100vmax ground shadow, inset 3.5rem at the top and 1.75rem at the sides) with a ring of minute ticks (`.case-ticks`). The four nav pages sit at their hour marks on the frame (`site/nav-links.tsx`): XII Projects top centre, III Experience on the right edge (set vertically), VI Lab bottom centre, IX About on the left edge. The current page's mark carries the lume pip. Below `md` the marks become a fixed bottom bar of four. The landmark is `<nav aria-label="Primary">`; pointing at a mark still asks the dial for its hour.
- **Header.** Inside the frame's top band: the name in small caps and "Cal. HR-26" in Bodoni italic, then Resume (with `aria-current` on `/resume`), ⌘K, the side of the watch ("Caseback" or "Dial", one grid cell so the swap does not shift) and Customize.
- **The case on a page.** Home, a project and Now wear the bezel (`components/dial/bezel.tsx`) round the movement. The projects index wears the register's gem-set bezel instead. The other pages have no case and no scene: each leads with its own figure (below).
- **One-screen instruments.** The register, the wound record and the Now case are sized against the viewport (`min(…, 100svh - chrome)`), so each instrument and its controls share the first screen at 1440x900 and 390x844. Experience and Now use a compact head (title and lede on one row) for the same reason.
- **Page heads.** Inner pages open with `site/page-head.tsx`: kicker (with the hour when the page has one), a large Bodoni title on the left, the lede and its figures on the right over one hairline. The generic `ui/page-header.tsx` and `ui/section-head.tsx` are no longer used by any page.
- **Footer.** The other pages, RSS and socials, then the imprint as unbreakable spans: calibre, where it was regulated, the typefaces, beats counted and "Change edition".

## Pages

- **Home:** a catalogue spread on one level row. The identity and the power reserve on the left, the movement in its case in the centre ("drag to turn it"), the technical sheet and the service record on the right. Below, "II · The jewels": the legend and the featured jewels as cards on a shared subgrid.
- **Projects: the register** (`components/register/register-case.tsx`). Every project is a stone in the bezel round the movement. Turning the crown at three o'clock (drag it up or down with a mouse or pen, scroll over it, or the arrow keys on its range slider; Turn back and Turn on buttons too; on a touch screen the crown takes no touch, since rolling it up or down is the page's scroll there, and the band and the buttons turn the register) turns the bezel one stone per click with a detent tick and a select haptic (`lib/detent.ts`, loaded on first turn). The stone at XII is the selected jewel; its card reads in the dial centre, and on a narrow case it sits between the two turn buttons (icon-only there, named for screen readers), so case, card and crown share one phone screen. The band itself is a second handle, the stones set in it: drag it round, from bare band or from a stone (a press on a stone that moves past the threshold turns the band; one that doesn't is the stone's click), or swipe it sideways with a finger, a stone per stone's width of swipe at the top of the ring (measured from the case), so the stone under the finger stays under it; the stones follow the hand between clicks (`--nudge`, at most half a stone either way, so the ring is seen to turn from the first degree wherever the band is taken), settling on the stone at XII on release; a fine pointer over the band brightens its rim. A click on a jewel inside the window turns it to XII (the scene picks the nearest stone within 22 px and says so with a `calibre:pick` event, `lib/scene/pick.ts`). Each stone has a 28 px hit area however small the case. The movement in the window turns with the bezel (`dial` in the board) and lights that jewel. Below, the parts list: the shared `ProjectList` set as a supplier's catalogue (part number, state pip, name, stack), the server-rendered list and the T0 view.
- **Project: under the loupe.** The movement on the left, sticky, with this project's jewel drawn to the centre (`focus` in the board) and a loupe that follows the mouse in the window (on touch: rest a finger on the movement for 380 ms and the loupe comes up just above it and follows the finger until it lifts; a swipe before then still scrolls or turns, `lib/scene/touch-loupe.ts`): a second camera at `LOUPE_ZOOM` drawn into a render target on a disc, with a gold graduated rim in the DOM (`loupe/loupe-ring.tsx`). The loupe's camera leans towards the nearest jewel or screw within half a lens of the pointer (`snapTowards` in `lib/tags.ts`), so there is always something to magnify, and a jewel's name tag the lens would cover steps aside until it moves off. On the right, the service sheet: one bridge per section from `loadProjectShowcase` (`loupe/bridges.tsx`). Up to three sections take a bridge each; more are shared out in order across all three (`lib/bridges.ts`, `bridgeOf`), and a bridge lifts when any section under it is open. A section without a heading is titled by its opening words (`sectionTitle`), never "Section 1 of 2". Each bridge is a disclosure whose trigger is a blued screw: "Unscrew" turns the screw out and the bridge comes off the movement as its section reads (in 3D: the two screws back out a turn and a quarter, then the bridge rises towards the viewer and up the screen, tilted about 14 degrees, its soft shadow spreading on the plate, and the wheels under it glow, `lib/scene/reveal.ts`); "Lift every bridge" and "Reassemble" open and seat them all. The open bridges go to the scene as a bitmask. Then the complications: the stack as a going train (`loupe/gear-train.tsx`), each wheel turning one tooth on hover. Previous and next jewel, with the shared directional view transitions.
- **Experience (/work): a record you can wind** (`dial/wind-record.tsx`). One large subdial on a 330 degree scale: the record runs clockwise from just past twelve and stops at a "NOW" mark just short of it, so the hand at this month never sits on the first year (`onScale`, `SCALE_GAP` in `lib/movement.ts`). The blued hand is open where the year numerals run, with a lume tip on the month ring. Drag the hand round (the dial is the drag surface, `useDragValue` on the angle), use the arrow keys on its slider, or "A year back", "A year on", "To this month". Roles that never ran at the same time share a ring (`lanes`), so the dial has as many rings as the most roles running at once, and arc ends are pulled apart (`trimArc`); year labels stay at least 10 px from 390 to 1440. The arcs running under the hand light in steel and their entries slide into the reading panel ("Under the hand: Mar 2024"); the crown ticks once a year. On a narrow page a one-line reading ("Under the hand Oct 2025 · Blai, Proghit") sits directly under the dial. Every entry follows in full for reading and print. The title is "Experience", and the lede says what the page holds.
- **About: bench notes.** The service record subdial is the main figure (sticky, each arc's role linked to its entry on Experience), the bio engraved beside it. Then the bench tray (`bench/bench-tray.tsx`): a brushed tray with a recessed compartment per skill group, each tool a toggle. A group with far more tools than the rest gets a double well with two beside it (`trayCut`), so no well is mostly bare tray. The tray's last well is the readout: pointing at, focusing or pressing a tool lifts it out of its recess and lights the jewels it is set in on a small movement there, with chips linking to them (matched on `stackSlug`). Tools set in no jewel are drawn lighter. Education is struck as hallmarks. Contact is a service request: one primary link to Ask, Copy email as a bordered button, and the links in one list.
- **Now: the rate log.** The movement's own balance and hairspring, square on, in the bezel (the `now` pose closes the camera on the balance, `close: "balance"`, and lifts it clear of its bridge), beating in the same 4 s bursts as every case; "Running now" spans the rest of the row in two columns. The poster draws the same close view (`posterView`). The timegrapher (`rate/timegrapher.tsx`, arithmetic in `lib/trace.ts`) reads the whole log as beat marks on one line per category across the years; each mark is a 24 px target that shows its entry's date and line on hover, and a click scrolls to the entry. Then every entry by year. `/changelog` redirects to `/now#log`.
- **Ask: engravings on the caseback.** The composer and "How the book works" sit beside the caseback in the first screen (the caseback under them on a phone), so the book and what it is cut into read as one object; "Engraved on the caseback" introduces the feed below. The newest questions are engraved round a steel caseback (`ask/caseback.tsx`), one line per question on its own ring (SVG `textPath`, real text), newest outermost, each line a link to its thread. The server sets an estimate; on the client each line is measured against its ring (`getComputedTextLength` against the path's length, `lib/fit-text.ts`) and cut at whole words, again once the fonts load. A thread page shows its own line on a small caseback, with its reply count in the centre. The composer counts "letters to engrave". Then the shared request book and pagination. An empty book is one thing, not two: the caseback engraves a sample ring ("Your question here…") that puts the caret in the order form, and no empty card follows.
- **Lab:** each trial on the regulation bench: a large poster in a bezel band beside its sheet (trial, year and state, the description, how it runs in three positions as a watch is regulated in positions, its complications, and "Put it on the bench"). The signature field's poster is Calibre's own: the name grained with perlage on a guilloché caseback, under the loupe. A trial's page runs the stage inside a bezel band, with its regulation figures beneath.
- **Owner:** the edition's page head and the shared sign-in card, introduced as the watchmaker's key.
- **Resume: a chronometer certificate.** Serial (`HR-26-0009`: the calibre, then the jewel count), the seal drawn as the bezel, the rate figures (service entries, jewels in view, tools, in service since), roles as service entries. One warm-white sheet in both themes. It prints on one A4 or Letter page however long it grows: when laid out for print, `resume/print-fit.tsx` measures the sheet and scales the print type and rem spacing down just enough (`lib/print-fit.ts`, never below 72%).
- **404: the register's empty setting.** The same gem-set bezel as the index, every jewel set, and at XII under the index a setting with no stone (`register/empty-register.tsx`). The movement is stopped. Every page is listed.

## Motion and interaction

- **The beat (the signature).** The rim index steps once per beat, 6 beats a second at 3 Hz. At rest it runs as a seconds hand, 1 degree a beat, so it shows the real second. Pointing at (or focusing) a nav mark steps it an hour per beat, the short way round, to that page's mark. The step arithmetic is pure and tested (`lib/beat.ts`); `components/dial/dial-beat.tsx` drives it through two window events (`calibre:hour`, `calibre:beat`).
- **Bursts, not a loop.** The escapement (and with it the 3D balance wheel) runs for 4 s after arrival, while the pointer moves over the case, and until an asked-for mark is reached, then settles. It is the only motion a page makes on its own, and it stops. The timers are `setTimeout`, so a hidden tab runs nothing. An idle page draws nothing (measured: 0 draw calls over 3 s idle on home, the index and a project).
- **Jewel cards and parts light their jewel** (`data-scene-item="jewel:<n>"`), and their tag. At rest only the lit jewel's tag shows; a mouse near a jewel (`nearestTag`) or a card shows the others.
- **Stepped, never eased loops.** The index lands with a `steps(1)` transition; page changes tick in over three steps (View Transitions); the register's ring turns 420 ms ease-out; a screw turns out over the bridge's lift. UI state changes stay under 300 ms.
- **⌘K** opens without motion from the keyboard and with a short fade and scale only from a pointer click.
- **Motion off or reduced:** the scene's colour probe is exempt from the 120 ms transition below, so the movement keeps its colours; the index never runs, the balance rests, the ring and screws jump, the loupe still follows the pointer (direct manipulation) and the camera snaps to each pose. Every transition shortens to 120 ms.
- **No JS:** the parts list, every bridge's section (all open), the full role entries and the log all render on the server.

## 3D: the movement

One persistent R3F scene through the shared session root (`lib/scene/session.tsx`), loader, store, clock and tiers, in the case window of the pages listed above. It does not use the new viewport mode.

- Procedural only: a perlage plate (a canvas texture of arcs), five extruded gold wheels (barrel, centre, third, fourth, escape) with teeth and spoked crossings, three Geneva-striped bridges on blued screws, the balance with its hairspring, the pallet fork, and the jewels. No canvas text.
- The jewels follow the data: `settings(n)` in `lib/scene/poses.ts` seats n minus 2 chatons on the train's pivots and round the rim, plus the 2 pallet stones every movement needs. The same seats draw the poster, so both show the same movement.
- The escapement: each beat the balance lands at one end of its swing and the escape wheel lets half a tooth through; half a beat later the balance passes its rest. That is two frames a beat (12 a second), and only during a burst. The train is geared down from the escape wheel.
- Each route has a pose (`lib/scene/poses.ts`): a turn and tilt of the case, whether it runs (the 404 is stopped), whether it carries the loupe (a project), and whether the camera closes on one part (Now, the balance).
- The board (`data-scene-board`, `encodeBoard`/`parseBoard`) is `jewels:lit`, then optional `:d<dial>` (the register's position: the movement turns `dial` steps of a jewel), `:o<mask>` (the open bridges, three bits: the screws back out first, then the bridge lifts `LIFT_OUT` towards the viewer and `LIFT_UP` along the screen's up, tilting, with a contact shadow on the plate and its covered wheels glowing) and `:f` (draw the lit jewel to the centre and dolly in). All of it is damped with motion on and snapped with motion off, then the clock settles.
- The loupe renders the same scene a second time, only while the pointer is over the window, through a camera at 2.6x into a lazily made render target, shown on a disc in front of the main camera. The target is disposed when the world detaches.
- Night grade: the key dims and the rim warms on the caseback side (`--color-scene-key`, `--color-scene-rim`); a canvas-drawn studio cube (`CubeTexture`) gives gold and steel something to reflect, re-uploaded after `releaseGpu`. The shared inspect controls (`lib/scene/inspect.ts`, the pilot edition) turn a turntable group round the posed rig: drag turns it a full 360 degrees and tips it (on touch after a sideways move or with two fingers, so the page still scrolls), pinch or ctrl/cmd + scroll zooms 0.8 to 1.8, a double click or tap resets, and a flick coasts; the keyboard twin is a button beside the host, hidden until focused and then a solid pill above the tags (arrows, plus and minus, 0). The caption under each case says how to turn it ("drag to turn it", "swipe sideways to turn it" on touch), so nothing is printed over the window. Reduced motion snaps the drag and drops the coast. The turn stays where it is left; it settles, so the clock sleeps.
- DPR is capped at 1.5 by the session default; the canvas is `aria-hidden`.
- Fallback: `ScenePoster` draws the movement from the same layout, its wheels filled in brass with a sheen and the plate's perlage lit, as the scene lights them, seen as the scene's camera first sees it on that route (`posterView` in `lib/scene/poses.ts`): the rig's turn (with the crown's dial) and tilt as an affine map, and the camera's window, closed in and shifted toward the lit jewel on a project page or the balance on Now. Only the scene's slight perspective is left out (a vitest projects the live camera and checks the two agree within 6% of the window). It is the poster until WebGL is ready and the whole scene on tier 0. The window is a fixed square, so CLS stays 0.
- The loader itself is loaded lazily (`scene/lazy-scene-loader.tsx`).

## Sound

On by default and silent until the first click, synthesized by the shared engine (`lib/sound.ts`); the recipes and `voiceFor` are in `flavors/calibre/lib/sound/voices.ts`, passed to the shared `ClickSound`. A watchmaker's bench: steel on steel, tiny and bright, with one gong.

| Voice      | Sound                                               | Plays on                                                               |
| ---------- | --------------------------------------------------- | ---------------------------------------------------------------------- |
| `tick`     | One beat: a pallet dropping onto a tooth            | Links (pointer only); each crown detent, each year wound on the record |
| `crown`    | The crown pressed home, a small ringing click       | Buttons                                                                |
| `detent`   | The setting lever snapping into its detent, twice   | Switches, radios, the side of the watch                                |
| `ratchet`  | The winding ratchet's quick run of clicks           | Disclosures, unscrewing and seating bridges                            |
| `repeater` | A minute repeater: a high gong, then a low one      | Copy email                                                             |
| `caseback` | The caseback screwed shut: a low seat, a last click | A question or reply sent (plays on touch)                              |

No stamp (Press owns it) and no pencil or graphite (Drawing Set owns it). Turning sound on in Customize plays the detent, and that click is the gesture that unlocks audio. Keyboard link activation is silent; hover never sounds.

Touch taps buzz instead through the shared `TouchHaptics` in `site/deferred-layers.tsx` (on by default; a Haptics switch sits under Sound in Customize on coarse pointers).

## Budgets

Measured with `bun run build && bun run budget` (fallback content, no Sanity env) on `lane/fix-calibre`:

| Route                  | Initial JS (gz) | Ceiling |
| ---------------------- | --------------: | ------: |
| Home                   |        162.6 KB |  180 KB |
| `/projects`            |        166.7 KB |  180 KB |
| `/projects/<slug>`     |        170.1 KB |  180 KB |
| `/work`                |        166.7 KB |  180 KB |
| `/about`               |        163.7 KB |  180 KB |
| `/resume`              |        163.1 KB |  180 KB |
| `/owner`               |        166.5 KB |  180 KB |
| `/ask`                 |        177.6 KB |  240 KB |
| `/lab/signature-field` |        163.6 KB |  170 KB |
| Fonts                  |      3 preloads |       3 |

- The held loupe asks the scene for frames through a window event (`calibre:loupe`), so the shared clock stays in the lazy scene chunk; importing it from the ring cost the project page 28 KB.
- The scene loader, the author's moderation queue and message menu, and the ⌘K dialog are all lazy, so none of them is in the initial chunks.
- The "Change edition" link does not prefetch: the picker has its own root layout.

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.cb.prefs`), `lib/scene/*` and `components/semantic/scene/*`, `lib/command/standard-actions.ts` with `use-command-dialog` and `use-command-menu`, `ClickSound` with `voiceFor` and `onToggle`, `TouchHaptics`, the ask hooks and loaders, `lib/data/project-page.ts`, `lib/resume/load.ts`, the lab shader and accent hook, `use-link-preview`, `use-visitor-count` and `use-copy-email`. From the shared showcase layer: `ProjectList`, `useDragValue` (the crown, the winding hand), `useDisclosureGroup` (the bridges), `loadProjectShowcase`, and `forwardTypes`/`backTypes`. It adds nothing to shared code. The showcase contract runs from `e2e/contract-calibre.spec.ts`, with Calibre's own behaviour tests in the same file.

## Print

The resume prints on one A4 or Letter page with no type under 8pt, light in either theme, and shows the site address only when it is a public host. `e2e/contract-print.spec.ts` checks it.

A project page prints every section, seated or not, with no screws, turn captions or other screen controls.
