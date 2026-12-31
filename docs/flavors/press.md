# Press Proof

Last verified: 2026-12-25 on `lane/orig-round7-o1` (round seven: the brayer is a captioned figure on the log's axis, the fountain spans Now's row with a key a slip, the make-ready sheet is laid out by ink count).

The Press Proof edition (registry id `press`) presents the portfolio as the proof you check before the run. Hemant sells "pixel-perfect", and checking registration is how a printer proves exactly that. Fullstack is two plates in register: P1 pink is interface, P2 blue is systems. Every device on the page carries a real fact from the data.

| Print convention  | Carries                                                         |
| ----------------- | --------------------------------------------------------------- |
| Two plates        | P1 interface and P2 systems (`inkFor` in `lib/proof.ts`)        |
| Registration      | Headlines print 6px out; pointing at one pulls the sheet in     |
| P3 yellow         | Only what is current: the running role, the now items           |
| Sheet N of 8      | Page order: 1 home, 2 projects ... 8 resume; `g` + number jumps |
| Control strip     | One patch per sheet in the margin nav, the current one solid    |
| Signature stamp   | Project status: On press, In print, Proofing, Out of print      |
| Press log         | Every role as a run on one month axis                           |
| Proof stamp       | Availability, or the role on press when there is none           |
| Corrections sheet | /ask: visitors mark queries, the author answers in blue         |

## Tokens (`flavors/press/styles.css`)

- **Paper proof** (light): arctic stock `#e7e8e4`, sheet `#f2f3f0`, ink `#2a4690`, pink `#ff48b0`, blue `#3255a4`, yellow `#ffe800`.
- **Plate view** (dark) is the negative: stock `#15181d`, every ink flips to its complement (pink to green `#1fc47e`, blue to gold `#e0b25a`, yellow to `#2b40da`), and `--blend` goes from `multiply` to `screen`.
- Each colour is one `light-dark()` pair. `data-theme` pins `color-scheme`, so an explicit choice wins over the OS in both directions and every token flips together. Without the pre-paint script the OS decides.
- Pink never sets text on its own: the blue plate is the real text, the pink plate is `aria-hidden`.
- Scrollbars are ink on stock in both themes.

## Type

- **Libre Franklin** 900 for plates and titles, 500 and 400 for reading.
- **Martian Mono** at 75% width for slugs, stamps and readouts (the `slug` utility).
- Both are preloaded; no third face.

## Layout and chrome

- **The trimmed sheet.** On wide screens a fixed margin holds crop marks, registration targets on all four sides, the control strip, the proof date, the gripper edge and the slug line ("Sheet 2 of 8 / Projects"). It is decorative and `aria-hidden`; every fact in it is also on a page. The slug prints the site's address only when the build has a public one (`publicHost` in `lib/host.ts`): a build without `NEXT_PUBLIC_SITE_URL` falls back to a local dev URL, which is never printed (nor on the resume).
- **Header.** The registration mark and the name, sheets 2 to 5 (the current one underlined in the blue plate, 3:1 or better on both stocks; pink marks a hovered sheet), then Resume, ⌘K, the Plate view toggle and Customize. Below `lg` the nav drops to a second row.
- **Sheet strip.** On wide screens the top margin's colour bar is a nav (`site/sheet-strip.tsx`, "Sheets"): one patch per sheet, the current one solid; hover or focus names the sheet. The header nav, the footer, ⌘K and the skip link stay.
- **Inner sheets** (`components/sheet/`). Every page but home is an `InnerSheet`: a gripper rail on the left and the sheet to its right. The press stays on the title sheet (and the spoiled 404); an inner sheet leads with its own objects. The rail (sticky from `lg`) carries the folio (`sheet-folio.tsx`): the sheet number in two plates over its job, and the eight sheets imposed as one press sheet (`impose(8, 4)`: printer's spreads, the lower row head to head) with this one solid; then the previous and next sheet. Below `lg` the rail follows the page as the stepper alone. The head hosts the session canvas without drawing the press (a bare host: no pointer, no peel, no tilt; `pressShown` in `lib/scene/poses.ts` hides the press there), so the page's views go live from the first screen. Its head (`SheetHead`) is a printer's slug rule (sheet number, the job in print terms, the page's facts as a `dl`), the title in two plates across the full measure, and the lede hung from the right third. Parts of a sheet are titled on a rule (`SheetRule`). No page uses the shared `PageHeader` any more; home keeps its own title sheet.
- **Parts on rules.** Home and the inner sheets title their parts the same way (`SheetRule`): the title on a rule across the measure, a slug note naming the sheet it comes from. No page uses the shared `SectionHead` or `PageHeader`.
- **Footer.** The address large, the other sheets, RSS and socials, then the imprint: handle, printed in, typefaces, impressions (visitor count) and "Change edition".

## Pages

- **Home: the title sheet.** The slug rule every sheet has (Sheet 01 of 08 / Title sheet, the handle and place, and for a fine pointer the register), the headline in two plates sized so the bio and the links sit in the first view at 1440 by 900, the press with its callouts, the separations and the proof stamp; then its parts on rules: the press log, four signatures, the latest proof with the newest query.
- **Projects: the imposed sheet** (`projects/imposed-sheet.tsx`, `lib/imposition.ts`). The shared `ProjectList` (`ol#imposed[data-project-list]`) placed page by page on one press sheet, two up below `lg` and four up from it, every other row printed head to head (upside down) as a real imposition is, with folios, blank pages, trim and fold marks and a control strip. Pages are in the owner's order, which is the signature number every page uses. Hover or focus pulls a page into register. **Fold the sheet** (`aria-pressed`, remembered for the session) folds it into its signature, pages upright in reading order, each page travelling there through a view transition with motion on. A radio set masks the sheet by stamp. Below `lg` (two up) a page is too short for art behind its text, so the folio, initial (40px) and a 12px band of rules print in flow above the title and tagline, imposed and folded alike. The lede and Fig. 1 (the signatures view, on its bed) share a row beside the title, so the sheet starts on the first screen; the view lies spread while the sheet is imposed and gathers when it folds.
- **Project: separations** (`projects/separations.tsx`, `lib/separations.ts`). Beside the initial the proof prints the job's own plate: the project's stack set solid, a tool to a word, each in the ink it prints on (`[data-proof-type]`); P1 or P2 knocks the other plate's words back to a tenth. The project's text (`loadProjectShowcase`, never invented) as numbered notes, each marked with the plate its named tools print on (both when it names none or both). Inside each note every tool it names prints in its plate's ink, as a band of that ink under the word (`inkSegments` and `inkBlocks` in `lib/separations.ts`, rendered by `projects/inked-text.tsx`; the text is only cut, never changed). Radios P1, P2, P1 + P2 and Stamp (keys 1 to 4) show one plate, both, or the OK-to-print stamp, and move the exploded plates view; P1 or P2 keeps its own words solid and knocks the other plate's back to a 20% band in soft ink, so each key reads the same note differently. **Loupe** puts a linen tester over the proof: it opens on the control strip when that is on screen, else in the middle of the part of the proof that is, and keeps itself in view as it moves; drag it, or use the arrow keys (Shift for bigger steps); it magnifies a copy of the proof with its dot screen and reads out the patch under it in a live region. The copy is stripped of ids and of `data-scene-view`, so the scene never tracks its plates. Escape puts it away from anywhere (after a drag too) and returns focus to the button. A control strip of five patches carries real facts (P1 inks, P2 inks, both, the stamp, the year). Then the other signatures, with directional view transitions.
- **Experience (/work):** the press log, then a job ticket per run: a stub with boxed facts (run dates, run length, stock, press room) and the ticket body, by the delivery pile.
- **About: colophon and make-ready.** The bio set centred as a colophon, then the make-ready sheet: a drawdown per skill group whose P1, both and P2 bars are the group's real split, its inks listed under it, laid out on six columns by ink count (`lib/make-ready.ts`: a long group runs the width, short ones share a row, and the tins take what the last row leaves), so no drawdown sits beside an empty cell; imprint history (education, first impression and reprints); elsewhere on the press (the resume is the job ticket).
- **Now:** the P3 ink fountain across the row (Fig. 1) over a numbered key strip, then the make-ready slips clipped to the sheet, P3 marking what is current, each naming the fountain key it opens; then the log, one sheet per year with sticky year tabs. `/changelog` redirects to `/now#log`.
- **Ask:** the corrections sheet, with queries numbered `Query 014`. With none yet it is a blank corrections sheet: ruled lines, a pink margin rule, a caret in the margin, and a link to mark the first query.
- **Lab:** test sheets; each experiment runs on its own page. The stage holds `pauseScene()` from the moment it is going to run, before its canvas exists: a press frame drawn while the field settles also steps the stage's own R3F root outside its loop and froze the field half-settled (seen at 390), so the two never overlap. A lone test takes the whole sheet, its proof cropped wide. A test's page puts its tags in the head's slug rule so the stage fits the first screen at 1440 by 900; the lever and accent roller sit under it as Fig. 1. The particles print in the blue plate with pink flecks (`lab/use-accent.ts`): pink alone was too pale on the sheet.
- **Resume: the job ticket.** A ticket head (stock, inks, run) over the final print itself, one ink on a clean sheet in both themes, black on white in print (the head and the rail do not print).
- **404:** a spoiled sheet, printed far out of register, with every sheet listed.

## Motion and interaction

- **Registration** snaps with a slight overshoot (`--ease-snap`). Cards and job tickets register on hover or focus, faster (320ms) than the 600ms headline snap, and back out of register faster again (200ms, `--ease-exit`). Buttons press down to 0.97 on `:active`, except with motion off.
- **Cursor.** On fine pointers a registration target follows beside the native cursor. Its three plates catch up at different rates, so moving spreads them out of register; over a link they lock and a slug names what a click does. Touch never sees it; focus rings are untouched.
- **Page changes** feed the next sheet in from the gripper edge (View Transitions); the frame stays put.
- **Plate swap.** Flipping the theme (the toggle or Customize) pulls the new plate over the proof from the gripper edge, top first, in 320 ms while the old one holds (`lib/interaction/plate-swap.ts`, `[data-plate-swap]` in the styles); the plate voice sounds on the frame the wipe starts. With motion off it is a 160 ms crossfade.
- **Proof stamp.** The hero's stamp comes down once per session (sessionStorage, `home/stamp-in.tsx`), 250 ms after the hero paints, with the stamp voice on the frame it lands; later views show it stamped. With motion off it fades in.
- **Copied** appears beside Copy email with a small scale and leaves on opacity alone, without moving the page; the announcement is a separate live region.
- **A filed query** feeds onto the sheet top first (`.feed-in`); with motion off it fades in.
- **Peel release** springs back with the momentum of the let-go (`lib/scene/spring.ts`, slightly underdamped) instead of easing to rest.
- **Layout.** The press caption and the header's command hint (`Ctrl K` is wider than `⌘K`) keep their room before they appear, so neither shifts the page.
- **Proof dates** (`site/proof-date.tsx`) render on the client from the reader's clock, so a cached page never shows a stale day.
- **Print.** Every page prints as a plain proof: black text, the two-plate title the only colour, no figures, buttons or neighbour nav, links followed by their address. The print pins the multiply blend (a dark theme's screen blend would blank the plates) and sets 12mm by 14mm page margins.
- **Sound:** see below.
- **Motion off or reduced:** nothing moves or snaps; colour still changes.

## Sound: the pressroom at arm's length

On by default; nothing plays before the first click, which starts audio. Turning it back on in Customize plays the stamp. Every voice is synthesized through the shared engine (`lib/sound.ts`); the recipes and `voiceFor` live in `flavors/press/lib/sound/voices.ts`. Press owns the stamp, kept low (120 to 58 Hz) so Drawing Set's never reads the same.

| Voice         | Where it plays                                                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Platen kiss   | Link clicks (`ClickSound` in `site/deferred-layers.tsx`)                                                                                               |
| Rubber stamp  | Buttons, switches and radios; the copied email; the Customize preview                                                                                  |
| Register pins | A mouse or pen first pulling a `[data-register]` headline into register, once per page view and at most once per 1.5 s (`site/register-pins.tsx`)      |
| Sheet feed    | The press feeding a new sheet on a route change, a link or a peel turn alike, 60 ms late to land with the sheet-in view transition (`scene/world.tsx`) |
| Paper flex    | A loop while a mouse or pen peels the sheet, its level and pitch following drag speed; it stops on release (`scene/world.tsx`)                         |
| Plate swap    | The theme toggle (`data-voice="plate"`)                                                                                                                |

- `data-voice="<name>"` on a control picks a voice; `data-voice="none"` silences a control that sounds on its own event (the copy email stamps only once the copy lands).
- **Reduced motion:** event sounds stay; the paper flex does not play because no peel is drawn.
- **Touch:** UI clicks, the theme toggle included, are silent; the copied stamp and the sheet feed still play. No paper flex on touch.
- **Haptics:** touch taps buzz through the shared `TouchHaptics` (on by default, switch in Customize on coarse pointers).
- **Keyboard:** link activation is silent; buttons and switches keep their sound.
- **Hidden tab or sound off:** nothing plays, the loop stops and the context suspends.
- The sheet feed comes from the press itself, so it plays only while the 3D press is loaded (not on tier 0) and only when the scene route changes.

## 3D: the press

One persistent R3F scene through the shared session root (`lib/scene/session.tsx`), loader, store, clock and tiers.

- Two ink drums (pink over blue, a smooth ink film catching the key light) between bearer rings and side frames, grounded by a soft contact shadow, print a sheet that leaves the nip; the next sheet waits on the feed board.
- The sheet's texture is drawn on a canvas in the same overprint as the page, with the route's glyph and slug. Pointing at a headline or any `[data-scene-item]` pulls it into register.
- **The sheet prints what you point at** (`printFor` in `lib/scene/poses.ts`, from `data-scene-label` and `data-scene-weight`): a signature prints its initial, a run its number and the number again as a tally of bars, a group of inks its initial and a bar per ink, an item on press now and a query their numbers. The canvas redraws only when that content changes; registering is the shader's job.
- A route change feeds a new sheet out of the drums, on the routes that draw the press (home and the 404). Inner sheets draw no press, so the feed and its sound stay quiet there.
- Dragging peels the corner; peel it all the way and let go to turn to the next sheet. With motion off the peel never arms the turn. The same pages are always one link away.
- Idle: zero frames. The shared clock wakes only for the feed, the peel, the register and pointer movement.
- **Camera and callouts.** The live camera frames the press as the poster draws it (they share their numbers: `PRESS` in `lib/scene/poster-projection.ts`, which `scene/world.tsx` imports): drums level across the slot, the feed board behind and above, the sheet coming toward the reader, the press left of centre with the label column on the right. The callouts are DOM (`site/scene-callouts.tsx`, the poster's words): each frame the press draws, `placeCallouts` projects a point on each drum's face and on the printed sheet with the shared `projectToCss`, and sets a hairline leader from it to the column at x 444 of 560. They show only while the canvas is live and from `sm` up; the poster keeps its own. No frame runs for them on their own.
- **Social card.** Each project has its own Open Graph image (`projects/[slug]/opengraph-image.tsx`, `components/og/project-card.tsx`): the signature as a proof sheet, the name in two plates out of register, the stamp, and a control strip whose patches are the project's real P1, both and P2 inks.
- **⌘K.** The results list fades its last rows under the hints instead of cutting one mid-row; its bottom padding lets the last row scroll clear.
- Fallback: `ScenePoster` draws the press in SVG as the live camera first sees it on that route: `projectPress` (`lib/scene/poster-projection.ts`, no three.js) projects the drums, frames, feed board and the sheet, peeled and turned by the route's pose, through the same camera, and maps the print (glyph, yellow block, bars, slug) onto the sheet with the sheet's local mapping at each part. Its callouts use the live anchors. A unit test checks the projection against three.js. It is the poster until WebGL is ready and the permanent scene on tier 0, and the swap to the live press changes the light, not the picture.

### The press's other objects: tracked views

The press is view 0 of one fixed viewport canvas (`createSessionScene` in viewport mode, `scene-root.tsx`). Every other press object is a tracked view of the same canvas: a `ViewSlot` placeholder on the page (`components/scene/view-slot.tsx`, `data-scene-view`, `aria-hidden`, hidden in print) holds its box from the server with an SVG poster (`view-posters.tsx`), and the lazy chunk draws `pressViews[id]` into it (`components/scene/views/`). The ids and each view's facts (`data-view` JSON, from the page's own data) are in `lib/scene/views.ts`, which has no three.js.

- Each view is a factory (`PressView` in `views/kit.tsx`): its own camera fitted to the placeholder, the page's inks as shared materials that follow the theme, damped values that kick one more frame only while they move. Views never settle the clock; the press does. No text in any geometry.
- They answer the page's `data-scene-item` hovers and its `[data-scene-section]` progress, the same signals the press reads. With motion off each rests in a static pose (a hovered item is marked in ink instead of lifted where lifting was the cue).
- At most four live views a page, the press included (the set B pages carry three); a placeholder past the cap keeps its poster, which is also the whole element on tier 0.

| Page     | View                                                                                                                                                                                                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home     | A linen tester over the separations' swatches: it slides to the row you point at and shows that plate's dot screen (the rosette for P1 + P2)                                                                                                                              |
| Home     | A rubber stamp beside the proof stamp: it comes down once a session and again, with the stamp voice, when clicked                                                                                                                                                         |
| Projects | The signatures by the title, solid for featured and tint for the rest: spread while the sheet is imposed, gathered into a book block when it is folded (`press:fold`); pointing at a page lifts its own                                                                   |
| Work     | A brayer on the press log's month axis (`lg`, captioned Fig. 1 beside it): pointing at a run rolls it from the run's first month to its last, the ink film laid flat on the axis under those months (yellow for the run on press)                                         |
| Work     | The delivery pile by the job tickets: a sheet per run as thick as the run was long; a pointer follows the reading down; the pointed-at ticket's sheet fans out                                                                                                            |
| Now      | The P3 ink fountain across the row: a duct of yellow, one step per current item, a key per slip over the numbered strip (`lib/fountain.ts`); pointing at or focusing a slip opens its key and lets a ribbon of ink down to the roller                                     |
| Now      | One sheet per year beside the log (wide screens), fanning open as the log is read; it never closes on the way back up                                                                                                                                                     |
| Project  | The plates exploded in the proof: P1, P2 and the composite apart until the section is read, then in register; choosing P1 or P2 (radio or key, `press:plate`) or pointing at a plate chip pulls it forward                                                                |
| About    | Ink tins by "Inks on hand", one per skill group, its lid striped in the plate most of the group prints on; pointing at a group lifts and tips its lid                                                                                                                     |
| About    | Bound volumes by Education, one spine per entry; pointing at an entry pulls its book out                                                                                                                                                                                  |
| Resume   | A guillotine over a trimmed stack by the print button: the blade lowers a third on hover and falls (80ms) before the print dialog opens                                                                                                                                   |
| Ask      | A pin board of flags over the feed, blue for answered and pink for waiting; pointing at a query raises its flag                                                                                                                                                           |
| Query    | The corrected sheet in the header (a caret and a line; blue strike-through once the author has answered) and a loupe in the margin that follows the pointer down the thread                                                                                               |
| Test     | A start lever that throws while the stage runs, and a roller inked in the accent that rolls once per accent change. The stage owns its own WebGL context: it holds `pauseScene()` while live, so these two rest as posters (frames 0) until it is paused or on its poster |
| Owner    | A chase locked by two quoins (they tighten on sign-in, loosen with a short shake on an error) and a three-ring registration target that spreads with typing and registers on sign-in; both read `data-owner-state` on the form                                            |
| 404      | A crumpled sheet to flick (mouse or pen) or tap (touch) into a bin, which makes the spoiled press print the next sheet; five registration targets over the sheet list, the nearest registering when you point at a sheet                                                  |

**Inspect controls (zoom and 360°), reviewed and not wired** (`lib/scene/inspect.ts`, recipe in `docs/guides/m2-scene-spec.md`, "Inspect controls"). The press in the hero keeps its drag: pulling the sheet is the peel (cursor "Peel", `input.dragX/dragY`), so inspect would replace the edition's signature gesture; giving the press a turn needs an owner decision (for example a modifier or two-finger turn). The exploded plates (a 160px strip), ink tins (48 by 160px), chase (128 by 112px), lever (96 by 80px) and guillotine are too small for a drag, a zoom and a hint, and their placeholders are `pointer-events-none`. The rest (stamp, accent roller, flags, targets, signatures, years) are small or strip-shaped.

**Fewer, grounded props.** The Lab rack and colour bar, the Resume's folded sheet and the Ask in-tray were cut: they floated in blank bands and read as placeholders. The small views that stay off the press's own pages sit in a `PlateFig` (`print/plate-fig.tsx`): a bed with a ground rule and a contact shadow, the caption in a fixed 10rem column (under it in a margin column).

**Not built:** the books' `PresentationControls` shelf turn (the inspect controls replace it) and a flag board on the paginated `/ask/page/[page]` pages (they have no press slot).

## Shared code this edition added or uses

- Added: `lib/command/standard-actions.ts` and `components/semantic/command/use-command-dialog.ts` (the ⌘K controller, also used by Field Survey), `lib/scene/session.tsx` and `components/semantic/scene/scene-monitor.tsx` (the one-canvas R3F root and the tier step-down), `lib/prefs/theme-color.ts` (browser chrome follows the resolved theme, for every edition), and `monthIndex` in `lib/format.ts` (also used by Field Survey and Timetable).
- Uses, from Field Survey: `lib/prefs/standard.ts`, `lib/scene/colors.ts`, `use-hash-open`, `use-idle-ready`, `cursorLabel` from `cursor-follow`, and the shared `animated-count`.

## Print

The resume prints on one A4 or Letter page with no type under 8pt, light in either theme, and shows the site address only when it is a public host. `e2e/contract-print.spec.ts` checks it.
