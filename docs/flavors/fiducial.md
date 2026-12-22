# Fiducial

Last updated: 2026-12-22.

The Fiducial edition (registry id `fiducial`) sets the whole portfolio as one frame from an archive of bubble chamber film, the kind scanned on lit tables in the 1960s and 70s: black tracks of bubbles on the pale, lit liquid, fiducial crosses etched on the glass, the roll and frame numbers along the film's edge and the scanners' red grease pencil. Every project is an event on the plate: a vertex where a beam particle struck and tracks fan out, curling in the magnetic field. The visitor's pointer bends that field. The page around it is quiet and editorial: a book serif and a typewriter mono.

| Fiducial convention | Carries                                                                                                     |
| ------------------- | ----------------------------------------------------------------------------------------------------------- |
| Event               | One per project, numbered in catalogue order (`01`), circled beside its own vertex                          |
| Vertex              | Placed in time along the beam: earliest first, left to right (wide) or top to bottom (tall)                 |
| Prongs              | `2 x ceil(stack / 3)`, between 2 and 6: always even, as charge is kept (two more positives than negatives)  |
| V                   | A featured project also throws a neutral that decays in flight into a V                                     |
| Regime              | Status: active runs fast and stiff, in progress has one track stopping, maintained curves, archived spirals |
| Angles, momenta     | From the slug hash: every event is always drawn the same                                                    |
| Selection           | A row of the scanning log rings its vertex; focusing it flies the scanning table to it under the reticle    |
| Parts               | The plate, The events, Chronology, Studies, Biography, In the studio, Correspondence, Curriculum vitae      |

## The model (`flavors/fiducial/lib/chamber`)

Pure, deterministic and tested (`lib/__tests__/chamber.test.ts`); the poster, the labels, the key glyphs, the picker tile and the scene all read the same model.

- `hash.ts`: FNV-1a and mulberry32.
- `events.ts`: a project to an event (regime, prongs, V, seed); `topology` ("4-prong + V") and `topologyInWords`.
- `frame.ts`: two plate shapes, wide (2:1 from 768 px) and tall (4:5), each with its camera distance, the window cut in the chamber body, the glasses' depths and the band vertices may use. `project` sees a chamber point from a camera slid to (cx, cy) with an off-axis frustum, so the z = 0 plane (where every vertex lies) never moves; only depth drifts.
- `layout.ts`: vertices in time order along the beam, alternated across it, pushed apart over up to 120 rounds and clamped to the safe band.
- `tracks.ts`: the stepping. A charged track turns at `q B / p` per unit of path and loses momentum as it goes, so a slow one winds into a spiral; its dip carries it along the field, so a spiral is a helix running into the chamber's depth. Fixed 128 points per track, written into a preallocated `Float32Array` (xyz and path length, then ionisation and alive). The pointer's bend is a gaussian gain on the field.
- `model.ts`: `chamberModel(sources, shape)`: passing beams and their delta rays, each event's beam (stepped back from the vertex, so it always meets it), prongs, slow electrons, V and delta ray, then the fiducial crosses on the back and front glass. `encodeBoard`/`decodeBoard` for the scene store, `eventItem` and `figureOf`.
- `drawing.ts`: the static plate: every track at rest, projected, simplified (Douglas-Peucker) and drawn as a chain of bubbles; the window; and the labels. `placeLabels` sets each circled figure 0.95em clear of its vertex in one of eight directions, preferring behind it (the tracks fan forward, so only the beam comes in from there); a figure may not touch another figure, any vertex or the window's edge, and avoids track points where it can, over three passes. Tested for no overlaps, no covered vertex, inside the window and nearest to its own vertex, for the sample projects and for one, two and twelve events in both shapes. `pencilRing` draws the scanner's loop (stroked in drawing units: a non-scaling stroke with `pathLength` is dashed on screen in Chromium and the loop came out cut short); `eventGlyph` draws one event alone for the key.
- `reconstruction.ts`: one event reconstructed for its page (`reconstruct`): stepped from a vertex at the origin, every charged track measured (charge, momentum in MeV/c with one chamber unit a metre in a 1.5 T field, radius, dip, range, whether it stops) and fitted, from every camera the reader can take along the base, into one 1000 x 640 frame. `sectionTracks` deals a project's sections over its prongs in reading order, `trackTools` deals its stack round them. The readings are the edition's encoding of the project, never facts about it. Tested in `lib/__tests__/reconstruction.test.ts`.
- `recon-view.ts`: the projection alone (`viewPoint`, `viewPath`, `tipOf`), with no imports, so the page's script redraws the tracks as the camera slides without bundling the model. Tested to draw the same paths as the server.
- `hover.ts`: the page's hover, written by `PlateHover` from the key rows and read by the scene. It lives on the page and is cleared when the page goes, so a client-side navigation never carries a hover over (tested in the browser: home, projects, project, next project, home).

Odd data is covered: no projects (a blank frame of passing beams), one, two, many, unknown statuses, implausible years, unicode, empty and duplicate slugs.

## Tokens (`flavors/fiducial/styles.css`)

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
- **A page's frame.** Every inner page opens on its own frame of film (`FrameTitle`): a band with sprocket holes and edge printing (the roll, the page's part, the frame number), the title in the lit window cut in it, figures beside it from md, and the caption below. There is no shared page header or section head.
- **The plate.** A print with margins on the page, 2:1 wide and 4:5 tall: the chamber body, its rounded window and the film's strip along the foot with the roll, frame and view numbers and the picture number as a binary data box. The circled figures and their leaders are placed by CSS custom properties from the model, so nothing shifts when the scene arrives.
- **Footer.** Email and Copy email, the other pages and socials, then the colophon.

## Pages

- **Home:** the name, the line and three links, then Plate I (the live scene) with its caption, the exposure log (Experience) and the way on: three frames of film to the table, the logbook and the current frame.
- **Projects: the scanning table.** The whole frame laid full bleed on a dark table (`ScanTable`, `TableStage`): drag to move the stage, plus and minus (or the buttons) to zoom the projector up to six times, 0 or "Whole plate" for the frame. A reticle in the middle reads plate coordinates in mm and the projection; the vertex nearest it within 42 px is named under the table with a link to its page, and Enter on the table opens it. Camera views 1, 2 and 3 (radios) tilt the chamber so its depth layers part. Beside it the scanning log is the edition's one semantic list (`ProjectList`, `[data-project-list]`): pointing at a row rings its vertex, focusing it flies the stage to it. Below, how an event is read. Without JavaScript the list and the whole plate are there.
- **Project: the event reconstructed.** The scanning sheet heads it (roll, frame, event NN / MM, topology, status, made; the name, the line, See it live and Source). Then the event alone, enlarged, pinned while the reader goes down the sheet: each prong is a section (`#track-N`) with its measurements, its share of the project's story (`loadProjectShowcase`, `projectSections`) and the tools it carries; a featured project's V (`#vee`) says what came out of it, one leg for See it live and one for Source ("not published" when missing). The track under the reading line, or the one picked with a track button or by tapping it, is lit and its bubbles form again along it. Prints from the project follow, then back a frame, back to the table and on a frame. `dynamicParams = true`.
- **About: the scanner's logbook.** A ruled page with a margin rule and columns for date, entry and initials (the owner's, from `getSiteIdentity`): kept by (the bio), shifts worked (every role, dated, linked to its run), instruments signed out (skills), training (education), correspondence (email, links, the resume).
- **Experience: the run sheet.** The chronology, then every role a run, numbered down the film's edge.
- **Now:** the items in hand pencilled on the current frame, then the film so far: each year a strip with its dated entries.
- **Ask:** the composer on a query slip with the house rules beside it, then the board of threads. A thread written by the owner names them by name.
- **Lab:** a contact sheet of test exposures; a study opens on its own frame.
- **Resume:** the frame, then the shared document, which prints black on white on one A4 sheet. **Owner:** the frame and the sign-in; the passphrase input has no `name`.
- **404:** the scanning table's empty state: a blank frame stamped "Blank 404", no event at these coordinates, and every page in the log beside it.

## Motion and interaction

- **The field (the signature).** Moving a fine pointer across the plate pumps a bend into the magnetic field under it: the tracks there are stepped again and the spirals tighten. Holding a button loosens them instead. On touch, a drag bends it (`touch-action: pan-y`, so a vertical swipe still scrolls). The bend fades on its own (about 1.6 per second), the tracks relax exactly back to rest, and the world calls `settle(false)`: measured, zero frames in three idle seconds afterwards.
- **Depth.** The camera drifts against the pointer by up to 0.22 units through an off-axis frustum: the vertices and labels stay put, while the back glass's crosses, the helices and the chamber body's edge move against each other.
- **Selection.** Hovering or focusing a log row (`data-scene-item="event:<n>"`) loops that vertex in pencil on the plate and writes its name; in the live scene its tracks come forward and the rest fade. The marks follow the page (`PlateHover`, `data-hover`), not the scene, so they hold with motion off, without WebGL and while the scene sleeps; the scene follows the page's hover through `hover.ts`, never the shared store's `hovered`.
- **The table.** Pan and zoom through the shared `usePanZoom` (pointer, wheel, pinch, keys; a vertical swipe on touch still scrolls the page). The stage writes its transform and the readout in place; it draws only while dragged or flying (a 700 ms ease), nothing when still. Zoomed in, the stage travels until a plate edge reaches the reticle, so every vertex can be read.
- **The reconstruction.** `useSectionProgress` picks the track being read; `useDragValue` puts the camera on a range input that a drag across the picture also moves. Each change redraws the paths from the tracks' points (`recon-view.ts`), never per frame.
- **Page changes.** The film advances (forward) or rewinds (back) by view transition types from `lib/showcase/view-transition.ts`; other changes crossfade.
- **Motion off or reduced:** the scene never mounts; the poster is the same plate, still, drawn from the same stepping. The table moves without its flight, the camera views change without the tilt's ease, the bubbles are formed at once, and page changes crossfade.

## 3D

R3F in the shared session root in slot mode (`createSessionScene`), mounted lazily into the plate's slot.

- Three draws: the liquid (a plane at z = 0, lit through the window, with fixed screen grain), every track in one mesh, and the chamber body (a plane in front of the front glass with the window cut by a signed distance).
- Tracks are screen-space ribbons: each vertex fetches its point and its neighbours from one RGBA float texture (`texelFetch`) and is pushed out across the projected direction, so the width is in pixels at any depth. The fragment draws a chain of bubbles along the path length, denser and fuller where the particle ionises more, softened with distance from the middle of the liquid. All shaders end with `colorspace_fragment`.
- Colours come from CSS tokens and follow the theme (`watchTheme`).
- `frame()` writes uniforms and the track buffer in place; there are no allocations per frame (the active item's string is made only when it changes).
- `attach` subscribes to the store, the page hover and the theme; `detach` unsubscribes and frees all three geometries, the data texture and all three programs (`components/scene/__tests__/chamber-world.test.ts` attaches, detaches and attaches again and counts the disposals, and checks the bend relaxes to the exact rest buffer).
- `SceneMonitor` steps down tiers; context loss or tier 0 brings the poster back.

### Depth without WebGL

- **The table** is CSS 3D: the plate's tracks are split into five depth bands (`depthBand` in `drawing.ts`: the back glass's crosses, far and near passing beams, the events, the front glass's crosses, plus the glass and the chamber body) on layers set apart in `translateZ`, under a 1600 px perspective. Camera views 1 and 3 turn the chamber 17 degrees either way and the layers part; the events stay on one layer so their tracks never leave their vertices.
- **The reconstruction** is a true projection: the server draws the middle camera and the stereo pair (views 1 and 3, side by side, with the camera slider disabled) from the same points; sliding the camera along the base reprojects every track, so near and far tracks part while the vertex holds still.

## Sound

The shared engine (`lib/sound/voices.ts` in this edition): `tap`, `pluck`, `lamp`, `draught`, `chime`, `hang`, described as the scanning table's pencil, film advance, switch and shutter.

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.fd.prefs`), `lib/scene/*` and `components/semantic/scene/*`, the showcase layer (`ProjectList`, `usePanZoom`, `useDragValue`, `useSectionProgress`, `loadProjectShowcase`, `lib/showcase/view-transition.ts`), the shared command, ask, resume, lab and link-preview hooks, `ClickSound`, `TouchHaptics`, `use-copy-email`. It adds nothing to shared code. `e2e/contract-fiducial.spec.ts` runs the shared edition contract and the edition's own tests (the gate, the table, the reconstruction, the logbook, the 404). The picker tile is drawn from the sample projects by `drawChamber`.

## Budgets

Measured with `bun run budget` after a production build (first-load JS, gzip):

| Route                             | Measured | Ceiling |
| --------------------------------- | -------- | ------- |
| `/f/fiducial`                     | 169.4 KB | 180 KB  |
| `/f/fiducial/projects`            | 165.3 KB | 180 KB  |
| `/f/fiducial/projects/[slug]`     | 174.5 KB | 180 KB  |
| `/f/fiducial/owner`               | 169.6 KB | 180 KB  |
| `/f/fiducial/ask`                 | 180.6 KB | 240 KB  |
| `/f/fiducial/lab/signature-field` | 168.1 KB | 170 KB  |

Two font preloads (Source Serif 4 without the optical-size axis, IBM Plex Mono 500), under the 120 KB preload limit.

## Known limits

- The table's depth is CSS 3D, not WebGL: the bands are flat drawings set apart, so a tilt shows layers, not the continuous depth the reconstruction's camera shows.
- A project page has 5.5 KB headroom to its ceiling and the lab study 1.9 KB.
- In software WebGL (SwiftShader) the performance monitor can drop the scene to the poster while the field is bending; bending, relaxing and the idle clock were verified with the monitor held.
