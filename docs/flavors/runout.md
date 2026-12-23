# Run-out

The Run-out edition (registry id `runout`) presents the portfolio as the catalogue of a small independent record label, in the restrained manner of labels that let a quiet sleeve and a small line of type do the work. Every project is a release with a catalogue number; every release is a record that slides out of its sleeve onto a platter, seen across the table, and turns slowly under the tonearm. Nothing is typed in: the sleeve, the label, the grooves and every number are generated from the project's data (`lib/release.ts`, `lib/art.ts`).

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
- `--color-light` is the tonearm's metal, read by the SVG still and by the scene through `tokenColor`.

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

- **Home:** the name and the headline beside the turntable, which holds the first featured release; then the sides of the front page, headed like a label (`SideBand`): side A, New releases (pointing at one puts its record on the turntable); side B, Singles; then Now playing. On wide screens side A sits under the name, beside the turntable, which stays pinned while side A scrolls, so the swap always happens in view. With no live scene (reduced motion, no WebGL, 3D off) the still swaps instead (`stage/poster-swap.tsx`, loaded after idle) and the caption follows.
- **Projects (the crate):** a divider card with the catalogue's facts, then the crate (`components/crate`): one server-rendered `ProjectList` whose rows are sleeves stood in a CSS 3D crate, seen from the front and a little above. The front sleeve shows its cover and catalogue sticker; the card beside it carries the number, title, tagline, year, pressing and the tracklist's length (the same sections the release page lists as tracks), and "Pull it out". Flip one sleeve at a time by dragging down (mouse), swiping sideways (touch), the wheel sideways, the arrow keys, the step buttons or the native range input; clicking a sleeve behind brings it to the front, clicking or tapping the front one opens it. Only the sleeves (and the front board) take the pointer: the crate and the list are planes at depth 0 that most of each leaning sleeve sits behind. Flipped sleeves fall forward and sink behind the front board, clipped so only their top edges show, as a dug crate looks from above; the crate's width is capped so the whole crate fits under the header. With motion off a dig is a cut. In print the crate is always the list. Focusing a sleeve's link brings it to the front, so a keyboard reaches every release in one Tab and Enter. "List" lays the same list out flat. The whole crate is CSS custom properties (`--current` on the root, `--i` per row from a server `<style>`); the dig script (`crate-dig.tsx`) loads on idle and only writes those properties, so there is no frame at rest.
- **Project (on the platter):** title and tagline; the turntable with this release, the record sliding out of its sleeve on arrival; the tracklist under it (the case study's sections as tracks by side, each with a running time) and, with two tracks or more, the needle and a grip on the tonearm. A one-track release has neither, and nothing on the stage offers a drag. Sleeve notes on the right, one section per track with the side's letter set large and faint; credits as a list of facts; neighbouring releases with their sleeves and "Back to the crate".
- **Experience (Singles):** a singles box of small 7" sleeves linking to each role; each role is a die-cut 7" sleeve (sticky on wide screens) with its disc peeking out, the A-side the role and its notes, the B-side its numbered highlights, and the print details (dates, length, terms, where recorded).
- **About (Liner notes):** a gatefold. On wide screens with scroll-driven animations and motion on it is one screen tall and pinned (`position: sticky` in a tall track with a `view-timeline`) while it opens: closed, the title, the description and "Open the sleeve" stand on the left and the cover, with "Scroll to open", lies over the right panel; over the first half of the track the cover swings over on its spine (no script), and the second half holds it open before the page moves on. "Open the sleeve" scrolls to the open point, so the fold is also a control. Inside the cover, the bio and Training; on the right, Repertoire (skills as a tight numbered tracklisting in three columns). Otherwise (narrow, motion off, no scroll timelines, print) it lies open under the title. The back of the sleeve has the links.
- **Now (Now playing):** a jukebox card with the current selections as numbered strips (A1, A2, B1...) and the play log by year.
- **Lab (Outtakes):** each experiment a test pressing with a white label beside a still and its take sheet; a take's page is the booth: the experiment behind the glass and the take sheet beside it, other takes below.
- **Ask (Correspondence):** the mail desk: a reply coupon (the composer) with how letters work, and the mailbag, each letter on its own sheet. **Back issues** (`/ask/page/N`): the box tabs across the top, the open box standing up, letters two to a row in the box. **One letter** (`/ask/<id>`): the letter opened out of its envelope, flap and postmark above, every reply on the sheet. Owner names show as the site name, never the handle.
- **Resume (One-sheet):** the promo sheet on the desk with its "Promo, not for sale" stamp; the site's host is printed only when it is public (`publicHost`), never `localhost`. It prints on one sheet of A4 with the body at 9.25pt and nothing under 8pt (the print sizes are set in points, not scaled from the screen); an e2e test counts the PDF's pages and reads the smallest computed size under print.
- **Owner:** the sign-in card on the mail desk, staff only.
- **404:** an empty crate with only its divider standing in it, "Not in the catalogue", and every page listed.

## 3D: the turntable

One persistent R3F scene in the shared session's **viewport mode** (`createSessionScene` with `viewport`): a fixed canvas behind the page, the slot `[data-scene-slot]` with `data-scene-board` (the releases and the current one, `encodeBoard`) and the drawn still as `[data-scene-poster]`.

- Seen across the table at a raking angle (`CAMERA` in `lib/stage.ts`: FOV 24, 34 degrees from straight down), framed on the stage box. The still is drawn flat from above and CSS lays it on the same table (`stageTilt`: a perspective equal to the camera's focal length in `cqw` of the slot, the same tilt and scale), and things above the table are drawn shifted up by their height (`rise`), so the handoff barely moves. The same transform carries a layer of DOM in table coordinates over the scene (the tonearm's grip).
- Built once per mount (`components/scene/rig.ts`): a platter (a turned metal drum, a rubber mat, a lit rim), the record (a 160-segment face and a thin edge), the sleeve as card with a little thickness lying over the platter's edge, the tonearm (plinth, bearing, tube, counterweight, headshell and cartridge), two blurred shadow planes, a key and a fill light. A frame only writes numbers into existing objects.
- Grooves are in the shader (`components/scene/materials.ts`): band edges and levels from a uniform array, about 520 anti-aliased groove lines (fwidth), a Kajiya-Kay anisotropic highlight along the groove tangent so the light reads as one narrow radial streak (the width of the still's sheen sectors), with coarser filtered rings inside it that fade out at phone sizes, the run-out spiral, the label from a texture atlas (both sides), and the accent on a highlighted band. It ends with `tonemapping_fragment` and `colorspace_fragment`, and its colours are given in sRGB, so live matches the still.
- Textures: each release's sleeve and label atlas is pressed once (fades are real two-stop gradients in SVG and on canvas, never stepped bands) (`press.ts`, 1024 or 512 by tier), redrawn when the faces finish loading, cached LRU (4) and disposed on eviction; all are freed on unmount and on tier 0.
- Motion: the reveal is the slide. Selecting retracts the record into the sleeve, crossfades the sleeve, then slides the new record out; on a release's page the record starts in its sleeve and slides out on arrival. Turn over (side B) turns it in place: it lifts clear of the platter, tips away until edge-on to the camera, swaps the side there, then brings the other face up through upright and down; it is drawn towards the reader by as much as the lift raises it on screen, so it never leaves the frame. The pointer over the stage tilts the whole deck a little towards it. The record turns only for 3 s after a reveal, while the pointer moves over the stage (4 s), for 3 s after the reader last scrolled the sleeve notes (`spin` in `lib/deck.ts`), and while Play is on (at most 90 s); then a constant brake stops it within about a second, wherever the label happens to be (as a platter switched off does), and `settle(false)` lets the shared clock sleep. A fresh page turns for 2.5 s, so the stage is at rest about 4 s after it starts. The scene opts into the shared clock's sleep (`sleepWhenIdle`), so at rest it draws nothing.
- The tonearm: its stylus rests over the run-out until the reader is in the sleeve notes, then the arm swings (`armYaw`, about its pivot) onto the band of the track being read (`useSectionProgress` drives `dropNeedle`, with a high activation line so it moves on once a section has mostly been read), lifted while it travels; it parks off the record while the record is out or turning over. It is also a control: `NeedleDrive` puts a native range input ("Needle on track") under the tracklist, and the arm can be taken hold of: `ArmGrip` is the sector it sweeps, laid on the table with the still, and dragging it inwards (to the left) moves on a track every 64 px (`useDragValue`). With no live scene the still answers the same deck: `PosterSwap` redraws it with the side that is up and the stylus on the needle's band, so a drag on the grip, Turn over and reading the notes all show on the drawing. The tracklist marks the playing track with `aria-current`. Phones show the deck above the notes rather than beside them, so there the needle's moves happen off screen.
- Measured on this machine (software WebGL, SwiftShader): after load the home page and a release's page stop drawing within about 5 s, at 1440 and at 390 (the slide out, the 2.5 s reveal turn and a one-second brake); after scrolling the scene out of view and back, both are at 0 frames within the settle. With WebGL forced off, no page draws a frame.
- Play and Turn over are DOM buttons under the stage, shown only while the canvas is live (`html[data-scene-live]`). Play is the only thing that makes the record sound: a needle drop and quiet surface noise, behind the shared sound preference and a user gesture; the noise stops with sound off or a hidden tab and comes back if sound is turned on mid-play. A swap also plays the sleeve's soft paper slide, behind the same checks.
- Context loss: the session drops to tier 0, the slot shows its still, the world frees its textures. Tier changes re-press at the new size.
- Reduced motion, 3D off, low power, no WebGL and print: the SVG still, from the same generator.

## Accessibility

- The canvas and the stills are `aria-hidden`; everything they show is in HTML (catalogue rows, credits, personnel).
- Under the stage the caption names the release showing; Play is a toggle with one name and `aria-pressed`, Turn over names the side it turns to, and both report through one polite status line ("Playing", "Stopped", "Side B up").
- Every catalogue row and sleeve is one link; hover and focus both drive the turntable. In the crate, arrow keys move focus to the next sleeve's link (and flip to it); the range input names the release in `aria-valuetext`; on touch only the front sleeve takes taps (the rest stay in the tab order), and a swipe never eats the next tap.
- The needle range names the track it is on; the gatefold's cover is `aria-hidden` and the liner notes are in the HTML whether it is folded or not. Sleeves carry a hairline edge in the theme's line colour, so a dark sleeve still reads on the vinyl ground.

## Print

Transitions and animations are off in print, the canvas and the scene root are hidden and the still is forced visible, so print never catches a fade. The shelf, the crate controls, the gatefold cover and the one-sheet stamp are hidden; the gatefold prints open; the crate prints as the list. The one-sheet prints black on white on one sheet of A4. A release prints as one column: the title and the still, then the notes track by track (no track splits across a page), then the credits. Catalogue rows never split across a page.

## Link previews

Hover cards open only for external links: a link within the site is described where it stands, and its card would name the server's own host (`localhost` in development). An e2e test hovers an internal link on Lab and expects no card.
