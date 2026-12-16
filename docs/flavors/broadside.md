# Broadside

The Broadside edition (registry id `broadside`, prefs key `hr.bs.prefs`) presents the portfolio as one oversized printed sheet. Type is the main material: huge, kinetic and set in a variable width face. One restrained 3D element, a bent paper sheet, carries a printed plate for each project and frames the work instead of competing with it.

| Convention | Carries                                                                                     |
| ---------- | ------------------------------------------------------------------------------------------- |
| Sheet (Nº) | Each page has a number from `content.ts` (00 cover, 01 projects, 02 experience, 03 lab ...) |
| Plate      | One per project plus the cover, in catalogue order (`lib/plates.ts`), counted from the data |
| Stock      | The theme: bone (light) and ink (dark), set in Customize and by the header toggle           |
| Signal     | A lime used for the cursor disc, primary buttons and the case-study next link               |
| Crop marks | Fixed corner marks and a scroll rail (`components/site/frame.tsx`), hidden in print         |

## Type

- Display: Anybody, variable width axis. Page titles and the hero name are fitted to the longest word (`fitChars`, `--chars`; the serif surname is weighted at 0.72) so none crosses into the sheet or off a phone. The hero name and every page title widen under a fine pointer (`KineticHeading`, an inline `font-stretch` per letter while the pointer is over it) and on scroll through CSS scroll-driven animations (`.scroll-wide`, `.scroll-narrow`), guarded by `@supports` and `[data-motion=on]`. Letters inherit the heading's width (`.kinetic`), so the hero really narrows as it scrolls away.
- Text: Instrument Sans (weight axis only, to hold the two-preload font budget). Accent: Instrument Serif italic, not preloaded.
- Reduced motion, or the 3D sheet turned off, sets everything static. The real text is always present for assistive tech; the letter spans are `aria-hidden`.

## Palette

Bone `#e5e3d9` and ink `#0b0c0a` grounds, lime signal `#c9f23a`, moss `#3a5700` where signal must be text. Tokens live in `flavors/broadside/styles.css` as `light-dark()` pairs; the scene reads `--color-scene-*` through `tokenColor`.

## The sheet (3D)

A 21 by 29 vertex plane, bent on the CPU in place (`bendInto` in `lib/scene/sheet.ts`, only when the bend changes). The scene is split by job: `components/scene/sheet-mesh.ts` (paper, back and shadow), `plate-texture.ts` (the printed face), `lib/scene/motion.ts` (the damped lean, curl and ruffle, pure and tested) and `world.tsx` (the controller). Nothing allocates per frame; the slot's plates are re-read only when the route or resting plate changes, and the leaf voice plays once per new plate. It swaps its printed plate with a ruffle when a project row is hovered or focused (`data-scene-item="plate:<slug>"`), curls with scroll velocity and leans toward the pointer. One `SceneSlot` per page rides the S2 viewport session (`components/scene`); the shared clock gives zero idle frames. With the scene off, reduced motion or print, an SVG poster of the plate is shown instead.

## Pages

Header: the stock toggle shows on phones as an icon. Home (hero, experience index, selected work, ask), Projects (grouped by status), Project (case study: facts in the head, a sticky "On this sheet" nav that marks the section being read, the brief, stack index, previous and next as `SiblingLink`), Experience (career line), About, Now (log), Ask (request book with its three steps set in the header on wide screens and under the slip on phones; thread; list pages), Lab, Resume, Owner (the proof desk), 404 (a misprint: the title's lime plate is printed off register).

## Interaction

Custom cursor (the shared `useCursorFollow`; a difference dot, blended on the fixed root since a blend inside it only mixes with the empty root, that grows into a lime labelled disc at full size, via `data-cursor`; a control without a label gets a small disc), magnetic buttons, a clip-path wipe page transition, Search command (`ShortcutLabel` hint), Customize popover (shared `use-command-trigger` and `use-trigger-toggle`), sound voices: leaf, thock, snap, rustle, chime, fold.

## Verified

Type-check, ESLint, unit tests, build, per-route budgets for every `/f/broadside/*` route, axe (serious and critical) in light and dark on desktop and mobile, the shared edition e2e specs, and screenshots at 1440 and 390 in both themes.

## Checked in the polish pass

Zero WebGL draws while idle and after a pointer lean settles (home, a project, about); the shared S2 session keeps its own rAF poll, as on every scene edition. Frame sequences for the plate swap, scroll curl, kinetic type, page wipe and cursor disc. Not checked: a real GPU, real touch hardware, sound by ear. Visual baselines are generated with `bun run visual-baseline` (the harness already lists this edition) and are not committed.

## Senior review (2026-12-16)

Fixed: plate swaps replayed the leaf voice every 160ms until the crest; pointing away mid-ruffle printed the stale plate; per-frame allocation in the bend (an array per vertex), the fallback plate and the camera; scene listeners lost on a remount; kinetic letters pinned their own width so the hero never narrowed on scroll, and the wave drifted after a wheel scroll; the slip transitioned a nonexistent `shadow` property, the author's slip lost its hairline and was told it awaits approval; the cursor's difference blend never blended; ink-stock prints had black margins and printed the skip link; the case-study rail was an aside named "Facts"; the footer address broke mid-word on phones.

Checked on a production build in headless Chromium (software WebGL): zero draws over 3s idle and after a pointer lean or a plate swap settles (home, a project, about); the hero's computed `font-stretch` goes 108% to 70% across the exit range; keyboard order on home and a case study follows the visual order with a visible ring on every stop; `/resume` prints to two A4 pages, black on white, from the ink stock; screenshots at 1440 and 390 in both stocks for home, a project, ask, owner, resume, 404 and the dark inner pages. Not checked: a real GPU, real touch hardware, sound by ear, a screen reader.
