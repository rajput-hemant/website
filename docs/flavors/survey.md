# Field Survey

Last updated: 2026-09-28 (Wave 4 glyphs, lane w4-survey). Sections before "3D" not re-verified since the 2026-09-27 docs cleanup.

The Field Survey edition (registry id `survey`) presents the portfolio as a topographic survey sheet. The record has a real shape: own projects on the lowland from 2022, then a sudden massif in 2024 and 2025 when four roles ran at once. A survey sheet shows that shape honestly and makes precision the aesthetic. Every device on the sheet carries a true fact from the data.

| Survey convention           | Carries                                                |
| --------------------------- | ------------------------------------------------------ |
| Easting (grid column)       | One calendar year                                      |
| North of the boundary       | Employment (rows 05 to 09)                             |
| South of the boundary       | Own work (rows 00 to 04)                               |
| A hill and its summit       | One role; its height is its months in the role         |
| Contour, index contour      | Every 2 months; every 8 months                         |
| Revision purple             | The current role, this edition's changes (/now)        |
| Trig pillar, antiquity, box | Maintained, archived and in-progress projects          |
| The sea                     | After today: unsurveyed (also the 404)                 |
| Grid ref `24 07`            | Year, then northing row; every page has its own square |

## The sheet (`lib/relief.ts`, tested)

`buildRelief(experience, projects, today)` lays everything out in sheet units, the numbers the SVG, the poster and the mesh all use:

- The west neat line is the first year with a role or project; the east is the end of this year (of next year in this year's last two months, so at least two months of sea always lie past the coast). Today is the coast.
- Each role is a gaussian hill: centred on the middle of its dates, as wide as its span, as high as its months (a current role rises to today). Roles take northing lanes in start order, each the lane farthest from every role it overlaps, so a massif spreads north to south.
- Projects are sites in their year's column on the own-work lowland, spread north to south by golden-ratio steps.
- `contour` traces closed rings with marching squares; `readout` gives the loupe's month, grid square and "4 roles running" (or the site under it); `profile` gives a transect. `peak` is the most roles at once.
- The oblique is `y = 70 + 0.9p - 3.4h`.
- Lettering (`placeLabels`): each summit's name carries its spot height on the same baseline. Tallest first, a name goes above its summit, else below, else beside or farther off on a leader, at the first spot inside the neat line that touches nothing already placed. Each site's name then takes the first clear side of its sign. `readoutPlacement` sets the loupe's readout beside the lens on the side and at the height (level, or up to two lines up or down) with the fewest names under it.

## Tokens (`flavors/survey/styles.css`)

- Every colour is a `light-dark()` pair. The used colour scheme comes from `data-theme` on `<html>` (set before paint from the visitor's choice, else the OS), so an explicit choice wins either way and every token flips at once.
- **Day sheet:** survey paper `#dfe6dd`, sheet `#ebefe7`, ink `#1c2a2b`. **Night chart:** `#0a1417`, amber contours `#c8975c`.
- Contour brown is the relief, water blue the grid, hydrography and focus, woodland green "maintained" and "available", revision purple "current". Eight stepped layer tints, lowland to summit.
- Scrollbars are contour brown in both themes.

## Type

- **Spectral** 500 in spaced capitals for the sheet name, regions and headings (preloaded); Spectral 400 and italic for notes, hydrography and ledes (on demand).
- **Public Sans** (US federal type, USGS lineage) for text, utility and tabular grid numbers (preloaded).
- **UnifrakturMaguntia** once: the names of archived projects, as antiquities are lettered.
- Two preloads, well under the font budget.

## Pages

Every inner page opens on the same title band (`components/sheet/sheet-head.tsx`): the sheet line (sheet number from the newest revision, the page's place on the survey, its grid square), the title in spaced capitals, an italic note and marginal facts, with the **adjoining-sheets diagram** in the margin: every page as a cell of a 3 by 3 grid laid out as the sheet lies (employment north, own work south, the first year west, the coast east), the current one shaded, the ninth cell opening the index (⌘K). Below `lg` the diagram folds to a strip of nine 24px squares in the same order, the current one filled, and the facts sit one to a line, so a phone's first screen is the page and not its margin. A page whose subject must show on arrival (the atlas) takes the `compact` band: a smaller title, the facts on the sheet line. No scene sits in the band; each page lays its own ground below it.

- **Home:** the sheet: title band (the handle in spaced capitals, availability, "Sheet 26 · revised Sep 2026"), the relief map with every summit and site as a real link, marginalia (headline, bio, the key), the strip. Then Summits (the experience as a table of heights), a selected Gazetteer and Revision notes.
- **Projects (the atlas):** the whole relief as the page, every site lettered on it as a link, all nine on the first screen at 1440 by 900: the band is compact and, from `xl`, the condition key and zoom controls stand in the margin beside the map; on a phone the map comes straight under the title, its key and controls under it. The loupe rests out at sea, off every name, until the reader points. The atlas instrument (`components/instruments/atlas.tsx`, on `usePanZoom`) drags to pan, pinches or ctrl-wheels to zoom (to 4 times), `+`, `-` and `0` zoom from the keys, and arrow keys step from site to site, panning to keep the focused one in view; the live relief and the poster follow the same window. Under it, the sun dial and contour interval (below), then the **Gazetteer**: the shared `ProjectList` in grid order (six-figure refs), filtered by condition (`#status=<status>`), each row lighting its site. The key filters the map too: the atlas instrument watches the rows and dims every site whose condition is not shown (`data-dim`), the relief sinks their markers, and the arrow keys step over them.
- **Project (a site report, a traverse):** a plate in two panels. The map: a 2:1 window (4:3 on a phone, the site a quarter of the way in) on the site, its neighbours and the ground north and east of it, every summit in it lettered with its spot height, a north arrow and a scale bar at type size. The block: the ground from the site east to the coast (at least a year and a half) cut out and stood up as a live block diagram the reader turns (`siteSpec`, the role pages' ridge glyph), with the site's own sign (pillar, antiquity cross or works box) standing on it. Then the report as numbered stations: Position (grid square, its symbol), the field notes part by part (`projectSections`, on ruled paper, "Field notes, 1 of 2" in the margin), Surveyed with, Access, The way on (neighbours east and west with the years between and the bearing on the sheet). A **traverse strip** is pinned under the reading: the real ground walking north from the site up its year's column, with the skyline within two years either side dashed behind it, and what the walk passes lettered over it (the year's other sites, the boundary, the crest of any role it climbs); the stations are links along it. Its heights are scaled to the tallest ground in view, not the sheet's, so a walk on level lowland still shows the hills it walks towards. The traverse instrument moves a walker with the reading (`useSectionProgress`), marks the current station `aria-current="step"`, and a mouse drag along the strip walks the page.
- **Experience (/work):** a 21:9 band of the employment massif with a dashed cutting line A to B, and under it the **section** along that line, computed from the same hills (`lib/section.ts`), with each role it crosses lettered on its crest (a name that would touch another steps up a row). The section ends at the coast. The band letters each summit with its spot height; the live relief's hatched cutting face, standing on the ridge of the role in view, is keyed under it. The section-line instrument moves the line north and south from a range input (keys, screen readers, touch) or by pressing on the relief with a mouse; the section, the crest list and the line on the band redraw together. Then one transect per role, newest first.
- **About (the legend):** the sheet's legend in one ruled panel: **Conventional signs** (each skill kit keyed with a sign from the sheet's own vocabulary, the turning instrument beside them), **Compiled and drawn by** (the bio), **Enquiries** (contacts), and the **Reliability diagram**: one bar per course of training (hatched) and per role (contour, revision purple for the current one) on a shared year axis, with the dates and months from the record.
- **Now:** this edition's revisions in purple, the whole sheet as a band (the map face neat line to neat line, every summit and year lettered) with the **revision scrubber** (a month slider from the first survey to today: the revision line moves on the band with its month printed at it, the ground surveyed after it is veiled, the roles running that month are named, and logged revisions made after it are struck through), then every earlier revision by year with a category filter. `/changelog` redirects to `/now#log`.
- **Ask:** the field notebook: the composer first, its cairn on the current summit beside it in a band lettered "Cairn" with the entries it holds; entries `Entry 014`, answers set beside them on a purple rule. **Lab:** field trials, the cards beside the band of their lane, each stake lettered with its trial and year, each trial on its own page. **Owner:** base camp in the band. **Resume:** the printed sheet, always the day sheet on screen. **404:** "Unsurveyed", with the camera on the sea.

### Phones

The atlas is cut square at phone widths and each band 4:3, so the map reads at 390 rather than as a strip. The board carries a second, narrow window (`cropTo`): the atlas's is centred on the median site's easting, a band's on the page's focus. The poster and lettering are laid at full width and offset to that crop (`cropStyle`), and the live relief picks whichever window is nearer the slot's shape, so all three agree. On the atlas the reader pans east from there at scale 1, and pinch zoom still works. The home strip fades at both edges, so a name cut by the screen reads as running on. It opens on the coast (today), so most sites are a pan west: under it two keys (`components/home/strip-pan.tsx`, lettered with the sheet's first and last years) pan it most of a screen at a time and mark the end they have reached (`aria-disabled`), a finger still drags it, and a site that takes keyboard focus is scrolled clear of the faded edge (`scroll-padding-inline`).

### Instruments (`components/instruments/`)

Pages render their ground, lists and text on the server and mark an empty `[data-instrument]` host where a control belongs. `InstrumentsLayer` loads as its own chunk from the deferred layers after idle, finds the hosts on each navigation and mounts the control into them, so no instrument code is in any page's first load and every page is complete without it.

- **Sun and contours** (`relief-controls.tsx`): drag the sun round a dial (`useDragValue`, with a visually hidden range input) to throw the hill shading from another bearing; choose a contour every 1, 2 or 4 months and the rings ease to it. Shown only while the relief is live (tier above 0); they write `lib/scene/instruments.ts`, which the shader reads as uniforms.
- Facts stay true to the data: sites carry a year only, so distances between them are told in whole years; bearings and the scale bar are the drawing's.

The adjoining-sheets strip opens scrolled to the current sheet, the home strip carries a one-year scale bar, and the revision scrubber takes a sideways drag or a tap while an upright swipe scrolls.

On a phone the folded home strip leaves off any lettering its edge would cut (a site name, a note, the lens readout), re-checked once a frame only while the strip scrolls or the lens moves, so no fragment such as "ion" reads as a word; its east key is named for the axis's last month ("Dec 2026"), where the sea begins.

## Motion and interaction

- **The loupe** (`lib/loupe.ts`) is the signature: a lens in sheet units shared by the DOM and the mesh. It eases 0.2 of the way per frame and snaps with motion off; the relief listens and draws one frame per step of the lens, so it stops the frame the lens lands. On home it follows the pointer over the map, magnifies the relief under it and reads out real data; pointing at or focusing a summit, site, summit row or gazetteer row sends it there.
- A reticle cursor (a cross in a ring, with a tag naming what a click does) follows fine pointers beside the native cursor and steps aside over the map, where the loupe is the cursor.
- Transects draw in as they scroll into view; page transitions lift the page like a turned overlay. Lenis smooth scroll, magnetic buttons, tilted lab cards and click sounds come from the shared layer.
- **Press:** summit, site and place links on the sheet scale to 0.94 under the finger (120ms, `.map-press`); gazetteer names darken to contour ink. Motion off: the lettering darkens, no scale.
- **Filter:** `RowFilter` fades the rows a filter keeps in (opacity and 4px rise, 160ms, 20ms stagger capped at 6) with WAAPI; removed rows hide at once. Motion off: 120ms linear fade only.
- **Copied:** the confirmation beside "Copy email" lands with a 1.12 scale and fades out on opacity alone; it is absolutely placed, so the button never resizes. Motion off: fade only.
- The header's command hint reserves the width of "Ctrl K", so the swap from the server's "⌘K" moves nothing. Theme flips (220ms body and relief tints), camera flights (0.9s near, 1.2s far) and the 900ms transect draw are already as the audit asks.
- **Reduced motion:** gentler, not zero. Nothing flies, draws or coasts; colour, opacity and the short fades above still play. Everything is correct from first paint.

## 3D: the relief

One persistent canvas on the shared scene store, clock, tiers and loader (`lib/scene`, `components/semantic/scene`), in plain three.js (no R3F):

- A plane displaced in the vertex shader, one hill per role; contours every 2 months (1 or 4 from the contour control, eased), stepped tints and a hillshade lit from the sun dial (north-west by default) in the fragment shader, which ends with `colorspace_fragment`, the sea and its hachure past the coast. Each vertex evaluates the hills once: the height and its exact slope (chained through the loupe's magnification) come from the same pass, so the hillshade needs no extra samples.
- An orthographic camera tilted 64 degrees reproduces the SVG oblique exactly on home, so the DOM labels sit on the summits.
- Every other page shows its own grid square (`lib/scene/poses.ts`), in a 21:9 band under the title band, the site report's plate or the atlas: projects the lowland, work the massif, now the coast, about the first year, ask and its earlier leaves the current summit, an entry its own spot on that summit (the entry number walks round it by the golden angle), the lab its trials, a trial its stake, the owner base camp at the coast, the resume the whole sheet (hidden in print), a missing page the sea. Trials are staked on their own lane just south of the boundary, in their year's column and always on land (`trialPoints`). Navigating flies the camera from the last window to the next; on bands without lettering the pointer leans the camera a few degrees (never on the plate or /work, whose lettering must stay on the ground) and the loupe ring is drawn in the shader, in screen space. The atlas opens on the whole sheet like home; its zoom window (`instruments.view`) is dropped on any navigation.
- **Props** (`components/scene/props.ts`) stand on each square, from `propsFor` in `lib/scene/poses.ts`: site markers on projects (trig pillar, antiquity cross, works box), this site with dashed sight lines to its west and east neighbours on a project, the notebook's cairn on ask (one stone per entry, at most 24; an entry page lights its own), trial stakes with flagging tape on the lab and a trial, base camp's tent for the owner, and at sea a buoy and a lighthouse. They draw as a fill and its ink edges per kind (instanced, unlit), stand on the relief as drawn, loupe included, and read their colours from the relief's tokens, so a theme flip tweens them together. On home the theodolite that is surveying today stands at the coast on the boundary (H2: a paper tripod, a brass alidade and telescope from `theodolite()` in `models.ts`); its telescope follows the loupe on a spring, holds on the peak with motion off, and looks out to sea while its hotspot, a transparent link to /now over it, is pointed at.
- Props answer the page: pointing at a gazetteer row or a neighbour link lifts its marker 6 units (a critically damped spring, about 180ms) and tints it water blue in 120ms, and lights the sight line; a condition filter sinks the markers it hides. Focusing the notebook composer lifts a spare stone over the cairn and sending drops it on with a small overshoot. Pointing at a trial card raises its flag, which ripples for a moment. On the 404 the buoy bobs only while the pointer moves over the inset and a drag nudges it; the lighthouse beam follows the loupe, and pointing at a surveyed page swings it back to land there.
- **Overprint** (`components/scene/overprint.ts`, drawn in the relief's own shader): pointing at a summit, summit row or transect lifts that hill's contour rings 6 units as one, in water blue with thicker index rings. On /work a hachured cutting plane stands on the ridge of the transect crossing the middle of the viewport (eased on scroll, snapped to one pointed at) and its section line runs on the ground under it. On /now revision purple hatches the current summit with a strip along the coast; pointing at a revision note (`R01`) strengthens it. The plane is the only extra draw.
- Reduced motion: tints only, no lift, ripple, bob or sweep; the cutting plane jumps; the beam points west; a drag moves the buoy without inertia. The flat sheet (`SheetGround`) draws every prop's twin, so the poster and T0 show them too.
- The page hands the scene its data on the slot's `data-scene-board` (hills, window, focus, props and the points of every `data-scene-item`). The band, plate or atlas puts the props on the relief (`withProps`); ask pages pass the notebook's size.
- **Idle:** zero frames. The clock wakes only for the loupe, a flight, a lean or a theme change.
- **Settling on a slow GPU:** the springs step by the wall clock, up to 0.1s a frame (a longer gap is a wake from sleep and starts afresh), as does the loupe's ease. The shared clock's scene time steps at most 1/30s, which on software GL played every settle in slow motion: home went quiet 10.7s after the pointer left, now 3.1s (1.2s of that is the shared pointer-awake window).
- **Colour:** tokens are read as sRGB into three's linear working space and every shader ends with `colorspace_fragment`, so flat ground matches the poster's CSS colour in both themes; the hillshade is applied as `shade^2.2` in linear light.
- **Fallback:** the same ground drawn as SVG terraces (`SheetGround`), the poster before WebGL is ready and the permanent fallback on T0.

## 3D: blit glyphs

Glyph-sized monuments outside the inset, on the shared blit engine (`lib/scene/blit.ts`, see `docs/guides/m2-scene-spec.md`, "Blit glyphs"): one engine per session (`components/scene/glyphs/engine.ts`), so one off-screen `WebGLRenderer` beside the relief's canvas, which glyphs never draw into. A glyph is copied into a plain 2D canvas in the page's flow, so it scrolls like an image and renders only while it moves.

- **Monuments** (`components/scene/glyphs/monument.ts`): the key's symbol stood up in 3D from the props' own models (`components/scene/models.ts`, one geometry for both): a trig pillar (filled when active), an antiquity's cross or a dashed works box, on a faint pad, unlit, ink edges on sheet fill, repainted from the tokens on a theme flip. Springs as the props' (about 180ms).
- **Project page** (`SiteMonument`, `components/projects/monument-glyph.tsx`): a 96px monument beside "Marked on the sheet as". A drag spins it, with inertia (0.92 per 16ms) when motion is on; the mouse leans it up to 8 degrees. Reduced motion: it stops where it is let go and does not lean.
- **Gazetteer** (`RowMonument`): pointing at a row with a mouse stands its symbol up and turns it a quarter; leaving turns it back, cross-fades to the printed symbol and detaches (or detaches anyway 550ms after leaving, for a row that scrolled off before it rested; `components/scene/hover-glyph.ts`), so only hovered rows draw (never more than the engine's 4). Reduced motion: the turn snaps. Touch: the printed symbol only.
- **Kit** (`components/scene/glyphs/kit.ts`): the tokens as unlit inks, the props' spring, a framing camera and a turntable (drag, inertia or spring-back, a range, lean, aim). `useGlyph` and `useHoverGlyph` (`components/scene/use-glyph.ts`) hold the idle load, the T0 skip and the poster handover; `turnPointer` the drag and lean. Every glyph poses one root `Group`, the object an inspect control would take.
- **Ridge block** (W2, `glyphs/ridge.ts`, beside each transect on /work): the role's ridge cut out of the relief as a geologist's block, a third as deep as wide, in the stepped tints with its index contours and ink skirts (`lib/ridge-block.ts`, tested: the same heights build the SVG poster). A drag turns it up to 30 degrees either side and it springs back; the mouse leans it 6 degrees. It attaches only while within half a screen of the viewport, so a long page never holds more than 4.
- **Trial pit** (L2, /lab cards): pointing at a card with a mouse swaps its poster for the block cut round the trial's stake (the props' stake and tape on it); the pointer that tilts the card turns and pitches it. Leaving settles it and the poster comes back.
- **Revision layers** (N2, beside the year links on /now): one sheet tile per changelog year, oldest at the bottom, as thick as its revisions, the newest edged in revision purple. Pointing at or focusing a year lifts its tile on the spring and tints it water blue in 120ms; motion off only tints. Hidden on phones.
- **Benchmarks** (K2 beside each notebook entry's number, 20px; E2 beside an entry page's title, 72px, via `PageHeader`'s `mark`): a brass disc with the broad arrow cut in it. K2 draws only while its entry is pointed at, tilting up to 15 degrees toward the pointer; E2 spins under a drag with inertia.
- **Seal** (R2, beside Print on /resume, 40px): a turned handle over a brass die that presses onto its ring while the button is held. Survey keeps off the stamp (Press owns it), so it is a seal.
- **Map case** (O1, beside the owner's sign-in, 120px): shut and latched in ink until the owner is signed in, when the lid swings 70 degrees and shows a revision-purple lining; pointing at it lifts the latch. Hidden on phones.
- **Instrument** (A2, beside "What the survey used" on /about, 180px): the home sheet's theodolite. A drag turns the alidade with inertia; pointing at a kit swings the telescope to that kit's bearing and elevation. Hidden on phones.
- **Reduced motion:** springs snap, nothing coasts, leans, lifts or presses; drags still turn.
- **Posters and fallback:** each glyph's printed twin (`SiteSymbol`, the block at rest, the flat stack, the disc, the seal, the case, the instrument) holds the box (CLS 0) and is the T0, refused and context-lost state; the glyph chunk loads when the browser is idle and never at T0. Every glyph is `aria-hidden` and decorative (the sentence or the row says the same); no canvas text. Print hides the resume's seal with its button.
- **Inspect (reviewed, not wired):** the project monument (J2, 96px), the ridge block (W2, 160 by 88px), the instrument (A2), the entry page's benchmark (E2) and the map case (O1) are the candidates for the zoom and 360 controls (`lib/scene/inspect.ts`, `inspectGlyph`; recipe in `docs/guides/m2-scene-spec.md`, "Inspect controls"). They are small boxes that already turn on their own turntable drag (`turnPointer`, a full spin on J2, 30 degrees on W2), and a zoomed glyph is clipped by its 96 to 160px canvas, with no room for the hint, so they are left as they are. A larger host box would let `inspectGlyph` replace the turntable drag (pose the glyph's `turn` group through a parent group). The 20px, 40px and strip glyphs (K2, R2, N2, row monuments) are too small to inspect.
- **Idle:** zero frames; a glyph renders only while it moves. Hover glyphs (the gazetteer, the benchmarks, the trial pit) detach once they rest.

## 3D: the lab trial

The trial stage (`/lab/[slug]`, its own R3F canvas) lays the sheet's ground under the signature field (T2, `components/lab/experiments/signature-field/trial-ground.tsx`): a drei `Grid` in water blue with an index line every fourth cell, fading toward the edges, and a neat line round the field with drei `Edges`. The edition composes it as a sibling of the shared scene inside `CanvasStage`; it is static and draws only in the field's own frames.

## Sound: the instrument case (`lib/sound/`, tested)

On by default; nothing plays before the first click. Every voice is synthesized by the shared engine (`lib/sound.ts`); there are no samples. Recipes and the click mapping live in `flavors/survey/lib/sound/voices.ts`, the sheet's hover and tally sounds in `lib/sound/benchmark.ts`. Brass and glass: short, dry and mechanical, never above gain 0.12. Per audit section 2.2 nothing here is a stamp (Press owns it) or a pencil (Drawing Set owns it).

| Voice          | Where it plays                                                                   | Recipe                                                                                                                                                                                                               |
| -------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Click-stop     | Links                                                                            | 6ms noise, bandpass 3.2kHz Q 6, plus a 2400Hz sine over 14ms at 0.625, gain 0.08.                                                                                                                                    |
| Clamp          | Buttons and filter chips                                                         | The click-stop a fourth lower and heavier: bandpass 2.4kHz, 1800Hz sine over 20ms.                                                                                                                                   |
| Level bubble   | Switches (up for on, down for off), a new segmented option, the sound-on preview | Sine glide 660 to 990Hz (or back) through a 3kHz lowpass, 4ms attack, 90ms decay, gain 0.06. The option already chosen stays quiet.                                                                                  |
| Sheet turn     | The theme toggle (`data-voice="sheetTurn"`, silent on touch)                     | Two noise brushes through a bandpass swept 1.2 to 3.5kHz, 90ms then 60ms at 0.6 starting 35ms in, 8ms attack, gain 0.05.                                                                                             |
| Benchmark ping | Pointing at a summit on the home sheet (mouse or pen only)                       | Sine f plus 1.5f at 0.3, 3ms attack, 180ms decay, gain 0.035. f = 523.25 x 2^(h/24) Hz for a role h months tall (clamped to 72 months). The current role adds 2f at 0.15. Sites ring a fixed 1046.5Hz at gain 0.025. |
| Confirm        | Email copied, resume printed, question sent (success only, plays on touch)       | The current-role ping at the datum (C5), gain 0.05, on its own budget so the click never starves it.                                                                                                                 |
| Tally          | The home loupe's "N roles running" count changes                                 | Triangle 880 x 2^(3n/12) Hz, 18ms, gain 0.02, at most one per 90ms. Never on a sheet's first reading.                                                                                                                |

- **Click mapping.** `ClickSound` gets `voiceFor`. It hears the click in the capture phase, so a switch's `aria-checked` still holds the old state. `data-voice="<name>"` picks a voice and `data-voice="none"` silences a control; the ⌘K trigger and everything in the menu stay silent.
- **Hit areas.** A labelled `Switch` and each `SegmentedControl` option stretch the Base UI root over the row, so a click on the text reaches the `role=switch`/`role=radio` element instead of the hidden input.
- **Guards.** Sounds outside `ClickSound` check `isSoundOn()`, `document.hidden` and `navigator.userActivation.hasBeenActive`, so a hover before the first click never tries to start audio. Hover pings skip touch and keyboard focus. The tally needs a fine pointer and motion on: with motion off the loupe snaps and counts would jump in bursts.
- **Not wired yet.** The inset hover path (a `data-scene-item` on an inner page pinging through the scene) waits for the scene work in flight; `pingSummit` and `pingSite` are ready for it.
- **Glyphs are silent.** The resume's seal presses in the frame Print rings its confirm; no glyph has a voice of its own, so turning or pointing at one never adds a sound.

## Preferences (`hr.sv.prefs`)

The shared standard schema (`lib/prefs/standard.ts`): theme (day sheet, night chart or auto), motion, 3D relief (auto, low or off), sound, haptics (touch screens only, on by default, through the shared `TouchHaptics`), link previews.

## Print

The resume prints on one A4 or Letter page with no type under 8pt, light in either theme, and shows the site address only when it is a public host. `e2e/contract-print.spec.ts` checks it.

A site report prints on two pages in either theme: the plate, then the relief block as its drawn poster (half the page wide, without "Drag to turn it"), and the traverse. Every glyph's printed twin shows on paper (`posterClass` has `print:opacity-100`), so the Position station prints its symbol, not an empty box where the canvas was.

On paper the atlas drops its controls (key, zoom keys, sun dial, contour keys, the gesture hint) and its small lettering (grid figures, notes, site names, the scale bar) is raised to 15.5 sheet units, so at the 0.7 the sheet prints at nothing on it is under 8pt.

## Late faces and phones

"Survey Display Fit" and "Survey Text Fit" stand in while the faces load. The
folded atlas leaves off lettering its frame would cut (`lib/clip-lettering.ts`);
the sheet tabs fade only an end with tabs past it; under 30rem the transect
letters its two ends as HTML. Each contour is written once and used four times.
