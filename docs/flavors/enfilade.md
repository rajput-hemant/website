# Enfilade

Last updated: 2026-12-16 on `design/flavor-gallery-3d`.

The Enfilade edition (registry id `enfilade`) hangs the portfolio as a quiet retrospective. An enfilade is a run of rooms whose doorways line up on one axis, so from the entrance you see through every room to the last. Here each room (a bay) holds one work on a plinth under a spotlight, the works alternate between the left and right walls, and the visitor is walked from one fixed vantage point to the next. Everything you read is gallery wall text in real HTML: wall labels, catalogue numbers, captions and a catalogue entry for each work. The 3D rooms are decoration behind it, never the content.

| Gallery convention | Carries                                                                                                                                             |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catalogue number   | One per project, in catalogue order (`exhibits` in `lib/gallery.ts`): "No. 03"                                                                      |
| Bay                | One per work, in the same order; odd numbers hang on the left wall, even on the right (`sideOf`)                                                    |
| Form               | A procedural sculpture per work (monolith, ring, stack, arch, orb, fold, colonnade, lintel, slab)                                                   |
| Collection         | Status: On view = active (bronze), Permanent collection = maintained (plaster), Work in progress = wip (wire frame), In storage = archived (basalt) |
| Medium             | The stack, as wall text sets it: "Next.js, TypeScript and Stripe" (`medium`)                                                                        |
| Height             | The size of the stack, 4 to 9, sets how tall the work stands (`heightFor`)                                                                          |
| Galleries I to IV  | Header nav: I Works, II Experience, III Lab, IV About; `g` then 1 to 7 jumps, `g h` home                                                            |
| Off-plan rooms     | Now (Currently on view), Ask (Visitor book), Resume (Curriculum vitae), Owner (Staff only)                                                          |
| Chronology wall    | Every role as a bar on one month axis from the first start to today, newest first (`hangPlan`)                                                      |

## Tokens (`flavors/enfilade/styles.css`)

- **Daylight** (light): limewash plaster ground `#ebe8e2`, ink `#18191a`, patinated bronze `#2c5a4b` for links, the current page and focus.
- **After hours** (dark): the house lights down, ground `#121211`, ink `#ece8e0`, patina lifted to `#93c7b3`. Beams and pools of light read only in this theme at full strength.
- Each colour is one `light-dark()` pair, flipped by the shared `color-scheme.css`. Every text pair is AA or better on both grounds.
- The rooms read their own tokens (`--color-scene-*`) through `tokenColor`: wall, wall shade, floor, ceiling, plinth, plaster, bronze, basalt, frame, spot and shadow. The drawn plates use the same tokens as SVG fills, so both themes and print follow without a second palette.
- The page background is a soft overhead wash on `html` (not `body`), so the session canvas at z-index -1 shows through.

## Type

- **Instrument Serif** for the name, titles and statements; its italic sets every work's title (`work-title`), as a catalogue does.
- **Instrument Sans** for everything you read, and tracked small caps (`smallcaps`) for wall-label furniture: catalogue numbers, collections, captions.
- Three preloads: the serif roman, its italic and the sans. No weight the files do not carry is ever asked for.

## Layout and chrome

- **Header.** The name in the serif and "Enfilade · a retrospective"; the four galleries with their numerals, the current one underlined in bronze; then Resume, the Search trigger (`ShortcutLabel`), the house lights (theme) and Customize. Below `lg` the nav drops to its own row.
- **Page header** (`components/primitives/page-header.tsx`): "Gallery II · Chronology", the title, the lede and a short facts row.
- **Footer.** Enquiries with Copy email, the other rooms, RSS and socials, then the colophon: where it is hung, the typefaces, visitors through the door (visitor count) and "Change edition".

## Pages

- **Home: the walk.** The entrance (name, headline, works, practising since, studio), the chronology wall, then four featured works, each a station with its wall label on the side away from the work, then the exit, looking back, with the rest of the collection, and what is currently on view. On `lg` the rooms stand sticky behind the text and the camera walks to each station as it crosses the middle of the screen; a small bottom bar names the station ("No. 03 leetcode 3/6") with previous and next buttons, and the arrow keys or `j` and `k` step along while the walk is on screen. On phones each station carries its own drawn room above its label: a vertical sequence, not a shrunken scene. Phone plates use a tight lens (`tight`): it opens only as far as a 5:4 frame and lets the room crop at the sides, so the work keeps its size in a tall frame.
- **Works (/projects):** the hang in plan, ceiling lifted, then the full catalogue as a numbered list with medium and collection. Pointing at or focusing an entry lights its work in the plan.
- **Catalogue entry (/projects/[slug]):** an installation view of the work in its bay, "Installation view, Gallery I, bay VI"; the entry (italic title, tagline, a tombstone of year, medium, collection and where it hangs); the catalogue essay with a drop cap; materials; the works either side.
- **Experience (/work):** the chronology wall at full size, then each role's notes, "Role 03 · Closed".
- **About:** the statement set large, skills, training and enquiries.
- **Now, Ask, Lab, Resume, Owner:** "Currently on view", the visitor book, the project space, the curriculum vitae (one warm-white sheet, black on white in print), staff only.
- **404:** "This plinth is _empty_": an empty bay past the end of the hall, every room listed.

## Motion and interaction

- **Fixed vantage points.** The camera never free-roams. `lib/scene/hall.ts` defines every station (`vantage`): the entrance standing a little right of the axis and turned toward the left wall, so the line of doorways vanishes at about two thirds of the frame, clear of the name; each work from across its bay at eye height and three quarters; the exit just inside the last bay, turned back toward the left wall so the doorways frame the works hung on the way; the plan from above, and the empty bay. A walk between two eases slow to leave and slow to arrive (`walkEase`, a cubic in-out), takes 0.9 to 2.4 s by distance (`walkSeconds`), dips the eye a few centimetres mid-step and lets the gaze lead the feet (`walkPoint`, writing into reused buffers, so a walk allocates nothing per frame). A new route or a new hang arrives without walking. The walk tween runs on the shared clock and the frame loop goes idle the moment it lands.
- **Light follows attention.** The focused work's key spot comes up, its neighbours take a softer fill, the rest rest. Pointing at a wall label (`data-scene-item="work:<n>"`) lights its work.
- **Parallax.** A hand's breadth of damped parallax from a fine pointer only.
- **Zero idle frames.** Frames run through the shared clock only while walking, fading lights or settling parallax; an idle page renders nothing.
- **Page changes** cross-fade with the house lights dimming and lifting (View Transitions); the header and the canvas keep their place.
- **Keyboard and announcements.** The station bar's buttons and the arrow, `j` and `k` keys step stations; the bar's station name is a polite live region, so a screen reader hears each arrival.
- **Motion off or reduced:** the scene loader never mounts, so the drawn plates are the whole picture; the walk jumps between stations and the plates swap without transition.

## 3D: the galleries

One persistent R3F scene in the shared session's viewport mode (`createSessionScene` with `viewport`, `components/scene/scene-root.tsx`): one fixed canvas behind the page, lent to each page's `[data-scene-slot]` (`components/scene/stage.tsx`).

- **Procedural and light.** The architecture is merged into a handful of meshes: floor, ceiling, walls with their doorway partitions, laylights. Works are extruded silhouettes (`lib/scene/forms.ts`), the wire-frame material is edges only. Plinths, labels and contact shadows are merged. All beams are one vertex-coloured additive mesh and all pools another, repainted only when a light changes. Hemisphere fill (daylight in the light theme: the warm ceiling bounce mixed with white at an intensity near pi, because the Lambert albedo is divided by pi; the dark theme keeps the spotlit night), one key spotlight (shadows at tier 2 only) and two neighbour fills. No models, no textures but two small canvas ramps; the beam ramp feathers at its sides so a beam reads as light, not a panel. On the plan the walls are cut at plan height like a drawn plan and the lintels hide, in the scene and the plates alike.
- **The hang travels on the slot.** `data-scene-board` carries `encodePlan`: the focus and three characters a work (form, material, height), so the server decides the hang and the client never fetches.
- **Lens fitting.** Every vantage is composed for 16:10; narrower frames open the lens until the composed width fits (`fitFov`), in the canvas and the plates alike.
- **Disposal.** Every geometry, material, texture and the shadow map are disposed when the world unmounts; the theme recolours in place (`watchTheme`).
- **Fallback.** `components/plates/room-plate.tsx` draws the same rooms as SVG through a pinhole projector (`lib/scene/project.ts`) from the identical vantages, painter-sorted (works and doorway walls in one order by depth from the camera, so looking back the near wall covers the far work), with near-plane clipping and polygons wholly off the plate dropped. It is the poster until the first frame, the whole picture on phones, with motion reduced, on tier 0 or a lost WebGL context, and in print. On home only the plates near the current station are drawn (`StationPlates`, a small client component), which cut the home HTML from about 480 KB to under 200 KB.
- **Print.** Always the light palette, whichever theme is on screen; the skip link hides; the chronology bars and solid buttons print their backgrounds.

## Sound

Six voices on the shared engine (`lib/sound/voices.ts`): a quiet building of felt, oak and brass, gains at or under 0.12.

| Voice   | Sound                                       | Plays on                           |
| ------- | ------------------------------------------- | ---------------------------------- |
| `step`  | A soft step on a sealed oak floor           | Links (pointer only)               |
| `press` | A fingertip on an oak bench                 | Buttons                            |
| `latch` | A brass latch, two soft clicks              | Switches, radios, the house lights |
| `door`  | A cabinet door on felt stops                | Disclosures; turning sound on      |
| `chime` | The opening bell, a fifth apart             | Copy email                         |
| `seal`  | The visitor book closing, a breath of paper | A question or reply sent           |

Touch taps buzz through the shared `TouchHaptics`.

## Budgets

Measured with `bun run build && bun run budget` (fallback content, no Sanity env) on this branch:

| Route                  | Initial JS (gz) | Ceiling |
| ---------------------- | --------------: | ------: |
| Home                   |        167.9 KB |  180 KB |
| Text pages             |        159.2 KB |  180 KB |
| `/projects/<slug>`     |        164.5 KB |  180 KB |
| `/resume`              |        159.8 KB |  180 KB |
| `/owner`               |        163.6 KB |  180 KB |
| `/ask`                 |        174.4 KB |  240 KB |
| `/lab/signature-field` |        162.0 KB |  170 KB |
| Fonts                  |      3 preloads |       3 |

- The scene loader (three.js, R3F and the world) is lazy and mounts only when motion is on, so none of it is in the initial chunks; the walk and the plates are server HTML plus two small client components.
- The ⌘K dialog and the author's moderation tools are lazy too.

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.en.prefs`), `lib/scene/*` (session viewport mode, clock, store, dom, colors) and `components/semantic/scene/*`, `lib/command/standard-actions.ts` with `use-command-dialog`, `use-command-menu`, `use-command-trigger` and `use-trigger-toggle`, `ShortcutLabel`, `ClickSound` with `voiceFor` and `onToggle`, `TouchHaptics`, the ask hooks and loaders, `lib/data/project-page.ts`, `lib/resume/load.ts`, `getSiteIdentity`, the lab hooks, `use-link-preview`, `use-visitor-count` and `use-copy-email`. In shared code it changed one thing: `use-command-dialog` times the `g` jump from the key events' own timestamps, not from when they are handled, so a busy main thread (a shader compiling) cannot turn `g 1` into a search for "g1". The editions e2e opens Customize only when it is not already open. Otherwise the registry, picker specimen, cn tables, e2e shape and visual-baseline lists gain one entry each.
