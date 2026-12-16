# Lens

Last updated: 2026-12-16 on `design/flavor-glass-3d` (after the independent review).

The Lens edition (registry id `lens`) is an optical bench. One piece of procedural glass floats over a plate of type, and the work is read through it: refracted, magnified and split into colour at the edges. Around it the page is quiet: large light type, generous space and a small mono vocabulary borrowed from optics (plate, glass, index, Abbe number, prescription, focal point). The metaphor is kept honest: every glass is a real catalogue glass with its real indices, every lens form comes from a project's slug, and every element in the prescription is a role's real dates (`lib/optics.ts`).

| Lens convention | Carries                                                                                                        |
| --------------- | -------------------------------------------------------------------------------------------------------------- |
| Plates          | One per project, in catalogue order (`platesOf`): "Plate 03 / 09"                                              |
| Glass           | The project's state: active N-SF11, maintained F2, in progress N-BK7, archived fused silica (`glasses`)        |
| Readout         | "n 1.785 · V 25.8": the glass's index at the d line and its Abbe number                                        |
| Form            | The lens's cut, hashed from the slug (`formFor`): sides, corner softness, thickness, crown and twist           |
| Prescription    | Experience as an optical path: one element per role, as wide as the role was long, stacked when roles overlap  |
| Page plates     | Projects 01, Experience 02, Lab 03, About 04, Now 05, Ask 06, Resume 07; `g` then the number jumps, `g h` home |

## Tokens (`flavors/lens/styles.css`)

- **Bright field** (light): ground `#f1f2f0`, ink `#131518`, soft `#464b51`, faint `#5f656c`, one accent, the beam `#3b44c9`, for links, focus and the current element.
- **Dark field** (dark): ground `#0c0d0f`, ink `#e9ebe8`, beam `#a9afff`.
- Hairlines are ink at 10% and 30%. The only spectrum on the page is the hairline under the current nav item (`.spectrum`); colour otherwise comes from the glass itself.
- The scene reads `--color-glass-*` (edge, floor, sky, key, tint, shadow) and the ground through `tokenColor`, and follows a theme change at once (`watchTheme`).

## Type

- **Geist** (variable) for everything you read and every title, set light (300) and tight at display sizes.
- **Geist Mono** for the micro type (`micro` utility: 11px, uppercase, tracked, tabular, slashed zero) and figures (`figure`).
- **Instrument Serif** italic for one word in a section title ("Selected _work_", "The optical _path_"). Not preloaded.
- Two preloads (Geist and Geist Mono).

## Layout and chrome

- **Header.** The lens mark and the name; the four primary plates with their numbers; Resume, Search (⌘K), the illumination toggle ("Dark field" or "Bright field", hidden below `md`) and Customize. Below `lg` the plates drop to their own row.
- **Bench layout** (home, projects): text on the left, the bench held in view on the right (`lg:sticky`, a full viewport tall). On a phone the bench is a full-bleed square between the head and the rest. The section drives the glass's turn with scroll.
- **Page header** (work, about, lab, a project, ask, now, resume, owner): "Plate 02 · Prescription", the title, a lede and readouts; the bench on the right on work, about, lab, now and a project. Ask, resume and owner keep the column to themselves, so the composer and the sheet stay near the top on a phone.
- **Footer.** The address large, Copy email, the other pages, RSS and socials, then a colophon (typefaces, the glasses in use), the visitor count ("Observations") and "Change edition".

## The bench (`components/bench`)

The bench is the slot (`data-scene-slot`). It holds three layers, all the same size, so the handover never shifts anything:

1. **The plate** (`plate.tsx`, aria-hidden): the page's or the pointed-at project's micro type, its title on one line (`titleFit`), the optical axis and a scale. It carries the lens's form and glass as `data-plate-form` and `data-plate-glass`. It is the scene's only input: the world photographs it into a canvas texture whenever it changes (Mutation and Resize observers, font loads, theme), never per frame. The photograph is plain `fillText` and `fillRect` of the plate's own computed styles (no foreign content, so the canvas is never tainted), at 1.25 texels per CSS pixel on tier 1 and 1.6 on tier 2, because the glass magnifies it about 1.4 times; no side exceeds 2048 texels.
2. **The poster** (`data-scene-poster`): the drawn lens (`lens-drawing.tsx`, an SVG outline of the same form with a bevel, crease lines and two fringe arcs) over a loupe that clips a copy of the title, scaled 1.24 with a red and violet text shadow. This is the whole lens with motion off, reduced motion, 3D off, tier 0, before WebGL is ready and in print.
3. **The glass**, once the scene is live.

## 3D: the glass

Shared session root in viewport mode (`createSessionScene`, z-index 10, `lens-canvas` view transition name), so one canvas serves every page and survives navigation; the header sits above it.

- **Geometry** (`lib/scene/form-geometry.ts`, pure and tested): a superellipse of revolution on a latitude by longitude grid whose outline is a rounded polygon, the back face turned by the twist. Tier 2 uses 128 by 64, tier 1 80 by 40. Positions and normals are written into preallocated arrays.
- **Re-forming.** Two attribute sets (`position`/`normal` and `position2`/`normal2`) and a `uMorph` uniform. A new plate bakes the current blend into the first set, writes the target into the second and eases the morph over 0.95 s, checked frame by frame (the shared `tween` is not used). The refraction swells in the middle of a re-form (`breath`), a short focus pull.
- **Refraction** (`glass-material.ts`): one pass. Each fragment magnifies toward the glass's projected centre (more for denser glass), bends the view ray through the surface with `refract`, and samples the plate texture once per colour band, at the glass's real C, d and F indices spread four times: seven bands at tier 2 (`SPECTRAL`), three at tier 1. Over that: a tint toward the rim, a dark edge, Fresnel reflection of a small studio (floor, sky, softbox and strip) and one key highlight. No render target and no second pass.
- **Motion.** Each route has a pose (`lib/scene/pose.ts`); scroll progress turns the glass, the pointer leans it (desktop only), the IOR approaches the new glass's indices, all with frame-rate independent damping. The clock stays awake only while something is still moving, then settles: an idle page draws nothing (measured: 0 draw calls in 3 s after settling).
- **Tiers and fallback.** The shared tiers pick the band count and grid. `SceneMonitor` steps a slow device down (DPR 1, then the poster). Context loss and three.js load failure fall back to the poster through the shared session. Motion off or reduced never loads three.js (`scene-gate.tsx`).
- **Verified in a production build** (headless Chromium, SwiftShader): 0 draw calls in 3 s once settled, also after navigating away and back; one texture upload per plate swap and per theme change, two per resize; `WEBGL_lose_context` drops to the poster and later pages keep it. SwiftShader is slow enough that `SceneMonitor` steps it down to the poster within seconds, so these checks ran with the page clock slowed.
- **Disposal.** The world's `dispose` frees both geometries, the glass and shadow materials and the plate texture; its effect starts the subscriptions and observers and tears them down on cleanup, so StrictMode's double effect leaves nothing behind.

## Pages

- **Home:** the name and headline, the bench, the selected plates ("04 of 09 plates"; pointing at one puts it under the glass, and the hint saying so shows only with a fine pointer while the glass is live), the optical path with the four latest roles.
- **The optical path** (`components/path/optical-path.tsx`): an SVG drawing that scales with its column, with its labels (element numbers, years, Now) in HTML placed in percent over it, so the micro type is 11px whether it is drawn half width on home or across /work.
- **Projects:** every plate, and the glasses in use with their indices and Abbe numbers.
- **Project:** the plate under the glass, with its glass, index, Abbe number and year; the notes, the stack as numbered elements, the cut, and the neighbouring plates.
- **Experience (/work):** the optical path drawn large, then every element newest first.
- **About:** the colophon: the bio, the tools, education and contact.
- **Now:** Plate 05 on the bench, what is in focus, then the log by year. `/changelog` redirects to `/now#log`.
- **Ask:** the correspondence: questions numbered `Question 014`, the composer, moderation for the author, pagination.
- **Lab:** the bench of trials; each runs on its own page without the glass.
- **Resume:** the data sheet, one white sheet in both themes, black on white in print.
- **404:** "Nothing at this focal point": the glass turned nearly edge on over a "404" plate, every page listed.
- **Owner:** the passphrase field has no `name` and is read through a ref.

## Sound

Synthesized by the shared engine; recipes in `flavors/lens/lib/sound/voices.ts`, all at or under 0.12 gain and two layers.

| Voice    | Sound                                   | Plays on                                  |
| -------- | --------------------------------------- | ----------------------------------------- |
| `tap`    | A fingernail on a pane of glass         | Links (pointer only)                      |
| `cap`    | A lens cap pressed home                 | Buttons                                   |
| `detent` | The aperture ring dropping into a stop  | Switches, radios, the illumination        |
| `focus`  | The focus ring turned                   | Disclosures                               |
| `ring`   | An element struck lightly, two partials | Copy email                                |
| `seat`   | An element seated in its mount, a ring  | A question or reply sent (plays on touch) |

## Budgets

Measured with a production build and `bun run budget` (fallback content):

| Route                  | Initial JS (gz) | Ceiling |
| ---------------------- | --------------: | ------: |
| Home and text pages    |        161.1 KB |  180 KB |
| `/projects/<slug>`     |        166.3 KB |  180 KB |
| `/resume`              |        161.6 KB |  180 KB |
| `/owner`               |        165.4 KB |  180 KB |
| `/ask`                 |        176.4 KB |  240 KB |
| `/lab/signature-field` |        163.9 KB |  170 KB |
| Fonts                  |      2 preloads |       3 |

The scene loader, the ⌘K dialog, Customize and the link previews are all lazy.

## Shared code this edition uses

`lib/prefs/standard.ts` (own key `hr.ln.prefs`), `lib/scene/*` and `components/semantic/scene/*`, `lib/command/standard-actions.ts` with `use-command-dialog`, `use-command-menu` and `use-command-trigger`, `use-trigger-toggle`, `ClickSound` and `TouchHaptics`, the ask hooks and loaders, `lib/data/project-page.ts`, `lib/resume/load.ts`, the lab stage and accent hook, `use-link-preview`, `use-visitor-count` and `use-copy-email`. It adds nothing to shared code.
