# Run-out

The Run-out edition (registry id `runout`) presents the portfolio as the catalogue of a small independent record label, in the restrained manner of labels that let a quiet sleeve and a small line of type do the work. Every project is a release with a catalogue number; every release is a record that slides out of its sleeve and turns slowly under a reading light. Nothing is typed in: the sleeve, the label, the grooves and every number are generated from the project's data (`lib/release.ts`, `lib/art.ts`).

| Label convention | Carries                                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Release          | One per project, in catalogue order (`orderProjectsForCatalog`), numbered from 1001: "XY 1003"                                  |
| Imprint          | The owner's initials (`imprint`), "RO" when there are none: "XY Records"                                                        |
| Sides A and B    | The stack, cleaned and split in half; A takes the odd one                                                                       |
| Bands            | One band of grooves per track (stack item), width from the name's length, at most 12 a side                                     |
| Tracks           | The case study's sections (`lib/tracks.ts`): A1, A2... then B1...; the first half is side A; running time at 200 words a minute |
| Matrix number    | Scratched into each side's run-out: "XY 1003 A 2K", from the release's seed                                                     |
| Pressing         | In print = active, Kept in print = maintained, Test pressing = in progress, Out of print = archived, Unlisted = anything else   |
| Personnel        | The stack, in the credits                                                                                                       |
| Sleeve notes     | The case study, one section per track                                                                                           |
| Credits          | Facts only: catalogue and matrix numbers, the year, the pressing, the label, personnel                                          |
| The shelf        | The primary nav: one record spine per page, the current one pulled out                                                          |
| Crate            | Projects: the sleeves stood in a crate, dug through one at a time                                                               |
| Singles          | Experience: each role as a 7" single, A-side the role, B-side its highlights                                                    |
| Liner notes      | About: a gatefold that opens to the bio, with repertoire (skills) and training (education) inside                               |
| Now playing      | Now: a jukebox selection card and the play log                                                                                  |
| Outtakes         | Lab: test pressings with white labels; each take plays in the booth                                                             |
| Correspondence   | Ask: the mail desk, letters numbered "Letter 014", back issues filed in numbered boxes                                          |
| One-sheet        | Resume, the label's promo sheet; resume parts named discography, selected releases, repertoire, training                        |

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

## Layout and navigation

- **The shelf** (`components/site/shelf.tsx`): the one primary nav landmark. On wide screens a sticky column of record spines down the left edge, each spine a page with its number and its name set vertically; the current page's spine is pulled out with the accent on its edge and `aria-current="page"`; hovering or focusing a spine shows what the page is in the catalogue. On phones the same spines run across the top in one scrolling row. The skip link, the command menu (Ctrl K) and the `g` shortcuts are unchanged.
- The header holds only the name, the imprint and the controls; no scene sits in it. The shared PageHeader and SectionHead components are no longer used by this edition (they are left untouched under `components/ui`).

## Pages

Every page has its own layout:

- **Home:** the name and the headline beside the turntable, which holds the first featured release; then the sides of the front page, headed like a label (`SideBand`): side A, New releases (pointing at one puts its record on the turntable); side B, Singles; then Now playing.
- **Projects (the crate):** a divider card with the catalogue's facts, then the crate (`components/crate`): one server-rendered `ProjectList` whose rows are sleeves stood in a CSS 3D crate, seen from the front and a little above. The front sleeve shows its cover and catalogue sticker; the card beside it carries the number, title, tagline, year, pressing and the track count, and "Pull it out". Flip one sleeve at a time by dragging down (mouse), swiping sideways (touch), the wheel sideways, the arrow keys, the step buttons or the native range input; clicking a sleeve behind brings it to the front, clicking the front one opens it. Focusing a sleeve's link brings it to the front, so a keyboard reaches every release in one Tab and Enter. "List" lays the same list out flat. The whole crate is CSS custom properties (`--current` on the root, `--i` per row from a server `<style>`); the dig script (`crate-dig.tsx`) loads on idle and only writes those properties, so there is no frame at rest.
- **Project (on the platter):** title and tagline; the turntable with this release, the record sliding out of its sleeve on arrival; the tracklist under it (the case study's sections as tracks by side, each with a running time) and the needle. Sleeve notes on the right, one section per track with the side's letter set large and faint; credits as a list of facts; neighbouring releases with their sleeves and "Back to the crate".
- **Experience (Singles):** a singles box of small 7" sleeves linking to each role; each role is a die-cut 7" sleeve (sticky on wide screens) with its disc peeking out, the A-side the role and its notes, the B-side its numbered highlights, and the print details (dates, length, terms, where recorded).
- **About (Liner notes):** a gatefold. On wide screens with scroll-driven animations and motion on, the left panel starts folded over the right one, showing the cover, and opens as the page scrolls (`animation-timeline: scroll(root)`, no script); otherwise it is open. Inside, the bio on the left, Repertoire (skills as a numbered tracklisting in columns) and Training on the right; the back of the sleeve has the links.
- **Now (Now playing):** a jukebox card with the current selections as numbered strips (A1, A2, B1...) and the play log by year.
- **Lab (Outtakes):** each experiment a test pressing with a white label beside a still and its take sheet; a take's page is the booth: the experiment behind the glass and the take sheet beside it, other takes below.
- **Ask (Correspondence):** the mail desk: a reply coupon (the composer) with how letters work, and the mailbag, each letter on its own sheet. **Back issues** (`/ask/page/N`): the box tabs across the top, the open box standing up, letters two to a row in the box. **One letter** (`/ask/<id>`): the letter opened out of its envelope, flap and postmark above, every reply on the sheet. Owner names show as the site name, never the handle.
- **Resume (One-sheet):** the promo sheet on the desk with its "Promo, not for sale" stamp; the site's host is printed only when it is public (`publicHost`), never `localhost`.
- **Owner:** the sign-in card on the mail desk, staff only.
- **404:** an empty crate with only its divider standing in it, "Not in the catalogue", and every page listed.

## 3D: the turntable

One persistent R3F scene in the shared session's **viewport mode** (`createSessionScene` with `viewport`): a fixed canvas behind the page, the slot `[data-scene-slot]` with `data-scene-board` (the releases and the current one, `encodeBoard`) and the drawn still as `[data-scene-poster]`.

- Seen from straight above through a narrow lens (FOV 14), fitted to the stage box, so the live frame lines up with the SVG still exactly.
- Built once per mount (`components/scene/rig.ts`): one disc (a 160-segment circle), the sleeve plane, two blurred shadow planes and the light's filament. A frame only writes numbers into existing objects.
- Grooves are in the shader (`components/scene/materials.ts`): band edges and levels from a uniform array, about 520 anti-aliased groove lines (fwidth), a Kajiya-Kay anisotropic highlight along the groove tangent so the light reads as one narrow radial streak (the width of the still's sheen sectors), with coarser filtered rings inside it that fade out at phone sizes, the run-out spiral, the label from a texture atlas (both sides), and the accent on a highlighted band. It ends with `tonemapping_fragment` and `colorspace_fragment`, and its colours are given in sRGB, so live matches the still.
- Textures: each release's sleeve and label atlas is pressed once (fades are real two-stop gradients in SVG and on canvas, never stepped bands) (`press.ts`, 1024 or 512 by tier), redrawn when the faces finish loading, cached LRU (4) and disposed on eviction; all are freed on unmount and on tier 0.
- Motion: the reveal is the slide. Selecting retracts the record into the sleeve, crossfades the sleeve, then slides the new record out; on a release's page the record starts in its sleeve and slides out on arrival. Turn over (side B) slides it clear, lifts and flips it. The record turns only for 3 s after a reveal, while the pointer moves over the stage (4 s), for 3 s after the reader last scrolled the sleeve notes (`spin` in `lib/deck.ts`), and while Play is on (at most 90 s); then it coasts on a constant brake to rest with its label upright, as the still draws it, and `settle(false)` lets the shared clock sleep. The scene opts into the shared clock's sleep (`sleepWhenIdle`), so at rest it draws nothing.
- The needle: the light's arm doubles as the tonearm. On a release's page it rests off the record until the reader is in the sleeve notes, then drops onto the band of the track being read (`useSectionProgress` drives `dropNeedle`), and lifts back when they leave. The needle is also a control: `NeedleDrive` puts a native range input ("Needle on track") under the tracklist and makes the record itself a drag surface (`useDragValue` on the stage overlay); moving either one jumps the notes to that track. The tracklist marks the playing track with `aria-current`.
- Measured on this machine (software WebGL, SwiftShader): after load the home page stops drawing within about 4 s and a release's page within about 13 s (the slide out, the reveal turn and the coast); after scrolling the scene out of view and back, both are at 0 frames within the settle. With WebGL forced off, no page draws a frame.
- Play and Turn over are DOM buttons under the stage, shown only while the canvas is live (`html[data-scene-live]`). Play is the only thing that makes the record sound: a needle drop and quiet surface noise, behind the shared sound preference and a user gesture; the noise stops with sound off or a hidden tab and comes back if sound is turned on mid-play. A swap also plays the sleeve's soft paper slide, behind the same checks.
- Context loss: the session drops to tier 0, the slot shows its still, the world frees its textures. Tier changes re-press at the new size.
- Reduced motion, 3D off, low power, no WebGL and print: the SVG still, from the same generator.

## Accessibility

- The canvas and the stills are `aria-hidden`; everything they show is in HTML (catalogue rows, credits, personnel).
- Under the stage the caption names the release showing; Play is a toggle with one name and `aria-pressed`, Turn over names the side it turns to, and both report through one polite status line ("Playing", "Stopped", "Side B up").
- Every catalogue row and sleeve is one link; hover and focus both drive the turntable. In the crate, arrow keys move focus to the next sleeve's link (and flip to it); the range input names the release in `aria-valuetext`; on touch only the front sleeve takes taps (the rest stay in the tab order).
- The needle range names the track it is on; the gatefold's cover is `aria-hidden` and the liner notes are in the HTML whether it is folded or not. Sleeves carry a hairline edge in the theme's line colour, so a dark sleeve still reads on the vinyl ground.

## Print

Transitions and animations are off in print, the canvas and the scene root are hidden and the still is forced visible, so print never catches a fade. The shelf, the crate controls, the gatefold cover and the one-sheet stamp are hidden; the gatefold prints open. The one-sheet prints black on white on A4.
