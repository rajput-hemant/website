# Timetable

Last verified: 2026-12-25 on `lane/orig-round7-o1` (round seven: the phone indicator hangs under the name, stops are named for their part in the ride, the calling points light as the text names them).

The Timetable edition (registry id `timetable`) presents the portfolio as a transit network. The roles overlap, several ran at once, and a couple handed over in the same month. Transit information design (Vignelli, SBB, NS) exists to make overlapping schedules readable at a glance. Every device on the page carries a real fact from the data.

| Transit convention  | Carries                                              |
| ------------------- | ---------------------------------------------------- |
| Line and its colour | One role, newest first                               |
| Interchange         | A joint start, or a role that continued into another |
| You are here        | Today, on the current role                           |
| Platform number     | Page order: 0 home, 1 projects ... 7 resume          |
| Departures board    | The project index                                    |
| Calling at          | A project's stack                                    |
| Service updates     | Now and the changelog                                |
| Information desk    | /ask; answers are posted as notices                  |

## Tokens (`flavors/timetable/styles.css`)

- **Day:** enamel white `#f3f5f6`. **Night:** concourse `#0f1316`. The day values are the `@theme` defaults; the night values are a `[data-theme="dark"]` override (set before paint by the pre-paint script), with a `prefers-color-scheme: dark` fallback when no `data-theme` is set.
- **Always dark:** the sign band (`sign`) and the departures board (`board`, `cell`, `flap`), in both themes.
- **Signal yellow** `#ffc20e` means "you are here", "delayed" and focus on dark surfaces. It never sets text on white. Focus on light surfaces is blue `#0a5eb0`.
- **Line colours** `--color-line-1..6` go to roles newest first. Each has a day and a night value. The project map adds `--color-line-7` and `-8`, so its lines never repeat a colour (`MAP_COLOURS`).
- There is no accent picker, because yellow and the line colours carry meaning.

## Type

- **Overpass** (Highway Gothic lineage) for display and text, 800 for headings with tight tracking.
- **Overpass Mono** for flap cells, times, platform numbers and table heads.
- Both are preloaded: two preloads, well under the font budget.

## Layout and chrome

- **Sign band header.** Sticky, black in both themes: the yellow `HR` mark and the name, the platform nav (numbered plates; the current plate is lit yellow), then Resume, ⌘K and Customize. Below `lg`, the nav becomes a second row of four equal platforms.
- **Canopy (`components/site/furniture.tsx`).** Each page opens under a platform canopy: the platform block (the number in a big enamel square) on the canopy beam with the kicker, then, at `lg`, the h1, the lede and the facts in one timetable row on the left with the indicator hanging from the beam on the right (24rem, the `mini` aspect). Below `lg` it is one column: on a tablet the indicator hangs above the h1; on a phone (below `sm`) the beam has no room for a legible board, so it hangs under the h1 and lede at full width, above the facts row. The indicator hangs only where its board reads the page (`indicatorShown` in `lib/scene/poses.ts`): home, Projects and Experience (where it docks beside the map and reads the station or line pointed at), the owner's board and the 404. Every other platform (a project, About, Now, Ask and its threads, Lab and a test, Resume) leads with its own object; its canopy is title, lede and facts across the measure, and only hosts the session canvas (a bare host: no pointer, swing or tilt) for that page's views. The canopy is short enough that each page's subject (the map, the strip map, the ticket) is on the first screen at 1440 by 900; on About, Now, Ask and Lab the first object follows the facts row at a short gap (`mt-[clamp(2.5rem,…,3.5rem)]`, not `mt-section`), so no empty band sits between them. The generic PageHeader and SectionHead are gone.
- **Fascia.** A section sign is full width, or, at `lg`, short of a fixed 18rem column for what stands beside it (a link, a clock, a pylon), so the signs on a page end on one of two lines.
- **Fascia.** Sections are headed by an enamel fascia sign in the sign band's colours, with an arrow pictogram (or the platform number) in a yellow end panel. A plain note is printed on the sign; a link or a small 3D object stands beside it on the page's ground. `PlatformSection` is a section headed by its fascia.
- **Wayfinding.** Beside the name on the sign band, the current platform's number in a white block lowers a hanging directory sign (`platform-sign.tsx`) listing every page as a platform, with an arrow pointing the way (left for lower numbers, right for higher); Escape, a click outside or a new page raises it. Each canopy's beam ends in arrow pictograms to the platforms either side.
- **The indicator as the page transition** (`flap-departure.tsx`, deferred). A plain left click on a link inside the site turns the live indicator to the destination (the link's scene label, else the destination platform's board), and 160 ms later (`DEPARTURE_MS`) the router pushes the page with the link's `data-transition` direction. Only while the indicator is live, in view and motion is on, and not for a reader moving quickly: a click while a departure is pending, or within 1.5s of the last one (`QUICK_MS`, `holdsForFlap`), goes straight through. Otherwise links behave as before.
- **Footer.** The availability line, platforms 5 to 7 plus RSS, and contact. The small print holds the handle, "Timetable valid from" (the first project year), the passenger count and "Change edition".

## Pages

- **Home:** the concourse hero (the headline is the h1, the bio, "See the departures" and "Ask a question"), the experience network, the four selected departures, then service updates and the latest desk notice.
- **Projects: the network.** A schematic network map (`lib/project-network.ts`, below): each shared technology is a coloured line, each project a station, and a project on several lines an interchange pill. On a frame too narrow for the whole map it opens at 0.8 scale (never smaller) at its left edge, where the lines' roundels are, when the network's interchanges are on screen from there, else centred on them (`openAt`, `mapFocusX`); the frame is at least 320px tall, and a map wider than its frame fades at both edges with a "Drag" cue. Each line has its own colour and a roundel with its initial, or two letters where initials clash ("TS", "TJ"; `lineCodes`). Pan and zoom run on the shared `usePanZoom` (drag, Ctrl or Cmd plus wheel, pinch, and on the focused map the arrow keys, `+`, `-` and `0`), plus zoom and fit buttons. Pointing at or tabbing to a station shows its card under the map (the lines calling there and where to change; below `lg`, a focused station's card docks to the bottom of the viewport so it stays on screen); a focused station off screen is panned into the frame, and the zoom buttons zoom about the chosen station (`zoomAround`) and pan it back in. The stations are real links in an `<ol>`, positioned over the aria-hidden SVG of the lines. A "Network map / Departures" switch (a radiogroup; the arrow keys move it) swaps the map for the full departures board, which keeps its platform filter and legend. It writes the view into the address with `history.replaceState` (`#departures`, or no hash for the map), and `#departures` or any `#platform=` link opens the board. Without JS the map scrolls sideways in its frame and every station is still a link. Status maps to Boarding (active), On time (maintained), Delayed (in progress) and Cancelled (archived).
- **Project: the ride.** The canopy (departure year, the line, status, the live and source links), then the sticky in-car strip map under the sign band: one stop per section from `loadProjectShowcase` (a section's heading; without one, a name for its part in the ride, never a cut-off sentence: the first is "Boarding", one that names at least two of the project's own stack is "The stack", any other "Down the line"; `lib/stop-names.ts`), plus the terminus. Stop names wrap to two lines rather than truncating, the first and last aligned to the strip's ends; on phones, where the strip has no labels, a "Next stop" line under it names the next stop (also the `aria-live` announcement). The train marker (moved by a transform on a track-wide box, so its run is never a layout shift; the same on the Experience line diagram) and the line's colour fill ride along with `useSectionProgress`, the current stop is lit, and the next-stop indicator flips (split-flap, `flapTo`) at each stop. Sections read as stops on the line, and the stack is the calling pattern, sticky beside the ride at `lg`: each stop lights at the word in the case study that first names it (`callingPoints`, `calledAt`; whole-word, case ignored, in reading order with `useSectionProgress`), the one named last carries a "Calling" flag and the bogie runs to it, and at the end of the ride every stop is called at (a stop the text never names lights only then). Only colours change, so nothing shifts. The end of the line is an interchange to the next project (naming the line they share, if any) with an arrow pictogram back to the previous one.
- **Transitions.** The network, the stations and the change at the end of the line pass `forwardTypes()` or `backTypes()`, and both pages wrap their content in `DirectionalTransition`: forward pulls the page out to the left and the next arrives from the right, back runs the other way (`tt-forward`, `tt-back` in styles.css). The indicator, named `scene`, stays put and flaps to the new page's board. Reduced motion or the motion switch swaps pages instantly.
- **Experience (/work):** the network map, then the line guides between a sticky vertical line diagram (`components/work/line-diagram.tsx`: every role a station in its line's colour, the train riding down with `useSectionProgress`, stations as in-page links) and the docked indicator. One line guide per role: roundel, service dates, length, where it runs, the note, the body, highlights as stops on the line, and "change here" notes.
- **About:** the passenger's ticket (`components/about/ticket.tsx`: passenger, class from the headline, from, valid from the first role, the bio as the conditions of travel, a stub with the 3D ticket that "Punch the ticket" punches, each punch leaving a hole in a row of six on the stub and the button reading "Punched n of 6" (`about/punch-button.tsx`; a full row starts again, as the 3D ticket does); card stock in both themes, tilting toward a fine pointer), the skills as a staff roster table (shift, duty, the skills on shift, count) with the pylon, education as previous stations on a line, then the information desk.
- **Now:** a service-status board (the now items as lines in service on the dark board, the station clock in its heading strip), then service updates grouped by year, with a category filter. `/changelog` redirects to `/now#log`.
- **Ask:** a ticket window: the booth sign (Window 1, a split-flap "now serving" counter with the next notice number), the composer behind the glass and the counter ledge, how the window works, and notices numbered `Notice 014`. Answers from the desk are set on the dark sign.
- **Lab:** the yard: the turntable, then a main line down the left with each experiment on a siding that turns off it and ends at a buffer stop. Each experiment runs on its own page.
- **Resume:** a pocket timetable: a cover in the sign band's colours (platform 7, valid from the first role's year), the roles and projects as timetable tables (departs, arrives, the service and its calling points), still one printed page, black on white on paper.
- **404:** the network's empty state: the canopy reads "Not in service", a line runs past every platform (each a station link), and "you are here" sits on a disused spur ending at the 3D buffer stop.

## The network map (`lib/network.ts`, tested)

`buildNetwork(roles, today)` lays out the roles on a true month axis:

- Tracks are assigned greedily by start month. A role that `continuedInto` another hands its successor the free track nearest its own, so the change is a short diagonal.
- The newest track sits at the top.
- Interchanges are joint departures (fresh lines starting in the same month) and changes (continuations).
- `peak` is the most lines in service at once, over its first run of months. The section head states it.
- `events` feeds the mobile line diagram: one evenly spaced station per start, end, change and "you are here".

The map is aria-hidden SVG. The line key under it, an ordered list of every role, is the real content, so the home contract (links to /work, names every company) holds.

## The project network (`lib/project-network.ts`, tested)

`buildProjectNetwork(projects)` (catalog order in) lays the projects out as lines:

- Every technology two or more projects share is a line; technologies with exactly the same stations run as one line named after the first (Next.js with Tailwind CSS). A project that shares nothing gets a short line of its own named after its first technology.
- Columns sort by membership of the shared lines, biggest first, which keeps nested sets side by side; catalog order breaks ties.
- Rows are first fit, leaving a free column between runs that share a row, and two lines on one row never share a colour.
- `sharedStack(a, b)` names the line two projects share, for the change at the end of a project page.

The map's geometry (`components/projects/project-map.tsx`) labels a station under its lowest line unless another line runs just below it. Each line's roundel carries its `code`.

## Motion

- **Flaps.** `FlapText` renders characters in flap cells, with the words as real text beside them. `FlapRiffle` (deferred) turns each board up its drum once, when it first scrolls into view: each cell walks the real drum order (`stepToward` in `lib/board.ts`, shared with the 3D modules) for at most 8 flaps (`riffle` on `FlapText`), at the module's 55ms a flap and 22ms per column. One animation frame loop (`motion/riffle.ts`) runs every board and stops when the last cell lands; cells rewrite their own text node, so page observers never hear a step.
- **Counts.** The projects board count is a flap board: a filter turns it to the new count with `flapTo`, and rows a filter brings back riffle (at most 6). "Copied" lands on six flaps in under 300ms.
- **Lines** draw in (`data-draw`), and "you are here" pulses slowly. Hovering a line or its key entry lights it on the indicator; on the network map the other lines' strokes step back (to a third by day, a half at night, so a dark line stays visible on the dark board) while their names and dates stay readable, and on a line guide the active line thickens and a signal dot slides to its end.
- **Overlays.** ⌘K opened from the keyboard appears at once, without its enter animation. Popovers scale from their anchor and leave faster (160ms) than they arrive.
- **Platform plates** press to 0.94 under the finger (120ms, `--ease-flick`, behind `motion:`); the plate and its row are one link, so the whole target answers. The header's command hint reserves the width of `Ctrl K`, so the server's `⌘K` swapping on hydration moves nothing.
- **Page transitions** slide content in from the right; the sign band and the indicator stay put.
- **Pointer.** On a fine pointer a 16px signal lamp (a yellow ring with a lit centre, `interaction/cursor.tsx`) trails beside the native cursor; over anything clickable the centre goes out, the ring grows and a small sign plate names what a click does. Its frame loop runs only while it catches up.
- **Reduced motion:** nothing turns, pulses or swings; opacity and colour changes stay. Everything is correct from first paint.
- **Fonts.** Overpass and Overpass Mono keep next/font's generated fallback: measured CLS is 0.0005 or less on every route at 1440 and 390 (the flap cells and platform plates have fixed boxes), so no stand-ins are declared (unlike Minimal and Drawing Set).

## 3D: the split-flap indicator

One persistent R3F scene: a hanging departure indicator on two rods. The loader, store, clock, tiers and DOM contract are the shared ones (`components/semantic/scene`, `lib/scene`), and so is the session root: `scene-root.tsx` is one `createSessionScene` call in viewport mode, so the indicator is view 0 of one fixed, `aria-hidden` canvas at z-10 (over the page, under the dock and tilt button at z-20 and the sign band at z-30) that stays mounted across navigations. It uses the viewport defaults (DPR 1 at T1, up to 1.25 at T2; DPR 1 and no MSAA below 768px) and the shared `SceneMonitor`.

- **Modules:** 12 on the top row and 16 on the bottom, on a glyph atlas drawn in Overpass Mono. Blank comes first on each drum, then A-Z, 0-9 and punctuation, plus a yellow-printed copy. `lib/board.ts` fits text to the drum and to the cell counts (`composeBoard`, tested). The bottom row can carry a yellow status tag.
- **Draw calls:** all 28 modules are 3 draw calls (instanced top halves, bottom halves and falling flaps, in one shader). The housing, face, stripe and rods add 4, and a route object at most 6 more.
- **Flips:** each module turns one drum step every 55ms, in real drum order, staggered by column. With motion off, it places the text directly.
- **Route states** (`lib/scene/poses.ts`): each route has a yaw, pitch, fit, painted platform plate and resting board, and optionally `mini` or an `extra` object; `poseFrame` widens the camera frame (and the poster) to hold it. A page can override the board with `data-scene-board` (for example, home reads the current role). Pointing at any `[data-scene-item]` with a `data-scene-label` turns the board to it, and `data-scene-line` tints the housing stripe with that role's colour. On /work, scroll scrubs the roles.
- **Mini boards.** `/ask/[slug]` (`NOTICE 014`), the earlier-notice pages (`PAGE 2  OF 5`) and `/lab/[slug]` (`EXP 01 LIVE`) hang a short housing with the top row only (`composeMini`: text left, tag right in yellow). `/lab/[slug]` keeps it as a drawing (`live={false}`), because its stage runs its own WebGL canvas.
- **Objects beside the indicator** (`scene/extras.ts`, one per route, at most 6 draw calls): a padlock on /owner whose shackle opens once the owner is signed in (the header sets `OWNER_ON_BOARD`). The clock, beacon and leaflet extras for /now, /lab and /resume stay in the code but are no longer drawn: those pages no longer hang the indicator.
- **Dock on /work.** The dock target has the mini slot's 16:7 aspect, so the board fits it as it fits its slot (a 16:10 box cropped its sides). `PageHeader dock` lets the slot's contents move into the sticky `SceneDockTarget` beside the line guides (at `lg`, fixed to the target's box) once the header slot has scrolled under the sign band, so the scrub stays in view. The slot keeps its box, so nothing shifts.
- **Ask:** after a visitor sends a notice (`emit({ type: "ask:sent" })`), the board reads `NOTICE RCVD / AWAITING REVIEW / HELD` for 6 seconds.
- **Interaction:** the mouse leans the sign. A drag swings it on its rods and springs back, and letting go rings the rods, pitched by the release speed (on touch too, where the drag is horizontal only). The edition passes this as the session's `bindInput` (`scene/input.ts`, tested). On touch, "Tilt to swing" turns on device tilt.
- **In-page views** (`scene/views/`, docs/guides/m2-scene-spec.md "Viewport mode"). Beyond the indicator, pages mark boxes with `SceneView` (`site/scene-view.tsx`: `data-scene-view="<id>"`, `aria-hidden`, hidden in print, holding its own size so CLS stays 0, with an SVG poster from `site/view-posters.tsx` where one is needed). The session draws each as a drei `View` on the same fixed canvas, at most 4 views a page with the slot. Each object is a plain factory over its placeholder (`kit.tsx`: `sceneView`, `ViewObject` with one root group, its own camera, a frame step that reports whether it still moves, and `bind` for DOM, store and theme listeners). Pointer input on a placeholder is bound from the view code; hover of page items comes from the shared `hovered`/`active`. Lettering on a view is printed from the indicator's flap atlas (`glyphs.ts`), never with canvas text.
  - **Home:** a "you are here" totem (a yellow disc on an ink post) stands on the map's here marker and leans toward the line pointed at, in the map's own viewBox units (the map writes its line corners onto the placeholder). A station clock beside "Service updates" (`clock-face.ts`, shared with /now) jumps its minute hand once a minute; pointing at it plays one 1.5s sweep of the seconds hand.
  - **/projects:** a three-aspect signal head beside the legend lights the status of the row pointed at (green on time, yellow delayed, red cancelled). The board's count is the DOM split-flap only: a 3D count laid over it hid the number when the board was shown after load.
  - **/work:** a three-car train runs along the active role's line on the map as the guides are read, and goes to the line whose key entry is pointed at; the active line's roundel hangs under the docked indicator and turns over to the next line's colour, spinning once when pointed at.
  - **/projects/[slug]:** a bogie runs down the calling pattern's rail to the stop the case study named last (the list's `data-ride-at`, watched with a MutationObserver that kicks the clock).
  - **/about:** on the ticket's stub, an Edmondson card ticket (192px wide) printed from the flap atlas in the ticket's ink with its class, the stub's number (`data-ticket-no`) and its route; it lifts 4 degrees when it or "Punch the ticket" is pointed at, and each punch takes a hole and drops the chad. A four-faced wayfinding pylon (plates 4A to 4D, 80 by 160px) turns to the section in view and spins on a spring when dragged.
  - **/now:** a year drum beside the year links rolls to the year in view; clicking it follows that year's anchor.
  - **/ask:** an "i" sign hangs above "How the desk works", leans toward the pointer and turns once on `ask:sent` with the chime.
  - **/lab:** a railway turntable turns its deck to face the card pointed at; a drag spins it.
  - **/owner:** a three-lever signal-box frame (desktop only); a drag throws a lever, and a successful sign-in pulls the "clear" lever.
  - **404:** a buffer stop under the hero slot; drag the carriage into it for a bounce and a clunk (`playSceneVoice`), and its red tail lamp glows when pointed at.
  - **Fewer, larger objects.** The station totem on the project map, the milestone posts on /about, the ticket validator on /ask and the ticket printer on /resume were cut: at 12 to 60px they read as specks, not interface. The ticket left the project page (it was a blank slab there) for About's stub, with print.
  - **Night.** Every view's light (`kit.tsx` `lights`) has a rim from above and behind that catches top edges; the indicator has a lighter enamel edge behind its housing (`--color-housing-edge`, the housing colour by day); the pylon's enamel follows `--color-housing`, and the turntable's deck `--color-deck`, both lighter at night.
  - **Inspect (zoom and 360 degrees), reviewed and not wired:** the pylon (80 by 160px) and the turntable (112px tall) already turn on their own drag, the ticket (192 by 112px), the "i" sign (96px tall) are too small for a drag, a zoom and a hint (a zoomed object is clipped by its view's box), and the indicator itself keeps its swing and rod ring. Each view is one root group with its own camera, so a larger slot could take `createInspect` through `ViewObject.bind` and a wrapper group. The rest are strips, counters or movements.
  - **Phone:** views that need a drag keep `touch-pan-y`; the levers are hidden below `md`. The rod ring still sounds on touch (a horizontal swing released at speed, `scene/input.ts`).
- **Housing lettering.** The platform plate and handle on the indicator's face are two runs of flap-atlas glyphs in one mesh (`createPlate` in `world.tsx`), re-laid when the route changes; there is no canvas text of its own, only the atlas.
- **Idle:** zero frames. The clock wakes only for flips, springs, tweens, scroll and pointer movement, plus one frame a minute for the /now clock while it is on screen.
- **Fallback:** `ScenePoster` draws the same indicator and board in SVG. It is the poster before WebGL is ready, and the permanent fallback on T0.

## Sound: station acoustics (`lib/sound/voices.ts`, tested)

On by default; nothing plays before the first click. Every voice is synthesized by the shared engine (`lib/sound.ts`); there are no samples. The recipes and the click mapping live in `flavors/timetable/lib/sound/voices.ts`, the flutter scheduling in `lib/sound/flutter.ts`.

| Voice           | Where it plays                                                                                                                         | Recipe                                                                                                                                                 |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Flap flutter    | Each 3D flap step (`world.tsx`, every `m.cur = m.next`)                                                                                | 5ms noise grain, bandpass 3.2kHz (±8% per grain) Q 3.5, gain 0.035 (±20%). Pooled: at most 40 a second, 16ms apart, 3 a frame.                         |
| Seat            | A turning board comes to rest                                                                                                          | 5ms noise, lowpass 900Hz, gain 0.05, on its own budget.                                                                                                |
| Riffle          | The first audible `[data-flap]` riffle on each page (one grain per cell step), only while it is on screen, and the board count's flips | The flutter at half gain.                                                                                                                              |
| Enamel tap      | Platform links at full gain, every other link at 0.6                                                                                   | 1850Hz plus 4420Hz sines (0.4), 45ms, gain 0.09.                                                                                                       |
| Validator clunk | Buttons, `.press` controls (including `asChild` links), the sound-on preview                                                           | Sine 150 to 85Hz over 70ms plus 8ms of noise lowpassed at 1.2kHz, gain 0.12.                                                                           |
| Relay           | Switches and segmented controls                                                                                                        | Two 6ms squares through a 2kHz lowpass, 14ms apart: 1400 then 1700Hz for on, the reverse for off, gain 0.06. The option already chosen stays quiet.    |
| Station chime   | Ask sent, owner reply posted, email copied (success only)                                                                              | E5 then C5, 200ms apart, each a sine plus its second harmonic at 0.18, 450ms decay, gain 0.08. Has its own budget, so the send click never starves it. |
| Rod ring        | Releasing a sign drag past 60px                                                                                                        | 2400Hz plus 3310Hz sines, 140ms, gain 0.03; pitch 0.9x at rest to 1.1x at 2px/ms release speed.                                                        |

- **Click mapping.** `ClickSound` gets `voiceFor`. It hears the click in the capture phase, so a switch's `aria-checked` still holds the old state: `false` plays relay on. `data-voice="<name>"` picks a voice by name and `data-voice="none"` silences a control. The ⌘K trigger and everything inside the menu stay silent.
- **Hit areas.** A labelled `Switch` and each `SegmentedControl` option stretch the Base UI root over the whole row, so a click on the text lands on the `role=switch`/`role=radio` element (a label click would otherwise go to the hidden input and stay silent).
- **Reduced motion.** Click sounds stay. The flaps don't turn, so a board change plays one seat instead of the flutter, and riffles (which don't run) make no sound.
- **Guards.** Scene sounds (flutter, seat, riffle, ring) check `isSoundOn()`, `document.hidden` and `navigator.userActivation.hasBeenActive`, so a board flipping on page load never tries to start audio. Touch UI clicks are silent; the chime still plays on touch.

## Preferences (`hr.tt.prefs`)

- **Theme:** day, night or auto.
- **Motion.**
- **3D sign:** auto, low or off.
- **Sound.** Station acoustics, on by default (see Sound).
- **Haptics:** on by default, shown on coarse pointers only; the shared `TouchHaptics` in `deferred-layers.tsx`.
- **Link previews.**

## Print

The resume prints on one A4 or Letter page with no type under 8pt, light in either theme, and shows the site address only when it is a public host. `e2e/contract-print.spec.ts` checks it.

A project page prints in the day ink from either theme: the dark tokens apply to screens only, links print as words and addresses, and the platform arrows stay off paper.
