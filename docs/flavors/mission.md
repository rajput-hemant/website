# Flight Plan

Last updated: 2026-12-31 on `lane/orig-round7-o1` (round seven: the loop pulses on the chosen leg and shows its transcripts as blips, the Lab stand is drawn as an object, the phone 404 has a trace that loses lock).

The Flight Plan edition (registry id `mission`) presents the career as one mission, set as a 1970s standards manual: plain, exact and legible, which suits an engineer who sells precision. T-0 is the first role's start month (June 2024). The side projects before it are the pre-launch ground tests, and each role is a phase measured in months from T-0. Every device on the page carries a real fact from the data (`lib/flight.ts`).

| Flight Plan convention  | Carries                                                                                       |
| ----------------------- | --------------------------------------------------------------------------------------------- |
| Section numbers         | Each page is a section of the plan: 1.0 crew profile, 2.0 missions, 3.0 trajectory, up to 8.0 |
| Phases `PH-1` to `PH-6` | Every role, numbered by start date                                                            |
| The telemetry strip     | The plan's designation and revision (`HR-26 · Rev 26.09`), the phase in flight, the live MET  |
| MET clock               | Mission elapsed time since T-0, `ddd:hh:mm:ss`, ticking once a second (`site/telemetry.tsx`)  |
| Fig. 1, the globe       | One orbit per phase: inclination = whole months served x 4°, node = start month x 30°         |
| Fig. 2, the trajectory  | One transfer arc per phase across its real dates, as high as the months served                |
| Pre-launch band         | Hatched and compressed, from January of the first ground test to T-0                          |
| Missions                | Every project, designated by name and launch year (`INF-22`)                                  |
| Mission patches         | One orbit per technology aboard, up to five                                                   |
| Mission states          | Nominal = maintained, Operational = active, In flight = in progress, Deorbited = archived     |
| Checklists              | Key facts with dotted leaders; a lit red lamp marks what is in flight now                     |
| Mission time            | Read on the client after hydration (`lib/today.ts`): pages stay static, the board advances    |
| `SR-01`, `LOG-12`       | Status report lines on /now, and log entries, each also dated in mission time (`T+ 1Y 04M`)   |
| Capcom                  | /ask: transmissions numbered `TX 014`, moderated before they go out                           |

## Tokens (`flavors/mission/styles.css`)

- **Paper** (light, the mock's default): ground `#f4f5f3`, ink `#121417`, ink soft `#474c54`, signal red `#d2291d`.
- **Orbit** (dark): ground `#0d1219`, instrument white `#e9edf0`, soft `#afb8c1`, signal red `#ff5b41`, which reads on the dark ground; text on a red plate flips to the ground colour.
- Each colour is one `light-dark()` pair. `data-theme` pins `color-scheme` (the shared `color-scheme.css`), so an explicit choice wins over the OS in both directions.
- An 8px signal band runs across the top of every page (the body's top border), and each section opens under a 2px ink rule. Corners are square throughout; there are no shadows.
- The scene reads its own tokens (`--color-ground`, `--color-ink`, `--color-signal`) through `tokenColor`, so the globe repaints with the theme.
- Scrollbars are a telemetry scale: a track ruled with a tick every 8px and a square ink thumb that turns signal red under the pointer.

## Type

- **Chivo** 700 and 800 for the display lines: the name, titles, nav, buttons and figure-free headings. A 70s grotesk, not a Futura clone.
- **Public Sans** for everything you read (the US federal design system's own face).
- **Overpass Mono** 500 and 600 for telemetry: MET, captions, checklist keys, phase codes (the `label` utility). It is not preloaded, so the page keeps two font preloads.

## Layout and chrome

- **Header.** The red `HR` plate and the name, then Resume, ⌘K (a lens on touch screens), the Paper or Orbit switch and Customize.
- **Phone nav.** Below lg, all eight sections, 1.0 to 8.0, in one strip pinned to the top that scrolls sideways, the current one centred (`site/phone-nav.tsx`). Other pinned things (the flight sequence strip, the /work band) sit under it via `--phone-nav-h`.
- **Thumb tabs.** From lg up the primary nav is a thumb index cut into the right edge, 1.0 to 8.0, like a ring-bound manual (`site/thumb-tabs.tsx`); the current section's tab is a red plate with `aria-current="page"`.
- **Telemetry strip.** Under the header on every page: designation and revision (from the latest update), "Phase 6 of 6 · In flight", and the MET clock.
- **Manual head.** Every sheet opens with its section number large in the margin, the running head (what the sheet is in the plan), the title, a lede and a fact block (`site/manual-head.tsx`). No figure in the header: each page places its own.
- **Footer.** Channels, Downlink and the imprint.

## Pages

Each page shows the work its own way; only the furniture is shared.

- **Home (1.0):** crew profile with Fig. 1 (the featured missions fly over the globe as satellites) and Fig. 2 across the foot; then the featured missions and the status report.
- **Projects (2.0), the manifest and the mission clock:** a ruled manifest (`ProjectList`: patch, designation, name and objective, launch, state, payload) beside a sticky Fig. 1 with one satellite per mission. At the foot sits the mission clock, a native range input from the first launch to today (`projects/mission-clock.tsx`, loaded lazily). Scrubbing launches the missions at their dates: later rows dim (`data-future`), satellites appear on their shells, the year marks light. Play flies the whole manifest in 10 s (reduced motion steps a year at a time). The clock also lights the phase orbits in flight at its date (named in the readout, `PH-3 · PH-4`), and restates the fact block (missions flown, nominal, in flight, deorbited) as of that date; the axis ticks every year and caps each year's launch marks at three with a count. Below lg the globe column is dropped and Fig. 1 rides in the bar as a thumbnail drawn from the same SVG poster at the clock's time. Deorbit dates are not drawn: the data has no end date for an archived project. Pointing at a row lights its satellite and the reverse; a click on a satellite opens its mission. The list is plain server HTML without script.
- **Project (2.x), the flight sequence:** stages T-2 Objective, T-1 Vehicle (the stack as stages, the image as a figure), the sections from `loadProjectShowcase` named for their count (Ascent, Orbit, Extended), then Status (MET). Each stage ends in a GO poll (a real checkbox); ticking it marks the stage done and hands focus to the next stage's heading. The rail on the left holds the patch as an embroidered relief the reader can tilt (`project/tilt.tsx`, CSS only, fixed under reduced motion), the stage list with a fuel line that fills with reading and GO polls, and the next and previous launches. On a phone the rail moves to the end and a fixed strip names the current stage. On touch a sideways drag turns the relief (vertical swipes always scroll), and while it is on screen the scroll position rocks it gently; scroll events only, so nothing runs at rest.
- **Experience (3.0):** a sticky band with Fig. 2 (phases link to their briefings) and a small Fig. 1; reading a briefing scrubs both to that phase (`flight/briefing-scrub.tsx`), and back above the first briefing the plot rests on today. The briefing under the reading line is measured from the page on every scroll (once a frame) and when a scroll ends (`briefingAt` in `lib/briefing.ts`), so a jump of any size (Home, back to top, a restored scroll) lands on the right date; nothing carries over from the last position. Below lg the globe sits as a thumbnail beside the Fig. 2 readout (`SceneSlot mini`), without the hint or inspect buttons; Fig. 2's slider moves it. The readout keeps each unit whole (`PH-3 Proghit`), shows only codes on a phone, and the band reserves its height, so reading never shifts the page.
- **About (5.0), the crew dossier:** a typed personnel form (numbered fields, remarks as notes from the bio), the crew patch in relief, qualifications as a lamp panel (a lit lamp is a skill carried on a mission or named in a briefing; pressing it reads out where, with links), training with Fig. 3 (a wide and a narrow plot, the axis starting half a year before the first entry), and further records. No email on the page (the footer has it).
- **Now (6.0):** a downlink console (status lines, teletyped when motion is on), then the log on a mission-time axis grouped by month under its own Fig. 1, the trajectory as a sticky band with every log entry a burn on the axis (one per month, taller for more entries; `burnsOf` in `lib/burns.ts`). Pointing at an entry or focusing its link moves the cursor to its month (`now/log-scrub.tsx`) and lights its burn; the plot scrubs as it does on /work. No globe.
- **Ask (7.0), the capcom loop:** a push-to-talk console around the composer with the loop's state at its foot (next `TX`, count, release), Procedure 7-A as three ruled steps, and Fig. 1, the loop itself (`ask/loop-figure.tsx`, SVG): the ground station low left, the crew high right, the uplink, the downlink and the release rings off the station. Pick a leg (three radio buttons, one tab stop, arrows, Home and End; or point at a leg on the drawing) and it lights in signal red while its step of Procedure 7-A reads under it with the page's count. Choosing a leg runs one quiet pulse along it (the uplink, the downlink or the widest release ring), and sending a transmission lights Transmit and runs one up the uplink (CSS animations, no frame loop; not drawn with motion off). The transcripts on the loop wait on the downlink as blips, one each, with a count past twelve (`blipsFor`). No globe. Transcripts mark the ends of the loop: CAPCOM for a visitor, CREW for the author, each bracketed by Quindar pips.
- **Lab (4.0):** Fig. 1, the test stands: a stand per article and always one free beside them; while there are fewer than three articles the stands in use are drawn large (3:1 against the free bay, `.stands[data-few]`) instead of a row of mostly free stands. Each stand is drawn as an object round its article (`lab/stand-rig.tsx`, one SVG that stretches with the bay, strokes at a fixed width): two lattice towers and a crossbar with its hoist, clamp arms and jaws holding the article, the thrust plate, and the pad cut by the flame trench with its deflector (pointing at the stand lights the exhaust down into the trench); a free stand draws the same rig faint and dashed with its clamps empty, then the stand log: one ruled row per article (`GT-01`, poster, test, result and year). A stand page (4.1) has the manual head with its stand, year and result, the stage, then instrumentation and procedure.
- **Resume (8.0):** the crew record sheet; no globe. On screen it carries the crew patch as letterhead, phase codes and mission designations against their entries, and a title block (sheet, plan, revision); print drops them.
- **Ask thread (7.2):** the manual head with its `TX` label, the transcript in the sheet's centre columns and the loop's links in the margin.
- **Owner (FD):** an unnumbered sheet, the sign-in inside a locked push-to-talk console.
- **404:** loss of signal, titled "Loss of signal". On a phone, where the globe comes after the list of sections, the first screen's figure is the downlink's trace losing lock (`site/los-trace.tsx`, SVG): a steady signal, then flat, marked LOS; it draws in once with motion on.

## Motion and interaction

- **Scrubbing Fig. 2.** Pointer, touch or the arrow keys (Page Up and Down step six months, Home and End jump to the ends) move a red cursor through mission time. The arcs, the phase list and the globe's orbits active then turn red, and the readout names who was on board, or which ground tests launched that year before T-0. The plot is a `role="slider"` with a spoken value; leaving it returns to today. The server draws a wide and a narrow plot (`lib/trajectory.ts`), so there is no layout pass on the client.
- **The globe's settle.** On the first mount the globe starts turned 1.3 radians away and eases round until Mathura faces the viewer (about 1.2 s). A route change eases it to that page's pose (`lib/scene/poses.ts`). Drag turns it all the way round, eased (the inspect controls, below).
- **Patches** turn their orbits 14° over 900 ms when the card is pointed at or focused.
- **Page changes** slide the next sheet up 8px and fade it in (View Transitions, 260 ms); the header and the globe stay put.
- **Buttons** press to 0.97 on `:active`. UI transitions stay at or under 300 ms, except the patch turn.
- **⌘K** opens without motion from the keyboard and with a short fade and scale only from a pointer click on the trigger.
- **Motion off or reduced:** no settle, no patch turn and a crossfade for page changes. The globe snaps to each pose; dragging still turns it (direct manipulation).
- Inspect controls (wired, `lib/scene/inspect.ts`): the globe is the object; pitch is limited to 1.3 radians either way, zoom 0.8 to 1.8. Drag turns it a full 360 degrees (on touch after a sideways move or with two fingers, so the page still scrolls), pinch or ctrl/cmd + scroll zooms, a plain wheel scrolls the page, a double click or tap resets, and the keyboard twin and one-time hint sit beside the host. Reduced motion snaps the drag and drops the coast; once settled the clock sleeps. Scrubbing is unchanged.

## 3D: the globe

One small orthographic globe, plain three.js, through the shared scene loader, store, clock and tiers (`components/scene/scene-root.ts`, `world.ts`). It appears where it carries something: Home, Projects, Experience and the 404. Now plots its log as burns on the trajectory and Ask draws the loop instead. Project and About show the patch in relief instead.

- **Satellites** (`lib/scene/satellites.ts`): every mission row carries a hidden scene item (`missionItem`: slug, year, state). The world places one octahedron per mission on a shell by launch year, spread round the launch site; red is in flight. When the scrubbed year reaches a launch, it rises from Mathura along a launch arc (preallocated buffer, eased by the shared clock, about 1.1 s). Hover and touch pick by screen distance; a click navigates. The poster draws the same satellites in SVG.
- **Hints:** the one-time inspect hint is set in a reserved line under each figure's caption (`site/slot-hint.tsx`), never over the drawing; thumbnails have none.
- **Social cards:** each project has its own Open Graph card (`projects/[slug]/opengraph-image.tsx`, `components/og/project-card.tsx`): the patch drawn with attribute colours, the designation, name, objective, launch and state on Paper. The page drops the site-wide card so this one is used.
- **Idle:** measured on every route at 1440 and 390 by wrapping the WebGL draw calls and `requestAnimationFrame`: zero draws at rest, and the only rAF is the shared GSAP ticker, which Minimal shows too.
- **Signal arc:** a sent question (`ask:sent`) sends a red arc from the site to the outermost orbit (1.6 s), then the clock sleeps again.

- A hidden-line drawing: a 15° graticule behind an occluding sphere in the ground colour, the limb drawn over it, and the launch site at Mathura (27.49° N, 77.67° E) as a red ring, dot and mast.
- One orbit per phase at radius 1.2 + 0.1 per phase. The lit orbits are drawn in signal red with a small octahedral craft that laps once a year; the rest are ink at 32%.
- What is lit comes from the page's pose: the phases active at the scrubbed time (today at rest), all of them on the resume, none on the lab and the 404. The orbits ride on `data-scene-board` (`encodeBoard`), and the scrubbed time reaches the scene through `lib/scrub.ts`, a tiny store with no React.
- Idle: zero frames. The clock wakes only for the settle, a drag, a scrub, a route change and a theme change. Hovering the globe renders nothing (`bindInput` only tracks the pointer and the inspect wakes the clock on input).
- Fallback: `ScenePoster` draws the same globe in SVG with the same projection (`lib/scene/drawing.ts`), line for line, including the craft. It is the poster until WebGL is ready and the permanent figure on tier 0. The slot keeps its box, so CLS stays 0. The canvas is `aria-hidden` and carries no text.

## Sound

On by default and silent until the first click, synthesized by the shared engine (`lib/sound.ts`); the recipes and `voiceFor` are in `flavors/mission/lib/sound/voices.ts`, passed to the shared `ClickSound`. The flight director's console:

| Voice                    | Sound                                          | Plays on                             |
| ------------------------ | ---------------------------------------------- | ------------------------------------ |
| `key`                    | A console key: a short hollow click            | Links (pointer only)                 |
| `latch`                  | A push-button latching: a dull knock, released | Buttons                              |
| `toggleUp`, `toggleDown` | A guarded toggle thrown up or down             | Switches, and turning sound on       |
| `hatch`                  | A hatch unsealing: a short rising hiss         | Disclosures opening                  |
| `seal`                   | The hatch seating: a falling hiss and a thud   | Disclosures closing                  |
| `quindar`                | The capcom's Quindar tone, 2525 Hz             | Copy email, a question or reply sent |

No stamp (Press owns it) and no pencil or graphite (Drawing Set owns it). Turning sound on in Customize throws the toggle, and that click is the gesture that unlocks audio. Keyboard link activation is silent; hover never sounds. Touch taps buzz instead through the shared `TouchHaptics` (a Haptics switch sits under Sound in Customize on coarse pointers).

## Budgets

Measured with `bun run build && bun run budget` (fallback content, no Sanity env) on `lane/fix-mission`:

| Route                  | Initial JS (gz) | Ceiling |
| ---------------------- | --------------: | ------: |
| Home                   |        166.8 KB |  180 KB |
| `/work`                |        167.8 KB |  180 KB |
| `/projects`            |        161.7 KB |  180 KB |
| A project              |        164.5 KB |  180 KB |
| `/about`               |        163.5 KB |  180 KB |
| `/now`                 |        165.8 KB |  180 KB |
| `/resume`              |        162.7 KB |  180 KB |
| `/owner`               |        166.0 KB |  180 KB |
| `/ask`                 |        174.4 KB |  240 KB |
| `/lab/signature-field` |        163.1 KB |  170 KB |
| Fonts                  |      2 preloads |       3 |

- three.js and the world are in the lazy scene chunk; the ⌘K dialog, the moderation queue and the message menu are lazy too.
- A project image is a plain `<img>` with a Sanity srcset (`projects/catalogue-image.tsx`), so project pages ship no image component.
- The poster is server-rendered SVG, about 6 KB gzipped of markup per page (plus its copy in the RSC payload), and no script.

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.fp.prefs`), `lib/scene/*` (clock, store, colors, dom, poster) and `components/semantic/scene/use-scene-mount`, `lib/command/standard-actions.ts` with `use-command-dialog` and `use-command-menu`, `ClickSound` with `voiceFor` and `onToggle`, `TouchHaptics`, the ask hooks and loaders, `lib/data/project-page.ts`, `lib/resume/load.ts`, `lib/format.ts` (`monthIndex`, `parseIsoDate`), the lab shader and accent hook, `use-link-preview`, `use-visitor-count` and `use-copy-email`, and from the showcase layer `ProjectList`, `loadProjectShowcase` and `useSectionProgress`. It adds nothing to shared code. Its e2e lives in `e2e/contract-mission.spec.ts` (the shared `editionContract` plus the edition's own checks).

## Print

The resume prints on one A4 or Letter page with no type under 8pt, light in either theme, and shows the site address only when it is a public host. `e2e/contract-print.spec.ts` checks it.

A project page prints on two sheets from either theme: the phone stage strip and the GO polls stay off paper, the patch is capped at 40mm and stages stay whole.
