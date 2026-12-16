# Kiln Book

Last updated: 2026-12-16 on `design/flavor-ceramics-3d` from `8a75859` (independent review applied).

The Kiln Book edition (registry id `kiln`) presents the portfolio as a ceramics studio catalogue. Every project is a thrown vessel: its profile is generated, deterministically, from the project's own data, and it is glazed according to the project's character. Selecting a piece throws it on a slowly turning wheel, rising from a lump of clay, then fires the glaze and sets it on the shelf under soft studio light. The same project always throws the same pot; two projects never share one.

| Studio convention | Carries                                                                                                                         |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Catalogue number  | `No. 03`, the project's place in the catalogue order                                                                            |
| Form              | The family (cup, bowl, cylinder, jar, vase, bottle, moon jar), chosen by the number of distinct tools in the stack, then seeded |
| Height            | Seasons on the wheel: years since the project began, inclusive, clamped 1 to 12; an undated project is one season               |
| Finish            | Active = gloss ("In the kiln"), maintained = satin ("Fired, in use"), archived = crackle ("Crazed, retired"), in progress = raw |
| Glaze             | One of eight recipes (celadon, tenmoku, shino, ash, chun, tin, kaki, dolomite) drawn from those the finish allows               |
| Clay body         | Porcelain, stoneware, speckled stoneware or earthenware, by form and the glaze's atmosphere                                     |
| Firing cone       | Cone 04 for earthenware, Cone 6 for oxidation glazes, Cone 10 for reduction                                                     |
| Glaze recipe      | The stack as parts per hundred, the first tool weighing most; the parts always add to 100                                       |
| Dimensions        | Height, widest diameter and rim in millimetres, capacity to the brim in ml, all measured from the generated section             |
| Kiln log          | Experience as firings, newest first, numbered from the oldest; the current role is still in the kiln (accent)                   |

Every label is a metaphor kept honest: the numbers in a caption are measured from the generator or counted from the data (`lib/catalogue.ts`, `lib/vessel/*`), never typed in.

## The generator (`flavors/kiln/lib/vessel`)

- `random.ts`: FNV-1a over the NFC-normalised slug seeds a mulberry32 generator; no `Math.random` anywhere in a pot.
- `form.ts`: `readSource` turns whatever the CMS sends into a clean input (a non-numeric or out-of-range year is undated, an unknown status is `unknown`, blank or repeated stack entries are dropped, an empty slug is `vessel`). `vesselParams` picks the family, proportions, a seeded control polygon, glaze, clay, the dipped glaze line (three waves and four drips) and the crackle scale. `encodeVessel`/`decodeVessel` round-trip the input through `data-scene-board` as `k1|year|parts|status|now|slug` (slug URI-encoded, so unicode survives). `edgeAt` is the dipped edge; the shader computes the same sum.
- `profile.ts`: `throwSection` runs a centripetal Catmull-Rom spline through the control polygon and builds a closed section (foot ring, outside wall, lip, inside wall, floor) with wall thickness, arc length, smoothed curvature (where glaze pools and breaks) and capacity.
- `lathe.ts`: `latheBuffers` spins the section into flat typed arrays once, with every vertex's position on the lump beside its thrown position.
- `plate.ts`: `drawPlate` projects the same section with the scene's camera elevation into an SVG plate: body, glaze over the dipped edge, mouth, banded shading, throwing rings, speckle, crackle, crawl islands and the contact shadow. The silhouette stops at the crown of the lip, and the mouth shows the far inside wall (lit glaze at the lip falling into warm umber shade, deeper in a narrow pot than an open bowl), so no pot reads as lidded. This is the poster, the shelf thumbnail, the print plate and the tier-0 fallback, so the static and live pots are the same pot in the same colours.

Covered by `lib/vessel/__tests__/vessel.test.ts` (determinism, variety, odd data, board round-trip, lathe buffers) and `lib/__tests__/catalogue.test.ts`.

## Tokens (`flavors/kiln/styles.css`)

- **Studio** (light): limewashed wall `#ebe5db`, raised card `#f4efe7`, ink `#262019`, soft `#51483e`.
- **Kiln** (dark): the kiln room at night `#1a1714`, ink `#ece4d8`, soft `#c2b8aa`.
- **One accent:** celadon, `#2f5d4c` by day and `#95c4ae` at night, for links, focus, the selected piece and what is still in the kiln. Glaze and clay colours belong to the pots only.
- Shelf, shelf edge and wall tones draw the stage the pot stands on; the scene reads its light from `--color-scene-*` through `tokenColor` and re-reads them on a theme change.

## Type

- **Cormorant Garamond** (variable) for titles, names and catalogue numbers; its italic, not preloaded, for the second word of a title.
- **Ysabeau Office** (variable), the humanist sans by the same designer, for everything you read and the small tracked labels.

## Layout and chrome

- **Header.** The name in Cormorant with "Kiln Book"; the four pages numbered 01 to 04, the current one underlined in celadon; then Resume, the Search trigger (`use-command-trigger`), Studio/Kiln and Customize (`use-trigger-toggle`, Base UI popover). Below `md` the nav takes its own row.
- **Stage.** `components/vessel/stage.tsx`: the wall and shelf drawn in CSS, the poster plate, then the live canvas over it. The wall and shelf never fade, so the handoff only swaps the pot.
- **Caption.** Catalogue number, title, form, clay, glaze, finish chip, dimensions, capacity and cone, set like a museum caption.
- **Shelf.** Every piece at one millimetre scale on ruled shelves, so a tea bowl reads small beside a bottle.
- **Footer.** Correspondence, the other pages, social links, the colophon and "Change edition".

## Pages

- **Home:** the maker and five pieces on the wheel (toggle buttons, `aria-pressed`); selecting one throws it and a polite status says one line ("No. 03, leetcode: lidless jar on the stage."), never the whole caption. Then the kiln log and the full shelf.
- **Projects:** the shelf, then the pieces grouped by finish, each with its plate and caption.
- **Project:** a sticky stage with "Throw it again", the caption, maker's notes, the glaze recipe as a table, the firing record, the studio photograph and the neighbouring pieces.
- **Experience (/work):** the kiln log enlarged, then each firing.
- **About, Now, Ask, Lab, Resume, Owner:** the same header (label, title, lede, ruled facts). Ask is the enquiry book; the owner sign-in reads its passphrase through a ref (no `name` attribute).
- **404:** a waster: a pot that cracked in the kiln (a fracture clip over a generated plate), with every page listed.

## Motion and interaction

- **The throw (the signature).** The previous pot is reclaimed (0.55 s), a lump drops onto the wheel head (0.42 s), and the wall rises from the lump over 2.5 s: the shader mixes each vertex from its lump position to its thrown position with a staggered ease, so the foot is set first and the lip last, with a slight wobble that dies away. The glaze then fires (1.45 s, colour and gloss developing from dull raw glaze), the wheel slows over 1.6 s and sinks away, and the pot rests at an angle that turns its drips to the light.
- **Turning.** A sideways drag turns the pot; a vertical drag is left to the page. No wheel or touch handlers; the host is `touch-action: pan-y`. Letting go mid-move flings the pot (its release speed, capped at 14 rad/s), and it slows to a stop in about two seconds; letting go after holding still (more than 80 ms since the last move) does not coast. A held pot lets the clock sleep, since each move kicks it, and lost pointer capture ends the drag.
- **Zero idle frames.** `settle(studio.frame(...))` keeps the shared clock awake only while throwing, firing, turning or reframing.
- **Reduced motion, 3D off, low power, no WebGL:** the loader is never mounted and the SVG plate stands alone. A board change without motion shows the next pot at once.

## 3D: the studio

One persistent R3F scene through the shared session (`lib/scene`), in viewport mode: a fixed canvas tracks the stage's slot (`data-scene-slot`) and the scene board says which pot to show.

- `components/scene/vessel-material.ts`: one `ShaderMaterial` per pot. Throw, fire and wobble are uniforms; the fragment shader layers clay, glaze thickness (pooling in recesses, breaking thin on rims and ridges), sparse iron speckle, a few crawl islands, crackle (stained Voronoi hairlines at tier 2), gloss and a soft studio light; mid-firing the glaze warms with the kiln's heat (most where it is thick) rather than turning flat orange; and ends with `tonemapping_fragment` and `colorspace_fragment` so the live pot matches the sRGB poster.
- `components/scene/studio.ts`: the pot cache (LRU of 4, disposing geometry and material on eviction), the wheel head, the contact shadow, timing, turning and camera framing (only when the span or aspect changes). No allocations per frame.
- `components/scene/bind-studio.ts`: subscribes to the board, the theme and "Throw it again" on mount and detaches all three on cleanup, disposing the GPU resources (tested under a StrictMode double mount).
- Context loss drops the session to tier 0 and the poster returns (checked by forcing `WEBGL_lose_context`; navigation afterwards stays on posters with no errors).
- The stage (`view-transition-name: stage`) and the session canvas (`scene`) are named apart, so page transitions never snapshot two elements under one name.
- The shader's quality (`HQ`: Voronoi crackle, three-octave noise) follows the tier: `bind-studio.ts` subscribes to it, and on a step down every cached pot's material swaps its defines and recompiles on its next draw (`Studio.setQuality`), while later pots are thrown at the lighter detail. Tier 0 hands the slot back to the poster.
- The canvas is `aria-hidden`; everything it shows is in HTML.

## Sound

Synthesized by the shared engine; `flavors/kiln/lib/sound/voices.ts`.

| Voice   | Sound                             | Plays on                |
| ------- | --------------------------------- | ----------------------- |
| `tap`   | A fingernail on a glazed rim      | Links                   |
| `set`   | A pot set down on a board         | Buttons                 |
| `lid`   | A lid seated                      | Switches, radios, theme |
| `wheel` | The wheel's bearing               | Disclosures             |
| `ping`  | A glaze crazing in a cooling kiln | Copy email              |
| `latch` | The kiln door latched             | An enquiry sent (Ask)   |

## Print

Print hides the canvas and the chrome and forces the poster plate visible with no fade (a page printed while the live pot hid the plate would otherwise print it translucent), so each piece prints as a catalogue plate with its caption, recipe and firing record, standing on a hairline at the shelf line. "Throw it again" and the closing shelf stay off paper; the resume prints as a plain curriculum.

## Picker tile

The `/flavors` tile (`flavors/picker/specimens.tsx`) draws three real pots from the generator at one scale on a shelf, so the tile previews the edition's own plates.

## Budgets

Measured with `node node_modules/next/dist/bin/next build && bun run budget` (fallback content):

| Route                  | Initial JS (gz) | Ceiling |
| ---------------------- | --------------: | ------: |
| Home                   |        172.2 KB |  180 KB |
| Text pages             |        163.4 KB |  180 KB |
| `/projects/<slug>`     |        175.2 KB |  180 KB |
| `/ask`                 |        178.7 KB |  240 KB |
| `/lab/signature-field` |        166.2 KB |  170 KB |
| Fonts                  |      2 preloads |       3 |

The scene loader and the command dialog are lazy.

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.kb.prefs`), `lib/scene/*` and `components/semantic/scene/*`, `lib/command/*` with `use-command-trigger` and `use-trigger-toggle`, the shared shortcut hint, `getSiteIdentity`, `ClickSound` with `voiceFor` and `onToggle`, the ask hooks and loaders, `lib/data/project-page.ts`, `lib/resume/load.ts`, the lab shader and accent hook. It adds nothing to shared code.
