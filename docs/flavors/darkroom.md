# Darkroom

Last updated: 2026-12-25, round-six design fixes on `portfolio-3d` (earlier: 2026-12-17, on `lane/fix-darkroom`).

The Darkroom edition (registry id `darkroom`) presents the portfolio as a contact sheet under the safelight. A contact sheet is an honest record: every frame shot, a few marked. That fits a body of work where every project is shown and the featured ones are the selects. The whole roll is shot on an invented stock, HALIDE TS·26 (TypeScript, 2026). Every device on the page carries a real fact from the data.

| Darkroom convention   | Carries                                                                                                                                |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Frames on the roll    | Every project, in catalogue order (`contactSheet` in `lib/roll.ts`), numbered from 1                                                   |
| Selects               | Featured projects: grease crop marks and a hand tag on the sheet                                                                       |
| Status words          | Fixed = maintained, Developing = in progress, Sleeved = archived, In the tray = active                                                 |
| Edge print            | The stock name, DX bars, `▸11` and `11A` under each frame; the last frame reads End                                                    |
| The 35mm strip        | First frame, first role and the current role as dated marks, then years, roles and frames                                              |
| The film roll         | One frame per role, oldest first, the start date printed on the rebate as `24·09`                                                      |
| The drying line       | The now items, one clipped print each                                                                                                  |
| Sleeves               | /ask: each question filed in a glassine sleeve in the file box, numbered `Sleeve 014`                                                  |
| The sleeve page       | /about: one pocket per period of life (schooling, then a year each), its strip filed in                                                |
| Wax crosses           | /projects: frames the reader crossed (`x` or a tap), kept in this browser (`lib/marks.ts`)                                             |
| Frame numbers         | The rebate nav along the bottom prints `▸00` to `▸07`; the page you are on is ringed; `g` then the number jumps there, `g h` goes home |
| The print in the tray | Each page's own print, built from that page's frames (`data-scene-board`)                                                              |

## Tokens (`flavors/darkroom/styles.css`)

- **Safelight** (dark): ground `#120605`, print paper `#f3d6c2` as ink, rebate `#070303`, amber wax `#ffb26b`. Frames are positive contact prints.
- **Light table** (light): daylight `#e8edf0`, negative ink `#14181b`, film base `#e7a267`, red wax `#c8101b`. The same frames show as orange-mask negatives: the three picture densities (`img-hi`, `img-mid`, `img-lo`) swap, so a light shape on the print is a dark one on the negative.
- Each colour is one `light-dark()` pair. `data-theme` pins `color-scheme` (the shared `color-scheme.css`), so an explicit choice wins over the OS in both directions and every token flips together. Without the pre-paint script the OS decides.
- The scene reads its own tokens (`--color-scene-*`) through `tokenColor`, so the tray, the paper, the lamp and the glint change with the theme.
- Scrollbars are a strip of film base with a wax thumb: amber in the safelight, red on the light table.
- A faint grain and the lamp's glow sit on the body background, so they scroll with the page and cost no fixed layer.

## Type

- **Schibsted Grotesk** for everything you read: 700 for names and titles, 500 and 400 for reading.
- **Sofia Sans Extra Condensed** 600 and 700 for edge print (the `edge` utility): frame numbers, DX codes, the stock, labels.
- **Rock Salt** only for grease-pencil tags, which are `aria-hidden` and never carry information that isn't also in text. It is not preloaded, so the page keeps two font preloads.

next/font sizes its swap fallbacks from local Arial; the `Darkroom * Fit` faces repeat those overrides on Liberation Sans and Arimo, so the swap moves no lines where Arial is missing.

## Layout and chrome

- **Header.** The name and "Roll 26", then availability, Resume, ⌘K, the safelight switch (its label names where it takes you; both words share one cell, so the switch keeps one width before and after hydration and the header never shifts) and Customize. No nav in the header.
- **The rebate (primary nav).** `components/site/nav-links.tsx` (`RebateNav`): a strip of film fixed along the bottom edge, `<nav aria-label="Primary">`, every page as a frame number and name, the current one ringed in wax (`aria-current="page"`). Its perforations advance as the page scrolls (a scroll-driven animation, no script). On a phone it scrolls sideways and opens centred on the current frame. The body carries bottom padding so nothing hides under it, and it is dropped in print.
- **Title row.** `components/site/title-row.tsx` replaces the shared PageHeader and SectionHead on inner pages: the edge kicker ("Roll 26 / ▸02 / In the gate"), the title, the lede and key facts. No scene sits in the header's right column; the only tray on an inner page is the project page's, under the title.
- **Footer.** The address and copy, the other pages, RSS and socials, "End of roll 26", then the imprint: stock, typefaces, prints made (visitor count) and "Change edition".

## Pages

- **Home: the bench and the sink.** The bench label is short (edge line, the name and the line beside it) so the live tray is in the first view on a laptop and on a phone. No tray in a column beside the name. Then the sink (`components/home/sink.tsx`), three baths in order: the developer is the live tray with a contact print of the whole roll; the stop bath (CSS 3D tray) holds the role on the roll now and leads to /work; the fixer holds the selects fanned out and leads to the sheet. The small baths' prints lift out of the liquid on hover or focus (motion on). After the sink, `BenchNote` (in `hero.tsx`): the bio, the ways in, the role on the drying line and the 35mm leader with the real dates. Then the roll in the gate and the contact sheet with the selects as rows; pointing at a row rings its frame on the sheet. Section heads are `StripHead` (`components/site/strip-head.tsx`): a strip of tape with the step, the name and a note, in place of the shared SectionHead.
- **Projects: the light table.** `components/table/light-table.tsx` (server) and `loupe.tsx` (client). The contact sheet is the shared `ProjectList` (`data-project-list`, every frame a link in the tab order, in the server HTML). A loupe follows the pointer or focus: a CSS `clip-path` circle over an inert, scaled copy of the sheet (no WebGL). `x` crosses the frame under the glass in grease; a phone picks the loupe up with a button (`aria-pressed`) that sits above the sheet and stays with it (sticky) while the sheet is on screen. Picked up, the glass is set down on the middle of the sheet in view and never leaves the sheet; a drag that starts on the glass slides it (only the glass is `touch-action: none`), a tap sets it on a frame and chooses that frame, and every other swipe scrolls the page. The sheet takes most of a wide screen (frames about 200 px at 1440) with a narrow notes column. The notes are never empty: before a frame is under the glass they show the roll's first select ("On top of the pile", or frame 1 if nothing is a select). They name the frame under the glass with "Print it up" and the cross toggle; the count of crosses is `aria-live`. "Circle in wax" radios ring every frame of one status and pale the rest with `:has()`, so the filter works without script; "Your crosses" filters to the reader's selects. Opening a frame grows it into the tray (a shared view-transition name, `printName(slug)`). A short last strip is filled with unexposed film whose end is the leader, cut to a tongue and marked "End of roll".
- **Project: in the developer.** The title and line develop in once per visit. The tray holds the frame printed up, with the enlarger beside it (`components/print/enlarger.tsx`): drag the head or tap the column to crop the print up to 2.2 times. The native range input is server-rendered and is the value; the drive (`print/enlarger-drive.tsx`, loaded after the page) takes a vertical drag or a tap from a mouse, pen or finger. The column alone takes the touch (`touch-action: none`), so the page still scrolls everywhere else. It is the edition's own drive, not the shared `useDragValue`, which only reads a finger sideways; the safelight switch sits on the enlarger. The page is a sticky test strip (`components/print/test-strip.tsx`) of five exposures at least, lightest to darkest (`lib/test-strip.ts`): the sections first, then the parts of the page after them (work prints, "On the back", the strip it was cut from). A page with fewer parts than five leaves the last steps as unexposed paper (not links, `aria-hidden`); no step is made up. Each step carries its exposure time, doubling from 2 s; raising the enlarger head re-times every step by the square of the enlargement (the printer's inverse-square rule, `exposureFactor` in `lib/scene/enlarger.ts`), and the head's value text says so. The step being read is ringed in wax (`aria-current="step"`, server-rendered on the first step and moved by `print/strip-progress.tsx`, loaded after the page, with the shared `useSectionProgress`). Each section comes up as it scrolls in; the story runs in one reading column. Images are work prints with a white border. "On the back" holds frame, year, status, stack and links, and turns over into view as it scrolls in (scroll-driven, motion on; flat in print). The strip the frame was cut from (two frames either side, unexposed leader at the ends) is the way on, with "Back to the light table".
- **Experience (/work): in the gate.** A compact film roll in a sticky band (wide screens), each role as wide as it lasted; as the notes scroll the role being read is the frame in the gate (`components/roll/roll-gate.tsx`), and on a phone the strip scrolls to it.
- **About: the glassine sleeve page.** An index card (bio, facts, signature), then the sleeve page (`lib/sleeve.ts`): a pocket per period, schooling first, then each year's roles begun and frames shot, annotated in pen. Pointing at or focusing a pocket draws its strip up out of the glassine. Then the chemistry shelf: each skill a CSS brown-glass bottle (cap, neck, shoulder, paper label) standing on a plank, every row of a group on its own shelf; a bottle tips on hover (fine pointer, motion on) and an "If found, return to" label: an address (name and place) with the links and resume; the email is only in the footer, and is written in on paper where the footer is dropped.
- **Now:** the drying line. Each print is set in type, reversed out of a grained dark print: the item number and a few of the item's own words (`lib/drying.ts`: its names when it has three, else its first words). The prints swing on a spring when a moving pointer brushes them (motion on only; a pointer at rest wakes nothing, so the line goes idle); captions stay straight, then the archive box: one `<details>` sleeve per year, the newest open. `/changelog` redirects to `/now#log`.
- **Ask: the file box.** The composer on a blank label, then each question in an overlapping glassine sleeve that lifts on hover or focus; moderation for the author and pagination by box.
- **Lab:** full-width test strips, each stepped in six exposures (2 s to 64 s) that clear on hover; each experiment runs on its own page.
- **Resume:** the fibre print washes in from the tray (motion on), one warm-white sheet in both themes, black on white in print.
- **404:** a fogged frame, with every page on the roll listed by frame number.

## Motion and interaction

- **Developing.** Frames below the fold wait as blank paper and come up darks first as they scroll in (1.4 s, `--ease-chem`, staggered 80 ms along a strip). Frames already on screen at load are never hidden, so the first paint is final. `components/sheet/sheet-layer.tsx` marks only frames below the fold, after idle.
- **The grease ring.** Hover or focus a frame, or its row in a list, and a wax loop is drawn round it in 280 ms (`--ease-stroke`); it lifts in 160 ms. Hover is fine-pointer only; focus always draws it.
- **Page changes** come up like a print (View Transitions, 280 ms, from low contrast and bright to full density); the header and the rebate stay put. From the light table a frame grows into the project's tray and back.
- **Buttons** press to 0.97 on `:active`. UI transitions stay under 300 ms with custom ease-out curves.
- **⌘K** opens without motion from the keyboard (⌘K, `/`, or Enter on the trigger) and with a short fade and scale only from a pointer click on the trigger (`command/open-source.ts`).
- **Motion off or reduced:** no chemistry and no travel. Frames fade up in 240 ms instead of developing, the ring still draws, page changes crossfade in 140 ms, the tray shows its developed print and still liquid, and dragging still turns the tray (direct manipulation).

- **Enlarger keys and loupe edge.** Arrow keys move the head 5 steps and PageUp/PageDown 25. The loupe glass stays inside the sheet while its optics keep reading the point under the pointer.
- **The data back.** Each frame carries its camera's imprint in the picture's foot: the stack on the left and the year (`'22`) in orange on the right, set at 5.5px and hidden on the sheet. Only the copy under the glass shows it, so the loupe reads something the naked sheet does not. It is `aria-hidden` (the notes column says the same) and never prints.
- **Picking up the loupe on a phone** sets the glass on the frame nearest the middle of the sheet in view, preferring one wholly on screen, never on the rebate between frames.

## 3D: the developer tray

One persistent R3F scene through the shared session root (`lib/scene/session.tsx`), loader, store, clock and tiers. The tray appears on home (the developer in the sink) and on a project page (under the title, beside the enlarger); the other inner pages carry no scene.

- A procedural tray (boxes only) holds a sheet of photo paper under a layer of developer.
- The print is a canvas texture painted from the same shape list as the poster (`lib/scene/prints.ts`): rectangles, arcs and paths only, never canvas text. Each route picks a print (`lib/scene/poses.ts`): the contact print on home and projects, one frame per role on work, one per question on ask, an enlargement on a project, about and resume, a stepped test strip on lab, a fogged sheet on the 404.
- The print develops in a shader: a texel darkens once the developer time passes its lightness, so shadows come up first (1.8 s, through the shared clock's `tween`). A new page lays a fresh sheet and it develops again.
- The liquid is a 64 by 48 height field (about 6k triangles). Moving the pointer over it drops ripples at most every 70 ms; they glint (additive specular) and bend the print through the shared height texture. Dragging turns the tray, and letting go of a sideways drag sloshes the developer to that side.
- Inspect controls (wired, `lib/scene/inspect.ts`): the tray is the object; pitch is limited to 0.9 radian either way, zoom 0.8 to 1.8. Drag turns it a full 360 degrees (on touch after a sideways move or with two fingers, so the page still scrolls), pinch or ctrl/cmd + scroll zooms, a plain wheel scrolls the page, a double click or tap resets, and the keyboard twin and one-time hint sit beside the host. Reduced motion snaps the drag and drops the coast; once settled the clock sleeps.
- The enlarger (`lib/scene/enlarger.ts`, a tiny store with no three.js) sets the print's zoom; the scene eases to it and the poster scales its print by `--enlarge`, so both agree.
- The print shader grades the print toward one warm tone by the lamp colour, with a gentle S-curve so the darks stay apart, and falls off away from the lamp (`uLamp`). How far it grades is a theme token read as a grey level (`--color-scene-tint`: near-monochrome under the safelight, a light touch on the light table). The developer's specular is dim and tight, so it glints where it ripples instead of washing the print in the lamp's colour. It ends with `colorspace_fragment`.
- Idle: zero frames. The clock wakes only for the develop tween, live ripples, the tray settling and pointer movement.
- Fallback: `ScenePoster` draws the same tray in SVG through the same camera: `lib/scene/tray.ts` holds the tray's measures and the camera framing (no three.js), the world builds from them, and the poster projects them at the page's yaw (a unit test checks the projection against a three.js camera), with the print laid on the floor by an affine matrix through three of its corners and graded toward the lamp colour. It is the poster until WebGL is ready (400 ms crossfade once per session) and the permanent scene on tier 0. By safelight the poster also carries the lamp: a screened radial flood over the tray's far left wall and floor and a hot spot with a gentle fall-off on the print (`.poster-safelight`, dark theme only, since by day the live tray is evenly lit). The slot's aspect ratio is fixed, so CLS stays 0.
- The loader itself is loaded lazily (`scene/lazy-scene-loader.tsx`), so the scene store and mount hook are out of the initial chunks too.

## Sound

On by default and silent until the first click, synthesized by the shared engine (`lib/sound.ts`); the recipes and `voiceFor` are in `flavors/darkroom/lib/sound/voices.ts`, passed to the shared `ClickSound`. A dry, close room with the door shut:

| Voice     | Sound                                 | Plays on                                  |
| --------- | ------------------------------------- | ----------------------------------------- |
| `advance` | Film advance lever: a highpassed tick | Links (pointer only)                      |
| `tongs`   | Plastic tongs on the tray rim         | Buttons                                   |
| `relay`   | The safelight relay: two dull clacks  | Switches, radios, the safelight switch    |
| `paper`   | A sheet slid out of the paper box     | Disclosures opening or closing            |
| `timer`   | The enlarger timer: two short beeps   | Copy email                                |
| `rack`    | A print clipped on the drying rack    | A question or reply sent (plays on touch) |

No stamp (Press owns it) and no pencil or graphite (Drawing Set owns it). Turning sound on in Customize plays the relay, and that click is the gesture that unlocks audio. Keyboard link activation is silent; hover never sounds.

Touch taps buzz instead through the shared `TouchHaptics` in `site/deferred-layers.tsx` (on by default; a Haptics switch sits under Sound in Customize on coarse pointers).

## Budgets

Measured with `bun run build && bun run budget` (fallback content, no Sanity env) after the round-six design fixes:

| Route                  |   Initial JS (gz) | Ceiling |
| ---------------------- | ----------------: | ------: |
| Home and text pages    | 157.8 to 158.6 KB |  180 KB |
| `/projects`            |          162.1 KB |  180 KB |
| `/projects/<slug>`     |          167.9 KB |  180 KB |
| `/owner`               |          162.2 KB |  180 KB |
| `/ask`                 |          172.6 KB |  240 KB |
| `/lab/signature-field` |          159.2 KB |  170 KB |
| Fonts                  |        2 preloads |       3 |

- The scene loader, the author's moderation queue and message menu, and the ⌘K dialog are all lazy, so none of them is in the initial chunks.
- The behaviour of the showcase pieces loads after the page through `next/dynamic` (`ssr: false`): the enlarger drive, the test strip's progress, the roll gate on /work and the drying line's swing. Their markup (the range input, the strip's links, the roll, the prints) is server-rendered, so nothing waits on them and nothing shifts. The loupe stays in the page chunk: it renders the notes panel and the touch button.
- Client components never import `content/site` (it pulls the env schema): the author's handle reaches the composer and the messages as a prop.
- The "Change edition" link does not prefetch: the picker has its own root layout, so a prefetch would only preload CSS and fonts the page never uses.

## Shared code this edition uses

The showcase layer (`components/semantic/showcase/*`: `ProjectList`, `useDragValue`, `useSectionProgress`, `SharedTransition`, `forwardTypes`/`backTypes`, `transitionName`; `loadProjectShowcase` from `lib/data/project-page.ts`), `lib/prefs/standard.ts` (own key `hr.dr.prefs`; the crosses use `hr.dr.marks`), `lib/scene/*` and `components/semantic/scene/*`, `lib/command/standard-actions.ts` with `use-command-dialog` and `use-command-menu` (`onWillOpen` for the pointer check), `ClickSound` with `voiceFor` and `onToggle`, the ask hooks and loaders, `lib/data/project-page.ts`, `lib/resume/load.ts`, the lab shader and accent hook, `use-link-preview`, `use-visitor-count`, `use-copy-email` and `lib/motion/entrance.ts`. It adds nothing to shared code.

## Print

The resume prints on one A4 or Letter page with no type under 8pt, light in either theme, and shows the site address only when it is a public host. `e2e/contract-print.spec.ts` checks it.

No type prints under 8pt (the resume root is 13.7px on screen units, a 9pt floor), and the film roll prints as two rows of three frames.

A project prints on one page with its frame at the head: the tray and enlarger are screen only, so a print-only figure beside the title cuts the frame from the roll with its rebate (stock, DX bars, edge codes) and notes its frame number and stage. Every project fits one A4 page.

The Projects head holds its columns (2fr, 3fr and an 11rem facts column, the lede capped in rem rather than `ch`), so neither the title's nor the facts' face arriving late moves the lede: under fonts delayed 400 to 1200 ms its shift fell from 0.0011 to 0.0002.

## Late faces and paper

The "Fit" stand-ins are split by weight, since the bold and regular ratios
differ. The title row, the home lede and the project lede use fixed tracks or
rem widths. The about print wraps the sleeve strips three to a row.
