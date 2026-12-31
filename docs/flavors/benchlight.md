# Benchlight

A neon bender's bench at night. Every project is a sign, bent by hand in glass over its full-size paper pattern: the name in one continuous tube from a single-line letter, the runs between letters dropped behind the face and painted out, an electrode welded at each end. By day the signs lie cold on their patterns; by night they are lit. Pointing at a project fires its sign up on the bench with the stutter a real tube makes when it strikes.

The edition lives in `flavors/benchlight/` and `app/f/benchlight/`; its id is `benchlight`, its class prefix `bn-`, its preferences key `hr.bn.prefs`.

## The shop, briefly

Notes from how signs are made, which the edition keeps to:

- The bender works over a pattern drawn in reverse on paper (the sign is bent face down) and heats the tube on a ribbon burner for long curves and on a crossfire for sharp bends. A sign's spec lists both.
- A legend is usually one tube per line, run continuously from letter to letter. Where the tube passes behind the face between strokes it is painted out with blockout, a black paint on the glass.
- Each unit has an electrode at each end, a sleeved cap with its lead running back through the backing.
- Neon in clear glass is red-orange and strikes at once (a stutter, then full). Argon with a drop of mercury strikes dim and lilac and comes up to its colour over a second or two as the mercury vaporises. Phosphor-coated glass and tinted (canary) glass change the colour the gas gives.

## The model (`flavors/benchlight/lib/neon`)

| File         | What it does                                                                                                                                                                 |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `font.ts`    | A hand-built single-line lowercase alphabet, digits and `. - + ?`, in x-height units: moves, lines and arcs.                                                                 |
| `path.ts`    | Samples strokes, rounds corners to the tube's bend radius (quadratic fillets) and counts the sharp bends left for the crossfire.                                             |
| `sign.ts`    | `signFor(project, index)`: legend, gas and glass, bore, units, runs (lit or painted), box and stats. Pure and deterministic.                                                 |
| `tube.ts`    | The mesh: a parallel-transport tube along each unit (glass and painted runs), lathed electrodes lying along the bench, copper leads down to the paper. One `BufferGeometry`. |
| `svg.ts`     | The same runs as SVG paths for the drawn signs; `benchDrawingOf` projects the mesh's own 3D centre line through the bench's eye for the poster.                              |
| `view.ts`    | The bench's eye per sign (shared by the live camera and the poster), the lens for a frame's aspect, a phone's aspect and the paper the frame sees.                           |
| `pattern.ts` | The paper pattern (guides, the charcoal centre line, back-bends dashed, electrode rings, the job written on it) and the light map the bench and halo read.                   |
| `ignite.ts`  | `glowAt(t, gas, seed)`: the strike as a pure function of time since the switch, seeded per sign; `coolAt` for the switch-off.                                                |
| `power.ts`   | The transformer switch (`auto`, `on`, `off`) and `isLit(power, pointed, night)`; it goes back to `auto` when the page goes.                                                  |
| `hover.ts`   | The page's pointed sign, written by `SignHover` from DOM events.                                                                                                             |
| `board.ts`   | The stage's `data-scene-board`: each sign's source, the page's own, the one a phone's bench opens on, and whether the bench is still bending.                                |
| `bend.ts`    | How much of a sign is bent so far (About), 0 to 1: read by the live bench, the drawn one and the control.                                                                    |

The project picks its sign deterministically:

| Project             | Sign                                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------- |
| Status `active`     | Neon in clear glass, red-orange                                                                         |
| Status `maintained` | Argon-mercury in clear glass, blue                                                                      |
| Status `wip`        | Argon-mercury through a warm white phosphor (milky glass by day)                                        |
| Status `archived`   | Argon-mercury in canary glass, green                                                                    |
| Tools, 0 to 2       | 10 mm tube                                                                                              |
| Tools, 3 to 4       | 12 mm tube                                                                                              |
| Tools, 5 or more    | 15 mm tube (and wider letter spacing, so the glass never touches)                                       |
| Featured            | The most elaborate sign: a swash under the name in the second gas, a second unit and pair of electrodes |
| Name                | One line, or two of up to 12 letters; longer than that, a larger monogram of its initials               |

Unit tests cover the poster's projection against a three.js camera at every aspect (so poster and live bench line up), the paper covering the frame, name cleaning (accents, `&`, hyphen breaks), determinism, that every unit is one continuous tube (each run starts where the last ended, lit and painted runs alternate, both ends lit), legends and monograms, gas and bore, the mesh (all kinds present, indices in range, finite, repeatable), the strike (stutters before it holds, settles, same for the same sign) and the board. `lib/__tests__/rack.test.ts` covers the glass rack (stock matching, colours from the signs, the first stick, lengths, the halves, the uncut stock, one circuit per gas and its reach) and the test panel (needle sweep, the logarithmic load scale, load states and hints, the line's readings, answered letters).

## Tokens (`flavors/benchlight/styles.css`)

Day is the workshop by daylight: a warm grey ground, near-black ink, a burnt neon-orange accent. Night is the shop after hours: near-black ground, warm off-white ink, a brighter orange accent. Text always sits on the ground, a card, or a paper ticket, never over glow: the job tickets on the bench are paper in both themes (a shade warmer by night) with their own fixed ink.

Contrast (WCAG 2.x), all text pairs:

| Theme | Pair                              | Colours                | Ratio |
| ----- | --------------------------------- | ---------------------- | ----- |
| Day   | ink on ground                     | `#16181b` on `#e8e5df` | 14.15 |
| Day   | soft on ground                    | `#43464b` on `#e8e5df` | 7.54  |
| Day   | faint on ground                   | `#585b61` on `#e8e5df` | 5.42  |
| Day   | faint on a sunk panel             | `#585b61` on `#dcd8d0` | 4.79  |
| Day   | faint on a card                   | `#585b61` on `#f4f2ec` | 6.08  |
| Day   | accent on ground                  | `#a8330d` on `#e8e5df` | 5.31  |
| Day   | danger on ground                  | `#a3170f` on `#e8e5df` | 6.22  |
| Night | ink on ground                     | `#ece7de` on `#0e1012` | 15.48 |
| Night | soft on ground                    | `#bdb7ad` on `#0e1012` | 9.57  |
| Night | faint on ground                   | `#9b968d` on `#0e1012` | 6.48  |
| Night | faint on a raised panel           | `#9b968d` on `#15181b` | 6.06  |
| Night | accent on ground                  | `#ff8257` on `#0e1012` | 7.79  |
| Night | danger on ground                  | `#ff8f7a` on `#0e1012` | 8.59  |
| Both  | ticket ink on the day ticket      | `#16181b` on `#f6f3ec` | 16.05 |
| Both  | ticket ink on the night ticket    | `#16181b` on `#ece4d2` | 14.06 |
| Both  | ticket accent on the night ticket | `#9e300c` on `#ece4d2` | 5.76  |

Axe (serious and critical) runs clean over every route in both themes, desktop and phone.

## Type

Archivo (variable, with its width axis) for everything set: headings slightly extended, labels condensed and tracked, the way a shop stencils its drawers. IBM Plex Mono for the work order: tickets, specs and numbers. Both through `next/font`; only Archivo preloads.

## Layout and chrome

Every page is a room of the shop; none uses the shared `PageHeader` or `SectionHead` (the edition's copies in `components/ui` are left as they are, unused). Rooms open with `ShopHead` (a stencilled line, the title, a lede, and the room's own small sign above where it has one); home's sections open with `Strip`, a ringed letter on a double rule.

- Header: a switchboard (`nav-links.tsx`), one numbered, labelled toggle per page; the current page's bat is thrown up with its pilot lit (`aria-current`). It scrolls sideways on its own row below `xl`. ⌘K and Customize (both close on a second press, with `aria-expanded`) and the Day and Night toggle sit beside it, also on phones.
- Home: the name, the bench (2:1 from `md`) with its ticket and caption, then every sign as a card, then the bender's years. On a phone the bench opens on the featured sign that frames tallest (`phoneSign` in `view.ts`: a short legend, bent large; `data-phone` on its marks, `p` on the board) on a stage framed to it (an aspect from 1.25 to 3.2), its blockout drawn light and its lit glass held down by day so the letters keep their colour on cream paper. The ticket steps aside on a stage under 11rem tall; the caption below says the same.
- Projects: the back wall at night (`components/wall`), dark in both themes. The shared `ProjectList` is the signs' paper tags (name, line, year, status; the tag is the link and covers its sign); each sign hangs above its tag, unlit, in a salon hang whose spans come from the sign's own aspect (`lib/wall.ts`). A pull chain hangs at the top right and the work order (how a sign is specified, read from the data) folds away at the foot.
- A project: off and on. A job line and the name, the bench, then the transformer. Off, the page reads as the pattern drawn full size (the bender's note on it as a caption), the project's own notes on how it was made, the stack as chips, the source, then the work order and its spec (gas, glass, bore, tube, bends, electrodes). On, it reads as what the work does and what came of it: those sections with their headings, the live link, the image (or, without one, the sign drawn lit in its gas's colour) and figures. Sections fall to a reading by `lib/reading.ts`: a heading that names doing or making decides; any other heading, and a section without one, falls to its text (words of the making, or two of the project's own tools named); a plain paragraph that tells both is divided at its sentences into runs of one reading each, in its own words and order (a paragraph with a link or a mark is kept whole); the story's first sentence says what the thing is, so it reads lit. Nothing is written for them. Neighbours are small signs.
- About: the bender's own name on a bench of its own, half bent (see Motion), beside the room's head; then the job ticket clipped to the bench (fields, the brief, materials ticked, training) with a perforated stub that says where to send the next job.
- Resume: the same ticket sheet, clipped, with its band; it prints as the plain resume on one page. Under it, **the glass rack** (`components/resume/glass-rack.tsx`, `lib/rack.ts`): a stick of glass stock for each skill on the ticket that went into at least one sign, racked by skill group on two arms (`rackHalves`: the groups split in order into two runs of near even height, so a phone's single column reads the same), each stick as long as the number of signs it went into (`stockKey` matches a skill to a project's stack with case and punctuation dropped, so "Next.js" is "NextJS" but "CSS" is not "Tailwind CSS"). Each stick is drawn as the wall draws its tubes, in SVG: cold, a glass wall round a clear or tinted envelope, its far side in shade, a lit edge and a rubber boot at each end; lit, one length of column per sign it went into, each in that sign's gas, with a bloom on the board (one shared blur filter), the envelope, the column, its hot core and a glint. The sticks are native radios (one tab stop, arrows between them, a tap on a finger); the pulled one slides a hand's width out of its bay and strikes as the wall's signs do (neon stutters, mercury warms up). Above the rack, one **circuit per gas** the signs are lit with (`circuitsOf`: blue for maintained, warm white for work in progress, green for archived, red-orange neon otherwise, each with its count of signs): throw one (a toggle button, one at a time) and every stick that went into a sign of that gas lights its lengths of that gas, so the rack reads by light, what each kind of sign is made of, and a line says "Blue circuit: 10 sticks lit, in 5 signs". Skills on the ticket that no sign's stack lists are not racked as sticks of no length: the **uncut stock** bin names them by group, as used outside these signs. The pulled stick's tag names the group, "Bent into 4 of 9 signs", and links each sign with its colour; the tag stays in view while the sticks scroll past (above the rack on a phone; under 64rem its signs are one row that scrolls sideways, fading at its end, so the tag keeps one height and the rack never moves). The most used stick is out on arrival. Screen only: the rack takes no drag (a swipe over it scrolls), nothing runs at rest, motion off lights the glass at once, and the ticket still prints on one page. The site's address shows only for a public host (`lib/host.ts`), never localhost. Link previews open for external links only, never over the header. A fine pointer slides a resting stick out a little. With sound on, a stick pulled by pointer or a thrown circuit is heard as its gas lights: mercury hums up (`warm`, one layer), neon knocks, hums and ticks (`strike`, three layers, also the panel's lamp test and the bench's and wall's switches turning on, so they keep their knock). Arrow keys through the sticks are silent.
- Ask: an order pad at the counter and a card on how it works; the letters on a spike. Beside the pad, **the test panel** (`components/ask/test-panel.tsx`, `lib/panel.ts`): the order pad's transformer, a steel front with two moving-coil meters. Load reads the letter on the order pad as it is written (the new-letter composer writes its length to `lib/letter-load.ts`; a reply's composer does not), on a logarithmic scale (`loadReading`: 0, 10, 100 and 1000 as the major ticks, so the first hundred characters cross over a third of the dial and the needle answers from the first words), the pad's least marked on it; the lamp is amber while the letter is too short and lit once it can be sent, and the line under the meters says what the pad's own count does not ("3 more characters to send", "Send throws the line"). Line is the pad's line to the counter (`counterLine` in the same file): Send throws it (the needle swings full scale while the letter goes), and the site's answer sets where it holds, half scale with an amber lamp while the letter waits to be read by hand, full scale once it is up; a failed send drops it, and a new letter begun puts it back to off. Spike, a line under them, says how many of the newest letters have a published answer from the owner. "Test the lamps" swings both needles to full scale and back and flashes the lamps, once. Under 64rem the panel comes up straight under the pad, above the card, and while typing a small load meter rides in the pad's footer in place of "of 1000". The needles settle with a damped coil's small overshoot, in CSS; nothing runs at rest; motion off moves them at once; the panel does not print.
- Lab: test pieces hung on a pegboard, cut to the pieces on it (one piece gets a board one piece wide, not the room's); the paper tags tied beneath them swing as a hand brushes past (`components/lab/peg-swing.tsx`: a damped spring per tag pushed by the speed of the pass, a nudge on a tap or focus; its frame runs only while a tag moves). Each piece's page sets its stage on a test bench.
- 404: the wall's bare hooks with a dead `404` propped below.

## Motion and interaction

- The wall (`wall-light.tsx`, after idle): the reader's light is the only light. A mouse or pen carries a torch, a warm screen-blended pool written straight to its transform at most once a frame and never while still; each sign's drop shadow swings away from the torch by how far it stands from it. Each electrode is drawn where the tube turns back through the wall into its housing: a rubber boot a little wider than the glass (radius 0.56 of the tube's width, down from a 0.8 disc that grew into buttons on a heavy tube), its round shaded by a radial gradient lit from the upper left, its shadow on the wall down and right, and the electrode's end in it with a dark rim, which still sparks as the sign strikes. Keyboard focus carries the torch to the focused tag. On a touch screen the first sign strikes on arrival, then the sign crossing the middle of the screen is lit (`data-lit`, an IntersectionObserver). The sign under the light strikes by its gas in CSS (neon stutters and holds; argon-mercury warms from lilac), its electrodes spark, and its glow bounces off the brick behind it (an additive radial halo, no postprocessing). Then it holds still.
- The pull chain (`pull-chain.tsx`, a button with `aria-pressed`): a click, a key, or a mouse or pen drag past its throw lights every sign in a staggered sequence (`--bn-delay`); a touch only taps, so the page still scrolls. Its label stays "Light every sign"; the On/Off pilot is hidden from assistive tech.
- The transformer (`transformer.tsx`) shares the bench's power: by night it starts on, by day off. The first reading is picked in CSS from the theme, so the first paint is final; turning it sets `data-reading` and plays a short turn of the page (motion on only). Without scripts both readings show and the transformer is hidden.
- Pointing at a card (mouse or pen hover, or keyboard focus) is page state: `SignHover` marks the card's sign on the bench, its ticket and its caption line (`data-hover`) and tells the bench which sign to fire up. It survives client-side navigation (the arriving page owns the marks), and hover follows the pointer actually in use: a touch turns hover off, a real mouse or pen movement turns it back on.
- The pointer over the bench is a hand lamp (a warm pool of light that eases in and out). A click, or a tap that never moved, throws the transformer switch (a mouse drag walks round the bench instead, below); "Light the sign" does the same from the keyboard (`aria-pressed` is whether the sign is lit). The click is the stage's own (`stage-switch.ts`, bound by `PowerState`), not the live canvas's, so the drawn bench answers it too: after a tier step-down, with motion off, or without WebGL. A vertical swipe scrolls the page (`touch-action: pan-y`).
- The bending bench (About): the bender's name in neon, laid over its pattern from the left only as far as the reader has fed it (`--bn-bent` on the stage, `uBend` in the shaders: glass past the burner's front is not drawn and its glow not cast, and the front glows orange with heat). Drag across the bench (a finger sideways only) or use the range "Bend the name"; the live front eases after the feed and settles. Only a whole sign is lit: finishing the last bend throws the switch and the sign strikes. It opens 42% bent and goes back there when the page goes; without scripts, and on paper, the whole sign is drawn.
- The strike: neon stutters two or three times and holds, a touch over, then settles; argon-mercury strikes dim and lilac and warms to its colour. A swash strikes a beat after the legend. Another sign: the lit one dies, the glass is changed, the new one strikes.
- Motion off: the strike is immediate, the lamp does not follow, the hint is hidden and gives up its space.

## 3D

- One mesh for the sign (glass, paint, electrodes and leads, told apart by a vertex attribute) and one plane for the bench and paper: two draw calls. The halo is not a plane of its own: each of the two shaders samples the light map on the halo's plane (projected from the eye, so it lies where the old plane did) and adds it in sRGB, exactly as the additive pass blended it. Dropping that pass saved a full-screen blended fill per frame, the most a software GL pays for.
- The glass is thin-walled: Fresnel, the paper seen through it refracted and tinted, the walls darker at the silhouette, the room's light battens and a window glint in it, and the gas column inside lit by the strike. Phosphor tubes are milky; canary glass is tinted. Paint is a satin black; electrodes are sleeved metal caps.
- The glow reaches the paper and the bench through a light map painted once per sign (soft legend glow, soft swash glow, a tight halo mask), blurred with the 2D canvas's own filter: the cheap bloom.
- One eye per sign (`view.ts`): the camera stays where the sign puts it and a frame of another shape only changes the lens, a uniform zoom about the centre. That is what `xMidYMid meet` does to an SVG, so one projected poster fits every breakpoint, and the paper is laid under all the frame sees (it never shows an edge).
- The poster (`BenchDrawing`) is the same 3D centre line as the mesh (drops, electrode housings and leads included) projected through that eye, over the pattern projected the same way. It lies over the canvas with `pointer-events: none` and fades off it, so the hand-off is a cross-fade of two images that line up (checked by overlaying screenshots of both at 1440 and 390). The first sign the live bench shows is laid as the poster drew it: lit by night, not struck again.
- Warm-up, after Ebru: the bench stays hidden (the poster stays opaque by CSS) until `compileAsync` (parallel compile where the GL has it) has finished, both textures are uploaded and one draw into a 1x1 target has run, each step a frame apart behind a WebGL2 fence. Only then does the root get `data-bn-bench` and the poster fade.
- Idle: the world calls `settle(false)` whenever nothing moves; zero WebGL draws were counted over 3 s idle after load and after the lamp settled, by day and by night.
- The monitor is the edition's own (`frame-monitor.ts`, `bench-monitor.tsx`), not the shared `SceneMonitor`, whose defaults are left alone. A strike on a slow GL is a burst of slow frames, which the shared monitor read as a slow machine and gave up the bench to its poster on the first strike at 1440 in SwiftShader. The bench's monitor measures only frames the clock is awake for, steps the pixel ratio down in small stairs (1.75, 1.25, 1, 0.75, 0.5) after two slow one-second windows (under 24 fps), drops to tier 1 once the ratio is under 1, and falls to the poster only if, at a ratio of 0.5, it still draws under 10 fps. A wake resets its windows (not its ratio). Measured on SwiftShader at 1440 (home, three strikes, day and night): before, the bench fell to the poster during the lamp sweep or the first strike in every run; after, it stayed live through every strike, at 15 to 36 frames a second once it had stepped to 0.5.
- The tier step-down finishes any strike at once (`hurry`); no wall clock is read. Tier 1 uses fewer sides on the tube and a smaller paper texture.
- WebGL context loss: the session falls back to the poster (tier 0); the world does nothing while the context is lost and frees everything on detach.
- By day the lit gas is held down (`uGain`) and tone-mapped hue first (`toned`: above about 0.7 a channel is compressed, keeping the ratio between channels), the paper seen through the lit glass is darkened, and the core is the gas's own colour. Light added to cream paper only whitens it, so by day the halo is not added: it is laid over the paper as a shade of the gas's colour, deepened (a multiply, `withHalo`), and the drawn bench lays its blurred glow with `mix-blend-mode: multiply` the same way, with its hot core faint; live and drawn are one saturated colour by day. A warm white phosphor tube by day also lets the gas through its milky coat and turns its walls into a deeper warm edge, so its letters hold on cream (the phone hero opens on one). By night the cold glass carries a faint rim and ambient (`uRim`), so a sign before it is lit reads as glass on the dark bench, not as nothing; on a stage under 640 px the blockout is drawn toward the paper (`uPaint`), as the cards draw it.
- Paint (blockout) starts halfway down a drop, so stroke ends stay clear glass and a short stroke such as the dot of an i is not swallowed. The job is written on the pattern (live and drawn) only on a stage at least 896 px wide, where it is large enough to read.
- Card drawings draw a back-bend as a draughtsman draws what lies behind, a light narrow line, and smaller electrodes, so a small sign reads as its letters; the bench draws the paint at full weight.
- The mesh is rebuilt with the tier's sides when the monitor changes the tier.
- Without WebGL, or with motion reduced, the drawn bench is the same geometry as SVG, lit or cold as the live one would be (night lit, the pointed sign lit, the switch obeyed), drawn in the same materials: cold glass is clear (its walls, the paper through its middle with a faint tint of the gas, a highlight), and the satin black paint is drawn in both states; lit, the halo goes under the paint, so painted glass stays black over a lit sign as it does live. The drawn bench matches the live one's brightness: by night its cold glass is as dim and grey as the live glass (brightness 0.74, a soft glint at 0.38), and by day its halo is the live bench's tighter one (1.6 tube widths, blurred 0.7 of one, against the night's 2.4 and 1.15). A day hover strikes the drawn sign with a CSS flicker when motion is on.
- The wall is not WebGL: its signs are the drawn SVG (cold, or lit with the stylesheet's glow), so it costs no canvas and nothing runs while nothing moves. Each tube is drawn round: a shaded far side and a lit near edge, and a contact shadow under the sign where it stands off the brick on its studs. Lit, it is still glass: the envelope drawn a little wider than the glowing column, the column's far side in shade, the hot core, and a glint on the near wall, all server-rendered SVG at no JS cost. Under the reader's torch the edge turns toward the light and the shade and drop shadow away from it, from the same two custom properties the shadow already used, so no frame runs that did not before. A second WebGL pass for nine signs was not worth its cost: the wall would need its own canvas, warm-up and monitor, on the page that is otherwise free of three.js, and the shared session canvas draws one board at a time, so nine tubes on a lazily loaded second view would mean building nine meshes and nine paper and glow maps on the page that today runs no frame at all; on software GL the bench alone already takes 80 to 120 ms a strike frame.
- Print: the wall prints as a plain list in three columns, each sign drawn small over its tag, the work order open beneath. Both readings of a project print as flowing blocks (the drawing floated beside the notes; a grid would move to the next sheet whole and leave its heading behind), the bench at a smaller size, the stack and the spec never split. Signs print as line drawings (no glow, no canvas), buttons as outlines, hints hidden, cards never split. The bench's job ticket prints its number at 8.25pt (10.5px on screen would be 7.9pt), so no printout has anything under 8pt. The resume prints on one A4 sheet at a 13.5px root (body near 9.5pt, nothing under 8pt): the experience in a main column, skills and education beside it, the selected projects across the foot.

- A step-down says so: once the live bench has been seen this visit, a hand-over to the drawing (`maxTier` 0, by the bench's monitor) puts a small paper ticket at the stage's top right, "The live bench stepped down to keep this device smooth: the drawn one still takes the switch" (`bench/step-down-note.tsx`, a polite status). A bench that was never live says nothing; it never prints. Checked under a 60x CPU throttle on SwiftShader.

## Gestures

- The stage's switch (`stage-switch.ts`) listens for the press's end on the window while a press is down: a press let go off the stage ends there and throws nothing, and the next press is its own. The stage cancels `dragstart` and sets `user-select: none`.
- The pull chain captures a mouse or pen press (so it ends wherever it is let go) and a lost capture lets the pull fall back unthrown; its "this click ended a drag" flag is set only by a mouse or pen drag, and a keyboard's click (detail 0) is always a pull. A finger only taps it.
- The bend uses the shared `useDragValue` (window listeners during the drag, a native range input owns the value). The time clock reads the tape absolutely with its own small handler (`useTape` in `time-clock.tsx`): a press sets the month under it and follows the pointer, the release is heard on the window, a move with no button held ends it, and the native range still owns the value.
- Walking round the bench: a mouse or pen pressed on the live bench and dragged past the click's slop walks the eye round it (up to 0.42 rad about the bench's normal, 0.16 rad of lean), eased, and back home when the hand lets go (`orbit` in `pointer.ts`, applied after `fit` in `bench-world.ts`). The stage's own click rule already ignores a press that wandered, so a walk never throws the switch. Never on the bending bench (its drag feeds the glass) or with motion off. A finger walks too, only round (no lean), and only once it has gone 12 px sideways and clearly more sideways than up or down (`TOUCH_WALK`); from there the stage holds the pointer. A swipe that goes up or down first is the page's scroll (`touch-action: pan-y`), and a tap that never moved is still the switch. The paper is laid for the whole walk (`paperOf(view, sign, aspect, WALK)`: the frame's corners laid down from the home eye and from each end of the walk, `walkedEye`), so no edge of it, and no wedge of the steel bench, shows at the end of a walk in either direction; the paper canvas's widest at tier 1 rose from 1280 to 1536 px to keep its density over the larger sheet. The hint beside the bench is chosen in CSS alone by the device's pointers (`pointer` and `any-pointer`): a finger reads "Tap the bench to throw the switch, swipe sideways to walk round it", a mouse or pen "click the bench ... drag to walk round it", a fine pointer beside a touch screen "click or tap"; the server's text is already the right one, so nothing can show the wrong words before hydration. The walk's words show only where the walk works (the live bench, motion on). The camera comes exactly home, so the resting bench still matches its drawing; the clock sleeps once it has.
- Footer links and the day book's year links are at least 44 px wide.

## Shared code this edition uses

`lib/scene` (session, clock, store), `components/semantic/scene` (monitor, mount, loader), `useRootData`, `getSiteIdentity`, the CMS loaders and the showcase layer (`ProjectList`, `loadProjectShowcase`, `forwardTypes`), unchanged. `e2e/contract-benchlight.spec.ts` runs the shared edition contract and the edition's own tests (among them the glass rack: each stick's count is the signs its tag links and the lengths it lights and none is of no length, arrows move it, a thrown circuit lights every length of its gas and no other, the uncut stock is named, it does not print; and the test panel: typing moves the load from empty to short to ready with its lamp, the load scale is logarithmic, a send held for reading holds the line amber and a new letter puts it off, the lamp test swings both needles, nothing runs after, it does not print); `e2e/contract-benchlight-live.spec.ts` launches Chromium on SwiftShader and checks the live bench survives a lamp sweep and three strikes at 1440, then draws nothing at rest.

## Budgets

Bundle (first load, gzipped), `bun run budget`:

| Route                               | First load | Ceiling |
| ----------------------------------- | ---------- | ------- |
| `/f/benchlight`                     | 164.0 KB   | 180 KB  |
| `/f/benchlight/projects`            | 160.0 KB   | 180 KB  |
| `/f/benchlight/projects/[slug]`     | 169.7 KB   | 180 KB  |
| `/f/benchlight/about`               | 164.0 KB   | 180 KB  |
| `/f/benchlight/owner`               | 163.1 KB   | 180 KB  |
| `/f/benchlight/ask`                 | 176.5 KB   | 240 KB  |
| `/f/benchlight/lab/signature-field` | 161.6 KB   | 170 KB  |
| `/f/benchlight/resume`              | 160.7 KB   | 180 KB  |

Three.js loads only when the bench nears the viewport, through the shared loader.

| Scene budget | Target                                                              |
| ------------ | ------------------------------------------------------------------- |
| Draw calls   | Two (bench and paper, sign; the halo is folded into both)           |
| Sign mesh    | About 16k vertices and 32k triangles for the largest sign at tier 2 |
| Textures     | Paper up to 2048 px wide (1280 at tier 1), light map 384 px wide    |
| Idle frames  | Zero (measured: no draws over 3 s idle)                             |
| Per frame    | No allocation: uniforms and colours are set in place                |
| Main thread  | No task over about 0.28 s on SwiftShader (below)                    |

Long tasks, headless Chromium on SwiftShader, production build, three runs each: home load until the bench is shown, then "Light the sign" thrown (by night that puts it out), then a client-side visit to Projects with six cards hovered (desktop):

| Theme, width | Load, longest | Load, next | Switch frames (median, worst) | Projects visit, longest |
| ------------ | ------------- | ---------- | ----------------------------- | ----------------------- |
| Day, 1440    | 216 to 219 ms | 168, 170   | 83 to 100 ms, 183 ms          | 117 to 123 ms           |
| Night, 1440  | 238 to 271 ms | 168, 175   | 17 ms, 167 ms                 | 112 to 117 ms           |
| Day, 390     | 186 to 200 ms | 162, 175   | 17 ms, 83 ms                  | 63 ms                   |
| Night, 390   | 193 to 199 ms | 158, 160   | 17 ms, 50 ms                  | none over 50 ms         |

The longest tasks fall before the bench is shown: evaluating the scene's chunk and the software GL compiling and uploading at warm-up. While a sign strikes on a wide stage, each frame on SwiftShader is a task of about 80 to 120 ms; on a GPU these are a few milliseconds. A strike's clock advances at most 1/20 s a frame, so on so slow a GL a mercury strike takes longer than its 2.4 s. Zero WebGL draws were counted over 3 s once the bench had settled, by day and by night, at both widths.

The drawn bench is server-rendered SVG: the home page's nine posters, simplified to under half a pixel, carry about as much path data as the flat drawings they replace (45 k characters).

## Known limits

- The single-line alphabet is lowercase only: a name is lowercased, its accents taken off (cafe for Café), `&` and `@` spelled out (and, at), ß as ss, dashes as the hyphen and separators as spaces; anything else (an apostrophe, an emoji, another script) is left out, and a name with nothing left falls back to its slug, then to "sign". A long word breaks before a full stop or after a hyphen.
- The poster draws the tube with a constant stroke width; the live tube is foreshortened a few per cent toward the back of the bench, and its refraction and Fresnel are approximated by flat bands. The cross-fade covers both.
- The touch wall lights the sign in the middle band only once the page has gone idle and `WallLight` has mounted; before that every sign is cold.
- The torch's shadow angles are measured on the first move and on resize; a layout change without a resize (fonts swapping late) leaves them a little off until then.
- On phones the hero bench framed to a long name is short (about 110 px at 390 wide): the sign fills it, at the cost of size.
- Checked in headless Chromium on SwiftShader only, not on real phone GPUs; the parallel-compile path is untested, as SwiftShader has no `KHR_parallel_shader_compile`.
- `lib/cn-tables.ts` is generated by the shared `bun run cn:tables` script and, like every edition's copy, uses non-null assertions; it is not edited by hand.
