# Fiducial

Last updated: 2026-12-23.

The Fiducial edition (registry id `fiducial`) sets the whole portfolio as one frame from an archive of bubble chamber film, the kind scanned on lit tables in the 1960s and 70s: black tracks of bubbles on the pale, lit liquid, fiducial crosses etched on the glass, the roll and frame numbers along the film's edge and the scanners' red grease pencil. Every project is an event on the plate: a vertex where a beam particle struck and tracks fan out, curling in the magnetic field. The visitor's pointer bends that field. The page around it is quiet and editorial: a book serif and a typewriter mono.

| Fiducial convention | Carries                                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------ |
| Event               | One per project, numbered in catalogue order (`01`), circled beside its own vertex                           |
| Vertex              | Placed in time along the beam: earliest first, left to right (wide) or top to bottom (tall)                  |
| Prongs              | `2 x ceil(stack / 3)`, between 2 and 6: always even, as charge is kept (two more positives than negatives)   |
| V                   | A featured project also throws a neutral that decays in flight into a V                                      |
| Regime              | Status: active runs fast and stiff, in progress has one track stopping, maintained curves, archived spirals  |
| Angles, momenta     | From the slug hash: every event is always drawn the same                                                     |
| Selection           | A row of the scanning log rings its vertex; focusing it (or clicking a circled figure) flies the table to it |
| Parts               | The plate, The events, Chronology, Studies, Biography, In the studio, Correspondence, Curriculum vitae       |

## The model (`flavors/fiducial/lib/chamber`)

Pure, deterministic and tested (`lib/__tests__/chamber.test.ts`); the poster, the labels, the key glyphs, the picker tile and the scene all read the same model.

- `hash.ts`: FNV-1a and mulberry32.
- `events.ts`: a project to an event (regime, prongs, V, seed); `topology` ("4-prong + V") and `topologyInWords`.
- `frame.ts`: two plate shapes, wide (2:1 from 768 px) and tall (4:5), each with its camera distance, the window cut in the chamber body, the glasses' depths and the band vertices may use. `project` sees a chamber point from a camera slid to (cx, cy) with an off-axis frustum, so the z = 0 plane (where every vertex lies) never moves; only depth drifts.
- `layout.ts`: vertices in time order along the beam, alternated across it, pushed apart over up to 120 rounds and clamped to the safe band.
- `tracks.ts`: the stepping. A charged track turns at `q B / p` per unit of path and loses momentum as it goes, so a slow one winds into a spiral; its dip carries it along the field, so a spiral is a helix running into the chamber's depth. Fixed 128 points per track, written into a preallocated `Float32Array` (xyz and path length, then ionisation and alive). The pointer's bend is a gaussian gain on the field.
- `model.ts`: `chamberModel(sources, shape)`: passing beams and their delta rays, each event's beam (stepped back from the vertex, so it always meets it), prongs, slow electrons, V and delta ray, then the fiducial crosses on the back and front glass. `encodeBoard`/`decodeBoard` for the scene store, `eventItem` and `figureOf`.
- `drawing.ts`: the static plate: every track at rest, projected, simplified (Douglas-Peucker) and drawn as a chain of bubbles; the window; and the labels. `placeLabels` sets each circled figure 0.95em clear of its vertex in one of eight directions, preferring behind it (the tracks fan forward, so only the beam comes in from there); a figure may not touch another figure, any vertex or the window's edge, and avoids track points where it can, over three passes. Tested for no overlaps, no covered vertex, inside the window and nearest to its own vertex, for the sample projects and for one, two and twelve events in both shapes. `pencilRing` draws the scanner's loop (stroked in drawing units: a non-scaling stroke with `pathLength` is dashed on screen in Chromium and the loop came out cut short); `eventGlyph` draws one event alone for the key.
- `reconstruction.ts`: one event reconstructed for its page (`reconstruct`): stepped from a vertex at the origin, every charged track kept with its points in the chamber, and fitted, from every camera the reader can take along the base (up to 2.4 units either way), into one 1000 x 640 frame; each view's labels are spread clear of each other. The momentum, radius and range it keeps are drawing inputs (bubble density); the page prints none of them. Tested in `lib/__tests__/reconstruction.test.ts`.
- `readouts.ts`: what the project page reads off the picture, from the project's own content only (`readoutsFor`): one readout per story track (the project's sections, dealt over its prongs in order), the tools (its stack; the prongs no section runs along are lit there), the beam (its year and status) and, for a featured project, the V (its published links). `readoutOfTrack` maps each track label to its readout, for the drawing and the live scene. Tested in `lib/__tests__/readouts.test.ts`.
- `recon-view.ts`: the projection alone (`viewPoint`, `viewPath`, `tipOf`, `farthestPoint`, `spreadTips`, `leaderPath`), with no imports, so the page's script redraws the tracks as the camera slides without bundling the model. A label sits past its track's furthest point (a spiral's outer turn, not inside its curl); labels nearer than 46 drawing units are pushed apart and get a short leader. Tested to draw the same paths as the server.
- `recon-live.ts`: the reconstruction's live state (orbit and lit readout), written by the page and read by the scene, with no imports.
- `hover.ts`: the page's hover, written by `PlateHover` from the key rows and read by the scene. It lives on the page and is cleared when the page goes, so a client-side navigation never carries a hover over (tested in the browser: home, projects, project, next project, home).

Odd data is covered: no projects (a blank frame of passing beams), one, two, many, unknown statuses, implausible years, unicode, empty and duplicate slugs.

## Tokens (`flavors/fiducial/styles.css`)

- The theme toggle says what it turns to: "Negative" on the print, "Positive" on the negative (not "Print", which read as printing beside Resume).
- **Print** (light): paper `#ecebe6`, ink `#151514`, the lit liquid `#f5f6f1` to `#c2c5bb` at the window's edge, the chamber body in film black `#181817`.
- **Negative** (dark): the same frame as a negative on a lightbox: liquid `#101212` to black, tracks `#eef0e8`, page `#0f1010`.
- One accent, the scanners' grease pencil: `#b02c1a` on the print, `#ff7d62` on the negative. It marks the current nav item, the active link, the loop round a chosen vertex with its name, the running role and focus. Nothing else is coloured.
- Every colour is one `light-dark()` pair pinned by `data-theme`; print resolves to the light values.

## Type

- **Source Serif 4** (variable weight) for display and reading, italic (synthesised) for the scanner's hand on the plate.
- **IBM Plex Mono** 500 for the interface, labels and figures: the scanning log's typewriter.
- Two preloads.

## Layout and chrome

- **Header: the film gate.** The name on the left; in the middle the four primary pages sit at four fiducial crosses, with the roll and frame counter (an odometer of digits that turns with the page) and the advance lever between them: a link that pulls the film on to the next page in catalogue order with the forward transition. Resume, Ctrl K, "Negative" or "Print" (both labels stacked, so the width never changes), Customize. At 390 the gate takes its own row and the theme lives in Customize.
- **Every inner page opens its own way.** About on the logbook's first spread, Experience on a reel of film, Now on the current frame on the light table, Resume on the copy stand, Ask on a query slip pinned to the board, Lab on the contact sheet with a loupe, a study on its own exposure with the edge printing down its side. `FrameTitle` (the band with sprocket holes and the title in a lit window) is left to the owner's sign-in. There is no shared page header or section head.
- **The plate.** A print with margins on the page, 2:1 wide and 4:5 tall: the chamber body, its rounded window and the film's strip along the foot with the roll, frame and view numbers and the picture number as a binary data box. The circled figures and their leaders are placed by CSS custom properties from the model, so nothing shifts when the scene arrives.
- **Footer.** Email and Copy email, the other pages and socials, then the colophon.

## Pages

- **Home:** the name, the line and three links, then Plate I (the live scene) read through the scanning table's reticle (`PlateReticle`): over the plate a mouse carries the projector's crosshair, which snaps onto a vertex within 7 percent of the plate's width; a tap puts it on the nearest vertex. The event in it is ringed on the plate and in the scene, and named on a reserved line above the plate with its sketch and a link to its reconstruction; a click on a snapped vertex opens it, a press that travelled (a bend) picks nothing. The crosshair moves by transform on a layer the plate's size, so it is never a layout shift. The keyboard has its own way in: the plate is one tab stop (a named group, its help in its description), the arrow keys step the reticle from vertex to vertex along the beam, Home and End go to the ends, Enter opens the event in it and Escape lifts it off; the reading line is a polite live region. On a phone the reading is two rows inside the link (the name, then "Open the reconstruction"), so the call is never cut and the whole 48 px line is the target. Opening an event from the reading carries its sketch and name onto its sheet: both are shared view transitions (`fd-event-glyph-<slug>`, `fd-event-name-<slug>`, class `fd-carry`) that morph into the sheet's glyph and title while the film runs on; with motion off or reduced they do not play. Then the caption, the exposure log (Experience) and the way on: three frames of film to the table, the logbook and the current frame.
- **Projects: the scanning table.** The whole frame on a dark table that runs the height of the scanning log beside it (`ScanTable`, `TableStage`). It opens magnified (x1.6) on the event nearest the middle, so the first drag moves the plate. Drag to move the stage, Ctrl or Cmd with the wheel, plus and minus (or the buttons) to zoom the projector up to six times, 0 or "Whole plate" for the frame; on the whole plate a click flies in to where it landed. Clicking a circled figure flies the stage to it (the mark is read on pointerdown, because the pan's pointer capture retargets the click to the table). A visible hint names the keys to a mouse and keyboard, and a finger gets its own (drag, pinch, tap a figure). On a phone the window is 5:4, as tall as the plate opened at x1.6, so the plate fills it with no black bands. A reticle in the middle reads plate coordinates in mm and the projection; the vertex nearest it within 42 px is named under the table with a link to its page, and Enter on the table opens it. Camera views 1, 2 and 3 (radios) turn the chamber: view 1 from high on the left, view 3 from low on the right, and a resting mouse leans it up to 7 more, so its depth layers part. Beside it the scanning log is the edition's one semantic list (`ProjectList`, `[data-project-list]`): pointing at a row rings its vertex, focusing it flies the stage to it. Below, how an event is read. Without JavaScript the list and the whole plate are there.
- **Project: the event reconstructed.** The scanning sheet heads it (roll, frame, event NN / MM, topology, status, made; the name, the line, See it live and Source). Then the event alone, enlarged, pinned while the reader goes down the readouts, with a visible legend: how the picture is drawn from the page's own facts and that it is not a measurement. The readouts come from `readoutsFor`: each story part on its own numbered track (`#track-N`, the project's sections from `loadProjectShowcase`), "Built with" (`#tools`, the stack, lighting the prongs no part runs along), the beam (`#beam`, status and year) and for a featured project "Where it went" (`#vee`, See it live and Source, "not published" when missing). No invented figures. The readout under the reading line, or the one picked with a button or by tapping a track or its number, is lit. Prints from the project follow, then back a frame, back to the table and on a frame. `dynamicParams = true`.
- **About: the logbook on the desk.** It opens at its first spread: the cover turned back shows the bookplate (the title, the lede, the keeper by name and place), the first leaf the contents, each a link to its section. The bookplate and its h1 come first in the DOM, so a phone and the print read the title, then the contents; from 56rem the grid puts the contents leaf beside it. From 56rem the cover is a leaf in 3D hinged on the spine: "Close the logbook" swings it over the contents (made inert) to show its cloth front; "Open" swings it back. Below, the ruled page: kept by (the bio), shifts worked, instruments signed out, training, correspondence.
- **Experience: the runs on a reel.** The title and figures on the film, then every role a frame wound round a drum in 3D (`RunReel`), newest first after two leader frames: the lever buttons, arrow keys, Home and End, a drag, or tabbing through the frames turn it, and the counter reads the run and its company. Each frame links to its run below. Then the chronology and the run sheet.
- **Now: the current frame on the light table.** The frame leans under a resting mouse while the lamp's hot spot follows it (`PointerLean`); "Now" is pencilled on the film and looped; the items in hand are pencilled on the frame; then the film so far, each year a strip.
- **Ask:** opens on a query slip pinned to the board (`AskHead`), the title written on it; then the composer on its own slip with the house rules beside it, then the board of threads. A thread written by the owner names them by name.
- **Lab:** the contact sheet on the light table with a loupe resting on the first frame (`ContactLoupe`): it follows a mouse, or moves to the frame that takes focus, and magnifies 2.4 times through an inert, aria-hidden copy of the sheet clipped to the lens. Unexposed frames fill out the strip. A study opens on its own exposure, the edge printing run down the side of the stage.
- **Resume:** the fair copy on the copy stand: the sheet rises from lying on the stand to face the reader as it scrolls in (a scroll-driven animation, no script) and leans under a resting mouse; it prints black on white on one A4 sheet with the body at 9.25pt and nothing under 8pt (print sizes in points; an e2e test counts the pages and reads the smallest size). The site's host shows only when it is public, never `localhost`, the same test as Broadside's. **Owner:** the frame and the sign-in; the passphrase input has no `name`.
- **404:** the scanning table's empty state: a blank frame stamped "Blank 404", no event at these coordinates, and every page in the log beside it.

## Motion and interaction

- **The field (the signature).** Moving a fine pointer across the plate pumps a bend into the magnetic field under it: the tracks there are stepped again and the spirals tighten. Holding a button loosens them instead. On touch, a drag bends it (`touch-action: pan-y`, so a vertical swipe still scrolls). The bend fades on its own (about 1.6 per second), the tracks relax exactly back to rest, and the world calls `settle(false)`: measured, zero frames in three idle seconds afterwards.
- **The still answers too, and only when the scene is not on the plate.** `PlateBend` bends the drawing's own paths while the live scene is absent; it reads the live flag where the scene sets it, on its root inside the slot (`[data-scene-live]`), and as soon as the scene takes the plate mid-bend it restores the drawing and stops (an e2e test counts the drawing's path writes while the live field bends: zero). The slot is `user-select: none` in the edition's CSS and cancels `dragstart`, so a press dragged off the plate selects nothing, live or still (e2e with WebGL blocked).
- **No empty frames.** Pointer input over the plate asks the clock for a frame (`kick`) only while the chamber reads the probe, and the bend and drift extend it with `settle` for exactly as long as they move; the shared pointer grace (`input.movedAt`) is not used, so the clock does not redraw the same picture for a second after each move. The scene chunk sets GSAP's `autoSleep` to 4 frames, so once the clock leaves the ticker GSAP stops requesting frames at once instead of after up to 120 (nothing else rides the ticker in this edition). Measured: the frames end with the last draw after a bend on Home and after a drag on a reconstruction, and 1 frame after a step-down (was about 60 empty frames, and 64).
- **Depth.** The camera drifts against the pointer by up to 0.22 units through an off-axis frustum: the vertices and labels stay put, while the back glass's crosses, the helices and the chamber body's edge move against each other.
- **Selection.** Hovering or focusing a log row (`data-scene-item="event:<n>"`) loops that vertex in pencil on the plate and writes its name; in the live scene its tracks come forward and the rest fade. The marks follow the page (`PlateHover`, `data-hover`), not the scene, so they hold with motion off, without WebGL and while the scene sleeps; the scene follows the page's hover through `hover.ts`, never the shared store's `hovered`.
- **The table.** Pan and zoom through the shared `usePanZoom` (pointer, wheel, pinch, keys; a vertical swipe on touch still scrolls the page). The stage writes its transform and the readout in place; it draws only while dragged or flying (a 700 ms ease), nothing when still. Zoomed in, the stage travels until a plate edge reaches the reticle, so every vertex can be read.
- **The reconstruction.** `useSectionProgress` picks the readout being read; a pick from a button holds until the reader scrolls by hand: wheel, touch, a scroll key, or any scroll once the jump has landed (`scrollend`, or the page still for 450 ms). `useDragValue` puts the camera on a range input that a drag across the picture also moves, and a resting mouse leans it (up to 55 percent of the range sideways, and up and down in the live scene). On the drawing each change redraws the paths from the tracks' points (`recon-view.ts`): from one end of the range to the other, tracks by the back and front glass part by 40 to 70 px. "Red/cyan stereo" lays views 1 and 3 over each other in red and cyan, full size.
- **Page changes.** The film advances (forward) or rewinds (back) by view transition types from `lib/showcase/view-transition.ts`; other changes crossfade.
- **Motion off or reduced:** the scene never mounts; the poster is the same plate, still, drawn from the same stepping, in the same weight: each track is a chain of separate round beads (a short dash with a round cap and an open gap), so the swap to the live plate does not jump in darkness (measured mean ink within about 10 percent of the live frame, both themes). The table moves without its flight, the camera views change without the tilt's ease, the bubbles are formed at once, and page changes crossfade.

## 3D

R3F in the shared session root in slot mode (`createSessionScene`), mounted lazily into the plate's slot on the home page and into the reconstruction's slot on a project page. `World` reads the page's board: a board encoded with `"recon"` mounts the reconstruction world, any other the chamber.

- Three draws: the liquid (a plane at z = 0, lit through the window, with fixed screen grain), every track in one mesh, and the chamber body (a plane in front of the front glass with the window cut by a signed distance).
- Tracks are screen-space ribbons: each vertex fetches its point and its neighbours from one RGBA float texture (`texelFetch`) and is pushed out across the projected direction, so the width is in pixels at any depth. The fragment draws a chain of bubbles along the path length, denser and fuller where the particle ionises more, softened with distance from the middle of the liquid. All shaders end with `colorspace_fragment`.
- Colours come from CSS tokens and follow the theme (`watchTheme`).
- `frame()` writes uniforms and the track buffer in place; there are no allocations per frame (the active item's string is made only when it changes).
- `attach` subscribes to the store, the page hover and the theme; `detach` unsubscribes and frees all three geometries, the data texture and all three programs (`components/scene/__tests__/chamber-world.test.ts` attaches, detaches and attaches again and counts the disposals, and checks the bend relaxes to the exact rest buffer).
- `SceneMonitor` steps down tiers; context loss or tier 0 brings the poster back.

### The event in 3D (project page)

`components/scene/recon-world.ts`: the page's event alone, from `reconstruct`, turned about the middle of the picture as the reader orbits it (the camera control, a drag, or a resting mouse: up to 58 degrees round and 24 up and down).

- Four draws: the lit liquid behind (a full-screen quad that never turns), each track's shadow on the back glass, the chamber's slab (back and front glass outlined, joined at the corners, the fiducial crosses on both: turning it, the two sets of crosses part, which is how depth was measured), and the tracks as screen-space ribbons of bubbles where they really run in depth. The readout being read lights its tracks in the accent.
- At rest it is the poster: the same off-axis projection from the same camera, so the swap does not jump. The track numbers are DOM labels placed each frame at each track's furthest point and spread apart, and they pick their readout on a tap.
- The orbit eases toward the reader's angle and calls `settle(false)` when it arrives: zero frames at rest (measured: 0 rAF in 3 s after 6 s, with the scene live). No allocations per frame beyond the labels' transform strings.
- `attach`/`detach` subscribe to the store, the live state and the theme, and free both geometries and all four materials (`components/scene/__tests__/recon-world.test.ts`). The SVG drawing is the poster and the no-WebGL, reduced-motion and motion-off picture, with the same camera control and stereo. Its tracks are beads, as the live scene draws them: each dash is a dot as wide as the 3.4 stroke with a longer gap (closest for slow tracks), and the lit track re-forms as red beads, never a solid line.

### Depth without WebGL

- **The table** is CSS 3D: the plate's tracks are split into five depth bands (`depthBand` in `drawing.ts`) on layers set from 22 percent of the plate's width behind to 20 in front, under a perspective in the plate's own units; each layer is counter-scaled so face on they register exactly. The chamber has walls and a body with thickness: the window's outline is repeated at six depths from the back glass to the body (`data-band="wall"`), each a band of faintly tinted glass inside its outline (the outer half of a wide stroke is clipped away) so neighbouring steps run together into one pane as the chamber turns, with a hairline edge that is bright at the back and front panes and faint between, and a soft diagonal sheen on the front pane; no layer was added for it. Two slabs of the body stand behind its face (`data-band="slab"`), so a turned chamber shows its glass running back and the edge of its front plate. Camera view 1 turns the chamber 24 degrees and tips it 14 towards the reader, view 3 turns it 20 the other way and tips it 10 away, and a resting mouse leans it up to 7 more: near and far layers part by tens of pixels. The events stay on one layer so their tracks never leave their vertices.
- **The reconstruction** without WebGL is a true projection: the server draws the middle camera and views 1 and 3 from the same points; sliding the camera reprojects every track, so near and far tracks part while the vertex holds still.

## Print and link previews

The resume prints the site's host only when it is public (`lib/public-host.ts`, with unit tests): never localhost, a private, loopback, link-local or shared address (IPv4 or IPv6), or a name under .local, .lan, .home, .internal, .test and the like. About prints in three leaves (the bookplate beside the contents, the ruled page a little tighter) and the projects index in two, its log rows never split. A project prints the scanning sheet and the drawn event on the first page and every readout on the second; the live scene's DOM labels are hidden, as the drawing carries its own. Link previews open for external links only: an internal link is described where it stands and its card would name the server's own host, and on Lab it covered the frame the loupe magnifies.

## Sound

The shared engine (`lib/sound/voices.ts` in this edition): `tap`, `pluck`, `lamp`, `draught`, `chime`, `hang`, described as the scanning table's pencil, film advance, switch and shutter.

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.fd.prefs`), `lib/scene/*` and `components/semantic/scene/*`, the showcase layer (`ProjectList`, `usePanZoom`, `useDragValue`, `useSectionProgress`, `loadProjectShowcase`, `lib/showcase/view-transition.ts`), the shared command, ask, resume, lab and link-preview hooks, `ClickSound`, `TouchHaptics`, `use-copy-email`.

Shared code this branch changes: `perf(scene): opt-in clock sleep` (`lib/scene/clock.ts`, `lib/scene/session.tsx` and its test) ports the opt-in sleep of the scene clock from portfolio-3d; an edition opts in with `sleepWhenIdle`, and without it the loop is unchanged. In `e2e/editions.spec.ts` only this edition's row changed (the theme toggle's name). `e2e/contract-fiducial.spec.ts` runs the shared edition contract and the edition's own tests (the gate, the table, the reconstruction, the logbook, the 404). The picker tile is drawn from the sample projects by `drawChamber`.

## Budgets

Measured with `bun run budget` after a production build (first-load JS, gzip):

| Route                             | Measured | Ceiling |
| --------------------------------- | -------- | ------- |
| `/f/fiducial`                     | 173.9 KB | 180 KB  |
| `/f/fiducial/projects`            | 166.5 KB | 180 KB  |
| `/f/fiducial/projects/[slug]`     | 178.3 KB | 180 KB  |
| `/f/fiducial/owner`               | 170.8 KB | 180 KB  |
| `/f/fiducial/ask`                 | 181.7 KB | 240 KB  |
| `/f/fiducial/lab/signature-field` | 169.2 KB | 170 KB  |

Two font preloads (Source Serif 4 without the optical-size axis, IBM Plex Mono 500), under the 120 KB preload limit.

## Known limits

- The table's depth is CSS 3D, not WebGL: the bands are flat drawings set apart and the walls are stepped outlines, so a tilt shows layers, not the continuous depth the reconstruction's camera shows.
- A project page has about 3 KB headroom to its ceiling (the live reconstruction is a lazy chunk, outside first load) and the lab study 1.2 KB.
- The marks on the plate are not in the tab order (they sit in an aria-hidden drawing); the scanning log is the keyboard path to every event.
- While the field is bent the edition holds its scene monitor (`SceneMonitor paused`, the store in `lib/chamber/bend.ts`), so the restepping a bend costs is never read as a slow device; the shared monitor's defaults are unchanged. The bend is also cheaper: the tracks are stepped again only when the gain or the pointer has moved enough to show (`bendMoved`). Measured in SwiftShader at 1440: two bends, the scene stays live.
- **The still bends too.** When the live scene is not on the plate (before it starts, or after a step down to the poster), `PlateBend` loads the same field maths (`stepPaths` in `drawing.ts`, `bend.ts`) on the first move and rewrites the drawing's track paths while the bend lasts, then puts back the exact rest paths. It runs frames only while bending: zero frames in three idle seconds afterwards.
