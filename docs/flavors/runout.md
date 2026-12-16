# Run-out

The Run-out edition (registry id `runout`) presents the portfolio as the catalogue of a small independent record label, in the restrained manner of labels that let a quiet sleeve and a small line of type do the work. Every project is a release with a catalogue number; every release is a record that slides out of its sleeve and turns slowly under a reading light. Nothing is typed in: the sleeve, the label, the grooves and every number are generated from the project's data (`lib/release.ts`, `lib/art.ts`).

| Label convention | Carries                                                                                                                       |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Release          | One per project, in catalogue order (`orderProjectsForCatalog`), numbered from 1001: "HR 1003"                                |
| Imprint          | The owner's initials (`imprint`), "RO" when there are none: "HR Records"                                                      |
| Sides A and B    | The stack, cleaned and split in half; A takes the odd one                                                                     |
| Bands            | One band of grooves per track (stack item), width from the name's length, at most 12 a side                                   |
| Matrix number    | Scratched into each side's run-out: "HR 1003 A 2K", from the release's seed                                                   |
| Pressing         | In print = active, Kept in print = maintained, Test pressing = in progress, Out of print = archived, Unlisted = anything else |
| Personnel        | The stack, track by track; pointing at a row lights its band on the live record                                               |
| Sleeve notes     | The case study                                                                                                                |
| Credits          | Catalogue and matrix numbers, the year, the pressing, the label                                                               |
| Discography      | Experience: each role as a small record, one band per calendar year                                                           |
| Liner notes      | About: bio, repertoire (skills), training (education), correspondence                                                         |
| Now playing      | Now and its dated log                                                                                                         |
| Outtakes         | Lab                                                                                                                           |
| Correspondence   | Ask: letters numbered "Letter 014"                                                                                            |
| One-sheet        | Resume, the label's promo sheet, black on white in print                                                                      |

## Tokens (`flavors/runout/styles.css`)

- **Paper** (light): uncoated board `#ecebe6`, ink `#121212`, one accent, a deep viridian `#0e6b58`, for links, focus, the showing release and the current role.
- **Vinyl** (dark): `#121212`, ink `#e9e7e1`, viridian lifted to `#5cc4a7`.
- Each token is one `light-dark()` pair pinned by `data-theme`. Sleeves and labels are printed objects with literal colours, so they look the same in either theme; only the page around them turns.
- `--color-light` is the reading light's filament, read by the SVG still and by the scene through `tokenColor`.

## Type

- **Inter Tight** (variable) for everything, set light (300) for titles and the name, 400 for reading.
- **DM Mono** 400 for the catalogue layer: numbers, credits, dates, kickers (the `mono` utility, small and tabular).
- Two preloads, no faked weights.

## The generator

`lib/release.ts` turns projects into releases (pure, deterministic, FNV-1a seed per slug, name and position). `lib/art.ts` turns a release into drawing primitives in a 1000-unit square: the sleeve (one of five quiet motifs, horizon, field, aperture, plane or rule, in one of six tones, both chosen by catalogue position so neighbours never match and every third sleeve is dark; the motif's measures come from the year, the stack and the title, and the type is large enough to read on a catalogue card), the centre label per side (imprint, catalogue number, title, side, tracks, year, the matrix number on an arc) and the record face (bands, faint grooves, the run-out). The same primitives are drawn as SVG on the server (`components/art`) and onto canvas textures for the live record (`components/scene/press.ts`), so the still and the scene are one composition. The picker's specimen draws from the same generator.

Odd data is covered by tests: an empty stack gives a blank side with one smooth band; an unknown status is "Unlisted"; a non-numeric or zero year is "Undated"; an empty name is "Untitled"; empty and unicode slugs keep stable ASCII keys (`r1001`) for the DOM and view transitions; zero-length roles give one band.

## Pages

- **Home:** the name and the headline beside the turntable, which holds the first featured release; then New releases (featured sleeves; pointing at one puts its record on the turntable), the Discography (latest roles as small records) and Now playing.
- **Projects (Catalogue):** the turntable sticky on the left on wide screens; the catalogue list on the right, number, thumbnail sleeve, title, tagline, year, pressing. Pointing at or focusing a row slides the record back into its sleeve, swaps the sleeve and slides the new record out.
- **Project (a release):** title and tagline, links, the turntable with this release, credits beside it; then sleeve notes and personnel by side; neighbouring releases.
- **Experience (Discography), About (Liner notes), Now (Now playing), Lab (Outtakes), Ask (Correspondence), Resume (One-sheet).**
- **404:** an empty sleeve, "Not in the catalogue", every page listed.

## 3D: the turntable

One persistent R3F scene in the shared session's **viewport mode** (`createSessionScene` with `viewport`): a fixed canvas behind the page, the slot `[data-scene-slot]` with `data-scene-board` (the releases and the current one, `encodeBoard`) and the drawn still as `[data-scene-poster]`.

- Seen from straight above through a narrow lens (FOV 14), fitted to the stage box, so the live frame lines up with the SVG still exactly.
- Built once per mount (`components/scene/rig.ts`): one disc (a 160-segment circle), the sleeve plane, two blurred shadow planes and the light's filament. A frame only writes numbers into existing objects.
- Grooves are in the shader (`components/scene/materials.ts`): band edges and levels from a uniform array, about 520 anti-aliased groove lines (fwidth), a Kajiya-Kay anisotropic highlight along the groove tangent so the light reads as one narrow radial streak (the width of the still's sheen sectors), with coarser filtered rings inside it that fade out at phone sizes, the run-out spiral, the label from a texture atlas (both sides), and the accent on a highlighted band. It ends with `tonemapping_fragment` and `colorspace_fragment`, and its colours are given in sRGB, so live matches the still.
- Textures: each release's sleeve and label atlas is pressed once (fades are real two-stop gradients in SVG and on canvas, never stepped bands) (`press.ts`, 1024 or 512 by tier), redrawn when the faces finish loading, cached LRU (4) and disposed on eviction; all are freed on unmount and on tier 0.
- Motion: the reveal is the slide. Selecting retracts the record into the sleeve, crossfades the sleeve, then slides the new record out. Turn over (side B) slides it clear, lifts and flips it. The record turns only for 4 s on arrival, 6 s after a reveal, while the pointer moves over the stage (4 s), and while Play is on (at most 90 s); then it coasts on a constant brake to rest with its label upright, as the still draws it, and `settle(false)` lets the shared clock sleep. No idle frames.
- Play and Turn over are DOM buttons under the stage, shown only while the canvas is live (`html[data-scene-live]`). Play is the only thing that makes the record sound: a needle drop and quiet surface noise, behind the shared sound preference and a user gesture; the noise stops with sound off or a hidden tab and comes back if sound is turned on mid-play. A swap also plays the sleeve's soft paper slide, behind the same checks.
- Context loss: the session drops to tier 0, the slot shows its still, the world frees its textures. Tier changes re-press at the new size.
- Reduced motion, 3D off, low power, no WebGL and print: the SVG still, from the same generator.

## Accessibility

- The canvas and the stills are `aria-hidden`; everything they show is in HTML (catalogue rows, credits, personnel).
- Under the stage the caption names the release showing; Play is a toggle with one name and `aria-pressed`, Turn over names the side it turns to, and both report through one polite status line ("Playing", "Stopped", "Side B up").
- Every catalogue row and sleeve is one link; hover and focus both drive the turntable, and focus is never moved. Sleeves carry a hairline edge in the theme's line colour, so a dark sleeve still reads on the vinyl ground.

## Print

Transitions and animations are off in print, the canvas and the scene root are hidden and the still is forced visible, so print never catches a fade. The one-sheet prints black on white on A4.
