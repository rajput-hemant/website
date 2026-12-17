# Fiducial

Last updated: 2026-12-17.

The Fiducial edition (registry id `fiducial`) sets the whole portfolio as one frame from an archive of bubble chamber film, the kind scanned on lit tables in the 1960s and 70s: black tracks of bubbles on the pale, lit liquid, fiducial crosses etched on the glass, the roll and frame numbers along the film's edge and the scanners' red grease pencil. Every project is an event on the plate: a vertex where a beam particle struck and tracks fan out, curling in the magnetic field. The visitor's pointer bends that field. The page around it is quiet and editorial: a book serif and a typewriter mono.

| Fiducial convention | Carries                                                                                                     |
| ------------------- | ----------------------------------------------------------------------------------------------------------- |
| Event               | One per project, numbered in catalogue order (`01`), circled beside its own vertex                          |
| Vertex              | Placed in time along the beam: earliest first, left to right (wide) or top to bottom (tall)                 |
| Prongs              | `2 x ceil(stack / 3)`, between 2 and 6: always even, as charge is kept (two more positives than negatives)  |
| V                   | A featured project also throws a neutral that decays in flight into a V                                     |
| Regime              | Status: active runs fast and stiff, in progress has one track stopping, maintained curves, archived spirals |
| Angles, momenta     | From the slug hash: every event is always drawn the same                                                    |
| Selection           | Pointing at a row in the scanning log, or the project's own page, rings its vertex in grease pencil         |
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

- **Header.** The name and "Fiducial" in small mono capitals, the four primary pages (a small pencil loop marks the current one), Resume, Ctrl K, "Negative" or "Print", Customize. At 390 the nav takes its own row and the theme lives in Customize.
- **The plate.** A print with margins on the page, 2:1 wide and 4:5 tall: the chamber body, its rounded window and the film's strip along the foot with the roll, frame and view numbers and the picture number as a binary data box. The circled figures and their leaders are placed by CSS custom properties from the model, so nothing shifts when the scene arrives.
- **The loupe.** From 1024 px the scanning log on Home and Projects has the tall plate beside it, small, still and sticky (`PlateLoupe`): the big plate has scrolled away by the time a row is pointed at, so the loupe is where its pencil loop is seen. It is a drawing only (the live scene keeps to the plate), takes its marks from the same page hover, and is hidden below lg and on paper.
- **Footer.** Email and Copy email, the other pages and socials, then the colophon.

## Pages

- **Home:** the name, the line and three links, then Plate I with its caption (the invitation to bend the field shows only while motion is on, and never on paper), the exposure log (Experience) and the scanning log (the key to the events) with the loupe.
- **Projects:** Plate II, the counts (events, tracks, years), how an event is read (one row of five from 1280 px), then the loupe beside the full log: per event its figure, a glyph of the event alone, name, line, topology, status and regime, year.
- **Project:** the facts (made, status, topology), the plate with this event's tracks at full strength, the others faded and its vertex looped in pencil with its name, the story, an aside with the event's glyph and its topology in words, and the events either side. `dynamicParams = true`.
- **Experience, About, Now, Ask, Lab, Resume, Owner:** the shared contracts in this type and palette. The resume prints black on white on one A4 sheet (fallback content measured; print sets the root at 9.75px). The owner passphrase input has no `name` and is read through a ref.
- **404:** "No event on this frame": a blank frame, only the passing beams and their delta rays, stamped "Blank" in grease pencil.

## Motion and interaction

- **The field (the signature).** Moving a fine pointer across the plate pumps a bend into the magnetic field under it: the tracks there are stepped again and the spirals tighten. Holding a button loosens them instead. On touch, a drag bends it (`touch-action: pan-y`, so a vertical swipe still scrolls). The bend fades on its own (about 1.6 per second), the tracks relax exactly back to rest, and the world calls `settle(false)`: measured, zero frames in three idle seconds afterwards.
- **Depth.** The camera drifts against the pointer by up to 0.22 units through an off-axis frustum: the vertices and labels stay put, while the back glass's crosses, the helices and the chamber body's edge move against each other.
- **Selection.** Hovering or focusing a log row (`data-scene-item="event:<n>"`) loops that vertex in pencil on the plate and writes its name; in the live scene its tracks come forward and the rest fade. The marks follow the page (`PlateHover`, `data-hover`), not the scene, so they hold with motion off, without WebGL and while the scene sleeps; the scene follows the page's hover through `hover.ts`, never the shared store's `hovered`.
- **Motion off or reduced:** the scene never mounts; the poster is the same plate, still, drawn from the same stepping. Page changes crossfade.

## 3D

R3F in the shared session root in slot mode (`createSessionScene`), mounted lazily into the plate's slot.

- Three draws: the liquid (a plane at z = 0, lit through the window, with fixed screen grain), every track in one mesh, and the chamber body (a plane in front of the front glass with the window cut by a signed distance).
- Tracks are screen-space ribbons: each vertex fetches its point and its neighbours from one RGBA float texture (`texelFetch`) and is pushed out across the projected direction, so the width is in pixels at any depth. The fragment draws a chain of bubbles along the path length, denser and fuller where the particle ionises more, softened with distance from the middle of the liquid. All shaders end with `colorspace_fragment`.
- Colours come from CSS tokens and follow the theme (`watchTheme`).
- `frame()` writes uniforms and the track buffer in place; there are no allocations per frame (the active item's string is made only when it changes).
- `attach` subscribes to the store, the page hover and the theme; `detach` unsubscribes and frees all three geometries, the data texture and all three programs (`components/scene/__tests__/chamber-world.test.ts` attaches, detaches and attaches again and counts the disposals, and checks the bend relaxes to the exact rest buffer).
- `SceneMonitor` steps down tiers; context loss or tier 0 brings the poster back.

## Sound

The shared engine (`lib/sound/voices.ts` in this edition): `tap`, `pluck`, `lamp`, `draught`, `chime`, `hang`, described as the scanning table's pencil, film advance, switch and shutter.

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.fd.prefs`), `lib/scene/*` and `components/semantic/scene/*`, the shared command, ask, resume, lab and link-preview hooks, `ClickSound`, `TouchHaptics`, `use-copy-email`. It adds nothing to shared code. The picker tile is drawn from the sample projects by `drawChamber`.

## Budgets

Measured with `bun run budget` after a production build (first-load JS, gzip):

| Route                             | Measured | Ceiling |
| --------------------------------- | -------- | ------- |
| `/f/fiducial`                     | 162.7 KB | within  |
| `/f/fiducial/projects/[slug]`     | 167.9 KB | within  |
| `/f/fiducial/owner`               | 162.9 KB | within  |
| `/f/fiducial/ask`                 | 173.9 KB | 240 KB  |
| `/f/fiducial/lab/signature-field` | 161.4 KB | 170 KB  |

Two font preloads (Source Serif 4 without the optical-size axis, IBM Plex Mono 500), under the 120 KB preload limit.

## Known limits

- In software WebGL (SwiftShader) the performance monitor can drop the scene to the poster while the field is bending; bending, relaxing and the idle clock were verified with the monitor held.
