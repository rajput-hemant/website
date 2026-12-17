# Raking Light

Last updated: 2026-12-17.

The Raking Light edition (registry id `raking`) sets the whole portfolio as one dry stone garden in the karesansui manner, seen from a low veranda: a field of raked gravel, a few set stones, each stone a project, raked round in concentric rings. The visitor can rake the gravel with the pointer, and the light on it is the light where the visitor is, at their own time of day. The page around it is quiet and editorial, with a lot of empty ground.

| Raking Light convention | Carries                                                                                                        |
| ----------------------- | -------------------------------------------------------------------------------------------------------------- |
| Stone                   | One per project, numbered in garden order (`01`)                                                               |
| Form                    | Status and featured: standing, arching, reclining or table stone                                               |
| Size                    | `0.12 + 0.017 x stack` metres of mean radius, plus 0.05 for a featured project                                 |
| Stretch, angle, surface | From the slug hash: plan-view ellipse ratio, the turn on the ground, three octaves of lumps shaped by the form |
| Groups                  | Odd groups only (`9 -> 5, 3, 1`), placed on asymmetric anchors and relaxed apart, never centred                |
| Rings                   | Four rings at a 0.068 m pitch round each group, joined by a smooth union; straight rows everywhere else        |
| Light                   | The visitor's local hour: low raking light at morning and evening, flat at noon, moonlight in the dark theme   |
| Selection               | Pointing at a row in the key, or the project's own page, rings that stone in the one accent colour             |
| Parts                   | The garden, The stones, Chronology, Studies, Biography, In the studio, Correspondence, Curriculum vitae        |

## The model (`flavors/raking/lib/garden`)

Pure, deterministic and tested (`lib/__tests__/garden.test.ts`); the poster, the labels, the picker tile and the scene all read the same model.

- `hash.ts`: FNV-1a and mulberry32.
- `stones.ts`: a project to a stone (form, size, stretch, angle, seed); `withArticle`, `plausibleYear`.
- `layout.ts`: `groupSizes` (odd parts, largest first), the anchors per frame shape, 60 rounds of relaxation and a final hard clamp into the safe band, `groupsInWords` for the caption.
- `frame.ts`: two frames, wide (2:1 from 768 px, FOV 19) and tall (4:5, FOV 30), the projection to screen and its inverse onto the ground (`groundAt`), fog distances scaled to the garden's reach.
- `field.ts`: a smooth-union ellipse distance field that defines the rings. The same function exists in TypeScript and in GLSL (`GARDEN_FIELD_GLSL`), so the drawing and the shader agree to the pixel. `rakedHeight` gives the gravel's height anywhere.
- `surface.ts`: value noise and the stone surface.
- `light.ts`: `lightAt(hour, dark)`: the sun crosses behind the garden from left to right, its elevation `lerp(10, 64, sin(pi t)^1.4)` degrees; at night (dark theme) a cool moon at 19 degrees. `phaseOf` names it for the caption.
- `model.ts`: `gardenModel(sources, shape)`, `encodeBoard`/`decodeBoard` for the scene store, `stoneItem` and `figureOf`.
- `drawing.ts`: the static drawing: rows (never closer than about 3px as shown, so the far rows do not fill in), ring contours (marching squares, simplified), stone silhouettes (convex hulls of the projected surface), foot shadows, the focus ring and the labels. Each figure goes on a hairline above its stone, or, where that would land on another stone or figure, level to its left or right or below its foot (`placeLabels`, nearer stones first, measured in the tag's own em); the side is per plate shape (`data-wside`, `data-tside`).
- `rake.ts`: the visitor's raking as a 192 x 144 RGBA float map (freshness, stroke direction, signed offset across the stroke), stamped along strokes and settled on an exponential (four seconds to a third). Stones block the rake.

Odd data is covered: no projects (an empty raked garden), one, two, many (up to 24 in the shader), unknown statuses, non-numeric years, unicode and empty slugs.

## Tokens (`flavors/raking/styles.css`)

- **Daylight** (light): paper `#efede7`, ink `#1c1c1a`, gravel `#dad6cb`. **Moonlight** (dark): `#101214`, `#e4e2dc`, a blue-grey gravel `#59626c`.
- One accent, bengara red: `#a33a22` by day, `#e48a6c` by moonlight. It marks the current nav item, the active link, the ring round a chosen stone and focus. Nothing else is coloured.
- Every colour is one `light-dark()` pair pinned by `data-theme`; print resolves to the daylight values.

## Type

- **Hedvig Letters Serif** (variable, weight 400 only) for display and reading text.
- **Red Hat Text** 500 for the interface, labels and small caps.
- Two preloads.

## Layout and chrome

- **Header.** The name and "Raking Light" in small caps, the four primary pages (a small ellipse marks the current one), Resume, ⌘K, "Moonlight" or "Daylight", Customize. At 390 the nav takes its own row and the theme lives in Customize.
- **The garden plate.** A full-bleed band, 2:1 wide and 4:5 tall, faded at the sides into the page, with a thin dark veranda edge at its foot. Labels are figures on fine leaders, placed by CSS custom properties from the model, so nothing shifts when the scene arrives; no figure ever stands on another stone (tested).
- **Footer.** Email and Copy email, the other pages and socials, then the colophon.

## Pages

- **Home:** the name, the line and three links, then the garden with its caption ("Lit as it is lit where you are: morning."), Chronology, and the key to the stones.
- **Projects:** the garden, the counts in words, and the full key (a plan-view glyph per stone, number, name, line, form, year).
- **Project:** the facts, the same garden with this stone ringed in red, the story, an aside with the stone's glyph and its form in words ("An arching stone, 2024."), and the stones either side. `dynamicParams = true`.
- **Experience, About, Now, Ask, Lab, Resume, Owner:** the shared contracts in this type and palette. The resume prints black on white on one A4 sheet (fallback content measured; print sets the root at 10.5px). The owner passphrase input has no `name` and is read through a ref.
- **404:** "Only the rings are left here": the drawing of a garden with one large stone lifted out, set by hand a little right of centre and up from the veranda, its rings still raked round nothing; 2:1 wide and 4:5 on phones, like the plate.

## Motion and interaction

- **Raking (the signature).** A fine pointer moving over the gravel rakes it; on touch, a drag rakes (`touch-action: pan-y`, so a vertical swipe still scrolls). Grooves follow the stroke, curve with it and part round the stones, then settle back into the garden's own pattern over a few seconds. The map is uploaded only while it changes; once it is clear the world calls `settle()` and the shared clock sleeps: measured, zero draw calls in three idle seconds after raking.
- **Selection.** Hovering or focusing a key row (`data-scene-item="stone:<n>"`) rings that stone in the live scene; the project page fixes it. The row's figure on the plate and the row's own glyph mark from the DOM (`PlateHover`, `:hover`, `:focus-visible`), not from the scene's `active`, so they follow the key with motion off, without WebGL, and while the plate is scrolled away and the scene sleeps.
- **Motion off or reduced:** the scene never mounts; the poster is the same garden, still, drawn from the same model. Page changes crossfade.

## 3D

R3F in the shared session root in slot mode (`createSessionScene`), mounted lazily into the plate's slot.

- Two draws: the gravel (one plane out to the fog distance) and every stone in one merged geometry (icosahedron detail 9, displaced by the model's surface).
- Gravel `ShaderMaterial`: vertex displacement from the raked height plus the rake map; in the fragment, finite-difference normals, one self-shadow sample, an ellipsoid shadow ray per stone faded by reach, contact occlusion, grain, the accent ring, fog. The stone material adds mottling, bump, rim and bounce. Both end with `colorspace_fragment`.
- Colours come from CSS tokens and follow the theme (`watchTheme`); the light is recomputed on attach and on theme change.
- `frame()` writes uniforms in place; there are no allocations per frame.
- `attach` subscribes to the store and the theme; `detach` unsubscribes and frees both geometries, the rake texture and both materials (`components/scene/__tests__/garden-world.test.ts` attaches, detaches and attaches again and counts the disposals).
- `SceneMonitor` steps down tiers; context loss or tier 0 brings the poster back.

## Sound

The shared engine (`lib/sound/voices.ts` in this edition): `tap`, `pluck`, `lamp`, `draught`, `chime`, `hang`, pitched lower and drier, wood and stone.

## Budgets

Measured with `next build` and `bun run budget` (fallback content):

| Route                  | Initial JS (gz) | Ceiling |
| ---------------------- | --------------: | ------: |
| Home and text pages    |        160.0 KB |  180 KB |
| `/projects/<slug>`     |        164.6 KB |  180 KB |
| `/owner`               |        162.9 KB |  180 KB |
| `/ask`                 |        173.9 KB |  240 KB |
| `/lab/signature-field` |        161.4 KB |  170 KB |
| Fonts                  |      2 preloads |       3 |

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.rl.prefs`), `lib/scene/*` and `components/semantic/scene/*`, the shared command, ask, resume, lab and link-preview hooks, `ClickSound`, `TouchHaptics`, `use-copy-email`. It adds nothing to shared code. The picker tile is drawn from the sample projects by `drawGarden`.

## Known limits

- In software WebGL (SwiftShader) the performance monitor drops the scene to the poster while raking; on real GPUs it stays live. Raking and settling were verified with the monitor held.
